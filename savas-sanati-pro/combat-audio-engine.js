/* =====================================================================
   CombatAudioEngine — gerçekçi dövüş ses motoru (Web Audio API)
   Dosya bağımlılığı yok, Three.js'e bağlı değil; iPhone Safari, Android ve Capacitor'da çalışır.

   KURULUM
     <script src="combat-audio-engine.js"></script>          → window.CombatAudioEngine
     import './combat-audio-engine.js';                      → globalThis.CombatAudioEngine (modül içinden)

   KULLANIM
     const audioEngine = new CombatAudioEngine();            // ilk dokunuşta sesi kendisi açar
     audioEngine.playAttackSwing({ type: 'punch', intensity: 0.6, impactInMs: 180 });
     audioEngine.playImpact({ type: 'kick', intensity: 0.9, surface: 'flesh_glove', comboCount: 3 });

   SES YOLU
     katmanlar → vuruş kazancı → (pan) → kanal → ana ses → alt kesim → kompresör → yumuşak sınırlayıcı → hoparlör
   ===================================================================== */
(function (root) {
  'use strict';

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const num = (x, d) => (Number.isFinite(x) ? x : d);
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* Saldırı türleri: yüzey verilmezse hangisi kullanılacağı ve sallama sesinin rengi.
     f: hava sesinin orta frekansı (Hz) · q: darlık · dur: süre (sn) · g: seviye · air: tiz hava payı */
  const ATTACK = {
    punch:   { surface: 'flesh_glove',   f: 950,  q: 0.9, dur: 0.17, g: 0.42, air: 0.25 },
    kick:    { surface: 'flesh_glove',   f: 620,  q: 0.8, dur: 0.24, g: 0.55, air: 0.18 },
    weapon:  { surface: 'blade_metal',   f: 2300, q: 1.3, dur: 0.20, g: 0.40, air: 0.60 },
    block:   { surface: 'armor_shield',  f: 700,  q: 0.8, dur: 0.14, g: 0.25, air: 0.10 },
    special: { surface: 'heavy_special', f: 480,  q: 0.7, dur: 0.34, g: 0.75, air: 0.35 }
  };

  /* Yüzeyler. Frekanslar Hz, süreler saniye.
     snap : ilk milisaniyedeki temas     [merkez, süre, seviye]
     flesh: et / eldiven / deri orta bandı [merkez, süre, seviye]
     body : gürültüyle uyarılan gövde titreşimleri [[frekans, darlık, süre, seviye] …]
            200–500 Hz ağırlıklı: telefon hoparlörü bunu çalabilir, saf bas çalamaz
     sub  : alt frekans gövdesi           [frekans, süre, seviye]
     metal: düzensiz çınlama              { base, n, dur, g, hiss }
     tail : kısa mekân kuyruğu seviyesi */
  const SURFACE = {
    flesh_glove: {
      snap: [2600, 0.0045, 0.75], flesh: [900, 0.030, 0.75],
      body: [[165, 1.4, 0.075, 0.8], [285, 1.7, 0.055, 1.0], [470, 1.6, 0.038, 0.7]],
      sub: [78, 0.10, 0.55], metal: null, tail: 0.10
    },
    armor_shield: {
      snap: [3600, 0.0035, 0.90], flesh: [1300, 0.018, 0.45],
      body: [[210, 1.8, 0.060, 0.8], [420, 2.4, 0.050, 0.9], [760, 2.6, 0.035, 0.6]],
      sub: [92, 0.07, 0.35], metal: { base: 620, n: 8, dur: 0.17, g: 0.30, hiss: 0.20 }, tail: 0.16
    },
    blade_metal: {
      snap: [5200, 0.0030, 0.75], flesh: [1700, 0.016, 0.30],
      body: [[260, 1.5, 0.040, 0.45], [620, 1.6, 0.028, 0.4]],
      sub: [110, 0.05, 0.15], metal: { base: 1850, n: 9, dur: 0.26, g: 0.30, hiss: 0.55 }, tail: 0.18
    },
    heavy_special: {
      snap: [2300, 0.0070, 0.90], flesh: [650, 0.060, 0.95],
      body: [[120, 1.2, 0.150, 1.0], [215, 1.4, 0.120, 1.1], [380, 1.5, 0.080, 0.9], [680, 1.3, 0.050, 0.5]],
      sub: [58, 0.24, 0.95], metal: null, tail: 0.34
    }
  };

  class CombatAudioEngine {
    /**
     * @param {object}       [o]
     * @param {AudioContext} [o.context]     Oyunun hazır AudioContext'i varsa onu kullan (iOS'ta tek context en sağlıklısı)
     * @param {number}       [o.volume=0.9]  Ana ses, 0–1
     * @param {boolean}      [o.enabled=true]
     * @param {object}       [o.maxVoices]   Kanal başına aynı anda çalan ses sınırı
     * @param {boolean}      [o.autoUnlock=true] İlk dokunuşta sesi kendiliğinden aç
     */
    constructor(o = {}) {
      this.ctx = o.context || null;
      this.volume = clamp(num(o.volume, 0.9), 0, 1);
      this.enabled = o.enabled !== false;
      this.maxVoices = Object.assign({ swing: 3, impact: 6, special: 2 }, o.maxVoices);
      this.samples = new Map();   // 'anahtar' → AudioBuffer[]
      this._urls = [];            // ses açılmadan istenen dosyalar
      this._voices = { swing: [], impact: [], special: [] };
      this._last = new Map();     // tekrar önleme: son kullanılan sapmalar
      this._heat = 0; this._heatT = 0; // yoğunluk: üst üste binen vuruşlarda bas ve kuyruk kısılır
      this._built = false; this._disposed = false;
      this._onGesture = () => this.unlock();
      this._onVisible = () => { if (!document.hidden && this._touched) this._resume(); };
      if (o.autoUnlock !== false) this._listen();
    }

    /* ---------- açılış ve yaşam döngüsü ---------- */

    _listen() {
      if (typeof document === 'undefined') return;
      this._events = ['pointerdown', 'touchstart', 'pointerup', 'touchend', 'click', 'keydown'];
      // Dinleyiciler bilerek kalıcı: iOS telefon görüşmesi, Siri ya da kilit sonrası sesi yeniden kapatabilir.
      for (const e of this._events) document.addEventListener(e, this._onGesture, { capture: true, passive: true });
      document.addEventListener('visibilitychange', this._onVisible);
    }

    /** Kullanıcı dokunuşu içinde çağrılır; tekrar tekrar çağrılması zararsızdır. Ses açıldıysa true döner. */
    unlock() {
      if (this._disposed) return Promise.resolve(false);
      this._touched = true;
      if (this.ctx && this._built && this.ctx.state === 'running') return Promise.resolve(true);
      if (!this.ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return Promise.resolve(false);
        try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { this.ctx = new AC(); } catch (e2) { return Promise.resolve(false); } }
      }
      this._build();
      // Eski iOS sürümleri, dokunuş içinde gerçekten bir ses başlatılmadan kilidi açmaz.
      try { const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 1, 22050); s.connect(this.ctx.destination); s.start(0); } catch (e) {}
      return this._resume();
    }

    _resume() {
      const c = this.ctx;
      if (!c || c.state === 'running') return Promise.resolve(!!c);
      if (c.state === 'closed' || !c.resume) return Promise.resolve(false);
      try { return Promise.resolve(c.resume()).then(() => c.state === 'running', () => false); } catch (e) { return Promise.resolve(false); }
    }

    get ready() {
      const c = this.ctx;
      if (!c || !this.enabled || this._disposed) return false;
      if (!this._built) this._build();
      return c.state === 'running' || typeof c.startRendering === 'function'; // ikincisi: çevrimdışı test
    }

    setEnabled(on) { this.enabled = !!on; this._applyVolume(); }
    setVolume(v) { this.volume = clamp(num(v, this.volume), 0, 1); this._applyVolume(); }
    _applyVolume() { if (this._built) this.master.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.015); }

    /** Dinleyicileri kaldırır, sesleri susturur. Dışarıdan verilen context kapatılmaz. */
    dispose() {
      if (this._events) for (const e of this._events) document.removeEventListener(e, this._onGesture, { capture: true });
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this._onVisible);
      for (const k in this._voices) this._voices[k].slice().forEach(v => this._steal(v));
      if (this._built) this._limiter.disconnect();
      this._disposed = true;
    }

    _build() {
      if (this._built) return;
      const c = this.ctx, sr = c.sampleRate;
      this.master = c.createGain(); this.master.gain.value = this.enabled ? this.volume : 0;
      // 42 Hz altı duyulmaz, yalnızca küçük hoparlörü zorlar
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 42; hp.Q.value = 0.6;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.12;
      // Kompresör ilk milisaniyeyi kaçırır ve sesi kendiliğinden yükseltir; bu eğri çıkışı 0.95'in altında tutar.
      const lim = this._limiter = c.createWaveShaper(), n = 2049, curve = new Float32Array(n), range = 4;
      for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * range, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); }
      lim.curve = curve;
      const trim = c.createGain(); trim.gain.value = 1 / range;
      this.master.connect(hp); hp.connect(comp); comp.connect(trim); trim.connect(lim); lim.connect(c.destination);
      this.bus = {};
      for (const [k, g] of [['swing', 0.8], ['impact', 1], ['special', 1]]) { const b = this.bus[k] = c.createGain(); b.gain.value = g; b.connect(this.master); }
      // Kısa mekân: ağır yankı değil, sesin "bir yerde" olduğunu hissettiren 0,28 sn'lik yansıma
      const L = Math.floor(sr * 0.28), ir = c.createBuffer(2, L, sr);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = Math.floor(sr * 0.006); i < L; i++) { const t = i / L; lp += lerp(0.5, 0.08, t) * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - t, 3); } }
      this.room = c.createConvolver(); this.room.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.9; this.room.connect(rg); rg.connect(this.master);
      // Gürültü bir kez üretilir; her çalışta başka yerinden okunur (vuruş anında bellek ayrılmaz)
      const N = Math.floor(sr * 2), nb = this._noise = c.createBuffer(1, N, sr), d = nb.getChannelData(0);
      for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;
      this._built = true;
      const u = this._urls; this._urls = []; u.forEach(j => this.loadSamples(j.map).then(j.ok, j.ok));
    }

    /* ---------- dışarıdan .wav / .mp3 ---------- */

    /**
     * Gerçek kayıt ekler; sentez katmanlarının üstüne biner. Yüklenemeyen dosya oyunu durdurmaz.
     * Anahtarlar: 'flesh_glove', 'armor_shield', 'blade_metal', 'heavy_special', 'swing'
     * ya da daha özel: 'flesh_glove:kick', 'swing:weapon'. Değer: adres ya da adres dizisi.
     *   await audioEngine.loadSamples({ flesh_glove: ['ses/yumruk1.mp3', 'ses/yumruk2.mp3'], swing: 'ses/hava.mp3' });
     * @returns {Promise<{loaded:number, failed:string[]}>}
     */
    loadSamples(map) {
      if (!this._built) { if (this.ctx) this._build(); else return new Promise(ok => this._urls.push({ map, ok })); }
      const res = { loaded: 0, failed: [] }, jobs = [];
      for (const key of Object.keys(map)) [].concat(map[key]).forEach(url => jobs.push((async () => {
        try {
          const r = await fetch(url); if (!r.ok) throw new Error(r.status);
          const raw = await r.arrayBuffer();
          // Eski Safari yalnız geri çağrılı biçimi destekler
          const buf = await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(raw, ok, no); if (p && p.then) p.then(ok, no); });
          if (!this.samples.has(key)) this.samples.set(key, []);
          this.samples.get(key).push(buf); res.loaded++;
        } catch (e) { res.failed.push(String(url)); }
      })()));
      return Promise.all(jobs).then(() => res);
    }

    _sample(...keys) {
      for (const k of keys) {
        const L = this.samples.get(k); if (!L || !L.length) continue;
        let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === this._last.get('#' + k)) i = (i + 1) % L.length;
        this._last.set('#' + k, i); return L[i];
      }
      return null;
    }

    /* ---------- tekrar önleme ve ses sınırı ---------- */

    /** Perde ±%4–8, seviye ±%10. Arka arkaya iki sapma hep zıt yöndedir; aynı vuruş aynı duyulmaz. */
    _vary(key) {
      const prev = this._last.get(key), side = prev ? -prev : (Math.random() < 0.5 ? -1 : 1);
      this._last.set(key, side);
      return { pitch: 1 + side * rnd(0.04, 0.08), gain: rnd(0.9, 1.1) };
    }

    _voice(channel, dur, gain, pan) {
      const c = this.ctx, list = this._voices[channel], now = c.currentTime;
      for (let i = list.length - 1; i >= 0; i--) if (list[i].end < now) list.splice(i, 1);
      while (list.length >= this.maxVoices[channel]) this._steal(list[0]); // en eski ses yumuşakça susar
      const out = c.createGain(); out.gain.value = gain;
      let tail = out;
      if (pan && c.createStereoPanner) { tail = c.createStereoPanner(); tail.pan.value = clamp(pan, -1, 1); out.connect(tail); }
      tail.connect(this.bus[channel]);
      const v = { channel, out, tail, nodes: [], end: now + dur + 0.1, dead: false };
      list.push(v); return v;
    }

    _steal(v) {
      if (v.dead) return; v.dead = true;
      const list = this._voices[v.channel], i = list.indexOf(v), t = this.ctx.currentTime; if (i >= 0) list.splice(i, 1);
      v.out.gain.cancelScheduledValues(t); v.out.gain.setValueAtTime(v.out.gain.value, t); v.out.gain.linearRampToValueAtTime(0, t + 0.012);
      for (const s of v.nodes) { try { s.stop(t + 0.015); } catch (e) {} }
    }

    _track(v, src, t0, t1) { // biten kaynak bağlantılarını kendisi çözer: uzun maçta düğüm birikmez
      v.nodes.push(src); v.end = Math.max(v.end, t1);
      src.onended = () => { try { src.disconnect(); } catch (e) {} const i = v.nodes.indexOf(src); if (i >= 0) v.nodes.splice(i, 1); if (!v.nodes.length) { try { v.out.disconnect(); v.tail.disconnect(); } catch (e) {} } };
      return src;
    }

    /* ---------- yapı taşları ---------- */

    _noiseSrc(v, t0, dur, rate = 1) {
      const s = this.ctx.createBufferSource(); s.buffer = this._noise; s.loop = true; s.playbackRate.value = rate;
      s.start(t0, Math.random() * 1.8); s.stop(t0 + dur); return this._track(v, s, t0, t0 + dur);
    }
    _env(t0, attack, dur, g) { // ani yükselen, üstel sönen zarf
      const e = this.ctx.createGain(), p = e.gain; p.setValueAtTime(0.0001, t0); p.linearRampToValueAtTime(Math.max(g, 0.0002), t0 + attack); p.exponentialRampToValueAtTime(0.0001, t0 + attack + dur); return e;
    }
    _burst(v, dest, t0, { type = 'bandpass', f0, f1 = f0, q = 1, attack = 0.0006, dur, g }) {
      const len = attack + dur, f = this.ctx.createBiquadFilter(), e = this._env(t0, attack, dur, g), top = this.ctx.sampleRate * 0.45;
      f.type = type; f.Q.value = q; f.frequency.setValueAtTime(Math.min(f0, top), t0); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.min(f1, top), t0 + len);
      this._noiseSrc(v, t0, len + 0.01).connect(f); f.connect(e); e.connect(dest);
    }
    _tone(v, dest, t0, { f0, f1 = f0, attack = 0.002, dur, g, type = 'sine' }) {
      const o = this.ctx.createOscillator(), e = this._env(t0, attack, dur, g);
      o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + attack + dur);
      o.connect(e); e.connect(dest); o.start(t0); o.stop(t0 + attack + dur + 0.01); this._track(v, o, t0, t0 + attack + dur);
    }
    _playBuffer(v, dest, buf, t0, rate, g) {
      const s = this.ctx.createBufferSource(), e = this.ctx.createGain(); s.buffer = buf; s.playbackRate.value = rate; e.gain.value = g;
      s.connect(e); e.connect(dest); s.start(t0); this._track(v, s, t0, t0 + buf.duration / rate);
    }

    /* ---------- genel API ---------- */

    /**
     * Savurma sesi. Saldırı başlarken çağrılır; hava sesinin tepesi temastan 40–90 ms önceye denk getirilir.
     * @param {object} [o]
     * @param {'punch'|'kick'|'weapon'|'block'|'special'} [o.type='punch']
     * @param {number} [o.intensity=0.5]   0 hafif – 1 en ağır
     * @param {number} [o.impactInMs=160]  Temasa kalan süre (ms); animasyonun vuruş karesinden bilinir
     * @param {number} [o.pan=0]           −1 sol … 1 sağ (bkz. panFrom)
     * @returns {{stop:Function}} Hareket iptal olursa stop() ile kesilir
     */
    playAttackSwing(o = {}) {
      const none = { stop() {} }; if (!this.ready) return none;
      const A = ATTACK[o.type] || ATTACK.punch, k = clamp(num(o.intensity, 0.5), 0, 1), r = this._vary('swing:' + o.type), t = this.ctx.currentTime + 0.002;
      const toHit = clamp(num(o.impactInMs, 160), 0, 1500) / 1000;
      const lead = lerp(0.04, 0.09, k);                       // ağır hareketin rüzgârı daha erken doruğa çıkar
      const dur = A.dur * lerp(0.85, 1.25, k), rise = dur * 0.55, fall = dur * 0.45;
      const peak = t + Math.max(0.03, toHit - lead), t0 = Math.max(t, peak - rise), end = peak + fall;
      const v = this._voice('swing', end - t, A.g * lerp(0.55, 1, k) * r.gain, o.pan), c = this.ctx;
      const f = A.f * r.pitch * lerp(0.9, 1.15, k);
      const band = (center, q, g) => {
        const n = this._noiseSrc(v, t0, end - t0 + 0.02), bp = c.createBiquadFilter(), lp = c.createBiquadFilter(), e = c.createGain();
        bp.type = 'bandpass'; bp.Q.value = q; lp.type = 'lowpass'; lp.Q.value = 0.5;
        // perde süpürmesi: yaklaşırken tizleşir, geçerken pesleşir
        for (const [p, m] of [[bp.frequency, 1], [lp.frequency, 2.6]]) { const F = x => Math.min(center * x * m, c.sampleRate * 0.45); p.setValueAtTime(F(0.45), t0); p.exponentialRampToValueAtTime(F(1.35), peak); p.exponentialRampToValueAtTime(F(0.6), end); }
        e.gain.setValueAtTime(0.0001, t0); e.gain.exponentialRampToValueAtTime(g, peak); e.gain.exponentialRampToValueAtTime(0.0001, end);
        n.connect(bp); bp.connect(lp); lp.connect(e); e.connect(v.out);
      };
      band(f, A.q, 0.9); if (A.air) band(f * 2.7, 0.8, 0.5 * A.air);
      const smp = this._sample('swing:' + o.type, 'swing');
      if (smp) this._playBuffer(v, v.out, smp, t0, r.pitch, 0.9);
      return { stop: () => this._steal(v) };
    }

    /**
     * Temas sesi. Vuruşun isabet ettiği karede çağrılır.
     * @param {object} [o]
     * @param {'punch'|'kick'|'weapon'|'block'|'special'} [o.type='punch']
     * @param {number} [o.intensity=0.5]  0 hafif – 1 en ağır
     * @param {'flesh_glove'|'armor_shield'|'blade_metal'|'heavy_special'} [o.surface]  Verilmezse türden seçilir
     * @param {number} [o.comboCount=0]   Komboda kaçıncı vuruş: temas keskinleşir, bas kısılır (sesler yığılmaz)
     * @param {number} [o.pan=0]          −1 sol … 1 sağ
     * @param {number} [o.delayMs=0]      İleri tarihli çalma
     * @returns {boolean} Ses çalındıysa true
     */
    playImpact(o = {}) {
      if (!this.ready) return false;
      const A = ATTACK[o.type] || ATTACK.punch, name = SURFACE[o.surface] ? o.surface : A.surface, S = SURFACE[name];
      const k = clamp(num(o.intensity, 0.5), 0, 1), combo = clamp(num(o.comboCount, 0), 0, 30), r = this._vary(name), c = this.ctx;
      const t = c.currentTime + 0.001 + clamp(num(o.delayMs, 0), 0, 5000) / 1000, special = name === 'heavy_special';
      // yoğunluk: 0,35 sn içinde art arda gelen vuruşlar alt frekansı ve kuyruğu paylaşır
      this._heat = Math.max(0, this._heat - (t - this._heatT) / 0.35); this._heatT = t;
      const room = 1 / (1 + this._heat * 0.45); this._heat = Math.min(4, this._heat + 1);
      const cut = Math.min(combo, 10) / 10, low = room * (1 - 0.35 * cut), kick = o.type === 'kick';
      const P = r.pitch * (kick ? 0.86 : 1) * lerp(1.12, 0.92, k) * (1 + 0.05 * cut), L = lerp(0.75, 1.3, k);
      const v = this._voice(special ? 'special' : 'impact', 0.7, lerp(0.42, 1, Math.pow(k, 0.8)) * r.gain, o.pan), out = v.out;

      // 1) temas: ilk milisaniyede sert başlangıç + birkaç ms'ye dağılmış küçük çatırtılar
      const [sf, sd, sg] = S.snap, hard = lerp(0.6, 1, k) * (1 + 0.25 * cut);
      this._burst(v, out, t, { type: 'highpass', f0: sf * 0.55 * P, q: 0.5, attack: 0.0002, dur: sd, g: sg * hard });
      const n = 2 + Math.round(k * 2);
      for (let i = 0; i < n; i++) this._burst(v, out, t + rnd(0.0015, 0.004 + 0.010 * k), { f0: sf * rnd(0.55, 1.05) * P, q: 0.8, attack: 0.0004, dur: sd * rnd(0.8, 1.8), g: sg * hard * rnd(0.2, 0.5) });

      // 2) et / eldiven: kısa orta frekans
      const [ff, fd, fg] = S.flesh;
      this._burst(v, out, t, { f0: ff * 1.6 * P, f1: ff * 0.7 * P, q: 0.7, dur: fd * L * 2.2, g: fg * lerp(0.7, 1, k) });

      // 3) gövde: saf ton yerine gürültüyle uyarılan titreşimler (elektronik davul gibi duyulmaz)
      for (const [bf, bq, bd, bg] of S.body) this._burst(v, out, t + 0.0008, { f0: bf * P * rnd(0.95, 1.05), q: bq, attack: 0.0015, dur: bd * L * 2.4, g: bg * lerp(1.5, 4.2, k) * (bf < 200 ? low : 1) });

      // 4) alt frekans: yalnız gerektiği kadar; harmonik katmanı ağırlığı telefonda da hissettirir
      const [uf, ud, ug] = S.sub, sub = ug * k * low;
      if (sub > 0.04) {
        this._tone(v, out, t, { f0: uf * 1.35 * P, f1: uf * 0.9 * P, attack: 0.004, dur: ud * L * 1.6, g: sub * 0.26 });
        this._burst(v, out, t, { type: 'lowpass', f0: uf * 3.2, f1: uf * 1.6, q: 0.7, attack: 0.002, dur: ud * L * 2, g: sub * 0.8 });
      }

      // 5) metal: düzensiz aralıklı, çabuk sönen kipler + sürtünme (tek nota gibi çınlamaz)
      if (S.metal) {
        const m = S.metal, mg = m.g * lerp(0.6, 1, k) * lerp(1, 0.75, cut);
        for (let i = 0; i < m.n; i++) { const mf = m.base * Math.pow(i + 1, 0.86) * rnd(0.93, 1.07) * P; if (mf > c.sampleRate * 0.42) break; this._tone(v, out, t + (i > 4 ? rnd(0.004, 0.022) : 0), { f0: mf, attack: 0.0008, dur: m.dur * L * rnd(0.6, 1.2) * Math.pow(i + 1, -0.35) * 1.8, g: mg * rnd(0.5, 1) / Math.sqrt(i + 1) }); }
        this._burst(v, out, t + 0.002, { f0: m.base * 3.4 * P, f1: m.base * 2 * P, q: 1.4, attack: 0.002, dur: m.dur * L, g: m.hiss * lerp(0.6, 1, k) });
      }

      // 6) özel vuruş: hemen arkasından gelen ikinci dalga ve moloz
      if (special) {
        this._burst(v, out, t + 0.028, { type: 'lowpass', f0: 1500 * P, f1: 180, q: 0.6, attack: 0.012, dur: 0.42 * L, g: 0.85 * lerp(0.6, 1, k) });
        for (let i = 0; i < 5; i++) this._burst(v, out, t + rnd(0.05, 0.24), { f0: rnd(500, 2200), q: 1.2, attack: 0.001, dur: rnd(0.02, 0.05), g: rnd(0.08, 0.22) });
      }

      // 7) dışarıdan yüklenen gerçek kayıt varsa üste biner
      const smp = this._sample(name + ':' + o.type, name);
      if (smp) this._playBuffer(v, out, smp, t, r.pitch, lerp(0.7, 1.1, k));

      // 8) kısa mekân kuyruğu
      const send = c.createGain(); send.gain.value = S.tail * lerp(0.6, 1, k) * room; out.connect(send); send.connect(this.room);
      return true;
    }

    /** Savurma + isabeti tek satırda planlar: temas anı baştan biliniyorsa (animasyonlu, sıra tabanlı vuruş) yeterlidir. */
    playAttack(o = {}) {
      const hit = clamp(num(o.impactInMs, 160), 0, 1500);
      this.playAttackSwing(Object.assign({}, o, { impactInMs: hit }));
      return this.playImpact(Object.assign({}, o, { delayMs: hit }));
    }

    /** Three.js nesnesinin ekrandaki yerinden pan değeri (AR'da da çalışır): pan: audioEngine.panFrom(mesh, camera) */
    panFrom(object3D, camera, width = 0.6) {
      try { const p = object3D.getWorldPosition(object3D.position.clone()).project(camera); return Number.isFinite(p.x) ? clamp(p.x, -1, 1) * width : 0; } catch (e) { return 0; }
    }

    stopAll() { for (const k in this._voices) this._voices[k].slice().forEach(v => this._steal(v)); }
    get activeVoices() { const now = this.ctx ? this.ctx.currentTime : 0, n = {}; for (const k in this._voices) n[k] = this._voices[k].filter(v => v.end >= now).length; return n; }
  }

  CombatAudioEngine.SURFACES = Object.keys(SURFACE);
  CombatAudioEngine.ATTACKS = Object.keys(ATTACK);

  /* =====================================================================
     DEMO / TEST TETİKLEYİCİ — yalnız çağrılırsa görünür:
       CombatAudioEngine.mountDemo(audioEngine);            // sahnenin üstüne küçük panel açar
     Konsoldan da denenebilir: audioEngine.playAttack({ type: 'kick', intensity: 1 })
     ===================================================================== */
  CombatAudioEngine.DEMO = [
    ['Hafif vuruş',         e => e.playAttack({ type: 'punch',   intensity: 0.3,  surface: 'flesh_glove',   impactInMs: 130 })],
    ['Ağır tekme',          e => e.playAttack({ type: 'kick',    intensity: 0.95, surface: 'flesh_glove',   impactInMs: 230 })],
    ['Kalkan / zırh bloğu', e => e.playAttack({ type: 'punch',   intensity: 0.7,  surface: 'armor_shield',  impactInMs: 160 })],
    ['Kılıç darbesi',       e => e.playAttack({ type: 'weapon',  intensity: 0.8,  surface: 'blade_metal',   impactInMs: 180 })],
    ['Özel hareket',        e => e.playAttack({ type: 'special', intensity: 1,    surface: 'heavy_special', impactInMs: 320 })],
    ['8’li kombo',          e => { for (let i = 0; i < 8; i++) setTimeout(() => e.playAttack({ type: i % 3 === 2 ? 'kick' : 'punch', intensity: 0.35 + i * 0.08, comboCount: i + 1, impactInMs: 80 }), i * 140); }]
  ];
  CombatAudioEngine.mountDemo = function (engine, parent) {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));z-index:99999;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;width:min(94vw,560px);padding:10px;border-radius:14px;background:rgba(12,14,20,.86);font:600 14px system-ui';
    for (const [name, run] of CombatAudioEngine.DEMO) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = name;
      b.style.cssText = 'flex:1 1 30%;min-height:48px;border:1px solid #475069;border-radius:10px;background:#232a3b;color:#fff;font:inherit;touch-action:manipulation';
      b.addEventListener('click', async () => { await engine.unlock(); run(engine); }); box.appendChild(b);
    }
    (parent || document.body).appendChild(box);
    return () => box.remove();
  };

  root.CombatAudioEngine = CombatAudioEngine;
  if (typeof module !== 'undefined' && module.exports) module.exports = CombatAudioEngine;
})(typeof globalThis !== 'undefined' ? globalThis : window);
