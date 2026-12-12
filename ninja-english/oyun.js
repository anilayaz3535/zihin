/* Ninja English · oyun motoru
   Hücum: Türkçe cümleyi İngilizce kur; her kelime için havaya fırlayan 3 karodan doğrusunu parmağınla kes.
   Savunma: rakibin cümlesinde 1 hatalı kelime var; onu kes, saldırıyı savuştur.
   Eski iPhone'lar için: ES2015 düzeyinde yazıldı (?. ?? yok), Pointer yerine touch + mouse olayları. */
(function () {
  'use strict';
  var C = window.NE_ICERIK;
  var HATALAR = window.NE_HATALAR || [];
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function secRastgele(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function karistir(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function kacis(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hexRgb(h) {
    if (h.charAt(0) !== '#') { var m = h.match(/[\d.]+/g) || [0, 0, 0]; return [+m[0], +m[1], +m[2]]; }
    h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
  }
  function ekranAcik(id) { var e = document.getElementById(id); return !!e && e.className.indexOf('acik') >= 0; }
  function rgba(h, a) { var c = hexRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function koyu(h, k) { var c = hexRgb(h); return 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')'; }
  function acik(h, k) { var c = hexRgb(h); return 'rgb(' + Math.round(c[0] + (255 - c[0]) * k) + ',' + Math.round(c[1] + (255 - c[1]) * k) + ',' + Math.round(c[2] + (255 - c[2]) * k) + ')'; }
  function tokenle(s) { return s.replace(/[.,!?;:"“”]/g, ' ').split(/\s+/).filter(Boolean); }
  function buyukHarf(s) { return s ? s.charAt(0).toLocaleUpperCase('en-US') + s.slice(1) : s; }

  /* ================================================================ kayıt */
  var KAYIT = 'ne_kayit_v1';
  function bosKayit() {
    return {
      v: 3, baslangic: null, acik: {}, yildiz: {}, rehber: false, gorulen: {}, hatalar: [], istat: { duello: 0, zafer: 0 }, ayar: { muzik: true, efekt: true, ses: true, titresim: true, sarsinti: true, kalite: true },
      xp: 0, altin: 0, seri: { gun: '', sayi: 0, enIyi: 0 }, gunluk: { tarih: '' }, tekrar: [], rekor: { hiz: 0, sonsuz: 0 },
      kozmetik: { atki: 'kizil', iz: 'buz', kiyafet: 'gece', kafa: 'bant', kilic: 'celik', sahip: { atki: { kizil: 1 }, iz: { buz: 1 }, kiyafet: { gece: 1 }, kafa: { bant: 1 }, kilic: { celik: 1 } } },
      esya: { zaman: 0 }, klan: null, altinD: { esik: 0, bekleyen: null, kazanilan: 0, kaybedilen: 0 },
      // kel: kelime durumu { kelime: [kutu 1-6, vade (dakika), hata] } · ders: görülen dojo dersleri
      kel: {}, ders: {}, kelRehber: false, rozetRehber: false, dinleRehber: false
    };
  }
  function kayitYukle() {
    var d = bosKayit();
    try {
      var s = localStorage.getItem(KAYIT);
      if (s) {
        var k = JSON.parse(s);
        if (!k.v) k.v = 1;
        var altinDYok = !k.altinD;
        for (var x in d) if (!(x in k)) k[x] = d[x];
        for (var a in d.ayar) if (!(a in k.ayar)) k.ayar[a] = d.ayar[a];
        if (!k.kozmetik.sahip) k.kozmetik.sahip = { atki: { kizil: 1 }, iz: { buz: 1 } };
        if (!k.kozmetik.sahip.atki) k.kozmetik.sahip.atki = { kizil: 1 };
        if (!k.kozmetik.sahip.iz) k.kozmetik.sahip.iz = { buz: 1 };
        // 0.5: kıyafet, başlık, kılıç, eşyalar, klan, altın düellosu
        ['kiyafet', 'kafa', 'kilic'].forEach(function (t) { var v = { kiyafet: 'gece', kafa: 'bant', kilic: 'celik' }[t]; if (!k.kozmetik[t]) k.kozmetik[t] = v; if (!k.kozmetik.sahip[t]) { k.kozmetik.sahip[t] = {}; k.kozmetik.sahip[t][v] = 1; } });
        if (!k.esya) k.esya = { zaman: 0 };
        if (altinDYok) {
          // eski kayıt: haydut, oyuncu bundan sonra altın kazanınca gelir (güncellemeyi açar açmaz değil)
          var es = 0; while (es < 50 && [300, 600, 1000, 1500, 2200, 3000, 4000, 5500, 7000, 9000][Math.min(es, 9)] + Math.max(0, es - 9) * 2500 <= (k.altin || 0)) es++;
          k.altinD = { esik: es, bekleyen: null, kazanilan: 0, kaybedilen: 0 };
        }
        if (!k.rekor) k.rekor = { hiz: 0, sonsuz: 0 };
        if (!k.kel || typeof k.kel !== 'object') k.kel = {};
        if (!k.ders || typeof k.ders !== 'object') k.ders = {};
        return k;
      }
    } catch (e) { }
    return d;
  }
  var kayit = kayitYukle();
  // kayıt: tarayıcı deposu + uygulamada yerel yedek (iOS, yer daralınca WebView deposunu silebilir; yedekten geri gelir)
  function kaydet() { kayit.yazildi = Date.now(); var j = JSON.stringify(kayit); try { localStorage.setItem(KAYIT, j); } catch (e) { } if (window.__NE_yedekle) window.__NE_yedekle(j); }

  // genel yol A1–C2; sınav ve hayat yolları ayrı, genel ilerlemeyi etkilemez
  var SEVIYELER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  var SEVIYE = {}; (C.seviyeler || []).forEach(function (s) { SEVIYE[s.code] = s; });
  function seviyeZor(l) { var s = SEVIYE[l]; return s ? s.zor : Math.max(0, SEVIYELER.indexOf(l)); }
  function seviyeYol(l) { var s = SEVIYE[l]; return s ? s.yol : 'genel'; }
  function seviyeAd(l) { var s = SEVIYE[l]; return s ? s.ad : l; }
  var RAKIP_DIZIN = {}; C.rivals.forEach(function (r, i) { r.sira = i; RAKIP_DIZIN[r.id] = r; });
  var seviyeOnbellek = {};
  function seviyeRakipleri(l) { return seviyeOnbellek[l] || (seviyeOnbellek[l] = C.rivals.filter(function (r) { return r.lvl === l; })); }
  function rakipBul(id) { return RAKIP_DIZIN[id] || null; }
  function sonrakiRakip(r) {
    var l = seviyeRakipleri(r.lvl), i = l.indexOf(r);
    if (i >= 0 && i + 1 < l.length) return l[i + 1];
    var si = SEVIYELER.indexOf(r.lvl);
    if (si >= 0 && si + 1 < SEVIYELER.length) return seviyeRakipleri(SEVIYELER[si + 1])[0] || null;
    return null;
  }
  function rakipAcikMi(r) {
    if (!r) return false;
    if (kayit.acik[r.id]) return true;
    // sınav ve hayat yollarının ilk dojosu hep açık
    return seviyeYol(r.lvl) !== 'genel' && seviyeRakipleri(r.lvl)[0] === r;
  }
  function seviyeAcikMi(l) { return seviyeRakipleri(l).some(rakipAcikMi); }
  function cumleliMi(r) { return !r.karma && (C.sentences[r.id] || []).length > 0; }
  function rakipAyar(r) {
    var li = seviyeZor(r.lvl), n = Math.min(6, r.n || 0), boss = (r.usta || 0) > 0;
    return {
      can: r.usta === 2 ? 200 : boss ? 160 : r.id === 'A1-1' ? 100 : 120 + li * 8,
      asili: Math.max(1.6, 2.9 - n * 0.13 - li * 0.17),
      savunma: function (k) { return Math.max(3.6, 7.2 - n * 0.25 - li * 0.4 + k * 0.38); },
      hasar: 16 + li * 2 + (boss ? 4 : 0),
      boss: boss
    };
  }
  var cumleOnbellek = {};
  // cümle: [Türkçe, İngilizce, "çeldirici1|çeldirici2~..." (her kelime için), "kategori,kodları"]
  function cumleler(id) {
    if (cumleOnbellek[id]) return cumleOnbellek[id];
    var ham = C.sentences[id] || [];
    var out = ham.map(function (s, i) {
      var t = tokenle(s[1]), d = s[2].split('~'), c = s[3] ? s[3].split(',') : [];
      return {
        i: i, kaynak: id, tr: s[0], en: s[1],
        w: t.map(function (x, k) { var o = (d[k] || '').split('|'); return [x, o[0] || '', o[1] || '']; }),
        c: c.length === t.length ? c : t.map(function () { return 'W'; })
      };
    });
    cumleOnbellek[id] = out;
    return out;
  }

  /* ================================================================ ses */
  var Ses = (function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    var ctx = null, ana, muzikG, efektG, kisG, tampon = {};
    var PAD = 0.5, DONGU = { duello: 1693440 / 44100, menu: 1176000 / 44100 };
    var EFEKT = ['kes', 'savur', 'yanlis', 'darbe', 'bitirici', 'savustur', 'gong', 'kelime', 'tik', 'zafer', 'yenilgi', 'yukle', 'atilma'];
    var MUZIK = ['menu', 'muzik-1', 'muzik-2', 'muzik-3'];
    var istenen = null, menuK = null, menuG = null, katK = [], katG = [], yogun = 0;
    function rampa(p, h, s) {
      if (!ctx) return;
      var t = ctx.currentTime;
      try { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(h, t + s); } catch (e) { p.value = h; }
    }
    function baslat() {
      if (ctx || !AC) return;
      try { ctx = new AC(); } catch (e) { ctx = null; return; }
      ana = ctx.createGain(); ana.connect(ctx.destination);
      kisG = ctx.createGain(); kisG.connect(ana);
      muzikG = ctx.createGain(); muzikG.gain.value = kayit.ayar.muzik ? 0.75 : 0; muzikG.connect(kisG);
      efektG = ctx.createGain(); efektG.gain.value = kayit.ayar.efekt ? 1 : 0; efektG.connect(ana);
      try { var b = ctx.createBuffer(1, 1, 22050); var s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) { }
      var sira = EFEKT.concat(MUZIK), i = 0;
      (function sonraki() {
        if (i >= sira.length) return;
        var ad = sira[i++];
        yukle(ad, function () { if (ad === 'menu' || ad === 'muzik-3') muzik(istenen, true); sonraki(); });
      })();
    }
    function yukle(ad, bitti) {
      // tek dosya sürümü: sesler sayfanın içine gömülü (window.NE_SESLER, base64)
      var gomulu = window.NE_SESLER && window.NE_SESLER[ad];
      if (gomulu) {
        try {
          var ikili = atob(gomulu), u8 = new Uint8Array(ikili.length);
          for (var i = 0; i < ikili.length; i++) u8[i] = ikili.charCodeAt(i);
          ctx.decodeAudioData(u8.buffer, function (buf) { tampon[ad] = buf; bitti(); }, function () { bitti(); });
        } catch (e) { bitti(); }
        return;
      }
      var x = new XMLHttpRequest();
      x.open('GET', 'ses/' + ad + '.mp3', true);
      x.responseType = 'arraybuffer';
      x.onload = function () {
        if (!x.response) { bitti(); return; }
        try {
          ctx.decodeAudioData(x.response, function (buf) { tampon[ad] = buf; bitti(); }, function () { bitti(); });
        } catch (e) { bitti(); }
      };
      x.onerror = function () { bitti(); };
      x.send();
    }
    function kaynak(buf, uzun, g) {
      var s = ctx.createBufferSource();
      s.buffer = buf; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + uzun;
      s.connect(g); return s;
    }
    function durdurK(s, g, sure) {
      rampa(g.gain, 0, sure);
      setTimeout(function () { try { s.stop(); } catch (e) { } try { g.disconnect(); } catch (e) { } }, sure * 1000 + 120);
    }
    function muzik(tur, yeniden) {
      istenen = tur;
      if (!ctx) return;
      if (tur === 'menu') {
        if (katK.length) { for (var i = 0; i < katK.length; i++) durdurK(katK[i], katG[i], 1.0); katK = []; katG = []; }
        if (!menuK && tampon.menu) {
          menuG = ctx.createGain(); menuG.gain.value = 0; menuG.connect(muzikG);
          menuK = kaynak(tampon.menu, DONGU.menu, menuG); menuK.start(ctx.currentTime + 0.05, PAD);
          rampa(menuG.gain, 0.85, 1.5);
        }
      } else if (tur === 'duello') {
        if (menuK) { durdurK(menuK, menuG, 0.8); menuK = null; }
        if (!katK.length && tampon['muzik-1'] && tampon['muzik-2'] && tampon['muzik-3']) {
          var t = ctx.currentTime + 0.06;
          for (var k = 0; k < 3; k++) {
            var g = ctx.createGain(); g.gain.value = 0; g.connect(muzikG);
            var s = kaynak(tampon['muzik-' + (k + 1)], DONGU.duello, g); s.start(t, PAD);
            katK.push(s); katG.push(g);
          }
          rampa(katG[0].gain, 1, 1.2);
          yogunluk(yogun, true);
        }
      } else {
        if (menuK) { durdurK(menuK, menuG, 1.0); menuK = null; }
        if (katK.length) { for (var j = 0; j < katK.length; j++) durdurK(katK[j], katG[j], 1.2); katK = []; katG = []; }
      }
    }
    function yogunluk(s, zorla) {
      if (s === yogun && !zorla) return;
      yogun = s;
      if (katG.length < 3) return;
      rampa(katG[1].gain, s >= 1 ? 0.95 : 0, s >= 1 ? 0.5 : 1.8);
      rampa(katG[2].gain, s >= 2 ? 1 : 0, s >= 2 ? 0.7 : 2.2);
    }
    function cal(ad, o) {
      if (!ctx || !tampon[ad]) return;
      o = o || {};
      try {
        var s = ctx.createBufferSource(); s.buffer = tampon[ad];
        if (o.hiz) s.playbackRate.value = o.hiz;
        var g = ctx.createGain(); g.gain.value = o.ses == null ? 1 : o.ses;
        s.connect(g); g.connect(efektG);
        s.start(ctx.currentTime + (o.gecikme || 0));
      } catch (e) { }
    }
    function ayarla() {
      if (!ctx) return;
      rampa(muzikG.gain, kayit.ayar.muzik ? 0.75 : 0, 0.3);
      rampa(efektG.gain, kayit.ayar.efekt ? 1 : 0, 0.1);
    }
    function kis(evet) { if (ctx) rampa(kisG.gain, evet ? 0.35 : 1, evet ? 0.2 : 0.6); }
    // iOS telefon görüşmesi / Siri sonrası ses 'interrupted' kalabilir: her dokunuşta yeniden canlandır
    function uyan() { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && ctx.resume) { try { ctx.resume(); } catch (e) { } } }
    function uyu() { if (ctx && ctx.state === 'running' && ctx.suspend) { try { ctx.suspend(); } catch (e) { } } }
    // 0.6: dosyasız, anında sentezlenen efektler (rüzgâr, gök gürültüsü, elektrik, gümbürtü, metal çınlaması, alev, güç toplama, ödül)
    var gurultu = null;
    function gurultuTampon() {
      if (gurultu) return gurultu;
      var n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      return (gurultu = b);
    }
    function zarf(gn, t, a, h, s, d) { gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, h), t + a); gn.gain.setValueAtTime(Math.max(0.0002, h), t + a + s); gn.gain.exponentialRampToValueAtTime(0.0001, t + a + s + d); }
    function sentez(tur, o) {
      if (!ctx) return;
      o = o || {};
      try {
        var t = ctx.currentTime + (o.gecikme || 0), v = o.ses == null ? 0.6 : o.ses, cik = ctx.createGain(); cik.connect(efektG);
        var gn, src, f, osc;
        function gurultuKaynak(sure) { var s = ctx.createBufferSource(); s.buffer = gurultuTampon(); s.start(t, Math.random()); s.stop(t + sure + 0.05); return s; }
        if (tur === 'vuu') { // rüzgâr savrulması
          src = gurultuKaynak(0.45); f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
          f.frequency.setValueAtTime(o.f0 || 400, t); f.frequency.exponentialRampToValueAtTime(o.f1 || 2600, t + 0.18); f.frequency.exponentialRampToValueAtTime(600, t + 0.4);
          gn = ctx.createGain(); zarf(gn, t, 0.06, v * 0.9, 0.05, 0.3); src.connect(f); f.connect(gn); gn.connect(cik);
        } else if (tur === 'gok') { // gök gürültüsü
          src = gurultuKaynak(1.6); f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(140, t + 1.2);
          gn = ctx.createGain(); zarf(gn, t, 0.005, v * 1.3, 0.04, 1.4); src.connect(f); f.connect(gn); gn.connect(cik);
          osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.setValueAtTime(90, t); osc.frequency.exponentialRampToValueAtTime(32, t + 0.8);
          var g2 = ctx.createGain(); zarf(g2, t, 0.01, v * 0.9, 0.05, 0.8); osc.connect(g2); g2.connect(cik); osc.start(t); osc.stop(t + 1);
        } else if (tur === 'zap') { // elektrik
          osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(1400, t); osc.frequency.exponentialRampToValueAtTime(180, t + 0.25);
          var lfo = ctx.createOscillator(); lfo.frequency.value = 55; var lg = ctx.createGain(); lg.gain.value = 600; lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(t + 0.3);
          f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 500;
          gn = ctx.createGain(); zarf(gn, t, 0.005, v * 0.35, 0.05, 0.22); osc.connect(f); f.connect(gn); gn.connect(cik); osc.start(t); osc.stop(t + 0.32);
        } else if (tur === 'gum') { // gümbürtü (yere iniş, ağır darbe)
          osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(38, t + 0.35);
          gn = ctx.createGain(); zarf(gn, t, 0.004, v * 1.1, 0.02, 0.4); osc.connect(gn); gn.connect(cik); osc.start(t); osc.stop(t + 0.5);
          src = gurultuKaynak(0.15); f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
          var g3 = ctx.createGain(); zarf(g3, t, 0.002, v * 0.6, 0.01, 0.12); src.connect(f); f.connect(g3); g3.connect(cik);
        } else if (tur === 'cin') { // kılıç çınlaması
          [2637, 3951, 5274].forEach(function (fr, i) {
            var oo = ctx.createOscillator(); oo.type = 'sine'; oo.frequency.value = fr * (o.hiz || 1);
            var gg = ctx.createGain(); zarf(gg, t, 0.002, v * (0.3 / (i + 1)), 0.01, 0.9 - i * 0.2); oo.connect(gg); gg.connect(cik); oo.start(t); oo.stop(t + 1);
          });
        } else if (tur === 'alev') { // alev püskürmesi
          src = gurultuKaynak(0.7); f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.2); f.frequency.exponentialRampToValueAtTime(500, t + 0.6);
          gn = ctx.createGain(); zarf(gn, t, 0.04, v * 1.1, 0.1, 0.5); src.connect(f); f.connect(gn); gn.connect(cik);
        } else if (tur === 'yuksel') { // güç toplama
          osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(110, t); osc.frequency.exponentialRampToValueAtTime(880, t + (o.sure || 0.5));
          f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(4000, t + (o.sure || 0.5)); f.Q.value = 6;
          gn = ctx.createGain(); zarf(gn, t, (o.sure || 0.5) * 0.8, v * 0.25, 0.02, 0.12); osc.connect(f); f.connect(gn); gn.connect(cik); osc.start(t); osc.stop(t + (o.sure || 0.5) + 0.2);
        } else if (tur === 'odul') { // ödül çınlaması (arpej)
          [0, 4, 7, 12, 16].forEach(function (yari, i) {
            var oo = ctx.createOscillator(); oo.type = 'triangle'; oo.frequency.value = 523.25 * Math.pow(2, yari / 12);
            var gg = ctx.createGain(); zarf(gg, t + i * 0.06, 0.005, v * 0.35, 0.03, 0.35); oo.connect(gg); gg.connect(cik); oo.start(t + i * 0.06); oo.stop(t + i * 0.06 + 0.5);
          });
        } else if (tur === 'para') { // altın şıkırtısı
          [1568, 2093].forEach(function (fr, i) {
            var oo = ctx.createOscillator(); oo.type = 'square'; oo.frequency.value = fr;
            var gg = ctx.createGain(); zarf(gg, t + i * 0.07, 0.002, v * 0.12, 0.02, 0.14); oo.connect(gg); gg.connect(cik); oo.start(t + i * 0.07); oo.stop(t + i * 0.07 + 0.2);
          });
        } else if (tur === 'kalp') { // kalp atışı (son can)
          [0, 0.18].forEach(function (d0, i) {
            var oo = ctx.createOscillator(); oo.type = 'sine'; oo.frequency.setValueAtTime(70, t + d0); oo.frequency.exponentialRampToValueAtTime(40, t + d0 + 0.12);
            var gg = ctx.createGain(); zarf(gg, t + d0, 0.005, v * (i ? 0.6 : 0.9), 0.02, 0.14); oo.connect(gg); gg.connect(cik); oo.start(t + d0); oo.stop(t + d0 + 0.25);
          });
        }
        setTimeout(function () { try { cik.disconnect(); } catch (e) { } }, 2500 + (o.gecikme || 0) * 1000);
      } catch (e) { }
    }
    return { baslat: baslat, muzik: muzik, yogunluk: yogunluk, cal: cal, ayarla: ayarla, kis: kis, uyan: uyan, uyu: uyu, sentez: sentez, hazir: function (ad) { return !!tampon[ad]; } };
  })();

  /* ================================================================ sesli okuma */
  var Konus = (function () {
    var var_ = 'speechSynthesis' in window, ses = null;
    function sec() {
      if (!var_) return;
      var v = speechSynthesis.getVoices() || [];
      var en = v.filter(function (x) { return /^en[-_]US/i.test(x.lang); });
      if (!en.length) en = v.filter(function (x) { return /^en/i.test(x.lang); });
      var tercih = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Ava', 'Allison', 'Alex'];
      ses = null;
      for (var i = 0; i < tercih.length && !ses; i++) for (var j = 0; j < en.length; j++) if (en[j].name.indexOf(tercih[i]) >= 0) { ses = en[j]; break; }
      if (!ses && en.length) ses = en[0];
    }
    if (var_) { sec(); try { speechSynthesis.onvoiceschanged = sec; } catch (e) { } }
    function ac() { if (!var_) return; try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { } }
    function soyle(metin, o) {
      if (!var_ || !kayit.ayar.ses) return false;
      o = o || {};
      try {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(metin);
        u.lang = 'en-US'; u.rate = o.hiz || 0.9; u.pitch = o.ton || 1; if (ses) u.voice = ses;
        Ses.kis(true);
        u.onend = u.onerror = function () { Ses.kis(false); };
        setTimeout(function () { Ses.kis(false); }, 6000);
        speechSynthesis.speak(u);
        return true;
      } catch (e) { return false; }
    }
    // dinleme turları yalnız sesli okuma açıkken ve tarayıcı konuşabiliyorsa
    function hazir() { return var_ && !!kayit.ayar.ses; }
    function sus() { if (var_) { try { speechSynthesis.cancel(); } catch (e) { } Ses.kis(false); } }
    return { ac: ac, soyle: soyle, hazir: hazir, sus: sus };
  })();

  /* ================================================================ 0.6 uygulama köprüsü (Capacitor) ve titreşim */
  // Tarayıcıda hiçbir şey yapmaz; App Store / Google Play sürümünde yerel eklentileri kullanır.
  var Yerel = (function () {
    var onb = {};
    function C() { return window.Capacitor || null; }
    function yerelMi() { var c = C(); try { return !!(c && c.isNativePlatform && c.isNativePlatform()); } catch (e) { return false; } }
    function eklenti(ad) {
      if (!yerelMi()) return null;
      if (onb[ad] !== undefined) return onb[ad];
      var c = C(), p = null;
      try { p = (c.Plugins && c.Plugins[ad]) || (c.registerPlugin ? c.registerPlugin(ad) : null); } catch (e) { p = null; }
      return (onb[ad] = p);
    }
    function platform() { var c = C(); try { return c && c.getPlatform ? c.getPlatform() : 'web'; } catch (e) { return 'web'; } }
    // mağaza değerlendirme penceresi: işletim sistemi kendi sınırını uygular; biz de büyük bir zaferden sonra, en çok 60 günde bir isteriz
    function degerlendir() {
      var p = eklenti('InAppReview'); if (!p || !p.requestReview) return;
      var s = kayit.degerlendirme || 0; if (Date.now() - s < 60 * 864e5) return;
      kayit.degerlendirme = Date.now(); kaydet();
      try { p.requestReview(); } catch (e) { }
    }
    function baslat() {
      if (!yerelMi()) return;
      document.documentElement.className += ' yerel ' + platform();
      geriYukle();
      var sb = eklenti('StatusBar'); try { if (sb) { sb.setStyle && sb.setStyle({ style: 'DARK' }); sb.hide && sb.hide(); } } catch (e) { }
      var sp = eklenti('SplashScreen'); try { if (sp && sp.hide) setTimeout(function () { sp.hide({ fadeOutDuration: 300 }); }, 250); } catch (e) { }
      var app = eklenti('App');
      try {
        if (app && app.addListener) {
          app.addListener('backButton', function () { if (window.__NE_geri) window.__NE_geri(); });
          app.addListener('pause', function () { if (window.__NE_arka) window.__NE_arka(true); yedekle(JSON.stringify(kayit), true); try { Bildirim.planla(); } catch (e) { } });
          app.addListener('resume', function () { if (window.__NE_arka) window.__NE_arka(false); });
        }
      } catch (e) { }
    }
    // ilerleme yedeği: @capacitor/preferences (UserDefaults / SharedPreferences)
    var yedekT = null, bekleyen = null;
    function yedekle(j, hemen) {
      var P = eklenti('Preferences'); if (!P || !P.set) return;
      bekleyen = j || bekleyen; clearTimeout(yedekT);
      yedekT = setTimeout(function () { var v = bekleyen; bekleyen = null; if (v) { try { P.set({ key: KAYIT, value: v }); } catch (e) { } } }, hemen ? 0 : 1200);
    }
    function geriYukle() {
      var P = eklenti('Preferences'); if (!P || !P.get) return;
      try {
        P.get({ key: KAYIT }).then(function (r) {
          if (r && r.value) {
            var y = null; try { y = JSON.parse(r.value); } catch (e) { }
            if (y && (y.yazildi || 0) > (kayit.yazildi || 0) + 1000) { try { localStorage.setItem(KAYIT, r.value); } catch (e) { } location.reload(); }
          } else if (kayit.yazildi) yedekle(JSON.stringify(kayit), true);
        });
      } catch (e) { }
    }
    window.__NE_yedekle = function (j) { if (yerelMi()) yedekle(j); };
    function cik() { var app = eklenti('App'); try { if (app && app.minimizeApp) app.minimizeApp(); else if (app && app.exitApp) app.exitApp(); } catch (e) { } }
    return { yerelMi: yerelMi, eklenti: eklenti, platform: platform, degerlendir: degerlendir, baslat: baslat, cik: cik, yedekle: yedekle, geriYukle: geriYukle };
  })();
  var Titresim = (function () {
    var son = 0;
    function vur(tur) {
      if (kayit.ayar.titresim === false) return;
      var simdi = Date.now(); if (simdi - son < 35 && tur !== 'agir') return; son = simdi;
      try {
        var H = Yerel.eklenti('Haptics');
        if (H) {
          if (tur === 'hata' && H.notification) H.notification({ type: 'ERROR' });
          else if (tur === 'zafer' && H.notification) H.notification({ type: 'SUCCESS' });
          else if (H.impact) H.impact({ style: tur === 'agir' ? 'HEAVY' : tur === 'orta' ? 'MEDIUM' : 'LIGHT' });
          return;
        }
        if (navigator.vibrate) navigator.vibrate(tur === 'agir' ? 38 : tur === 'orta' ? 16 : tur === 'hata' ? [24, 40, 24] : tur === 'zafer' ? [30, 60, 30, 60, 70] : 8);
      } catch (e) { }
    }
    return { vur: vur };
  })();

  /* ================================================================ tuval */
  var cv = $('sahne'), g = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  var L = {};
  var arka = document.createElement('canvas'), on = document.createElement('canvas');
  var DPR_UST = 2;
  function boyutla() {
    DPR = Math.min(window.devicePixelRatio || 1, DPR_UST);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    yerlesim();
    arkaPlanCiz();
  }
  function yerlesim() {
    L.zemin = Math.round(H * 0.868);
    L.boy = clamp(H * 0.19, 88, 168);
    L.senX = W * 0.21; L.rakipX = W * 0.79;
    L.ayX = W * 0.5; L.ayY = H * 0.575; L.ayR = Math.min(W * 0.42, H * 0.245);
    var kart = $('kart');
    var alt = H * 0.27;
    if ($('hud').className.indexOf('acik') >= 0) { var r = kart.getBoundingClientRect(); if (r.height > 0) alt = r.bottom; }
    L.ust = alt + 14;
    L.alt = L.zemin - L.boy * 1.05;
    if (L.alt - L.ust < 170) L.alt = L.ust + 170;
    L.font = W < 350 ? 18 : W < 400 ? 20 : 22;
  }

  /* ================================================================ sahneler: her dojo ayrı mekân */
  // gok: gökyüzü renk durakları (üstten alta) · isik: ay | gunes | yok · dag: uzaktan yakına 4 dağ rengi
  // yapi: arka plan yapısı · zemin: ninjaların durduğu yer · hava: parçacık türü · kenar: karakterlere vuran ışığın rengi
  var TEMALAR = {
    ay: { ad: 'Ay Işığı Çatısı', gok: ['#04051a', '#0c0f33', '#24184a', '#4a2558', '#7b3f5e', '#3a1d40'], isik: 'ay', ix: 0.5, iy: 0.575, ir: 0.245, iRenk: '#ffe8cc', hale: '#ff9fb0', yildiz: 1, dag: ['#4a3268', '#33224f', '#1f1533', '#120c20'], sis: '#a77aa6', yapi: 'pagoda', zemin: 'cati', hava: 'yaprak', kenar: '205,208,255', govde: '#2a2442' },
    bambu: { ad: 'Bambu Ormanı', gok: ['#020b10', '#051c24', '#0a3036', '#164a44', '#2e6a54', '#0c2420'], isik: 'ay', ix: 0.66, iy: 0.27, ir: 0.12, iRenk: '#eefff0', hale: '#9ff0c8', yildiz: 0.5, dag: ['#1c4640', '#143630', '#0d2824', '#071816'], sis: '#8fd6b4', yapi: 'bambu', zemin: 'ahsap', hava: 'atesbocegi', kenar: '190,255,220', govde: '#1b3834' },
    kar: { ad: 'Karlı Tapınak', gok: ['#030616', '#0b1638', '#1b2c5c', '#3a5288', '#7d93c0', '#24345e'], isik: 'ay', ix: 0.3, iy: 0.34, ir: 0.16, iRenk: '#f4f8ff', hale: '#b8d4ff', yildiz: 1, dag: ['#5a6e9e', '#3e5080', '#28375e', '#16203c'], sis: '#c4d6ff', karDag: 1, yapi: 'torii', zemin: 'kar', hava: 'kar', kenar: '220,235,255', govde: '#26304e' },
    gunbatimi: { ad: 'Kızıl Köprü', gok: ['#1a0b2e', '#4a1a4a', '#a3344e', '#e8613e', '#ffad5c', '#5a2038'], isik: 'gunes', ix: 0.5, iy: 0.69, ir: 0.17, iRenk: '#fff1c8', hale: '#ff8a4a', yildiz: 0, dag: ['#7a2c4e', '#5a1f42', '#3a1432', '#200a1e'], sis: '#ff9a7a', bulut: 'altin', yapi: 'pagoda2', zemin: 'kopru', hava: 'akcaagac', kenar: '255,190,140', govde: '#3a1d2e' },
    selale: { ad: 'Gizli Şelale', gok: ['#020a16', '#062038', '#0d3654', '#1d5a72', '#4a8a9a', '#0e2a3a'], isik: 'ay', ix: 0.74, iy: 0.24, ir: 0.11, iRenk: '#f0fbff', hale: '#9fe0ff', yildiz: 0.8, dag: ['#24506a', '#1a3e56', '#122c40', '#0a1a28'], sis: '#a6e6ff', yapi: 'selale', zemin: 'tas', hava: 'damla', kenar: '200,240,255', govde: '#1c3444' },
    fener: { ad: 'Fener Şenliği', gok: ['#05041a', '#120c38', '#2a1650', '#4a2058', '#7a3450', '#2a1430'], isik: 'ay', ix: 0.8, iy: 0.2, ir: 0.085, iRenk: '#fff4dc', hale: '#ffc890', yildiz: 0.7, dag: ['#3a2450', '#2a1a40', '#1a1030', '#0e0820'], sis: '#ffb070', yapi: 'sehir', zemin: 'cati', hava: 'fener', kenar: '255,210,160', govde: '#2e2236' },
    kiraz: { ad: 'Kiraz Bahçesi', gok: ['#140a26', '#3a1a4e', '#7a3a72', '#c66a8e', '#f2a6b0', '#4a2242'], isik: 'gunes', ix: 0.36, iy: 0.6, ir: 0.15, iRenk: '#fff0f2', hale: '#ffb0c8', yildiz: 0.2, dag: ['#8a4a7a', '#6a3864', '#4a2650', '#2a1430'], sis: '#ffc0d4', yapi: 'kiraz', zemin: 'ahsap', hava: 'yaprakCok', kenar: '255,215,230', govde: '#3a2236' },
    volkan: { ad: 'Ateş Dağı', gok: ['#0a0204', '#1e0608', '#3a0b0c', '#62180f', '#a0321a', '#2a0a08'], isik: 'yok', ix: 0.62, iy: 0.6, ir: 0, iRenk: '#ff7a3a', hale: '#ff5a1a', yildiz: 0, dag: ['#3a1210', '#2a0c0c', '#1a0808', '#0e0404'], sis: '#ff6a3a', bulut: 'duman', yapi: 'volkan', zemin: 'lav', hava: 'kor', kenar: '255,140,90', govde: '#2e1410' },
    firtina: { ad: 'Fırtına Zirvesi', gok: ['#04060c', '#0c1220', '#172034', '#263046', '#3e4a62', '#121826'], isik: 'yok', ix: 0.3, iy: 0.2, ir: 0, iRenk: '#cfe0ff', hale: '#8aa8ff', yildiz: 0, dag: ['#2a3246', '#1e2536', '#141a28', '#0a0e18'], sis: '#8a9ab8', bulut: 'firtina', yapi: 'firtina', zemin: 'islak', hava: 'yagmur', kenar: '190,210,255', govde: '#1e2434', simsek: 1 }
  };
  var RAKIP_TEMA = { 'A1-1': 'bambu', 'A1-2': 'ay', 'A1-3': 'selale', 'A1-4': 'gunbatimi', 'A1-5': 'kiraz', 'A1-6': 'firtina', 'A2-1': 'kiraz', 'A2-2': 'selale', 'A2-3': 'kar', 'A2-4': 'fener', 'A2-5': 'bambu', 'A2-6': 'volkan' };
  var TEMA_DONGU = ['ay', 'bambu', 'kar', 'gunbatimi', 'selale', 'fener', 'kiraz'];
  function rakipTema(r) {
    if (r.tema) return r.tema;
    if (RAKIP_TEMA[r.id]) return RAKIP_TEMA[r.id];
    var l = seviyeRakipleri(r.lvl);
    if (l[l.length - 1] === r) return 'volkan';
    if (r.n === 8) return 'firtina';
    return TEMA_DONGU[(r.n + 3) % TEMA_DONGU.length];
  }
  var tema = TEMALAR.ay, temaAd = 'ay';

  // ---- yardımcılar (boyut parametreli: hem tam ekran hem küçük önizleme çizer)
  function fraktal(n, puruz, tohum) {
    var r = mulberry(tohum), boy = 1;
    while (boy < n) boy *= 2;
    var h = new Array(boy + 1);
    h[0] = r() * 2 - 1; h[boy] = r() * 2 - 1;
    var amp = 1;
    for (var adim = boy; adim > 1; adim /= 2) {
      for (var i = adim / 2; i < boy; i += adim) h[i] = (h[i - adim / 2] + h[i + adim / 2]) / 2 + (r() * 2 - 1) * amp;
      amp *= puruz;
    }
    var m = 0; for (var j = 0; j <= boy; j++) m = Math.max(m, Math.abs(h[j]));
    for (j = 0; j <= boy; j++) h[j] /= m || 1;
    return h;
  }
  function dag(c, w, h, y0, amp, tohum, renk, puruz, kenar, kar) {
    var d = fraktal(128, puruz, tohum), n = d.length - 1, pts = [];
    for (var i = 0; i <= n; i++) pts.push({ x: -2 + (w + 4) * i / n, y: y0 - amp * (0.5 + 0.5 * d[i]) });
    c.beginPath(); c.moveTo(-2, h);
    for (i = 0; i <= n; i++) c.lineTo(pts[i].x, pts[i].y);
    c.lineTo(w + 2, h); c.closePath();
    c.fillStyle = renk; c.fill();
    if (kar) {
      // zirvelerde kar
      c.fillStyle = kar;
      for (i = 1; i < n; i++) {
        var p = pts[i];
        if (p.y < y0 - amp * 0.62 && p.y <= pts[i - 1].y && p.y <= pts[i + 1].y) {
          var gen = (w / n) * 5, der = amp * 0.16;
          c.beginPath(); c.moveTo(p.x - gen, p.y + der); c.lineTo(p.x, p.y - 0.5); c.lineTo(p.x + gen, p.y + der);
          c.quadraticCurveTo(p.x + gen * 0.4, p.y + der * 0.6, p.x, p.y + der * 0.9); c.quadraticCurveTo(p.x - gen * 0.4, p.y + der * 0.6, p.x - gen, p.y + der);
          c.fill();
        }
      }
    }
    if (kenar) {
      c.strokeStyle = kenar; c.lineWidth = 1;
      c.beginPath();
      for (i = 0; i <= n; i++) { if (i) c.lineTo(pts[i].x, pts[i].y); else c.moveTo(pts[i].x, pts[i].y); }
      c.stroke();
    }
    return pts;
  }
  function sisBandi(c, w, y, kalin, renk, alfa) {
    var gr = c.createLinearGradient(0, y - kalin, 0, y + kalin);
    gr.addColorStop(0, rgba(renk, 0)); gr.addColorStop(0.5, rgba(renk, alfa)); gr.addColorStop(1, rgba(renk, 0));
    c.fillStyle = gr; c.fillRect(0, y - kalin, w, kalin * 2);
  }
  // elips biçimli yumuşak leke (kenarlarda tamamen saydam)
  function leke(c, x, y, rx, ry, renk, alfa) {
    if (rx <= 0 || ry <= 0) return;
    c.save(); c.translate(x, y); c.scale(rx / ry, 1);
    var gr = c.createRadialGradient(0, 0, 0, 0, 0, ry);
    gr.addColorStop(0, rgba(renk, alfa)); gr.addColorStop(0.55, rgba(renk, alfa * 0.45)); gr.addColorStop(1, rgba(renk, 0));
    c.fillStyle = gr; c.fillRect(-ry, -ry, ry * 2, ry * 2);
    c.restore();
  }
  function pagoda(c, x, y, s, renk, pencere) {
    c.fillStyle = renk;
    var kat = 5;
    for (var k = 0; k < kat; k++) {
      var w = s * (0.56 - k * 0.075), yy = y - k * s * 0.21, hh = s * 0.12;
      c.fillRect(x - w * 0.33, yy - hh, w * 0.66, hh + 1);
      var sy = yy - hh;
      c.beginPath();
      c.moveTo(x - w * 0.64, sy - s * 0.035);
      c.quadraticCurveTo(x - w * 0.44, sy + s * 0.012, x - w * 0.18, sy - s * 0.03);
      c.lineTo(x, sy - s * 0.075); c.lineTo(x + w * 0.18, sy - s * 0.03);
      c.quadraticCurveTo(x + w * 0.44, sy + s * 0.012, x + w * 0.64, sy - s * 0.035);
      c.lineTo(x + w * 0.56, sy + s * 0.012);
      c.quadraticCurveTo(x, sy + s * 0.004, x - w * 0.56, sy + s * 0.012);
      c.closePath(); c.fill();
      if (pencere && k < 3) {
        for (var p = -1; p <= 1; p += 2) {
          var px = x + p * w * 0.14, py = yy - hh * 0.45;
          leke(c, px, py, s * 0.05, s * 0.05, '#ffb35a', 0.5);
          c.fillStyle = '#ffcf87'; c.fillRect(px - s * 0.01, py - s * 0.018, s * 0.02, s * 0.034);
          c.fillStyle = renk;
        }
      }
    }
    var tepe = y - kat * s * 0.21 - s * 0.08;
    c.fillRect(x - s * 0.008, tepe - s * 0.26, s * 0.016, s * 0.28);
    for (var h2 = 0; h2 < 6; h2++) c.fillRect(x - s * 0.026, tepe - s * 0.04 - h2 * s * 0.035, s * 0.052, s * 0.012);
    c.beginPath(); c.moveTo(x - s * 0.9, y + s * 0.4); c.quadraticCurveTo(x - s * 0.55, y - s * 0.02, x - s * 0.3, y);
    c.lineTo(x + s * 0.32, y); c.quadraticCurveTo(x + s * 0.6, y + s * 0.05, x + s * 0.8, y + s * 0.4); c.closePath(); c.fill();
  }
  function cam(c, x, y, s, renk, tohum) {
    var r = mulberry(tohum);
    c.fillStyle = renk; c.strokeStyle = renk; c.lineCap = 'round';
    var egim = (r() - 0.5) * 0.5;
    c.lineWidth = s * 0.05;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * egim, y - s * 0.5, x + s * egim * 1.6, y - s * 0.95); c.stroke();
    for (var k = 0; k < 5; k++) {
      var t = 0.3 + k * 0.16, yon = k % 2 ? 1 : -1;
      var bx = x + s * egim * 1.6 * t + yon * s * (0.12 + r() * 0.12), by = y - s * 0.95 * t;
      c.lineWidth = s * 0.02;
      c.beginPath(); c.moveTo(x + s * egim * 1.6 * t, by); c.lineTo(bx, by - s * 0.02); c.stroke();
      var w = s * (0.28 - k * 0.035), hh = s * 0.07, pts = [];
      for (var a = 0; a < 10; a++) { var aci = a / 10 * Math.PI * 2, rr = 0.75 + r() * 0.35; pts.push({ x: bx + Math.cos(aci) * w * rr, y: by + Math.sin(aci) * hh * rr * (Math.sin(aci) < 0 ? 1.1 : 0.6) }); }
      c.beginPath(); yumusakYol(c, pts); c.fill();
    }
  }
  function torii(c, x, y, s, renk, kar) {
    c.fillStyle = renk;
    var gen = s * 0.9, yuk = s;
    // direkler
    c.beginPath(); c.moveTo(x - gen * 0.36, y); c.lineTo(x - gen * 0.31, y - yuk * 0.86); c.lineTo(x - gen * 0.25, y - yuk * 0.86); c.lineTo(x - gen * 0.28, y); c.fill();
    c.beginPath(); c.moveTo(x + gen * 0.36, y); c.lineTo(x + gen * 0.31, y - yuk * 0.86); c.lineTo(x + gen * 0.25, y - yuk * 0.86); c.lineTo(x + gen * 0.28, y); c.fill();
    // alt kiriş (nuki)
    c.fillRect(x - gen * 0.42, y - yuk * 0.68, gen * 0.84, yuk * 0.05);
    c.fillRect(x - gen * 0.03, y - yuk * 0.86, gen * 0.06, yuk * 0.18);
    // üst kiriş (kasagi), uçları kalkık
    c.beginPath();
    c.moveTo(x - gen * 0.6, y - yuk * 0.98);
    c.quadraticCurveTo(x, y - yuk * 0.86, x + gen * 0.6, y - yuk * 0.98);
    c.lineTo(x + gen * 0.56, y - yuk * 0.89);
    c.quadraticCurveTo(x, y - yuk * 0.8, x - gen * 0.56, y - yuk * 0.89);
    c.closePath(); c.fill();
    if (kar) {
      c.fillStyle = kar;
      c.beginPath(); c.moveTo(x - gen * 0.6, y - yuk * 0.98);
      c.quadraticCurveTo(x, y - yuk * 0.86, x + gen * 0.6, y - yuk * 0.98);
      c.quadraticCurveTo(x, y - yuk * 0.9, x - gen * 0.6, y - yuk * 0.98); c.fill();
    }
  }
  function bambuSap(c, x, y0, y1, k, renk, tohum) {
    var r = mulberry(tohum);
    c.fillStyle = renk; c.strokeStyle = renk;
    var egri = (r() - 0.5) * k * 6;
    c.beginPath();
    c.moveTo(x - k / 2, y0); c.quadraticCurveTo(x - k / 2 + egri, (y0 + y1) / 2, x - k / 2 + egri * 1.4, y1);
    c.lineTo(x + k / 2 + egri * 1.4, y1); c.quadraticCurveTo(x + k / 2 + egri, (y0 + y1) / 2, x + k / 2, y0); c.closePath(); c.fill();
    // boğumlar
    for (var y = y0 - k * 4; y > y1; y -= k * (5 + r() * 3)) {
      var t = (y0 - y) / (y0 - y1), ox = egri * 2 * t * (1 - t * 0.3);
      c.fillRect(x - k * 0.7 + ox, y, k * 1.4, Math.max(1, k * 0.18));
      if (r() < 0.35) {
        var yon = r() < 0.5 ? -1 : 1;
        for (var l = 0; l < 3; l++) {
          c.beginPath(); var lx = x + ox, ly = y, uz = k * (5 + r() * 4), a = yon * (0.4 + l * 0.35) - Math.PI / 2 * 0.2;
          c.moveTo(lx, ly); c.quadraticCurveTo(lx + Math.cos(a) * uz * 0.5 * yon - k * 0.6, ly + Math.sin(a) * uz * 0.3 - k * 0.5, lx + Math.cos(a) * uz * yon, ly + uz * 0.25 + l * k);
          c.quadraticCurveTo(lx + Math.cos(a) * uz * 0.5 * yon + k * 0.6, ly + Math.sin(a) * uz * 0.3 + k * 0.5, lx, ly); c.fill();
        }
      }
    }
  }
  function kirazAgaci(c, x, y, s, govde, cicek, tohum) {
    var r = mulberry(tohum);
    c.strokeStyle = govde; c.lineCap = 'round';
    var dallar = [];
    function dal(x0, y0, a, uz, kal, d) {
      var x1 = x0 + Math.cos(a) * uz, y1 = y0 + Math.sin(a) * uz;
      c.lineWidth = kal; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (r() - 0.5) * uz * 0.3, (y0 + y1) / 2 + (r() - 0.5) * uz * 0.2, x1, y1); c.stroke();
      if (d <= 0) { dallar.push({ x: x1, y: y1 }); return; }
      dal(x1, y1, a - 0.35 - r() * 0.3, uz * 0.72, kal * 0.68, d - 1);
      dal(x1, y1, a + 0.3 + r() * 0.35, uz * 0.7, kal * 0.66, d - 1);
    }
    dal(x, y, -Math.PI / 2 + (r() - 0.5) * 0.3, s * 0.32, s * 0.06, 3);
    dallar.forEach(function (p) {
      for (var k = 0; k < 4; k++) leke(c, p.x + (r() - 0.5) * s * 0.18, p.y + (r() - 0.5) * s * 0.1, s * (0.1 + r() * 0.08), s * (0.07 + r() * 0.05), cicek, 0.55);
      for (var j = 0; j < 7; j++) { c.fillStyle = rgba(cicek, 0.9); c.beginPath(); c.arc(p.x + (r() - 0.5) * s * 0.22, p.y + (r() - 0.5) * s * 0.12, s * 0.012 + r() * s * 0.012, 0, Math.PI * 2); c.fill(); }
    });
  }
  function ev(c, x, y, s, renk, pencere, r) {
    c.fillStyle = renk;
    c.fillRect(x - s * 0.4, y - s * 0.4, s * 0.8, s * 0.4);
    c.beginPath(); c.moveTo(x - s * 0.58, y - s * 0.36); c.quadraticCurveTo(x - s * 0.3, y - s * 0.44, x, y - s * 0.72); c.quadraticCurveTo(x + s * 0.3, y - s * 0.44, x + s * 0.58, y - s * 0.36); c.lineTo(x + s * 0.5, y - s * 0.32); c.lineTo(x - s * 0.5, y - s * 0.32); c.closePath(); c.fill();
    if (pencere) {
      for (var i = 0; i < 3; i++) if (r() < 0.75) {
        var px = x - s * 0.26 + i * s * 0.26, py = y - s * 0.2;
        leke(c, px, py, s * 0.16, s * 0.12, pencere, 0.35);
        c.fillStyle = acik(pencere, 0.35); c.fillRect(px - s * 0.06, py - s * 0.07, s * 0.12, s * 0.12);
        c.fillStyle = renk; c.fillRect(px - s * 0.005, py - s * 0.07, s * 0.01, s * 0.12);
      }
    }
  }
  function bulutKati(c, w, h, y, kalin, renk, alt, tohum, sayi) {
    var r = mulberry(tohum);
    for (var i = 0; i < sayi; i++) {
      var x = r() * w, rx = w * (0.18 + r() * 0.22), ry = kalin * (0.6 + r() * 0.6), yy = y + (r() - 0.5) * kalin * 1.4;
      leke(c, x, yy, rx, ry, renk, 0.75);
      if (alt) leke(c, x, yy + ry * 0.45, rx * 0.8, ry * 0.35, alt, 0.35);
    }
  }
  function ayCiz(c, ax, ay, R, T, dpr) {
    var ayK = document.createElement('canvas');
    var ks = Math.ceil(R * 2 * dpr) + 2;
    ayK.width = ks; ayK.height = ks;
    var a = ayK.getContext('2d');
    a.setTransform(dpr, 0, 0, dpr, 0, 0);
    a.beginPath(); a.arc(R, R, R, 0, Math.PI * 2); a.clip();
    var yg = a.createRadialGradient(R * 0.8, R * 0.75, R * 0.1, R, R, R);
    yg.addColorStop(0, '#ffffff'); yg.addColorStop(0.65, acik(T.iRenk, 0.2)); yg.addColorStop(0.92, T.iRenk); yg.addColorStop(1, koyu(T.iRenk, 0.85));
    a.fillStyle = yg; a.fillRect(0, 0, R * 2, R * 2);
    var rm = mulberry(5);
    [[0.62, 0.42, 0.26], [0.42, 0.36, 0.18], [0.72, 0.66, 0.2], [0.38, 0.62, 0.16], [0.55, 0.78, 0.12], [0.28, 0.48, 0.1]].forEach(function (d) {
      for (var k = 0; k < 4; k++) leke(a, R * 2 * d[0] + (rm() - 0.5) * R * 0.18, R * 2 * d[1] + (rm() - 0.5) * R * 0.18, R * d[2] * (0.7 + rm() * 0.5), R * d[2] * (0.6 + rm() * 0.4), koyu(T.iRenk, 0.72), 0.1);
    });
    for (var k2 = 0; k2 < 46; k2++) {
      var cx = rm() * R * 2, cy = rm() * R * 2, cr = R * (0.012 + rm() * rm() * 0.07);
      a.fillStyle = rgba(koyu(T.iRenk, 0.6), 0.13); a.beginPath(); a.arc(cx, cy, cr, 0, Math.PI * 2); a.fill();
      a.strokeStyle = 'rgba(255,255,255,0.18)'; a.lineWidth = Math.max(0.6, cr * 0.18);
      a.beginPath(); a.arc(cx + cr * 0.12, cy + cr * 0.12, cr, Math.PI * 0.9, Math.PI * 1.8); a.stroke();
    }
    c.drawImage(ayK, ax - R, ay - R, ks / dpr, ks / dpr);
  }
  function rgbHex(s) { return s; }

  // ---- sahne çizimi: c bağlamına w x h boyutunda arka plan; bilgi döndürür
  function sahneCiz(c, w, h, T, dpr, tohumEk) {
    var bilgi = { zemin: Math.round(h * 0.868), ix: w * T.ix, iy: h * T.iy, ir: Math.min(w, h * 0.58) * T.ir * 1.0 / 0.58 * 0.58 };
    bilgi.ir = Math.min(w * T.ir * 1.71, h * T.ir);
    var z = bilgi.zemin;
    var gr = c.createLinearGradient(0, 0, 0, h);
    var dur = [0, 0.3, 0.55, 0.7, 0.8, 0.92];
    for (var i = 0; i < 6; i++) gr.addColorStop(dur[i], T.gok[i]);
    gr.addColorStop(1, koyu(T.gok[5], 0.5));
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    leke(c, w * 0.25, h * 0.2, w * 0.7, h * 0.08, acik(T.gok[2], 0.15), 0.16);
    // yıldızlar
    if (T.yildiz) {
      var r2 = mulberry(11);
      for (var s = 0; s < 170 * T.yildiz; s++) {
        var sx = r2() * w, sy = r2() * h * 0.6, sr = r2() * r2() * 1.6 + 0.3, al = (0.25 + r2() * 0.7) * (1 - sy / (h * 0.66));
        c.fillStyle = 'rgba(235,238,255,' + al + ')';
        c.beginPath(); c.arc(sx, sy, sr * 0.6, 0, Math.PI * 2); c.fill();
      }
      for (var p2 = 0; p2 < 6 * T.yildiz; p2++) {
        var px = r2() * w, py = r2() * h * 0.4;
        leke(c, px, py, 6, 6, '#cfd8ff', 0.5);
        c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(px - 0.6, py - 5, 1.2, 10); c.fillRect(px - 5, py - 0.6, 10, 1.2);
      }
    }
    var R = bilgi.ir, ax = bilgi.ix, ay = bilgi.iy;
    // ışık kaynağı
    if (T.isik === 'ay') {
      leke(c, ax, ay, R * 3.4, R * 3.4, T.hale, 0.14);
      leke(c, ax, ay, R * 1.9, R * 1.9, T.iRenk, 0.3);
      ayCiz(c, ax, ay, R, T, dpr);
    } else if (T.isik === 'gunes') {
      leke(c, ax, ay, R * 5, R * 2.6, T.hale, 0.35);
      leke(c, ax, ay, R * 2.2, R * 2.2, T.iRenk, 0.45);
      var gg = c.createRadialGradient(ax, ay - R * 0.2, R * 0.1, ax, ay, R);
      gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.7, T.iRenk); gg.addColorStop(1, acik(T.hale, 0.3));
      c.fillStyle = gg; c.beginPath(); c.arc(ax, ay, R, 0, Math.PI * 2); c.fill();
      for (var b = 0; b < 4; b++) leke(c, ax + (b - 1.5) * R * 0.5, ay - R * 0.3 + b * R * 0.28, R * (1.3 + b * 0.2), R * 0.04, T.gok[1], 0.35);
    }
    // bulutlar
    if (T.bulut === 'altin') { bulutKati(c, w, h, h * 0.36, h * 0.03, '#7a2a50', '#ffb070', 41, 7); bulutKati(c, w, h, h * 0.52, h * 0.025, '#a8445a', '#ffd08a', 42, 6); }
    if (T.bulut === 'firtina') { bulutKati(c, w, h, h * 0.12, h * 0.07, '#1a2234', '#3a4660', 51, 10); bulutKati(c, w, h, h * 0.3, h * 0.06, '#222b40', '#46526e', 52, 9); bulutKati(c, w, h, h * 0.46, h * 0.05, '#1c2436', null, 53, 8); }
    if (T.bulut === 'duman') { bulutKati(c, w, h, h * 0.18, h * 0.06, '#2a0e0c', '#a8341a', 61, 9); bulutKati(c, w, h, h * 0.38, h * 0.05, '#3a1410', '#ff5a20', 62, 7); }
    // dağ katmanları ve yapılar
    var kar = T.karDag ? 'rgba(235,242,255,0.85)' : null;
    var kenar = 'rgba(' + T.kenar + ',0.10)';
    var tohum = tohumEk || 0;
    if (T.yapi === 'volkan') {
      // volkan konisi, lav akıntıları, duman
      var vx = w * 0.62, vy = h * 0.5, vt = w * 0.09;
      c.fillStyle = T.dag[0];
      c.beginPath(); c.moveTo(vx - w * 0.75, h * 0.8); c.quadraticCurveTo(vx - w * 0.2, h * 0.62, vx - vt, vy); c.lineTo(vx + vt, vy); c.quadraticCurveTo(vx + w * 0.2, h * 0.62, vx + w * 0.75, h * 0.8); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill();
      leke(c, vx, vy, vt * 2.2, vt * 1.2, '#ff6a20', 0.75);
      leke(c, vx, vy - h * 0.05, vt * 3, h * 0.08, '#ff3a10', 0.25);
      // lav akıntıları: yamaç boyunca akan, ışıyan dereler
      c.lineCap = 'round'; c.lineJoin = 'round';
      var rl = mulberry(71), dereler = [];
      for (var lv = 0; lv < 4; lv++) {
        var yon = lv % 2 ? 1 : -1, lx = vx + yon * vt * (0.2 + rl() * 0.5), ly = vy + 3, yol = [{ x: lx, y: ly }];
        for (var st = 1; st < 9; st++) { ly += h * (0.022 + rl() * 0.01); lx += yon * w * (0.008 + st * 0.004) + (rl() - 0.5) * w * 0.012; yol.push({ x: lx, y: ly }); }
        dereler.push(yol);
      }
      [[7, 'rgba(255,90,20,0.22)'], [3, 'rgba(255,130,40,0.85)'], [1.2, 'rgba(255,225,140,0.95)']].forEach(function (kat) {
        c.strokeStyle = kat[1]; c.lineWidth = kat[0];
        dereler.forEach(function (yol) {
          c.beginPath(); c.moveTo(yol[0].x, yol[0].y);
          for (var q = 1; q < yol.length - 1; q++) { var m = ara(yol[q], yol[q + 1], 0.5); c.quadraticCurveTo(yol[q].x, yol[q].y, m.x, m.y); }
          c.stroke();
        });
      });
      c.globalCompositeOperation = 'lighter';
      leke(c, vx, vy + h * 0.1, w * 0.3, h * 0.1, '#ff4010', 0.18);
      c.globalCompositeOperation = 'source-over';
      bulutKati(c, w, h, vy - h * 0.12, h * 0.05, '#2a1210', '#ff6a30', 63, 5);
    } else {
      dag(c, w, h, h * 0.71, h * 0.09, 21 + tohum, T.dag[0], 0.55, kenar, kar);
    }
    sisBandi(c, w, h * 0.72, h * 0.03, T.sis, 0.22);
    if (T.yapi === 'pagoda') pagoda(c, w * 0.15, h * 0.745, Math.min(w, h) * 0.24, koyu(T.dag[1], 0.9), true);
    if (T.yapi === 'pagoda2') pagoda(c, w * 0.82, h * 0.74, Math.min(w, h) * 0.2, koyu(T.dag[1], 0.8), false);
    if (T.yapi === 'torii') torii(c, w * 0.2, h * 0.79, Math.min(w, h) * 0.34, '#4a1a26', 'rgba(235,242,255,0.9)');
    if (T.yapi === 'selale') {
      // iki uçurum arasında şelale
      var sx0 = w * 0.3, sw = w * 0.12, sy0 = h * 0.32, sy1 = h * 0.8;
      c.fillStyle = T.dag[1];
      c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.36); c.lineTo(sx0 - w * 0.12, h * 0.3); c.lineTo(sx0, sy0 - h * 0.01); c.lineTo(sx0, h); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(sx0 + sw, sy0 - h * 0.01); c.lineTo(sx0 + sw + w * 0.1, h * 0.35); c.lineTo(sx0 + sw + w * 0.22, h * 0.42); c.lineTo(sx0 + sw + w * 0.22, h); c.lineTo(sx0 + sw, h); c.closePath(); c.fill();
      var su = c.createLinearGradient(sx0, 0, sx0 + sw, 0);
      su.addColorStop(0, 'rgba(160,220,255,0.55)'); su.addColorStop(0.5, 'rgba(235,250,255,0.85)'); su.addColorStop(1, 'rgba(160,220,255,0.55)');
      c.fillStyle = su; c.fillRect(sx0, sy0, sw, sy1 - sy0);
      leke(c, sx0 + sw / 2, sy1, sw * 2.2, h * 0.05, '#e8f8ff', 0.6);
      bilgi.selale = { x: sx0, y: sy0, w: sw, h: sy1 - sy0 };
    }
    dag(c, w, h, h * 0.765, h * 0.07, 34 + tohum, T.dag[1], 0.6, 'rgba(' + T.kenar + ',0.07)', kar);
    sisBandi(c, w, h * 0.775, h * 0.025, T.sis, 0.2);
    if (T.yapi === 'bambu') {
      var rb = mulberry(88);
      for (var bb = 0; bb < 16; bb++) bambuSap(c, rb() * w, h * 0.86, h * (0.1 + rb() * 0.2), 3 + rb() * 2, rgba(T.dag[0], 0.9), 500 + bb);
      sisBandi(c, w, h * 0.6, h * 0.12, T.sis, 0.12);
      for (var bn = 0; bn < 9; bn++) bambuSap(c, rb() * w, h * 0.88, -10, 5 + rb() * 3, T.dag[2], 600 + bn);
    }
    if (T.yapi === 'kiraz') {
      kirazAgaci(c, w * 0.12, h * 0.84, h * 0.42, '#2a1424', '#ffb6cf', 701);
      kirazAgaci(c, w * 0.9, h * 0.85, h * 0.36, '#2a1424', '#ffc6da', 702);
      kirazAgaci(c, w * 0.55, h * 0.8, h * 0.2, rgba(T.dag[1], 1), '#ffa8c4', 703);
    }
    if (T.yapi === 'sehir') {
      var rs = mulberry(91);
      for (var e2 = 0; e2 < 9; e2++) ev(c, w * (0.04 + e2 * 0.12) + (rs() - 0.5) * 12, h * (0.8 + rs() * 0.02), h * (0.07 + rs() * 0.03), T.dag[2], '#ffb35a', rs);
      pagoda(c, w * 0.82, h * 0.74, Math.min(w, h) * 0.18, koyu(T.dag[1], 0.9), true);
    }
    // uzak fenerler
    if (T.ad !== 'Fırtına Zirvesi' && T.yapi !== 'volkan') {
      var r3 = mulberry(77);
      var fenRenk = T.zemin === 'kar' ? '#ffd29a' : '#ffb35a';
      for (var f2 = 0; f2 < 7; f2++) {
        var fx = w * (0.35 + r3() * 0.6), fy = h * (0.79 + r3() * 0.03);
        leke(c, fx, fy, 9, 9, fenRenk, 0.45);
        c.fillStyle = '#ffd59a'; c.beginPath(); c.arc(fx, fy, 1.3, 0, Math.PI * 2); c.fill();
      }
    }
    dag(c, w, h, h * 0.82, h * 0.05, 48 + tohum, T.dag[2], 0.62, null, kar ? 'rgba(225,235,255,0.7)' : null);
    if (T.yapi === 'pagoda' || T.yapi === 'pagoda2' || T.yapi === 'torii' || T.yapi === 'selale') {
      for (var t2 = 0; t2 < 6; t2++) cam(c, w * (0.58 + t2 * 0.075) + Math.sin(t2 * 2.3) * 8, h * (0.84 - Math.abs(Math.sin(t2 * 1.4)) * 0.012), h * (0.07 + (t2 % 3) * 0.012), koyu(T.dag[3], 1.15), 300 + t2);
      cam(c, w * 0.04, h * 0.85, h * 0.11, T.dag[3], 401);
    }
    if (T.yapi === 'firtina') for (var t3 = 0; t3 < 4; t3++) cam(c, w * (0.08 + t3 * 0.27), h * 0.85, h * (0.08 + t3 % 2 * 0.02), T.dag[3], 410 + t3);
    dag(c, w, h, h * 0.855, h * 0.03, 63 + tohum, T.dag[3], 0.7, null, null);
    sisBandi(c, w, h * 0.86, h * 0.03, T.sis, 0.22);
    // zemin arkası: korkuluk (köprü ve ahşap güverte)
    if (T.zemin === 'kopru' || T.zemin === 'ahsap') {
      var kRenk = T.zemin === 'kopru' ? '#8a2420' : '#3a2416', kUst = z - h * 0.05;
      c.fillStyle = koyu(kRenk, 0.85);
      c.fillRect(-5, kUst, w + 10, h * 0.009);
      c.fillRect(-5, kUst + h * 0.024, w + 10, h * 0.006);
      for (var kx = 14; kx < w; kx += w / 7) {
        c.fillStyle = koyu(kRenk, 0.8); c.fillRect(kx - 3, kUst - 4, 6, z - kUst + 4);
        if (T.zemin === 'kopru') { c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(kx, kUst - 7, 4.5, 0, Math.PI * 2); c.fill(); c.fillRect(kx - 0.8, kUst - 15, 1.6, 6); }
      }
    }
    // köşe kararması
    var vg = c.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.35, w / 2, h * 0.48, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,0,10,0.55)');
    c.fillStyle = vg; c.fillRect(0, 0, w, h);
    return bilgi;
  }

  // ---- ön plan: ninjaların durduğu zemin
  function zeminCiz(o, w, h, z, T) {
    var ciz = h - z;
    if (T.zemin === 'cati' || T.zemin === 'kar' || T.zemin === 'islak') {
      var dk = document.createElement('canvas'), dw = 22, dh = 18;
      dk.width = dw; dk.height = dh;
      var d = dk.getContext('2d');
      var kg = d.createLinearGradient(0, 0, dw, 0);
      var a1 = T.zemin === 'kar' ? '#1a2238' : '#0b0a16', a2 = T.zemin === 'kar' ? '#3a4a6e' : '#2a2744';
      kg.addColorStop(0, a1); kg.addColorStop(0.3, a2); kg.addColorStop(0.55, koyu(a2, 0.7)); kg.addColorStop(1, a1);
      d.fillStyle = kg; d.fillRect(0, 0, dw, dh);
      d.fillStyle = 'rgba(0,0,0,0.55)'; d.fillRect(0, dh - 3, dw, 3);
      d.fillStyle = 'rgba(' + T.kenar + ',0.16)'; d.fillRect(0, dh - 4, dw, 1);
      if (T.zemin === 'kar') { d.fillStyle = 'rgba(225,235,255,0.22)'; d.fillRect(2, dh - 5.5, dw - 6, 1.5); }
      var desen = o.createPattern(dk, 'repeat');
      o.save(); o.beginPath(); o.rect(-10, z + 14, w + 20, ciz); o.clip(); o.translate(0, z + 14);
      o.fillStyle = desen; o.fillRect(-10, 0, w + 20, ciz); o.restore();
      var kar2 = o.createLinearGradient(0, z + 10, 0, h);
      kar2.addColorStop(0, 'rgba(10,8,22,0)'); kar2.addColorStop(0.35, 'rgba(6,4,14,0.45)'); kar2.addColorStop(1, 'rgba(2,1,6,0.92)');
      o.fillStyle = kar2; o.fillRect(-10, z + 10, w + 20, ciz);
      leke(o, w * 0.5, z + 24, w * 0.45, 14, 'rgb(' + T.kenar + ')', T.zemin === 'islak' ? 0.22 : 0.12);
      var mg = o.createLinearGradient(0, z - 7, 0, z + 14);
      mg.addColorStop(0, T.zemin === 'kar' ? '#6a7aa8' : '#4a4470'); mg.addColorStop(0.18, '#2a2546'); mg.addColorStop(0.7, '#15122a'); mg.addColorStop(1, '#0a0816');
      o.fillStyle = mg; o.fillRect(-10, z - 6, w + 20, 20);
      o.fillStyle = 'rgba(' + T.kenar + ',0.55)'; o.fillRect(-10, z - 6, w + 20, 1);
      for (var tx = 8; tx < w; tx += 24) {
        var tg = o.createRadialGradient(tx - 2, z + 16, 0, tx, z + 18, 7);
        tg.addColorStop(0, '#3a3560'); tg.addColorStop(1, '#100d20');
        o.fillStyle = tg; o.beginPath(); o.arc(tx, z + 18, 6.5, 0, Math.PI * 2); o.fill();
        o.strokeStyle = 'rgba(' + T.kenar + ',0.18)'; o.lineWidth = 1; o.beginPath(); o.arc(tx, z + 18, 4, 0, Math.PI * 2); o.stroke();
      }
      if (T.zemin === 'kar') {
        // mahyada kar yığını
        o.fillStyle = '#e8eefc';
        o.beginPath(); o.moveTo(-10, z - 3);
        var rk = mulberry(13);
        for (var kx = -10; kx <= w + 10; kx += 14) o.quadraticCurveTo(kx + 7, z - 8 - rk() * 4, kx + 14, z - 3);
        o.lineTo(w + 10, z + 1); o.lineTo(-10, z + 1); o.closePath(); o.fill();
        o.fillStyle = 'rgba(140,165,220,0.5)'; o.fillRect(-10, z - 1, w + 20, 2);
      }
      if (T.zemin === 'islak') {
        o.fillStyle = 'rgba(190,210,255,0.12)';
        for (var ix2 = 0; ix2 < 18; ix2++) o.fillRect(Math.random() * w, z + 26 + Math.random() * ciz * 0.5, 18 + Math.random() * 40, 1);
      }
    } else if (T.zemin === 'kopru' || T.zemin === 'ahsap') {
      var kopru = T.zemin === 'kopru';
      // altta su / boşluk
      var alt = o.createLinearGradient(0, z, 0, h);
      alt.addColorStop(0, kopru ? '#2a0e18' : '#0c140f'); alt.addColorStop(1, '#030205');
      o.fillStyle = alt; o.fillRect(-10, z + 10, w + 20, ciz);
      if (kopru) { for (var rf = 0; rf < 14; rf++) { o.fillStyle = 'rgba(255,160,90,' + (0.05 + Math.random() * 0.1) + ')'; o.fillRect(w * 0.5 + (Math.random() - 0.5) * w * 0.5, z + 30 + rf * (ciz / 16), 20 + Math.random() * 60, 1.5); } }
      // güverte ön yüzü
      var on2 = o.createLinearGradient(0, z - 4, 0, z + 20);
      if (kopru) { on2.addColorStop(0, '#d8483a'); on2.addColorStop(0.15, '#a82a22'); on2.addColorStop(1, '#4a0e0c'); }
      else { on2.addColorStop(0, '#6a4a30'); on2.addColorStop(0.15, '#3e2818'); on2.addColorStop(1, '#140c06'); }
      o.fillStyle = on2; o.fillRect(-10, z - 4, w + 20, 22);
      o.fillStyle = 'rgba(' + T.kenar + ',0.5)'; o.fillRect(-10, z - 4, w + 20, 1);
      o.strokeStyle = 'rgba(0,0,0,0.35)'; o.lineWidth = 1;
      for (var pk = 0; pk < w; pk += 46) { o.beginPath(); o.moveTo(pk, z - 3); o.lineTo(pk, z + 18); o.stroke(); }
      if (kopru) { o.fillStyle = '#c9a24a'; for (var gk = 23; gk < w; gk += 46) { o.beginPath(); o.arc(gk, z + 8, 2.6, 0, Math.PI * 2); o.fill(); } }
      // ayaklar
      for (var ay2 = 30; ay2 < w; ay2 += w / 4) { o.fillStyle = kopru ? '#3a0a0a' : '#1a100a'; o.fillRect(ay2, z + 18, 10, ciz); }
    } else {
      // taş çıkıntı (lav: kızgın çatlaklar)
      var lav = T.zemin === 'lav';
      var rt = mulberry(19);
      var tg2 = o.createLinearGradient(0, z - 6, 0, h);
      tg2.addColorStop(0, lav ? '#4a2a22' : '#3a4a58'); tg2.addColorStop(0.1, lav ? '#2a1612' : '#1e2832'); tg2.addColorStop(1, '#050608');
      o.fillStyle = tg2;
      o.beginPath(); o.moveTo(-10, h); o.lineTo(-10, z);
      for (var sx2 = -10; sx2 <= w + 10; sx2 += 18) o.lineTo(sx2, z - rt() * 3);
      o.lineTo(w + 10, h); o.closePath(); o.fill();
      o.strokeStyle = 'rgba(' + T.kenar + ',0.45)'; o.lineWidth = 1;
      o.beginPath(); o.moveTo(-10, z); for (var sx3 = -10; sx3 <= w + 10; sx3 += 18) o.lineTo(sx3, z - 1.5); o.stroke();
      var catlak = [];
      for (var cr = 0; cr < 9; cr++) {
        var cx = rt() * w, cy = z + 10 + rt() * ciz * 0.55, yol2 = [{ x: cx, y: cy }];
        for (var cs = 0; cs < 6; cs++) { cx += 8 + rt() * 14; cy += (rt() - 0.4) * 7; yol2.push({ x: cx, y: cy }); }
        catlak.push(yol2);
      }
      (lav ? [[5, 'rgba(255,80,20,0.25)'], [1.6, 'rgba(255,140,50,0.85)']] : [[1, 'rgba(0,0,0,0.5)']]).forEach(function (kat) {
        o.strokeStyle = kat[1]; o.lineWidth = kat[0]; o.lineCap = 'round'; o.lineJoin = 'round';
        catlak.forEach(function (yol2) { o.beginPath(); yol2.forEach(function (q, j) { if (j) o.lineTo(q.x, q.y); else o.moveTo(q.x, q.y); }); o.stroke(); });
      });
      if (lav) { o.globalCompositeOperation = 'lighter'; leke(o, w * 0.5, z + ciz * 0.5, w * 0.6, ciz * 0.5, '#ff4010', 0.18); o.globalCompositeOperation = 'source-over'; }
      var kar3 = o.createLinearGradient(0, z + 10, 0, h);
      kar3.addColorStop(0, 'rgba(0,0,0,0)'); kar3.addColorStop(1, 'rgba(0,0,0,0.75)');
      o.fillStyle = kar3; o.fillRect(-10, z + 10, w + 20, ciz);
    }
  }

  var bas2 = null, sisler = [], selale = null;
  function arkaPlanCiz() {
    arka.width = cv.width; arka.height = cv.height;
    var c = arka.getContext('2d');
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    var b = sahneCiz(c, W, H, tema, DPR, 0);
    L.ayX = b.ix; L.ayY = b.iy; L.ayR = b.ir;
    if (tema.isik === 'yok') { L.ayX = W * tema.ix; L.ayY = H * tema.iy; }
    selale = b.selale || null;
    on.width = cv.width; on.height = cv.height;
    var o = on.getContext('2d');
    o.setTransform(DPR, 0, 0, DPR, 0, 0);
    zeminCiz(o, W, H, L.zemin, tema);
    // sis şeritleri (hareketli)
    sisler = [];
    for (var s = 0; s < 2; s++) {
      var sk = document.createElement('canvas');
      var sw = Math.round(W * 1.6), shh = Math.round(H * 0.14);
      sk.width = sw; sk.height = shh;
      var sc = sk.getContext('2d');
      var rs = mulberry(900 + s);
      for (var e = 0; e < 12; e++) leke(sc, sw * (0.06 + rs() * 0.88), shh * (0.45 + rs() * 0.15), sw * (0.06 + rs() * 0.07), shh * (0.22 + rs() * 0.12), tema.sis, 0.15);
      sisler.push({ img: sk, x: -rs() * sw * 0.5, y: H * (0.76 + s * 0.06) - shh / 2, w: sw, h: shh, hiz: 6 + s * 5 });
    }
    if (!bas2) {
      bas2 = document.createElement('canvas'); bas2.width = 24; bas2.height = 24;
      var yp = bas2.getContext('2d');
      var ypg = yp.createLinearGradient(0, 0, 24, 24);
      ypg.addColorStop(0, '#ffe1ec'); ypg.addColorStop(1, '#ff9ec0');
      yp.fillStyle = ypg;
      yp.beginPath(); yp.moveTo(12, 2); yp.quadraticCurveTo(22, 8, 13, 22); yp.lineTo(12, 19); yp.lineTo(11, 22); yp.quadraticCurveTo(2, 8, 12, 2); yp.fill();
      yaprakK = document.createElement('canvas'); yaprakK.width = 28; yaprakK.height = 28;
      var yk = yaprakK.getContext('2d');
      var ykg = yk.createLinearGradient(0, 0, 28, 28); ykg.addColorStop(0, '#ffb84a'); ykg.addColorStop(1, '#d8341c');
      yk.fillStyle = ykg; yk.translate(14, 14); yk.beginPath();
      for (var lp = 0; lp < 5; lp++) { var la = -Math.PI / 2 + (lp - 2) * 0.62; yk.lineTo(Math.cos(la) * 12, Math.sin(la) * 12); yk.lineTo(Math.cos(la + 0.31) * 5, Math.sin(la + 0.31) * 5); }
      yk.lineTo(0, 12); yk.closePath(); yk.fill();
    }
  }
  var yaprakK = null;
  function temaAyarla(ad) {
    if (!TEMALAR[ad]) ad = 'ay';
    if (temaAd === ad && arka.width === cv.width) return;
    temaAd = ad; tema = TEMALAR[ad];
    arkaPlanCiz();
    havaKur();
  }

  /* ---------------------------------------------------------------- hava: yaprak, kar, ateş böceği, kor, yağmur, fener */
  var hava = [], simsek = { t: 4, a: 0, yol: null };
  function havaKur() {
    hava = [];
    var n = { yaprak: 22, yaprakCok: 42, akcaagac: 16, kar: 75, atesbocegi: 26, kor: 36, yagmur: 85, damla: 26, fener: 13 }[tema.hava] || 20;
    for (var i = 0; i < n; i++) hava.push(havaParca(tema.hava, true));
  }
  function havaParca(tur, ilk) {
    var p = { tur: tur, x: Math.random() * W, y: ilk ? Math.random() * H : -20, f: Math.random() * 6, s: 1, r: rnd(0, 6), vr: rnd(-2, 2), vx: 0, vy: 0 };
    if (tur === 'yaprak' || tur === 'yaprakCok') { p.vx = rnd(14, 34); p.vy = rnd(18, 40); p.s = rnd(2.5, 5); }
    else if (tur === 'akcaagac') { p.vx = rnd(10, 30); p.vy = rnd(25, 45); p.s = rnd(4, 7); }
    else if (tur === 'kar') { p.vx = rnd(-8, 8); p.vy = rnd(18, 46); p.s = rnd(0.8, 2.6); }
    else if (tur === 'atesbocegi') { p.vx = rnd(-12, 12); p.vy = rnd(-8, 8); p.y = rnd(H * 0.3, H * 0.86); p.s = rnd(1.2, 2.4); }
    else if (tur === 'kor') { p.vx = rnd(-12, 12); p.vy = -rnd(30, 75); if (!ilk) p.y = H + 10; p.s = rnd(1, 2.4); }
    else if (tur === 'yagmur') { p.vx = -110; p.vy = rnd(700, 950); p.s = rnd(10, 22); }
    else if (tur === 'damla') { p.vx = rnd(-6, 6); p.vy = rnd(-14, 4); p.y = ilk ? rnd(H * 0.45, H * 0.9) : H * 0.86; p.s = rnd(1, 2.4); if (selale) { p.x = selale.x + selale.w / 2 + rnd(-60, 60); } }
    else if (tur === 'fener') { p.vx = rnd(-6, 6); p.vy = -rnd(9, 20); if (!ilk) p.y = H * 0.9; else p.y = rnd(H * 0.05, H * 0.9); p.s = rnd(4, 9); }
    return p;
  }
  function havaGuncelle(dt) {
    for (var i = 0; i < hava.length; i++) {
      var p = hava[i];
      p.f += dt;
      if (p.tur === 'yaprak' || p.tur === 'yaprakCok' || p.tur === 'akcaagac') { p.x += (p.vx + Math.sin(p.f * 1.6) * 18) * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
      else if (p.tur === 'kar') { p.x += (p.vx + Math.sin(p.f * 1.3 + p.s) * 10) * dt; p.y += p.vy * dt; }
      else if (p.tur === 'atesbocegi') { p.vx += rnd(-40, 40) * dt; p.vy += rnd(-40, 40) * dt; p.vx *= 0.98; p.vy *= 0.98; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y < H * 0.25) p.vy += 20 * dt; if (p.y > H * 0.86) p.vy -= 20 * dt; }
      else if (p.tur === 'kor') { p.x += (p.vx + Math.sin(p.f * 3 + p.s * 5) * 14) * dt; p.y += p.vy * dt; }
      else { p.x += p.vx * dt; p.y += p.vy * dt; }
      var cik = p.y > H + 30 || p.x > W + 40 || p.x < -40 || (p.tur === 'kor' && p.y < -20) || (p.tur === 'fener' && p.y < -30) || (p.tur === 'damla' && p.f > 3);
      if (p.tur === 'atesbocegi') { if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; cik = false; }
      if (cik) hava[i] = havaParca(p.tur, false);
    }
    // şimşek
    if (tema.simsek) {
      simsek.t -= dt;
      if (simsek.a > 0) simsek.a -= dt * 3.5;
      if (simsek.t <= 0) {
        simsek.t = rnd(4, 8); simsek.a = 1;
        var x = rnd(W * 0.1, W * 0.9), y = 0, yol = [{ x: x, y: y }];
        while (y < H * 0.62) { x += rnd(-30, 30); y += rnd(18, 40); yol.push({ x: x, y: y }); }
        simsek.yol = yol;
        if (D || ekranAcik('ekran-baslik')) Ses.cal('darbe', { ses: 0.35, hiz: 0.45 });
      }
    }
  }
  function havaCiz() {
    var i, p;
    for (i = 0; i < hava.length; i++) {
      p = hava[i];
      if (p.tur === 'yaprak' || p.tur === 'yaprakCok') {
        if (!bas2) continue;
        var k = p.s / 7;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(k, k * (0.45 + 0.55 * Math.abs(Math.sin(p.f * 1.6))));
        g.globalAlpha = 0.55 + p.s / 12; g.drawImage(bas2, -12, -12, 24, 24); g.restore();
      } else if (p.tur === 'akcaagac') {
        if (!yaprakK) continue;
        var k2 = p.s / 10;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(k2, k2 * (0.5 + 0.5 * Math.abs(Math.sin(p.f * 1.4))));
        g.globalAlpha = 0.85; g.drawImage(yaprakK, -14, -14, 28, 28); g.restore();
      } else if (p.tur === 'kar') {
        g.globalAlpha = 0.5 + p.s * 0.18; g.fillStyle = '#f2f6ff';
        g.beginPath(); g.arc(p.x, p.y, p.s, 0, Math.PI * 2); g.fill();
      } else if (p.tur === 'atesbocegi' || p.tur === 'kor' || p.tur === 'damla') {
        var parla = p.tur === 'atesbocegi' ? 0.35 + 0.65 * Math.max(0, Math.sin(p.f * 2.2 + p.s * 7)) : p.tur === 'kor' ? 0.6 + 0.4 * Math.sin(p.f * 12) : 0.5;
        var renk = p.tur === 'atesbocegi' ? '#d9ff7a' : p.tur === 'kor' ? '#ffa03a' : '#e8f8ff';
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = parla;
        var rr = p.s * (p.tur === 'damla' ? 2 : 4), gg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
        gg.addColorStop(0, renk); gg.addColorStop(0.35, rgba(renk, 0.4)); gg.addColorStop(1, rgba(renk, 0));
        g.fillStyle = gg; g.fillRect(p.x - rr, p.y - rr, rr * 2, rr * 2);
        g.globalCompositeOperation = 'source-over';
      } else if (p.tur === 'yagmur') {
        g.globalAlpha = 0.35; g.strokeStyle = '#b8c8e8'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.vx * 0.02, p.y + p.s); g.stroke();
      } else if (p.tur === 'fener') {
        var fs = p.s, sal = Math.sin(p.f * 1.5) * 0.08;
        g.globalAlpha = 1;
        leke(g, p.x, p.y, fs * 3.2, fs * 3.2, '#ffa040', 0.28);
        g.save(); g.translate(p.x, p.y); g.rotate(sal);
        var fg = g.createLinearGradient(0, -fs, 0, fs);
        fg.addColorStop(0, '#ffe3a0'); fg.addColorStop(1, '#ff8a2a');
        g.fillStyle = fg; yuvarlakDortgen(g, -fs * 0.6, -fs * 0.8, fs * 1.2, fs * 1.6, fs * 0.3); g.fill();
        g.fillStyle = 'rgba(120,40,10,0.5)'; g.fillRect(-fs * 0.6, -fs * 0.8, fs * 1.2, fs * 0.15);
        g.restore();
      }
    }
    g.globalAlpha = 1;
  }
  // dinamik dekor: şelale akışı, şimşek
  function dekorCiz() {
    if (selale) {
      var s = selale;
      g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.2;
      for (var i = 0; i < 16; i++) {
        var x = s.x + (i + 0.5) / 16 * s.w, off = (zaman * (180 + (i % 3) * 40) + i * 53) % (s.h * 0.5);
        for (var y = s.y - s.h * 0.5 + off; y < s.y + s.h; y += s.h * 0.5) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s.h * 0.12); g.stroke(); }
      }
      g.restore();
      leke(g, s.x + s.w / 2, s.y + s.h, s.w * (1.8 + 0.2 * Math.sin(zaman * 3)), s.w * 0.6, '#ffffff', 0.35);
    }
    if (tema.simsek && simsek.a > 0 && simsek.yol) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(1, simsek.a);
      for (var k = 0; k < 2; k++) {
        g.strokeStyle = k ? '#ffffff' : 'rgba(150,180,255,0.5)'; g.lineWidth = k ? 1.6 : 6;
        g.beginPath(); simsek.yol.forEach(function (p, j) { if (j) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.stroke();
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  if (!Math.imul) Math.imul = function (a, b) { var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff; return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0); };

  /* ================================================================ ninja iskeleti */
  // Açı kuralı: 0 = aşağı, PI/2 = ileri (yüzün baktığı yön), PI = yukarı, -PI/2 = geri.
  // Gövde açısı t: 0 = dik, + = öne eğik.
  var POZ = {
    hazir: { t: 0.18, h: 0.05, ufa: 0.55, ffa: 1.75, uba: 0.25, fba: 1.95, tfa: 0.42, sfa: -0.08, tba: -0.38, sba: -0.2, k: 2.35 },
    kaldir: { t: 0.0, h: -0.05, ufa: 2.5, ffa: 3.0, uba: 2.2, fba: 2.9, tfa: 0.35, sfa: 0.0, tba: -0.3, sba: -0.15, k: 3.9 },
    vurus: { t: 0.5, h: 0.15, ufa: 1.45, ffa: 1.55, uba: 1.1, fba: 1.4, tfa: 0.95, sfa: 0.15, tba: -0.75, sba: -1.0, k: 1.25 },
    hasar: { t: -0.38, h: -0.32, ufa: 0.9, ffa: 0.3, uba: -0.9, fba: -0.4, tfa: 0.3, sfa: 0.15, tba: -0.25, sba: -0.05, k: 0.5 },
    savun: { t: 0.05, h: -0.05, ufa: 1.25, ffa: 2.35, uba: 0.9, fba: 2.5, tfa: 0.45, sfa: 0.0, tba: -0.45, sba: -0.25, k: 3.05 },
    yuklen: { t: 0.38, h: 0.1, ufa: -0.4, ffa: -1.2, uba: -0.2, fba: -1.0, tfa: 0.7, sfa: -0.15, tba: -0.65, sba: -0.5, k: -1.9 },
    atil: { t: 0.85, h: 0.3, ufa: -0.9, ffa: -1.5, uba: -0.7, fba: -1.3, tfa: 1.25, sfa: 0.45, tba: -0.95, sba: -1.5, k: -1.75 },
    zafer: { t: -0.05, h: -0.12, ufa: 2.85, ffa: 3.05, uba: -0.45, fba: 0.55, tfa: 0.25, sfa: 0.0, tba: -0.22, sba: -0.05, k: 3.14 },
    yenik: { t: 0.95, h: 0.55, ufa: 0.3, ffa: 0.2, uba: 0.1, fba: 0.0, tfa: 1.5, sfa: 0.0, tba: 0.1, sba: -1.5, k: 0.35 },
    firlat: { t: 0.32, h: 0.1, ufa: 1.5, ffa: 1.6, uba: -0.6, fba: -0.2, tfa: 0.6, sfa: 0.0, tba: -0.5, sba: -0.3, k: -2.4 },
    // 0.6 vuruş stilleri
    donus: { t: 0.12, h: 0.0, ufa: 1.62, ffa: 1.58, uba: -1.45, fba: -1.6, tfa: 0.42, sfa: 0.05, tba: -0.42, sba: -0.25, k: 1.6 },
    kivril: { t: 0.95, h: 0.35, ufa: 1.1, ffa: 2.3, uba: 0.9, fba: 2.1, tfa: 2.05, sfa: 0.35, tba: 1.75, sba: 0.15, k: 2.7 },
    dalis: { t: 1.15, h: 0.25, ufa: 1.25, ffa: 1.05, uba: -0.9, fba: -1.2, tfa: 0.85, sfa: -0.35, tba: -1.0, sba: -1.6, k: 0.75 },
    muhur: { t: 0.06, h: 0.12, ufa: 0.95, ffa: 2.55, uba: 0.85, fba: 2.65, tfa: 0.4, sfa: 0.0, tba: -0.4, sba: -0.15, k: 3.05 },
    yukari: { t: -0.18, h: -0.22, ufa: 2.75, ffa: 2.95, uba: -0.7, fba: -0.3, tfa: 0.75, sfa: 0.2, tba: -0.45, sba: -0.65, k: 2.75 },
    kin: { t: 0.55, h: 0.18, ufa: -0.25, ffa: 0.55, uba: 0.15, fba: 0.95, tfa: 1.0, sfa: -0.1, tba: -0.85, sba: -1.0, k: -2.0 },
    diz: { t: 0.75, h: 0.45, ufa: 0.55, ffa: 0.25, uba: 0.2, fba: 0.05, tfa: 1.45, sfa: 0.05, tba: -0.1, sba: -1.55, k: 0.4 }
  };
  var POZ_ANAH = ['t', 'h', 'ufa', 'ffa', 'uba', 'fba', 'tfa', 'sfa', 'tba', 'sba', 'k'];
  function pozKopya(p) { var o = {}; for (var i = 0; i < POZ_ANAH.length; i++) o[POZ_ANAH[i]] = p[POZ_ANAH[i]]; return o; }

  function Ninja(yon, renk) {
    this.yon = yon; this.renk = renk;
    this.x = 0; this.ox = 0; this.oy = 0;
    this.poz = pozKopya(POZ.hazir); this.bas = pozKopya(POZ.hazir); this.hedef = POZ.hazir;
    this.sira = []; this.adimT = 0; this.adimS = 0.2;
    this.zaman = Math.random() * 10; this.yer = 0;
    this.atki1 = []; this.atki2 = []; this.bantU = []; this.kusakU = [];
    this.iz = []; this.izSure = 0; this.parla = 0; this.kizar = 0; this.gorunur = true; this.boyKat = 1;
    this.kz = { kiyafet: 'gece', kafa: 'bant', kilic: 'celik' };
    // 0.6: dönme (takla), yatay dönüş (fırıldak), basılma/esneme, havada fizik, vuruş zaman çizelgesi, kılıç izi, öfke aurası
    this.don = 0; this.donHiz = 0; this.cevir = 1; this.olcekY = 1; this.vy = 0; this.eylem = null;
    this.kilicIz = []; this.izKilic = 0; this.izOzel = null; this.aura = 0; this.alfa = 1;
  }
  // vuruş zaman çizelgesi: olay = [zaman, fn, vuruşMu]; yarıda kesilirse vuruş olayları hemen çalışır (hasar hiç kaybolmaz)
  Ninja.prototype.eylemBaslat = function (sure, olaylar, fn, bitti) {
    this.eylemKes();
    this.eylem = { t: 0, sure: sure, olay: (olaylar || []).slice().sort(function (a, b) { return a[0] - b[0]; }), fn: fn, bitti: bitti, ox0: this.ox, oy0: this.oy, don0: this.don };
    this.vy = 0; this.donHiz = 0;
    return this.eylem;
  };
  Ninja.prototype.eylemKes = function () {
    var e = this.eylem; if (!e) return;
    this.eylem = null;
    for (var i = 0; i < e.olay.length; i++) if (e.olay[i][2]) { var f = e.olay[i][1]; e.olay[i][2] = false; e.olay[i][1] = null; if (f) f(true); }
    this.eylemSon();
    if (e.bitti) e.bitti();
    if (karartma.h > 0) karart(0, 3);
  };
  Ninja.prototype.eylemSon = function () {
    this.don = Math.atan2(Math.sin(this.don), Math.cos(this.don));
    if (this.cevir < 0) this.cevir = 1;
  };
  Ninja.prototype.oynat = function (adimlar) {
    // adimlar: [[pozAdı, süre], ...] ; sonunda hazır duruşa döner
    this.sira = adimlar.slice();
    this.sonraki();
  };
  Ninja.prototype.sonraki = function () {
    var a = this.sira.shift();
    this.bas = pozKopya(this.poz);
    if (!a) { this.hedef = POZ.hazir; this.adimS = 0.35; this.adimT = 0; this.bekle = false; return; }
    this.hedef = POZ[a[0]]; this.adimS = a[1]; this.adimT = 0; this.bekle = !!a[2];
  };
  Ninja.prototype.guncelle = function (dt) {
    this.zaman += dt;
    this.adimT += dt;
    var k = clamp(this.adimT / this.adimS, 0, 1), e = easeOut(k);
    for (var i = 0; i < POZ_ANAH.length; i++) { var a = POZ_ANAH[i]; this.poz[a] = this.bas[a] + (this.hedef[a] - this.bas[a]) * e; }
    if (k >= 1) { if (this.sira.length) this.sonraki(); else if (!this.bekle && this.hedef !== POZ.hazir) this.sonraki(); }
    // vuruş zaman çizelgesi
    var e = this.eylem;
    if (e) {
      e.t += dt;
      while (e.olay.length && e.olay[0][0] <= e.t) { var o = e.olay.shift(); if (o[1]) o[1](false); if (this.eylem !== e) break; }
      if (this.eylem === e) {
        if (e.fn) e.fn(e.t, dt, e);
        if (e.t >= e.sure) { this.eylem = null; this.eylemSon(); if (e.bitti) e.bitti(); }
      }
    } else {
      // serbest: havadaysa yer çekimi, dönme yavaşça düzelir
      if (this.oy < 0 || this.vy < 0) {
        this.vy += 2700 * dt; this.oy += this.vy * dt; this.don += this.donHiz * dt;
        if (this.oy >= 0) { var sert = this.vy; this.oy = 0; this.vy = 0; this.donHiz = 0; if (sert > 380 && this.inis) this.inis(sert); }
      } else {
        this.don *= Math.pow(0.0006, dt); if (Math.abs(this.don) < 0.003) this.don = 0;
      }
      this.cevir += (1 - this.cevir) * Math.min(1, dt * 16);
    }
    this.olcekY += (1 - this.olcekY) * Math.min(1, dt * 11);
    if (this.izKilic > 0) this.izKilic -= dt;
    if (this.izSure > 0) { this.izSure -= dt; this.izSay = (this.izSay || 0) + dt; if (this.izSay > 0.028) { this.izSay = 0; this.iz.push({ poz: pozKopya(this.poz), x: this.x + this.ox, oy: this.oy, a: 0.55, don: this.don, cevir: this.cevir }); } }
    for (var j = this.iz.length - 1; j >= 0; j--) { this.iz[j].a -= dt * 2.6; if (this.iz[j].a <= 0) this.iz.splice(j, 1); }
    this.parla = Math.max(0, this.parla - dt * 2.5);
    this.kizar = Math.max(0, this.kizar - dt * 3);
  };
  Ninja.prototype.eklemler = function (poz, x, oy, ozel) {
    var B = (ozel && ozel.B) || L.boy * this.boyKat, f = this.yon;
    var zemin = ozel && ozel.zemin != null ? ozel.zemin : L.zemin;
    var nefes = !ozel && this.sira.length === 0 && this.hedef === POZ.hazir ? Math.sin(this.zaman * 2.4) : 0;
    var t = poz.t + nefes * 0.025;
    function yonV(a) { return [Math.sin(a) * f, Math.cos(a)]; }
    var leg = function (ta, sa) { var k = yonV(ta), s = yonV(sa); return { kx: k[0] * 0.215 * B, ky: k[1] * 0.215 * B, fx: k[0] * 0.215 * B + s[0] * 0.215 * B, fy: k[1] * 0.215 * B + s[1] * 0.215 * B }; };
    var lf = leg(poz.tfa, poz.sfa), lb = leg(poz.tba, poz.sba);
    var dus = Math.max(lf.ky, lf.fy + 0.035 * B, lb.ky, lb.fy + 0.035 * B);
    var hx = x, hy = zemin - dus + oy + nefes * 0.006 * B;
    var td = [Math.sin(t) * f, -Math.cos(t)];
    var sh = { x: hx + td[0] * 0.29 * B, y: hy + td[1] * 0.29 * B };
    var nk = { x: hx + td[0] * 0.315 * B, y: hy + td[1] * 0.315 * B };
    var hd = [Math.sin(t + poz.h) * f, -Math.cos(t + poz.h)];
    var bas = { x: nk.x + hd[0] * 0.1 * B, y: nk.y + hd[1] * 0.1 * B };
    function kol(ua, fa) { var u = yonV(ua), fo = yonV(fa); var e = { x: sh.x + u[0] * 0.155 * B, y: sh.y + u[1] * 0.155 * B }; return { e: e, h: { x: e.x + fo[0] * 0.145 * B, y: e.y + fo[1] * 0.145 * B } }; }
    var kf = kol(poz.ufa + nefes * 0.03, poz.ffa), kb = kol(poz.uba, poz.fba);
    var kd = yonV(poz.k);
    return {
      B: B, f: f, t: t, zemin: zemin, hip: { x: hx, y: hy }, sh: sh, nk: nk, bas: bas, hd: hd, td: td,
      kf: kf, kb: kb,
      df: { k: { x: hx + lf.kx, y: hy + lf.ky }, a: { x: hx + lf.fx, y: hy + lf.fy } },
      db: { k: { x: hx + lb.kx, y: hy + lb.ky }, a: { x: hx + lb.fx, y: hy + lb.fy } },
      kilic: { a: { x: kf.h.x - kd[0] * 0.1 * B, y: kf.h.y - kd[1] * 0.1 * B }, b: { x: kf.h.x + kd[0] * 0.46 * B, y: kf.h.y + kd[1] * 0.46 * B } }
    };
  };

  /* ---------------------------------------------------------------- çizim yardımcıları */
  function fark(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function birim(v) { var d = Math.sqrt(v.x * v.x + v.y * v.y) || 1; return { x: v.x / d, y: v.y / d }; }
  function dik(v) { return { x: -v.y, y: v.x }; }
  function ara(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
  function topla(a, v, k) { return { x: a.x + v.x * k, y: a.y + v.y * k }; }
  function cizgi(a, b) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
  // ucları yuvarlak, ortası kaslı (şişkin) uzuv
  function uzuvYol(c, a, b, ra, rm, rb) {
    var d = birim(fark(b, a)), n = dik(d), m = ara(a, b, 0.42), aci = Math.atan2(d.y, d.x);
    c.moveTo(a.x + n.x * ra, a.y + n.y * ra);
    c.quadraticCurveTo(m.x + n.x * rm * 1.22, m.y + n.y * rm * 1.22, b.x + n.x * rb, b.y + n.y * rb);
    c.arc(b.x, b.y, rb, aci + Math.PI / 2, aci - Math.PI / 2, true);
    c.quadraticCurveTo(m.x - n.x * rm * 1.22, m.y - n.y * rm * 1.22, a.x - n.x * ra, a.y - n.y * ra);
    c.arc(a.x, a.y, ra, aci - Math.PI / 2, aci + Math.PI / 2, true);
    c.closePath();
  }
  // noktaların orta noktalarından geçen kapalı yumuşak eğri
  function yumusakYol(c, p) {
    var n = p.length, m0 = ara(p[n - 1], p[0], 0.5);
    c.moveTo(m0.x, m0.y);
    for (var i = 0; i < n; i++) { var q = p[(i + 1) % n], m = ara(p[i], q, 0.5); c.quadraticCurveTo(p[i].x, p[i].y, m.x, m.y); }
    c.closePath();
  }
  // giderek incelen kumaş şerit
  function kurdeleYol(c, p, w0, w1) {
    var n = p.length; if (n < 2) return;
    var sol = [], sag = [], i;
    for (i = 0; i < n; i++) {
      var a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)];
      var nn = dik(birim(fark(b, a))), w = w0 + (w1 - w0) * (i / (n - 1));
      sol.push({ x: p[i].x + nn.x * w, y: p[i].y + nn.y * w }); sag.push({ x: p[i].x - nn.x * w, y: p[i].y - nn.y * w });
    }
    c.moveTo(sol[0].x, sol[0].y);
    for (i = 1; i < n; i++) { var m = ara(sol[i - 1], sol[i], 0.5); c.quadraticCurveTo(sol[i - 1].x, sol[i - 1].y, m.x, m.y); }
    c.lineTo(sol[n - 1].x, sol[n - 1].y);
    c.lineTo(p[n - 1].x, p[n - 1].y);
    c.lineTo(sag[n - 1].x, sag[n - 1].y);
    for (i = n - 2; i >= 0; i--) { var m2 = ara(sag[i + 1], sag[i], 0.5); c.quadraticCurveTo(sag[i + 1].x, sag[i + 1].y, m2.x, m2.y); }
    c.lineTo(sag[0].x, sag[0].y); c.closePath();
  }
  // kumaş zinciri (atkı, bant, kuşak uçları): verlet
  function zincir(dizi, n, seg, ax, ay, ruzgar, zaman, faz, yer) {
    var i;
    if (dizi.length !== n) { dizi.length = 0; for (i = 0; i < n; i++) dizi.push({ x: ax + ruzgar * 8 * (i + 1), y: ay + seg * 0.3 * (i + 1), px: ax + ruzgar * 8 * (i + 1), py: ay + seg * 0.3 * (i + 1) }); }
    var px = ax, py = ay;
    for (var j = 0; j < n; j++) {
      var p = dizi[j];
      var vx = (p.x - p.px) * 0.86, vy = (p.y - p.py) * 0.86;
      p.px = p.x; p.py = p.y;
      p.x += vx + ruzgar * (0.55 + j * 0.1) + Math.sin(zaman * 6.5 + j * 0.9 + faz) * 0.12 * (j + 1);
      p.y += vy + 0.32 + Math.sin(zaman * 8.3 + j * 1.3 + faz) * 0.22;
      var dx = p.x - px, dy = p.y - py, d = Math.sqrt(dx * dx + dy * dy) || 1;
      p.x = px + dx / d * seg; p.y = py + dy / d * seg;
      if (yer && p.y > yer) p.y = yer;
      px = p.x; py = p.y;
    }
  }

  /* ---------------------------------------------------------------- ninja çizimi */
  // J: eklemler; boya: { arka, on, kumas, kumasK, detay, kilic } ; sade çizimde (kenar ışığı, atılma izi) yalnız siluet
  Ninja.prototype.figur = function (c, J, boya) {
    var B = J.B, f = J.f, detay = boya.detay;
    var u = { x: J.td[0], y: J.td[1] }, nf = { x: -J.td[1] * f, y: J.td[0] * f };
    function T(uu, nn) { return { x: J.hip.x + u.x * uu * B + nf.x * nn * B, y: J.hip.y + u.y * uu * B + nf.y * nn * B }; }
    var r = 0.08 * B;
    var hu = { x: J.hd[0], y: J.hd[1] }, hf = { x: -J.hd[1] * f, y: J.hd[0] * f };
    function Hd(a, b) { return { x: J.bas.x + hu.x * a * r + hf.x * b * r, y: J.bas.y + hu.y * a * r + hf.y * b * r }; }

    function bacak(k, a, renk, on) {
      var sd = birim(fark(a, k)), fd = { x: sd.y * f, y: -sd.x * f };
      c.fillStyle = renk;
      c.beginPath(); uzuvYol(c, k, a, 0.042 * B, 0.04 * B, 0.028 * B); c.fill();
      c.beginPath();
      yumusakYol(c, [topla(topla(a, fd, -0.03 * B), sd, -0.012 * B), topla(topla(a, fd, 0.025 * B), sd, -0.012 * B), topla(topla(a, fd, 0.088 * B), sd, 0.024 * B),
        topla(topla(a, fd, 0.078 * B), sd, 0.04 * B), topla(topla(a, fd, -0.036 * B), sd, 0.04 * B)]);
      c.fill();
      c.beginPath(); uzuvYol(c, J.hip, k, 0.072 * B, 0.08 * B, 0.056 * B); c.fill();
      var bitis = ara(k, a, 0.5);
      c.beginPath(); uzuvYol(c, k, bitis, 0.056 * B, 0.064 * B, 0.046 * B); c.fill();
      if (detay) {
        c.strokeStyle = 'rgba(150,140,210,' + (on ? 0.16 : 0.08) + ')'; c.lineWidth = Math.max(1, 0.007 * B);
        var n = dik(sd);
        for (var w = 0; w < 3; w++) { var m = ara(k, a, 0.66 + w * 0.1); c.beginPath(); c.moveTo(m.x + n.x * 0.034 * B, m.y + n.y * 0.034 * B - 0.01 * B); c.lineTo(m.x - n.x * 0.034 * B, m.y - n.y * 0.034 * B + 0.01 * B); c.stroke(); }
        var td2 = birim(fark(k, J.hip)), tn = dik(td2);
        c.beginPath(); var f1 = ara(J.hip, k, 0.2), f2 = ara(J.hip, k, 0.95);
        c.moveTo(f1.x + tn.x * 0.02 * B, f1.y + tn.y * 0.02 * B); c.quadraticCurveTo(ara(f1, f2, 0.5).x + tn.x * 0.04 * B, ara(f1, f2, 0.5).y + tn.y * 0.04 * B, f2.x + tn.x * 0.015 * B, f2.y + tn.y * 0.015 * B); c.stroke();
      }
    }
    function kol(K, renk, on) {
      c.fillStyle = renk;
      c.beginPath(); uzuvYol(c, J.sh, K.e, 0.048 * B, 0.052 * B, 0.035 * B); c.fill();
      c.beginPath(); uzuvYol(c, K.e, K.h, 0.037 * B, 0.037 * B, 0.027 * B); c.fill();
      c.beginPath(); c.arc(K.h.x, K.h.y, 0.031 * B, 0, Math.PI * 2); c.fill();
      if (on) { c.beginPath(); c.arc(J.sh.x, J.sh.y, 0.055 * B, 0, Math.PI * 2); c.fill(); }
      if (detay) {
        var d = birim(fark(K.h, K.e)), n = dik(d);
        c.strokeStyle = 'rgba(150,140,210,' + (on ? 0.18 : 0.08) + ')'; c.lineWidth = Math.max(1, 0.006 * B);
        for (var w = 0; w < 3; w++) { var m = ara(K.e, K.h, 0.55 + w * 0.13); c.beginPath(); c.moveTo(m.x + n.x * 0.03 * B, m.y + n.y * 0.03 * B); c.lineTo(m.x - n.x * 0.03 * B + d.x * 0.012 * B, m.y - n.y * 0.03 * B + d.y * 0.012 * B); c.stroke(); }
      }
    }
    function kumaslar(renk1, renk2) {
      c.fillStyle = renk2 || renk1;
      if (this_.atki2.length) { c.beginPath(); kurdeleYol(c, [T(0.31, -0.035)].concat(this_.atki2), 0.026 * B, 0.008 * B); c.fill(); }
      if (this_.kusakU.length) { c.fillStyle = boya.kusak || renk2 || renk1; c.beginPath(); kurdeleYol(c, [T(0.065, -0.075)].concat(this_.kusakU), 0.018 * B, 0.01 * B); c.fill(); }
      c.fillStyle = renk1;
      if (this_.atki1.length) { c.beginPath(); kurdeleYol(c, [T(0.315, -0.025)].concat(this_.atki1), 0.03 * B, 0.01 * B); c.fill(); }
      if (this_.bantU.length && boya.kafa !== 'sapka' && boya.kafa !== 'kabuto') { c.beginPath(); kurdeleYol(c, [Hd(0.45, -1.02)].concat(this_.bantU), 0.016 * B, 0.006 * B); c.fill(); }
    }
    var this_ = this;
    // 1) kumaş uçları (arkada)
    if (boya.kumas) kumaslar(boya.kumas, boya.kumasK);
    // 2) arka kol ve bacak
    kol(J.kb, boya.arka, false);
    bacak(J.db.k, J.db.a, boya.arka, false);
    // 3) gövde ve kalça
    c.fillStyle = boya.on;
    c.beginPath();
    yumusakYol(c, [T(0, 0.076), T(0.1, 0.064), T(0.19, 0.095), T(0.27, 0.09), T(0.33, 0.032), T(0.342, -0.03), T(0.29, -0.09), T(0.17, -0.078), T(0.07, -0.066), T(0, -0.082), T(-0.06, 0)]);
    c.fill();
    c.beginPath(); c.arc(J.hip.x, J.hip.y, 0.072 * B, 0, Math.PI * 2); c.fill();
    // 4) ön bacak
    bacak(J.df.k, J.df.a, boya.on, true);
    // 5) baş (başlık)
    c.fillStyle = boya.on;
    c.beginPath(); uzuvYol(c, J.nk, J.bas, 0.032 * B, 0.03 * B, 0.03 * B); c.fill();
    c.beginPath();
    yumusakYol(c, [Hd(1.02, 0.05), Hd(0.8, 0.74), Hd(0.25, 1.03), Hd(-0.35, 0.96), Hd(-0.86, 0.55), Hd(-1.0, -0.12), Hd(-0.55, -0.96), Hd(0.12, -1.18), Hd(0.72, -0.82)]);
    c.fill();
    if (!detay && boya.kafa && boya.kafa !== 'bant') kafaCiz(c, Hd, r, boya, false);
    // 6) kılıç
    if (boya.kilic) this.kilicCiz(c, J, boya.kilic);
    // 7) ön kol
    kol(J.kf, boya.on, true);
    if (!detay) return;
    // 8) ayrıntılar: kuşak, yaka, bant, göz
    var kusak = boya.kusak || boya.kumasK;
    c.fillStyle = kusak;
    c.beginPath(); yumusakYol(c, [T(0.025, 0.077), T(0.1, 0.066), T(0.1, -0.07), T(0.025, -0.08)]); c.fill();
    c.strokeStyle = boya.kusakSiyah ? '#d6b062' : boya.kusak ? acik(boya.kusak, 0.4) : boya.kumas; c.lineWidth = Math.max(1, 0.006 * B);
    c.beginPath(); var k1 = T(0.098, 0.064), k2 = T(0.098, -0.068); c.moveTo(k1.x, k1.y); c.lineTo(k2.x, k2.y); c.stroke();
    c.fillStyle = boya.kusak || boya.kumas; c.beginPath(); var dg = T(0.062, -0.078); c.arc(dg.x, dg.y, 0.022 * B, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(160,150,220,0.16)'; c.lineWidth = Math.max(1, 0.008 * B);
    c.beginPath(); var y1 = T(0.325, 0.012), y2 = T(0.2, 0.062), y3 = T(0.11, 0.055); c.moveTo(y1.x, y1.y); c.quadraticCurveTo(y2.x, y2.y, y3.x, y3.y); c.stroke();
    // alın bandı (şapka ve miğferin altında kalır)
    if (boya.kafa !== 'sapka' && boya.kafa !== 'kabuto') {
      c.strokeStyle = boya.kumas; c.lineWidth = 0.24 * r; c.lineCap = 'butt';
      var b1 = Hd(0.5, 1.0), b2 = Hd(0.66, 0.0), b3 = Hd(0.46, -1.02);
      c.beginPath(); c.moveTo(b1.x, b1.y); c.quadraticCurveTo(b2.x, b2.y, b3.x, b3.y); c.stroke();
      c.lineCap = 'round';
      c.fillStyle = boya.kumas; c.beginPath(); c.arc(b3.x, b3.y, 0.17 * r, 0, Math.PI * 2); c.fill();
    }
    // maske aralığı ve göz
    var g1 = Hd(0.16, 0.34), g2 = Hd(0.06, 1.0), gm = Hd(0.2, 0.68), gm2 = Hd(0.0, 0.68);
    c.fillStyle = 'rgba(40,34,62,0.9)';
    c.beginPath(); c.moveTo(Hd(0.28, 0.2).x, Hd(0.28, 0.2).y); c.quadraticCurveTo(Hd(0.34, 0.7).x, Hd(0.34, 0.7).y, Hd(0.25, 1.04).x, Hd(0.25, 1.04).y);
    c.lineTo(Hd(-0.06, 1.0).x, Hd(-0.06, 1.0).y); c.quadraticCurveTo(Hd(-0.02, 0.6).x, Hd(-0.02, 0.6).y, Hd(0.02, 0.2).x, Hd(0.02, 0.2).y); c.closePath(); c.fill();
    c.globalCompositeOperation = 'lighter';
    var gg = c.createRadialGradient(gm.x, gm.y, 0, gm.x, gm.y, r * 0.75);
    gg.addColorStop(0, rgba(boya.goz, 0.55)); gg.addColorStop(1, rgba(boya.goz, 0));
    c.fillStyle = gg; c.fillRect(gm.x - r, gm.y - r, r * 2, r * 2);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = acik(boya.goz, 0.65);
    c.beginPath(); c.moveTo(g1.x, g1.y); c.quadraticCurveTo(gm.x, gm.y, g2.x, g2.y); c.quadraticCurveTo(gm2.x, gm2.y, g1.x, g1.y); c.fill();
    // zırh: omuzluk ve göğüs şeridi
    if (boya.zirh) {
      var ud = birim(fark(J.kf.e, J.sh)), un = dik(ud), o1 = topla(J.sh, ud, -0.02 * B), o2 = topla(J.sh, ud, 0.11 * B);
      c.fillStyle = boya.zirhKoyu || '#1a1420';
      c.beginPath(); c.moveTo(o1.x + un.x * 0.06 * B, o1.y + un.y * 0.06 * B); c.lineTo(o2.x + un.x * 0.075 * B, o2.y + un.y * 0.075 * B);
      c.lineTo(o2.x - un.x * 0.075 * B, o2.y - un.y * 0.075 * B); c.lineTo(o1.x - un.x * 0.06 * B, o1.y - un.y * 0.06 * B); c.closePath(); c.fill();
      c.strokeStyle = boya.zirh; c.lineWidth = Math.max(1, 0.008 * B);
      for (var zl = 0; zl < 3; zl++) { var zp = ara(o1, o2, 0.3 + zl * 0.3); c.beginPath(); c.moveTo(zp.x + un.x * (0.062 + zl * 0.005) * B, zp.y + un.y * (0.062 + zl * 0.005) * B); c.lineTo(zp.x - un.x * (0.062 + zl * 0.005) * B, zp.y - un.y * (0.062 + zl * 0.005) * B); c.stroke(); }
      var gz1 = T(0.27, 0.085), gz2 = T(0.27, -0.085), gz3 = T(0.2, 0.09), gz4 = T(0.2, -0.08);
      c.beginPath(); c.moveTo(gz1.x, gz1.y); c.lineTo(gz2.x, gz2.y); c.moveTo(gz3.x, gz3.y); c.lineTo(gz4.x, gz4.y); c.stroke();
    }
    if (boya.kafa && boya.kafa !== 'bant') kafaCiz(c, Hd, r, boya, true);
  };
  // başlıklar: hasır şapka, samuray miğferi (kabuto), tilki maskesi (kitsune), oni maskesi
  function kafaCiz(c, Hd, r, boya, detay) {
    var tur = boya.kafa, p;
    function yol(n) { c.beginPath(); for (var i = 0; i < n.length; i++) { var a = n[i]; if (a[0] === 'M') { p = Hd(a[1], a[2]); c.moveTo(p.x, p.y); } else if (a[0] === 'L') { p = Hd(a[1], a[2]); c.lineTo(p.x, p.y); } else { var k = Hd(a[1], a[2]), q = Hd(a[3], a[4]); c.quadraticCurveTo(k.x, k.y, q.x, q.y); } } c.closePath(); }
    function dolgu(a, b, u1, u2) { if (!detay) return boya.on; var g1 = Hd(u1, 0), g2 = Hd(u2, 0), gr = c.createLinearGradient(g1.x, g1.y, g2.x, g2.y); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; }
    if (tur === 'sapka') {
      yol([['M', 0.6, 2.4], ['Q', 1.25, 1.0, 2.05, -0.1], ['Q', 1.2, -1.2, 0.6, -2.4], ['Q', 0.4, 0, 0.6, 2.4]]);
      c.fillStyle = dolgu('#e2c07a', '#8a6630', 2.0, 0.4); c.fill();
      if (!detay) return;
      c.strokeStyle = 'rgba(80,52,18,0.55)'; c.lineWidth = Math.max(1, 0.06 * r);
      [-1.7, -0.85, 0, 0.85, 1.7].forEach(function (b) { var a1 = Hd(2.0, -0.1), a2 = Hd(0.58, b); c.beginPath(); c.moveTo(a1.x, a1.y); c.lineTo(a2.x, a2.y); c.stroke(); });
      c.strokeStyle = 'rgba(40,24,8,0.85)'; c.lineWidth = Math.max(1, 0.1 * r);
      var k1 = Hd(0.6, 2.4), k2 = Hd(0.4, 0), k3 = Hd(0.6, -2.4); c.beginPath(); c.moveTo(k1.x, k1.y); c.quadraticCurveTo(k2.x, k2.y, k3.x, k3.y); c.stroke();
      c.strokeStyle = 'rgba(30,20,10,0.8)'; c.lineWidth = Math.max(1, 0.05 * r);
      var s1 = Hd(0.45, 0.85), s2 = Hd(-0.95, 0.75); c.beginPath(); c.moveTo(s1.x, s1.y); c.lineTo(s2.x, s2.y); c.stroke();
    } else if (tur === 'kabuto') {
      yol([['M', 0.15, 1.12], ['Q', 1.5, 1.05, 1.3, -0.2], ['Q', 1.2, -1.15, 0.25, -1.25], ['L', -0.6, -1.7], ['L', -0.8, -1.05], ['L', 0.05, -0.72], ['L', 0.3, 0.98]]);
      c.fillStyle = dolgu('#3a3348', '#0c0a12', 1.4, -0.6); c.fill();
      yol([['M', 0.95, 0.75], ['Q', 2.25, 1.65, 2.55, 0.55], ['Q', 1.95, 1.05, 1.05, 0.5]]);
      c.fillStyle = detay ? '#e2b85c' : boya.on; c.fill();
      if (!detay) return;
      c.strokeStyle = '#d6b062'; c.lineWidth = Math.max(1, 0.09 * r);
      var t1 = Hd(0.15, 1.12), t2 = Hd(0.42, 0), t3 = Hd(0.25, -1.25); c.beginPath(); c.moveTo(t1.x, t1.y); c.quadraticCurveTo(t2.x, t2.y, t3.x, t3.y); c.stroke();
      c.lineWidth = Math.max(1, 0.05 * r); c.strokeStyle = 'rgba(214,176,98,0.6)';
      for (var i = 1; i <= 2; i++) { var a = Hd(0.25 - i * 0.28, -1.25 - i * 0.15), b = Hd(0.1 - i * 0.28, -0.8 + i * 0.03); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
      var d = Hd(1.05, 0.92); c.fillStyle = '#ffe2a0'; c.beginPath(); c.arc(d.x, d.y, 0.2 * r, 0, Math.PI * 2); c.fill();
    } else if (tur === 'kitsune' || tur === 'oni') {
      var oni = tur === 'oni';
      if (oni) {
        yol([['M', 0.92, 0.38], ['L', 1.8, 0.62], ['L', 1.0, 0.8]]); c.fillStyle = detay ? '#efe4c8' : boya.on; c.fill();
        yol([['M', 0.98, -0.12], ['L', 1.72, -0.06], ['L', 1.02, 0.2]]); c.fill();
        yol([['M', 0.9, 0.2], ['Q', 1.08, 1.12, 0.25, 1.32], ['L', -0.45, 1.24], ['Q', -0.98, 0.92, -0.86, 0.3], ['Q', 0, 0.12, 0.9, 0.2]]);
        c.fillStyle = dolgu('#e0384a', '#6e0a16', 0.9, -0.8); c.fill();
      } else {
        yol([['M', 0.82, 0.3], ['L', 1.6, 0.55], ['L', 0.98, 0.88]]); c.fillStyle = detay ? '#f6f1e6' : boya.on; c.fill();
        yol([['M', 0.85, 0.22], ['Q', 0.98, 1.05, 0.35, 1.36], ['L', -0.18, 1.66], ['Q', -0.6, 1.28, -0.82, 0.6], ['Q', -0.3, 0.18, 0.85, 0.22]]);
        c.fillStyle = dolgu('#fffaf0', '#cfc6b4', 0.9, -0.8); c.fill();
      }
      if (!detay) return;
      var go1 = Hd(0.3, 0.55), go2 = Hd(0.2, 1.12), gom = Hd(0.42, 0.85);
      c.fillStyle = '#120d18'; c.beginPath(); c.moveTo(go1.x, go1.y); c.quadraticCurveTo(gom.x, gom.y, go2.x, go2.y); c.quadraticCurveTo(Hd(0.12, 0.85).x, Hd(0.12, 0.85).y, go1.x, go1.y); c.fill();
      c.globalCompositeOperation = 'lighter';
      var gg = c.createRadialGradient(gom.x, gom.y, 0, gom.x, gom.y, r * 0.7);
      gg.addColorStop(0, oni ? 'rgba(255,214,90,0.7)' : rgba(boya.goz || '#ffffff', 0.6)); gg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gg; c.fillRect(gom.x - r, gom.y - r, r * 2, r * 2);
      c.globalCompositeOperation = 'source-over';
      c.lineWidth = Math.max(1, 0.08 * r); c.lineCap = 'round';
      if (oni) {
        c.strokeStyle = '#3a0408'; var k1 = Hd(0.62, 0.35), k2 = Hd(0.7, 1.15); c.beginPath(); c.moveTo(k1.x, k1.y); c.lineTo(k2.x, k2.y); c.stroke();
        c.strokeStyle = '#2a0206'; var m1 = Hd(-0.5, 0.55), m2 = Hd(-0.45, 1.2); c.beginPath(); c.moveTo(m1.x, m1.y); c.lineTo(m2.x, m2.y); c.stroke();
        c.fillStyle = '#fff6e6';
        [[0.7], [1.05]].forEach(function (b) { var f1 = Hd(-0.45, b[0] - 0.08), f2 = Hd(-0.45, b[0] + 0.08), f3 = Hd(-0.72, b[0]); c.beginPath(); c.moveTo(f1.x, f1.y); c.lineTo(f2.x, f2.y); c.lineTo(f3.x, f3.y); c.closePath(); c.fill(); });
      } else {
        c.strokeStyle = '#d0283a'; var r1 = Hd(0.62, 0.42), r2 = Hd(0.48, 0.9), r3 = Hd(0.3, 1.22); c.beginPath(); c.moveTo(r1.x, r1.y); c.quadraticCurveTo(r2.x, r2.y, r3.x, r3.y); c.stroke();
        var n1 = Hd(-0.2, 1.62); c.fillStyle = '#1a1018'; c.beginPath(); c.arc(n1.x, n1.y, 0.1 * r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(208,40,58,0.8)'; var w1 = Hd(-0.3, 0.9), w2 = Hd(-0.45, 1.3); c.beginPath(); c.moveTo(w1.x, w1.y); c.lineTo(w2.x, w2.y); c.stroke();
      }
    }
  }
  Ninja.prototype.kilicCiz = function (c, J, renk) {
    var B = J.B, h = J.kf.h, kd = birim(fark(J.kilic.b, h)), kn = dik(kd), f = J.f;
    var pom = J.kilic.a, uc = J.kilic.b;
    var taban = topla(h, kd, 0.026 * B), w = 0.0105 * B, egri = 0.024 * B * f;
    var orta = topla(ara(taban, uc, 0.5), kn, egri);
    if (renk !== 'metal') {
      c.fillStyle = renk;
      c.beginPath(); c.moveTo(pom.x + kn.x * 0.015 * B, pom.y + kn.y * 0.015 * B); c.lineTo(taban.x + kn.x * 0.035 * B, taban.y + kn.y * 0.035 * B);
      c.lineTo(taban.x - kn.x * 0.035 * B, taban.y - kn.y * 0.035 * B); c.lineTo(pom.x - kn.x * 0.015 * B, pom.y - kn.y * 0.015 * B); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(taban.x + kn.x * w, taban.y + kn.y * w); c.quadraticCurveTo(orta.x + kn.x * w, orta.y + kn.y * w, uc.x, uc.y);
      c.quadraticCurveTo(orta.x - kn.x * w, orta.y - kn.y * w, taban.x - kn.x * w, taban.y - kn.y * w); c.closePath(); c.fill();
      return;
    }
    // parlama
    if (this.parla > 0) {
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(150,215,255,' + (0.4 * this.parla) + ')'; c.lineWidth = 0.08 * B; c.lineCap = 'round';
      c.beginPath(); c.moveTo(taban.x, taban.y); c.quadraticCurveTo(orta.x, orta.y, uc.x, uc.y); c.stroke();
      c.globalCompositeOperation = 'source-over';
    }
    // sap (tsuka)
    c.fillStyle = '#16121e';
    c.beginPath(); c.moveTo(pom.x + kn.x * 0.013 * B, pom.y + kn.y * 0.013 * B); c.lineTo(h.x + kn.x * 0.014 * B, h.y + kn.y * 0.014 * B);
    c.lineTo(h.x - kn.x * 0.014 * B, h.y - kn.y * 0.014 * B); c.lineTo(pom.x - kn.x * 0.013 * B, pom.y - kn.y * 0.013 * B); c.closePath(); c.fill();
    c.fillStyle = 'rgba(214,176,98,0.8)';
    for (var i = 1; i <= 3; i++) {
      var m = ara(pom, h, i / 4), s = 0.009 * B;
      c.beginPath(); c.moveTo(m.x + kd.x * s, m.y + kd.y * s); c.lineTo(m.x + kn.x * s * 0.8, m.y + kn.y * s * 0.8); c.lineTo(m.x - kd.x * s, m.y - kd.y * s); c.lineTo(m.x - kn.x * s * 0.8, m.y - kn.y * s * 0.8); c.closePath(); c.fill();
    }
    c.fillStyle = '#b8924a'; c.beginPath(); c.arc(pom.x, pom.y, 0.011 * B, 0, Math.PI * 2); c.fill();
    // ağız (blade)
    var kt = KILIC_RENK[this.kz.kilic] || KILIC_RENK.celik;
    if (kt.isik) {
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = kt.isik; c.lineWidth = 0.05 * B; c.lineCap = 'round';
      c.beginPath(); c.moveTo(taban.x, taban.y); c.quadraticCurveTo(orta.x, orta.y, uc.x, uc.y); c.stroke();
      c.globalCompositeOperation = 'source-over';
    }
    var gr = c.createLinearGradient(taban.x + kn.x * w, taban.y + kn.y * w, taban.x - kn.x * w, taban.y - kn.y * w);
    gr.addColorStop(0, kt.r[0]); gr.addColorStop(0.45, kt.r[1]); gr.addColorStop(1, kt.r[2]);
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(taban.x + kn.x * w, taban.y + kn.y * w); c.quadraticCurveTo(orta.x + kn.x * w, orta.y + kn.y * w, uc.x, uc.y);
    c.quadraticCurveTo(orta.x - kn.x * w, orta.y - kn.y * w, taban.x - kn.x * w, taban.y - kn.y * w); c.closePath(); c.fill();
    c.strokeStyle = kt.kenar || 'rgba(255,255,255,0.9)'; c.lineWidth = Math.max(0.8, 0.004 * B);
    c.beginPath(); c.moveTo(taban.x - kn.x * w * 0.9, taban.y - kn.y * w * 0.9); c.quadraticCurveTo(orta.x - kn.x * w * 0.9, orta.y - kn.y * w * 0.9, uc.x, uc.y); c.stroke();
    // habaki ve tsuba
    c.fillStyle = '#d6b062';
    c.beginPath(); c.moveTo(taban.x + kn.x * w * 1.3, taban.y + kn.y * w * 1.3); c.lineTo(taban.x + kd.x * 0.02 * B + kn.x * w * 1.1, taban.y + kd.y * 0.02 * B + kn.y * w * 1.1);
    c.lineTo(taban.x + kd.x * 0.02 * B - kn.x * w * 1.1, taban.y + kd.y * 0.02 * B - kn.y * w * 1.1); c.lineTo(taban.x - kn.x * w * 1.3, taban.y - kn.y * w * 1.3); c.closePath(); c.fill();
    var ts = topla(h, kd, 0.013 * B);
    c.save(); c.translate(ts.x, ts.y); c.rotate(Math.atan2(kd.y, kd.x));
    c.fillStyle = '#2a2232'; c.strokeStyle = '#c49a4e'; c.lineWidth = Math.max(1, 0.006 * B);
    c.beginPath(); if (c.ellipse) c.ellipse(0, 0, 0.011 * B, 0.036 * B, 0, 0, Math.PI * 2); else c.rect(-0.011 * B, -0.036 * B, 0.022 * B, 0.072 * B); c.fill(); c.stroke();
    c.restore();
  };
  Ninja.prototype.kumasGuncelle = function (J) {
    var B = J.B, f = J.f, u = { x: J.td[0], y: J.td[1] }, nf = { x: -J.td[1] * f, y: J.td[0] * f };
    function T(uu, nn) { return { x: J.hip.x + u.x * uu * B + nf.x * nn * B, y: J.hip.y + u.y * uu * B + nf.y * nn * B }; }
    var r = 0.08 * B, hu = { x: J.hd[0], y: J.hd[1] }, hf = { x: -J.hd[1] * f, y: J.hd[0] * f };
    var ruz = -f * 0.55 * (B / 130);
    var a1 = T(0.315, -0.025), a2 = T(0.31, -0.035), k = T(0.065, -0.075);
    var bq = { x: J.bas.x + hu.x * 0.45 * r - hf.x * 1.02 * r, y: J.bas.y + hu.y * 0.45 * r - hf.y * 1.02 * r };
    zincir(this.atki1, 8, 0.07 * B, a1.x, a1.y, ruz, this.zaman, 0, J.zemin);
    zincir(this.atki2, 7, 0.062 * B, a2.x, a2.y, ruz * 0.9, this.zaman, 2.1, J.zemin);
    zincir(this.bantU, 4, 0.05 * B, bq.x, bq.y, ruz * 1.1, this.zaman, 4.2, J.zemin);
    zincir(this.kusakU, 4, 0.05 * B, k.x, k.y, ruz * 0.7, this.zaman, 1.3, J.zemin);
  };
  Ninja.prototype.boyalar = function (J) {
    var mx = L.ayX - J.hip.x, my = L.ayY - J.hip.y, md = Math.sqrt(mx * mx + my * my) || 1;
    mx /= md; my /= md;
    var gr = g.createLinearGradient(J.hip.x + mx * J.B * 0.3, J.hip.y + my * J.B * 0.3, J.hip.x - mx * J.B * 0.3, J.hip.y - my * J.B * 0.3);
    if (this.kizar > 0) {
      var k = this.kizar;
      gr.addColorStop(0, 'rgb(' + Math.round(40 + 180 * k) + ',' + Math.round(32 + 10 * k) + ',' + Math.round(60 - 20 * k) + ')');
      gr.addColorStop(1, 'rgb(' + Math.round(6 + 120 * k) + ',6,10)');
    } else {
      var ky = KIYAFET_RENK[this.kz.kiyafet];
      if (ky) { gr.addColorStop(0, ky.ust); gr.addColorStop(0.5, ky.orta); gr.addColorStop(1, ky.alt); }
      else { gr.addColorStop(0, tema.govde); gr.addColorStop(0.5, '#0e0c18'); gr.addColorStop(1, '#050409'); }
    }
    var ky2 = KIYAFET_RENK[this.kz.kiyafet];
    return { mx: mx, my: my, on: gr, arka: ky2 ? ky2.arka : '#060509', zirh: ky2 && ky2.zirh, zirhKoyu: ky2 && ky2.zirhKoyu };
  };
  // dönme / fırıldak / basılma dönüşümü: pivot gövdenin ortası, basılma ayaklardan
  Ninja.prototype.donusum = function (J, don, cevir, olcekY) {
    var px = J.hip.x, py = J.hip.y - J.B * 0.12;
    var r = don * this.yon;
    return { px: px, py: py, fy: J.hip.y + J.B * 0.4, c: Math.cos(r), s: Math.sin(r), r: r, sx: cevir, sy: olcekY, var_: Math.abs(r) > 0.0005 || Math.abs(cevir - 1) > 0.0005 || Math.abs(olcekY - 1) > 0.0005 };
  };
  Ninja.prototype.uygula = function (c, t) {
    if (!t.var_) return;
    c.translate(t.px, t.py); c.rotate(t.r); c.scale(t.sx, 1); c.translate(-t.px, -t.py);
    if (t.sy !== 1) { c.translate(t.px, t.fy); c.scale(1 / Math.sqrt(t.sy), t.sy); c.translate(-t.px, -t.fy); }
  };
  // eklem noktasının ekrandaki yeri (dönüşüm uygulanmış)
  Ninja.prototype.dn = function (p) {
    var t = this.tf; if (!t || !t.var_) return { x: p.x, y: p.y };
    var x = p.x, y = p.y;
    if (t.sy !== 1) { x = t.px + (x - t.px) / Math.sqrt(t.sy); y = t.fy + (y - t.fy) * t.sy; }
    x = (x - t.px) * t.sx; y = y - t.py;
    return { x: t.px + x * t.c - y * t.s, y: t.py + x * t.s + y * t.c };
  };
  Ninja.prototype.merkez = function () { var J = this.J || this.eklemler(this.poz, this.x + this.ox, this.oy); return this.dn({ x: (J.sh.x + J.hip.x) / 2, y: (J.sh.y + J.hip.y) / 2 }); };
  Ninja.prototype.omuz = function () { var J = this.J || this.eklemler(this.poz, this.x + this.ox, this.oy); return this.dn(J.sh); };
  Ninja.prototype.basN = function () { var J = this.J || this.eklemler(this.poz, this.x + this.ox, this.oy); return this.dn(J.bas); };
  Ninja.prototype.kilicUc = function () { var J = this.J || this.eklemler(this.poz, this.x + this.ox, this.oy); return this.dn(J.kilic.b); };
  // düz renk siluet (darbe karesi, klon, atılma gölgesi)
  Ninja.prototype.siluet = function (c, renk, J, t) {
    J = J || this.J; if (!J) return;
    t = t || this.tf;
    c.save(); if (t) this.uygula(c, t);
    this.figur(c, J, { arka: renk, on: renk, kumas: renk, kilic: renk, detay: false, kafa: this.kz.kafa });
    c.restore();
  };
  Ninja.prototype.ciz = function () {
    if (!this.gorunur) return;
    var B0 = L.boy * this.boyKat;
    if (this.alfa < 1) g.globalAlpha = this.alfa;
    // iz (atılma gölgeleri)
    for (var i = 0; i < this.iz.length; i++) {
      var s = this.iz[i];
      var Js = this.eklemler(s.poz, s.x, s.oy);
      g.globalAlpha = s.a * 0.42 * this.alfa;
      var ts = this.donusum(Js, s.don || 0, s.cevir == null ? 1 : s.cevir, 1);
      var hr = this.hayaletRenk || (this.hayaletRenk = 'rgb(' + izRenkleri(this)[0] + ')');
      g.save(); this.uygula(g, ts);
      this.figur(g, Js, { arka: hr, on: hr, kilic: hr, detay: false, kafa: this.kz.kafa });
      g.restore();
    }
    g.globalAlpha = this.alfa;
    var J = this.eklemler(this.poz, this.x + this.ox, this.oy);
    this.J = J;
    this.kumasGuncelle(J);
    var tf = this.tf = this.donusum(J, this.don, this.cevir, this.olcekY);
    // gölge: havadayken küçülür ve solar
    var yuk = clamp(1 + this.oy / (B0 * 1.6), 0.3, 1);
    var gl = g.createRadialGradient(J.hip.x, L.zemin, 0, J.hip.x, L.zemin, B0 * 0.3 * yuk);
    gl.addColorStop(0, 'rgba(0,0,0,' + (0.55 * yuk) + ')'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(0, L.zemin); g.scale(1, 0.18); g.translate(0, -L.zemin);
    g.fillStyle = gl; g.fillRect(J.hip.x - B0 * 0.3, L.zemin - B0 * 0.3, B0 * 0.6, B0 * 0.6);
    g.restore();
    // öfke aurası (gövdenin arkasında yanan ışık)
    if (this.aura > 0.01) auraCiz(this, J);
    var b = this.boyalar(J);
    g.save(); this.uygula(g, tf);
    // ay kenar ışığı: aynı siluet, aya doğru kaydırılmış açık renk
    var ofs = Math.max(1.5, J.B * 0.013);
    g.save(); g.translate(b.mx * ofs, b.my * ofs);
    var kr = tema.kenar;
    this.figur(g, J, { arka: 'rgba(' + kr + ',0.3)', on: 'rgba(' + kr + ',0.62)', kumas: 'rgba(' + kr + ',0.5)', kilic: 'rgba(' + kr + ',0.62)', detay: false, kafa: this.kz.kafa });
    g.restore();
    this.figur(g, J, { arka: b.arka, on: b.on, kumas: this.renk, kumasK: koyu(this.renk, 0.55), kusak: this.kusakRenk, kusakSiyah: this.kusakSiyah, kilic: 'metal', goz: this.renk, detay: true, kafa: this.kz.kafa, zirh: b.zirh, zirhKoyu: b.zirhKoyu });
    g.restore();
    g.globalAlpha = 1;
    // kılıç izi örneği (ekran koordinatında el ve kılıç ucu)
    if (this.izKilic > 0) {
      var el = this.dn(J.kf.h), uc = this.dn(J.kilic.b);
      var son = this.kilicIz[this.kilicIz.length - 1];
      if (!son || Math.abs(son.ux - uc.x) + Math.abs(son.uy - uc.y) > 1.5) this.kilicIz.push({ ex: el.x, ey: el.y, ux: uc.x, uy: uc.y, t: zaman });
      if (this.kilicIz.length > 24) this.kilicIz.shift();
    }
  };

  /* ================================================================ karolar (kelime tahtaları) */
  var karoResimOnbellek = {};
  function yuvarlakDortgen(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function karoResim(kelime, tur) {
    var anahtar = tur + '|' + kelime + '|' + L.font + '|' + DPR;
    if (karoResimOnbellek[anahtar]) return karoResimOnbellek[anahtar];
    // uzun yazılar (Türkçe anlamlar, eşleşmeler) biraz küçülür ki tahtalar ekrana sığsın
    var uz = kelime.length, fs = Math.round(L.font * (uz > 26 ? 0.68 : uz > 19 ? 0.76 : uz > 13 ? 0.86 : 1));
    var m = document.createElement('canvas').getContext('2d');
    m.font = '800 ' + fs + 'px NE, -apple-system, sans-serif';
    var tw = m.measureText(kelime).width;
    var parsomen = tur === 'parsomen';
    var w = Math.max(fs * 3.1, Math.ceil(tw + fs * (parsomen ? 2.1 : 1.7))), h = Math.round(fs * 2.3);
    if (tur === 'bomba') { w = h = Math.round(fs * 2.6); }
    var pad = 12;
    var c = document.createElement('canvas');
    c.width = Math.ceil((w + pad * 2) * DPR); c.height = Math.ceil((h + pad * 2) * DPR);
    var x = c.getContext('2d');
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.translate(pad, pad);
    if (tur === 'bomba') {
      var r0 = w * 0.4, cx = w / 2, cy = h * 0.56;
      var kg2 = x.createRadialGradient(cx, cy, r0 * 0.5, cx, cy, r0 * 1.5);
      kg2.addColorStop(0, 'rgba(255,40,40,0.35)'); kg2.addColorStop(1, 'rgba(255,40,40,0)');
      x.fillStyle = kg2; x.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
      var bg2 = x.createRadialGradient(cx - r0 * 0.35, cy - r0 * 0.35, r0 * 0.1, cx, cy, r0);
      bg2.addColorStop(0, '#5a4a70'); bg2.addColorStop(0.5, '#221a30'); bg2.addColorStop(1, '#07050c');
      x.fillStyle = bg2; x.beginPath(); x.arc(cx, cy, r0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(255,90,90,0.8)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r0 - 1, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#3a3046'; x.fillRect(cx - r0 * 0.3, cy - r0 * 1.12, r0 * 0.6, r0 * 0.26);
      x.strokeStyle = '#a07040'; x.lineWidth = 2.5; x.lineCap = 'round';
      x.beginPath(); x.moveTo(cx, cy - r0 * 1.1); x.quadraticCurveTo(cx + r0 * 0.1, cy - r0 * 1.5, cx + r0 * 0.55, cy - r0 * 1.45); x.stroke();
      x.fillStyle = 'rgba(255,235,235,0.92)';
      x.beginPath(); x.arc(cx, cy - r0 * 0.08, r0 * 0.36, 0, Math.PI * 2); x.fill();
      x.fillRect(cx - r0 * 0.2, cy + r0 * 0.15, r0 * 0.4, r0 * 0.2);
      x.fillStyle = '#1a1022';
      x.beginPath(); x.arc(cx - r0 * 0.14, cy - r0 * 0.1, r0 * 0.1, 0, Math.PI * 2); x.arc(cx + r0 * 0.14, cy - r0 * 0.1, r0 * 0.1, 0, Math.PI * 2); x.fill();
      x.fillRect(cx - r0 * 0.02, cy + r0 * 0.16, r0 * 0.04, r0 * 0.18);
      x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(cx - r0 * 0.45, cy - r0 * 0.45, r0 * 0.14, 0, Math.PI * 2); x.fill();
      var sb = { c: c, w: w, h: h, pad: pad, fitil: { x: r0 * 0.55, y: -h / 2 + (h * 0.56 - r0 * 1.45) } };
      karoResimOnbellek[anahtar] = sb;
      return sb;
    }
    // yumuşak gölge
    for (var s = 0; s < 4; s++) { x.fillStyle = 'rgba(0,0,0,' + (0.1 - s * 0.02) + ')'; yuvarlakDortgen(x, -s + 1, 4 + s, w + s * 2 - 2, h, 12 + s); x.fill(); }
    if (parsomen) {
      var kw = fs * 0.42;
      // kâğıt
      var pg = x.createLinearGradient(0, 0, 0, h);
      pg.addColorStop(0, '#fbf3e0'); pg.addColorStop(0.55, '#f1e2c0'); pg.addColorStop(1, '#ddc595');
      x.fillStyle = pg; x.fillRect(kw * 0.6, 2, w - kw * 1.2, h - 4);
      var r = mulberry(kelime.length * 31 + 7);
      for (var l = 0; l < 26; l++) { x.fillStyle = 'rgba(120,80,40,' + (0.03 + r() * 0.05) + ')'; x.fillRect(kw * 0.6 + r() * (w - kw * 1.2), 2 + r() * (h - 4), 1 + r() * 3, 0.8); }
      x.fillStyle = 'rgba(122,29,36,0.85)'; x.fillRect(kw * 0.6, 5, w - kw * 1.2, 1.5); x.fillRect(kw * 0.6, h - 6.5, w - kw * 1.2, 1.5);
      // sarılı uçlar (silindir)
      [0, w - kw].forEach(function (ux) {
        var ug = x.createLinearGradient(ux, 0, ux + kw, 0);
        ug.addColorStop(0, '#5a2a14'); ug.addColorStop(0.35, '#a8653a'); ug.addColorStop(0.6, '#7a4020'); ug.addColorStop(1, '#3a1a0c');
        x.fillStyle = ug; yuvarlakDortgen(x, ux, -3, kw, h + 6, kw / 2); x.fill();
        x.fillStyle = 'rgba(255,220,170,0.25)'; x.fillRect(ux + kw * 0.3, 0, kw * 0.12, h);
      });
      x.fillStyle = '#21121f';
    } else {
      // cilalı siyah ahşap
      var lg = x.createLinearGradient(0, 0, 0, h);
      lg.addColorStop(0, '#2b1d36'); lg.addColorStop(0.5, '#17101f'); lg.addColorStop(1, '#0c0812');
      x.fillStyle = lg; yuvarlakDortgen(x, 0, 0, w, h, 11); x.fill();
      var r2 = mulberry(kelime.length * 17 + 3);
      x.save(); yuvarlakDortgen(x, 0, 0, w, h, 11); x.clip();
      for (var dmr = 0; dmr < 7; dmr++) {
        x.strokeStyle = 'rgba(160,110,190,' + (0.04 + r2() * 0.04) + ')'; x.lineWidth = 1;
        var yy = h * (0.12 + dmr * 0.13) + r2() * 3;
        x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(w * 0.3, yy - 3 + r2() * 6, w * 0.7, yy - 3 + r2() * 6, w, yy + r2() * 2); x.stroke();
      }
      var parlak = x.createLinearGradient(0, 0, 0, h * 0.5);
      parlak.addColorStop(0, 'rgba(255,255,255,0.14)'); parlak.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = parlak; x.fillRect(0, 0, w, h * 0.5);
      x.restore();
      // altın çerçeve + iç çizgi
      var bg = x.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#fff0bf'); bg.addColorStop(0.35, '#e4b45c'); bg.addColorStop(0.7, '#b07a2e'); bg.addColorStop(1, '#e9c47a');
      x.strokeStyle = bg; x.lineWidth = 2; yuvarlakDortgen(x, 1, 1, w - 2, h - 2, 10); x.stroke();
      x.strokeStyle = 'rgba(228,180,92,0.35)'; x.lineWidth = 1; yuvarlakDortgen(x, 4.5, 4.5, w - 9, h - 9, 7); x.stroke();
      // köşe süsleri
      x.strokeStyle = bg; x.lineWidth = 1.6; x.lineCap = 'round';
      var cs = Math.min(9, h * 0.2);
      [[7, 7, 1, 1], [w - 7, 7, -1, 1], [7, h - 7, 1, -1], [w - 7, h - 7, -1, -1]].forEach(function (k) {
        x.beginPath(); x.moveTo(k[0], k[1] + k[3] * cs); x.lineTo(k[0], k[1]); x.lineTo(k[0] + k[2] * cs, k[1]); x.stroke();
      });
      x.fillStyle = 'rgba(255,214,140,0.35)';
      x.font = '800 ' + fs + 'px NE, -apple-system, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(kelime, w / 2, h / 2 + 2.5);
      x.fillStyle = '#ffffff';
    }
    x.font = '800 ' + fs + 'px NE, -apple-system, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(kelime, w / 2, h / 2 + 1);
    var sonuc = { c: c, w: w, h: h, pad: pad };
    karoResimOnbellek[anahtar] = sonuc;
    return sonuc;
  }
  function tonla(resim, renk) {
    var c = document.createElement('canvas'); c.width = resim.c.width; c.height = resim.c.height;
    var x = c.getContext('2d'); x.drawImage(resim.c, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = renk; x.fillRect(0, 0, c.width, c.height);
    return { c: c, w: resim.w, h: resim.h, pad: resim.pad };
  }

  function Karo(kelime, tur) {
    this.k = kelime; this.tur = tur; this.r = karoResim(kelime, tur);
    this.w = this.r.w; this.h = this.r.h;
    this.x = 0; this.y = 0; this.a = 0; this.va = 0; this.vx = 0; this.vy = 0;
    this.faz = 'cik'; this.t = 0; this.alfa = 1; this.olcek = 1; this.ipucu = 0; this.kirmizi = 0; this.olu = false;
  }
  Karo.prototype.ciz = function () {
    var r = this.r;
    g.save(); g.translate(this.x, this.y); g.rotate(this.a); g.scale(this.olcek, this.olcek);
    g.globalAlpha = this.alfa;
    if (this.ipucu > 0) {
      var p = 0.55 + 0.45 * Math.sin(zaman * 9);
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(62,230,168,' + (0.32 * p * this.ipucu) + ')';
      yuvarlakDortgen(g, -this.w / 2 - 7, -this.h / 2 - 7, this.w + 14, this.h + 14, 16); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    if (this.kirmizi > 0) {
      g.fillStyle = 'rgba(255,51,85,' + (0.5 * this.kirmizi) + ')';
      yuvarlakDortgen(g, -this.w / 2 - 6, -this.h / 2 - 6, this.w + 12, this.h + 12, 15); g.fill();
    }
    g.drawImage(r.c, -this.w / 2 - r.pad, -this.h / 2 - r.pad, (this.w + r.pad * 2), (this.h + r.pad * 2));
    if (this.bomba && r.fitil) {
      var fl = 0.6 + 0.4 * Math.sin(zaman * 40 + this.hx);
      g.globalCompositeOperation = 'lighter';
      var fg = g.createRadialGradient(r.fitil.x, r.fitil.y, 0, r.fitil.x, r.fitil.y, 12 * fl);
      fg.addColorStop(0, 'rgba(255,240,180,1)'); fg.addColorStop(0.4, 'rgba(255,150,50,0.7)'); fg.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = fg; g.fillRect(r.fitil.x - 14, r.fitil.y - 14, 28, 28);
      g.globalCompositeOperation = 'source-over';
    }
    if (this.ipucu > 0) {
      g.strokeStyle = 'rgba(62,230,168,' + (0.9 * this.ipucu) + ')'; g.lineWidth = 2.5;
      yuvarlakDortgen(g, -this.w / 2 - 3, -this.h / 2 - 3, this.w + 6, this.h + 6, 14); g.stroke();
    }
    if (this.rozet) {
      // kelime dojosunda öğrenilen kelime: köşede küçük altın mühür
      var rx = -this.w / 2 + 4, ry = -this.h / 2 + 2;
      g.fillStyle = 'rgba(245,201,106,0.35)'; g.beginPath(); g.arc(rx, ry, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f5c96a'; g.beginPath(); g.moveTo(rx, ry - 8.5); g.lineTo(rx + 8.5, ry); g.lineTo(rx, ry + 8.5); g.lineTo(rx - 8.5, ry); g.closePath(); g.fill();
      g.strokeStyle = '#2a1606'; g.lineWidth = 1.8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(rx - 3.2, ry + 0.2); g.lineTo(rx - 0.8, ry + 2.6); g.lineTo(rx + 3.4, ry - 2.4); g.stroke();
    }
    g.restore();
  };
  // parçalar: kesilen karonun iki yarısı
  var parcalar = [];
  function karoKes(karo, aci, tonRenk) {
    var resim = tonRenk ? tonla(karo.r, tonRenk) : karo.r;
    var yerelAci = aci - karo.a;
    var nx = -Math.sin(aci), ny = Math.cos(aci);
    for (var s = -1; s <= 1; s += 2) {
      parcalar.push({
        r: resim, w: karo.w, h: karo.h, x: karo.x, y: karo.y, a: karo.a, ka: yerelAci, taraf: s,
        vx: (karo.vx || 0) * 0.3 + nx * s * rnd(110, 170), vy: Math.min(karo.vy || 0, 0) * 0.3 + ny * s * rnd(110, 170) - 120,
        va: s * rnd(2, 4), alfa: 1, olcek: karo.olcek
      });
    }
  }
  function parcalarGuncelle(dt) {
    for (var i = parcalar.length - 1; i >= 0; i--) {
      var p = parcalar[i];
      p.vy += 1300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.alfa -= dt * 1.15;
      if (p.alfa <= 0 || p.y > H + 80) parcalar.splice(i, 1);
    }
  }
  function parcalarCiz() {
    for (var i = 0; i < parcalar.length; i++) {
      var p = parcalar[i];
      g.save(); g.globalAlpha = Math.max(0, p.alfa);
      g.translate(p.x, p.y); g.rotate(p.a); g.scale(p.olcek, p.olcek);
      g.save(); g.rotate(p.ka);
      g.beginPath(); g.rect(-400, p.taraf > 0 ? 0 : -400, 800, 400); g.clip();
      g.rotate(-p.ka);
      g.drawImage(p.r.c, -p.w / 2 - p.r.pad, -p.h / 2 - p.r.pad, p.w + p.r.pad * 2, p.h + p.r.pad * 2);
      g.restore(); g.restore();
    }
  }

  /* ================================================================ efektler */
  var parcaciklar = [], yazilar = [], dalgalar = [], ucanlar = [];
  var sarsinti = 0, flas = 0, flasRenk = '255,255,255', durak = 0, zamanOlcek = 1, yavasSure = 0;
  function kivilcim(x, y, n, renk, hiz) {
    for (var i = 0; i < n; i++) {
      if (parcaciklar.length > 220) parcaciklar.shift();
      var a = Math.random() * Math.PI * 2, v = rnd(0.3, 1) * (hiz || 520);
      parcaciklar.push({ tur: 'k', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, o: rnd(0.25, 0.55), t: 0, renk: renk || '#ffe9b0', w: rnd(1.2, 2.4) });
    }
  }
  function duman(x, y, n, renk) {
    for (var i = 0; i < n; i++) parcaciklar.push({ tur: 'd', x: x + rnd(-14, 14), y: y + rnd(-8, 8), vx: rnd(-40, 40), vy: rnd(-60, -10), o: rnd(0.5, 0.9), t: 0, renk: renk || 'rgba(60,40,80,', r: rnd(10, 20) });
  }
  function isik(x, y, boy, renk) { parcaciklar.push({ tur: 'i', x: x, y: y, vx: 0, vy: 0, o: 0.32, t: 0, r: boy, renk: renk || '#ffffff' }); }
  function halka(x, y, boy, renk) { parcaciklar.push({ tur: 'h', x: x, y: y, vx: 0, vy: 0, o: 0.4, t: 0, r: boy, renk: renk || '#ffffff' }); }
  function yaprakPatla(x, y, n) {
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, v = rnd(80, 260); parcaciklar.push({ tur: 'y', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, o: rnd(0.8, 1.4), t: 0, r: rnd(0, 6), s: rnd(2.5, 4.5) }); }
  }
  function parcaciklarGuncelle(dt) {
    for (var i = parcaciklar.length - 1; i >= 0; i--) {
      var p = parcaciklar[i]; p.t += dt;
      if (p.tur === 'k') { p.vx *= 0.9; p.vy = p.vy * 0.9 + 500 * dt; }
      else if (p.tur === 'd') { p.vx *= 0.96; p.vy *= 0.96; p.r += dt * 26; }
      else if (p.tur === 'i' || p.tur === 'h') { }
      else if (p.tur === 'a') { p.vx *= 0.94; p.vy = p.vy * 0.95 - 80 * dt; p.r *= Math.pow(0.35, dt); }
      else if (p.tur === 'm') { p.vx *= 0.92; p.vy = p.vy * 0.95 + 900 * dt; }
      else { p.vx *= 0.97; p.vy = p.vy * 0.97 + 120 * dt; p.r += dt * 5; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.t > p.o) parcaciklar.splice(i, 1);
    }
  }
  function parcaciklarCiz() {
    for (var i = 0; i < parcaciklar.length; i++) {
      var p = parcaciklar[i], k = 1 - p.t / p.o;
      if (p.tur === 'k') {
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = p.renk; g.globalAlpha = k; g.lineWidth = p.w;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke();
        g.globalCompositeOperation = 'source-over';
      } else if (p.tur === 'd') {
        g.globalAlpha = k * (p.a || 0.6); g.fillStyle = p.renk + '1)';
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
      } else if (p.tur === 'i') {
        g.globalCompositeOperation = 'lighter';
        var rr = p.r * (0.6 + 0.6 * (1 - k)), ig = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
        ig.addColorStop(0, rgba(p.renk, 0.9 * k)); ig.addColorStop(0.3, rgba(p.renk, 0.35 * k)); ig.addColorStop(1, rgba(p.renk, 0));
        g.globalAlpha = 1; g.fillStyle = ig; g.fillRect(p.x - rr, p.y - rr, rr * 2, rr * 2);
        g.globalCompositeOperation = 'source-over';
      } else if (p.tur === 'h') {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = k; g.strokeStyle = p.renk; g.lineWidth = 3 * k + 0.5;
        g.beginPath(); g.arc(p.x, p.y, p.r * (1.15 - k), 0, Math.PI * 2); g.stroke();
        g.globalCompositeOperation = 'source-over';
      } else if (p.tur === 'a') {
        g.globalCompositeOperation = 'lighter';
        var ar = Math.max(0.5, p.r), ag = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, ar);
        ag.addColorStop(0, 'rgba(255,240,190,' + (0.9 * k) + ')'); ag.addColorStop(0.4, 'rgba(255,140,40,' + (0.6 * k) + ')'); ag.addColorStop(1, 'rgba(255,60,20,0)');
        g.globalAlpha = 1; g.fillStyle = ag; g.fillRect(p.x - ar, p.y - ar, ar * 2, ar * 2);
        g.globalCompositeOperation = 'source-over';
      } else if (p.tur === 'm') {
        g.globalAlpha = Math.min(1, k * 1.6); g.fillStyle = p.renk;
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
      } else if (bas2) {
        g.globalAlpha = Math.min(1, k * 1.5);
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(p.s / 7, p.s / 9); g.drawImage(bas2, -12, -12, 24, 24); g.restore();
      }
    }
    g.globalAlpha = 1;
  }
  function yazi(x, y, metin, renk, boy, sure, tur) {
    yazilar.push({ x: x, y: y, m: metin, renk: renk || '#fff', boy: boy || 26, t: 0, o: sure || 0.9, tur: tur || '' });
  }
  function yazilarGuncelle(dt) { for (var i = yazilar.length - 1; i >= 0; i--) { var y = yazilar[i]; y.t += dt; if (y.tur !== 'damga') y.y -= dt * (y.tur === 'kritik' ? 30 : 46); if (y.t > y.o) yazilar.splice(i, 1); } }
  function yazilarCiz() {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (var i = 0; i < yazilar.length; i++) {
      var y = yazilar[i], k = y.t / y.o;
      var s = k < 0.15 ? 1.6 - k / 0.15 * 0.6 : 1;
      if (y.tur === 'damga') s = k < 0.12 ? 2.6 - k / 0.12 * 1.6 : 1 + (k - 0.12) * 0.08;
      if (y.tur === 'kritik') s = k < 0.12 ? 2.1 - k / 0.12 * 1.1 : 1;
      g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      var px = Math.round(y.boy * s), xx = y.x, yy = y.y;
      if (y.tur === 'kritik' && k < 0.3) { xx += rnd(-2, 2); yy += rnd(-2, 2); }
      g.font = '900 ' + px + 'px "NE Display", NE, sans-serif';
      if (y.tur === 'damga') {
        // fırça darbesi zemin
        var w = g.measureText(y.m).width;
        g.save(); g.translate(xx, yy); g.rotate(-0.06);
        g.fillStyle = 'rgba(10,4,12,0.78)'; g.beginPath(); g.moveTo(-w / 2 - 26, -px * 0.42); g.lineTo(w / 2 + 34, -px * 0.55); g.lineTo(w / 2 + 22, px * 0.5); g.lineTo(-w / 2 - 34, px * 0.6); g.closePath(); g.fill();
        g.fillStyle = y.renk; g.fillRect(-w / 2 - 20, px * 0.42, w + 40, 4);
        g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(y.m, 0, 0);
        g.fillStyle = '#fff'; g.fillText(y.m, 0, 0);
        g.restore();
        continue;
      }
      g.lineWidth = y.tur === 'kritik' ? 7 : 5; g.strokeStyle = y.tur === 'kritik' ? 'rgba(90,30,0,0.75)' : 'rgba(0,0,0,0.55)'; g.strokeText(y.m, xx, yy);
      if (y.tur === 'kritik') { var gr = g.createLinearGradient(0, yy - px / 2, 0, yy + px / 2); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.5, '#ffd36a'); gr.addColorStop(1, '#ff9a2a'); g.fillStyle = gr; }
      else g.fillStyle = y.renk;
      g.fillText(y.m, xx, yy);
    }
    g.globalAlpha = 1;
  }
  // darbe karesi: bir an siyah-beyaz (anime), sadece siluetler ve ışıklar
  function darbeKaresiCiz(sx, sy) {
    var faz = Math.floor(etkiKare / 0.04) % 2;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = faz ? 'rgba(248,246,255,0.94)' : 'rgba(4,3,10,0.94)'; g.fillRect(0, 0, W, H);
    dunya(sx, sy);
    var renk = faz ? '#06040c' : '#ffffff';
    rakip.siluet(g, renk); sen.siluet(g, renk);
    if (!faz) { kesiklerCiz(0); dalgalarCiz(); fxCiz(false); }
  }
  // hilal kılıç dalgası
  function dalgaAt(x1, y1, x2, y2, renk, buyuk, vurdu) {
    dalgalar.push({ x1: x1, y1: y1, x2: x2, y2: y2, t: 0, o: buyuk ? 0.22 : 0.26, renk: renk, buyuk: buyuk, vurdu: vurdu, tur: 'hilal' });
  }
  function shurikenAt(x1, y1, x2, y2, vurdu, o, kavis) {
    dalgalar.push({ x1: x1, y1: y1, x2: x2, y2: y2, t: 0, o: o || 0.32, renk: '#c9cbe0', vurdu: vurdu, tur: 'yildiz', kavis: kavis == null ? 30 : kavis });
  }
  // 0.6: dönen disk (kasırga kesiği) ve gökten inen hilal (gök kesiği)
  function mermi(o) { o.t = o.t || 0; dalgalar.push(o); return o; }
  function dalgalarGuncelle(dt) {
    for (var i = dalgalar.length - 1; i >= 0; i--) {
      var d = dalgalar[i]; d.t += dt;
      if (d.t >= d.o) { dalgalar.splice(i, 1); if (d.vurdu) d.vurdu(); }
      else if (d.tur === 'disk' && d.t > 0 && Math.random() < 0.5) { var kd = d.t / d.o; kivilcim(d.x1 + (d.x2 - d.x1) * kd, d.y1 + (d.y2 - d.y1) * kd, 1, '#ffffff', 200); }
    }
  }
  function dalgalarCiz() {
    for (var i = 0; i < dalgalar.length; i++) {
      var d = dalgalar[i], k = d.tur === 'gok' || d.tur === 'disk' ? clamp(d.t / d.o, 0, 1) : easeInOut(clamp(d.t / d.o, 0, 1));
      var x = d.x1 + (d.x2 - d.x1) * k, y = d.y1 + (d.y2 - d.y1) * k - Math.sin(k * Math.PI) * (d.kavis == null ? 30 : d.kavis);
      if (d.t < 0) continue;
      if (d.tur === 'disk') {
        // dönen kılıç diski: iki karşılıklı hilal + iz
        var Rd = d.R || 26, rn = d.renk || ['90,170,255', '180,225,255'];
        g.save(); g.globalCompositeOperation = 'lighter';
        for (var z = 1; z <= 4; z++) {
          var kz = Math.max(0, k - z * 0.05), xz = d.x1 + (d.x2 - d.x1) * kz, yz = d.y1 + (d.y2 - d.y1) * kz - Math.sin(kz * Math.PI) * (d.kavis || 0);
          g.fillStyle = 'rgba(' + rn[0] + ',' + (0.16 - z * 0.03) + ')'; g.beginPath(); g.arc(xz, yz, Rd * (1 - z * 0.12), 0, Math.PI * 2); g.fill();
        }
        g.translate(x, y); g.scale(1, 0.55); g.rotate(d.t * 34);
        for (var hj = 0; hj < 2; hj++) {
          g.rotate(Math.PI);
          for (var j2 = 0; j2 < 3; j2++) {
            g.strokeStyle = j2 === 0 ? 'rgba(' + rn[0] + ',0.35)' : j2 === 1 ? 'rgba(' + rn[1] + ',0.75)' : 'rgba(255,255,255,0.95)';
            g.lineWidth = j2 === 0 ? 12 : j2 === 1 ? 5 : 2;
            g.beginPath(); g.arc(0, 0, Rd, 0.2, 2.6); g.stroke();
          }
        }
        g.restore();
        continue;
      }
      if (d.tur === 'gok') {
        // gökten inen dev hilal: hareket yönüne doğru eğik
        var yonx = d.x2 > d.x1 ? 1 : -1, Rg = d.R || 54, an = Math.atan2(d.y2 - d.y1, (d.x2 - d.x1) * yonx);
        var rg = d.renk || ['90,170,255', '180,225,255'];
        g.save(); g.translate(x, y); g.scale(yonx, 1); g.rotate(an);
        g.globalCompositeOperation = 'lighter';
        for (var j3 = 0; j3 < 3; j3++) {
          g.strokeStyle = j3 === 0 ? 'rgba(' + rg[0] + ',0.3)' : j3 === 1 ? 'rgba(' + rg[1] + ',0.7)' : 'rgba(255,255,255,0.95)';
          g.lineWidth = j3 === 0 ? 22 : j3 === 1 ? 9 : 3;
          g.beginPath(); g.arc(-Rg * 0.55, 0, Rg, -1.15, 1.15); g.stroke();
        }
        g.restore();
        continue;
      }
      if (d.tur === 'hilal') {
        var yon = d.x2 > d.x1 ? 1 : -1, R = d.buyuk ? 46 : 30;
        g.save(); g.translate(x, y); g.scale(yon, 1);
        g.globalCompositeOperation = 'lighter';
        for (var j = 0; j < 3; j++) {
          g.strokeStyle = j === 0 ? rgba(d.renk, 0.25) : j === 1 ? rgba(d.renk, 0.6) : 'rgba(255,255,255,0.95)';
          g.lineWidth = j === 0 ? 14 : j === 1 ? 6 : 2.4;
          g.beginPath(); g.arc(-R * 0.6, 0, R, -1.05, 1.05); g.stroke();
        }
        g.globalCompositeOperation = 'source-over';
        g.restore();
      } else {
        g.save(); g.translate(x, y); g.rotate(d.t * 30);
        g.fillStyle = '#d7d9ea'; g.strokeStyle = '#1a1626'; g.lineWidth = 1.5;
        g.beginPath();
        for (var p = 0; p < 8; p++) { var rr = p % 2 ? 4 : 13, aa = p * Math.PI / 4; g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
        g.closePath(); g.fill(); g.stroke();
        g.restore();
      }
    }
  }
  // doğru kelimenin yuvaya uçuşu
  function kelimeUcur(kelime, x, y, hedef, bitti) { ucanlar.push({ k: kelime, x1: x, y1: y, x2: hedef.x, y2: hedef.y, t: 0, o: 0.32, bitti: bitti }); }
  function ucanlarGuncelle(dt) { for (var i = ucanlar.length - 1; i >= 0; i--) { var u = ucanlar[i]; u.t += dt; if (u.t >= u.o) { ucanlar.splice(i, 1); if (u.bitti) u.bitti(); } } }
  function ucanlarCiz() {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (var i = 0; i < ucanlar.length; i++) {
      var u = ucanlar[i], k = easeOut(clamp(u.t / u.o, 0, 1));
      var x = u.x1 + (u.x2 - u.x1) * k, y = u.y1 + (u.y2 - u.y1) * k;
      g.font = '800 ' + Math.round(L.font * (1.1 - 0.35 * k)) + 'px NE, sans-serif';
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(62,230,168,0.55)'; g.fillText(u.k, x, y + 1);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#eafff6'; g.fillText(u.k, x, y);
    }
  }

  /* ================================================================ 0.6 görsel efekt katmanı */
  // kalite: düşük grafikte parçacık sayısı ve parlama katmanları azalır
  var otoDusuk = false; // yavaş telefonda kendiliğinden düşük efekt
  function kaliteK() { return kayit.ayar.kalite === false || otoDusuk ? 0.5 : 1; }
  function sars(n) { if (kayit.ayar.sarsinti === false) return; sarsinti = Math.max(sarsinti, n); }
  var karartma = { a: 0, h: 0 }, etkiKare = 0, etkiOdak = null;
  function karart(h, hiz) { karartma.h = h; karartma.hiz = hiz || 6; }
  // darbe karesi: 2-3 karelik siyah-beyaz anime çerçevesi
  function darbeKaresi(sure) { if (kayit.ayar.sarsinti === false) return; etkiKare = Math.max(etkiKare, sure || 0.07); }
  var fx = [];
  function fxEkle(o, ciz, veri, arka) { var e = veri || {}; e.t = 0; e.o = o; e.ciz = ciz; e.arka = !!arka; fx.push(e); return e; }
  function fxGuncelle(dt) { for (var i = fx.length - 1; i >= 0; i--) { var e = fx[i]; e.t += dt; if (e.guncelle) e.guncelle(dt, e); if (e.t >= e.o) fx.splice(i, 1); } }
  function fxCiz(arka) {
    for (var i = 0; i < fx.length; i++) { var e = fx[i]; if (e.arka !== arka || e.t < 0) continue; e.ciz(clamp(e.t / e.o, 0, 1), e); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // ---- kesik çizgisi (rakibin üstünde açılan yarık)
  function kesik(x, y, a, uz, renk, kalin, o, gecikme) {
    return fxEkle(o || 0.4, function (k, e) {
      var acil = Math.min(1, k * 5), son = k > 0.5 ? 1 - (k - 0.5) / 0.5 : 1;
      var u = e.uz * acil;
      g.save(); g.translate(e.x, e.y); g.rotate(e.a);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = son;
      var w = e.kalin * (1 - k * 0.6);
      g.fillStyle = rgba(e.renk, 0.35);
      g.beginPath(); g.moveTo(-u / 2, 0); g.quadraticCurveTo(0, -w * 2.2, u / 2, 0); g.quadraticCurveTo(0, w * 2.2, -u / 2, 0); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(-u / 2, 0); g.quadraticCurveTo(0, -w * 0.7, u / 2, 0); g.quadraticCurveTo(0, w * 0.7, -u / 2, 0); g.fill();
      g.restore();
    }, { x: x, y: y, a: a, uz: uz, renk: renk || '#bfe6ff', kalin: kalin || 6, t: -(gecikme || 0) });
  }
  // ---- yerde şok dalgası (elips halka)
  function sokDalgasi(x, y, R, renk, o) {
    fxEkle(o || 0.5, function (k, e) {
      var r = e.R * easeOut(k);
      g.save(); g.translate(e.x, e.y); g.scale(1, 0.22);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k;
      g.strokeStyle = rgba(e.renk, 0.7); g.lineWidth = 14 * (1 - k) + 2;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4 * (1 - k) + 1;
      g.beginPath(); g.arc(0, 0, r * 0.96, 0, Math.PI * 2); g.stroke();
      g.restore();
    }, { x: x, y: y, R: R, renk: renk || '#ffe2a0' });
  }
  // ---- yer çatlağı (yavaşça solar)
  function catlak(x, y, boy) {
    var dallar = [], n = 7;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3), p = [{ x: 0, y: 0 }], r = 0, aa = a;
      while (r < boy * rnd(0.5, 1)) { r += rnd(6, 14); aa += rnd(-0.5, 0.5); p.push({ x: Math.cos(aa) * r, y: Math.sin(aa) * r * 0.28 }); }
      dallar.push(p);
    }
    fxEkle(1.8, function (k, e) {
      g.save(); g.translate(e.x, e.y); g.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (var j = 0; j < e.d.length; j++) {
        var d = e.d[j];
        g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 3.2;
        g.beginPath(); g.moveTo(d[0].x, d[0].y); for (var q = 1; q < d.length; q++) g.lineTo(d[q].x, d[q].y); g.stroke();
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = rgba(e.renk, 0.55 * (1 - k)); g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(d[0].x, d[0].y - 1); for (var q2 = 1; q2 < d.length; q2++) g.lineTo(d[q2].x, d[q2].y - 1); g.stroke();
        g.globalCompositeOperation = 'source-over';
      }
      g.restore();
    }, { x: x, y: y, d: dallar, renk: '#ffb04a' }, true);
  }
  // ---- 4 köşeli parıltı
  function parilti(x, y, boy, renk, o) {
    fxEkle(o || 0.35, function (k, e) {
      var s = e.boy * (k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7);
      g.save(); g.translate(e.x, e.y); g.rotate(k * 1.2);
      g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(e.renk, 0.95);
      g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(0, 0, s, 0); g.quadraticCurveTo(0, 0, 0, s); g.quadraticCurveTo(0, 0, -s, 0); g.quadraticCurveTo(0, 0, 0, -s); g.fill();
      g.restore();
    }, { x: x, y: y, boy: boy, renk: renk || '#ffffff' });
  }
  // ---- hız çizgileri (ekran kenarından odağa)
  function hizCizgileri(x, y, renk, o) {
    var c = [];
    for (var i = 0; i < 34 * kaliteK(); i++) c.push({ a: Math.random() * Math.PI * 2, r: rnd(0.55, 0.95), w: rnd(1, 3.5) });
    fxEkle(o || 0.28, function (k, e) {
      var R = Math.sqrt(W * W + H * H) * 0.6;
      g.save(); g.globalAlpha = (1 - k) * 0.75; g.fillStyle = e.renk;
      for (var j = 0; j < e.c.length; j++) {
        var q = e.c[j], r0 = R * q.r * (1 - k * 0.25), r1 = R * 1.2, ca = Math.cos(q.a), sa = Math.sin(q.a), nx = -sa * q.w, ny = ca * q.w;
        g.beginPath(); g.moveTo(e.x + ca * r0, e.y + sa * r0); g.lineTo(e.x + ca * r1 + nx, e.y + sa * r1 + ny); g.lineTo(e.x + ca * r1 - nx, e.y + sa * r1 - ny); g.closePath(); g.fill();
      }
      g.restore();
    }, { x: x, y: y, c: c, renk: renk || 'rgba(255,255,255,0.8)' });
  }
  // ---- şimşek
  function simsekYol(x1, y1, x2, y2, sap) {
    var p = [{ x: x1, y: y1 }], n = 12;
    for (var i = 1; i < n; i++) { var t = i / n; p.push({ x: x1 + (x2 - x1) * t + rnd(-sap, sap) * (1 - Math.abs(t - 0.5)), y: y1 + (y2 - y1) * t + rnd(-sap * 0.3, sap * 0.3) }); }
    p.push({ x: x2, y: y2 });
    return p;
  }
  function simsekCak(x1, y1, x2, y2, renk, o) {
    var e = fxEkle(o || 0.32, function (k, e) {
      if (e.t - e.son > 0.045) { e.son = e.t; e.p = simsekYol(e.x1, e.y1, e.x2, e.y2, 26); e.dal = []; for (var d = 0; d < 3; d++) { var b = e.p[2 + Math.floor(Math.random() * 7)]; e.dal.push(simsekYol(b.x, b.y, b.x + rnd(-70, 70), b.y + rnd(30, 90), 14)); } }
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.lineCap = 'round';
      var a = (1 - k) * (0.7 + 0.3 * Math.random());
      function yol(p) { g.beginPath(); g.moveTo(p[0].x, p[0].y); for (var i = 1; i < p.length; i++) g.lineTo(p[i].x, p[i].y); g.stroke(); }
      g.strokeStyle = rgba(e.renk, 0.25 * a); g.lineWidth = 22; yol(e.p);
      g.strokeStyle = rgba(e.renk, 0.7 * a); g.lineWidth = 7; yol(e.p);
      g.strokeStyle = 'rgba(255,255,255,' + a + ')'; g.lineWidth = 2.6; yol(e.p);
      g.lineWidth = 1.6; g.strokeStyle = rgba(e.renk, 0.8 * a); for (var j = 0; j < e.dal.length; j++) yol(e.dal[j]);
      g.restore();
    }, { x1: x1, y1: y1, x2: x2, y2: y2, renk: renk || '#9fd0ff', son: -1, p: null, dal: [] });
    e.p = simsekYol(x1, y1, x2, y2, 26);
  }
  // hedefin çevresinde çatırdayan elektrik
  function elektrik(N, sure) {
    fxEkle(sure || 0.6, function (k, e) {
      if (Math.random() < 0.55) return;
      var m = e.N.merkez(), B = L.boy;
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(170,215,255,' + (1 - k) + ')'; g.lineWidth = 1.6;
      for (var i = 0; i < 2; i++) {
        var a = Math.random() * Math.PI * 2, r = B * rnd(0.15, 0.4), x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r * 1.4;
        var p = simsekYol(x, y, x + rnd(-30, 30), y + rnd(-30, 30), 8);
        g.beginPath(); g.moveTo(p[0].x, p[0].y); for (var j = 1; j < p.length; j++) g.lineTo(p[j].x, p[j].y); g.stroke();
      }
      g.restore();
    }, { N: N });
  }
  // ---- kasırga: ninjanın çevresinde dönen kılıç halkaları
  function kasirga(N, o, renk) {
    fxEkle(o, function (k, e) {
      var m = e.N.merkez(), B = L.boy, ac = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 3; i++) {
        var y = m.y + (i - 1) * B * 0.16, rx = B * (0.62 + i * 0.07) * (0.7 + 0.3 * ac), ry = B * 0.13;
        var faz = e.t * 26 + i * 2.1;
        g.save(); g.translate(m.x, y); g.scale(1, ry / rx);
        for (var j = 0; j < 3; j++) {
          g.strokeStyle = j === 0 ? 'rgba(' + e.renk[0] + ',' + 0.28 * ac + ')' : j === 1 ? 'rgba(' + e.renk[1] + ',' + 0.65 * ac + ')' : 'rgba(255,255,255,' + 0.9 * ac + ')';
          g.lineWidth = (j === 0 ? 18 : j === 1 ? 7 : 2.4) * rx / (B * 0.62);
          g.beginPath(); g.arc(0, 0, rx, faz, faz + 2.4); g.stroke();
        }
        g.restore();
      }
      // rüzgâr çizgileri
      g.strokeStyle = 'rgba(255,255,255,' + 0.35 * ac + ')'; g.lineWidth = 1.5;
      for (var w = 0; w < 6; w++) {
        var aa = e.t * 18 + w * 1.05, rr = B * (0.8 + 0.25 * Math.sin(w * 3.1)), yy = m.y + Math.sin(w * 2.3) * B * 0.35;
        g.beginPath(); g.ellipse ? g.ellipse(m.x, yy, rr, rr * 0.18, 0, aa, aa + 0.9) : g.arc(m.x, yy, rr, aa, aa + 0.9); g.stroke();
      }
      g.restore();
    }, { N: N, renk: renk });
  }
  // ---- atılma çizgisi (göz açıp kapayana kadar geçiş)
  function atilmaCizgisi(x1, x2, y, renk) {
    fxEkle(0.36, function (k, e) {
      var u = Math.min(1, k * 6), a = 1 - k;
      var xa = e.x1, xb = e.x1 + (e.x2 - e.x1) * u;
      g.save(); g.globalCompositeOperation = 'lighter';
      g.fillStyle = rgba(e.renk, 0.3 * a); g.fillRect(Math.min(xa, xb), e.y - 9 * a, Math.abs(xb - xa), 18 * a);
      g.fillStyle = 'rgba(255,255,255,' + 0.95 * a + ')'; g.fillRect(Math.min(xa, xb), e.y - 1.6, Math.abs(xb - xa), 3.2);
      g.restore();
    }, { x1: x1, x2: x2, y: y, renk: renk || '#cfe8ff' });
  }
  // ---- dolunay kesiği: ekranı ikiye bölen dev hilal
  function dolunayKesik(x, y, R, yon, renk) {
    fxEkle(0.7, function (k, e) {
      var u = easeOut(Math.min(1, k * 2.4)), a = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
      var bas = -2.3, son = bas + 2.9 * u;
      g.save(); g.translate(e.x, e.y); g.scale(e.yon, 1); g.globalCompositeOperation = 'lighter';
      var kal = [[46, rgba(e.renk, 0.22 * a)], [20, rgba(e.renk, 0.6 * a)], [7, 'rgba(255,255,255,' + 0.95 * a + ')']];
      for (var j = 0; j < 3; j++) { g.strokeStyle = kal[j][1]; g.lineWidth = kal[j][0] * (1 - k * 0.5); g.beginPath(); g.arc(0, 0, e.R, Math.max(bas, son - 1.6), son); g.stroke(); }
      g.restore();
    }, { x: x, y: y, R: R, yon: yon, renk: renk || '#ffe2a0' });
  }
  // ekranı çapraz bölen ince ışık
  function ekranYarigi(x, y, a, renk) {
    fxEkle(0.55, function (k, e) {
      var u = Math.min(1, k * 7), L2 = Math.sqrt(W * W + H * H) * u;
      g.save(); g.translate(e.x, e.y); g.rotate(e.a); g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 1 - k;
      g.fillStyle = rgba(e.renk, 0.4); g.fillRect(-L2, -10 * (1 - k), L2 * 2, 20 * (1 - k));
      g.fillStyle = '#fff'; g.fillRect(-L2, -2, L2 * 2, 4);
      g.restore();
    }, { x: x, y: y, a: a, renk: renk || '#ffe2a0' });
  }
  // ---- enerji toplama: kılıç ucuna akan ışık zerreleri
  function enerjiTopla(N, o, renk) {
    var z = []; for (var i = 0; i < 26 * kaliteK(); i++) z.push({ a: Math.random() * Math.PI * 2, r: rnd(90, 220), d: rnd(0, 0.6) });
    fxEkle(o, function (k, e) {
      var uc = e.N.kilicUc();
      g.save(); g.globalCompositeOperation = 'lighter';
      for (var j = 0; j < e.z.length; j++) {
        var q = e.z[j], u = clamp((k - q.d * 0.5) / 0.5, 0, 1); if (u <= 0 || u >= 1) continue;
        var r = q.r * (1 - easeInOut(u)), x = uc.x + Math.cos(q.a + u * 2) * r, y = uc.y + Math.sin(q.a + u * 2) * r;
        g.fillStyle = rgba(e.renk, 0.9 * u); g.beginPath(); g.arc(x, y, 1.5 + 2.5 * u, 0, Math.PI * 2); g.fill();
      }
      var p = 0.5 + 0.5 * Math.sin(e.t * 30), rr = 18 + 30 * k;
      var gr = g.createRadialGradient(uc.x, uc.y, 0, uc.x, uc.y, rr);
      gr.addColorStop(0, rgba(e.renk, 0.8 * p)); gr.addColorStop(1, rgba(e.renk, 0));
      g.fillStyle = gr; g.fillRect(uc.x - rr, uc.y - rr, rr * 2, rr * 2);
      g.restore();
    }, { N: N, z: z, renk: renk || '#ffe2a0' });
  }
  // ---- alev parçacıkları ve ejder sarmalı
  function alev(x, y, n, guc) {
    n = Math.round(n * kaliteK());
    for (var i = 0; i < n; i++) {
      if (parcaciklar.length > 260) parcaciklar.shift();
      var a = -Math.PI / 2 + rnd(-0.9, 0.9), v = rnd(60, 260) * (guc || 1);
      parcaciklar.push({ tur: 'a', x: x + rnd(-8, 8), y: y + rnd(-8, 8), vx: Math.cos(a) * v, vy: Math.sin(a) * v, o: rnd(0.35, 0.75), t: 0, r: rnd(5, 12) });
    }
  }
  function ejderSarmali(x, yAlt, yUst, yon) {
    fxEkle(0.5, function (k, e) {
      var n = 3;
      for (var i = 0; i < n; i++) {
        var u = clamp(k * 1.6 - i * 0.05, 0, 1), y = e.yAlt + (e.yUst - e.yAlt) * u, x = e.x + Math.sin(u * 9) * L.boy * 0.28 * (1 - u * 0.4) * e.yon;
        if (u > 0 && u < 1) alev(x, y, 1, 0.5);
      }
    }, { x: x, yAlt: yAlt, yUst: yUst, yon: yon });
  }
  // yerde yanlara yayılan yumuşak toz
  function toz(x, y, n, guc) {
    n = Math.round((n || 6) * kaliteK());
    for (var i = 0; i < n; i++) { var s0 = i % 2 ? 1 : -1; parcaciklar.push({ tur: 'd', x: x + s0 * rnd(4, 18), y: y - rnd(2, 8), vx: s0 * rnd(60, 180) * (guc || 1), vy: rnd(-40, -8), o: rnd(0.35, 0.6), t: 0, renk: 'rgba(170,160,190,', r: rnd(5, 10), a: 0.35 }); }
  }
  function murekkep(x, y, n, renk) {
    n = Math.round(n * kaliteK());
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, v = rnd(80, 340); parcaciklar.push({ tur: 'm', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, o: rnd(0.4, 0.8), t: 0, r: rnd(2, 5.5), renk: renk || '#0a0612' }); }
  }
  // ---- öfke aurası
  function auraCiz(N, J) {
    var a = N.aura, m = N.dn({ x: (J.sh.x + J.hip.x) / 2, y: (J.sh.y + J.hip.y) / 2 }), B = J.B;
    var renk = N.auraRenk || '#ff8a2a';
    g.save(); g.globalCompositeOperation = 'lighter';
    var gr = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, B * 0.75);
    gr.addColorStop(0, rgba(renk, 0.35 * a)); gr.addColorStop(1, rgba(renk, 0));
    g.fillStyle = gr; g.fillRect(m.x - B, m.y - B, B * 2, B * 2);
    for (var i = 0; i < 7; i++) {
      var fz = zaman * (3 + i * 0.37) + i * 1.7, h = B * (0.55 + 0.25 * Math.sin(fz * 1.3)) * a, xx = m.x + Math.sin(i * 2.4) * B * 0.2, w = B * 0.1;
      var yb = m.y + B * 0.3, yt = yb - h - B * 0.2;
      g.fillStyle = rgba(i % 2 ? renk : '#ffd36a', 0.16 * a);
      g.beginPath(); g.moveTo(xx - w, yb); g.quadraticCurveTo(xx - w * 1.2 + Math.sin(fz) * 8, yb - h * 0.6, xx + Math.sin(fz * 1.7) * 10, yt); g.quadraticCurveTo(xx + w * 1.2 + Math.sin(fz) * 8, yb - h * 0.6, xx + w, yb); g.closePath(); g.fill();
    }
    g.restore();
    if (Math.random() < 0.35 * a * kaliteK()) parcaciklar.push({ tur: 'a', x: m.x + rnd(-B * 0.2, B * 0.2), y: m.y + B * 0.2, vx: rnd(-20, 20), vy: rnd(-160, -60), o: rnd(0.4, 0.7), t: 0, r: rnd(3, 7) });
  }
  // ---- kılıç izi şeridi (yay biçiminde, elden uca, yaşla incelir)
  function aci(a, b) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
  function kilicIziCiz(N) {
    var p = N.kilicIz, OM = 0.15;
    while (p.length && zaman - p[0].t > OM) p.shift();
    if (p.length < 2) return;
    var renk = izRenkleri(N);
    // yay boyunca ara örnekler (açıyı el etrafında döndürerek)
    var s = [];
    for (var i = 0; i < p.length; i++) {
      var q = p[i], r = Math.sqrt((q.ux - q.ex) * (q.ux - q.ex) + (q.uy - q.ey) * (q.uy - q.ey)), an = Math.atan2(q.uy - q.ey, q.ux - q.ex);
      if (i > 0) {
        var o = s[s.length - 1], d = aci(o.an, an), n = Math.min(6, Math.ceil(Math.abs(d) / 0.12));
        for (var j = 1; j < n; j++) { var u = j / n; s.push({ ex: o.ex + (q.ex - o.ex) * u, ey: o.ey + (q.ey - o.ey) * u, an: o.an + d * u, r: o.r + (r - o.r) * u, t: o.t + (q.t - o.t) * u }); }
      }
      s.push({ ex: q.ex, ey: q.ey, an: an, r: r, t: q.t });
    }
    g.save(); g.globalCompositeOperation = 'lighter';
    var kat = kaliteK() < 1 ? [[0.55, 1.0, 'rgba(' + renk[1] + ',', 0.55]] : [[0.42, 1.06, 'rgba(' + renk[0] + ',', 0.26], [0.62, 1.0, 'rgba(' + renk[1] + ',', 0.5], [0.86, 1.0, 'rgba(255,255,255,', 0.85]];
    for (var kk = 0; kk < kat.length; kk++) {
      var K = kat[kk];
      for (var m = 1; m < s.length; m++) {
        var A = s[m - 1], Bq = s[m], yas = 1 - (zaman - Bq.t) / OM; if (yas <= 0) continue;
        var ca = Math.cos(A.an), sa = Math.sin(A.an), cb = Math.cos(Bq.an), sb = Math.sin(Bq.an);
        g.fillStyle = K[2] + (K[3] * yas * yas) + ')';
        g.beginPath();
        g.moveTo(A.ex + ca * A.r * K[0], A.ey + sa * A.r * K[0]); g.lineTo(A.ex + ca * A.r * K[1], A.ey + sa * A.r * K[1]);
        g.lineTo(Bq.ex + cb * Bq.r * K[1], Bq.ey + sb * Bq.r * K[1]); g.lineTo(Bq.ex + cb * Bq.r * K[0], Bq.ey + sb * Bq.r * K[0]);
        g.closePath(); g.fill();
      }
    }
    g.restore();
  }
  // ---- gölge klonları
  var klonlar = [];
  function klonGuncelle(dt) {
    for (var i = klonlar.length - 1; i >= 0; i--) {
      var c = klonlar[i]; c.t += dt; if (c.t < 0) continue;
      if (c.fn) c.fn(c.t, c);
      c.N.guncelle(dt);
      if (c.t > c.o) klonlar.splice(i, 1);
    }
  }
  function klonCiz() {
    for (var i = 0; i < klonlar.length; i++) {
      var c = klonlar[i]; if (c.t < 0) continue;
      var N = c.N, J = N.eklemler(N.poz, N.x + N.ox, N.oy); N.J = J; N.kumasGuncelle(J); N.tf = N.donusum(J, N.don, N.cevir, N.olcekY);
      g.save(); g.globalAlpha = c.alfa;
      g.globalCompositeOperation = 'lighter'; N.siluet(g, 'rgba(160,100,255,0.55)'); g.globalCompositeOperation = 'source-over';
      g.translate(-1.5, 1.5); N.siluet(g, 'rgba(18,8,34,0.92)');
      g.restore();
      var bs = N.dn(J.bas);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = c.alfa; g.fillStyle = '#d8b8ff'; g.beginPath(); g.arc(bs.x + N.yon * J.B * 0.03, bs.y, J.B * 0.012 + 1, 0, Math.PI * 2); g.fill(); g.restore();
      if (N.izKilic > 0) kilicIziCiz(N);
    }
  }
  // ---- bir ninjaya isabet eden darbe (görsel kısım; hasar hesabı ayrı)
  // ek: { kritik, tepki: 'sars' | 'firla' | 'ez' | 'geri', renk, x, y, kuvvet }
  function darbeGorsel(T, buyuk, ek) {
    ek = ek || {};
    var m = ek.x != null ? { x: ek.x, y: ek.y } : T.omuz();
    var renk = ek.renk || (buyuk ? '#ffffff' : '#bfe6ff');
    kivilcim(m.x, m.y, Math.round((buyuk ? 28 : 12) * kaliteK() * (ek.kritik ? 1.5 : 1)), renk, buyuk ? 760 : 470);
    isik(m.x, m.y, buyuk ? L.boy * 0.95 : L.boy * 0.48, ek.isik || (ek.kritik ? '#ffd36a' : buyuk ? '#ffffff' : '#9fd8ff'));
    if (buyuk || ek.kritik) halka(m.x, m.y, L.boy * (ek.kritik ? 0.9 : 0.7), ek.kritik ? '#ffd36a' : '#cfeaff');
    T.kizar = 1; T.parla = Math.max(T.parla, 0.4);
    var f = -T.yon, kuv = ek.kuvvet == null ? 1 : ek.kuvvet;
    if (ek.tepki === 'firla') {
      T.eylemKes(); T.vy = -1000 * kuv; T.donHiz = -T.yon * 7 * kuv; T.ox += f * 30 * kuv; T.oynat([['hasar', 0.06], ['hasar', 0.5, true]]);
      T.inis = function (v) { toz(T.x + T.ox, L.zemin, 8, 1.2); sokDalgasi(T.x + T.ox, L.zemin, L.boy * 0.8, '#d8c8ff', 0.4); sars(v > 1000 ? 9 : 5); Ses.sentez('gum', { ses: 0.5 }); T.olcekY = 0.8; T.oynat([['hasar', 0.1], ['hazir', 0.35]]); T.inis = null; };
    } else if (ek.tepki === 'ez') {
      T.olcekY = 0.72; T.oynat([['hasar', 0.05], ['hasar', 0.2]]); T.ox += f * 10;
    } else if (D && D.bitirOnu && T === rakip) {
      T.oynat([['hasar', 0.06], ['diz', 0.2, true]]);
    } else {
      T.oynat([['hasar', 0.06], ['hasar', buyuk ? 0.24 : 0.16]]);
      T.ox = f > 0 ? Math.min(T.ox + (buyuk ? 30 : 9) * kuv, 70) : Math.max(T.ox - (buyuk ? 30 : 9) * kuv, -70);
    }
    sars(buyuk ? 12 : ek.kritik ? 7 : 4);
    Ses.cal('darbe', { ses: buyuk ? 1 : 0.45, hiz: buyuk ? 0.9 : rnd(1.05, 1.25) });
    if (buyuk) Ses.sentez('gum', { ses: 0.55 });
    Titresim.vur(buyuk ? 'agir' : 'orta');
  }

  /* ================================================================ kesme izi ve dokunma */
  var iz = [], basili = false, dokunBas = null, savurSon = 0, darbeZinciri = null, onceki = null;
  function noktaEkle(x, y) {
    var t = zaman;
    var son = onceki;
    onceki = { x: x, y: y };
    iz.push({ x: x, y: y, t: t });
    if (iz.length > 24) iz.shift();
    if (son && basili) {
      var dx = x - son.x, dy = y - son.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 3) kesimDene(son.x, son.y, x, y);
      if (d > 18 && zaman - savurSon > 0.13) { savurSon = zaman; Ses.cal('savur', { ses: 0.55, hiz: rnd(0.9, 1.15) }); }
    }
  }
  function izGuncelle() { while (iz.length && zaman - iz[0].t > 0.16) iz.shift(); }
  function izCiz() {
    var p = iz.filter(function (q) { return zaman - q.t < 0.16; });
    if (p.length < 2) return;
    var s = [p[0]];
    for (var i = 1; i < p.length; i++) { var o = s[s.length - 1]; if (Math.abs(p[i].x - o.x) + Math.abs(p[i].y - o.y) > 4 || i === p.length - 1) s.push(p[i]); }
    var n = s.length;
    if (n < 2) return;
    function gen(i) { var yas = 1 - (zaman - s[i].t) / 0.16; return Math.max(0, yas) * (0.2 + 0.8 * i / (n - 1)); }
    g.globalCompositeOperation = 'lighter';
    var ir = izRenk(), katman = [[18, 'rgba(' + ir[0] + ',0.22)'], [9, 'rgba(' + ir[1] + ',0.52)'], [3.4, 'rgba(255,255,255,0.95)']];
    for (var k = 0; k < 3; k++) {
      var sol = [], sag = [], j;
      for (j = 0; j < n; j++) {
        var a = s[Math.max(0, j - 1)], b = s[Math.min(n - 1, j + 1)];
        var nn = dik(birim(fark(b, a))), w = katman[k][0] * gen(j) / 2 + 0.3;
        sol.push({ x: s[j].x + nn.x * w, y: s[j].y + nn.y * w }); sag.push({ x: s[j].x - nn.x * w, y: s[j].y - nn.y * w });
      }
      var son = s[n - 1], ws = katman[k][0] * gen(n - 1) / 2 + 0.3;
      g.fillStyle = katman[k][1];
      g.beginPath(); g.moveTo(sol[0].x, sol[0].y);
      for (j = 1; j < n; j++) g.lineTo(sol[j].x, sol[j].y);
      g.arc(son.x, son.y, ws, Math.atan2(sol[n - 1].y - son.y, sol[n - 1].x - son.x), Math.atan2(sag[n - 1].y - son.y, sag[n - 1].x - son.x), true);
      for (j = n - 1; j >= 0; j--) g.lineTo(sag[j].x, sag[j].y);
      g.closePath(); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  }
  // doğru parçası ile (döndürülmüş) karo kesişimi: Liang-Barsky
  function kesisim(karo, x1, y1, x2, y2) { var a = kesisimAralik(karo, x1, y1, x2, y2, 6); return a ? a[0] : -1; }
  function kesisimAralik(karo, x1, y1, x2, y2, pay) {
    var c = Math.cos(-karo.a), s = Math.sin(-karo.a);
    var ax = (x1 - karo.x) * c - (y1 - karo.y) * s, ay = (x1 - karo.x) * s + (y1 - karo.y) * c;
    var bx = (x2 - karo.x) * c - (y2 - karo.y) * s, by = (x2 - karo.x) * s + (y2 - karo.y) * c;
    var hw = karo.w * karo.olcek / 2 + pay, hh = karo.h * karo.olcek / 2 + pay;
    var t0 = 0, t1 = 1, dx = bx - ax, dy = by - ay;
    var p = [-dx, dx, -dy, dy], q = [ax + hw, hw - ax, ay + hh, hh - ay];
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return null; }
      else { var r = q[i] / p[i]; if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } }
    }
    return [t0, t1];
  }
  function kesimDene(x1, y1, x2, y2) {
    if (!D || D.durdu || !D.kesilebilir) return;
    if (darbeZinciri === 'bitti') return;
    if (D.mod === 'savunma') {
      var uz = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
      for (var m = 0; m < D.karolar.length; m++) {
        var kk = D.karolar[m];
        if (kk.olu || kk.faz !== 'bekle') continue;
        var ar = kesisimAralik(kk, x1, y1, x2, y2, 2);
        if (ar) kk.icUzun = (kk.icUzun || 0) + (ar[1] - ar[0]) * uz;
      }
      return;
    }
    var adaylar = [];
    for (var i = 0; i < D.karolar.length; i++) {
      var k = D.karolar[i];
      if (k.olu || k.faz === 'gel' || k.faz === 'git') continue;
      var t = kesisim(k, x1, y1, x2, y2);
      if (t >= 0) adaylar.push({ k: k, t: t });
    }
    if (!adaylar.length) return;
    adaylar.sort(function (a, b) { return a.t - b.t; });
    var aci = Math.atan2(y2 - y1, x2 - x1);
    for (var j = 0; j < adaylar.length; j++) {
      if (adaylar[j].k.olu || adaylar[j].k.faz === 'git') continue;
      var sonuc = karoKesildi(adaylar[j].k, aci);
      if (sonuc === 'dur') { darbeZinciri = 'bitti'; break; }
    }
  }
  function konum(e) {
    var t = e.changedTouches ? e.changedTouches[0] : e;
    return { x: t.clientX, y: t.clientY };
  }
  function basla(e) {
    Ses.uyan();
    if (D && D.devamBekle) { devamEt(); if (e.cancelable) e.preventDefault(); return; }
    var p = konum(e);
    basili = true; darbeZinciri = null; iz = []; onceki = null;
    dokunBas = { x: p.x, y: p.y, t: zaman, hareket: 0 };
    if (D) D.karolar.forEach(function (k) { k.icUzun = 0; });
    noktaEkle(p.x, p.y);
    if (e.cancelable) e.preventDefault();
  }
  function hareket(e) {
    if (!basili) return;
    var p = konum(e);
    if (dokunBas && onceki) dokunBas.hareket += Math.abs(p.x - onceki.x) + Math.abs(p.y - onceki.y);
    noktaEkle(p.x, p.y);
    if (e.cancelable) e.preventDefault();
  }
  function bitir(e) {
    if (!basili) return;
    basili = false;
    var p = konum(e);
    // dokunma (kaydırmadan) da kesme sayılır
    if (dokunBas && dokunBas.hareket < 12 && zaman - dokunBas.t < 0.45 && D && D.kesilebilir && !D.durdu) {
      for (var i = D.karolar.length - 1; i >= 0; i--) {
        var k = D.karolar[i];
        if (k.olu || k.faz === 'gel' || k.faz === 'git') continue;
        if (kesisim(k, p.x - 0.5, p.y - 0.5, p.x + 0.5, p.y + 0.5) >= 0) {
          var aci = -0.45;
          iz = [{ x: k.x - 70, y: k.y + 32, t: zaman - 0.04 }, { x: k.x, y: k.y, t: zaman - 0.02 }, { x: k.x + 70, y: k.y - 32, t: zaman }];
          Ses.cal('savur', { ses: 0.5 });
          karoKesildi(k, aci);
          break;
        }
      }
    } else if (dokunBas && D && D.mod === 'savunma' && D.kesilebilir && !D.durdu) {
      var enIyi = null;
      D.karolar.forEach(function (k) { if (!k.olu && (k.icUzun || 0) >= 12 && (!enIyi || k.icUzun > enIyi.icUzun)) enIyi = k; });
      D.karolar.forEach(function (k) { k.icUzun = 0; });
      if (enIyi) karoKesildi(enIyi, Math.atan2(p.y - dokunBas.y, p.x - dokunBas.x));
    }
    dokunBas = null;
  }
  cv.addEventListener('touchstart', basla, { passive: false });
  cv.addEventListener('touchmove', hareket, { passive: false });
  cv.addEventListener('touchend', bitir, { passive: false });
  cv.addEventListener('touchcancel', bitir, { passive: false });
  cv.addEventListener('mousedown', function (e) { if (e.button === 0) basla(e); });
  window.addEventListener('mousemove', function (e) { if (basili) hareket(e); });
  window.addEventListener('mouseup', bitir);
  document.addEventListener('touchmove', function (e) { if (e.target === cv) e.preventDefault(); }, { passive: false });

  var ALTIN_IK = '<svg class="ik" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e9b949"/><circle cx="12" cy="12" r="7.2" fill="none" stroke="#fff2c2" stroke-width="1.6" opacity=".7"/><rect x="9.6" y="9.6" width="4.8" height="4.8" rx="1" fill="#8a5a12" transform="rotate(45 12 12)"/></svg>';
  /* ================================================================ ilerleme: kuşak, altın, seri, günlük düello, dükkân */
  var KUSAKLAR = [
    { ad: 'Beyaz Kuşak', renk: '#f2f2f2', xp: 0 },
    { ad: 'Sarı Kuşak', renk: '#ffd23d', xp: 250 },
    { ad: 'Turuncu Kuşak', renk: '#ff9a3d', xp: 700 },
    { ad: 'Yeşil Kuşak', renk: '#3ed27a', xp: 1400 },
    { ad: 'Mavi Kuşak', renk: '#3fa9ff', xp: 2400 },
    { ad: 'Mor Kuşak', renk: '#a86bff', xp: 3800 },
    { ad: 'Kahverengi Kuşak', renk: '#a0643a', xp: 5600 },
    { ad: 'Siyah Kuşak', renk: '#1c1c22', xp: 8000 }
  ];
  function kusakAl(xp) {
    var i = 0;
    while (i + 1 < KUSAKLAR.length && xp >= KUSAKLAR[i + 1].xp) i++;
    var k = KUSAKLAR[i];
    if (i + 1 < KUSAKLAR.length) return { i: i, ad: k.ad, renk: k.renk, alt: k.xp, ust: KUSAKLAR[i + 1].xp, siyah: false };
    var dan = Math.floor((xp - k.xp) / 3000);
    return { i: i + dan, ad: dan ? 'Siyah Kuşak · ' + dan + '. Dan' : k.ad, renk: k.renk, alt: k.xp + dan * 3000, ust: k.xp + (dan + 1) * 3000, siyah: true };
  }
  function kusakBilgi() { return kusakAl(kayit.xp || 0); }
  var DUKKAN = {
    atki: [
      { id: 'kizil', ad: 'Kızıl', renk: '#ff5a3c', fiyat: 0 },
      { id: 'gece', ad: 'Gece Mavisi', renk: '#3f7bff', fiyat: 150 },
      { id: 'yesim', ad: 'Yeşim', renk: '#2fd6a0', fiyat: 150 },
      { id: 'mor', ad: 'Mor Sis', renk: '#b56bff', fiyat: 300 },
      { id: 'altin', ad: 'Altın', renk: '#ffc93d', fiyat: 300, kusak: 2 },
      { id: 'sakura', ad: 'Sakura', renk: '#ff8fc0', fiyat: 450 },
      { id: 'beyaz', ad: 'Kar Beyazı', renk: '#f4f6ff', fiyat: 450, kusak: 3 },
      { id: 'ejder', ad: 'Ejder Ateşi', renk: '#ff2a1f', fiyat: 800, kusak: 5 }
    ],
    kiyafet: [
      { id: 'gece', ad: 'Gece Siyahı', fiyat: 0 },
      { id: 'lacivert', ad: 'Lacivert', fiyat: 200 },
      { id: 'yesim', ad: 'Orman Yeşimi', fiyat: 200 },
      { id: 'mor', ad: 'Gölge Moru', fiyat: 350 },
      { id: 'kar', ad: 'Kar Ninjası', fiyat: 500, kusak: 2 },
      { id: 'kizil', ad: 'Kızıl Zırh', fiyat: 700, kusak: 3 },
      { id: 'samuray', ad: 'Altın Samuray', fiyat: 1200, kusak: 4 },
      { id: 'obsidyen', ad: 'Obsidyen Zırh', fiyat: 1500, kusak: 5 }
    ],
    kafa: [
      { id: 'bant', ad: 'Alın Bandı', fiyat: 0 },
      { id: 'sapka', ad: 'Hasır Şapka', fiyat: 300 },
      { id: 'kitsune', ad: 'Tilki Maskesi', fiyat: 500, kusak: 2 },
      { id: 'oni', ad: 'Oni Maskesi', fiyat: 800, kusak: 3 },
      { id: 'kabuto', ad: 'Samuray Miğferi', fiyat: 1200, kusak: 4 }
    ],
    kilic: [
      { id: 'celik', ad: 'Çelik Katana', fiyat: 0 },
      { id: 'buz', ad: 'Buz Kılıcı', fiyat: 350 },
      { id: 'yesim', ad: 'Yeşim Kılıç', fiyat: 350 },
      { id: 'altin', ad: 'Altın Katana', fiyat: 600, kusak: 2 },
      { id: 'kizil', ad: 'Kızıl Ay', fiyat: 900, kusak: 3 },
      { id: 'obsidyen', ad: 'Obsidyen', fiyat: 1200, kusak: 5 }
    ],
    esya: [
      { id: 'zaman1', ad: 'Zaman Parşömeni', adet: 1, fiyat: 40, aciklama: 'Savunmada ve altın düellosunda +4 sn, Hız Düellosu\'nda +5 sn' },
      { id: 'zaman5', ad: '5 Zaman Parşömeni', adet: 5, fiyat: 160, aciklama: '5 tane, 40 altın indirimli' },
      { id: 'tilsim', ad: 'Seri Tılsımı', adet: 1, fiyat: 150, tilsim: true, aciklama: 'Bir gün gelemezsen serini korur · en çok 2 tane' }
    ],
    iz: [
      { id: 'buz', ad: 'Buz', renk: ['90,170,255', '180,225,255'], fiyat: 0 },
      { id: 'ates', ad: 'Ateş', renk: ['255,110,30', '255,205,130'], fiyat: 200 },
      { id: 'zehir', ad: 'Zehir', renk: ['70,240,110', '195,255,195'], fiyat: 200 },
      { id: 'altin', ad: 'Altın', renk: ['255,185,50', '255,232,165'], fiyat: 400, kusak: 2 },
      { id: 'golge', ad: 'Gölge', renk: ['165,85,255', '220,190,255'], fiyat: 400 },
      { id: 'sakura', ad: 'Sakura', renk: ['255,105,170', '255,200,225'], fiyat: 600, kusak: 4 }
    ]
  };
  // kıyafet gövde renkleri (üst, orta, alt, arka kol/bacak; zırhlılarda omuzluk ve süs rengi)
  var KIYAFET_RENK = {
    lacivert: { ust: '#2a3c78', orta: '#121c3c', alt: '#060a18', arka: '#04070f' },
    yesim: { ust: '#1f5040', orta: '#0d241b', alt: '#040c08', arka: '#030806' },
    mor: { ust: '#4a2a78', orta: '#1c0f34', alt: '#08050f', arka: '#06040b' },
    kar: { ust: '#d6dae8', orta: '#8a90a8', alt: '#40465a', arka: '#2c3040' },
    kizil: { ust: '#7a1c26', orta: '#2e0b12', alt: '#0e0306', arka: '#0a0204', zirh: '#d6b062', zirhKoyu: '#3a0c14' },
    samuray: { ust: '#6a5020', orta: '#2c200a', alt: '#0e0a03', arka: '#0a0702', zirh: '#ffd36a', zirhKoyu: '#3a2a0c' },
    obsidyen: { ust: '#26242e', orta: '#0a0a0e', alt: '#000000', arka: '#000000', zirh: '#9a7bff', zirhKoyu: '#14121c' }
  };
  var KILIC_RENK = {
    celik: { r: ['#8e98b8', '#e9eefc', '#ffffff'] },
    buz: { r: ['#5aa8d8', '#d8f4ff', '#ffffff'], isik: 'rgba(120,220,255,0.35)' },
    yesim: { r: ['#2e8a64', '#9ff0c8', '#eafff6'], isik: 'rgba(62,230,168,0.3)' },
    altin: { r: ['#a87a24', '#ffe08a', '#fff6d8'], kenar: '#fff4c8' },
    kizil: { r: ['#7a0c18', '#ff4a5a', '#ffd0d4'], isik: 'rgba(255,60,80,0.35)' },
    obsidyen: { r: ['#08060c', '#3a2c4a', '#b49aff'], isik: 'rgba(150,110,255,0.35)', kenar: '#d8c8ff' }
  };
  function urunBul(tur, id) { var l = DUKKAN[tur]; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return l[0]; }
  window.NE_OYUNCU_RENK = function () { return urunBul('atki', kayit.kozmetik.atki).renk; };
  function izRenk() { return urunBul('iz', kayit.kozmetik.iz).renk; }
  function oyuncuKz() { var z = kayit.kozmetik; return { kiyafet: z.kiyafet || 'gece', kafa: z.kafa || 'bant', kilic: z.kilic || 'celik' }; }
  function oyuncuNinja() {
    var n = new Ninja(1, oyuncuRenk());
    var k = kusakBilgi();
    n.kusakRenk = k.renk; n.kusakSiyah = k.siyah;
    n.kz = oyuncuKz();
    n.izRenk = izRenk();
    return n;
  }
  // rakiplerin de kıyafeti var: ustalar miğferli, haydutlar maskeli, diğerleri arada bir şapkalı ya da maskeli
  function rakipKz(r) {
    if (!r) return { kiyafet: 'gece', kafa: 'bant', kilic: 'celik' };
    if (r.kz) return r.kz;
    var h = 0, id = String(r.id || r.name || ''); for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    if (r.usta === 2) return { kiyafet: ['samuray', 'obsidyen', 'kizil'][h % 3], kafa: 'kabuto', kilic: ['altin', 'obsidyen', 'kizil'][h % 3] };
    if (r.usta === 1) return { kiyafet: ['kizil', 'mor', 'lacivert'][h % 3], kafa: ['sapka', 'oni', 'kabuto'][h % 3], kilic: ['celik', 'kizil', 'buz'][h % 3] };
    var kafa = ['bant', 'bant', 'bant', 'sapka', 'bant', 'kitsune', 'bant', 'bant'][h % 8];
    return { kiyafet: ['gece', 'gece', 'lacivert', 'yesim', 'gece', 'mor', 'gece'][(h >>> 3) % 7], kafa: kafa, kilic: ['celik', 'celik', 'celik', 'buz', 'yesim'][(h >>> 5) % 5] };
  }
  function tarihYaz(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function bugun() { return tarihYaz(new Date()); }
  function dunTarih() { return tarihYaz(new Date(Date.now() - 864e5)); }
  // günde bir kez: seri sayacı; 3, 7, 14, 30... günde altın ödülü
  function seriGuncelle() {
    var b = bugun();
    if (kayit.seri.gun === b) return 0;
    kayit.seri.sayi = kayit.seri.gun === dunTarih() ? kayit.seri.sayi + 1 : 1;
    kayit.seri.gun = b;
    kayit.seri.enIyi = Math.max(kayit.seri.enIyi || 0, kayit.seri.sayi);
    kayit.seri.kirik = null;
    // ilk 3 günlük seride hediye tılsım: tılsımı oyuncuya tanıtır
    if (kayit.seri.sayi >= 3 && !kayit.tilsimHediye) { kayit.tilsimHediye = true; if (tilsimEkle(1) && D) D.tilsimHediye = true; }
    return [3, 7, 14, 30, 60, 100].indexOf(kayit.seri.sayi) >= 0 ? 100 : 0;
  }
  function odulVer(xp, altin) {
    var once = kusakAl(kayit.xp);
    var eskiXp = kayit.xp;
    kayit.xp += xp; kayit.altin += altin;
    var yeni = kusakAl(kayit.xp);
    kaydet();
    return { once: once, sonra: yeni, xp: xp, altin: altin, eskiXp: eskiXp, yukseldi: yeni.ad !== once.ad };
  }
  function gunlukRakip() {
    // günün ustası oyuncunun genel yolundan seçilir (sınav ve hayat yolları ayrı çalışmadır)
    var acik = acikRakipler().filter(function (r) { return seviyeYol(r.lvl) === 'genel'; });
    if (!acik.length) acik = acikRakipler();
    var h = 7, b = bugun();
    for (var i = 0; i < b.length; i++) h = (h * 31 + b.charCodeAt(i)) >>> 0;
    var r = acik[h % acik.length];
    var tl = Object.keys(TEMALAR);
    return { id: r.id, lvl: r.lvl, name: r.name, color: r.color, title: 'Günün Ustası', world: r.world, tag: r.tag, rule: r.rule, n: r.n, tema: tl[(h >>> 3) % tl.length], gunluk: true };
  }
  function gunlukYapildi() { return kayit.gunluk.tarih === bugun(); }

  /* ================================================================ 0.6 bağlılık: günlük görevler, günlük giriş ödülü, diriliş */
  var GOREV_HAVUZ = [
    { tip: 'zafer', hedef: 2, odul: 60, ad: '2 düello kazan' },
    { tip: 'kombo', hedef: 8, odul: 50, ad: 'Bir düelloda x8 kombo yap', enCok: true },
    { tip: 'kusursuz', hedef: 4, odul: 50, ad: '4 kusursuz cümle kur' },
    { tip: 'savunma', hedef: 3, odul: 50, ad: 'Rakibin 3 hatasını yakala' },
    { tip: 'kelime', hedef: 25, odul: 40, ad: '25 doğru kelime kes' },
    { tip: 'ofke', hedef: 1, odul: 80, ad: 'ÖFKE MODU\'na gir (x10 kombo)' },
    { tip: 'vurus', hedef: 5, odul: 45, ad: '{v} ile 5 kez vur' },
    { tip: 'vurus', hedef: 4, odul: 45, ad: '{v} ile 4 kez vur' },
    { tip: 'tekrar', hedef: 1, odul: 40, ad: 'Bir antrenman bitir' },
    { tip: 'kelimeDojo', hedef: 1, odul: 50, ad: 'Bir kelime dojosu kazan' },
    { tip: 'gc', hedef: 1, odul: 40, ad: 'Günün Cümlesi\'ni bitir' }
  ];
  function tohumla(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function gorevler() {
    var b = bugun();
    if (kayit.gorev && kayit.gorev.tarih === b && kayit.gorev.liste) return kayit.gorev;
    var rn = mulberry(tohumla('gorev' + b)), havuz = GOREV_HAVUZ.slice(), liste = [], tipler = {};
    var vl = acikVuruslar().filter(function (v) { return v.kademe >= 2 && v.id !== 'ay'; });
    while (liste.length < 3 && havuz.length) {
      var i = Math.floor(rn() * havuz.length), g0 = havuz.splice(i, 1)[0];
      if (tipler[g0.tip]) continue;
      if (g0.tip === 'ofke' && kusakBilgi().i < 1) continue;
      tipler[g0.tip] = 1;
      var gg = { tip: g0.tip, hedef: g0.hedef, odul: g0.odul, ad: g0.ad, ilerleme: 0, alindi: false, enCok: !!g0.enCok };
      if (g0.tip === 'vurus') { var v = vl[Math.floor(rn() * vl.length)] || VURUS_DIZIN.donerek; gg.vurus = v.id; gg.ad = g0.ad.replace('{v}', v.ad); }
      liste.push(gg);
    }
    kayit.gorev = { tarih: b, liste: liste, bonus: false };
    kaydet();
    return kayit.gorev;
  }
  function gorevIlerle(tip, n, ek) {
    var G = gorevler(), degisti = false;
    G.liste.forEach(function (g0) {
      if (g0.tip !== tip || g0.ilerleme >= g0.hedef) return;
      if (tip === 'vurus' && g0.vurus !== ek) return;
      var once = g0.ilerleme;
      g0.ilerleme = Math.min(g0.hedef, g0.enCok ? Math.max(g0.ilerleme, n) : g0.ilerleme + n);
      if (g0.ilerleme !== once) degisti = true;
      if (g0.ilerleme >= g0.hedef && once < g0.hedef) {
        if (D) { D.bitenGorev = D.bitenGorev || []; D.bitenGorev.push(g0.ad); sonra(0.3, function () { yazi(W / 2, L.ust + 26, '✓ GÖREV TAMAM', '#9ff0c8', 18, 1.5, 'etiket'); }); Ses.sentez('odul', { ses: 0.3, gecikme: 0.3 }); }
      }
    });
    if (degisti) kaydet();
  }
  function gorevSayaci() { var G = gorevler(), n = 0; G.liste.forEach(function (g0) { if (g0.ilerleme >= g0.hedef && !g0.alindi) n++; }); if (!G.bonus && G.liste.every(function (g0) { return g0.alindi; })) n++; return n; }
  function gorevCiz() {
    var G = gorevler(), h = '';
    G.liste.forEach(function (g0, i) {
      var bitti = g0.ilerleme >= g0.hedef, oran = Math.round(g0.ilerleme / g0.hedef * 100);
      h += '<div class="gorev' + (g0.alindi ? ' alindi' : bitti ? ' hazir' : '') + '"><div class="g-metin"><span>' + kacis(g0.ad) + '</span><div class="g-bar"><i style="width:' + oran + '%"></i></div><small>' + g0.ilerleme + ' / ' + g0.hedef + '</small></div>' +
        '<button class="g-al" data-i="' + i + '">' + (g0.alindi ? '✓' : ALTIN_IK + '+' + g0.odul) + '</button></div>';
    });
    var hepsi = G.liste.every(function (g0) { return g0.alindi; });
    h += '<button class="gorev-bonus' + (G.bonus ? ' alindi' : hepsi ? ' hazir' : '') + '" id="gorev-bonus">' + (G.bonus ? 'Günün Sandığı açıldı ✓' : '<span>Üçünü bitir → <b>Günün Sandığı</b></span><span class="gb-odul">' + ALTIN_IK + '+100 · ⌛ +1</span>') + '</button>';
    $('gorev-liste').innerHTML = h;
    var yarin = new Date(); yarin.setHours(24, 0, 0, 0);
    $('gorev-sure').textContent = 'Yenilenmesine ' + sureYaz(yarin - Date.now());
    Array.prototype.forEach.call($('gorev-liste').querySelectorAll('.g-al'), function (b) {
      b.onclick = function () {
        var g0 = G.liste[+b.getAttribute('data-i')];
        if (g0.alindi) return;
        if (g0.ilerleme < g0.hedef) { bilgiNotu('Görev bitince ödülünü buradan alırsın.'); return; }
        g0.alindi = true; kayit.altin += g0.odul; kaydet();
        paraUcur(b, g0.odul); gorevCiz();
      };
    });
    $('gorev-bonus').onclick = function () {
      if (G.bonus) return;
      if (!G.liste.every(function (g0) { return g0.alindi; })) { bilgiNotu('Üç görevi de bitir, Günün Sandığı açılsın.'); return; }
      G.bonus = true; kayit.altin += 100; kayit.esya.zaman = (kayit.esya.zaman || 0) + 1; kaydet();
      paraUcur($('gorev-bonus'), 100); Ses.sentez('odul', { ses: 0.6 }); gorevCiz();
    };
  }
  // altın uçuşu: ödül düğmesinden sayaca
  function paraUcur(kaynak, miktar) {
    var r = kaynak.getBoundingClientRect(), hedef = $('altin-say').getBoundingClientRect();
    var n = Math.min(12, 4 + Math.round(miktar / 20));
    for (var i = 0; i < n; i++) (function (i) {
      var el = document.createElement('i'); el.className = 'ucan-para'; document.body.appendChild(el);
      var x0 = r.left + r.width / 2 + rnd(-20, 20), y0 = r.top + r.height / 2 + rnd(-10, 10), x1 = hedef.left + 14, y1 = hedef.top + hedef.height / 2;
      el.style.left = x0 + 'px'; el.style.top = y0 + 'px';
      setTimeout(function () { el.style.transform = 'translate(' + (x1 - x0) + 'px,' + (y1 - y0) + 'px) scale(.7)'; el.style.opacity = '0.2'; }, 30 + i * 45);
      setTimeout(function () { el.remove(); if (i === n - 1) { haritaSayaclar(); var s0 = $('altin-say'); s0.classList.remove('pat'); void s0.offsetWidth; s0.classList.add('pat'); } Ses.sentez('para', { ses: 0.5 }); }, 620 + i * 45);
    })(i);
    Titresim.vur('orta');
  }
  // günlük giriş ödülü: 7 günlük takvim (gün kaçarsa 1. güne döner)
  var GIRIS_ODUL = [{ altin: 30 }, { zaman: 1 }, { altin: 60 }, { tilsim: 1 }, { altin: 100 }, { altin: 60, zaman: 2 }, { altin: 250, zaman: 3, buyuk: true }];
  function girisOdulYaz(o) { return (o.altin ? ALTIN_IK + o.altin : '') + (o.altin && o.zaman ? '<br>' : '') + (o.zaman ? '⌛ ' + o.zaman : '') + (o.tilsim ? TILSIM_IK + ' Tılsım' : ''); }
  function girisKontrol() {
    if (!kayit.rehber) return false;
    var G = kayit.giris || (kayit.giris = { gun: '', sira: 0 });
    if (G.gun === bugun()) return false;
    var sira = G.gun === dunTarih() ? (G.sira % 7) + 1 : 1;
    var h = '<div class="tore-ust">GÜNLÜK ÖDÜL</div><h2 class="baslik d" style="margin:6px 0 4px">' + sira + '. gün</h2><p class="aciklama" style="margin:0 0 14px">Her gün gel, ödül büyüsün. 7. gün büyük sandık!</p><div class="giris-izgara">';
    GIRIS_ODUL.forEach(function (o, i) { h += '<div class="giris-gun' + (i + 1 < sira ? ' gecti' : i + 1 === sira ? ' bugun' : '') + (o.buyuk ? ' buyuk' : '') + '"><span>' + (i + 1) + '. gün</span><b>' + girisOdulYaz(o) + '</b></div>'; });
    h += '</div>';
    $('giris-ic').innerHTML = h;
    $('giris-dip').innerHTML = '<button class="btn d parla" id="giris-al">Topla</button>';
    $('perde-giris').className = 'perde acik';
    Ses.sentez('odul', { ses: 0.4 });
    $('giris-al').onclick = function () {
      var o = GIRIS_ODUL[sira - 1];
      G.gun = bugun(); G.sira = sira;
      kayit.altin += o.altin || 0; kayit.esya.zaman = (kayit.esya.zaman || 0) + (o.zaman || 0);
      var tilsimGeldi = o.tilsim ? tilsimEkle(o.tilsim) : 0; if (o.tilsim && !tilsimGeldi) kayit.altin += 40;
      kaydet();
      $('perde-giris').className = 'perde';
      if (o.altin) paraUcur($('giris-al'), o.altin); else haritaSayaclar();
      if (o.zaman) bilgiNotu('+' + o.zaman + ' Zaman Parşömeni çantana eklendi.');
      if (o.tilsim) bilgiNotu(tilsimGeldi ? 'Seri Tılsımı çantana eklendi. Bir gün gelemezsen serini korur.' : 'Tılsım çantan dolu (2/2): yerine +40 altın.');
      Ses.sentez('odul', { ses: 0.6 });
    };
    return true;
  }

  /* ================================================================ seri tılsımı, seri onarma, günlük hatırlatma */
  // Seri Tılsımı: bir gün gelemezsen serin kendiliğinden korunur (en çok 2 tane taşınır; takvimin 4. günü, dükkân, 3 günlük seri hediyesi).
  // Tılsım yetmezse seri kırılır; döndüğün gün altınla onarabilirsin. Hatırlatmalar cihazda planlanır, sunucu yok: günde en çok 1, en çok 3 gün ileri.
  var TILSIM_EN = 2, TILSIM_FIYAT = 150, ONARIM_FIYAT = 250;
  var TILSIM_IK = '<svg class="ik tilsim-ik" viewBox="0 0 24 24"><path d="M6.5 2.5h11v16.6l-5.5 3-5.5-3z" fill="#f3e6c4"/><path d="M6.5 2.5h11v2.3h-11z" fill="#c9a861"/><circle cx="12" cy="10.2" r="3.6" fill="#e0353f"/><path d="M12 7.3c.4 1.5 2.1 2.2 2.1 4.1a2.1 2.1 0 0 1-4.2 0c0-1 .7-1.7 1.1-2.1 0 .7.4 1.1.8 1.1 0-1.4.2-2 .2-3.1z" fill="#f3e6c4"/><path d="M9 15.4h6M9.7 17.6h4.6" stroke="#8a6a3a" stroke-width="1.2" stroke-linecap="round"/></svg>';
  var ALEV_SVG = '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 1-6 1-9z" fill="#ff7a2a"/><path d="M12 12c.6 2 3 3 3 5a3 3 0 0 1-6 0c0-1.4 1-2.4 1.6-3 0 1 .6 1.6 1.2 1.6 0-1.6.2-2.4.2-3.6z" fill="#ffd23a"/></svg>';
  function gunFarki(a, b) { function p(t) { var x = String(t).split('-'); return Date.UTC(+x[0], +x[1] - 1, +x[2]); } var f = Math.round((p(b) - p(a)) / 864e5); return isFinite(f) ? f : 0; }
  function tilsimEkle(n) { var once = kayit.tilsim || 0; kayit.tilsim = Math.min(TILSIM_EN, once + n); return kayit.tilsim - once; }
  function seriCanli() { return kayit.seri.gun === bugun() || kayit.seri.gun === dunTarih(); }
  // uygulama açılınca: kaçırılan günleri tılsımla kapat; yetmezse seri kırılır
  function seriKoru() {
    var S = kayit.seri; if (!S || !S.gun || !S.sayi || !kayit.rehber) return null;
    var fark = gunFarki(S.gun, bugun()); if (fark <= 1) return null;
    var eksik = fark - 1;
    if ((kayit.tilsim || 0) >= eksik) { kayit.tilsim -= eksik; S.gun = dunTarih(); S.kirik = null; kaydet(); return { tur: 'korundu', adet: eksik, sayi: S.sayi }; }
    if (S.kirik && S.kirik.gun === bugun()) return null;
    S.kirik = { gun: bugun(), sayi: S.sayi }; kaydet();
    return S.sayi >= 3 ? { tur: 'kirildi', sayi: S.sayi } : null;
  }
  function seriOnarilabilir() { var S = kayit.seri; return !!(S.kirik && S.kirik.gun === bugun() && !seriCanli() && S.sayi >= 3); }
  function seriPencere(o, bitince) {
    var ic = '', dip = '';
    var tl = kayit.tilsim || 0;
    if (o.tur === 'korundu') {
      ic = '<div class="seri-gorsel korundu"><div class="sg-alev">' + ALEV_SVG + '</div><div class="sg-tilsim">' + TILSIM_IK + '</div><b class="d">' + o.sayi + '</b></div>' +
        '<h2 class="baslik d">Serin kurtuldu!</h2><p class="aciklama">' + (o.adet > 1 ? o.adet + ' gün' : 'Dün') + ' gelemedin ama Seri Tılsımı devreye girdi. <b>' + o.sayi + ' günlük</b> serin devam ediyor.</p>' +
        '<p class="aciklama soluk">Kalan tılsım: ' + tl + '/' + TILSIM_EN + (tl < TILSIM_EN ? ' · Dükkânda ' + TILSIM_FIYAT + ' altın' : '') + '</p>';
      dip = '<button class="btn d parla" id="seri-tamam">Bugün de devam et</button>' + (tl === 0 ? '<button class="btn ikincil" id="seri-dukkan">Tılsım al · ' + TILSIM_FIYAT + ' altın</button>' : '');
      Ses.sentez('odul', { ses: 0.5 });
    } else {
      var yeter = kayit.altin >= ONARIM_FIYAT;
      ic = '<div class="seri-gorsel kirik"><div class="sg-alev">' + ALEV_SVG + '</div><b class="d">' + o.sayi + '</b></div>' +
        '<h2 class="baslik d">Serin söndü</h2><p class="aciklama"><b>' + o.sayi + ' günlük</b> serin bitti. Ama yalnız bugün onarabilirsin.</p>' +
        '<p class="aciklama soluk">İpucu: Seri Tılsımı taşırsan bir gün gelemediğinde serin kendiliğinden korunur.</p>';
      dip = '<button class="btn d parla" id="seri-onar"' + (yeter ? '' : ' disabled') + '>' + (yeter ? 'Seriyi onar · ' + ALTIN_IK + ONARIM_FIYAT : 'Onarmak için ' + ONARIM_FIYAT + ' altın gerekir') + '</button><button class="btn ikincil" id="seri-yeni">Yeni seri başlat</button>';
      Ses.sentez('kalp', { ses: 0.4 });
    }
    $('seri-ic').innerHTML = ic; $('seri-dip').innerHTML = dip;
    $('perde-seri').className = 'perde acik';
    function kapat() { $('perde-seri').className = 'perde'; haritaSayaclar(); if (bitince) bitince(); }
    var b;
    if ((b = $('seri-tamam'))) b.onclick = kapat;
    if ((b = $('seri-yeni'))) b.onclick = kapat;
    if ((b = $('seri-dukkan'))) b.onclick = function () { $('perde-seri').className = 'perde'; dukkanTur = 'esya'; dukkanAc(); };
    if ((b = $('seri-onar'))) b.onclick = function () {
      if (kayit.altin < ONARIM_FIYAT || !seriOnarilabilir()) return;
      kayit.altin -= ONARIM_FIYAT; kayit.seri.gun = dunTarih(); kayit.seri.kirik = null; kaydet();
      Ses.sentez('yuksel', { ses: 0.6 }); Titresim.vur('zafer');
      bilgiNotu(o.sayi + ' günlük serin geri geldi. Bugün bir düello yap, seri büyüsün!');
      kapat();
    };
  }
  // üst şeritteki alev sayacına dokununca: seri, en iyi seri, tılsımlar, hatırlatma
  function seriBilgi() {
    var S = kayit.seri, c = seriCanli() ? S.sayi : 0, tl = kayit.tilsim || 0;
    var ic = '<div class="seri-gorsel' + (c ? '' : ' kirik') + '"><div class="sg-alev">' + ALEV_SVG + '</div><b class="d">' + c + '</b></div>' +
      '<h2 class="baslik d">' + (c ? c + ' günlük seri' : 'Seri yok') + '</h2>' +
      '<p class="aciklama">' + (S.gun === bugun() ? 'Bugünkü düellonu yaptın. Yarın gel, seri büyüsün.' : c ? 'Bugün bir düello yap, serin ' + (c + 1) + ' gün olsun.' : 'Bugün bir düello yap, yeni serin başlasın.') + '</p>' +
      '<div class="seri-satirlar"><div><span>En iyi seri</span><b>' + (S.enIyi || 0) + ' gün</b></div><div><span>Seri Tılsımı</span><b>' + TILSIM_IK + ' ' + tl + '/' + TILSIM_EN + '</b></div>' +
      (Bildirim.destek() ? '<div><span>Hatırlatma</span><b>' + (kayit.ayar.bildirim ? kayit.ayar.bildirimSaat || '19:30' : 'Kapalı') + '</b></div>' : '') + '</div>' +
      '<p class="aciklama soluk" style="margin-top:12px">3, 7, 14, 30, 60 ve 100 günde altın ödülü var.</p>';
    var dip = '<button class="btn d" id="seri-tamam">Tamam</button>' + (tl < TILSIM_EN ? '<button class="btn ikincil" id="seri-dukkan">Tılsım al · ' + TILSIM_FIYAT + ' altın</button>' : '') +
      (seriOnarilabilir() ? '<button class="btn ikincil" id="seri-onar2">Söndü: ' + S.sayi + ' günü onar · ' + ONARIM_FIYAT + ' altın</button>' : '');
    $('seri-ic').innerHTML = ic; $('seri-dip').innerHTML = dip;
    $('perde-seri').className = 'perde acik';
    $('seri-tamam').onclick = function () { $('perde-seri').className = 'perde'; };
    var b;
    if ((b = $('seri-dukkan'))) b.onclick = function () { $('perde-seri').className = 'perde'; dukkanTur = 'esya'; dukkanAc(); };
    if ((b = $('seri-onar2'))) b.onclick = function () { seriPencere({ tur: 'kirildi', sayi: S.sayi }); };
  }
  function tilsimCiz(cnv) {
    var x = cnv.getContext('2d'), s = cnv.width;
    x.clearRect(0, 0, s, s);
    var bg = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    bg.addColorStop(0, '#4a1a26'); bg.addColorStop(1, '#0d0a1c');
    x.fillStyle = bg; x.beginPath(); x.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); x.fill();
    var w = s * 0.34, h = s * 0.62, x0 = s / 2 - w / 2, y0 = s * 0.16;
    x.save(); x.translate(s / 2, s / 2); x.rotate(-0.08); x.translate(-s / 2, -s / 2);
    x.shadowColor = 'rgba(255,90,90,0.55)'; x.shadowBlur = s * 0.12;
    x.fillStyle = '#f3e6c4'; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + w, y0); x.lineTo(x0 + w, y0 + h); x.lineTo(s / 2, y0 + h + s * 0.08); x.lineTo(x0, y0 + h); x.closePath(); x.fill();
    x.shadowBlur = 0;
    x.fillStyle = '#c9a861'; x.fillRect(x0, y0, w, h * 0.12);
    var mx = s / 2, my = y0 + h * 0.42, mr = w * 0.32;
    x.fillStyle = '#e0353f'; x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.fill();
    // mühürde küçük alev: tılsım serinin alevini korur
    x.fillStyle = '#f3e6c4'; x.beginPath();
    x.moveTo(mx, my - mr * 0.8);
    x.bezierCurveTo(mx + mr * 0.15, my - mr * 0.3, mx + mr * 0.62, my - mr * 0.1, mx + mr * 0.58, my + mr * 0.28);
    x.arc(mx, my + mr * 0.28, mr * 0.58, 0, Math.PI);
    x.bezierCurveTo(mx - mr * 0.58, my, mx - mr * 0.35, my - mr * 0.15, mx - mr * 0.25, my - mr * 0.3);
    x.quadraticCurveTo(mx - mr * 0.1, my - mr * 0.05, mx + mr * 0.02, my - mr * 0.1);
    x.quadraticCurveTo(mx + mr * 0.05, my - mr * 0.45, mx, my - mr * 0.8);
    x.fill();
    x.strokeStyle = '#8a6a3a'; x.lineCap = 'round';
    for (var i = 0; i < 3; i++) { x.beginPath(); x.moveTo(x0 + w * 0.22, y0 + h * (0.7 + i * 0.09)); x.lineTo(x0 + w * (0.78 - i * 0.08), y0 + h * (0.7 + i * 0.09)); x.stroke(); }
    x.restore();
  }

  // günlük hatırlatma: @capacitor/local-notifications (yalnız uygulamada; tarayıcıda görünmez)
  var Bildirim = (function () {
    var IDLER = [101, 102, 103];
    function eklenti() { return window.__NE_BILDIRIM_SAHTE || Yerel.eklenti('LocalNotifications'); }
    function destek() { var p = eklenti(); return !!(p && p.schedule); }
    function soz(v) { return v && typeof v.then === 'function' ? v : { then: function (f) { f(v); } }; }
    function izinIste(cb) {
      var p = eklenti(); if (!p) { cb(false); return; }
      try { soz(p.requestPermissions()).then(function (r) { cb(!!r && r.display === 'granted'); }, function () { cb(false); }); } catch (e) { cb(false); }
    }
    function metinler(sira) {
      // sira: 0 = en yakın bildirim. Seri uyarısı yalnız seri gerçekten tehlikedeyken ve yalnız ilk bildirimde.
      var m = [];
      var r = null; try { r = sonrakiHedef(); } catch (e) { r = null; }
      var l = r ? lafSec(r, 'giris') : null;
      if (l) m.push([r.name + ': “' + l.en + '”', l.tr + ' Cevabını kılıcınla ver!']);
      var k = 0; try { k = srsHazir().length + kelHazir().length; } catch (e) { }
      if (k >= 3) m.push(['📚 ' + k + ' kelime unutulmak üzere', 'Tam unutmadan tekrar edersen kalıcı olur. Kelime kartların hazır.']);
      var hd = null; try { hd = hikayeHedef(); } catch (e) { }
      if (hd && !hd.bitti && !hd.final && hd.b) { var ps = parcaSayisi(); m.push([ps ? '📜 Parşömenin ' + ps + '/6 parçası sende' : '📜 Dil Parşömeni seni bekliyor', hd.b.gen + ' ' + (ps ? 'sıradaki' : 'ilk') + ' parçayı saklıyor. Yer: ' + hd.b.yer + '.']); }
      if (typeof gununCumlesiHazir === 'function') m.push(['✍️ Günün Cümlesi yayında', 'Bugünün 5 cümlesi herkes için aynı. Sen kaçını hatasız kurarsın?']);
      m.push(['🎁 Günlük ödülün hazır', 'Her gün gel, ödül büyüsün. 7. günde büyük sandık seni bekliyor.']);
      return m;
    }
    function planla() {
      var p = eklenti(); if (!p) return;
      try { if (p.cancel) p.cancel({ notifications: IDLER.map(function (i) { return { id: i }; }) }); } catch (e) { }
      if (!kayit.ayar.bildirim || !kayit.rehber) return;
      var saat = String(kayit.ayar.bildirimSaat || '19:30').split(':');
      var S = kayit.seri, oynadi = S.gun === bugun(), liste = [], m = metinler();
      var gunKay = new Date().getDate();
      for (var g = 0; g < 4 && liste.length < 3; g++) {
        var t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() + g); t.setHours(+saat[0] || 19, +saat[1] || 0, 0, 0);
        if (g === 0 && (oynadi || t.getTime() < Date.now() + 15 * 60000)) continue;
        var tehlike = S.sayi >= 2 && ((g === 0 && !oynadi && seriCanli()) || (g === 1 && oynadi));
        var mt = tehlike && !liste.length ? ['🔥 ' + S.sayi + ' günlük serin tehlikede', 'Tek bir düello serini kurtarır. 2 dakika yeter.' + ((kayit.tilsim || 0) ? '' : ' Tılsımın da yok!')] : m[(gunKay + g) % m.length];
        liste.push({ id: IDLER[liste.length], title: mt[0], body: mt[1], schedule: { at: t, allowWhileIdle: true }, smallIcon: 'ic_stat_ninja', iconColor: '#F5C96A' });
      }
      if (liste.length) { try { p.schedule({ notifications: liste }); } catch (e) { } }
      window.__NE_planlanan = liste;
    }
    function ac(cb) {
      izinIste(function (ok) {
        kayit.ayar.bildirim = ok; if (!kayit.ayar.bildirimSaat) kayit.ayar.bildirimSaat = '19:30';
        kaydet(); planla(); if (cb) cb(ok);
      });
    }
    function kapat() { kayit.ayar.bildirim = false; kaydet(); planla(); }
    return { destek: destek, planla: planla, ac: ac, kapat: kapat, izinIste: izinIste };
  })();
  var SAATLER = ['08:00', '12:30', '17:00', '19:30', '21:00'];
  function saatSecici(id, secili) {
    var h = '<div class="saat-sec" id="' + id + '">';
    SAATLER.forEach(function (sa) { h += '<button data-saat="' + sa + '" class="' + (sa === secili ? 'secili' : '') + '">' + sa + '</button>'; });
    return h + '</div>';
  }
  function saatBagla(id, fn) {
    Array.prototype.forEach.call($(id).children, function (b) { b.onclick = function () { Array.prototype.forEach.call($(id).children, function (c) { c.className = c === b ? 'secili' : ''; }); Ses.cal('tik', { ses: 0.3 }); fn(b.getAttribute('data-saat')); }; });
  }
  // yumuşak izin sorusu: işletim sisteminin penceresinden önce, iyi bir anda (3. zaferden sonra), en çok 2 kez, 3 gün arayla
  function bildirimSor() {
    if (!Bildirim.destek() || kayit.ayar.bildirim || !kayit.rehber) return false;
    var B = kayit.bildirimSor || (kayit.bildirimSor = { n: 0, gun: '' });
    if (B.n >= 2 || (kayit.istat.zafer || 0) < 3 || (B.gun && gunFarki(B.gun, bugun()) < 3)) return false;
    B.n++; B.gun = bugun(); kaydet();
    var sec = kayit.ayar.bildirimSaat || '19:30';
    var c = seriCanli() ? kayit.seri.sayi : 0;
    $('seri-ic').innerHTML = '<div class="seri-gorsel"><div class="sg-alev">' + ALEV_SVG + '</div><b class="d">' + Math.max(1, c) + '</b></div>' +
      '<h2 class="baslik d">Serini birlikte koruyalım</h2><p class="aciklama">Günde en fazla 1 kısa hatırlatma: serin tehlikedeyken, kelimelerin unutulmak üzereyken ya da bir rakip sana laf attığında.</p>' +
      '<p class="aciklama soluk" style="margin-bottom:8px">Ne zaman hatırlatayım?</p>' + saatSecici('sor-saat', sec);
    $('seri-dip').innerHTML = '<button class="btn d parla" id="sor-evet">Hatırlat</button><button class="btn ikincil" id="sor-hayir">Şimdi değil</button>';
    $('perde-seri').className = 'perde acik';
    saatBagla('sor-saat', function (sa) { sec = sa; });
    $('sor-hayir').onclick = function () { $('perde-seri').className = 'perde'; };
    $('sor-evet').onclick = function () {
      $('perde-seri').className = 'perde';
      kayit.ayar.bildirimSaat = sec;
      Bildirim.ac(function (ok) { bilgiNotu(ok ? 'Tamam! Her gün ' + sec + ' civarı hatırlatırım. Ayarlar\'dan değiştirebilirsin.' : 'Bildirim izni verilmedi. İstersen telefonunun ayarlarından açabilirsin.'); });
    };
    return true;
  }
  // diriliş: rakibin canı yarının altındayken yenilirsen bir kez geri dönebilirsin (günde 1 bedava, sonra 80 altın)
  var DIRIL_FIYAT = 80;
  function dirilUygun() {
    if (!D || D.dirildi || D.antrenman || D.hiz || D.altin || D.takim || D.ilk || D.gc) return false;
    return D.rakipCan / D.rakipMax <= 0.5;
  }
  function dirilBedava() { return (kayit.diril || {}).gun !== bugun(); }
  function dirilTeklif() {
    D.dirilOnceMod = D.mod; D.mod = 'diril'; D.durdu = true; D.kesilebilir = false;
    var oran = Math.max(1, Math.round(D.rakipCan / D.rakipMax * 100)), bedava = dirilBedava(), yeter = bedava || kayit.altin >= DIRIL_FIYAT;
    var h = '<div class="tore-ust" style="color:#ff8a95">PES ETME!</div><h2 class="baslik d" style="margin:6px 0 2px">Rakibin canı %' + oran + '</h2>' +
      '<div class="yakin-bar"><i style="width:' + oran + '%"></i></div>' +
      '<p class="aciklama" style="margin:10px 0 4px">Bir vuruş uzaktasın. Dirilirsen canının yarısıyla düelloya dönersin.</p>' +
      '<div class="geri-say"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="iz"/><circle cx="22" cy="22" r="19" class="dolu" id="diril-halka"/></svg><b id="diril-sn">7</b></div>';
    $('diril-ic').innerHTML = h;
    $('diril-dip').innerHTML = '<button class="btn d parla" id="diril-evet"' + (yeter ? '' : ' disabled') + '>' + (bedava ? 'Diril · bugün bedava' : 'Diril · ' + ALTIN_IK + DIRIL_FIYAT) + '</button><button class="btn ikincil" id="diril-hayir" style="margin-top:10px">Vazgeç</button>';
    $('perde-diril').className = 'perde acik';
    Ses.sentez('kalp', { ses: 0.7 });
    var sn = 7, bitti = false;
    function kapat() { bitti = true; clearInterval(iv); $('perde-diril').className = 'perde'; }
    var iv = setInterval(function () { sn--; var e = $('diril-sn'); if (e) e.textContent = Math.max(0, sn); if (sn > 0) Ses.sentez('kalp', { ses: 0.35 }); if (sn <= 0) { kapat(); dirilVazgec(); } }, 1000);
    $('diril-evet').onclick = function () {
      if (bitti) return;
      if (!bedava && kayit.altin < DIRIL_FIYAT) return;
      kapat();
      if (bedava) kayit.diril = { gun: bugun() }; else kayit.altin -= DIRIL_FIYAT;
      kaydet(); dirilYap();
    };
    $('diril-hayir').onclick = function () { if (bitti) return; kapat(); dirilVazgec(); };
  }
  function dirilVazgec() { if (!D) return; D.durdu = false; D.mod = D.dirilOnceMod || 'ara'; D.dirilReddi = true; duelloBitti(false); }
  function dirilYap() {
    if (!D) return;
    D.dirildi = true; D.durdu = false; D.senCan = 50; canCiz();
    zamanlayicilar = []; yavasSure = 0; zamanOlcek = 1;
    sen.eylemKes(); sen.vy = 0; sen.oy = 0; sen.don = 0; sen.oynat([['yuklen', 0.2], ['zafer', 0.25], ['hazir', 0.3]]);
    var m = sen.merkez();
    isik(m.x, m.y, L.boy * 1.6, '#9ff0c8'); halka(m.x, m.y, L.boy, '#9ff0c8'); kivilcim(m.x, m.y, 40, '#bff7dd', 700); alev(m.x, L.zemin - 10, 16, 1);
    sokDalgasi(sen.x + sen.ox, L.zemin, L.boy * 1.8, '#9ff0c8', 0.6);
    flas = 0.5; flasRenk = '160,255,210';
    ilan('DİRİLDİN!', 'Son şans · canın %50', '#9ff0c8', true);
    Ses.sentez('odul', { ses: 0.7 }); Ses.cal('gong', { ses: 0.6 }); Titresim.vur('zafer');
    D.karolar.forEach(function (o) { o.faz = 'git'; o.t = 0; });
    $('sure').style.display = 'none';
    if (D.dirilOnceMod === 'savunma' && D.sav) { D.mod = 'savunma'; sonra(1.1, function () { savunmaSonuc(false); }); }
    else { D.mod = 'ara'; $('duzeltme').style.display = 'none'; sonra(1.3, sonrakiTur); }
  }

  function kusakSvg(renk, siyah) {
    var a = acik(renk, siyah ? 0.18 : 0.35), k = koyu(renk, siyah ? 1 : 0.62);
    return '<defs><linearGradient id="kgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + k + '"/></linearGradient></defs>' +
      '<path d="M8 42 Q110 30 212 42 L212 64 Q110 52 8 64 Z" fill="url(#kgr)"/>' +
      '<path d="M100 54 L66 110 L86 116 L110 66 Z" fill="url(#kgr)"/><path d="M120 54 L156 108 L136 116 L110 66 Z" fill="url(#kgr)"/>' +
      '<rect x="91" y="34" width="38" height="34" rx="9" fill="url(#kgr)" stroke="rgba(0,0,0,.3)" stroke-width="2"/>' +
      (siyah ? '<path d="M8 53 Q110 41 212 53" stroke="#d6b062" stroke-width="2.5" fill="none"/><path d="M104 64 L76 110" stroke="#d6b062" stroke-width="2"/>' : '');
  }
  function kusakToreni(k, sonra) {
    $('tore-kusak').innerHTML = kusakSvg(k.renk, k.siyah);
    $('tore-ad').textContent = k.ad;
    var yeniV = null; VURUSLAR.forEach(function (v) { if (v.kusak === k.i) yeniV = v; });
    $('tore-yazi').innerHTML = yeniV ? 'Yeni vuruş açıldı: <b style="color:#ffd36a">' + kacis(yeniV.ad) + '</b><br><span style="font-size:13px">' + kacis(yeniV.aciklama) + '</span>' : 'Ninjanın kuşağı artık bu renk. Daha zor dojolar seni bekliyor.';
    var tz = $('tore-izle'); if (tz) { tz.style.display = yeniV ? 'block' : 'none'; tz.onclick = function () { $('perde-kusak').className = 'perde'; $('perde-sonuc').className = 'perde'; vurusOnizle(yeniV.id); }; }
    $('perde-kusak').className = 'perde acik';
    Ses.cal('zafer', { ses: 0.7 }); Ses.cal('gong', { ses: 0.6, gecikme: 0.2 });
    $('tore-tamam').onclick = function () { $('perde-kusak').className = 'perde'; if (sonra) sonra(); };
  }

  /* ---------------------------------------------------------------- dükkân */
  var dukkanTur = 'vurus';
  var DUKKAN_SEKME = [['vurus', 'Vuruşlar'], ['kiyafet', 'Kıyafet'], ['kafa', 'Başlık'], ['kilic', 'Kılıç'], ['atki', 'Atkı'], ['iz', 'Kılıç izi'], ['esya', 'Eşya']];
  // Vuruş Kitabı: bütün vuruş stilleri, nasıl çıktıkları, açılma koşulu, izle ve imza seçimi
  function vurusKitabi() {
    var vk = vurusKayit(), k = kusakBilgi(), h = '<p class="aciklama" style="flex:1 1 100%;margin:0 5px 12px">Kombo büyüdükçe ninjan daha güçlü vuruşlara geçer: <b style="color:#bff7dd">x3</b> dönerek ve havadan vuruşlar, <b style="color:#9fe0ff">x5</b> gölge ve şimşek, <b style="color:#ffd98a">x8</b> ejder ve bin kesik, <b style="color:#ff8a2a">x10 ÖFKE MODU</b>. <b style="color:#ffd36a">İmza vuruşun</b> kusursuz cümlelerde ve son vuruşta çıkar.</p>';
    VURUSLAR.forEach(function (v) {
      var acik = vurusAcikMi(v.id), imza = vk.imza === v.id, say = vk.sayac[v.id] || 0;
      var kosul = v.kademe === 1 ? 'Her kelimede' : v.kademe === 2 ? 'x3 komboda' : v.kademe === 3 ? 'x5 komboda' : v.kademe === 4 ? 'x8 komboda' : v.id === 'ay' ? 'Yalnız imza vuruşu' : 'Öfke Modu\'nda';
      h += '<div class="vurus-urun' + (acik ? '' : ' kilitli') + (imza ? ' imza' : '') + '" data-id="' + v.id + '"><canvas width="152" height="152"></canvas><div class="vu-bilgi">' +
        '<b>' + kacis(v.ad) + (imza ? ' <em class="imza-cip">İMZA</em>' : '') + '</b><span class="vu-kosul">' + kosul + (acik && say ? ' · ' + say + ' kez yaptın' : '') + '</span>' +
        '<span class="vu-acik">' + kacis(v.aciklama) + '</span><div class="vu-dugmeler">';
      if (acik) {
        h += '<button class="vu-btn izle">▶ İzle</button>';
        if (v.kademe >= 2) h += '<button class="vu-btn imza-sec' + (imza ? ' secili' : '') + '">' + (imza ? 'İmza vuruşun' : 'İmza yap') + '</button>';
      } else {
        h += '<button class="vu-btn izle">▶ İzle</button><button class="vu-btn al">' + ALTIN_IK + v.fiyat + '</button><span class="vu-kilit">ya da ' + kacis(KUSAKLAR[v.kusak].ad) + '</span>';
      }
      h += '</div></div></div>';
    });
    $('dukkan-liste').innerHTML = h;
    Array.prototype.forEach.call($('dukkan-liste').querySelectorAll('.vurus-urun'), function (el) {
      var id = el.getAttribute('data-id'), v = VURUS_DIZIN[id];
      vurusIkonCiz(el.querySelector('canvas'), id, !vurusAcikMi(id));
      var b;
      if ((b = el.querySelector('.izle'))) b.onclick = function () { vurusOnizle(id); };
      if ((b = el.querySelector('.imza-sec'))) b.onclick = function () { vk.imza = id; kaydet(); Ses.sentez('cin', { ses: 0.3 }); dukkanAc(); };
      if ((b = el.querySelector('.al'))) b.onclick = function () {
        if (kayit.altin < v.fiyat) { bilgiNotu('Yeterli altının yok. ' + KUSAKLAR[v.kusak].ad + ' olunca bedava açılır.'); return; }
        kayit.altin -= v.fiyat; vk.acik[id] = 1; kaydet();
        Ses.sentez('odul', { ses: 0.6 }); haritaSayaclar(); dukkanAc();
        bilgiNotu(v.ad + ' açıldı! Düelloda kombo yaptıkça çıkacak.');
      };
    });
  }
  // vuruş simgesi: ninjanın o vuruştaki duruşu + vuruşun ışığı
  function vurusIkonCiz(cnv, id, kilit) {
    var x = cnv.getContext('2d'), s = cnv.width, v = VURUS_DIZIN[id];
    x.clearRect(0, 0, s, s);
    x.save(); yuvarlakDortgen(x, 0, 0, s, s, s * 0.18); x.clip();
    var bg = x.createRadialGradient(s * 0.55, s * 0.45, s * 0.05, s * 0.5, s * 0.5, s * 0.75);
    bg.addColorStop(0, koyu(v.renk, 0.42)); bg.addColorStop(1, '#0a0715');
    x.fillStyle = bg; x.fillRect(0, 0, s, s);
    var poz = { hilal: 'vurus', shuriken: 'firlat', donerek: 'donus', havadan: 'kivril', golge: 'vurus', simsek: 'yukari', ejder: 'yukari', bin: 'vurus', klon: 'muhur', ay: 'kaldir' }[id];
    var n = new Ninja(1, oyuncuRenk()); n.kz = oyuncuKz();
    var B = s * 0.92, zemin = s * 0.94, oy = id === 'havadan' ? -s * 0.2 : id === 'ay' ? -s * 0.12 : 0, nx = id === 'donerek' ? s * 0.5 : s * 0.36;
    var J = n.eklemler(POZ[poz], nx, oy, { B: B, zemin: zemin });
    for (var i = 0; i < 50; i++) { n.zaman += 1 / 60; n.kumasGuncelle(J); }
    var r = v.renk, c = hexRgb(r).join(',');
    x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    function yay(cx, cy, R, a0, a1, w) { [[w * 3, 0.25], [w * 1.4, 0.6], [w * 0.5, 0.95]].forEach(function (k, j) { x.strokeStyle = j === 2 ? 'rgba(255,255,255,0.95)' : 'rgba(' + c + ',' + k[1] + ')'; x.lineWidth = k[0]; x.beginPath(); x.arc(cx, cy, R, a0, a1); x.stroke(); }); }
    var m = { x: (J.sh.x + J.hip.x) / 2, y: (J.sh.y + J.hip.y) / 2 };
    if (id === 'hilal') yay(s * 0.62, s * 0.42, s * 0.2, -1.1, 1.1, s * 0.03);
    else if (id === 'shuriken') { for (var q = 0; q < 3; q++) { x.save(); x.translate(s * (0.66 + q * 0.09), s * (0.3 + q * 0.12)); x.rotate(q); x.fillStyle = '#e8eaf8'; x.beginPath(); for (var p = 0; p < 8; p++) { var rr = p % 2 ? s * 0.012 : s * 0.04, aa = p * Math.PI / 4; x.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } x.fill(); x.restore(); } }
    else if (id === 'donerek') { for (var q2 = 0; q2 < 2; q2++) { x.save(); x.translate(m.x, m.y + (q2 - 0.5) * s * 0.12); x.scale(1, 0.22); yay(0, 0, s * 0.36, q2 * 2, q2 * 2 + 3.6, s * 0.03); x.restore(); } }
    else if (id === 'havadan') { x.save(); x.translate(s * 0.62, s * 0.62); x.rotate(0.9); yay(-s * 0.15, 0, s * 0.28, -1.1, 1.1, s * 0.035); x.restore(); }
    else if (id === 'golge') { x.fillStyle = 'rgba(' + c + ',0.35)'; x.fillRect(s * 0.05, m.y - s * 0.03, s * 0.9, s * 0.06); x.fillStyle = '#fff'; x.fillRect(s * 0.05, m.y - s * 0.006, s * 0.9, s * 0.012); }
    else if (id === 'simsek') { var bx = s * 0.72, by = 0; x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = s * 0.014; x.beginPath(); x.moveTo(bx, by); for (var z = 1; z <= 6; z++) x.lineTo(bx + (z % 2 ? -1 : 1) * s * 0.06, by + z * s * 0.13); x.stroke(); x.strokeStyle = 'rgba(' + c + ',0.5)'; x.lineWidth = s * 0.05; x.stroke(); }
    else if (id === 'ejder') { for (var z2 = 0; z2 < 14; z2++) { var u = z2 / 13, fx2 = s * 0.66 + Math.sin(u * 8) * s * 0.12, fy = s * (0.92 - u * 0.8), gr = x.createRadialGradient(fx2, fy, 0, fx2, fy, s * 0.08); gr.addColorStop(0, 'rgba(255,230,160,0.9)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = gr; x.fillRect(fx2 - s * 0.08, fy - s * 0.08, s * 0.16, s * 0.16); } }
    else if (id === 'bin') { for (var z3 = 0; z3 < 7; z3++) { x.save(); x.translate(s * (0.62 + Math.sin(z3 * 2.1) * 0.12), s * (0.45 + Math.cos(z3 * 1.7) * 0.15)); x.rotate(z3 * 0.9); x.fillStyle = '#fff'; x.fillRect(-s * 0.14, -s * 0.006, s * 0.28, s * 0.012); x.restore(); } }
    else if (id === 'ay') { var gr2 = x.createRadialGradient(s * 0.7, s * 0.3, 0, s * 0.7, s * 0.3, s * 0.3); gr2.addColorStop(0, 'rgba(255,240,200,0.6)'); gr2.addColorStop(1, 'rgba(255,220,150,0)'); x.fillStyle = gr2; x.fillRect(0, 0, s, s); yay(s * 0.4, s * 0.6, s * 0.48, -1.6, 0.2, s * 0.03); }
    x.globalCompositeOperation = 'source-over';
    if (id === 'klon') { [[s * 0.2, 0.55], [s * 0.1, 0.35]].forEach(function (k) { x.save(); x.translate(k[0], -s * 0.02); x.globalAlpha = k[1]; n.figur(x, J, { arka: '#b56bff', on: '#b56bff', kumas: '#b56bff', kilic: '#b56bff', detay: false, kafa: n.kz.kafa }); x.restore(); }); }
    x.save();
    if (id === 'havadan') { x.translate(m.x, m.y); x.rotate(0.6); x.translate(-m.x, -m.y); }
    x.save(); x.translate(s * 0.012, -s * 0.012);
    n.figur(x, J, { arka: 'rgba(205,208,255,0.4)', on: 'rgba(205,208,255,0.55)', kumas: 'rgba(205,208,255,0.4)', kilic: 'rgba(205,208,255,0.55)', detay: false, kafa: n.kz.kafa });
    x.restore();
    var ky = KIYAFET_RENK[n.kz.kiyafet];
    var gr3 = x.createLinearGradient(s, 0, 0, s); gr3.addColorStop(0, ky ? ky.ust : '#2c2646'); gr3.addColorStop(0.5, ky ? ky.orta : '#0e0c18'); gr3.addColorStop(1, ky ? ky.alt : '#050409');
    n.figur(x, J, { arka: ky ? ky.arka : '#060509', on: gr3, kumas: n.renk, kumasK: koyu(n.renk, 0.55), kusak: kusakBilgi().renk, kilic: 'metal', goz: n.renk, detay: true, kafa: n.kz.kafa, zirh: ky && ky.zirh, zirhKoyu: ky && ky.zirhKoyu });
    x.restore();
    if (kilit) {
      x.fillStyle = 'rgba(8,6,18,0.55)'; x.fillRect(0, 0, s, s);
      x.fillStyle = '#fff'; x.globalAlpha = 0.9;
      var lx = s * 0.5, ly = s * 0.52, lw = s * 0.2;
      x.fillRect(lx - lw / 2, ly - lw * 0.1, lw, lw * 0.8);
      x.strokeStyle = '#fff'; x.lineWidth = s * 0.03; x.beginPath(); x.arc(lx, ly - lw * 0.1, lw * 0.32, Math.PI, 0); x.stroke();
      x.globalAlpha = 1;
    }
    x.restore();
    x.strokeStyle = rgba(r, kilit ? 0.25 : 0.7); x.lineWidth = s * 0.02; yuvarlakDortgen(x, s * 0.01, s * 0.01, s * 0.98, s * 0.98, s * 0.17); x.stroke();
  }
  // vuruş önizlemesi: menüyü gizler, ninja kukla rakibe önce normal, sonra imza hâliyle vurur
  var onizleme = null;
  function vurusOnizle(id) {
    $('perde-dukkan').className = 'perde';
    ['ekran-baslik', 'ekran-seviye', 'ekran-harita'].forEach(function (e) { $(e).className = 'ekran'; });
    D = null; zamanlayicilar = []; fx = []; klonlar = []; karartma.a = karartma.h = 0;
    sen = oyuncuNinja(); sen.x = L.senX; sen.ox = 0;
    rakip = new Ninja(-1, '#9b7bff'); rakip.x = L.rakipX; rakip.kz = { kiyafet: 'gece', kafa: 'sapka', kilic: 'celik' };
    var v = VURUS_DIZIN[id];
    var el = $('onizleme'); el.querySelector('b').textContent = v.ad; el.className = 'acik';
    onizleme = { id: id };
    var t1 = vurusYap(sen, rakip, id, { hasar: 0, buyuk: id === 'ay' });
    if (id !== 'ay' && v.kademe >= 2) {
      sonra(t1 + 1.1, function () { if (!onizleme) return; el.querySelector('span').textContent = 'İMZA HÂLİ'; vurusYap(sen, rakip, id, { hasar: 0, buyuk: true }); });
      sonra(t1 + 3.2, onizlemeBitir);
    } else sonra(t1 + 1.6, onizlemeBitir);
    el.querySelector('span').textContent = id === 'ay' ? 'EFSANE BİTİRİCİ' : 'VURUŞ';
  }
  function onizlemeBitir() {
    if (!onizleme) return;
    onizleme = null;
    $('onizleme').className = '';
    sen.eylemKes(); rakip.eylemKes();
    haritaAc(); dukkanTur = 'vurus'; dukkanAc();
  }
  function dukkanAc() {
    $('perde-dukkan').className = 'perde acik';
    var sk = '';
    DUKKAN_SEKME.forEach(function (t) { sk += '<button data-t="' + t[0] + '" class="' + (t[0] === dukkanTur ? 'secili' : '') + '">' + t[1] + '</button>'; });
    $('dukkan-sekme').innerHTML = sk;
    Array.prototype.forEach.call($('dukkan-sekme').children, function (b) { b.onclick = function () { dukkanTur = b.getAttribute('data-t'); Ses.cal('tik', { ses: 0.3 }); dukkanAc(); }; });
    $('dukkan-altin').lastChild.textContent = kayit.altin;
    var k = kusakBilgi(), h = '';
    if (dukkanTur === 'vurus') { vurusKitabi(); $('dukkan-kapat').onclick = function () { $('perde-dukkan').className = 'perde'; haritaAc(); }; return; }
    if (dukkanTur === 'esya') {
      h += '<p class="aciklama" style="flex:1 1 100%;margin:0 5px 12px">Elinde <b style="color:#ffd98a">' + (kayit.esya.zaman || 0) + '</b> Zaman Parşömeni ve <b style="color:#ffd98a">' + (kayit.tilsim || 0) + '/' + TILSIM_EN + '</b> Seri Tılsımı var. Zaman Parşömeni için düelloda süre çubuğu çıkınca kum saatine dokun; tılsım kendiliğinden çalışır.</p>';
      DUKKAN.esya.forEach(function (u) {
        var dolu = u.tilsim && (kayit.tilsim || 0) >= TILSIM_EN;
        h += '<div class="urun' + (dolu ? ' sahip' : '') + '" data-id="' + u.id + '"><canvas width="168" height="168"></canvas><b>' + kacis(u.ad) + '</b><span class="urun-not">' + kacis(u.aciklama) + '</span><button class="urun-btn">' + (dolu ? 'Çanta dolu · 2/2' : ALTIN_IK + u.fiyat) + '</button></div>';
      });
    } else {
      DUKKAN[dukkanTur].forEach(function (u) {
        var sahip = !!kayit.kozmetik.sahip[dukkanTur][u.id], giyili = kayit.kozmetik[dukkanTur] === u.id;
        var kilit = !sahip && u.kusak && k.i < u.kusak;
        var btn = giyili ? 'Kullanılıyor' : sahip ? 'Kullan' : kilit ? KUSAKLAR[u.kusak].ad + ' gerekir' : ALTIN_IK + u.fiyat;
        h += '<div class="urun' + (giyili ? ' giyili' : sahip ? ' sahip' : kilit ? ' kilitli' : '') + '" data-id="' + u.id + '"><canvas width="168" height="168"></canvas><b>' + kacis(u.ad) + '</b><button class="urun-btn">' + btn + '</button></div>';
      });
    }
    $('dukkan-liste').innerHTML = h;
    Array.prototype.forEach.call($('dukkan-liste').querySelectorAll('.urun'), function (el) {
      var u = urunBul(dukkanTur, el.getAttribute('data-id')), c = el.querySelector('canvas');
      var kz = oyuncuKz();
      if (dukkanTur === 'atki') portreCiz(c, u.renk, kusakBilgi().renk, kz);
      else if (dukkanTur === 'iz') izOnizleme(c, u.renk);
      else if (dukkanTur === 'kilic') kilicOnizleme(c, u.id);
      else if (dukkanTur === 'esya') { if (u.tilsim) tilsimCiz(c); else kumSaatiCiz(c, u.adet); }
      else { kz[dukkanTur] = u.id; portreCiz(c, oyuncuRenk(), kusakBilgi().renk, kz); }
      el.querySelector('.urun-btn').onclick = function () {
        if (dukkanTur === 'esya') {
          if (u.tilsim && (kayit.tilsim || 0) >= TILSIM_EN) { bilgiNotu('En çok ' + TILSIM_EN + ' Seri Tılsımı taşıyabilirsin.'); return; }
          if (kayit.altin < u.fiyat) { bilgiNotu('Yeterli altının yok. Düello kazanarak altın topla.'); return; }
          kayit.altin -= u.fiyat;
          if (u.tilsim) { tilsimEkle(1); Bildirim.planla(); } else kayit.esya.zaman = (kayit.esya.zaman || 0) + u.adet;
          Ses.cal('kelime', { ses: 0.7, hiz: 1.5 }); kaydet(); dukkanAc(); haritaSayaclar(); return;
        }
        var sahip = !!kayit.kozmetik.sahip[dukkanTur][u.id];
        if (!sahip) {
          if (u.kusak && kusakBilgi().i < u.kusak) { bilgiNotu(KUSAKLAR[u.kusak].ad + ' olunca açılır.'); return; }
          if (kayit.altin < u.fiyat) { bilgiNotu('Yeterli altının yok. Düello kazanarak altın topla.'); return; }
          kayit.altin -= u.fiyat; kayit.kozmetik.sahip[dukkanTur][u.id] = 1;
          Ses.cal('kelime', { ses: 0.7, hiz: 1.5 });
        }
        kayit.kozmetik[dukkanTur] = u.id;
        kaydet();
        sen = oyuncuNinja(); sen.x = L.senX;
        dukkanAc();
        haritaSayaclar();
      };
    });
    $('dukkan-kapat').onclick = function () { $('perde-dukkan').className = 'perde'; haritaAc(); };
  }
  function kilicOnizleme(cnv, id) {
    var x = cnv.getContext('2d'), s = cnv.width;
    x.clearRect(0, 0, s, s);
    var bg = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    bg.addColorStop(0, '#2a2246'); bg.addColorStop(1, '#0d0a1c');
    x.fillStyle = bg; x.beginPath(); x.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); x.fill();
    var n = new Ninja(1, '#ffffff'); n.kz = { kiyafet: 'gece', kafa: 'bant', kilic: id }; n.parla = 0;
    var J = { B: s * 1.5, f: 1, kf: { h: { x: s * 0.3, y: s * 0.7 } }, kilic: { a: { x: s * 0.2, y: s * 0.79 }, b: { x: s * 0.84, y: s * 0.2 } } };
    n.kilicCiz(x, J, 'metal');
  }
  function kumSaatiCiz(cnv, adet) {
    var x = cnv.getContext('2d'), s = cnv.width;
    x.clearRect(0, 0, s, s);
    var bg = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    bg.addColorStop(0, '#3a2a14'); bg.addColorStop(1, '#0d0a1c');
    x.fillStyle = bg; x.beginPath(); x.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); x.fill();
    var n = Math.min(adet, 3);
    for (var i = n - 1; i >= 0; i--) {
      x.save(); x.translate(s * 0.5 + (i - (n - 1) / 2) * s * 0.16, s * 0.5 + i * s * 0.02); x.rotate((i - (n - 1) / 2) * 0.15);
      var w = s * 0.2, h = s * 0.34;
      x.fillStyle = '#c99a4a'; x.fillRect(-w * 0.75, -h * 0.62, w * 1.5, h * 0.1); x.fillRect(-w * 0.75, h * 0.52, w * 1.5, h * 0.1);
      x.fillStyle = 'rgba(210,235,255,0.35)'; x.beginPath(); x.moveTo(-w * 0.6, -h * 0.52); x.lineTo(w * 0.6, -h * 0.52); x.lineTo(w * 0.08, 0); x.lineTo(w * 0.6, h * 0.52); x.lineTo(-w * 0.6, h * 0.52); x.lineTo(-w * 0.08, 0); x.closePath(); x.fill();
      x.fillStyle = '#ffd98a'; x.beginPath(); x.moveTo(-w * 0.35, -h * 0.3); x.lineTo(w * 0.35, -h * 0.3); x.lineTo(0, -h * 0.02); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(-w * 0.5, h * 0.52); x.lineTo(w * 0.5, h * 0.52); x.lineTo(0, h * 0.2); x.closePath(); x.fill();
      x.restore();
    }
    if (adet > 1) { x.fillStyle = '#fff'; x.font = '900 ' + Math.round(s * 0.16) + 'px NE, sans-serif'; x.textAlign = 'right'; x.fillText('×' + adet, s * 0.86, s * 0.9); }
  }
  function izOnizleme(cnv, renk) {
    var x = cnv.getContext('2d'), s = cnv.width;
    x.clearRect(0, 0, s, s);
    var bg = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    bg.addColorStop(0, '#2a2246'); bg.addColorStop(1, '#0d0a1c');
    x.fillStyle = bg; x.beginPath(); x.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); x.fill();
    var pts = [];
    for (var i = 0; i <= 12; i++) { var t = i / 12; pts.push({ x: s * (0.15 + 0.7 * t), y: s * (0.72 - 0.44 * t) + Math.sin(t * Math.PI) * -s * 0.08 }); }
    x.globalCompositeOperation = 'lighter';
    [[s * 0.16, 'rgba(' + renk[0] + ',0.35)'], [s * 0.08, 'rgba(' + renk[1] + ',0.7)'], [s * 0.03, 'rgba(255,255,255,0.95)']].forEach(function (k) {
      x.fillStyle = k[1]; x.beginPath();
      var sol = [], sag = [];
      for (var j = 0; j < pts.length; j++) {
        var a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)], n = dik(birim(fark(b, a))), w = k[0] * (j / (pts.length - 1)) / 2 + 0.5;
        sol.push({ x: pts[j].x + n.x * w, y: pts[j].y + n.y * w }); sag.push({ x: pts[j].x - n.x * w, y: pts[j].y - n.y * w });
      }
      x.moveTo(sol[0].x, sol[0].y); sol.forEach(function (p) { x.lineTo(p.x, p.y); });
      for (var q = sag.length - 1; q >= 0; q--) x.lineTo(sag[q].x, sag[q].y);
      x.closePath(); x.fill();
    });
    x.globalCompositeOperation = 'source-over';
  }

  /* ================================================================ hafıza motoru: aralıklı tekrar (5 kutu) */
  // 1. kutu 10 dk, 2. kutu 1 gün, 3. kutu 3 gün, 4. kutu 7 gün, 5. kutu 21 gün; 5. kutudan da doğru çıkan "öğrenildi" (6) olur
  var KUTU_ARALIK = [0, 10 * 60e3, 864e5, 3 * 864e5, 7 * 864e5, 21 * 864e5];
  function savKopya(m) { return { tip: m.tip || 'kelime', tokens: m.tokens.slice(), idx: m.idx, idx2: m.idx2, dogru: m.dogru, tr: m.tr, kural: m.kural, dogruCumle: m.dogruCumle, klasik: !!m.klasik }; }
  function srsAnahtar(m) { return m.tur === 'cumle' ? 'c:' + m.r + ':' + m.i : 'h:' + m.m.tokens.join(' ') + '|' + m.m.idx; }
  function srsBul(k) { for (var i = 0; i < kayit.tekrar.length; i++) if (kayit.tekrar[i].k === k) return kayit.tekrar[i]; return null; }
  function srsHata(m) {
    var k = srsAnahtar(m), e = srsBul(k), simdi = Date.now();
    if (!e) {
      e = { k: k, tur: m.tur, kutu: 1, vade: 0, hata: 0, t: simdi };
      if (m.tur === 'cumle') { e.r = m.r; e.i = m.i; } else e.m = savKopya(m.m);
      kayit.tekrar.push(e);
    }
    e.kutu = 1; e.vade = simdi + KUTU_ARALIK[1]; e.hata = (e.hata || 0) + 1; e.son = simdi;
    if (kayit.tekrar.length > 400) {
      kayit.tekrar.sort(function (a, b) { return (b.kutu === 6 ? 1 : 0) - (a.kutu === 6 ? 1 : 0) || a.son - b.son; });
      kayit.tekrar.splice(0, kayit.tekrar.length - 400);
    }
  }
  function srsDogru(e) {
    if (!e) return;
    e.kutu = Math.min(6, e.kutu + 1);
    e.vade = e.kutu >= 6 ? 0 : Date.now() + KUTU_ARALIK[e.kutu];
    e.son = Date.now();
  }
  function srsHazir() { var simdi = Date.now(); return kayit.tekrar.filter(function (e) { return e.kutu < 6 && e.vade <= simdi; }); }
  function srsSiradaki() { var v = 0; kayit.tekrar.forEach(function (e) { if (e.kutu < 6 && (!v || e.vade < v)) v = e.vade; }); return v; }
  function sureYaz(ms) {
    var dk = Math.ceil(ms / 60e3);
    if (dk < 60) return dk + ' dk';
    var sa = Math.round(dk / 60);
    if (sa < 24) return sa + ' saat';
    return Math.round(sa / 24) + ' gün';
  }
  // eski kayıttaki (v1) hataları tekrar sistemine taşı: hiçbir hata kaybolmaz
  function gocEt() {
    var v = kayit.v || 1;
    if (v < 2) {
      var dizin = {};
      C.rivals.forEach(function (r) { (C.sentences[r.id] || []).forEach(function (s, i) { if (!dizin[s[1]]) dizin[s[1]] = { r: r.id, i: i }; }); });
      (kayit.hatalar || []).forEach(function (h) { var y = dizin[h.en]; if (y) srsHata({ tur: 'cumle', r: y.r, i: y.i }); });
      kayit.tekrar.forEach(function (e) { e.vade = Date.now(); });
    }
    if (v < 3) {
      // 0.4: dojo yolu büyüdü. Yıldızlı her dojonun ardındaki dojo açılır; açılmış hiçbir şey kilitlenmez.
      C.rivals.forEach(function (r) { if (kayit.yildiz[r.id]) { var s = sonrakiRakip(r); if (s && s.lvl === r.lvl) kayit.acik[s.id] = true; } });
      // başlangıç seviyesinden önceki seviyelerin kelime paketleri açık
      var bi = SEVIYELER.indexOf(kayit.baslangic || 'A1');
      (C.packs || []).forEach(function (p) { var pi = SEVIYELER.indexOf(p.lvl); if (pi >= 0 && pi < bi) kayit.acik[p.id] = true; });
      kayit.v = 3;
      kaydet();
    }
  }

  /* ---------------------------------------------------------------- Hata Defteri */
  function defterAc() {
    var hz = srsHazir(), tum = kayit.tekrar.slice().sort(function (a, b) { return (a.kutu === 6) - (b.kutu === 6) || a.vade - b.vade; });
    var ic = '<div class="pencere-ust"><h2 class="baslik d">Hata Defteri</h2></div>';
    if (!tum.length) {
      ic += '<p class="aciklama">Henüz boş. Düelloda yanlış kestiğin kelimeler ve kaçırdığın hatalar buraya düşer; sonra 10 dakika, 1, 3, 7 ve 21 gün arayla tekrar karşına çıkar. Böylece unutmazsın.</p>';
    } else {
      ic += '<p class="aciklama">' + hz.length + ' tekrar şimdi hazır · toplam ' + tum.length + ' kayıt · ' + tum.filter(function (e) { return e.kutu === 6; }).length + ' öğrenildi</p><div class="liste">';
      tum.slice(0, 80).forEach(function (e) {
        var dolu = e.kutu === 6 ? 5 : e.kutu - 1, kutu = '<span class="kutu">';
        for (var q = 1; q <= 5; q++) kutu += q <= dolu ? '<i>●</i>' : '●';
        kutu += '</span>';
        var zaman2 = e.kutu === 6 ? 'öğrenildi' : e.vade <= Date.now() ? 'şimdi' : sureYaz(e.vade - Date.now()) + ' sonra';
        if (e.tur === 'cumle') {
          var r = rakipBul(e.r), s = r ? cumleler(e.r)[e.i] : null;
          if (!s) return;
          ic += '<div><button class="dinle" data-en="' + kacis(s.en) + '">' + hoparlor() + '</button>' + kacis(s.en) + '<small>' + kacis(s.tr) + '</small><small>' + kutu + ' · ' + zaman2 + '</small>' + tmDugme(s.en) + '</div>';
        } else {
          var m = e.m, yan = m.tip === 'sira' ? m.tokens[m.idx] + ' ' + m.tokens[m.idx2] : m.tokens[m.idx];
          ic += '<div><button class="dinle" data-en="' + kacis(m.dogruCumle) + '">' + hoparlor() + '</button><s>' + kacis(yan) + '</s> → <ins>' + kacis(m.tip === 'sira' ? m.tokens[m.idx2] + ' ' + m.tokens[m.idx] : (m.dogru || '(sil)')) + '</ins><small>' + kacis(m.dogruCumle) + '</small><small>' + kacis(m.kural) + '</small><small>' + kutu + ' · ' + zaman2 + '</small></div>';
        }
      });
      ic += '</div>';
    }
    $('defter-ic').innerHTML = ic;
    $('defter-dip').innerHTML = (tum.length ? '<button class="btn d" id="defter-antrenman">Antrenmana başla</button>' : '') + '<button class="btn ikincil" id="defter-kapat" style="margin-top:10px">Kapat</button>';
    $('perde-defter').className = 'perde acik';
    Array.prototype.forEach.call($('defter-ic').querySelectorAll('.dinle'), function (el) { el.onclick = function () { Konus.soyle(el.getAttribute('data-en')); }; });
    tmBagla($('defter-ic'));
    $('defter-kapat').onclick = function () { $('perde-defter').className = 'perde'; };
    var b = $('defter-antrenman'); if (b) b.onclick = function () { $('perde-defter').className = 'perde'; antrenmanBaslat(); };
  }

  /* ================================================================ modlar */
  function antrenmanBaslat() {
    // tekrar kuyruğu: zamanı gelen cümleler, hatalar ve kelimeler karışık
    var kuyruk = srsHazir().slice(0, 6), kel = kelHazir().slice(0, 10 - kuyruk.length);
    kel.forEach(function (w) { kuyruk.push({ tur: 'kelime', w: w }); });
    if (kuyruk.length < 3) {
      var ek = kayit.tekrar.filter(function (e) { return e.kutu < 6 && kuyruk.indexOf(e) < 0; }).sort(function (a, b) { return a.kutu - b.kutu || a.vade - b.vade; });
      kuyruk = kuyruk.concat(ek.slice(0, 6));
      if (kuyruk.length < 3) kelBekleyen(6 - kuyruk.length).forEach(function (w) { if (!kuyruk.some(function (e) { return e.w === w; })) kuyruk.push({ tur: 'kelime', w: w }); });
    }
    kuyruk = karistir(kuyruk).slice(0, 10);
    if (!kuyruk.length) { bilgiNotu('Henüz tekrar edilecek bir şey yok. Kelime dojolarında öğrendiklerin ve düelloda yaptığın hatalar burada birikir.'); return; }
    var r = { id: 'sensei', lvl: sonAcikSeviye(), name: 'Usta Kaze', color: '#e9e4d4', title: 'Hocan', world: 'Antrenman', rule: 'Tekrar et, unutma', n: 0, tema: 'bambu' };
    duelloBaslat(r, { antrenman: kuyruk });
  }
  function hizBaslat() {
    var r = { id: 'hiz', lvl: sonAcikSeviye(), name: 'Şimşek Gölge', color: '#ffe14d', title: '60 saniye', world: 'Hız Düellosu', rule: 'Ne kadar çok cümle?', n: 3, tema: 'firtina' };
    duelloBaslat(r, { hiz: 60 });
  }
  function acikRakipler() { var l = C.rivals.filter(function (r) { return rakipAcikMi(r) && cumleliMi(r); }); return l.length ? l : [C.rivals[0]]; }
  function sonsuzRakip(k) {
    var r = secRastgele(acikRakipler()), tl = Object.keys(TEMALAR);
    return { id: r.id, lvl: r.lvl, name: r.name, color: r.color, title: (k + 1) + '. rakip', world: r.world, tag: r.tag, rule: r.rule, n: Math.min(5, 1 + k), tema: tl[Math.floor(Math.random() * tl.length)] };
  }
  function sonsuzBaslat() { duelloBaslat(sonsuzRakip(0), { sonsuz: true }); }

  /* ================================================================ kelimeler: tanış → kes → hafıza */
  // Kelime dojosu: yeni kelime önce kartla tanıtılır (anlam, sesli okunuş, örnek cümle), sonra dört yoldan kestirilir:
  // anlamdan kelime, kelimeden anlam, dinleyerek, cümlede boşluk. Savunmada rakip yanlış eşleşme ya da yanlış yazım fırlatır.
  var PAKET_DIZIN = {}; (C.packs || []).forEach(function (p, i) { p.sira = i; PAKET_DIZIN[p.id] = p; });
  var paketOnbellek = {}, seviyePaketOnbellek = {};
  function paketBul(id) { return PAKET_DIZIN[id] || null; }
  function seviyePaketleri(l) { return seviyePaketOnbellek[l] || (seviyePaketOnbellek[l] = (C.packs || []).filter(function (p) { return p.lvl === l; })); }
  // kelime: [İngilizce, Türkçe, tür, "çeldirici1|çeldirici2", örnek ("dojo:sıra" ya da "en§tr")]
  function paketKelimeleri(id) {
    if (paketOnbellek[id]) return paketOnbellek[id];
    var out = ((C.words || {})[id] || []).map(function (q, i) {
      return { en: q[0], tr: q[1], pos: q[2] || '', d: q[3] ? q[3].split('|') : [], ornekRef: q[4] || '', pid: id, i: i, k: q[0].toLowerCase() };
    });
    paketOnbellek[id] = out;
    return out;
  }
  var SOZLUK = null;
  function sozluk() {
    if (SOZLUK) return SOZLUK;
    SOZLUK = {};
    (C.packs || []).forEach(function (p) { paketKelimeleri(p.id).forEach(function (w) { if (!SOZLUK[w.k]) SOZLUK[w.k] = w; }); });
    return SOZLUK;
  }
  function kelimeOrnek(w) {
    if (w.ornekC !== undefined) return w.ornekC;
    var r = w.ornekRef, o = null;
    if (r) {
      var j = r.indexOf('§');
      if (j >= 0) o = { en: r.slice(0, j), tr: r.slice(j + 1) };
      else {
        var p = r.lastIndexOf(':'), rid = r.slice(0, p), s = (C.sentences[rid] || [])[+r.slice(p + 1)];
        if (s) o = { en: s[1], tr: s[0] };
      }
    }
    w.ornekC = o;
    return o;
  }
  function kisaAnlam(tr) {
    var a = String(tr || '');
    if (a.length <= 22) return a;
    var p = a.split(/\s\/\s|;\s|,\s/);
    return p[0].length >= 2 && p[0].length < a.length ? p[0] : a;
  }
  function anlamParcalari(tr) { return String(tr || '').toLowerCase().split(/[\s\/,;()]+/).filter(function (x) { return x.length > 2; }); }

  /* ---- kelime hafızası: her kelime [kutu, vade (dakika), hata] */
  var KUTU_DK = [0, 10, 1440, 4320, 10080, 30240];
  function dakika() { return Math.floor(Date.now() / 60000); }
  function kelTanis(w) { if (!kayit.kel[w.k]) kayit.kel[w.k] = [1, dakika() + KUTU_DK[1], 0]; }
  // dogru: zamanı gelmişse (ya da tanıştığı düelloda iki kez hatasız bildiyse) bir üst kutuya çıkar
  function kelDogru(w, zorla) {
    var s = kayit.kel[w.k];
    if (!s) { s = kayit.kel[w.k] = [1, dakika() + KUTU_DK[1], 0]; return; }
    if (zorla || s[1] <= dakika()) { s[0] = Math.min(6, s[0] + 1); s[1] = s[0] >= 6 ? 0 : dakika() + KUTU_DK[s[0]]; }
  }
  function kelHata(w) { var s = kayit.kel[w.k] || [1, 0, 0]; s[0] = 1; s[1] = dakika() + KUTU_DK[1]; s[2] = (s[2] || 0) + 1; kayit.kel[w.k] = s; }
  function kelHazir() {
    var sz = sozluk(), d = dakika(), out = [];
    for (var k in kayit.kel) { var s = kayit.kel[k]; if (s[0] < 6 && s[1] <= d && sz[k]) out.push(sz[k]); }
    out.sort(function (a, b) { return kayit.kel[a.k][1] - kayit.kel[b.k][1]; });
    return out;
  }
  function kelBekleyen(n) {
    var sz = sozluk(), out = [];
    for (var k in kayit.kel) { var s = kayit.kel[k]; if (s[0] < 6 && sz[k]) out.push(sz[k]); }
    out.sort(function (a, b) { return kayit.kel[a.k][0] - kayit.kel[b.k][0] || kayit.kel[a.k][1] - kayit.kel[b.k][1]; });
    return out.slice(0, n);
  }
  function kelSiradaki() { var v = 0; for (var k in kayit.kel) { var s = kayit.kel[k]; if (s[0] < 6 && (!v || s[1] < v)) v = s[1]; } return v * 60000; }
  function kelSayilar() {
    var t = 0, o = 0, u = 0;
    for (var k in kayit.kel) { var s = kayit.kel[k]; t++; if (s[0] >= 2) o++; if (s[0] >= 6) u++; }
    return { tanis: t, ogrenildi: o, usta: u };
  }
  function paketIlerleme(p) {
    var l = paketKelimeleri(p.id), o = 0, t = 0;
    for (var i = 0; i < l.length; i++) { var s = kayit.kel[l[i].k]; if (s) { t++; if (s[0] >= 2) o++; } }
    return { ogrenilen: o, tanisilan: t, toplam: l.length };
  }
  function paketAcikMi(p) {
    if (!p) return false;
    if (kayit.acik[p.id]) return true;
    var l = seviyePaketleri(p.lvl), i = l.indexOf(p);
    if (i === 0) return seviyeYol(p.lvl) !== 'genel' || seviyeAcikMi(p.lvl);
    // bir önceki paketi en az bir kez yen ve kelimelerinin yarısını öğren
    var o = l[i - 1];
    if (o && kayit.yildiz[o.id] && paketIlerleme(o).ogrenilen * 2 >= paketKelimeleri(o.id).length) { kayit.acik[p.id] = true; return true; }
    return false;
  }
  function sonrakiPaket(p) { var l = seviyePaketleri(p.lvl), i = l.indexOf(p); return i >= 0 && i + 1 < l.length ? l[i + 1] : null; }
  function paketRakip(p) {
    return { id: p.id, lvl: p.lvl, name: p.name, color: p.color, title: 'Kelime bekçisi', world: p.ad, tag: p.lvl, rule: p.ilk + ' – ' + p.son, n: p.n, tema: p.tema, kelime: true };
  }

  /* ---- çeldiriciler */
  function kelimeCeldirici(w, n, sesli) {
    var out = [], gor = {}; gor[w.k] = 1;
    function ekle(x) { if (!x) return; var l = x.toLowerCase(); if (gor[l] || out.length >= n) return; gor[l] = 1; out.push(x); }
    var paket = paketKelimeleri(w.pid);
    if (sesli) {
      // dinleme: sesi en çok benzeyen kelimeler
      var aday = paket.concat(w.d.map(function (x) { return { en: x, k: x.toLowerCase() }; })).filter(function (q) { return q.k !== w.k && q.k.indexOf(' ') < 0; });
      aday.sort(function (a, b) { return levenshtein(a.k, w.k) - levenshtein(b.k, w.k); });
      for (var i = 0; i < aday.length && out.length < n; i++) ekle(aday[i].en);
    }
    w.d.forEach(ekle);
    var k = karistir(paket.slice());
    for (var j = 0; j < k.length && out.length < n; j++) ekle(k[j].en);
    return out;
  }
  function anlamCeldirici(w, n) {
    var out = [], dogru = kisaAnlam(w.tr), par = anlamParcalari(w.tr), gor = {};
    gor[dogru.toLowerCase()] = 1;
    var havuz = karistir(paketKelimeleri(w.pid).slice());
    // önce aynı türden kelimelerin anlamları
    havuz.sort(function (a, b) { return (a.pos === w.pos ? 0 : 1) - (b.pos === w.pos ? 0 : 1); });
    for (var i = 0; i < havuz.length && out.length < n; i++) {
      var q = havuz[i]; if (q.k === w.k) continue;
      var a = kisaAnlam(q.tr), l = a.toLowerCase();
      if (gor[l]) continue;
      if (anlamParcalari(q.tr).some(function (x) { return par.indexOf(x) >= 0; })) continue; // eş anlamlı olmasın
      gor[l] = 1; out.push(a);
    }
    return out;
  }
  // Türklerin sık yaptığı yazım hataları; sonuç gerçek bir kelime olmamalı
  var YAZIM_KURAL = [
    function (s) { return s.replace(/([bcdfgklmnprstz])\1/, '$1'); },
    function (s) { var m = /[aeiou]([bcdfgklmnprt])[aeiou]/.exec(s); return m ? s.slice(0, m.index + 1) + m[1] + s.slice(m.index + 1) : s; },
    function (s) { return s.replace(/ie/, 'ei'); }, function (s) { return s.replace(/ei/, 'ie'); },
    function (s) { return s.replace(/ea/, 'ee'); }, function (s) { return s.replace(/ou/, 'o'); },
    function (s) { return s.replace(/tion$/, 'sion'); }, function (s) { return s.replace(/sion$/, 'tion'); },
    function (s) { return s.replace(/ph/, 'f'); }, function (s) { return s.replace(/^kn/, 'n'); }, function (s) { return s.replace(/^wr/, 'r'); },
    function (s) { return s.replace(/ght/, 't'); }, function (s) { return s.replace(/y$/, 'i'); }, function (s) { return s.replace(/c(?=[aou])/, 'k'); },
    function (s) { return s.replace(/able$/, 'ible'); }, function (s) { return s.replace(/ible$/, 'able'); },
    function (s) { return s.replace(/ence$/, 'ance'); }, function (s) { return s.replace(/ance$/, 'ence'); },
    function (s) { return s.replace(/er$/, 'ar'); }, function (s) { return s.replace(/w/, 'v'); }, function (s) { return s.replace(/th/, 't'); },
    function (s) { if (s.length < 5) return s; var i = 1 + Math.floor(Math.random() * (s.length - 3)); return s.slice(0, i) + s.charAt(i + 1) + s.charAt(i) + s.slice(i + 2); }
  ];
  function yanlisYaz(en) {
    var w = en.toLowerCase();
    if (!/^[a-z]{4,}$/.test(w)) return null;
    var sz = sozluk(), k = karistir(YAZIM_KURAL.slice());
    for (var i = 0; i < k.length; i++) {
      var r = k[i](w);
      if (r !== w && r.length >= 3 && !sz[r]) return /^[A-Z]/.test(en) ? buyukHarf(r) : r;
    }
    return null;
  }

  /* ---- düello kuyruğu */
  function testTipi(w, sira) {
    var tipler = ['anlam', 'ters'];
    if (Konus.hazir()) tipler.push('dinle');
    if (kelimeOrnek(w) && boslukluMu(w)) { tipler.push('bosluk'); tipler.push('bosluk'); }
    return tipler[(sira + w.i) % tipler.length];
  }
  function boslukluMu(w) { var o = kelimeOrnek(w); return !!o && tokenle(o.en).some(function (t) { return t.toLowerCase() === w.k; }); }
  function ikinciTip(w, sira) {
    if (boslukluMu(w) && sira % 2 === 0) return 'bosluk';
    if (Konus.hazir() && sira % 3 === 1) return 'dinle';
    return 'ters';
  }
  function kelimeKuyruk(p) {
    var l = paketKelimeleri(p.id);
    var yeniSay = kayit.kelRehber ? 6 : 4;
    var yeni = l.filter(function (w) { return !kayit.kel[w.k]; }).slice(0, yeniSay);
    var eski = l.filter(function (w) { var s = kayit.kel[w.k]; return s && s[0] < 6; }).sort(function (a, b) { var x = kayit.kel[a.k], y = kayit.kel[b.k]; return (x[1] - y[1]) || (x[0] - y[0]); });
    var tekrar = eski.slice(0, yeni.length ? 3 : 9);
    var hz = kelHazir().filter(function (w) { return w.pid !== p.id && SEVIYELER.indexOf(paketBul(w.pid).lvl) <= Math.max(0, SEVIYELER.indexOf(p.lvl)); }).slice(0, yeni.length ? 2 : 3);
    tekrar = tekrar.concat(hz);
    if (!yeni.length && tekrar.length < 4) tekrar = tekrar.concat(karistir(l.filter(function (w) { return tekrar.indexOf(w) < 0; })).slice(0, 8 - tekrar.length));
    // Bir kelime kartında gösterildikten hemen sonra sorulmaz: kartla ilk soru arasında en az iki başka madde olur,
    // ikinci soru daha da sonra gelir. Aradaki boşluklar başka kelimelerin kartları, soruları ve tekrarlarla dolar.
    var q = [], bekle = [], testSay = 0, tekrarSira = karistir(tekrar.slice()), ri = 0;
    function ekle(it) { q.push(it); testSay++; if (testSay % 4 === 0) q.push({ tip: 'savunma', hasar: 10 }); }
    function doldur(zorla) {
      for (var i = 0; i < bekle.length; i++) if (bekle[i].min <= q.length) { var b = bekle.splice(i, 1)[0]; ekle({ tip: b.tip, w: b.w, hasar: 10 }); return true; }
      if (ri < tekrarSira.length) { var w = tekrarSira[ri++]; ekle({ tip: testTipi(w, ri), w: w, hasar: 10 }); return true; }
      if (zorla && bekle.length) { bekle.sort(function (a, b) { return a.min - b.min; }); var b2 = bekle.shift(); ekle({ tip: b2.tip, w: b2.w, hasar: 10 }); return true; }
      return false;
    }
    yeni.forEach(function (w, i) {
      q.push({ tip: 'tanis', w: w, hasar: 3 });
      bekle.push({ w: w, tip: 'anlam', min: q.length + 2 });
      bekle.push({ w: w, tip: ikinciTip(w, i), min: q.length + 7 });
      if (i > 0) doldur(false);
    });
    while (bekle.length || ri < tekrarSira.length) doldur(true);
    if (!q.length || q[q.length - 1].tip !== 'savunma') q.push({ tip: 'savunma', hasar: 10 });
    return { kuyruk: q, yeni: yeni };
  }

  /* ---- kelime testi (hücum): tek yuvalı "cümle" gibi kesilir */
  function kelimeTestBaslat(it) {
    if (!D || D.mod === 'bitti') return;
    D.tur++; D.mod = 'hucum';
    var w = it.w, tip = it.tip, dogru, sec;
    if (tip === 'ters') { dogru = kisaAnlam(w.tr); sec = [dogru].concat(anlamCeldirici(w, 2)); }
    else { dogru = w.en; sec = [w.en].concat(kelimeCeldirici(w, 2, tip === 'dinle')); }
    while (sec.length < 3) sec.push(tip === 'ters' ? '—' : '…');
    D.cumle = { w: [sec], c: ['W'], en: w.en, tr: w.tr, kelimeTest: it, i: -1 };
    D.ki = 0; D.cumleHata = 0; D.cumleTekrar = null; D.dinle = false;
    var rehber = !kayit.kelRehber && D.kelime;
    var ad = { anlam: ['Kelime', 'Türkçesi verilen kelimeyi kes'], ters: ['Anlam', 'Kelimenin Türkçesini kes'], dinle: ['Dinle', 'Duyduğun kelimeyi kes'], bosluk: ['Boşluk', 'Boşluğa uyan kelimeyi kes'] }[tip];
    modYaz(ad[0], ad[1], false, !!it.tekrar);
    var h = '';
    if (tip === 'anlam') h = '<div class="kt-anlam">' + kacis(w.tr) + (w.pos ? '<small>' + kacis(w.pos) + '</small>' : '') + '</div>';
    else if (tip === 'ters') h = '<div class="kt-kelime">' + kacis(w.en) + (w.pos ? '<small>' + kacis(w.pos) + '</small>' : '') + '</div>';
    else if (tip === 'dinle') h = '<button class="dinle-btn" id="dinle-tekrar">' + hoparlor() + '<span>Tekrar dinle</span></button>';
    else {
      var o = kelimeOrnek(w), t = tokenle(o.en), bos = false;
      var cumle = o.en.split(' ').map(function (p) { var temiz = p.replace(/[.,!?;:"“”]/g, ''); if (!bos && temiz.toLowerCase() === w.k) { bos = true; return '<b class="bosluk">' + Array(Math.min(9, temiz.length) + 1).join('_') + '</b>' + kacis(p.slice(temiz.length)); } return kacis(p); }).join(' ');
      h = '<div class="kt-cumle">' + cumle + '<small>' + kacis(o.tr) + '</small></div>';
      if (t.length > 14) h = h.replace('kt-cumle', 'kt-cumle uzun');
    }
    $('tr').innerHTML = h;
    kartBoyu('', 1);
    $('yuvalar').innerHTML = '<span class="yuva simdi kt-yuva"></span>';
    $('duzeltme').style.display = 'none'; $('sure').style.display = 'none';
    yerlesim();
    var b = $('dinle-tekrar'); if (b) b.onclick = function () { Konus.soyle(w.en, { hiz: 0.8 }); };
    // önceki kartın sesli okuması sürüyorsa cevabı söylemesin
    if (tip === 'ters' || tip === 'dinle') sonra(0.15, function () { Konus.soyle(w.en, { hiz: tip === 'dinle' ? 0.8 : 0.9 }); });
    else Konus.sus();
    D.kesilebilir = true;
    D.kelimeEk = tip === 'ters' ? 0.8 : tip === 'dinle' ? 1.0 : tip === 'bosluk' ? 1.0 : 0.5;
    kelimeBaslat();
    if (rehber && !D.rehberTest) { D.rehberTest = true; sonra(0.5, function () { if (D && D.mod === 'hucum') ipucu(ad[1] + '!'); }); sonra(2.6, function () { ipucu(null); }); }
  }
  function kelimeTestHata() {
    var it = D.cumle.kelimeTest;
    if (D.kelime) D.kelime.hatali[it.w.k] = 1;
    kelHata(it.w); kaydet();
  }
  function kelimeTestBitti() {
    var it = D.cumle.kelimeTest, w = it.w, kq = D.kelime, temiz = D.cumleHata === 0;
    D.istat.cumle++; if (temiz) D.istat.kusursuz++;
    if (kq) {
      if (temiz) {
        kq.dogru[w.k] = (kq.dogru[w.k] || 0) + 1;
        if (kq.yeniSet[w.k]) { if (kq.dogru[w.k] >= 2 && !kq.hatali[w.k] && kayit.kel[w.k] && kayit.kel[w.k][0] < 2) kelDogru(w, true); }
        else if (!kq.hatali[w.k]) kelDogru(w, false);
        kq.kalan = Math.max(0, kq.kalan - it.hasar); D.rakipCan = kq.kalan; canCiz();
      } else {
        // hatalı kelime 3 madde sonra yeniden gelir; hasarı o zaman sayılır
        kq.kuyruk.splice(Math.min(kq.kuyruk.length, kq.i + 2), 0, { tip: it.tip === 'ters' ? 'anlam' : it.tip, w: w, hasar: it.hasar, tekrar: true });
      }
      if (kq.gorulen.indexOf(w) < 0) kq.gorulen.push(w);
    } else if (D.antrenman) {
      if (temiz) { kelDogru(w, true); D.antrenman.hatirlanan++; }
    }
    kaydet();
    $('kart').className = temiz ? 'dogru' + (D.kombo >= 2 ? ' kombolu' : '') : 'savunma';
    $('tr').innerHTML = '<div class="kt-sonuc"><b>' + kacis(w.en) + '</b> = ' + kacis(w.tr) + (w.pos ? ' <small>' + kacis(w.pos) + '</small>' : '') + '</div>';
    if (it.tip === 'bosluk') { var o = kelimeOrnek(w); if (o) $('tr').innerHTML += '<div class="kt-ornek">' + vurgula(o.en, w.k) + '</div>'; }
    yerlesim();
    if (it.tip !== 'ters' && it.tip !== 'dinle') Konus.soyle(it.tip === 'bosluk' && kelimeOrnek(w) ? kelimeOrnek(w).en : w.en);
    if (temiz) {
      senVurus(D.kombo >= 5 && D.kombo % 5 === 0, 0);
      var RJ = rakip.J || rakip.eklemler(rakip.poz, rakip.x, 0);
      if (kq) sonra(0.3, function () { yazi(RJ.bas.x, RJ.bas.y - 30, '-' + it.hasar, '#fff', 24, 0.8); });
      if (D.kombo >= 3 && D.kombo % 3 === 0) ilan('x' + D.kombo, 'Kelime serisi', '#ffd98a');
    }
    D.mod = 'ara';
    sonra(temiz ? 1.05 : 1.5, function () {
      if (!D || D.mod === 'bitti') return;
      $('kart').className = '';
      sonrakiTur();
    });
  }
  function vurgula(en, k) {
    var bitti = false;
    return en.split(' ').map(function (p) { var temiz = p.replace(/[.,!?;:"“”]/g, ''); if (!bitti && temiz.toLowerCase() === k) { bitti = true; return '<em>' + kacis(temiz) + '</em>' + kacis(p.slice(temiz.length)); } return kacis(p); }).join(' ');
  }

  /* ---- tanış kartı */
  function tanisBaslat(it) {
    if (!D || D.mod === 'bitti') return;
    var w = it.w, kq = D.kelime;
    D.mod = 'tanis'; D.tanis = it; D.tur++;
    kelTanis(w); kaydet();
    if (kq) { kq.yeniSet[w.k] = 1; if (kq.ogrenilen.indexOf(w) < 0) kq.ogrenilen.push(w); }
    modYaz('Yeni kelime', 'Oku, dinle, sonra kes', false);
    var o = kelimeOrnek(w);
    var h = '<div class="tanis"><div class="tanis-ust"><b class="d">' + kacis(w.en) + '</b><button class="dinle-btn kucuk" id="tanis-dinle">' + hoparlor() + '</button></div>' +
      '<div class="tanis-anlam">' + kacis(w.tr) + (w.pos ? ' <small>' + kacis(w.pos) + '</small>' : '') + '</div>' +
      (o ? '<div class="tanis-ornek">' + vurgula(o.en, w.k) + '<small>' + kacis(o.tr) + '</small></div>' : '') + '</div>';
    $('tr').innerHTML = h;
    kartBoyu('', 0);
    $('yuvalar').innerHTML = '';
    $('duzeltme').style.display = 'none'; $('sure').style.display = 'none';
    $('kart').className = 'tanis-kart' + (D.kombo >= 2 ? ' kombolu' : '');
    yerlesim();
    var b = $('tanis-dinle'); if (b) b.onclick = function () { Konus.soyle(w.en + (o ? '. ' + o.en : ''), { hiz: 0.85 }); };
    sonra(0.2, function () { Konus.soyle(w.en + (o ? '. ' + o.en : ''), { hiz: 0.85 }); });
    D.karolar = D.karolar.filter(function (k) { return !k.olu; });
    var k = new Karo(w.en, 'tahta');
    k.dogru = true; k.tanis = true;
    k.hx = W / 2; k.hy = Math.min(L.alt - k.h, (L.ust + L.alt) / 2 + 10);
    k.x = W / 2; k.y = H + 50; k.bx = k.x; k.by = k.y; k.a = rnd(-0.3, 0.3); k.ha = 0;
    k.gecikme = 0.25; k.t = -0.25; k.asili = 9999; k.ipucu = 0.6;
    D.karolar.push(k);
    D.kesilebilir = false;
    sonra(0.7, function () {
      if (!D || D.mod !== 'tanis') return;
      D.kesilebilir = true;
      if (!kayit.kelRehber && kq && kq.ogrenilen.length === 1) { D.rehberEl = true; ipucu('Yeni kelimeyi oku ve dinle. Hazır olunca tahtayı kes!'); }
    });
  }
  function tanisKes(k, aci) {
    if (!D.kesilebilir) return 'dur';
    var it = D.tanis, kq = D.kelime;
    k.olu = true; D.kesilebilir = false;
    if (D.rehberEl) { D.rehberEl = false; ipucu(null); }
    Ses.cal('kes', { ses: 0.85 }); Ses.cal('kelime', { ses: 0.5, hiz: 1.335 });
    karoKes(k, aci); kivilcim(k.x, k.y, 16, '#9ff0c8', 520); isik(k.x, k.y, k.w, '#9ff0c8'); yaprakPatla(k.x, k.y, 6);
    yazi(k.x, k.y - 34, 'YENİ KELİME', '#9ff0c8', 20, 0.9);
    durak = 0.04;
    if (kq) { kq.kalan = Math.max(0, kq.kalan - it.hasar); D.rakipCan = kq.kalan; canCiz(); }
    senVurus(false, 0);
    D.mod = 'ara';
    sonra(0.6, function () { if (D && D.mod === 'ara') { $('kart').className = ''; sonrakiTur(); } });
    return 'dur';
  }

  /* ---- kelime savunması: yanlış eşleşme ya da yanlış yazım */
  function kelimeSavunmaMaddesi() {
    var kq = D.kelime, paket = paketKelimeleri(D.r.id);
    var havuz = kq.gorulen.slice();
    if (havuz.length < 3) paket.forEach(function (w) { if (havuz.length < 6 && kayit.kel[w.k] && havuz.indexOf(w) < 0) havuz.push(w); });
    if (havuz.length < 3) return null;
    kq.savSira = (kq.savSira || 0) + 1;
    var yazim = kq.savSira % 2 === 0;
    if (yazim) {
      var adaylar = karistir(havuz.filter(function (w) { return /^[a-zA-Z]{5,}$/.test(w.en); }));
      for (var i = 0; i < adaylar.length; i++) {
        var yan = yanlisYaz(adaylar[i].en);
        if (!yan) continue;
        var digerleri = karistir(havuz.filter(function (w) { return w !== adaylar[i] && w.en.indexOf(' ') < 0; })).slice(0, 3);
        if (digerleri.length < 2) break;
        var tokens = digerleri.map(function (w) { return w.en; }), idx = Math.floor(Math.random() * (tokens.length + 1));
        tokens.splice(idx, 0, yan);
        return { tip: 'yazim', kelime: adaylar[i], tokens: tokens, idx: idx, dogru: adaylar[i].en, tr: 'Yazımı yanlış olan kelimeyi kes', kural: 'Doğru yazım: ' + adaylar[i].en + ' (' + kisaAnlam(adaylar[i].tr) + ')', dogruCumle: adaylar[i].en };
      }
    }
    var uc = karistir(havuz.slice()).slice(0, 3);
    var hedef = uc[Math.floor(Math.random() * uc.length)];
    var yanlisAnlam = anlamCeldirici(hedef, 1)[0];
    if (!yanlisAnlam) return null;
    var idx2 = uc.indexOf(hedef);
    var t2 = uc.map(function (w) { return w.en + ' = ' + kisaAnlam(w.tr); });
    t2[idx2] = hedef.en + ' = ' + yanlisAnlam;
    return { tip: 'eslesme', kelime: hedef, tokens: t2, idx: idx2, dogru: hedef.en + ' = ' + kisaAnlam(hedef.tr), tr: 'Hangi eşleşme yanlış?', kural: hedef.en + ' = ' + hedef.tr + (hedef.pos ? ' (' + hedef.pos + ')' : ''), dogruCumle: hedef.en, satir: true };
  }

  /* ================================================================ cümle öğretimi: ders kartı, Türkçe mantığı, dinle ve kur */
  function siraVeri(en) { var S = window.NE_SIRA; if (!S) return null; return S[en.toLowerCase().replace(/[.,!?;:"“”]/g, '').replace(/\s+/g, ' ').trim()] || null; }
  var TM_RENK = ['#ffd98a', '#9ff0c8', '#8fd8ff', '#ffb3c8', '#c9b8ff', '#ffe14d', '#b6e35a', '#f7c873', '#80cbc4', '#ce93d8'];
  function siraHtml(en, kisa) {
    var v = siraVeri(en);
    if (!v) return '';
    var t = tokenle(en), gr = [], p = 0;
    v.c.forEach(function (g, i) { gr.push({ en: t.slice(p, p + g[0]).join(' '), tr: g[1], b: g[2] || 0, i: i }); p += g[0]; });
    if (p !== t.length) return '';
    function cip(g, tr, dogal) {
      var ortuk = tr && g.b === 1, yok = tr && g.b === 2;
      var yazi2 = tr ? (yok ? '(' + g.tr + ')' : ortuk && dogal ? '(' + g.tr + ')' : g.tr) : g.en;
      return '<span class="tm-cip' + (ortuk || yok ? ' soluk' : '') + '" style="--c:' + TM_RENK[g.i % TM_RENK.length] + '">' + kacis(yazi2) + '</span>';
    }
    var dogal = v.o.map(function (i) { return gr[i]; }).filter(function (g) { return g && g.b !== 2; });
    return '<div class="tm' + (kisa ? ' kisa' : '') + '"><div class="tm-baslik">Türkçe mantığıyla</div>' +
      '<div class="tm-satir"><i>Türkçe</i>' + dogal.map(function (g) { return cip(g, true, true); }).join('') + '</div>' +
      '<div class="tm-satir"><i>İngilizce sırası</i>' + gr.map(function (g) { return cip(g, true, false); }).join('') + '</div>' +
      '<div class="tm-satir"><i>İngilizce</i>' + gr.map(function (g) { return cip(g, false); }).join('') + '</div></div>';
  }
  // listelerde açılır "Türkçe mantığıyla gör" düğmesi
  function tmDugme(en) { var h = siraHtml(en, true); return h ? '<button class="tm-ac">Türkçe mantığıyla gör</button><div class="tm-kutu" style="display:none">' + h + '</div>' : ''; }
  function tmBagla(kap) {
    Array.prototype.forEach.call(kap.querySelectorAll('.tm-ac'), function (b) {
      b.onclick = function () { var k = b.nextSibling; var ac = k.style.display === 'none'; k.style.display = ac ? 'block' : 'none'; b.textContent = ac ? 'Gizle' : 'Türkçe mantığıyla gör'; };
    });
  }
  function dersMetni(m) { return kacis(m).replace(/\{([^}]*)\}/g, '<em>$1</em>'); }
  function dersVarMi(r) { return !!r && !r.kelime && !r.karma && !r.gunluk && cumleliMi(r); }
  function dersAc(r, devam, duraklat) {
    var ic = '<div class="pencere-ust"><h2 class="baslik d">Ders</h2><span class="ders-lvl">' + kacis(r.lvl) + '</span></div>';
    ic += '<p class="ders-dunya">' + kacis(r.world) + '</p><div class="ders-kural">' + dersMetni(r.rule || '') + '</div>';
    (r.ders || []).forEach(function (k) {
      var t = (C.dersler || {})[k]; if (!t) return;
      ic += '<div class="ders-kart"><b>' + dersMetni(t.title) + '</b><span>' + dersMetni(t.short) + '</span><p>' + dersMetni(t.rule) + '</p></div>';
    });
    (r.kurallar || []).forEach(function (k) { ic += '<div class="ders-not">' + dersMetni(k) + '</div>'; });
    var ornek = cumleler(r.id).slice(0, 30).filter(function (s) { return s.w.length >= 3; }).sort(function (a, b) { return (siraVeri(b.en) ? 1 : 0) - (siraVeri(a.en) ? 1 : 0) || a.w.length - b.w.length; }).slice(0, 2);
    if (ornek.length) {
      ic += '<div class="bolum">Örnekler</div><div class="liste">';
      ornek.forEach(function (s, i) { ic += '<div><button class="dinle" data-en="' + kacis(s.en) + '">' + hoparlor() + '</button>' + kacis(s.en) + '<small>' + kacis(s.tr) + '</small>' + (i === 0 ? siraHtml(s.en) : '') + '</div>'; });
      ic += '</div>';
    }
    $('ders-ic').innerHTML = ic;
    $('ders-dip').innerHTML = devam ? '<button class="btn d" id="ders-basla">Düelloya başla</button>' : '<button class="btn d" id="ders-kapat">Devam</button>';
    $('perde-ders').className = 'perde acik';
    Array.prototype.forEach.call($('ders-ic').querySelectorAll('.dinle'), function (el) { el.onclick = function () { Konus.soyle(el.getAttribute('data-en')); }; });
    kayit.ders[r.id] = 1; kaydet();
    var b = $('ders-basla');
    if (b) b.onclick = function () { $('perde-ders').className = 'perde'; devam(); };
    var k2 = $('ders-kapat');
    if (k2) k2.onclick = function () { $('perde-ders').className = 'perde'; if (duraklat) duraklat(); };
  }
  // dojoya giriş: ilk kez giriliyorsa önce kısa ders
  function dojoBaslat(r) {
    if (kayit.altinD.bekleyen) { altinMeydanOkuma(); return; }
    if (r.kelime) { duelloBaslat(r); return; }
    if (kayit.rehber && dersVarMi(r) && !kayit.ders[r.id]) { dersAc(r, function () { duelloBaslat(r); }); return; }
    duelloBaslat(r);
  }

  /* ---------------------------------------------------------------- Kelime Defteri */
  var defterFiltre = 'hepsi';
  function kelimeDefteriAc() {
    var sz = sozluk(), d = dakika(), say = kelSayilar(), hz = kelHazir();
    var tum = [];
    for (var k in kayit.kel) if (sz[k]) tum.push(sz[k]);
    var ic = '<div class="pencere-ust"><h2 class="baslik d">Kelime Defteri</h2></div>';
    if (!tum.length) {
      ic += '<p class="aciklama">Henüz boş. Kelime dojolarında tanıştığın her kelime buraya yazılır ve 10 dakika, 1, 3, 7 ve 21 gün arayla tekrar karşına çıkar.</p>';
    } else {
      ic += '<p class="aciklama">' + say.tanis + ' kelime tanıdın · ' + say.ogrenildi + ' öğrenildi · ' + say.usta + ' ustalaştı · ' + hz.length + ' tekrar hazır</p>';
      ic += '<div class="sekmeler kucuk" id="kd-filtre"><button data-f="hepsi">Hepsi</button><button data-f="hazir">Tekrar zamanı</button><button data-f="zor">Zorlandıkların</button></div>';
      var liste = tum.filter(function (w) { var s = kayit.kel[w.k]; return defterFiltre === 'hazir' ? s[0] < 6 && s[1] <= d : defterFiltre === 'zor' ? s[2] > 0 : true; });
      liste.sort(function (a, b) { var x = kayit.kel[a.k], y = kayit.kel[b.k]; return defterFiltre === 'zor' ? y[2] - x[2] : (x[0] === 6) - (y[0] === 6) || x[1] - y[1]; });
      ic += '<div class="liste">';
      liste.slice(0, 160).forEach(function (w) {
        var s = kayit.kel[w.k], kutu = '<span class="kutu">';
        for (var q = 1; q <= 5; q++) kutu += q < s[0] || s[0] === 6 ? '<i>●</i>' : '●';
        kutu += '</span>';
        var zm = s[0] === 6 ? 'ustalaştı' : s[1] <= d ? 'şimdi' : sureYaz((s[1] - d) * 60000) + ' sonra';
        ic += '<div><button class="dinle" data-en="' + kacis(w.en) + '">' + hoparlor() + '</button><b class="kd-en">' + kacis(w.en) + '</b> = ' + kacis(w.tr) + (w.pos ? ' <span class="kd-pos">' + kacis(w.pos) + '</span>' : '') + '<small>' + kutu + ' · ' + zm + ' · ' + kacis(paketBul(w.pid).lvl) + (s[2] ? ' · ' + s[2] + ' hata' : '') + '</small></div>';
      });
      if (!liste.length) ic += '<div>Bu filtrede kelime yok.</div>';
      ic += '</div>';
    }
    $('kelime-ic').innerHTML = ic;
    $('kelime-dip').innerHTML = (hz.length ? '<button class="btn d" id="kd-antrenman">' + hz.length + ' kelimeyi tekrar et</button>' : '') + '<button class="btn ikincil" id="kd-kapat" style="margin-top:10px">Kapat</button>';
    $('perde-kelime').className = 'perde acik';
    var f = $('kd-filtre');
    if (f) Array.prototype.forEach.call(f.children, function (b) { b.className = b.getAttribute('data-f') === defterFiltre ? 'secili' : ''; b.onclick = function () { defterFiltre = b.getAttribute('data-f'); kelimeDefteriAc(); }; });
    Array.prototype.forEach.call($('kelime-ic').querySelectorAll('.dinle'), function (el) { el.onclick = function () { Konus.soyle(el.getAttribute('data-en')); }; });
    $('kd-kapat').onclick = function () { $('perde-kelime').className = 'perde'; };
    var b = $('kd-antrenman'); if (b) b.onclick = function () { $('perde-kelime').className = 'perde'; antrenmanBaslat(); };
  }

  /* ================================================================ altın düellosu: altınını koru */
  // Altın belli eşiklere ulaşınca bir haydut meydan okur. Düello zorunludur ve altının bir kısmına oynanır:
  // kazanırsan ortadaki kadar altın kazanırsın, kaybedersen o kadar altın gider. Altın Arenası'nda miktarı sen seçersin.
  var ALTIN_ESIK = [300, 600, 1000, 1500, 2200, 3000, 4000, 5500, 7000, 9000];
  function altinEsigi(i) { return i < ALTIN_ESIK.length ? ALTIN_ESIK[i] : ALTIN_ESIK[ALTIN_ESIK.length - 1] + (i - ALTIN_ESIK.length + 1) * 2500; }
  var HAYDUTLAR = [['Kara Kese', '#c9a66b', 'oni'], ['Sinsi Akrep', '#d65cff', 'kitsune'], ['Altın Kanca', '#ffe14d', 'oni'], ['Gece Hırsızı', '#7fb6d9', 'kitsune'],
    ['Demir Diş', '#c0c7d4', 'oni'], ['Sessiz Çakal', '#e8d26a', 'kitsune'], ['Gölge Tüccar', '#9b7bff', 'oni'], ['Kızıl Pençe', '#ff4fa3', 'oni']];
  function altinKontrol() {
    var a = kayit.altinD;
    if (a.bekleyen || !kayit.rehber) return false;
    if (kayit.altin < altinEsigi(a.esik)) return false;
    while (kayit.altin >= altinEsigi(a.esik + 1)) a.esik++;
    var h = HAYDUTLAR[(a.esik * 3 + (a.kazanilan || 0)) % HAYDUTLAR.length];
    var bahis = Math.max(50, Math.min(2000, Math.round(kayit.altin * 0.25 / 10) * 10));
    a.bekleyen = { bahis: bahis, ad: h[0], renk: h[1], kafa: h[2], t: Date.now() };
    a.esik++;
    kaydet();
    return true;
  }
  function haydutRakip(b, arena) {
    return { id: arena ? 'arena' : 'haydut', lvl: sonAcikSeviye(), name: b.ad, color: b.renk, title: arena ? 'Arena savaşçısı' : 'Altın haydudu', world: arena ? 'Altın Arenası' : 'Altın Düellosu',
      rule: b.bahis + ' altın ortada', n: 5, tema: arena ? 'fener' : 'gunbatimi', kz: { kiyafet: arena ? 'mor' : 'kizil', kafa: b.kafa, kilic: 'kizil' } };
  }
  function altinPenceresi(ic, dip) {
    $('altin-ic').innerHTML = ic; $('altin-dip').innerHTML = dip;
    $('perde-altin').className = 'perde acik';
  }
  function altinMeydanOkuma() {
    var b = kayit.altinD.bekleyen; if (!b) return;
    b.bahis = Math.max(10, Math.min(b.bahis, kayit.altin));
    altinPenceresi(
      '<div class="tore-ust" style="color:#ff8a95">ZORUNLU DÜELLO</div><canvas id="haydut-portre" width="200" height="200"></canvas>' +
      '<h2 class="baslik d">' + kacis(b.ad) + ' altınına göz dikti!</h2>' +
      '<div class="bahis">' + ALTIN_IK + '<b>' + b.bahis + '</b><span>ortada</span></div>' +
      '<p class="aciklama">Kazanırsan <b style="color:#9ff0c8">+' + b.bahis + '</b> altın senin. Kaybedersen <b style="color:#ff8a95">' + b.bahis + '</b> altın haydudun. Bu düelloyu yapmadan başka düelloya giremezsin.</p>' +
      (kayit.esya.zaman ? '<p class="aciklama" style="margin-top:-8px">Yanında ' + kayit.esya.zaman + ' Zaman Parşömeni var.</p>' : '<p class="aciklama" style="margin-top:-8px">İpucu: Dükkândaki Zaman Parşömeni savunmada +4 saniye kazandırır.</p>'),
      '<button class="btn d" id="altin-gir">Altınını koru</button><div class="satirlar" style="margin-top:10px"><button class="btn ikincil" id="altin-dukkan">Dükkân</button><button class="btn ikincil" id="altin-sonra">Sonra</button></div>');
    portreCiz($('haydut-portre'), b.renk, null, haydutRakip(b).kz);
    Ses.cal('gong', { ses: 0.6 });
    $('altin-gir').onclick = function () { $('perde-altin').className = 'perde'; duelloBaslat(haydutRakip(b), { altin: b.bahis, zorunlu: true }); };
    $('altin-dukkan').onclick = function () { $('perde-altin').className = 'perde'; dukkanTur = 'esya'; dukkanAc(); };
    $('altin-sonra').onclick = function () { $('perde-altin').className = 'perde'; };
  }
  var ARENA_BAHIS = [50, 100, 250, 500, 1000, 2000];
  function arenaAc() {
    if (kayit.altinD.bekleyen) { altinMeydanOkuma(); return; }
    if (kayit.altin < 50) { bilgiNotu('Altın Arenası için en az 50 altın gerekir.'); return; }
    var h = '';
    ARENA_BAHIS.forEach(function (x) { var ok = kayit.altin >= x; h += '<button class="bahis-sec' + (ok ? '' : ' kilitli') + '" data-b="' + x + '">' + ALTIN_IK + x + '</button>'; });
    altinPenceresi(
      '<div class="tore-ust">ALTIN ARENASI</div><h2 class="baslik d">Ödüllü düello</h2>' +
      '<p class="aciklama">Giriş için altın koyarsın, arenadaki haydut ninja da aynısını koyar. Sonucu şans değil İngilizcen belirler: düelloyu kazanan ödül havuzunu alır. Elinde ' + kayit.altin + ' altın var.</p><div class="bahisler">' + h + '</div>',
      '<button class="btn ikincil" id="arena-kapat">Vazgeç</button>');
    Array.prototype.forEach.call($('altin-ic').querySelectorAll('.bahis-sec'), function (b) {
      b.onclick = function () {
        var x = +b.getAttribute('data-b');
        if (kayit.altin < x) { bilgiNotu('Bu kadar altının yok.'); return; }
        var hd = HAYDUTLAR[Math.floor(Math.random() * HAYDUTLAR.length)];
        $('perde-altin').className = 'perde';
        duelloBaslat(haydutRakip({ bahis: x, ad: hd[0], renk: hd[1], kafa: hd[2] }, true), { altin: x, arena: true });
      };
    });
    $('arena-kapat').onclick = function () { $('perde-altin').className = 'perde'; };
  }
  function altinSonucuUygula(kazandi) {
    var b = D.altin.bahis, a = kayit.altinD;
    if (kazandi) { kayit.altin += b; a.kazanilan = (a.kazanilan || 0) + b; }
    else { b = Math.min(b, kayit.altin); kayit.altin -= b; a.kaybedilen = (a.kaybedilen || 0) + b; }
    if (D.altin.zorunlu) a.bekleyen = null;
    D.altinSonuc = { kazandi: kazandi, bahis: b };
    kaydet();
  }

  /* ================================================================ klan ve 5'e 5 takım savaşı */
  // Şimdilik klan üyeleri ve rakip klanlar bot ninjalar; ikinci aşamada gerçek oyuncular gelecek.
  var KLAN_RENK = ['#3fa9ff', '#3ee6a8', '#c04dff', '#ffd23d', '#ff4fa3', '#8fe3ff', '#e8d26a', '#f2f2f2'];
  var KLAN_AMBLEM = {
    ay: 'M15 3a9 9 0 1 0 6 15.5A7.5 7.5 0 1 1 15 3z',
    alev: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 1-6 1-9z',
    dalga: 'M2 15c3-5 6-5 8-1s5 4 8-1c1-2 3-3 4-2v6H2z M2 9c3-4 6-4 8-1s5 3 8-1',
    yildiz: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
    dag: 'M2 20l7-12 4 6 3-4 6 10z',
    yaprak: 'M4 20C4 9 11 4 20 4c0 9-5 16-16 16z M4 20l9-9',
    simsek: 'M13 2L4 14h7l-1 8 9-12h-7z',
    goz: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'
  };
  var KLAN_LIG = [[0, 'Bronz'], [100, 'Gümüş'], [250, 'Altın'], [500, 'Elmas'], [900, 'Usta'], [1500, 'Efsane']];
  var KLAN_KURULUS = 300;
  function klanLig(kupa) { var l = KLAN_LIG[0][1]; KLAN_LIG.forEach(function (x) { if (kupa >= x[0]) l = x[1]; }); return l; }
  function klanSeviye(k) { return 1 + Math.floor((k.xp || 0) / 200); }
  function amblemSvg(id, renk, boy) {
    return '<svg class="amblem" width="' + (boy || 44) + '" height="' + (boy || 44) + '" viewBox="0 0 24 24"><path d="M12 1l9 4v7c0 6-4 9.5-9 11-5-1.5-9-5-9-11V5z" fill="' + koyu(renk, 0.35) + '" stroke="' + renk + '" stroke-width="1.2"/>' +
      '<g transform="translate(5.5 5.2) scale(.54)"><path d="' + (KLAN_AMBLEM[id] || KLAN_AMBLEM.yildiz) + '" fill="' + (id === 'dalga' || id === 'yaprak' || id === 'goz' ? 'none' : renk) + '" stroke="' + renk + '" stroke-width="' + (id === 'dalga' || id === 'yaprak' || id === 'goz' ? 2.2 : 0.6) + '" stroke-linejoin="round"/></g></svg>';
  }
  var UYE_ISIM = ['Kage', 'Ryu', 'Sora', 'Tora', 'Kumo', 'Hana', 'Yuki', 'Kaze', 'Raiden', 'Akira', 'Mizu', 'Hoshi', 'Taka', 'Ren', 'Shin', 'Kiri', 'Hayate', 'Tsuki', 'Kaito', 'Nami'];
  var UYE_KZ = ['gece', 'lacivert', 'yesim', 'mor'], UYE_KAFA = ['bant', 'bant', 'sapka', 'kitsune', 'bant'];
  function rastgeleUye(guc, tohum) {
    var r = tohum != null ? mulberry(tohum) : Math.random;
    return { ad: UYE_ISIM[Math.floor(r() * UYE_ISIM.length)], renk: KLAN_RENK.concat(['#9b7bff', '#5fd38d', '#7fb6d9', '#c9a66b'])[Math.floor(r() * 12)], guc: guc,
      kz: { kiyafet: UYE_KZ[Math.floor(r() * UYE_KZ.length)], kafa: UYE_KAFA[Math.floor(r() * UYE_KAFA.length)], kilic: ['celik', 'buz', 'yesim'][Math.floor(r() * 3)] } };
  }
  function oyuncuGuc() { return Math.min(10, 1 + kusakBilgi().i); }
  function klanAc() {
    if (kayit.altinD.bekleyen) { altinMeydanOkuma(); return; }
    var k = kayit.klan, ic = '', dip = '';
    if (!k) {
      klanAc.secim = klanAc.secim || { amblem: 'yildiz', renk: KLAN_RENK[0] };
      var sc = klanAc.secim, am = '', rn = '';
      Object.keys(KLAN_AMBLEM).forEach(function (a) { am += '<button class="amblem-sec' + (a === sc.amblem ? ' secili' : '') + '" data-a="' + a + '">' + amblemSvg(a, sc.renk, 40) + '</button>'; });
      KLAN_RENK.forEach(function (r) { rn += '<button class="renk-sec' + (r === sc.renk ? ' secili' : '') + '" data-r="' + r + '" style="background:' + r + '"></button>'; });
      ic = '<div class="pencere-ust"><h2 class="baslik d">Klan kur</h2></div>' +
        '<p class="aciklama">Kendi ninja klanını kur: oyunun 4 yapay zekâ çırağı klanına katılır, sen kaptansın. Üyelerini altınla güçlendir, 5\'e 5 takım savaşlarında yapay zekâ klanlarını yen, ligde yüksel. Gerçek arkadaşlarınla klan bir sonraki sürümde.</p>' +
        '<label class="alan-ad">Klan adı</label><input id="klan-ad" class="metin-kutu" maxlength="18" placeholder="Örn. Gece Kartalları" value="' + kacis(sc.ad || '') + '">' +
        '<label class="alan-ad">Amblem</label><div class="amblemler">' + am + '</div>' +
        '<label class="alan-ad">Renk</label><div class="renkler">' + rn + '</div>';
      dip = '<button class="btn d" id="klan-kur">' + ALTIN_IK + KLAN_KURULUS + ' · Klanı kur</button><button class="btn ikincil" id="klan-kapat" style="margin-top:10px">Kapat</button>';
    } else {
      var sv = klanSeviye(k), oran = ((k.xp || 0) % 200) / 200;
      ic = '<div class="klan-bas" style="--kr:' + k.renk + '">' + amblemSvg(k.amblem, k.renk, 64) + '<div><h2 class="baslik d">' + kacis(k.ad) + '</h2><span>' + klanLig(k.kupa) + ' Ligi · 🏆 ' + k.kupa + ' · Seviye ' + sv + '</span>' +
        '<div class="xp-bar" style="--kusak:' + k.renk + '"><i style="width:' + Math.round(oran * 100) + '%"></i></div><span class="kucuk-yazi">' + (k.galibiyet || 0) + ' galibiyet · ' + (k.maglubiyet || 0) + ' yenilgi</span></div></div>';
      ic += '<div class="bolum">Takım · 5 ninja</div><div class="uyeler">';
      var biz = takimKadrosu();
      biz.forEach(function (u, i) {
        var maliyet = 60 + u.guc * 40;
        ic += '<div class="uye"><canvas width="112" height="112" data-u="' + i + '"></canvas><div class="uye-bilgi"><b>' + kacis(u.ad) + (u.kaptan ? ' <em class="tekrar-chip">KAPTAN</em>' : '') + '</b>' +
          '<div class="guc"><i style="width:' + (u.guc * 10) + '%"></i></div><span>Güç ' + u.guc + (u.kaptan ? ' · kuşağınla artar' : '') + '</span></div>' +
          (u.kaptan ? '' : u.guc >= 10 ? '<span class="uye-tam">EN GÜÇLÜ</span>' : '<button class="uye-btn" data-u="' + (i - 1) + '">' + ALTIN_IK + maliyet + '<span>Güçlendir</span></button>') + '</div>';
      });
      ic += '</div><p class="aciklama" style="margin-top:10px">Klan üyelerin ve rakip klanlar oyunun yapay zekâ ninjalarıdır. Takım savaşında her turda sıradaki ninjan sahneye çıkar, düelloyu sen yönetirsin. Güçlü üye daha sert vurur, daha az hasar alır. İlk 3 turu alan klan kazanır.</p>';
      dip = '<button class="btn d" id="takim-basla">Takım savaşı</button><button class="btn ikincil" id="klan-kapat" style="margin-top:10px">Kapat</button>';
    }
    $('klan-ic').innerHTML = ic; $('klan-dip').innerHTML = dip;
    $('perde-klan').className = 'perde acik';
    $('klan-kapat').onclick = function () { $('perde-klan').className = 'perde'; haritaAc(); };
    if (!k) {
      var giris = $('klan-ad');
      giris.oninput = function () { klanAc.secim.ad = giris.value; };
      Array.prototype.forEach.call($('klan-ic').querySelectorAll('.amblem-sec'), function (b) { b.onclick = function () { klanAc.secim.ad = giris.value; klanAc.secim.amblem = b.getAttribute('data-a'); klanAc(); }; });
      Array.prototype.forEach.call($('klan-ic').querySelectorAll('.renk-sec'), function (b) { b.onclick = function () { klanAc.secim.ad = giris.value; klanAc.secim.renk = b.getAttribute('data-r'); klanAc(); }; });
      $('klan-kur').onclick = function () {
        var ad = (giris.value || '').replace(/\s+/g, ' ').trim();
        if (ad.length < 3) { bilgiNotu('Klan adı en az 3 harf olmalı.'); return; }
        if (kotuSozMu(ad)) { bilgiNotu('Bu klan adı kullanılamaz, başka bir ad seç.'); return; }
        if (kayit.altin < KLAN_KURULUS) { bilgiNotu('Klan kurmak için ' + KLAN_KURULUS + ' altın gerekir.'); return; }
        kayit.altin -= KLAN_KURULUS;
        var t = Date.now() % 100000, uy = [];
        for (var i = 0; i < 4; i++) uy.push(rastgeleUye(1 + (i % 2), t + i * 17));
        kayit.klan = { ad: ad, amblem: klanAc.secim.amblem, renk: klanAc.secim.renk, kupa: 0, xp: 0, galibiyet: 0, maglubiyet: 0, uyeler: uy, kurulus: bugun() };
        kaydet(); Ses.cal('zafer', { ses: 0.7 }); Ses.cal('gong', { ses: 0.6, gecikme: 0.2 });
        klanAc();
      };
    } else {
      var biz2 = takimKadrosu();
      Array.prototype.forEach.call($('klan-ic').querySelectorAll('canvas[data-u]'), function (c) { var u = biz2[+c.getAttribute('data-u')]; portreCiz(c, u.renk, u.kaptan ? kusakBilgi().renk : null, u.kz); });
      Array.prototype.forEach.call($('klan-ic').querySelectorAll('.uye-btn'), function (b) {
        b.onclick = function () {
          var u = kayit.klan.uyeler[+b.getAttribute('data-u')], m = 60 + u.guc * 40;
          if (kayit.altin < m) { bilgiNotu('Güçlendirmek için ' + m + ' altın gerekir.'); return; }
          kayit.altin -= m; u.guc = Math.min(10, u.guc + 1); kaydet();
          Ses.cal('kelime', { ses: 0.7, hiz: 1.5 }); klanAc(); haritaSayaclar();
        };
      });
      $('takim-basla').onclick = function () { $('perde-klan').className = 'perde'; takimSavasiBaslat(); };
    }
  }
  // basit küfür süzgeci (klan adı ve ileride mesajlar için)
  var KOTU = ['amk', 'aq', 'sik', 'piç', 'pic', 'orospu', 'göt', 'got', 'yarrak', 'amcık', 'fuck', 'shit', 'bitch', 'dick', 'pussy', 'oç', 'mk'];
  function kotuSozMu(m) { var t = ' ' + m.toLowerCase().replace(/[^a-zçğıöşü0-9]+/g, ' ') + ' '; return KOTU.some(function (k) { return t.indexOf(' ' + k + ' ') >= 0 || (k.length >= 4 && t.indexOf(k) >= 0); }); }
  function takimKadrosu() {
    var k = kayit.klan; if (!k) return [];
    return [{ ad: 'Sen', renk: oyuncuRenk(), guc: oyuncuGuc(), kz: oyuncuKz(), kaptan: true }].concat(k.uyeler.map(function (u) { return { ad: u.ad, renk: u.renk, guc: u.guc, kz: u.kz }; }));
  }
  var KLAN_SIFAT = ['Kara', 'Kızıl', 'Gümüş', 'Gece', 'Fırtına', 'Demir', 'Ay', 'Ateş', 'Gölge', 'Buz'];
  var KLAN_ISIM = ['Lotus', 'Kartallar', 'Kaplanlar', 'Yılanlar', 'Turnalar', 'Kuzgunlar', 'Ejderler', 'Kılıçlar', 'Pençeler', 'Rüzgârlar'];
  function rakipKlan() {
    var k = kayit.klan, biz = takimKadrosu(), ort = 0;
    biz.forEach(function (u) { ort += u.guc; }); ort /= biz.length;
    var lig = Math.floor((k.kupa || 0) / 150), t = Math.floor(Math.random() * 1e6);
    var r = mulberry(t), uy = [], adlar = biz.map(function (u) { return u.ad; });
    for (var i = 0; i < 5; i++) {
      var u = rastgeleUye(clamp(Math.round(ort + (r() - 0.5) * 2.4 + lig * 0.4), 1, 10), t + i * 31);
      // rakip ninjaların adı bizimkilerle ve birbiriyle çakışmasın
      for (var d = 0; adlar.indexOf(u.ad) >= 0 && d < UYE_ISIM.length; d++) u.ad = UYE_ISIM[(UYE_ISIM.indexOf(u.ad) + 7) % UYE_ISIM.length];
      adlar.push(u.ad); uy.push(u);
    }
    var am = Object.keys(KLAN_AMBLEM);
    return { ad: KLAN_SIFAT[Math.floor(r() * KLAN_SIFAT.length)] + ' ' + KLAN_ISIM[Math.floor(r() * KLAN_ISIM.length)], amblem: am[Math.floor(r() * am.length)], renk: KLAN_RENK[Math.floor(r() * KLAN_RENK.length)], uyeler: uy };
  }
  var TAKIM_TEMA = ['kiraz', 'kar', 'fener', 'selale', 'volkan'];
  function takimRakip(T, i) {
    var u = T.onlar.uyeler[i];
    return { id: 'takim-' + i, lvl: sonAcikSeviye(), name: u.ad, color: u.renk, title: T.onlar.ad, world: 'Takım Savaşı', rule: (i + 1) + '. tur · güç ' + u.guc, n: Math.min(6, 2 + Math.round(u.guc / 2)), kz: u.kz, tema: TAKIM_TEMA[i % TAKIM_TEMA.length] };
  }
  function takimSavasiBaslat() {
    if (!kayit.klan) { klanAc(); return; }
    var T = { biz: takimKadrosu(), onlar: rakipKlan(), tur: 0, skor: [0, 0], sonuclar: [] };
    duelloBaslat(takimRakip(T, 0), { takim: T });
  }
  function takimCarpan() { var u = D.takim.biz[D.takim.tur], o = D.takim.onlar.uyeler[D.takim.tur]; return { vur: 1 + (u.guc - 1) * 0.06, koru: Math.max(0.6, 1 - (u.guc - 1) * 0.04), rakipCan: 45 + o.guc * 6 }; }
  function takimSenNinja(u) {
    var n = new Ninja(1, u.renk); n.kz = u.kz;
    if (u.kaptan) { var kb = kusakBilgi(); n.kusakRenk = kb.renk; n.kusakSiyah = kb.siyah; } else n.kusakRenk = '#f2f2f2';
    return n;
  }
  function takimSkorYaz() {
    var el = $('takim-skor');
    if (!D || !D.takim) { el.style.display = 'none'; return; }
    var T = D.takim, h = '<span class="ts-taraf">';
    for (var i = 0; i < 5; i++) h += '<i class="' + (T.sonuclar[i] === 1 ? 'kazan' : T.sonuclar[i] === 0 ? 'kayip' : i === T.tur ? 'simdi' : '') + '"></i>';
    h += '</span><b>' + T.skor[0] + ' – ' + T.skor[1] + '</b><span class="ts-taraf">';
    for (var j = 0; j < 5; j++) h += '<i class="' + (T.sonuclar[j] === 0 ? 'kazan rakip' : T.sonuclar[j] === 1 ? 'kayip' : j === T.tur ? 'simdi' : '') + '"></i>';
    el.innerHTML = h + '</span>'; el.style.display = 'flex';
  }
  function takimTurBitti(kazandi) {
    if (!D || D.mod === 'bitti' || D.mod === 'gecis') return;
    var T = D.takim;
    D.mod = 'gecis'; D.kesilebilir = false; D.devamBekle = false;
    ipucu(null); $('sure').style.display = 'none';
    T.sonuclar[T.tur] = kazandi ? 1 : 0;
    T.skor[kazandi ? 0 : 1]++;
    takimSkorYaz();
    var yenik = kazandi ? rakip : sen, galip = kazandi ? sen : rakip;
    var odak = yenik.J || yenik.eklemler(yenik.poz, yenik.x, 0);
    kamera(1.35, odak.sh.x, odak.sh.y + L.boy * 0.15, 5);
    yavasSure = 0.6; zamanOlcek = 0.35;
    yenik.oynat([['hasar', 0.1], ['yenik', 0.5, true]]);
    sonra(0.4, function () { galip.oynat([['zafer', 0.4, true]]); });
    ilan(kazandi ? 'TUR SENİN' : 'TURU KAYBETTİN', T.skor[0] + ' – ' + T.skor[1], kazandi ? '#ffd98a' : '#ff6b7d', true);
    Ses.cal(kazandi ? 'zafer' : 'yenilgi', { ses: 0.6 });
    D.karolar.forEach(function (o) { o.faz = 'git'; o.t = 0; });
    if (T.skor[0] >= 3 || T.skor[1] >= 3) { D.mod = 'ara'; D.takimSon = true; sonra(1.3, function () { duelloBitti(T.skor[0] >= 3); }); return; }
    sonra(1.6, function () {
      if (!D || !D.takim) return;
      kameraSifirla(3);
      T.tur++;
      var r = takimRakip(T, T.tur), c = takimCarpan();
      D.r = r; D.ayar = rakipAyar(r);
      D.senCan = 100; D.rakipMax = D.rakipCan = c.rakipCan;
      D.kullanilan = {}; D.savunmaSay = 0; D.son = 'savunma'; D.vsBekle = true; D.seriKalan = 0;
      temaAyarla(rakipTema(r));
      rakip = new Ninja(-1, r.color); rakip.kz = r.kz; rakip.x = L.rakipX; rakip.ox = W * 0.5;
      sen = takimSenNinja(T.biz[T.tur]); sen.x = L.senX; sen.ox = -W * 0.5;
      rakipRenkAyarla(r); canCiz(); takimSkorYaz();
      portreCiz($('portre-sen'), T.biz[T.tur].renk, null, T.biz[T.tur].kz);
      $('sen-ad').textContent = T.biz[T.tur].ad;
      vsGoster(r, 'TAKIM SAVAŞI · ' + (T.tur + 1) + '. TUR · YAPAY ZEKÂ KLANI', true);
      Ses.cal('gong', { ses: 0.7, gecikme: 0.15 });
      sonra(0.95, function () {
        if (!D) return;
        D.vsBekle = false; D.mod = 'giris';
        sen.izSure = 0.35; rakip.izSure = 0.35;
        sen.oynat([['atil', 0.12], ['atil', 0.25], ['hazir', 0.3]]); rakip.oynat([['atil', 0.12], ['atil', 0.25], ['hazir', 0.3]]);
        var s0 = sen.ox, r0 = rakip.ox; animasyon(0.32, function (q) { var e = easeOut(q); sen.ox = s0 * (1 - e); rakip.ox = r0 * (1 - e); });
        Ses.cal('atilma', { ses: 0.7 });
      });
      sonra(1.5, function () { ilan('BAŞLA!', T.biz[T.tur].ad + ' sahnede', '#ffd98a', true); });
      sonra(2.0, sonrakiTur);
    });
  }
  function takimSonucuUygula(kazandi) {
    var k = kayit.klan, T = D.takim, fark = T.skor[0] - T.skor[1];
    var kupa = kazandi ? 25 + fark * 3 : -Math.min(k.kupa, 12 + Math.max(0, -fark) * 2);
    var eskiLig = klanLig(k.kupa);
    k.kupa = Math.max(0, k.kupa + kupa); k.xp = (k.xp || 0) + (kazandi ? 50 : 15);
    if (kazandi) k.galibiyet = (k.galibiyet || 0) + 1; else k.maglubiyet = (k.maglubiyet || 0) + 1;
    D.takimSonuc = { kupa: kupa, lig: klanLig(k.kupa), ligAtladi: klanLig(k.kupa) !== eskiLig && kazandi };
    kaydet();
  }

  /* ================================================================ HİKÂYE: Dil Parşömeni */
  // Kelimeler ülkesinin bütün dilleri Dil Parşömeni'nde saklıydı. Suskun parşömeni altı parçaya böldü ve
  // altı generaline verdi. Kahraman ninja A1'den C2'ye her bölgenin generalini (seviye ustası) yenip parçaları toplar,
  // sonra Suskun'un kalesinde son düelloya çıkar. Ana sayfada hedef hep görünür.
  var HIKAYE_SEV = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  var BOLUM = {
    A1: { yer: 'Bambu Ormanı', tema: 'bambu', gen: 'Gölge Şogun', soz: ['In my forest, words disappear!', 'Benim ormanımda kelimeler kaybolur!'], yenik: ['Fine... take the first piece. But Suskun is waiting.', 'Peki… ilk parçayı al. Ama Suskun seni bekliyor.'] },
    A2: { yer: 'Rüzgâr Vadisi', tema: 'kiraz', gen: 'Kara Turna', soz: ['The wind carries my words, not yours!', 'Rüzgâr benim sözlerimi taşır, seninkileri değil!'], yenik: ['Your words fly higher than mine.', 'Senin kelimelerin benimkilerden yükseğe uçuyor.'] },
    B1: { yer: 'Fırtına Limanı', tema: 'firtina', gen: 'Fırtına Lordu', soz: ['Can you keep your sentences straight in my storm?', 'Fırtınamda cümlelerini düz tutabilecek misin?'], yenik: ['The storm is over… for now.', 'Fırtına dindi… şimdilik.'] },
    B2: { yer: 'Demir Kale', tema: 'kar', gen: 'Demir Shogun', soz: ['Iron walls, iron rules. Break them if you can.', 'Demir duvarlar, demir kurallar. Kırabilirsen kır.'], yenik: ['No wall could stop a mind like yours.', 'Senin gibi bir zihni hiçbir duvar durduramazdı.'] },
    C1: { yer: 'Ay Tapınağı', tema: 'ay', gen: 'Ay Bilgesi', soz: ['Knowledge without precision is only noise.', 'Kesinliği olmayan bilgi yalnızca gürültüdür.'], yenik: ['The moon bows to you, young master.', 'Ay sana eğiliyor, genç usta.'] },
    C2: { yer: 'Ejder Dağı', tema: 'volkan', gen: 'Ejder Ustası', soz: ['Only a true master may pass the dragon.', 'Ejderin önünden yalnızca gerçek bir usta geçebilir.'], yenik: ['The last piece is yours. Now face Suskun.', 'Son parça senin. Şimdi Suskun\'la yüzleş.'] }
  };
  var SUSKUN = { id: 'SUSKUN', lvl: 'C2', name: 'Suskun', color: '#8a3cff', title: 'Kelime yiyen gölge', world: 'Suskun\'un Kalesi', rule: 'Son düello', n: 6, usta: 2, karma: 1, tema: 'volkan', kz: { kiyafet: 'obsidyen', kafa: 'oni', kilic: 'obsidyen' }, final: true };
  function hikaye() { if (!kayit.hikaye || typeof kayit.hikaye !== 'object') kayit.hikaye = {}; var h = kayit.hikaye; if (!h.gorulen) h.gorulen = {}; return h; }
  // parça: o seviyenin generali yenildiyse ya da oyuncu yerleştirmeyle o seviyenin üstünden başladıysa
  function parcaVar(l) {
    if ((kayit.yildiz[l + '-U'] || 0) > 0) return true;
    var b = kayit.baslangic && SEVIYELER.indexOf(kayit.baslangic);
    return b > 0 && SEVIYELER.indexOf(l) < b;
  }
  function parcaSayisi() { return HIKAYE_SEV.filter(parcaVar).length; }
  function hikayeHedef() {
    for (var i = 0; i < HIKAYE_SEV.length; i++) if (!parcaVar(HIKAYE_SEV[i])) return { l: HIKAYE_SEV[i], i: i, b: BOLUM[HIKAYE_SEV[i]] };
    return { final: true, bitti: !!hikaye().final };
  }
  // ---- çizgi roman sahnesi: oyunun kendi sahnesinde karakterler, üstte sinema şeridi ve altyazı
  var sahneDurum = null;
  function sahneOynat(paneller, bitince, oyunIci) {
    var el = $('hikaye');
    sahneDurum = { p: paneller, i: -1, bitince: bitince, oyunIci: !!oyunIci };
    if (!oyunIci) {
      ['ekran-baslik', 'ekran-seviye', 'ekran-harita'].forEach(function (e) { $(e).className = 'ekran'; });
      Array.prototype.forEach.call(document.querySelectorAll('.perde.acik'), function (p) { p.className = 'perde'; });
      D = null; zamanlayicilar = []; fx = []; klonlar = []; karartma.a = karartma.h = 0; hudGoster(false);
    }
    el.className = 'acik';
    sahneIleri();
  }
  function sahneIleri() {
    var s = sahneDurum; if (!s) return;
    var y = $('hk-yazi');
    if (s.yaziyor) { clearInterval(s.yaziyor); s.yaziyor = null; y.innerHTML = s.tam; return; }
    s.i++;
    if (s.i >= s.p.length) { sahneBitir(); return; }
    var p = s.p[s.i];
    if (p.kur && !s.oyunIci) p.kur();
    if (p.fn) p.fn();
    $('hk-kim').textContent = p.kim || '';
    $('hk-kim').style.display = p.kim ? 'inline-block' : 'none';
    $('hk-kim').style.color = p.renk || '#ffd36a';
    var en = p.en ? '<span class="hk-en">“' + kacis(p.en) + '”</span>' : '';
    s.tam = en + kacis(p.metin);
    var harfler = p.metin, n = 0;
    y.innerHTML = en;
    var bas = document.createTextNode(''); y.appendChild(bas);
    s.yaziyor = setInterval(function () { n += 2; bas.nodeValue = harfler.slice(0, n); if (n >= harfler.length) { clearInterval(s.yaziyor); s.yaziyor = null; } }, 28);
    $('hk-sayac').textContent = (s.i + 1) + ' / ' + s.p.length;
    $('hk-harita').style.display = p.harita ? 'flex' : 'none';
    if (p.harita) hikayeHaritaCiz($('hk-harita'), p.vurgu);
    if (p.ses) Ses.sentez(p.ses, { ses: 0.5 });
  }
  function sahneBitir() {
    var s = sahneDurum; if (!s) return;
    if (s.yaziyor) clearInterval(s.yaziyor);
    sahneDurum = null;
    $('hikaye').className = '';
    karart(0, 3);
    if (s.bitince) s.bitince();
  }
  // karakter kurulumu
  function sahneKur(temaAd, solKim, sagKim) {
    fx = []; klonlar = []; karartma.h = 0; karartma.a = 0;
    temaAyarla(temaAd); kameraSifirla(10);
    sen = oyuncuNinja(); sen.x = L.senX; sen.ox = 0;
    rakip = new Ninja(-1, '#9b7bff'); rakip.x = L.rakipX; rakip.ox = 0;
    sen.gorunur = solKim !== false; rakip.gorunur = !!sagKim;
    if (sagKim && sagKim.renk) { rakip.renk = sagKim.renk; rakip.kz = sagKim.kz || rakip.kz; rakip.izRenk = null; rakip.hayaletRenk = null; }
    if (sagKim === SUSKUN_K) { rakip.boyKat = 1.22; rakip.aura = 0.8; rakip.auraRenk = '#8a3cff'; }
  }
  var HOCA = { renk: '#e9e4d4', kz: { kiyafet: 'gece', kafa: 'sapka', kilic: 'celik' } };
  // parşömen çizimi (gökyüzünde parlayan ya da parçalanan)
  function parsomenFx(x, y, s, parcala) {
    fxEkle(parcala ? 1.6 : 99, function (k, e) {
      var t = e.t, w = s * 2.2, h = s * 0.8;
      g.save(); g.translate(e.x, e.y + Math.sin(t * 2) * 4);
      var gl = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.9); gl.addColorStop(0, 'rgba(255,214,140,0.45)'); gl.addColorStop(1, 'rgba(255,214,140,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.fillRect(-w, -w, w * 2, w * 2); g.globalCompositeOperation = 'source-over';
      for (var i = 0; i < 6; i++) {
        var px = -w / 2 + (i + 0.5) * w / 6, py = 0, a = 0, al = 1;
        if (e.parcala) { var u = clamp((t - 0.25 - i * 0.05) / 0.9, 0, 1); var yon = i - 2.5; px += yon * u * W * 0.22; py += -Math.sin(u * Math.PI) * 120 + u * u * 60; a = yon * u * 1.6; al = 1 - u * 0.85; }
        g.save(); g.translate(px, py); g.rotate(a); g.globalAlpha = al;
        g.fillStyle = '#f3e3bf'; g.fillRect(-w / 12 + 1, -h / 2, w / 6 - 2, h);
        g.fillStyle = 'rgba(120,80,30,0.55)'; for (var l = 0; l < 4; l++) g.fillRect(-w / 12 + 5, -h / 2 + 8 + l * h / 5, w / 6 - 12, 2);
        g.fillStyle = 'rgba(200,60,40,0.7)'; g.font = '900 ' + Math.round(h * 0.22) + 'px "NE Display", NE, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(HIKAYE_SEV[i], 0, h * 0.32);
        g.restore();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#8a5a2a'; g.fillRect(-w / 2 - 8, -h / 2 - 6, 8, h + 12); g.fillRect(w / 2, -h / 2 - 6, 8, h + 12);
      g.restore();
    }, { x: x, y: y, parcala: !!parcala });
  }
  // hikâye haritası: altı bölge ve final
  function hikayeHaritaCiz(el, vurgu) {
    var h = '';
    HIKAYE_SEV.forEach(function (l, i) {
      var var_ = parcaVar(l), b = BOLUM[l], hedef = vurgu === l;
      h += '<div class="hk-dugum' + (var_ ? ' tamam' : '') + (hedef ? ' hedef' : '') + '"><b>' + l + '</b><span>' + kacis(b.yer) + '</span><small>' + kacis(b.gen) + '</small></div>';
    });
    h += '<div class="hk-dugum final' + (vurgu === 'final' ? ' hedef' : '') + '"><b>★</b><span>Suskun\'un Kalesi</span><small>Son düello</small></div>';
    el.innerHTML = h;
  }
  // ---- sahneler
  function hikayeGiris(bitince) {
    var P = [
      { kim: 'ANLATICI', metin: 'Kelimeler ülkesinde bütün diller tek bir parşömende saklıydı: Dil Parşömeni. Onu okuyan, dünyanın her yanıyla konuşabilirdi.', kur: function () { sahneKur('ay', false, false); parsomenFx(W / 2, L.ust + (L.zemin - L.ust) * 0.42, Math.min(95, W * 0.22)); } },
      { kim: 'ANLATICI', metin: 'Bir gece Suskun geldi. Parşömeni altı parçaya böldü, her parçayı bir generaline verdi. Ülkede İngilizce kelimeler birer birer sustu.', ses: 'gok', kur: function () { sahneKur('volkan', false, SUSKUN_K); rakip.x = W * 0.6; karart(0.45, 4); parsomenFx(W / 2, L.ust + (L.zemin - L.ust) * 0.3, Math.min(70, W * 0.15), true); rakip.oynat([['yukari', 0.3, true]]); flas = 0.4; flasRenk = '160,90,255'; } },
      { kim: 'USTA KAZE', renk: '#e9e4d4', metin: 'Kelimeleri geri getirebilecek tek ninja sensin. Her doğru kelime kılıcına güç verir. Her cümle bir vuruştur.', kur: function () { sahneKur('kiraz', true, HOCA); sen.oynat([['hazir', 0.2, true]]); rakip.oynat([['hazir', 0.2, true]]); } },
      { kim: 'SEN', renk: '#ff8a5a', metin: 'Altı generali yeneceğim, parşömenin altı parçasını toplayacağım ve Suskun\'u susturacağım.', fn: function () { sen.oynat([['kaldir', 0.15], ['zafer', 0.3, true]]); var u = sen.kilicUc(); parilti(u.x, u.y, 30, '#ffffff', 0.5); Ses.sentez('cin', { ses: 0.3 }); } },
      { kim: 'HEDEF', renk: '#9ff0c8', metin: 'İlk durak: Bambu Ormanı. Generali Gölge Şogun parşömenin ilk parçasını saklıyor.', harita: true, vurgu: hikayeHedef().l || 'A1', kur: function () { sahneKur('bambu', true, false); } }
    ];
    hikaye().giris = true; kaydet();
    sahneOynat(P, bitince);
  }
  var SUSKUN_K = { renk: SUSKUN.color, kz: SUSKUN.kz };
  function bolumGiris(l, bitince) {
    var b = BOLUM[l], i = HIKAYE_SEV.indexOf(l);
    hikaye().gorulen[l] = true; kaydet();
    var r = seviyeRakipleri(l).filter(function (x) { return x.usta === 2; })[0];
    sahneOynat([
      { kim: 'BÖLÜM ' + (i + 1), renk: '#ffd36a', metin: b.yer + '. Parşömenin ' + (i + 1) + '. parçası burada, ' + b.gen + '\'un elinde. Bu bölgenin dojolarını geç, sonra generale meydan oku.', harita: true, vurgu: l, kur: function () { sahneKur(b.tema, true, false); } },
      { kim: b.gen.toLocaleUpperCase('tr-TR'), renk: r ? acik(r.color, 0.3) : '#ff8a95', en: b.soz[0], metin: b.soz[1], kur: function () { sahneKur(b.tema, true, r ? { renk: r.color, kz: rakipKz(r) } : SUSKUN_K); rakip.aura = 0.6; rakip.auraRenk = '#ff5a3c'; rakip.oynat([['kaldir', 0.2, true]]); } }
    ], bitince);
  }
  function generalOnce(r, bitince) {
    var b = BOLUM[r.lvl]; if (!b) { bitince(); return; }
    var i = HIKAYE_SEV.indexOf(r.lvl);
    hikaye().gorulen[r.lvl + '-gen'] = true; kaydet();
    sahneOynat([
      { kim: b.gen.toLocaleUpperCase('tr-TR'), renk: acik(r.color, 0.3), en: b.soz[0], metin: b.soz[1], kur: function () { sahneKur(b.tema, true, { renk: r.color, kz: rakipKz(r) }); rakip.aura = 0.7; rakip.auraRenk = r.color; rakip.oynat([['kaldir', 0.2, true]]); karart(0.3, 4); } },
      { kim: 'SEN', renk: '#ff8a5a', metin: 'Parşömenin ' + (i + 1) + '. parçasını almaya geldim.', fn: function () { sen.oynat([['kin', 0.2, true]]); var e = sen.dn(sen.J ? sen.J.kf.h : { x: sen.x, y: L.zemin - L.boy * 0.5 }); parilti(e.x, e.y, 26, '#ffffff', 0.4); Ses.sentez('cin', { ses: 0.3 }); } }
    ], bitince);
  }
  // general yenilince, düellonun kendi sahnesinde: generalin son sözü ve parçanın parşömene katılması
  function parcaSahnesi(l, bitince) {
    var b = BOLUM[l], i = HIKAYE_SEV.indexOf(l);
    sahneOynat([
      { kim: b.gen.toLocaleUpperCase('tr-TR'), renk: '#ff8a95', en: b.yenik[0], metin: b.yenik[1] },
      { kim: 'PARŞÖMEN', renk: '#ffd36a', metin: (i + 1) + '. parça senin! Parşömen: ' + parcaSayisi() + ' / 6. ' + (i < 5 ? 'Sıradaki durak: ' + BOLUM[HIKAYE_SEV[i + 1]].yer + '.' : 'Bütün parçalar toplandı. Suskun\'un kalesinin kapısı açıldı!'), harita: true, vurgu: i < 5 ? HIKAYE_SEV[i + 1] : 'final', ses: 'odul', fn: function () { var m = sen.merkez(); isik(m.x, m.y - L.boy * 0.6, L.boy * 1.4, '#ffd36a'); halka(m.x, m.y - L.boy * 0.6, L.boy, '#ffd36a'); kivilcim(m.x, m.y - L.boy * 0.6, 30, '#ffe9b0', 600); } }
    ], bitince, true);
  }
  function finalGiris(bitince) {
    sahneOynat([
      { kim: 'ANLATICI', metin: 'Altı parça birleşti. Parşömen parladı ve Suskun\'un kalesinin kapıları gıcırdayarak açıldı.', kur: function () { sahneKur('volkan', true, false); parsomenFx(W / 2, L.ust + (L.zemin - L.ust) * 0.35, Math.min(70, W * 0.15)); karart(0.35, 4); } },
      { kim: 'SUSKUN', renk: '#c9a0ff', en: 'Words are weak. Silence is forever.', metin: 'Kelimeler zayıftır. Sessizlik sonsuzdur.', ses: 'gok', kur: function () { sahneKur('volkan', true, SUSKUN_K); rakip.aura = 1; rakip.auraRenk = '#8a3cff'; rakip.oynat([['yukari', 0.3, true]]); karart(0.55, 4); flas = 0.35; flasRenk = '160,90,255'; } },
      { kim: 'SEN', renk: '#ff8a5a', en: 'Then listen carefully.', metin: 'O zaman iyi dinle.', fn: function () { sen.oynat([['kin', 0.2, true]]); Ses.sentez('cin', { ses: 0.35 }); } }
    ], bitince);
  }
  function finalSon(bitince) {
    hikaye().final = true; kaydet();
    sahneOynat([
      { kim: 'ANLATICI', metin: 'Suskun yere düştüğünde kalenin sessizliği çatladı. Parşömen tamamlandı ve kelimeler ülkeye geri döndü.', ses: 'odul', kur: function () { sahneKur('fener', true, false); parsomenFx(W / 2, L.ust + (L.zemin - L.ust) * 0.35, Math.min(70, W * 0.15)); sen.oynat([['zafer', 0.3, true]]); } },
      { kim: 'USTA KAZE', renk: '#e9e4d4', metin: 'Artık sen bir ustasın. Ama unutma: kelimeler kullanılmazsa yeniden susar. Her gün biraz antrenman.', kur: function () { sahneKur('fener', true, HOCA); sen.oynat([['zafer', 0.3, true]]); } },
      { kim: 'TEBRİKLER', renk: '#ffd36a', metin: 'Dil Parşömeni tamamlandı! Sınav Kuleleri ve Hayat Yolları seni bekliyor; günlük düellolar ve Günün Cümlesi her gün yenileniyor.', harita: true, vurgu: '', kur: function () { sahneKur('fener', true, false); sen.oynat([['zafer', 0.3, true]]); } }
    ], bitince);
  }
  function suskunDuellosu() { finalGiris(function () { duelloBaslat(SUSKUN, { hikayeGecti: true }); }); }
  // ana sayfadaki hikâye kartı
  function hikayeKartCiz() {
    var el = $('hikaye-kart'); if (!el) return;
    var hd = hikayeHedef(), n = parcaSayisi(), h = '';
    h += '<div class="hk-parcalar">';
    HIKAYE_SEV.forEach(function (l) { h += '<i class="' + (parcaVar(l) ? 'var' : hd.l === l ? 'simdi' : '') + '">' + l + '</i>'; });
    h += '</div>';
    if (hd.final) {
      h += '<div class="hk-hedef"><span>' + (hd.bitti ? 'DİL PARŞÖMENİ TAMAMLANDI' : 'SON BÖLÜM · SUSKUN\'UN KALESİ') + '</span><b>' + (hd.bitti ? 'Ülke yeniden konuşuyor. Ustalığını koru!' : 'Altı parça sende. Suskun\'la son düello!') + '</b></div>';
      h += '<div class="hk-dugmeler"><button class="hk-btn" id="hk-izle">Hikâyeyi izle</button>' + (hd.bitti ? '<button class="hk-btn ana" id="hk-final">Rövanş: Suskun</button>' : '<button class="hk-btn ana" id="hk-final">Son düello</button>') + '</div>';
    } else {
      var rs = seviyeRakipleri(hd.l), gec = rs.filter(function (r) { return (kayit.yildiz[r.id] || 0) > 0; }).length;
      h += '<div class="hk-hedef"><span>BÖLÜM ' + (hd.i + 1) + ' · ' + kacis(hd.b.yer).toLocaleUpperCase('tr-TR') + '</span><b>Hedef: ' + kacis(hd.b.gen) + '\'u yen, parşömenin ' + (hd.i + 1) + '. parçasını al</b><small>' + hd.l + ' dojoları: ' + gec + ' / ' + rs.length + '</small></div>';
      h += '<div class="hk-dugmeler"><button class="hk-btn" id="hk-izle">Hikâyeyi izle</button><button class="hk-btn ana" id="hk-git">' + hd.l + ' haritasına git</button></div>';
    }
    el.innerHTML = h;
    $('hk-izle').onclick = function () { hikayeGiris(function () { haritaAc(); }); };
    var b;
    if ((b = $('hk-git'))) b.onclick = function () { aktifSekme = hd.l; haritaAc(hd.l); setTimeout(function () { var x = document.querySelector('.dojo-dugum.siradaki, .rakip-satir.siradaki'); if (x && x.scrollIntoView) x.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 80); };
    if ((b = $('hk-final'))) b.onclick = function () { suskunDuellosu(); };
  }
  // sıradaki hikâye sahnesi gerekiyorsa oynatır (ana sayfa açılırken)
  function hikayeKontrol() {
    var h = hikaye();
    if (!kayit.rehber) return false;
    if (!h.giris) { hikayeGiris(function () { haritaAc(); }); return true; }
    if (h.finalBekliyor) { h.finalBekliyor = false; kaydet(); finalSon(function () { haritaAc(); }); return true; }
    var hd = hikayeHedef();
    if (hd.l && !h.gorulen[hd.l] && parcaSayisi() > 0) { bolumGiris(hd.l, function () { haritaAc(hd.l); }); return true; }
    return false;
  }

  /* ================================================================ VS ekranı */
  function vsGoster(r, usta, kisa) {
    var el = $('vs-ekran');
    document.documentElement.style.setProperty('--vs-r', koyu(r.color, 0.55));
    document.documentElement.style.setProperty('--vs-r2', koyu(r.color, 0.18));
    portreCiz($('vs-portre-rakip'), r.color, null, rakipKz(r));
    portreCiz($('vs-portre-sen'), D && D.takim ? D.takim.biz[D.takim.tur].renk : oyuncuRenk(), kusakBilgi().renk, D && D.takim ? D.takim.biz[D.takim.tur].kz : oyuncuKz());
    $('vs-rakip-ad').textContent = r.name.toLocaleUpperCase('tr-TR');
    $('vs-rakip-alt').textContent = (r.title ? r.title + ' · ' : '') + r.lvl;
    var vh = D && D.huy && HUYLAR[D.huy] && $('vs-huy'); if ($('vs-huy')) $('vs-huy').textContent = vh ? HUYLAR[D.huy].ad.toLocaleUpperCase('tr-TR') : '';
    var tu = D && D.takim ? D.takim.biz[D.takim.tur] : null;
    $('vs-sen-ad').textContent = tu ? tu.ad.toLocaleUpperCase('tr-TR') : 'SEN';
    $('vs-sen-alt').textContent = tu ? (tu.kaptan ? 'Kaptan · ' : 'Klan üyesi · ') + 'güç ' + tu.guc : kusakBilgi().ad;
    $('vs-yer').textContent = tema.ad + (r.world ? ' · ' + r.world : '');
    el.className = ''; void el.offsetWidth;
    if (usta) el.querySelector('.vs-usta').textContent = typeof usta === 'string' ? usta : 'USTA DÜELLOSU';
    el.className = 'acik' + (usta ? ' usta' : '');
    clearTimeout(vsGoster.t1); clearTimeout(vsGoster.t2);
    vsGoster.t1 = setTimeout(function () { el.className = 'acik cik' + (usta ? ' usta' : ''); }, kisa ? 900 : 1400);
    vsGoster.t2 = setTimeout(function () { el.className = ''; }, kisa ? 1200 : 1700);
  }
  function oyuncuRenk() { return (window.NE_OYUNCU_RENK && window.NE_OYUNCU_RENK()) || '#ff5a3c'; }

  /* ================================================================ açılış gösterisi: ilk 5 saniye */
  var acilis = { bitti: false };
  function baslikta() { return !D && ekranAcik('ekran-baslik'); }
  function acilisBaslat() {
    var el = $('ekran-baslik');
    el.className = 'ekran acik';
    sen.x = L.senX; rakip.x = L.rakipX;
    sen.ox = -W * 0.7; rakip.ox = W * 0.7;
    kamera(1.4, L.ayX, L.ayY - H * 0.04, 50); kam.z = kam.hz; kam.x = kam.hx; kam.y = kam.hy;
    sonra(0.12, function () { if (baslikta()) kameraSifirla(1.6); });
    sonra(0.55, function () { if (baslikta() && !acilis.bitti) atilGiris(); });
    sonra(1.25, function () { if (baslikta() && !acilis.bitti) carpis(); });
    sonra(1.6, acilisBitir);
    sonra(2.6, gosteriDongu);
  }
  function acilisBitir() {
    if (acilis.bitti || !baslikta()) return;
    acilis.bitti = true;
    $('ekran-baslik').className = 'ekran acik hazir';
  }
  function acilisAtla() {
    if (acilis.bitti) return;
    kameraSifirla(12);
    var a = sen.ox, b = rakip.ox;
    animasyon(0.2, function (k) { sen.ox = a * (1 - k); rakip.ox = b * (1 - k); });
    acilisBitir();
  }
  function atilGiris() {
    sen.izSure = 0.4; rakip.izSure = 0.4;
    sen.oynat([['atil', 0.1], ['atil', 0.22], ['hazir', 0.3]]); rakip.oynat([['atil', 0.1], ['atil', 0.22], ['hazir', 0.3]]);
    var s0 = sen.ox, r0 = rakip.ox;
    animasyon(0.3, function (k) { var e = easeOut(k); sen.ox = s0 * (1 - e); rakip.ox = r0 * (1 - e); });
    sonra(0.3, function () { duman(sen.x, L.zemin - 4, 5, 'rgba(120,100,150,'); duman(rakip.x, L.zemin - 4, 5, 'rgba(120,100,150,'); });
    Ses.cal('atilma', { ses: 0.7 });
  }
  function carpis() {
    var orta = W / 2, B = L.boy;
    var hs = (orta - sen.x) - B * 0.42, hr = (orta - rakip.x) + B * 0.42;
    sen.izSure = 0.25; rakip.izSure = 0.25;
    sen.oynat([['kaldir', 0.08], ['vurus', 0.08], ['vurus', 0.14], ['hazir', 0.3]]);
    rakip.oynat([['kaldir', 0.08], ['vurus', 0.08], ['vurus', 0.14], ['hazir', 0.3]]);
    animasyon(0.14, function (k) { var e = easeOut(k); sen.ox = hs * e; rakip.ox = hr * e; });
    Ses.cal('atilma', { ses: 0.6 });
    sonra(0.14, function () {
      var y = L.zemin - B * 0.66;
      kivilcim(orta, y, 36, '#ffe9b0', 760); isik(orta, y, B * 1.3, '#ffe2a0'); halka(orta, y, B * 0.9, '#ffffff');
      flas = 0.45; flasRenk = '255,250,235'; sarsinti = 10; durak = 0.07;
      sen.parla = 1; rakip.parla = 1;
      Ses.cal('savustur', { ses: 0.8 });
    });
    sonra(0.34, function () { var a = sen.ox, b = rakip.ox; animasyon(0.4, function (k) { var e = easeInOut(k); sen.ox = a * (1 - e); rakip.ox = b * (1 - e); }); });
  }
  var GOSTERI_KELIME = ['brave', 'focus', 'learn', 'speak', 'master', 'happy', 'friend', 'dream', 'strong', 'smile'];
  var gosteriSay = 0;
  // vitrin: açılışta iki ninja sırayla vuruş stillerini gösterir (oyunun ilk 5 saniyesi)
  var GOSTERI_VURUS = ['donerek', 'havadan', 'golge', 'simsek', 'ejder', 'bin', 'klon', 'ay'];
  function gosteriDongu() {
    if (!baslikta()) return;
    gosteriSay++;
    var sira = gosteriSay % 3;
    if (sira === 1) vurusGosterisi();
    else if (sira === 2) kelimeGosterisi();
    else carpis();
    sonra(sira === 1 ? 3.4 : 3.0, gosteriDongu);
  }
  function vurusGosterisi() {
    var n = Math.floor(gosteriSay / 3), tip = GOSTERI_VURUS[n % GOSTERI_VURUS.length];
    var A = n % 2 ? rakip : sen, T = A === sen ? rakip : sen;
    vurusYap(A, T, tip, { hasar: 0, buyuk: tip === 'ay' || tip === 'havadan' || Math.random() < 0.35 });
  }
  function kelimeGosterisi() {
    var k = new Karo(secRastgele(GOSTERI_KELIME), 'tahta');
    k.x = W / 2 + rnd(-30, 30); k.y = H + 40; k.hx = W / 2 + rnd(-W * 0.12, W * 0.12); k.hy = H * 0.47; k.bx = k.x; k.by = k.y; k.a = rnd(-0.4, 0.4); k.t = 0; k.faz = 'cik';
    gosteri.karo = k;
    sonra(0.95, function () {
      if (gosteri.karo !== k) return;
      var x1 = k.x - k.w * 0.95, y1 = k.y + 36, x2 = k.x + k.w * 0.95, y2 = k.y - 36;
      for (var i = 0; i <= 6; i++) (function (i) { sonra(i * 0.016, function () { iz.push({ x: x1 + (x2 - x1) * i / 6, y: y1 + (y2 - y1) * i / 6, t: zaman }); }); })(i);
      sonra(0.05, function () {
        if (gosteri.karo !== k) return;
        karoKes(k, Math.atan2(y2 - y1, x2 - x1)); kivilcim(k.x, k.y, 16, '#ffe9b0'); isik(k.x, k.y, k.w, '#ffe2a0'); yaprakPatla(k.x, k.y, 6);
        Ses.cal('kes', { ses: 0.6 }); Ses.cal('savur', { ses: 0.4 });
        gosteri.karo = null;
        sen.oynat([['kaldir', 0.06], ['vurus', 0.08], ['vurus', 0.1]]); sen.parla = 1;
      });
    });
  }
  function gosteriGuncelle(dt) {
    var k = gosteri.karo; if (!k) return;
    if (!baslikta()) { gosteri.karo = null; return; }
    k.t += dt;
    if (k.faz === 'cik') { var u = clamp(k.t / 0.55, 0, 1), e = easeOut(u); k.x = k.bx + (k.hx - k.bx) * e; k.y = k.by + (k.hy - k.by) * e; k.a *= 0.92; if (u >= 1) { k.faz = 'asili'; k.t = 0; } }
    else { k.y = k.hy + Math.sin(k.t * 2.2) * 4; }
  }

  /* ================================================================ düello */
  var D = null;
  var sen = new Ninja(1, '#ff5a3c'), rakip = new Ninja(-1, '#ff4d5e');
  var zamanlayicilar = [];
  function sonra(sn, fn) { zamanlayicilar.push({ t: sn, fn: fn }); }
  function zamanlayicilarGuncelle(dt) {
    for (var i = 0; i < zamanlayicilar.length; i++) zamanlayicilar[i].t -= dt;
    var hazir = zamanlayicilar.filter(function (z) { return z.t <= 0; });
    zamanlayicilar = zamanlayicilar.filter(function (z) { return z.t > 0; });
    hazir.forEach(function (z) { z.fn(); });
  }

  function hudGoster(goster) {
    $('hud').className = goster ? 'acik' : '';
    $('kombo').style.opacity = 0;
    if (goster) yerlesim();
  }
  function canCiz() {
    if (!D) return;
    var s = clamp(D.senCan / 100, 0, 1), r = clamp(D.rakipCan / D.rakipMax, 0, 1);
    $('can-sen').style.width = (s * 100) + '%'; $('can-sen-g').style.width = (s * 100) + '%';
    $('can-rakip').style.width = (r * 100) + '%'; $('can-rakip-g').style.width = (r * 100) + '%';
    $('kirmizi').className = D.senCan > 0 && D.senCan <= 30 ? 'acik' : '';
  }
  function modYaz(etiket, aciklama, kirmizi, tekrar) {
    $('mod').innerHTML = '<b class="' + (kirmizi ? 'kirmizi' : '') + '">' + etiket + '</b>' + (tekrar ? '<em class="tekrar-chip">TEKRAR</em>' : '') + '<span' + (tekrar ? ' style="margin-left:8px"' : '') + '>' + kacis(aciklama) + '</span>';
    $('kart').className = (kirmizi ? 'savunma' : '') + (D && D.kombo >= 2 ? ' kombolu' : '');
  }
  function ilan(metin, alt, renk, buyuk) {
    var el = $('ilan');
    el.querySelector('.metin').textContent = metin;
    el.querySelector('.metin').style.color = renk || '#fff';
    el.querySelector('.alt').textContent = alt || '';
    el.className = ''; void el.offsetWidth; el.className = 'oyna' + (buyuk ? ' buyuk' : '');
    el.style.top = (L.ust + (L.alt - L.ust) * 0.42) + 'px';
  }
  function ipucu(metin, y) {
    var el = $('ipucu');
    if (!metin) { el.style.display = 'none'; return; }
    el.firstChild.textContent = metin; el.style.display = 'block'; el.style.top = (y || (L.zemin + 22)) + 'px';
  }
  function komboYaz() {
    var el = $('kombo');
    var kart = $('kart');
    if (D.kombo >= 2) { el.firstChild.textContent = 'x' + D.kombo; el.style.opacity = 1; el.className = ''; void el.offsetWidth; el.className = 'pat'; if (kart.className.indexOf('kombolu') < 0) kart.className += ' kombolu'; }
    else { el.style.opacity = 0; kart.className = kart.className.replace(/\s*kombolu/g, ''); }
    Ses.yogunluk(D.kombo >= 6 ? 2 : D.kombo >= 3 ? 1 : 0);
  }
  // kombo kademeleri: oyuncuyu gaza getiren ilanlar ve x10'da ÖFKE MODU
  var KOMBO_KADEME = { 3: ['GÜZEL!', '#bff7dd'], 5: ['HARİKA!', '#9fe0ff'], 8: ['MUHTEŞEM!', '#ffd98a'], 10: ['ÖFKE MODU!', '#ff8a2a'], 15: ['DURDURULAMAZ!', '#ff6b9a'], 20: ['EFSANE!', '#c99bff'], 30: ['TANRISAL!', '#ffffff'] };
  function komboKademe() {
    if (!D) return;
    var k = KOMBO_KADEME[D.kombo] || (D.kombo > 30 && D.kombo % 10 === 0 ? ['x' + D.kombo + '!', '#ffffff'] : null);
    if (D.kombo === 10 && !D.ofke && !D.antrenman) ofkeBasla();
    if (!k) return;
    var el = $('kombo-ilan');
    el.querySelector('b').textContent = k[0]; el.querySelector('b').style.color = k[1];
    el.querySelector('span').textContent = 'x' + D.kombo + ' KOMBO';
    el.style.top = Math.round(L.zemin - L.boy * 2.05) + 'px';
    el.className = ''; void el.offsetWidth; el.className = 'oyna' + (D.kombo >= 10 ? ' ates' : '');
    Ses.sentez('odul', { ses: 0.25 + Math.min(0.25, D.kombo / 80) });
    if (D.kombo >= 8) Titresim.vur('orta');
    if (D.kombo > (D.rekorKombo || 0) && D.kombo > (kayit.rekor.kombo || 0) && D.kombo >= 8 && !D.rekorIlan) { D.rekorIlan = true; sonra(0.6, function () { yazi(W / 2, L.alt - 10, 'YENİ KOMBO REKORU!', '#ffd36a', 20, 1.3, 'etiket'); }); }
  }
  function ofkeBasla() {
    D.ofke = true; D.istat.ofke = (D.istat.ofke || 0) + 1;
    gorevIlerle('ofke', 1);
    $('ofke-cerceve').className = 'acik';
    flas = 0.45; flasRenk = '255,140,40'; sars(8);
    var m = sen.merkez(); alev(m.x, m.y + L.boy * 0.3, 30, 1.4); sokDalgasi(sen.x + sen.ox, L.zemin, L.boy * 1.4, '#ffb04a', 0.6);
    Ses.sentez('alev', { ses: 0.8 }); Ses.sentez('yuksel', { ses: 0.4, sure: 0.35 });
    Titresim.vur('agir');
    sen.auraRenk = '#ff8a2a'; sen.izOzel = OFKE_IZ;
  }
  function ofkeBitir() {
    if (!D || !D.ofke) return;
    D.ofke = false; $('ofke-cerceve').className = '';
    sen.izOzel = null;
    var bs = sen.basN(); yazi(bs.x, bs.y - 50, 'Öfke söndü', '#ffb3a0', 16, 0.9);
  }


  /* ================================================================ Günün Cümlesi: herkese aynı 5 cümle, tek hak, paylaşılabilir sonuç */
  // Tarihten türeyen tohumla A1, A2, B1, B2, C1'den birer cümle seçilir: aynı gün oynayan herkes aynı cümleleri kurar.
  // Sonuç Wordle gibi renkli karelerle paylaşılır (cümleler gizli kalır). Başlamak hakkı kullanmaktır; yarıda bırakılan cümleler kırmızı sayılır.
  var GC_SEV = ['A1', 'A2', 'B1', 'B2', 'C1'], GC_ILK = '2026-11-01';
  var GC_RENK = { 0: '#3ddc84', 1: '#ffd23a', 2: '#ff9a3a', 3: '#ff4d5e' }, GC_EMOJI = { 0: '🟩', 1: '🟨', 2: '🟧', 3: '🟥' };
  var AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function gununCumlesiHazir() { return !!kayit.rehber; }
  function gcNo(g) { return gunFarki(GC_ILK, g || bugun()) + 1; }
  function gcListe(g) {
    g = g || bugun();
    return GC_SEV.map(function (l) {
      var havuz = [];
      seviyeRakipleri(l).forEach(function (r) {
        if (!cumleliMi(r)) return;
        cumleler(r.id).forEach(function (q) { var n = q.w.length; if (n >= (l === 'A1' ? 4 : 5) && n <= (l === 'A1' ? 7 : l === 'C1' ? 11 : 9)) havuz.push(q); });
      });
      if (!havuz.length) seviyeRakipleri(l).forEach(function (r) { if (cumleliMi(r)) havuz = havuz.concat(cumleler(r.id)); });
      var q = havuz[tohumla('gc|' + g + '|' + l) % havuz.length];
      return { l: l, s: q, r: q.kaynak };
    });
  }
  // her cümlenin notu: 0 kusursuz, 1 bir-iki hata, 2 üç ve fazla hata, 3 bitmedi
  function gcNot(h) { return h == null || h < 0 ? 3 : h === 0 ? 0 : h <= 2 ? 1 : 2; }
  function gcDurum() { var G = kayit.gc; return G && G.gun === bugun() ? G : null; }
  function gcBitti() { var G = gcDurum(); return !!(G && G.bitti); }
  function gcVeri(G) {
    G = G || gcDurum(); if (!G) return null;
    var notlar = GC_SEV.map(function (l, i) { return gcNot(G.sonuc[i]); });
    return { no: G.no, gun: G.gun, notlar: notlar, kusursuz: notlar.filter(function (n) { return n === 0; }).length, sure: Math.round((G.sure || 0) / 1000), seri: seriCanli() ? kayit.seri.sayi : 0 };
  }
  function gcMetin(v) {
    return UYGULAMA.ad + ' · Günün Cümlesi #' + v.no + '\n' + v.notlar.map(function (n) { return GC_EMOJI[n]; }).join('') + '\n' +
      v.kusursuz + '/5 kusursuz · ' + v.sure + ' sn' + (v.seri >= 2 ? ' · 🔥' + v.seri : '') + '\nSen kaçını hatasız kurarsın? ⚔️' + (UYGULAMA.paylasUrl ? '\n' + UYGULAMA.paylasUrl : '');
  }
  function gcBaslat() {
    if (!kayit.rehber) return;
    if (gcBitti()) { gcPencere(); return; }
    var g = bugun(), no = gcNo(g), liste = gcListe(g);
    var G = gcDurum();
    // yarıda bırakılmış deneme: kaldığı yerden değil, kalan cümleler kırmızı sayılarak biter
    if (G && !G.bitti) { G.bitti = true; kaydet(); gcPencere(); return; }
    kayit.gc = { gun: g, no: no, sonuc: [], sure: 0, bitti: false }; kaydet();
    var tl = Object.keys(TEMALAR);
    var r = { id: 'gunun', lvl: 'B1', name: 'Ayna', color: '#7fd8ff', title: 'Günün Cümlesi #' + no, world: 'Günün Cümlesi', rule: 'Herkese aynı 5 cümle', n: 3, tema: tl[tohumla('gct' + g) % tl.length], kz: { kiyafet: 'gece', kafa: 'kitsune', kilic: 'buz' } };
    duelloBaslat(r, { gc: liste });
  }
  function gcCumleBitti(hata, sureMs) {
    var g = D.gc; g.sonuc.push(hata); g.sure += sureMs;
    var G = gcDurum(); if (G) { G.sonuc = g.sonuc.slice(); G.sure = g.sure; if (G.sonuc.length >= GC_SEV.length) G.bitti = true; kaydet(); }
    D.rakipCan = g.liste.length - g.sonuc.length; canCiz();
    // karttaki kareler anında boyanır
    var k = $('gc-hud'); if (k) k.children[g.sonuc.length - 1].style.background = GC_RENK[gcNot(hata)];
  }
  // paylaşım kartı: 1080×1350 (Instagram/WhatsApp durum için 4:5), cümleler gizli
  function gcKartCiz(cnv, v) {
    var x = cnv.getContext('2d'), w = cnv.width, h = cnv.height;
    var bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0b0c22'); bg.addColorStop(0.55, '#1a1040'); bg.addColorStop(1, '#2a0e24');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    var ay = x.createRadialGradient(w * 0.87, h * 0.085, 0, w * 0.87, h * 0.085, w * 0.3); ay.addColorStop(0, 'rgba(255,236,190,0.22)'); ay.addColorStop(1, 'rgba(255,236,190,0)');
    x.fillStyle = ay; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,240,210,0.9)'; x.beginPath(); x.arc(w * 0.87, h * 0.085, w * 0.055, 0, Math.PI * 2); x.fill();
    x.save(); x.globalAlpha = 0.07; x.strokeStyle = '#fff'; x.lineWidth = 3;
    for (var i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-100 + i * 150, h); x.lineTo(300 + i * 150, h * 0.55); x.stroke(); }
    x.restore();
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#f5c96a'; x.font = '900 46px "NE Display", NE, sans-serif';
    if ('letterSpacing' in x) x.letterSpacing = '12px';
    x.fillText('NINJA ENGLISH', w / 2 + 6, 120);
    if ('letterSpacing' in x) x.letterSpacing = '6px';
    x.fillStyle = '#7fd8ff'; x.font = '800 40px NE, sans-serif'; x.fillText('GÜNÜN CÜMLESİ #' + v.no, w / 2 + 3, 196);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    var p = v.gun.split('-'); x.fillStyle = 'rgba(255,255,255,0.55)'; x.font = '800 32px NE, sans-serif'; x.fillText(+p[2] + ' ' + AY_ADLARI[+p[1] - 1] + ' ' + p[0], w / 2, 248);
    // oyuncunun ninjası
    var pc = document.createElement('canvas'); pc.width = pc.height = 300;
    try { portreCiz(pc, oyuncuRenk(), kusakBilgi().renk, oyuncuKz()); } catch (e) { }
    x.save(); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 40; x.drawImage(pc, w / 2 - 150, 290, 300, 300); x.restore();
    // kareler
    var ks = 150, ara = 24, x0 = (w - (ks * 5 + ara * 4)) / 2, y0 = 650;
    v.notlar.forEach(function (n, i) {
      var kx = x0 + i * (ks + ara);
      x.save(); x.shadowColor = GC_RENK[n]; x.shadowBlur = n === 0 ? 34 : 14;
      x.fillStyle = GC_RENK[n]; yuvarlakDortgen(x, kx, y0, ks, ks, 26); x.fill(); x.restore();
      x.fillStyle = 'rgba(255,255,255,0.18)'; yuvarlakDortgen(x, kx, y0, ks, ks * 0.42, 26); x.fill();
      x.fillStyle = n === 3 ? '#fff' : '#14112a'; x.font = '900 50px "NE Display", NE, sans-serif'; x.fillText(GC_SEV[i], kx + ks / 2, y0 + ks / 2 + 18);
    });
    x.fillStyle = '#fff'; x.font = '900 78px "NE Display", NE, sans-serif';
    x.fillText(v.kusursuz === 5 ? 'KUSURSUZ!' : v.kusursuz + '/5 KUSURSUZ', w / 2, 930);
    var alt = v.sure + ' saniye' + (v.seri >= 2 ? '   ·   ' + v.seri + ' günlük seri' : '');
    x.fillStyle = 'rgba(255,255,255,0.75)'; x.font = '800 36px NE, sans-serif'; x.fillText(alt, w / 2, 996);
    if (v.seri >= 2) {
      var tw = x.measureText(alt).width, fx2 = w / 2 + tw / 2 - x.measureText(v.seri + ' günlük seri').width - 48;
      var alev = new Path2D('M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 1-6 1-9z');
      x.save(); x.translate(fx2, 958); x.scale(1.7, 1.7); x.fillStyle = '#ff7a2a'; x.fill(alev); x.restore();
    }
    x.fillStyle = '#f5c96a'; x.font = '900 50px "NE Display", NE, sans-serif'; x.fillText('Sen kaçını hatasız kurarsın?', w / 2, 1130);
    x.fillStyle = 'rgba(255,255,255,0.6)'; x.font = '800 32px NE, sans-serif'; x.fillText('Ninja English · İngilizceyi keserek öğren', w / 2, 1196);
    if (UYGULAMA.paylasUrl) { x.fillStyle = 'rgba(127,216,255,0.85)'; x.fillText(UYGULAMA.paylasUrl.replace(/^https?:\/\//, ''), w / 2, 1252); }
  }
  function yuvarlakDortgen(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function kopyala(t) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).catch(function () { kopyalaEski(t); }); return; } } catch (e) { }
    kopyalaEski(t);
  }
  function kopyalaEski(t) { try { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); } catch (e) { } }
  function gcPaylas(v) {
    var metin = gcMetin(v);
    var cnv = document.createElement('canvas'); cnv.width = 1080; cnv.height = 1350; gcKartCiz(cnv, v);
    var Sh = Yerel.eklenti('Share'), Fs = Yerel.eklenti('Filesystem');
    if (Sh && Sh.share) {
      var metinle = function () { try { Sh.share({ title: 'Günün Cümlesi #' + v.no, text: metin, dialogTitle: 'Sonucunu paylaş' }); } catch (e) { } };
      if (!Fs || !Fs.writeFile) { metinle(); return; }
      try {
        Fs.writeFile({ path: 'gunun-cumlesi-' + v.no + '.png', data: cnv.toDataURL('image/png').split(',')[1], directory: 'CACHE' }).then(function (r) {
          Sh.share({ title: 'Günün Cümlesi #' + v.no, text: metin, files: [r.uri], dialogTitle: 'Sonucunu paylaş' }).catch(function () { });
        }, metinle);
      } catch (e) { metinle(); }
      return;
    }
    // tarayıcı: Web Share (dosyayla), olmazsa metni kopyala ve görseli indir
    cnv.toBlob(function (blob) {
      var dosya = null; try { dosya = new File([blob], 'gunun-cumlesi-' + v.no + '.png', { type: 'image/png' }); } catch (e) { }
      if (dosya && navigator.canShare && navigator.canShare({ files: [dosya] })) { navigator.share({ files: [dosya], text: metin }).catch(function () { }); return; }
      if (navigator.share) { navigator.share({ text: metin }).catch(function () { }); return; }
      kopyala(metin);
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'gunun-cumlesi-' + v.no + '.png'; document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); }, 500);
      bilgiNotu('Sonuç metni kopyalandı, görsel kart indirildi.');
    }, 'image/png');
  }
  // sonuç penceresi: kart önizleme + paylaş (ana sayfadaki karttan da açılır)
  function gcPencere(v) {
    v = v || gcVeri(); if (!v) return;
    $('seri-ic').innerHTML = '<div class="gc-onizle"><canvas id="gc-onizle" width="1080" height="1350"></canvas></div>' +
      '<p class="aciklama soluk" style="margin:10px 0 0">Cümleler gizli kalır; arkadaşların aynı 5 cümleyi kendisi kurar.</p>';
    $('seri-dip').innerHTML = '<button class="btn d parla" id="gc-paylas">Paylaş</button><div class="satirlar"><button class="btn ikincil" id="gc-kopyala">Metni kopyala</button><button class="btn ikincil" id="gc-kapat">Kapat</button></div>';
    $('perde-seri').className = 'perde acik';
    gcKartCiz($('gc-onizle'), v);
    $('gc-paylas').onclick = function () { gcPaylas(v); };
    $('gc-kopyala').onclick = function () { kopyala(gcMetin(v)); bilgiNotu('Kopyalandı. WhatsApp\'a, gruba, nereye istersen yapıştır.'); };
    $('gc-kapat').onclick = function () { $('perde-seri').className = 'perde'; haritaAc(); };
  }
  function gcKartYaz() {
    var b = $('gc-btn'); if (!b) return;
    b.style.display = kayit.rehber ? 'flex' : 'none'; if (!kayit.rehber) return;
    var G = gcDurum(), v = G && G.bitti ? gcVeri(G) : null, kut = $('gc-kutular').children;
    for (var i = 0; i < kut.length; i++) kut[i].style.background = v ? GC_RENK[v.notlar[i]] : '';
    $('gc-etiket').textContent = 'GÜNÜN CÜMLESİ #' + gcNo();
    if (v) {
      var kal = new Date(); kal.setHours(24, 0, 0, 0); var dk = Math.max(1, Math.round((kal - Date.now()) / 60000));
      $('gc-ad').textContent = (v.kusursuz === 5 ? 'Kusursuz! ' : v.kusursuz + '/5 kusursuz · ') + v.sure + ' sn';
      $('gc-alt').textContent = 'Yenisi ' + (dk >= 60 ? Math.floor(dk / 60) + ' sa ' + (dk % 60) + ' dk' : dk + ' dk') + ' sonra';
      $('gc-git').textContent = 'PAYLAŞ'; b.className = 'gunluk-kart gc-kart bitti';
    } else {
      $('gc-ad').textContent = 'Herkese aynı 5 cümle';
      $('gc-alt').textContent = 'A1’den C1’e · tek hakkın var';
      $('gc-git').textContent = 'BAŞLA'; b.className = 'gunluk-kart gc-kart';
    }
  }

  /* ================================================================ rakip kişilikleri: İngilizce laf sokma + Türkçesi */
  // Her rakibin bir huyu var. Düello başında İngilizce laf atar (cihazın sesiyle, huyuna göre tonla okunur),
  // maçta canı azalınca ya da sen sıkışınca tepki verir, sonuç ekranında son sözü söyler.
  // Cümleler kısa ve seviyeye uygun: A1–A2 rakipleri yalnız kolay cümleler kurar. Böylece laf sokma da ders olur.
  var HUYLAR = {
    kibirli: { ad: 'Kibirli', ses: { hiz: 0.86, ton: 0.75 },
      giris: [["You are too slow for me.", "Bana göre fazla yavaşsın."], ["I never lose. Never!", "Ben asla kaybetmem. Asla!"], ["Go home, little ninja.", "Evine dön, küçük ninja."], ["Is this your best? Really?", "En iyin bu mu? Cidden mi?"]],
      girisZor: [["I have defeated a hundred ninjas better than you.", "Senden iyi yüz ninjayı yendim."], ["Your English is weaker than your sword.", "İngilizcen kılıcından bile zayıf."], ["Kneel now, and I might forgive you.", "Şimdi diz çök, belki seni affederim."]],
      dusuk: [["Impossible! How?", "İmkânsız! Nasıl?"], ["This is just luck!", "Bu sadece şans!"]],
      ustun: [["Is that all you have?", "Elindeki bu kadar mı?"], ["I told you. I never lose.", "Söylemiştim. Ben kaybetmem."]],
      yenildi: [["This... this is not over!", "Bu... bu daha bitmedi!"], ["Fine. You won. This time.", "Peki. Kazandın. Bu seferlik."]],
      yendi: [["As I said: too slow.", "Dediğim gibi: fazla yavaş."], ["Come back when you are ready.", "Hazır olunca gel."]],
      kil: [["Close? No. I was only playing with you.", "Yakın mı? Hayır. Sadece seninle oynuyordum."]],
      rovans: [["Again? You never learn.", "Yine mi? Hiç ders almıyorsun."]] },
    sinsi: { ad: 'Sinsi', ses: { hiz: 0.82, ton: 0.7 },
      giris: [["Shh... I am already behind you.", "Şşş... Çoktan arkandayım."], ["Watch the words. They lie.", "Kelimelere dikkat et. Yalan söylerler."], ["One wrong word, and you are mine.", "Tek yanlış kelime, ve benimsin."]],
      girisZor: [["Every word you trust will betray you.", "Güvendiğin her kelime sana ihanet edecek."], ["I have hidden a trap in every sentence.", "Her cümleye bir tuzak sakladım."]],
      dusuk: [["You saw my trick? How?", "Hilemi gördün mü? Nasıl?"], ["Time to disappear...", "Kaybolma vakti..."]],
      ustun: [["Hehe... Did you see that coming?", "Hehe... Bunu bekliyor muydun?"], ["Another trap. Another fall.", "Bir tuzak daha. Bir düşüş daha."]],
      yenildi: [["Clever. Very clever.", "Akıllıca. Çok akıllıca."], ["Next time, you will not see me.", "Bir dahaki sefere beni göremeyeceksin."]],
      yendi: [["The words fooled you. Hehe.", "Kelimeler seni kandırdı. Hehe."]],
      kil: [["Phew... one more word and I was gone.", "Of... bir kelime daha, gitmiştim."]],
      rovans: [["Back for more tricks?", "Yine hile mi istiyorsun?"]] },
    neseli: { ad: 'Neşeli', ses: { hiz: 1.02, ton: 1.35 },
      giris: [["Hi! Let's have some fun!", "Selam! Hadi biraz eğlenelim!"], ["I love this game! Do you?", "Bu oyuna bayılıyorum! Ya sen?"], ["Ready? I am super ready!", "Hazır mısın? Ben süper hazırım!"]],
      girisZor: [["Let's make this the best duel of the day!", "Hadi bunu günün en iyi düellosu yapalım!"], ["Winning is nice, but laughing is better!", "Kazanmak güzel ama gülmek daha güzel!"]],
      dusuk: [["Whoa! You are really good!", "Vay! Gerçekten iyisin!"], ["Okay, okay, now I am scared!", "Tamam, tamam, artık korkuyorum!"]],
      ustun: [["Oops! Sorry, not sorry!", "Hop! Pardon... aslında pek değil!"], ["Hehe, are you okay?", "Hehe, iyi misin?"]],
      yenildi: [["That was so cool! Again sometime?", "Çok havalıydı! Bir ara yine?"], ["You win! High five!", "Sen kazandın! Çak bir beşlik!"]],
      yendi: [["Good game! That was fun!", "İyi oyundu! Çok eğlenceliydi!"]],
      kil: [["Whoa, that was SO close! Again?", "Vay, kıl payıydı! Bir daha?"]],
      rovans: [["Yay, round two!", "Yaşasın, ikinci raunt!"]] },
    bilge: { ad: 'Bilge', ses: { hiz: 0.78, ton: 0.72 },
      giris: [["Breathe. Then strike.", "Nefes al. Sonra vur."], ["A calm mind finds the right word.", "Sakin zihin doğru kelimeyi bulur."], ["Show me what you have learned.", "Bana ne öğrendiğini göster."]],
      girisZor: [["The sword follows the mind. Is your mind ready?", "Kılıç zihni izler. Zihnin hazır mı?"], ["Words are like water. Do not fight them; flow with them.", "Kelimeler su gibidir. Onlarla savaşma, onlarla ak."]],
      dusuk: [["Good. You are learning.", "Güzel. Öğreniyorsun."], ["Your mind is clear today.", "Bugün zihnin berrak."]],
      ustun: [["Too fast. Slow down and think.", "Fazla hızlısın. Yavaşla ve düşün."], ["Haste brings mistakes.", "Acele hata getirir."]],
      yenildi: [["The student becomes the master.", "Öğrenci usta olur."], ["Well done. Keep walking this path.", "Aferin. Bu yolda yürümeye devam et."]],
      yendi: [["Fall seven times, stand up eight.", "Yedi kez düş, sekiz kez kalk."]],
      kil: [["One more step. Only one.", "Bir adım daha. Sadece bir."]],
      rovans: [["Again. Good. That is how we grow.", "Yine. Güzel. Böyle büyürüz."]] },
    ofkeli: { ad: 'Öfkeli', ses: { hiz: 1.08, ton: 0.85 },
      giris: [["Fight me! Now!", "Dövüş benimle! Hemen!"], ["I am angry, and you are next!", "Öfkeliyim ve sıradaki sensin!"], ["No talking! Just fight!", "Konuşmak yok! Sadece dövüş!"]],
      girisZor: [["I will cut every word you know!", "Bildiğin her kelimeyi keseceğim!"], ["My blade has been waiting for you all day!", "Kılıcım bütün gün seni bekledi!"]],
      dusuk: [["Argh! Stand still!", "Ahh! Kıpırdama!"], ["You make me so angry!", "Beni çok sinirlendiriyorsun!"]],
      ustun: [["Ha! Feel that?", "Ha! Hissettin mi?"], ["Fall down already!", "Artık düş şuna!"]],
      yenildi: [["Grr... I will train harder!", "Grr... Daha sıkı çalışacağım!"], ["Not fair! Again!", "Hiç adil değil! Bir daha!"]],
      yendi: [["Ha! I won! I WON!", "Ha! Kazandım! KAZANDIM!"]],
      kil: [["That was too close! I hate that!", "Bu fazla yakındı! Nefret ediyorum!"]],
      rovans: [["Good! I wanted this!", "Güzel! Bunu istiyordum!"]] },
    onurlu: { ad: 'Onurlu', ses: { hiz: 0.86, ton: 0.85 },
      giris: [["I bow to you. Now, we fight.", "Önünde eğiliyorum. Şimdi dövüşelim."], ["Let our swords speak.", "Bırak kılıçlarımız konuşsun."], ["A fair duel. Give me your best.", "Adil bir düello. En iyini göster."]],
      girisZor: [["May the better student of English win.", "İngilizceyi daha iyi bilen kazansın."], ["I respect you too much to go easy on you.", "Sana kolaylık gösteremeyecek kadar saygı duyuyorum."]],
      dusuk: [["A strong strike. I respect it.", "Güçlü bir vuruş. Saygı duyuyorum."], ["You fight with honor.", "Onurlu dövüşüyorsun."]],
      ustun: [["Stand up. This is not over.", "Kalk. Bu daha bitmedi."], ["Focus, warrior.", "Odaklan, savaşçı."]],
      yenildi: [["I accept defeat. You earned it.", "Yenilgiyi kabul ediyorum. Bunu hak ettin."], ["Your sword is honest. So is your English.", "Kılıcın dürüst. İngilizcen de öyle."]],
      yendi: [["You fought well. Train, and return.", "İyi dövüştün. Çalış ve geri dön."]],
      kil: [["You almost had me. I will not forget it.", "Az kalsın beni yeniyordun. Bunu unutmayacağım."]],
      rovans: [["A second duel. With honor.", "İkinci düello. Onurla."]] },
    gergin: { ad: 'Gergin', ses: { hiz: 1.05, ton: 1.45 },
      giris: [["P-please be gentle...", "L-lütfen nazik ol..."], ["I am not scared! ...Maybe a little.", "Korkmuyorum! ...Belki biraz."], ["Um... can we be friends instead?", "Şey... onun yerine arkadaş olsak?"]],
      girisZor: [["I studied all night for this. I think.", "Bunun için bütün gece çalıştım. Galiba."], ["My hands are shaking, but my sword is not!", "Ellerim titriyor ama kılıcım titremiyor!"]],
      dusuk: [["Help! Somebody help me!", "İmdat! Biri yardım etsin!"], ["Okay, I give up... no, wait!", "Tamam, pes ediyorum... hayır, dur!"]],
      ustun: [["Wait... am I winning?", "Dur... kazanıyor muyum?"], ["Sorry! Sorry! Did that hurt?", "Pardon! Pardon! Acıdı mı?"]],
      yenildi: [["I knew it... You are amazing.", "Biliyordum... Harikasın."], ["Can you teach me some English?", "Bana biraz İngilizce öğretir misin?"]],
      yendi: [["I... I won? Really?!", "Ben... kazandım mı? Gerçekten mi?!"]],
      kil: [["My heart! That was too close!", "Kalbim! Bu çok yakındı!"]],
      rovans: [["Oh no, not again!", "Eyvah, yine mi!"]] },
    // hikâyenin generalleri: Suskun'a hizmet eder, parşömen parçasını korur
    general: { ad: 'Suskun\'un generali', ses: { hiz: 0.84, ton: 0.68 },
      giris: [["You want the scroll piece? Take it from me!", "Parşömen parçasını mı istiyorsun? Gel benden al!"], ["Lord Suskun will be pleased when you fall.", "Sen düşünce Lord Suskun memnun olacak."], ["Silence is coming. Your words cannot stop it.", "Sessizlik geliyor. Kelimelerin onu durduramaz."]],
      tekrar: [["You took my piece once. Not again!", "Parçamı bir kez aldın. Bir daha olmaz!"], ["Back again? The silence remembers you.", "Yine mi geldin? Sessizlik seni hatırlıyor."]],
      dusuk: [["No! The piece... it is glowing!", "Hayır! Parça... parlıyor!"], ["Your words are too loud!", "Kelimelerin fazla gür!"]],
      ustun: [["Your words are fading. I can hear it.", "Kelimelerin sönüyor. Duyabiliyorum."]],
      yenildi: [["Suskun will hear about this...", "Suskun bunu duyacak..."]],
      yendi: [["The scroll stays with me. Go back to your master.", "Parşömen bende kalıyor. Ustana dön."]],
      kil: [["The piece almost slipped away...", "Parça neredeyse elimden kayıyordu..."]],
      rovans: [["You again? The silence grows stronger.", "Yine mi sen? Sessizlik güçleniyor."]] },
    suskun: { ad: 'Son düşman', ses: { hiz: 0.74, ton: 0.5 },
      giris: [["Words... I will eat them all.", "Kelimeler... Hepsini yiyeceğim."], ["Six pieces. One scroll. One last word.", "Altı parça. Tek parşömen. Son bir kelime."]],
      dusuk: [["No! My silence is breaking!", "Hayır! Sessizliğim kırılıyor!"]],
      ustun: [["Quiet... so quiet. Just the way I like it.", "Sessiz... çok sessiz. Tam sevdiğim gibi."]],
      yenildi: [["The words... they are coming back...", "Kelimeler... geri dönüyorlar..."]],
      yendi: [["Silence wins. As always.", "Sessizlik kazanır. Her zamanki gibi."]],
      kil: [["You were close... but silence is patient.", "Yaklaştın... ama sessizlik sabırlıdır."]],
      rovans: [["Again? Every word you lose is mine.", "Yine mi? Kaybettiğin her kelime benim."]] },
    haydut: { ad: 'Açgözlü', ses: { hiz: 1, ton: 0.9 },
      giris: [["Your gold or your life! Well... your gold.", "Ya altının ya canın! Yani... altının."], ["Nice gold. It will look better in my pocket.", "Güzel altın. Benim cebimde daha güzel durur."], ["I smell gold... and fear.", "Altın kokusu alıyorum... bir de korku."]],
      dusuk: [["Wait! Let's talk about this!", "Dur! Bunu konuşalım!"]],
      ustun: [["Easy money!", "Kolay para!"]],
      yenildi: [["My gold! Nooo!", "Altınım! Hayııır!"]],
      yendi: [["Thanks for the gold, friend!", "Altın için sağ ol, dostum!"]],
      kil: [["Phew! My gold almost ran away!", "Of! Altınım az kalsın kaçıyordu!"]],
      rovans: [["Want to lose more gold?", "Daha çok altın mı kaybetmek istiyorsun?"]] },
    hoca: { ad: 'Sabırlı', ses: { hiz: 0.82, ton: 0.8 },
      giris: [["Today we remember what we forgot.", "Bugün unuttuklarımızı hatırlıyoruz."], ["Slow and steady wins the race.", "Yavaş ve emin olan kazanır."]],
      yenildi: [["Your memory is a sharp sword now.", "Hafızan artık keskin bir kılıç."]],
      yendi: [["Fall seven times, stand up eight.", "Yedi kez düş, sekiz kez kalk."]],
      rovans: [["Again. Good.", "Yine. Güzel."]] },
    hiz: { ad: 'Şimşek hızlı', ses: { hiz: 1.15, ton: 1.1 },
      giris: [["Sixty seconds. Blink and you lose!", "Altmış saniye. Göz kırparsan kaybedersin!"], ["Fast hands, fast words. Go!", "Hızlı eller, hızlı kelimeler. Başla!"]],
      rovans: [["Faster this time!", "Bu sefer daha hızlı!"]] }
  };
  var HUY_SIRA = ['kibirli', 'sinsi', 'neseli', 'bilge', 'ofkeli', 'onurlu', 'gergin'];
  // haritadaki sıradaki hedef: genel yolda açık ama henüz yenilmemiş ilk rakip (hatırlatmadaki laf bu rakipten gelir)
  function sonrakiHedef() {
    for (var i = 0; i < HIKAYE_SEV.length; i++) {
      var l = seviyeRakipleri(HIKAYE_SEV[i]);
      for (var j = 0; j < l.length; j++) if (rakipAcikMi(l[j]) && !(kayit.yildiz[l[j].id] > 0)) return l[j];
    }
    return null;
  }
  function huyBul(r) {
    if (!r) return null;
    if (r.final) return 'suskun';
    if (r.usta === 2 && BOLUM[r.lvl]) return 'general';
    if (r.id === 'haydut' || r.id === 'arena') return 'haydut';
    if (r.id === 'sensei') return 'hoca';
    if (r.id === 'hiz') return 'hiz';
    if (r.id === 'gunun') return 'bilge';
    if (r.id === 'A1-1') return 'neseli';          // ilk rakip dostça olsun
    if (r.title === 'Çırak') return 'gergin';
    var h = tohumla(String(r.id) + '|' + r.name);
    // bölge ustaları güçlü huylardan biri olur; neşeli ya da gergin usta olmaz
    if (r.usta) return ['kibirli', 'onurlu', 'ofkeli', 'sinsi', 'bilge'][h % 5];
    return HUY_SIRA[h % HUY_SIRA.length];
  }
  var lafSon = {};
  function lafSec(r, tur, huy) {
    var hk = huy || huyBul(r), h = HUYLAR[hk]; if (!h) return null;
    var havuz = h[tur] || [];
    if (tur === 'giris') {
      if (hk === 'general' && parcaVar(r.lvl)) havuz = h.tekrar;
      else if (h.girisZor && ['A1', 'A2'].indexOf(r.lvl) < 0) havuz = h.girisZor.concat(h.girisZor, havuz);   // üst seviyede zor cümleler ağır basar
    }
    if (tur === 'kil' && !havuz.length) havuz = h.yendi || [];
    if (!havuz.length) return null;
    var aday = havuz.filter(function (x) { return x[0] !== lafSon[hk + tur]; });
    if (!aday.length) aday = havuz;
    var l = aday[Math.floor(Math.random() * aday.length)];
    lafSon[hk + tur] = l[0];
    return { en: l[0], tr: l[1], huy: hk, ses: h.ses };
  }
  // konuşma balonu: rakibin başının solunda, kelime alanının altında; dokunuşu engellemez
  var lafT = 0;
  function lafGoster(tur, o) {
    o = o || {};
    if (!D || !D.huy || !rakip) return null;
    var l = lafSec(D.r, tur, D.huy); if (!l) return null;
    var el = $('laf');
    el.innerHTML = '<b lang="en">' + kacis(l.en) + '</b><span>' + kacis(l.tr) + '</span>';
    var bs = rakip.basN();
    var sag = Math.round(clamp(W - (bs.x - 20), 8, W * 0.5));
    el.style.right = sag + 'px';
    el.style.maxWidth = Math.round(Math.min(W - sag - 10, 290)) + 'px';
    el.style.top = Math.round(clamp(bs.y - 4, L.ust + 40, H - 60)) + 'px';
    el.style.setProperty('--laf-renk', D.r.color);
    el.className = ''; void el.offsetWidth; el.className = 'acik ' + l.huy;
    clearTimeout(lafT); lafT = setTimeout(lafGizle, (o.sure || 2.2) * 1000);
    if (o.sesli) Konus.soyle(l.en, l.ses);
    return l;
  }
  function lafGizle(hemen) {
    clearTimeout(lafT);
    var el = $('laf'); if (!el) return;
    if (hemen) { el.className = ''; return; }
    if (el.className.indexOf('acik') >= 0) { el.className = 'cik ' + el.className.replace('acik', ''); lafT = setTimeout(function () { el.className = ''; }, 260); }
  }
  // maç içi tepki: her düelloda en çok bir kez "canım azaldı" ve bir kez "sen sıkıştın"
  function lafTepki(tur) {
    if (!D || !D.huy || D.mod === 'bitti' || D.takim || D.sonsuz || D.hiz || D.antrenman || D.gc) return;
    var an = 'laf_' + tur; if (D[an]) return; D[an] = true;
    sonra(0.55, function () { if (D && D.mod !== 'bitti' && D.rakipCan > 0 && D.senCan > 0) lafGoster(tur, { sure: 1.9 }); });
  }

  function duelloBaslat(r, sec) {
    sec = sec || {};
    // zorunlu altın düellosu bekliyorsa önce o yapılır
    if (kayit.altinD && kayit.altinD.bekleyen && !sec.altin) { altinMeydanOkuma(); return; }
    // hikâye: generalle ilk karşılaşmadan önce kısa sahne
    if (r.usta === 2 && BOLUM[r.lvl] && !r.final && !sec.hikayeGecti && !sec.rovans && !hikaye().gorulen[r.lvl + '-gen']) { generalOnce(r, function () { sec.hikayeGecti = true; duelloBaslat(r, sec); }); return; }
    temaAyarla(rakipTema(r));
    kameraSifirla(10);
    clearTimeout(haritaAc.gT); $('perde-giris').className = 'perde'; $('perde-dukkan').className = 'perde';
    var ayar = rakipAyar(r);
    var normal = !sec.antrenman && !sec.hiz && !sec.sonsuz && !sec.altin && !sec.takim && !sec.gc;
    var ilk = !kayit.rehber && normal && !r.gunluk && !r.kelime;
    var can = ilk ? Math.min(ayar.can, 90) : ayar.can;
    if (r.gunluk) can += 20;
    if (sec.sonsuz) can = 70;
    // usta desteği: aynı rakibe 2 kez üst üste yenilince rakip %15 yorgun gelir (oyuncu bıkıp bırakmasın)
    var destek = normal && !r.kelime && (kayit.yenilgiSeri || {})[r.id] >= 2;
    if (destek) can = Math.round(can * 0.85);
    D = {
      r: r, ayar: ayar, ilk: ilk, senCan: 100, rakipCan: can, rakipMax: can,
      tur: 0, mod: 'giris', karolar: [], kombo: 0, enKombo: 0, kesilebilir: false, durdu: false,
      istat: { dogru: 0, yanlis: 0, kusursuz: 0, savOk: 0, savTop: 0, kacan: 0, cumle: 0 },
      ogrenilen: [], hatalar: [], kullanilan: {}, kullanilanHata: {}, tekrarKullanilan: {}, savunmaSay: 0,
      son: 'savunma', gunluk: !!r.gunluk, hizKat: 1, seriKalan: 0,
      antrenman: sec.antrenman ? { kuyruk: sec.antrenman, i: 0, hatirlanan: 0 } : null,
      hiz: sec.hiz ? { kalan: sec.hiz, sure: sec.hiz, skor: 0 } : null,
      sonsuz: sec.sonsuz ? { sayi: 0 } : null, kelime: null,
      altin: sec.altin ? { bahis: sec.altin, zorunlu: !!sec.zorunlu, arena: !!sec.arena } : null, takim: sec.takim || null,
      vurusSay: {}, sonVurus: null, ofke: false, destek: destek, rovans: !!sec.rovans, dirildi: false,
      huy: sec.takim || sec.sonsuz ? null : huyBul(r),
      gc: sec.gc ? { liste: sec.gc, i: 0, sonuc: [], sure: 0 } : null
    };
    lafGizle(true);
    D.ozellik = D.sonsuz || r.kelime || D.takim || D.gc ? {} : D.altin ? { bomba: true, sira: true } : (ayar.boss || r.gunluk) ? { bomba: true, sira: true, seri: true } : (normal && r.n >= 4) ? { bomba: true } : {};
    if (D.antrenman) { D.rakipMax = D.rakipCan = D.antrenman.kuyruk.length; }
    if (D.gc) { D.rakipMax = D.rakipCan = D.gc.liste.length; }
    if (D.takim) { D.rakipMax = D.rakipCan = takimCarpan().rakipCan; }
    if (r.kelime) {
      // kelime dojosu: can çubuğu kuyruktaki maddelerin toplam hasarı; hatalı kelime yeniden kuyruğa girer
      var kk = kelimeKuyruk(paketBul(r.id)), top = 0;
      kk.kuyruk.forEach(function (it) { top += it.hasar; });
      D.kelime = { kuyruk: kk.kuyruk, i: 0, yeni: kk.yeni, yeniSet: {}, dogru: {}, hatali: {}, gorulen: [], ogrenilen: [], kalan: top };
      D.rakipMax = D.rakipCan = top;
    }
    zamanlayicilar = []; parcalar = []; parcaciklar = []; yazilar = []; dalgalar = []; ucanlar = []; fx = []; klonlar = []; etkiKare = 0; karartma.a = karartma.h = 0;
    $('ofke-cerceve').className = '';
    sen = D.takim ? takimSenNinja(D.takim.biz[0]) : oyuncuNinja(); rakip = new Ninja(-1, r.color); rakip.kz = rakipKz(r);
    rakip.izRenk = [hexRgb(r.color).join(','), hexRgb(acik(r.color, 0.5)).join(',')];
    rakip.boyKat = ayar.boss ? 1.08 : 1;
    sen.x = L.senX; rakip.x = L.rakipX; sen.ox = -W * 0.45; rakip.ox = W * 0.45;
    rakipRenkAyarla(r);
    $('tur').textContent = 'VS';
    if (D.takim) portreCiz($('portre-sen'), D.takim.biz[0].renk, kusakBilgi().renk, D.takim.biz[0].kz);
    else portreCiz($('portre-sen'), oyuncuRenk(), kusakBilgi().renk, oyuncuKz());
    $('sen-ad').textContent = D.takim ? D.takim.biz[0].ad : 'Sen';
    takimSkorYaz();
    ekranGoster(null);
    hudGoster(true);
    $('tr').textContent = r.world + ' · ' + r.rule;
    $('yuvalar').innerHTML = ''; $('duzeltme').style.display = 'none'; $('sure').style.display = 'none';
    modYaz(D.gc ? 'Günün Cümlesi' : D.antrenman ? 'Antrenman' : D.hiz ? 'Hız' : D.sonsuz ? 'Sonsuz Yol' : D.altin ? 'Altın' : D.takim ? 'Takım' : r.gunluk ? 'Günlük' : r.kelime ? 'Kelime' : 'Düello', r.name + (r.title ? ' · ' + r.title : ''), false);
    canCiz();
    Ses.muzik('duello'); Ses.yogunluk(0, true);
    if (normal) { kayit.istat.duello++; kaydet(); }
    // giriş: VS ekranı, sonra iki ninja da atılarak gelir
    D.vsBekle = true;
    vsGoster(r, D.altin ? (D.altin.arena ? 'ALTIN ARENASI · ' : 'ALTIN DÜELLOSU · ') + D.altin.bahis + ' ALTIN' : D.takim ? 'TAKIM SAVAŞI · 1. TUR · YAPAY ZEKÂ KLANI' : D.gc ? 'GÜNÜN CÜMLESİ · #' + gcNo() + ' · HERKESE AYNI' : r.usta === 2 ? 'SEVİYE USTASI' : ayar.boss ? 'USTA DÜELLOSU' : r.gunluk ? 'GÜNLÜK DÜELLO' : D.hiz ? 'HIZ DÜELLOSU · 60 SANİYE' : D.sonsuz ? 'SONSUZ YOL' : D.antrenman ? 'ANTRENMAN · ' + D.antrenman.kuyruk.length + ' TEKRAR' : D.kelime ? (D.kelime.yeni.length ? 'KELİME DOJOSU · ' + D.kelime.yeni.length + ' YENİ KELİME' : 'KELİME DOJOSU · TEKRAR') : false);
    Ses.cal('gong', { ses: 0.9, gecikme: 0.25 });
    // rövanşta giriş kısalır: oyuncu hemen kılıca dönsün
    var hz = sec.rovans ? 0.55 : 0;
    // rakip yere iner inmez laf atar; balon okunabilsin diye giriş biraz uzar
    var lafEk = D.huy ? 0.7 : 0;
    sonra(1.45 - hz, girisAtil);
    if (D.huy) sonra(1.85 - hz, function () { if (D && D.mod === 'giris') lafGoster(sec.rovans ? 'rovans' : 'giris', { sure: 2.4, sesli: true }); });
    sonra(2.15 - hz + lafEk, function () {
      ilan(sec.rovans ? 'RÖVANŞ!' : 'BAŞLA!', destek ? 'Rakip yorgun · canı %15 az' : tema.ad, sec.rovans ? '#ff8a5a' : '#ffd98a', true);
      Ses.cal('darbe', { ses: 0.5 });
    });
    sonra(2.8 - hz + lafEk, sonrakiTur);
  }
  function rakipRenkAyarla(r) {
    document.documentElement.style.setProperty('--rakip', r.color);
    document.documentElement.style.setProperty('--rakip-a', acik(r.color, 0.4));
    document.documentElement.style.setProperty('--rakip-k', koyu(r.color, 0.65));
    if (D && D.hiz) $('rakip-ad').innerHTML = 'Skor <em id="skor">0</em>';
    else if (D && D.gc) $('rakip-ad').innerHTML = kacis(r.name) + '<em class="gc-hud" id="gc-hud"><i></i><i></i><i></i><i></i><i></i></em>';
    else $('rakip-ad').innerHTML = kacis(r.name) + '<em>' + (D && D.sonsuz ? (D.sonsuz.sayi + 1) + '. rakip' : D && D.antrenman ? 'Hoca' : r.lvl) + '</em>';
    portreCiz($('portre-rakip'), r.color, null, rakipKz(r));
  }
  function girisAtil() {
    if (!D) return;
    D.vsBekle = false;
    sen.izSure = 0.35; rakip.izSure = 0.35;
    sen.oynat([['atil', 0.12], ['atil', 0.25], ['hazir', 0.3]]);
    rakip.oynat([['atil', 0.12], ['atil', 0.25], ['hazir', 0.3]]);
    var s0 = sen.ox, r0 = rakip.ox;
    animasyon(0.32, function (k) { var e = easeOut(k); sen.ox = s0 * (1 - e); rakip.ox = r0 * (1 - e); });
    sonra(0.32, function () { duman(sen.x, L.zemin - 4, 4, 'rgba(120,100,150,'); duman(rakip.x, L.zemin - 4, 4, 'rgba(120,100,150,'); });
    Ses.cal('atilma', { ses: 0.8 });
  }
  // sıradaki tur: normalde hücum ve savunma sırayla; antrenmanda tekrar kuyruğu; hız düellosunda yalnız hücum
  function sonrakiTur() {
    if (!D || D.mod === 'bitti' || D.mod === 'gecis') return;
    if (D.kelime) {
      var kq = D.kelime;
      if (kq.i >= kq.kuyruk.length) { D.rakipCan = 0; canCiz(); duelloBitti(true); return; }
      var it = kq.kuyruk[kq.i++];
      $('tur').textContent = kq.i + '/' + kq.kuyruk.length;
      if (it.tip === 'tanis') { tanisBaslat(it); return; }
      if (it.tip === 'savunma') {
        var km = kelimeSavunmaMaddesi();
        if (!km) { kq.kalan = Math.max(0, kq.kalan - it.hasar); D.rakipCan = kq.kalan; canCiz(); sonrakiTur(); return; }
        km.hasar = it.hasar; D.zorunluSav = km; savunmaBaslat(); return;
      }
      kelimeTestBaslat(it);
      return;
    }
    if (D.antrenman) {
      var a = D.antrenman;
      D.rakipCan = a.kuyruk.length - a.i; canCiz();
      if (a.i >= a.kuyruk.length) { duelloBitti(true); return; }
      var e = a.kuyruk[a.i++];
      if (e.tur === 'kelime') {
        $('tur').textContent = a.i + '/' + a.kuyruk.length;
        var tipA = ['anlam', 'ters', 'anlam'];
        if (Konus.hazir()) tipA.push('dinle');
        if (boslukluMu(e.w)) tipA.push('bosluk');
        kelimeTestBaslat({ tip: secRastgele(tipA), w: e.w, hasar: 0, tekrar: true });
        return;
      }
      if (e.tur === 'cumle') {
        var s = rakipBul(e.r) ? cumleler(e.r)[e.i] : null;
        if (!s) { sonrakiTur(); return; }
        D.zorunluCumle = s; D.zorunluTekrar = e; D.zorunluKaynak = e.r;
        hucumBaslat();
      } else {
        D.zorunluSav = savKopya(e.m); D.zorunluSav.tekrar = e;
        savunmaBaslat();
      }
      return;
    }
    if (D.gc) {
      var gq = D.gc;
      if (gq.i >= gq.liste.length) { duelloBitti(true); return; }
      var ge = gq.liste[gq.i++];
      D.zorunluCumle = ge.s; D.zorunluTekrar = null; D.zorunluKaynak = ge.r;
      hucumBaslat(); return;
    }
    if (D.hiz) { hucumBaslat(); return; }
    if (D.son === 'hucum') savunmaBaslat(); else hucumBaslat();
  }
  function rakipYenildi() {
    if (!D || D.mod === 'bitti' || D.mod === 'gecis') return;
    if (D.sonsuz) sonsuzSonraki(); else if (D.takim) takimTurBitti(true); else duelloBitti(true);
  }
  function sonsuzSonraki() {
    D.mod = 'gecis'; D.kesilebilir = false; D.devamBekle = false;
    ipucu(null); $('sure').style.display = 'none';
    D.sonsuz.sayi++;
    var odak = rakip.J || rakip.eklemler(rakip.poz, rakip.x, 0);
    kamera(1.35, odak.sh.x, odak.sh.y + L.boy * 0.15, 5);
    yavasSure = 0.6; zamanOlcek = 0.35;
    rakip.oynat([['hasar', 0.1], ['yenik', 0.5, true]]);
    var rk0 = rakip.ox; animasyon(0.5, function (k) { rakip.ox = rk0 + 40 * easeOut(k); });
    ilan(D.sonsuz.sayi + '. RAKİP YENİLDİ', '+25 can', '#ffd98a', true);
    Ses.cal('zafer', { ses: 0.55 });
    D.karolar.forEach(function (o) { o.faz = 'git'; o.t = 0; });
    sonra(1.4, function () {
      if (!D || !D.sonsuz) return;
      kameraSifirla(3);
      var k = D.sonsuz.sayi, r = sonsuzRakip(k);
      D.senCan = Math.min(100, D.senCan + 25);
      D.r = r; D.ayar = rakipAyar(r);
      D.hizKat = Math.pow(0.93, k);
      D.ozellik = { bomba: k >= 2, sira: k >= 4, seri: k >= 6 };
      D.rakipMax = D.rakipCan = 70 + k * 8;
      D.kullanilan = {}; D.savunmaSay = 0; D.son = 'savunma'; D.vsBekle = true;
      temaAyarla(rakipTema(r));
      rakip = new Ninja(-1, r.color); rakip.kz = rakipKz(r); rakip.x = L.rakipX; rakip.ox = W * 0.5;
      sen.ox = 0;
      rakipRenkAyarla(r); canCiz();
      vsGoster(r, k >= 2 ? 'SONSUZ YOL · ' + (k + 1) + '. RAKİP' : false, true);
      Ses.cal('gong', { ses: 0.7, gecikme: 0.15 });
      sonra(0.95, function () {
        if (!D) return;
        D.vsBekle = false; D.mod = 'giris';
        rakip.izSure = 0.35; rakip.oynat([['atil', 0.12], ['atil', 0.25], ['hazir', 0.3]]);
        var r0 = rakip.ox; animasyon(0.32, function (q) { rakip.ox = r0 * (1 - easeOut(q)); });
        Ses.cal('atilma', { ses: 0.7 });
      });
      sonra(1.5, function () { ilan('BAŞLA!', tema.ad, '#ffd98a', true); });
      sonra(2.0, sonrakiTur);
    });
  }

  // usta düellosunda (karma) cümleler seviyenin bütün dojolarından gelir
  function havuzKaynagi() {
    if (D.altin || D.takim) {
      // altın düellosu ve takım savaşı: oyuncunun açtığı genel dojolardan karışık
      var ac = acikRakipler().filter(function (r) { return seviyeYol(r.lvl) === 'genel'; });
      return (ac.length ? secRastgele(ac) : C.rivals[0]).id;
    }
    if (!D.r.karma) return D.r.id;
    var l = seviyeRakipleri(D.r.lvl).filter(cumleliMi);
    return l.length ? secRastgele(l).id : D.r.id;
  }
  function kullanildi(s) { return !!D.kullanilan[s.kaynak + ':' + s.i]; }
  function kullan(s) { D.kullanilan[s.kaynak + ':' + s.i] = true; }
  function cumleSec() {
    D.cumleTekrar = null; D.cumleKaynak = D.r.id; D.dinle = false;
    if (D.zorunluCumle) { var z = D.zorunluCumle; D.cumleTekrar = D.zorunluTekrar; D.cumleKaynak = D.zorunluKaynak; D.zorunluCumle = null; return z; }
    if (D.hiz) {
      var hr = secRastgele(acikRakipler()), hh = cumleler(hr.id).filter(function (q) { return q.w.length <= 7; });
      D.cumleKaynak = hr.id;
      return secRastgele(hh.length ? hh : cumleler(hr.id));
    }
    // zamanı gelen tekrar cümleleri düelloya karışır (her 3 cümlede 1)
    if (D.istat.cumle % 3 === 1) {
      var li = seviyeZor(D.r.lvl);
      var hz = srsHazir().filter(function (e) { var rr = e.tur === 'cumle' && rakipBul(e.r); return rr && seviyeZor(rr.lvl) <= li && !D.tekrarKullanilan[e.k]; });
      if (hz.length) {
        var te = hz[0], ts = cumleler(te.r)[te.i];
        if (ts) { D.tekrarKullanilan[te.k] = 1; D.cumleTekrar = te; D.cumleKaynak = te.r; return ts; }
      }
    }
    var kaynak = havuzKaynagi();
    D.cumleKaynak = kaynak;
    var havuz = cumleler(kaynak);
    var gorulen = kayit.gorulen[kaynak] || [];
    var aday = havuz.filter(function (s) { return !kullanildi(s) && gorulen.indexOf(s.i) < 0; });
    if (aday.length < 3) { kayit.gorulen[kaynak] = []; gorulen = []; aday = havuz.filter(function (s) { return !kullanildi(s); }); }
    if (!aday.length) aday = havuz.slice();
    if (D.istat.cumle < 2) { var kisa = aday.filter(function (s) { return s.w.length <= 6; }); if (kisa.length) aday = kisa; }
    var sonIlk = D.sonIlk || [];
    var farkli = aday.filter(function (s) { return sonIlk.indexOf(s.w[0][0].toLowerCase()) < 0 && sonIlk.indexOf(s.w.length > 1 ? s.w[0][0].toLowerCase() + ' ' + s.w[1][0].toLowerCase() : '') < 0; });
    if (farkli.length) aday = farkli;
    var s = secRastgele(aday);
    sonIlk.push(s.w[0][0].toLowerCase()); if (sonIlk.length > 2) sonIlk.shift();
    D.sonIlk = sonIlk;
    kullan(s);
    gorulen.push(s.i); if (gorulen.length > Math.floor(havuz.length * 0.7)) gorulen.shift();
    kayit.gorulen[kaynak] = gorulen;
    // dinle ve kur: arada bir Türkçe gizlenir, İngilizce cümle sesli okunur
    if (!D.ilk && !D.antrenman && !D.sonsuz && Konus.hazir() && D.istat.cumle >= 1 && D.istat.cumle % 4 === 1 && s.w.length <= 12) D.dinle = true;
    return s;
  }

  function hucumBaslat() {
    if (!D || D.mod === 'bitti') return;
    D.tur++; D.mod = 'hucum';
    if (D.antrenman) $('tur').textContent = D.antrenman.i + '/' + D.antrenman.kuyruk.length;
    else if (D.takim) $('tur').textContent = 'TUR ' + (D.takim.tur + 1);
    else if (D.gc) $('tur').textContent = D.gc.i + '/' + D.gc.liste.length;
    else if (!D.hiz) $('tur').textContent = 'TUR ' + D.tur;
    var s = cumleSec();
    D.cumle = s; D.ki = 0; D.cumleHata = 0;
    $('kart').className = '';
    if (D.dinle) {
      modYaz('Dinle', 'Duyduğun cümleyi kelime kelime kur', false, !!D.cumleTekrar);
      $('tr').innerHTML = '<button class="dinle-btn" id="dinle-tekrar">' + hoparlor() + '<span>Dinle ve kur · tekrar dinle</span></button><div class="dinle-tr" id="dinle-tr" style="display:none">' + kacis(s.tr) + '</div>';
      $('dinle-tekrar').onclick = function () { Konus.soyle(s.en, { hiz: 0.78 }); };
      sonra(0.2, function () { Konus.soyle(s.en, { hiz: 0.78 }); });
      // ses gelmezse ya da zorlanırsa Türkçesi ipucu olarak açılır
      sonra(8, function () { if (D && D.cumle === s && D.mod === 'hucum') dinleIpucu(); });
      if (!kayit.dinleRehber) { kayit.dinleRehber = true; kaydet(); ilan('DİNLE VE KUR', 'Türkçe yok · kulağına güven', '#8fd8ff', true); }
    } else {
      if (D.gc) { modYaz(D.gc.liste[D.gc.i - 1].l + ' · ' + D.gc.i + '/' + D.gc.liste.length, 'Doğru kelimeyi kes · herkese aynı cümle', false, false); D.gc.basT = Date.now(); }
      else modYaz('Hücum', 'Doğru kelimeyi kes', false, !!D.cumleTekrar);
      $('tr').textContent = s.tr;
    }
    kartBoyu(D.dinle ? '' : s.tr, s.w.length);
    $('duzeltme').style.display = 'none'; $('sure').style.display = 'none';
    var h = '';
    // boş yuvalar eşit genişlikte: kelimenin uzunluğu ipucu vermesin
    for (var i = 0; i < s.w.length; i++) h += '<span class="yuva' + (i === 0 ? ' simdi' : '') + '"></span>';
    $('yuvalar').innerHTML = h;
    yerlesim();
    D.kesilebilir = true;
    kelimeBaslat();
  }
  function kelimeBaslat() {
    var s = D.cumle, i = D.ki, secenek = karistir(s.w[i].slice());
    if (!D || D.mod !== 'hucum') return;
    D.karolar = D.karolar.filter(function (k) { return !k.olu; });
    var bomba = D.ozellik.bomba && D.istat.cumle >= 1 && Math.random() < 0.42;
    var n = secenek.length + (bomba ? 1 : 0);
    var serit = karistir(n === 4 ? [0.14, 0.38, 0.62, 0.86] : [0.2, 0.5, 0.8]), yuk = karistir(n === 4 ? [0.06, 0.36, 0.64, 0.94] : [0.12, 0.5, 0.88]);
    var bas = Math.min(L.ust + 6, L.alt - 60);
    for (var j = 0; j < n; j++) {
      var k = j < secenek.length ? new Karo(secenek[j], 'tahta') : new Karo('', 'bomba');
      if (j >= secenek.length) k.bomba = true;
      k.dogru = !k.bomba && secenek[j] === s.w[i][0];
      var hx = clamp(W * serit[j] + rnd(-W * 0.04, W * 0.04), k.w / 2 + 10, W - k.w / 2 - 10);
      var hy = bas + k.h / 2 + (L.alt - bas - k.h) * yuk[j];
      k.hx = hx; k.hy = hy;
      k.x = hx + rnd(-40, 40); k.y = H + 50; k.bx = k.x; k.by = k.y;
      k.a = rnd(-0.5, 0.5); k.ha = rnd(-0.08, 0.08);
      k.gecikme = j * 0.11; k.t = -k.gecikme;
      var uzun = Math.max(0, Math.max(s.w[i][0].length, s.w[i][1].length, s.w[i][2].length) - 9) * 0.05;
      k.asili = D.ilk && D.istat.cumle === 0 && i === 0 ? 9999 : D.ayar.asili * D.hizKat + (D.ilk ? 1.2 : 0) + (D.antrenman ? 1 : 0) + (k.bomba ? 0.6 : 0) + (D.dinle ? 0.9 : 0) + (s.kelimeTest ? D.kelimeEk || 0 : 0) + uzun;
      if (D.ipucuKelime === i) k.ipucu = k.dogru ? 1 : 0;
      // kelime dojosunda öğrenilen kelimeler cümlede altın mühürle işaretlenir (doğru ya da yanlış fark etmez, ipucu değil)
      if (!s.kelimeTest && !k.bomba) { var kk2 = k.k.toLowerCase(); if (kayit.kel[kk2] && sozluk()[kk2]) k.rozet = 1; }
      D.karolar.push(k);
    }
    D.ipucuKelime = -1;
    if (D.ilk && D.istat.cumle === 0 && i === 0) sonra(0.8, function () { D.rehberEl = true; ipucu('Doğru kelimeyi parmağınla kes!'); });
    if (!kayit.rozetRehber && !s.kelimeTest && D.karolar.some(function (q) { return q.rozet; })) {
      kayit.rozetRehber = true; kaydet();
      sonra(0.6, function () { ipucu('Altın mühürlü tahtalar kelime dojosunda öğrendiğin kelimeler.'); sonra(3, function () { ipucu(null); }); });
    }
  }
  function yuvaEl(i) { return $('yuvalar').children[i]; }
  function dinleIpucu() { var e = $('dinle-tr'); if (e && e.style.display === 'none') { e.style.display = 'block'; yerlesim(); } }
  // uzun cümlelerde kart küçülür ki tahtalara yer kalsın (özellikle küçük ekranlarda)
  function kartBoyu(tr, n) {
    var kucuk = W < 360 || H < 640;
    $('tr').className = tr && tr.length > (kucuk ? 80 : 110) ? 'cok-uzun' : tr && tr.length > (kucuk ? 50 : 70) ? 'uzun' : '';
    $('yuvalar').className = n > (kucuk ? 7 : 9) ? 'sik' : '';
  }
  function yuvaMerkez(i) {
    var el = yuvaEl(i);
    if (!el) return { x: W / 2, y: L.ust - 30 };
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function karoKesildi(k, aci) {
    if (D.mod === 'tanis') return tanisKes(k, aci);
    if (D.mod === 'hucum') return hucumKes(k, aci);
    if (D.mod === 'savunma') return savunmaKes(k, aci);
    return 'dur';
  }

  function hucumKes(k, aci) {
    k.olu = true;
    if (D.rehberEl) { D.rehberEl = false; ipucu(null); }
    if (k.bomba) { bombaPatlat(k); return 'dur'; }
    if (k.dogru) {
      Ses.cal('kes', { ses: 0.9, hiz: rnd(0.96, 1.06) });
      karoKes(k, aci);
      kivilcim(k.x, k.y, 14, '#ffe9b0');
      isik(k.x, k.y, k.w * 0.9, '#ffe2a0');
      yaprakPatla(k.x, k.y, 5);
      durak = 0.045;
      D.kombo++; D.enKombo = Math.max(D.enKombo, D.kombo); D.istat.dogru++;
      komboYaz(); komboKademe();
      Titresim.vur('hafif');
      gorevIlerle('kelime', 1); gorevIlerle('kombo', D.kombo);
      if (D.ofke) { alev(k.x, k.y, 8, 0.8); kivilcim(k.x, k.y, 8, '#ffcf6a', 600); }
      if (D.hiz) { var puan = 10 * (1 + Math.floor(D.kombo / 5)); D.hiz.skor += puan; skorYaz(); yazi(k.x, k.y - 30, '+' + puan, '#ffe14d', 24, 0.7); }
      // diğer karolar çözülür
      D.karolar.forEach(function (o) { if (!o.olu && o !== k) { o.faz = 'git'; o.t = 0; } });
      var i = D.ki;
      var hedef = yuvaMerkez(i);
      var rozetli = k.rozet;
      kelimeUcur(D.cumle.w[i][0], k.x, k.y, hedef, function () {
        var el = yuvaEl(i); if (el) { el.textContent = D.cumle.w[i][0]; el.className = 'yuva dolu' + (rozetli ? ' rozetli' : '') + (D.cumle.kelimeTest ? ' kt-yuva' : ''); }
        Ses.cal('kelime', { ses: 0.55, hiz: [1, 1.122, 1.335, 1.498, 1.782, 2, 2.245, 2.67, 3][i % 9] });
      });
      if (rozetli) {
        // öğrenilen kelime cümlede doğru kullanıldı: anlamı görünür, zamanı geldiyse hafızada bir kutu ilerler
        var sw = sozluk()[k.k.toLowerCase()];
        if (sw) { yazi(k.x, k.y + 34, sw.en + ' = ' + kisaAnlam(sw.tr), '#ffd98a', 15, 1.3); kelDogru(sw, false); }
      }
      // sen ninja vurur: vuruş stili komboya göre büyür; kritik vuruş şansı, öfke modunda her vuruş güçlü
      var hasar = Math.round(2 + Math.min(D.kombo, 10) * 0.2);
      var kritik = !D.hiz && !D.antrenman && (Math.random() < (D.ofke ? 0.35 : 0.1));
      if (D.ofke) hasar = Math.round(hasar * 1.25);
      if (kritik) hasar = Math.round(hasar * 1.6) + 1;
      if (!D.cumle.kelimeTest) senVurus(false, hasar, null, null, { kritik: kritik });
      D.ki++;
      if (D.ki < D.cumle.w.length) {
        var sonrakiEl = yuvaEl(D.ki); if (sonrakiEl) sonrakiEl.className = 'yuva simdi';
        sonra(0.26, kelimeBaslat);
      } else {
        D.kesilebilir = false;
        sonra(0.42, cumleBitti);
      }
      return 'devam';
    }
    // yanlış
    Ses.cal('yanlis', { ses: 0.9 });
    karoKes(k, aci, 'rgba(255,40,70,0.55)');
    duman(k.x, k.y, 6, 'rgba(90,20,40,');
    kivilcim(k.x, k.y, 8, '#ff6b7d', 360);
    if (D.ofke) ofkeBitir();
    D.kombo = 0; komboYaz();
    D.istat.yanlis++; D.cumleHata++;
    if (D.dinle) dinleIpucu();
    D.hatalar.push({ tur: D.cumle.kelimeTest ? 'kelime' : 'hucum', en: D.cumle.en, tr: D.cumle.tr, dogru: D.cumle.w[D.ki][0], secilen: k.k });
    if (D.cumle.kelimeTest) { if (D.cumleHata === 1) kelimeTestHata(); }
    else hataKaydet(D.cumle.en, D.cumle.tr, D.cumle.w[D.ki][0], k.k);
    var el = yuvaEl(D.ki);
    if (el) {
      el.textContent = k.k; el.className = 'yuva yanlis';
      var ki = D.ki;
      sonra(0.7, function () { var e2 = yuvaEl(ki); if (e2 && D && D.ki === ki) { e2.textContent = ''; e2.className = 'yuva simdi'; } });
    }
    // doğru karo parlar, kalanlar biraz daha havada kalır
    D.karolar.forEach(function (o) { if (!o.olu) { if (o.dogru) o.ipucu = 1; if (o.faz === 'asili' || o.faz === 'cik') o.asili += 1.4; } });
    // rakip shuriken ya da hilal dalgasıyla karşılık verir (antrenmanda hoca saldırmaz)
    if (!D.antrenman) rakipVurus(5, false, Math.random() < 0.6 ? 'shuriken' : 'hilal');
    return 'dur';
  }
  function bombaPatlat(k) {
    Ses.cal('darbe', { ses: 1, hiz: 0.7 }); Ses.cal('yanlis', { ses: 0.6 });
    duman(k.x, k.y, 14, 'rgba(40,20,30,');
    kivilcim(k.x, k.y, 34, '#ffb04a', 700); isik(k.x, k.y, L.boy * 1.1, '#ff7a2a'); halka(k.x, k.y, L.boy * 0.8, '#ffb04a');
    flas = 0.35; flasRenk = '255,90,40'; sarsinti = 12; durak = 0.06;
    D.kombo = 0; komboYaz();
    ilan('BOMBA!', 'Bombayı kesme', '#ff8a4a');
    if (D.hiz) { D.hiz.kalan = Math.max(0, D.hiz.kalan - 4); yazi(W / 2, L.ust + 30, '-4 sn', '#ff6b7d', 26, 0.9); }
    else senHasar(8, true);
  }
  function skorYaz() { var e = $('skor'); if (e && D && D.hiz) e.textContent = D.hiz.skor; }

  /* ================================================================ 0.6 VURUŞ STİLLERİ */
  // Her doğru kelimede ninja bir vuruş yapar. Kombo büyüdükçe vuruşlar da büyür:
  // x1-2 hilal / shuriken · x3-4 dönerek ve havadan vuruşlar · x5+ gölge, şimşek · x8+ ejder, bin kesik · x10 ÖFKE MODU (klon, en güçlüler).
  // Cümle bitince imza vuruşu (oyuncu seçer), rakibin son canında sinematik son vuruş.
  var VURUSLAR = [
    { id: 'hilal', ad: 'Hilal Dalgası', kademe: 1, renk: '#8fd8ff', aciklama: 'Kılıcını savurur, ay biçimli bir ışık dalgası fırlatır.' },
    { id: 'shuriken', ad: 'Shuriken Yelpazesi', kademe: 1, renk: '#d7d9ea', aciklama: 'Bir nefeste üç shuriken; üçü de ayrı yerden vurur.' },
    { id: 'donerek', ad: 'Kasırga Kesiği', kademe: 2, renk: '#9fd8ff', aciklama: 'Dönerek vuruş: ninja fırıl fırıl döner, kılıcı bir kasırgaya dönüşür, dönen bir kılıç diski rakibi üç kez keser.' },
    { id: 'havadan', ad: 'Gök Kesiği', kademe: 2, renk: '#bfe6ff', aciklama: 'Havadan zıplayarak vuruş: takla atarak havalanır, tepeden dev bir hilal indirir. İmza vuruşu olunca gökten dalış yapar, yer çatlar.' },
    { id: 'golge', ad: 'Gölge Atılma', kademe: 3, kusak: 1, fiyat: 300, renk: '#cfe8ff', aciklama: 'Göz açıp kapayıncaya kadar rakibin arkasına geçer. Kılıcını kınına koyar… ve kesik bir an sonra açılır.' },
    { id: 'simsek', ad: 'Şimşek Kesiği', kademe: 3, kusak: 2, fiyat: 600, renk: '#bfe0ff', aciklama: 'Kılıcını göğe kaldırır, gökyüzü kararır, şimşek rakibin tepesine iner.' },
    { id: 'ejder', ad: 'Ejder Yükselişi', kademe: 4, kusak: 3, fiyat: 1000, renk: '#ffb04a', aciklama: 'Alttan yukarı ateşli bir kesik: rakip havaya fırlar, ardında alevden bir ejder kıvrılır.' },
    { id: 'bin', ad: 'Bin Kesik', kademe: 4, kusak: 4, fiyat: 1500, renk: '#ffffff', aciklama: 'Bir nefeste yedi kesik, en sonda büyük bir çapraz. Kombo ustalarının vuruşu.' },
    { id: 'klon', ad: 'Gölge Klonları', kademe: 5, kusak: 5, fiyat: 2200, renk: '#b56bff', aciklama: 'Mühür yapar: üç gölge klon dört yandan belirip rakibi peş peşe keser.' },
    { id: 'ay', ad: 'Dolunay Kesiği', kademe: 5, kusak: 6, fiyat: 3000, renk: '#ffe2a0', imzaOzel: true, aciklama: 'Efsane bitirici: ninja havalanır, ay ışığını kılıcında toplar ve ekranı ikiye bölen dev bir hilal çizer.' }
  ];
  var VURUS_DIZIN = {}; VURUSLAR.forEach(function (v) { VURUS_DIZIN[v.id] = v; });
  function vurusKayit() {
    if (!kayit.vurus || typeof kayit.vurus !== 'object') kayit.vurus = {};
    var v = kayit.vurus;
    if (!v.imza) v.imza = 'havadan'; if (!v.acik) v.acik = {}; if (!v.sayac) v.sayac = {}; if (!v.gorulen) v.gorulen = {};
    return v;
  }
  function vurusAcikMi(id) { var v = VURUS_DIZIN[id]; if (!v) return false; return !v.kusak || kusakBilgi().i >= v.kusak || !!vurusKayit().acik[id]; }
  function acikVuruslar() { return VURUSLAR.filter(function (v) { return vurusAcikMi(v.id); }); }
  function imzaVurus() { var i = vurusKayit().imza; return vurusAcikMi(i) ? i : 'havadan'; }
  function sonrakiKilitliVurus() { var k = kusakBilgi().i; for (var i = 0; i < VURUSLAR.length; i++) { var v = VURUSLAR[i]; if (v.kusak && !vurusAcikMi(v.id) && v.kusak > k) return v; } return null; }
  // kelime başına vuruş: kombo kademesine göre, aynısı üst üste gelmez
  function vurusSec() {
    if (window.__NE_ZORLA) { var zr = window.__NE_ZORLA; window.__NE_ZORLA = null; return zr; }
    var k = D ? D.kombo : 0, ust = D && D.ofke ? 5 : k >= 8 ? 4 : k >= 5 ? 3 : k >= 3 ? 2 : 1;
    var aday = acikVuruslar().filter(function (v) { return v.kademe <= ust && v.id !== 'ay'; });
    var enUst = 1; aday.forEach(function (v) { enUst = Math.max(enUst, v.kademe); });
    var havuz = aday.filter(function (v) { return v.kademe >= enUst - (ust >= 3 ? 1 : 0); });
    // dönerek ve havadan vuruşlar ilk kez x3-x4'te mutlaka görünür
    if (ust === 2 && D && !D.vurusSay.donerek) return 'donerek';
    if (ust === 2 && D && !D.vurusSay.havadan && D.sonVurus === 'donerek') return 'havadan';
    if (havuz.length > 1 && D) havuz = havuz.filter(function (v) { return v.id !== D.sonVurus; });
    return secRastgele(havuz).id;
  }
  // rakibin vuruşu: ustalar daha gösterişli
  function rakipVurusSec() {
    var r = D && D.r, ay = D && D.ayar, z = r ? seviyeZor(r.lvl) : 0;
    var l = ay && (ay.boss || r.usta) ? ['golge', 'simsek', 'ejder', 'donerek', 'havadan', 'bin'] : D && D.altin ? ['golge', 'donerek', 'havadan', 'atilma'] : z >= 2 ? ['atilma', 'donerek', 'havadan', 'golge'] : ['atilma', 'donerek', 'havadan'];
    if (D && D.rakipSon) { var l2 = l.filter(function (x) { return x !== D.rakipSon; }); if (l2.length) l = l2; }
    var s = secRastgele(l); if (D) D.rakipSon = s; return s;
  }
  var OFKE_IZ = ['255,150,40', '255,225,150'];
  function izSifirla(A) { A.izOzel = A === sen && D && D.ofke ? OFKE_IZ : null; }
  function parcala(n, k) { var a = [], i; n = Math.max(0, Math.round(n)); var b = Math.floor(n / k), r = n - b * k; for (i = 0; i < k; i++) a.push(b + (i < r ? 1 : 0)); return a; }
  function hedefX(A, T, pay) { return clamp((T.x + T.ox) - A.yon * L.boy * pay, L.boy * 0.22, W - L.boy * 0.22) - A.x; }
  function izRenkleri(A) {
    if (A.izOzel) return A.izOzel;
    if (A.izRenk) return A.izRenk;
    try { return [hexRgb(A.renk).join(','), hexRgb(acik(A.renk, 0.55)).join(',')]; } catch (e) { return ['200,220,255', '235,245,255']; }
  }
  function vurusAdiGoster(tip, A) {
    var v = VURUS_DIZIN[tip]; if (!v || A !== sen || !(D || onizleme)) return;
    var el = $('vurus-ad'); if (!el) return;
    el.textContent = v.ad; el.style.color = v.kademe >= 4 ? '#ffd36a' : v.kademe >= 3 ? '#ffe9b0' : '#e8f4ff';
    el.className = ''; void el.offsetWidth; el.className = 'oyna' + (v.kademe >= 3 ? ' guclu' : '');
  }
  function vurusKesfet(tip) {
    var vk = vurusKayit();
    vk.sayac[tip] = (vk.sayac[tip] || 0) + 1;
    if (!vk.gorulen[tip] && VURUS_DIZIN[tip]) {
      vk.gorulen[tip] = 1;
      if (D) { D.kesfedilen = D.kesfedilen || []; D.kesfedilen.push(tip); }
      if (tip !== 'hilal' && tip !== 'shuriken') {
        var el = $('kesif'); if (el) { el.querySelector('b').textContent = VURUS_DIZIN[tip].ad; el.className = ''; void el.offsetWidth; el.className = 'oyna'; }
        Ses.sentez('odul', { ses: 0.35, gecikme: 0.1 });
      }
    }
  }
  // ortak giriş: A vurur, T darbe alır. o: { hasar, buyuk, kritik, vur(n, ek) } · dönen değer: son isabete kadar geçen süre
  function vurusYap(A, T, tip, o) {
    o = o || {};
    if (!HAREKET[tip]) tip = 'hilal';
    o.hasar = o.hasar || 0;
    var asil = o.vur, ilk = true;
    o.vur = function (n, ek) {
      ek = ek || {}; if (o.kritik) ek.kritik = true;
      if (asil) asil(n, ek, ilk); else darbeGorsel(T, o.buyuk, ek);
      ilk = false;
    };
    if (A === sen && D) { D.vurusSay[tip] = (D.vurusSay[tip] || 0) + 1; D.sonVurus = tip; vurusKesfet(tip); gorevIlerle('vurus', 1, tip); }
    vurusAdiGoster(tip, A);
    return HAREKET[tip](A, T, o) || 0.6;
  }
  var HAREKET = {
    // ---- Hilal Dalgası
    hilal: function (A, T, o) {
      A.oynat(o.buyuk ? [['kaldir', 0.08], ['vurus', 0.1], ['vurus', 0.18]] : [['kaldir', 0.06], ['vurus', 0.08], ['vurus', 0.1]]);
      A.parla = 1; A.izKilic = 0.28;
      var renk = A === sen ? (D && D.ofke ? '#ffcf6a' : '#8fd8ff') : A.renk;
      A.eylemBaslat(0.3, [[0.08, function () {
        var s = A.omuz(), h = T.omuz();
        dalgaAt(s.x + A.yon * 20, s.y, h.x, h.y, renk, o.buyuk, function () { o.vur(o.hasar, {}); });
        Ses.sentez('vuu', { ses: 0.25, f0: 700, f1: 3200 });
      }, true]]);
      return 0.36;
    },
    // ---- Shuriken Yelpazesi
    shuriken: function (A, T, o) {
      A.oynat([['firlat', 0.08], ['firlat', 0.14]]);
      var p = parcala(o.hasar, 3);
      var ol = [0, 1, 2].map(function (i) {
        return [0.05 + i * 0.06, function () {
          var s = A.omuz(), h = T.merkez();
          shurikenAt(s.x, s.y, h.x + rnd(-8, 8), h.y + (i - 1) * L.boy * 0.14, function () { if (p[i]) o.vur(p[i], { kuvvet: 0.4 }); else { var m = T.merkez(); kivilcim(m.x, m.y, 6, '#ffffff', 300); } }, 0.22, 26 - i * 22);
          Ses.cal('savur', { ses: 0.32, hiz: 1.3 + i * 0.12 });
        }, true];
      });
      A.eylemBaslat(0.32, ol);
      return 0.45;
    },
    // ---- Kasırga Kesiği (dönerek vuruş)
    donerek: function (A, T, o) {
      var B = L.boy, buyuk = o.buyuk, tur = buyuk ? 3 : 2, sure = buyuk ? 0.6 : 0.46;
      var ox0 = A.ox, gap = (T.x + T.ox) - (A.x + A.ox), oxH = ox0 + gap * (buyuk ? 0.42 : 0.3);
      A.oynat([['donus', 0.05, true]]);
      A.izKilic = sure + 0.08; A.parla = 1;
      kasirga(A, sure + 0.05, izRenkleri(A));
      var p = parcala(o.hasar, buyuk ? 4 : 3);
      A.eylemBaslat(sure + 0.22, [
        [0.0, function () { Ses.sentez('vuu', { ses: 0.5, f0: 300, f1: 1800 }); Ses.cal('savur', { ses: 0.5, hiz: 0.9 }); }],
        [sure * 0.4, function () { Ses.sentez('vuu', { ses: 0.55, f0: 500, f1: 2800 }); Ses.cal('savur', { ses: 0.5, hiz: 1.1 }); }],
        [sure * 0.62, function () {
          var m = A.merkez(), h = T.merkez();
          mermi({ tur: 'disk', x1: m.x, y1: m.y, x2: h.x, y2: h.y, o: buyuk ? 0.2 : 0.22, R: buyuk ? 34 : 26, renk: izRenkleri(A), kavis: 0, vurdu: function () {
            p.forEach(function (pp, i) {
              sonra(i * 0.055, function () {
                var c = T.merkez();
                kesik(c.x + rnd(-8, 8), c.y + rnd(-L.boy * 0.14, L.boy * 0.14), (i % 2 ? 0.45 : -0.45) + rnd(-0.2, 0.2), L.boy * 0.95, '#bfe6ff', 5, 0.3);
                if (pp) o.vur(pp, { tepki: buyuk && i === p.length - 1 ? 'firla' : 'sars', kuvvet: buyuk && i === p.length - 1 ? 0.7 : 0.35 });
                else kivilcim(c.x, c.y, 8, '#ffffff', 380);
                Ses.cal('kes', { ses: 0.5, hiz: 1 + i * 0.12 });
              });
            });
          } });
        }, true],
        [sure, function () { A.oynat([['vurus', 0.07], ['hazir', 0.25]]); }]
      ], function (t) {
        var u = clamp(t / sure, 0, 1), e = easeOut(u);
        A.cevir = u < 1 ? Math.cos(tur * Math.PI * 2 * e) : 1;
        A.ox = ox0 + (oxH - ox0) * Math.sin(Math.min(1, u * 1.4) * Math.PI / 2);
        A.oy = -B * 0.1 * Math.sin(u * Math.PI);
      });
      return sure * 0.62 + 0.22 + p.length * 0.055;
    },
    // ---- Gök Kesiği (havadan zıplayarak vuruş; imza olarak gökten dalış)
    havadan: function (A, T, o) {
      var B = L.boy, buyuk = o.buyuk;
      var ox0 = A.ox, gap = (T.x + T.ox) - (A.x + A.ox), oxT = ox0 + gap * (buyuk ? 0.32 : 0.26), oxD = hedefX(A, T, 0.42);
      var h = B * (buyuk ? 1.3 : 1.0), tK = 0.08, tT = 0.34, tS = 0.4, tI = buyuk ? 0.53 : 0.62, sure = buyuk ? 0.98 : 0.8;
      A.oynat([['yuklen', 0.07, true]]); A.olcekY = 0.8;
      var vurdu = false;
      function vur(erken) {
        if (vurdu) return; vurdu = true;
        var c = T.merkez();
        if (buyuk) {
          o.vur(o.hasar, { tepki: 'firla', kuvvet: 0.95 });
          sokDalgasi(T.x + T.ox, L.zemin, B * 1.6, '#cfe8ff', 0.55); catlak(T.x + T.ox - A.yon * B * 0.2, L.zemin, B * 0.9);
          kesik(c.x, c.y, -1.1 * A.yon, B * 1.7, '#ffffff', 9, 0.5);
          toz(T.x + T.ox, L.zemin, 10, 1.4);
          if (!erken) { darbeKaresi(0.08); durak = 0.1; yavasSure = 0.45; zamanOlcek = 0.3; }
          Ses.cal('bitirici', { ses: 1 }); Ses.sentez('gum', { ses: 0.9 });
        } else {
          o.vur(o.hasar, { tepki: 'ez' });
          kesik(c.x, c.y, -1.0 * A.yon, B * 1.3, '#cfe8ff', 6, 0.4);
          toz(T.x + T.ox, L.zemin, 6);
        }
      }
      A.eylemBaslat(sure, [
        [tK, function () { A.oynat([['kivril', 0.09, true]]); A.olcekY = 1.2; Ses.sentez('vuu', { ses: 0.45, f0: 250, f1: 1500 }); Ses.cal('atilma', { ses: 0.45, hiz: 1.25 }); toz(A.x + A.ox, L.zemin, 6); Titresim.vur('hafif'); }],
        [tT - 0.02, function () { A.oynat([['kaldir', 0.05, true]]); A.izKilic = 0.4; if (buyuk) parilti(A.kilicUc().x, A.kilicUc().y, 26, '#ffffff', 0.3); }],
        [tS, function () {
          A.oynat([[buyuk ? 'dalis' : 'vurus', 0.07, true]]);
          Ses.sentez('vuu', { ses: 0.6, f0: 900, f1: 4200 });
          if (buyuk) { A.izSure = 0.14; return; }
          var u = A.kilicUc(), c = T.merkez();
          mermi({ tur: 'gok', x1: u.x, y1: u.y, x2: c.x, y2: c.y, o: 0.13, R: 54, renk: izRenkleri(A), kavis: 0, vurdu: function () { vur(false); } });
        }, !buyuk],
        [buyuk ? tS + 0.12 : 99, function (erken) { vur(erken); }, buyuk],
        [tI, function () { A.olcekY = 0.78; toz(A.x + A.ox, L.zemin, 8); sars(buyuk ? 6 : 3); Ses.sentez('gum', { ses: 0.3 }); A.oynat([['yuklen', 0.06], ['hazir', 0.3]]); }],
        [99, function (erken) { if (erken && !buyuk) vur(true); }, !buyuk]
      ], function (t) {
        if (t < tK) { A.oy = 0; return; }
        if (t < tT) { var u = (t - tK) / (tT - tK); A.oy = -h * easeOut(u); A.ox = ox0 + (oxT - ox0) * easeOut(u); A.don = Math.PI * 2 * easeInOut(u); return; }
        if (t < tS) { A.oy = -h - Math.sin((t - tT) / (tS - tT) * Math.PI) * 6; A.don = Math.PI * 2; return; }
        if (buyuk) {
          var u3 = clamp((t - tS) / 0.12, 0, 1);
          A.oy = -h * (1 - u3 * u3); A.ox = oxT + (oxD - oxT) * u3;
        } else {
          var u2 = clamp((t - tS) / (tI - tS), 0, 1);
          A.oy = -h * (1 - u2 * u2);
        }
      });
      return buyuk ? tS + 0.12 : tS + 0.13;
    },
    // ---- Gölge Atılma (iaido: arkaya geç, kesik sonra açılsın)
    golge: function (A, T, o) {
      var B = L.boy, buyuk = o.buyuk, f = A.yon;
      var ox0 = A.ox, arka = clamp((T.x + T.ox) + f * B * 0.7, B * 0.25, W - B * 0.25) - A.x;
      var tG = 0.14, tS = buyuk ? 0.6 : 0.44, sure = tS + 0.42;
      A.oynat([['kin', 0.1, true]]);
      A.eylemBaslat(sure, [
        [0.06, function () { var e = A.dn(A.J ? A.J.kf.h : { x: A.x, y: L.zemin - B * 0.5 }); parilti(e.x, e.y, 22, '#ffffff', 0.28); Ses.sentez('cin', { ses: 0.25, hiz: 0.8 }); }],
        [tG, function () {
          var y = A.merkez().y, x1 = A.x + A.ox, x2 = A.x + arka;
          for (var i = 1; i <= 4; i++) A.iz.push({ poz: pozKopya(POZ.atil), x: x1 + (x2 - x1) * i / 5, oy: A.oy, a: 0.6 - i * 0.06, don: 0, cevir: 1 });
          A.ox = arka; A.oynat([['vurus', 0.03, true]]); A.izKilic = 0.1;
          atilmaCizgisi(x1, x2, y, '#cfe8ff');
          var c = T.merkez(); murekkep(c.x, c.y, 8);
          if (buyuk) hizCizgileri(c.x, c.y, 'rgba(255,255,255,0.75)', 0.3);
          Ses.sentez('vuu', { ses: 0.7, f0: 900, f1: 5200 }); Ses.cal('atilma', { ses: 0.8, hiz: 1.35 });
          durak = Math.max(durak, 0.04);
        }],
        [tS - 0.1, function () { Ses.sentez('cin', { ses: 0.35, hiz: 1.2 }); Ses.cal('tik', { ses: 0.8, hiz: 0.7 }); }],
        [tS, function (erken) {
          var c = T.merkez();
          kesik(c.x, c.y, -0.35, B * 1.7, '#ffffff', 8, 0.5);
          if (buyuk) { kesik(c.x, c.y, 0.55, B * 1.5, '#bfe6ff', 7, 0.5, 0.07); if (!erken) { darbeKaresi(0.07); durak = 0.08; } }
          flas = Math.max(flas, buyuk ? 0.5 : 0.25); flasRenk = '235,245,255';
          murekkep(c.x, c.y, 12);
          o.vur(o.hasar, { tepki: buyuk ? 'firla' : 'sars', kuvvet: buyuk ? 0.75 : 1.2 });
          Ses.cal('bitirici', { ses: buyuk ? 1 : 0.6, hiz: 1.1 });
        }, true],
        [tS + 0.12, function () { A.cevir = -1; A.oynat([['atil', 0.06, true]]); A.izSure = 0.2; }],
        [sure - 0.06, function () { A.cevir = 1; A.oynat([['hazir', 0.25]]); }]
      ], function (t) {
        if (t > tS + 0.12) { var u = clamp((t - tS - 0.12) / 0.2, 0, 1); A.ox = arka + (ox0 * 0 - arka) * easeOut(u); }
      });
      return tS + 0.02;
    },
    // ---- Şimşek Kesiği
    simsek: function (A, T, o) {
      var buyuk = o.buyuk, tV = buyuk ? 0.42 : 0.28, sure = tV + 0.4;
      A.oynat([['yukari', 0.1, true]]); A.izKilic = 0.16; A.parla = 1;
      karart(buyuk ? 0.55 : 0.32, 8);
      enerjiTopla(A, tV, '#bfe0ff');
      Ses.sentez('yuksel', { ses: 0.45, sure: tV });
      A.eylemBaslat(sure, [
        [0.06, function () { var u = A.kilicUc(); simsekCak(u.x, u.y, u.x + rnd(-20, 20), -20, '#bfe0ff', 0.16); Ses.sentez('zap', { ses: 0.35 }); }],
        [tV, function (erken) {
          var h = T.basN(), m = T.merkez();
          simsekCak(h.x + rnd(-40, 40), -10, m.x, m.y, '#9fd0ff', 0.36);
          if (buyuk) sonra(0.07, function () { simsekCak(h.x + rnd(-60, 60), -10, m.x + rnd(-10, 10), L.zemin, '#cfe6ff', 0.3); });
          flas = Math.max(flas, buyuk ? 0.65 : 0.4); flasRenk = '200,225,255';
          elektrik(T, 0.75);
          sokDalgasi(T.x + T.ox, L.zemin, L.boy * (buyuk ? 1.6 : 1), '#bfe0ff', 0.45);
          if (buyuk) { catlak(T.x + T.ox, L.zemin, L.boy * 0.8); if (!erken) darbeKaresi(0.08); }
          o.vur(o.hasar, { tepki: buyuk ? 'firla' : 'sars', renk: '#cfe6ff', kuvvet: buyuk ? 0.8 : 1.3 });
          Ses.sentez('gok', { ses: buyuk ? 0.9 : 0.6 }); Ses.sentez('zap', { ses: 0.45 });
        }, true],
        [tV + 0.14, function () { karart(0, 3); A.oynat([['hazir', 0.3]]); }]
      ]);
      return tV + 0.02;
    },
    // ---- Ejder Yükselişi
    ejder: function (A, T, o) {
      var B = L.boy, buyuk = o.buyuk, ox0 = A.ox, hx = hedefX(A, T, 0.5), tV = 0.2, sure = 0.78;
      A.oynat([['atil', 0.08, true]]); A.izSure = 0.12;
      A.izOzel = ['255,110,30', '255,210,130'];
      Ses.cal('atilma', { ses: 0.7 });
      A.eylemBaslat(sure, [
        [0.11, function () { A.oynat([['yuklen', 0.04], ['yukari', 0.1, true]]); A.izKilic = 0.36; alev(A.x + A.ox, L.zemin - 10, 10, 0.8); }],
        [tV, function (erken) {
          var c = T.merkez();
          o.vur(o.hasar, { tepki: 'firla', kuvvet: buyuk ? 1.15 : 0.85, renk: '#ffb04a' });
          ejderSarmali(c.x, L.zemin, c.y - B * 1.4, A.yon); alev(c.x, c.y, 20, 1.3);
          kesik(c.x, c.y, -1.25 * A.yon, B * 1.5, '#ffb04a', 7, 0.45);
          if (buyuk) { hizCizgileri(c.x, c.y, 'rgba(255,200,140,0.7)', 0.3); if (!erken) darbeKaresi(0.07); }
          flas = Math.max(flas, 0.3); flasRenk = '255,170,90';
          Ses.sentez('alev', { ses: 0.8 }); Ses.cal('bitirici', { ses: 0.6, hiz: 1.2 });
        }, true],
        [0.62, function () { A.oynat([['hazir', 0.3]]); }]
      ], function (t) {
        if (t < 0.11) { A.ox = ox0 + (hx - ox0) * easeOut(t / 0.11); return; }
        var u = clamp((t - 0.11) / 0.42, 0, 1); A.oy = -B * 0.55 * Math.sin(u * Math.PI);
        if (t > 0.55) { var u2 = clamp((t - 0.55) / 0.2, 0, 1); A.ox = hx + (ox0 * 0 - hx) * easeOut(u2); }
      }, function () { izSifirla(A); });
      return tV + 0.02;
    },
    // ---- Bin Kesik
    bin: function (A, T, o) {
      var B = L.boy, buyuk = o.buyuk, ox0 = A.ox, hx = hedefX(A, T, 0.5), n = buyuk ? 9 : 7, ar = 0.05;
      var p = parcala(o.hasar, n), ol = [];
      A.oynat([['atil', 0.08, true]]); A.izSure = 0.12; Ses.cal('atilma', { ses: 0.7 });
      for (var i = 0; i < n; i++) (function (i) {
        ol.push([0.1 + i * ar, function () {
          A.oynat([[i % 2 ? 'kaldir' : 'vurus', 0.022], [i % 2 ? 'vurus' : 'kaldir', 0.026, true]]); A.izKilic = 0.1;
          var c = T.merkez();
          kesik(c.x + rnd(-B * 0.12, B * 0.12), c.y + rnd(-B * 0.22, B * 0.18), rnd(-1.4, 1.4), B * rnd(0.6, 0.9), i % 3 ? '#bfe6ff' : '#ffffff', 4, 0.25);
          Ses.cal('kes', { ses: 0.4, hiz: 1 + i * 0.06 });
          if (p[i]) o.vur(p[i], { tepki: 'sars', kuvvet: 0.25 }); else kivilcim(c.x, c.y, 5, '#ffffff', 300);
        }, true]);
      })(i);
      var tS = 0.1 + n * ar + 0.05;
      ol.push([tS, function () {
        A.oynat([['kaldir', 0.04], ['vurus', 0.1, true]]); A.izKilic = 0.2;
        var c = T.merkez(); kesik(c.x, c.y, -0.65 * A.yon, B * 1.7, '#ffffff', 8, 0.45); kesik(c.x, c.y, 0.65 * A.yon, B * 1.7, '#ffffff', 8, 0.45, 0.05);
        sars(9); flas = Math.max(flas, 0.3); flasRenk = '255,255,255'; Ses.cal('bitirici', { ses: 0.75, hiz: 1.2 });
        if (buyuk) darbeKaresi(0.06);
      }]);
      ol.push([tS + 0.2, function () { A.cevir = -1; A.oynat([['atil', 0.06, true]]); A.izSure = 0.15; }]);
      ol.push([tS + 0.38, function () { A.cevir = 1; A.oynat([['hazir', 0.25]]); }]);
      A.eylemBaslat(tS + 0.42, ol, function (t) {
        if (t < 0.1) A.ox = ox0 + (hx - ox0) * easeOut(t / 0.1);
        else if (t > tS + 0.2) { var u = clamp((t - tS - 0.2) / 0.18, 0, 1); A.ox = hx * (1 - easeOut(u)); }
      });
      return tS;
    },
    // ---- Gölge Klonları
    klon: function (A, T, o) {
      var B = L.boy, buyuk = o.buyuk, p = parcala(o.hasar, 3), ol = [], f = A.yon;
      A.oynat([['muhur', 0.1, true]]); A.parla = 1;
      Ses.sentez('yuksel', { ses: 0.3, sure: 0.22 });
      var tx = T.x + T.ox;
      var yer = [{ s: -1, oy: 0, d: 0.16 }, { s: 1, oy: 0, d: 0.28 }, { s: -1, oy: -B * 0.95, d: 0.4 }];
      yer.forEach(function (y, i) {
        var x0 = clamp(tx - f * y.s * B * 0.95, B * 0.2, W - B * 0.2), x1 = clamp(tx + f * y.s * B * 0.8, B * 0.2, W - B * 0.2);
        var yon = x1 > x0 ? 1 : -1;
        var N = new Ninja(yon, '#b56bff'); N.kz = A.kz; N.x = x0; N.oy = y.oy; N.izRenk = ['165,85,255', '220,190,255'];
        sonra(y.d - 0.05, function () { var yy = (L.zemin + y.oy) - B * 0.5; halka(x0, yy, B * 0.55, '#b56bff'); isik(x0, yy, B * 0.7, '#b56bff'); murekkep(x0, yy, 8, '#5a2a9a'); Ses.sentez('vuu', { ses: 0.3, f0: 200, f1: 900 }); });
        klonlar.push({ N: N, t: -y.d, o: 0.36, alfa: 0, fn: function (t, c) {
          c.alfa = t < 0.06 ? t / 0.06 : t > 0.24 ? Math.max(0, 1 - (t - 0.24) / 0.12) : 1;
          if (t < 0.06) { if (!c.p) { c.p = 1; N.oynat([['yuklen', 0.05, true]]); } }
          else if (t < 0.16) { if (c.p === 1) { c.p = 2; N.oynat([['atil', 0.03], ['vurus', 0.05, true]]); N.izKilic = 0.15; } N.ox = (x1 - x0) * easeOut((t - 0.06) / 0.1); N.oy = y.oy * (1 - (t - 0.06) / 0.1); }
          else if (c.p === 2) { c.p = 3; murekkep(x1, L.zemin + N.oy - B * 0.45, 7, '#5a2a9a'); isik(x1, L.zemin - B * 0.45, B * 0.5, '#b56bff'); }
        } });
        ol.push([y.d + 0.11, function () {
          var c = T.merkez(); kesik(c.x, c.y, (i - 1) * 0.6 + rnd(-0.2, 0.2), B * 1.3, '#d8b8ff', 6, 0.35);
          murekkep(c.x, c.y, 6, '#2a1046');
          if (p[i]) o.vur(p[i], { tepki: buyuk && i === 2 ? 'firla' : 'sars', renk: '#d8b8ff', kuvvet: 0.6 }); else kivilcim(c.x, c.y, 8, '#d8b8ff', 380);
          Ses.cal('kes', { ses: 0.6, hiz: 0.9 + i * 0.15 });
          if (buyuk && i === 2) darbeKaresi(0.06);
        }, true]);
      });
      ol.push([0.62, function () { A.oynat([['hazir', 0.3]]); }]);
      A.eylemBaslat(0.7, ol);
      return 0.52;
    },
    // ---- Dolunay Kesiği (efsane bitirici)
    ay: function (A, T, o) {
      var B = L.boy, f = A.yon, tS = 0.46, sure = 1.05;
      A.oynat([['yukari', 0.12, true]]); A.parla = 1;
      karart(0.62, 6); enerjiTopla(A, tS, '#ffe2a0');
      Ses.sentez('yuksel', { ses: 0.55, sure: tS });
      A.eylemBaslat(sure, [
        [tS - 0.06, function () { A.oynat([['kaldir', 0.05, true]]); }],
        [tS, function (erken) {
          A.oynat([['vurus', 0.09, true]]); A.izKilic = 0.3; A.izOzel = ['255,190,80', '255,240,200'];
          var c = T.merkez();
          dolunayKesik(c.x - f * B * 0.5, c.y - B * 0.25, B * 1.5, f, '#ffe2a0');
          ekranYarigi(c.x, c.y, -0.5 * f, '#ffe2a0');
          if (!erken) { darbeKaresi(0.1); durak = 0.1; }
          flas = 0.7; flasRenk = '255,240,210';
          o.vur(o.hasar, { tepki: 'firla', kuvvet: 1.2, renk: '#ffe2a0' });
          sokDalgasi(T.x + T.ox, L.zemin, B * 2.1, '#ffe2a0', 0.7); catlak(T.x + T.ox, L.zemin, B);
          kivilcim(c.x, c.y, Math.round(40 * kaliteK()), '#ffe9b0', 900);
          Ses.cal('bitirici', { ses: 1 }); Ses.sentez('gum', { ses: 0.9 }); Ses.sentez('gok', { ses: 0.45 });
        }, true],
        [tS + 0.25, function () { karart(0, 2.5); }],
        [sure - 0.1, function () { A.oynat([['hazir', 0.3]]); }]
      ], function (t) {
        if (t < tS + 0.15) A.oy = -B * 0.55 * easeOut(clamp(t / 0.32, 0, 1));
        else { var u = clamp((t - tS - 0.15) / 0.3, 0, 1); A.oy = -B * 0.55 * (1 - u * u); }
      }, function () { izSifirla(A); });
      return tS + 0.02;
    },
    // ---- Atılma Kesiği (klasik: koşup çapraz keser) — rakiplerin temel vuruşu
    atilma: function (A, T, o) {
      var B = L.boy, ox0 = A.ox, hx = hedefX(A, T, 0.6), renk = A === sen ? '#bfe6ff' : acik(A.renk, 0.5);
      A.izSure = 0.3; A.oynat([['atil', 0.08], ['vurus', 0.08], ['vurus', 0.25]]); A.izKilic = 0.3;
      Ses.cal('atilma', { ses: 0.9 });
      A.eylemBaslat(0.72, [[0.12, function () {
        var c = T.omuz();
        kesik(c.x, c.y, -0.6, B * 1.4, renk, 6, 0.45); kesik(c.x, c.y, 0.7, B * 1.4, renk, 6, 0.45, 0.06);
        Ses.cal('bitirici', { ses: 0.7, hiz: 1.15 });
        o.vur(o.hasar, { kuvvet: 1.2 }); durak = Math.max(durak, 0.08);
      }, true]], function (t) {
        if (t < 0.12) A.ox = ox0 + (hx - ox0) * easeOut(t / 0.12);
        else if (t > 0.42) A.ox = hx * (1 - easeOut(clamp((t - 0.42) / 0.28, 0, 1)));
      });
      return 0.14;
    }
  };

  function senVurus(buyuk, hasar, bitince, tip, ek) {
    var t = tip || vurusSec();
    sen.parla = 1;
    return vurusYap(sen, rakip, t, { hasar: hasar, buyuk: buyuk, kritik: ek && ek.kritik, vur: function (n, e, ilk) { rakipHasar(n, buyuk, e); if (ilk && bitince) bitince(); } });
  }
  function rakipVurus(hasar, buyuk, tip) {
    var t = tip || rakipVurusSec();
    return vurusYap(rakip, sen, t, { hasar: hasar, buyuk: buyuk, vur: function (n, e, ilk) { if (ilk) senHasar(hasar, buyuk, e); else darbeGorsel(sen, false, { renk: '#ff6b7d', isik: '#ff5a6e', kuvvet: 0.3 }); } });
  }
  function barSars(sag) { var el = document.querySelector('#hud .can.' + (sag ? 'sag' : 'sol')); if (!el) return; el.classList.remove('sars'); void el.offsetWidth; el.classList.add('sars'); }
  function rakipHasar(n, buyuk, ek) {
    if (!D || D.mod === 'bitti' || D.mod === 'gecis' || D.senCan <= 0) return;
    ek = ek || {};
    var gercekHasar = !D.antrenman && !D.hiz && !D.kelime && !D.gc;
    if (D.takim && n > 0) n = Math.max(1, Math.round(n * takimCarpan().vur));
    var once = D.rakipCan;
    if (gercekHasar) { D.rakipCan = Math.max(0, D.rakipCan - n); canCiz(); if (n > 0) barSars(true); }
    var ko = gercekHasar && (once > 0 || D.bitirOnu) && D.rakipCan <= 0 && !D.koAn && !D.antrenman;
    if (ko && (buyuk || D.mod !== 'hucum')) { ek.tepki = 'firla'; ek.kuvvet = 1.05; }
    darbeGorsel(rakip, buyuk, ek);
    var bs = rakip.basN();
    if (gercekHasar && n > 0) {
      if (ek.kritik) { yazi(bs.x + rnd(-10, 10), bs.y - 34, '-' + n, '#ffd36a', buyuk ? 46 : 34, 1.1, 'kritik'); yazi(bs.x, bs.y - 72, 'KRİTİK!', '#ffb04a', 18, 0.9, 'etiket'); }
      else yazi(bs.x + rnd(-14, 14), bs.y - 30, '-' + n, buyuk ? '#ffd98a' : '#fff', buyuk ? 40 : n >= 4 ? 26 : 21, buyuk ? 1.2 : 0.8);
    }
    if (ko) { if (buyuk || D.mod !== 'hucum') sonVurusAn(); else bitirOnu(); }
    else if (gercekHasar && D.rakipCan > 0 && D.rakipCan / D.rakipMax <= 0.3) lafTepki('dusuk');
  }
  // rakibin canı cümle ortasında bitti: diz çöker, "BİTİR ONU!" — cümleyi tamamlayan bitirici son vuruş olur
  function bitirOnu() {
    if (D.bitirOnu) return; D.bitirOnu = true;
    sonra(0.25, function () { if (!D || D.mod === 'bitti') return; rakip.oynat([['diz', 0.25, true]]); ilan('BİTİR ONU!', 'Cümleyi tamamla', '#ff7a4a', true); Ses.sentez('kalp', { ses: 0.6 }); Titresim.vur('orta'); });
  }
  // sinematik son vuruş: siyah-beyaz darbe karesi, ağır çekim, yakın çekim
  function sonVurusAn() {
    if (D.koAn) return; D.koAn = true;
    darbeKaresi(0.13); durak = Math.max(durak, 0.12);
    yavasSure = 1.1; zamanOlcek = 0.22;
    var m = rakip.merkez(); kamera(1.32, m.x, m.y, 7);
    flas = 0.8; flasRenk = '255,255,255';
    hizCizgileri(m.x, m.y, 'rgba(255,255,255,0.8)', 0.5);
    sars(18); Titresim.vur('agir');
    Ses.sentez('gum', { ses: 1 }); Ses.cal('gong', { ses: 0.7, gecikme: 0.05 });
    sonra(0.12, function () { yazi(W / 2, L.ust + (L.alt - L.ust) * 0.5, 'SON VURUŞ!', '#ff7a4a', 44, 1.3, 'damga'); });
  }
  function senHasar(n, buyuk, ek) {
    if (!D || D.mod === 'bitti' || D.mod === 'gecis' || D.mod === 'diril') return;
    ek = ek || {};
    if (D.antrenman || D.gc) { sen.oynat([['hasar', 0.06], ['hasar', 0.12]]); return; }
    if (D.hiz) { D.hiz.kalan = Math.max(0, D.hiz.kalan - 3); var Jh = sen.basN(); yazi(Jh.x, Jh.y - 30, '-3 sn', '#ff6b7d', 24, 0.9); sen.kizar = 1; sen.oynat([['hasar', 0.06], ['hasar', 0.15]]); flas = 0.2; flasRenk = '255,30,60'; Titresim.vur('hata'); return; }
    if (D.rakipCan <= 0) return;
    if (D.takim) n = Math.max(1, Math.round(n * takimCarpan().koru));
    D.senCan = Math.max(0, D.senCan - n);
    canCiz(); barSars(false);
    ek.renk = ek.renk || '#ff6b7d'; ek.isik = ek.isik || '#ff5a6e';
    if (D.senCan <= 0) { ek.tepki = 'firla'; ek.kuvvet = 0.9; }
    darbeGorsel(sen, buyuk, ek);
    var bs = sen.basN();
    yazi(bs.x, bs.y - 30, '-' + n, '#ff6b7d', buyuk ? 36 : 22, 0.9);
    flas = buyuk ? 0.45 : 0.22; flasRenk = '255,30,60';
    Titresim.vur(buyuk ? 'agir' : 'hata');
    if (D.ofke) ofkeBitir();
    if (D.senCan > 0 && D.senCan <= 40) lafTepki('ustun');
    if (D.senCan <= 0 && D.mod !== 'bitti') {
      D.kesilebilir = false;
      darbeKaresi(0.1); yavasSure = 0.7; zamanOlcek = 0.3;
      sonra(0.55, function () { if (!D || D.mod === 'bitti') return; if (D.takim && !D.takimSon) takimTurBitti(false); else if (dirilUygun()) dirilTeklif(); else duelloBitti(false); });
    }
  }

  function cumleBitti() {
    if (!D || D.mod === 'bitti' || D.mod === 'gecis') return;
    if (D.cumle.kelimeTest) { kelimeTestBitti(); return; }
    D.istat.cumle++;
    var kusursuz = D.cumleHata === 0;
    if (kusursuz) D.istat.kusursuz++;
    if (D.gc) gcCumleBitti(D.cumleHata, Date.now() - (D.gc.basT || Date.now()));
    // hafıza: hatalı cümle tekrar kutusuna; tekrar cümlesi hatasız bittiyse bir üst kutuya
    if (!kusursuz) srsHata({ tur: 'cumle', r: D.cumleKaynak || D.r.id, i: D.cumle.i });
    else if (D.cumleTekrar) { srsDogru(D.cumleTekrar); if (D.antrenman) D.antrenman.hatirlanan++; }
    kaydet();
    if (D.hiz) {
      var bonus = kusursuz ? D.cumle.w.length * 5 : 0;
      D.hiz.skor += bonus; skorYaz();
      D.ogrenilen.push({ en: D.cumle.en, tr: D.cumle.tr });
      $('kart').className = 'dogru' + (D.kombo >= 2 ? ' kombolu' : '');
      if (bonus) ilan('KUSURSUZ', '+' + bonus, '#ffe14d');
      senVurus(true, 0, null, Math.random() < 0.5 ? 'donerek' : 'hilal');
      D.mod = 'ara'; D.son = 'hucum';
      sonra(0.6, sonrakiTur);
      return;
    }
    D.ogrenilen.push({ en: D.cumle.en, tr: D.cumle.tr });
    $('kart').className = 'dogru' + (D.kombo >= 2 ? ' kombolu' : '');
    $('tr').innerHTML = kacis(D.cumle.tr) + '<div style="color:#bff7dd;font-size:15px;margin-top:4px">' + kacis(D.cumle.en) + '</div>';
    // hatalı cümlede Türkçe mantığıyla açıklama: oyuncu okuyup dokununca devam eder
    var tm = !kusursuz && !D.antrenman ? siraHtml(D.cumle.en, true) : '';
    var hasar = 4 + (kusursuz ? D.cumle.w.length : 0);
    if (D.ofke) hasar = Math.round(hasar * 1.25);
    // bitirici: kusursuz cümlede ya da son vuruşta oyuncunun imza vuruşu, değilse orta kademe bir vuruş
    D.mod = 'ara';
    if (kusursuz) { ilan('KUSURSUZ!', D.cumle.w.length + ' kelime · +' + hasar, '#ffd98a', true); gorevIlerle('kusursuz', 1); }
    else ilan('CÜMLE TAMAM', '+' + hasar, '#bff7dd');
    var sonMu = D.bitirOnu || (!D.antrenman && D.rakipCan - hasar <= 0);
    var orta = acikVuruslar().filter(function (v) { return v.kademe >= 2 && v.kademe <= 3 && v.id !== D.sonVurus; }).map(function (v) { return v.id; });
    var tip = kusursuz || sonMu ? imzaVurus() : secRastgele(orta.length ? orta : ['donerek', 'havadan']);
    var tVur = senVurus(true, hasar, null, tip);
    sonra(Math.max(0.05, tVur - 0.05), function () {
      if (!D) return;
      var m = rakip.merkez(); kamera(1.14, m.x - L.boy * 0.3, m.y, 9);
      if (yavasSure <= 0) { yavasSure = 0.4; zamanOlcek = 0.35; }
    });
    sonra(tVur + 0.5, function () { kameraSifirla(4); if (D) Konus.soyle(D.cumle.en); });
    var tKontrol = Math.max(1.35, tVur + 0.95);
    sonra(tKontrol, function () {
      if (!D || D.mod === 'bitti') return;
      if (D.rakipCan <= 0 && !D.antrenman) { rakipYenildi(); return; }
      D.son = 'hucum';
      if (tm) {
        $('duzeltme').innerHTML = tm; $('duzeltme').style.display = 'block'; yerlesim();
        D.devamSon = 'hucum'; D.devamBekle = false;
        sonra(0.9, function () { if (D && D.mod === 'ara') { D.devamBekle = true; ipucu('Devam etmek için dokun'); } });
        D.otoDevam = 9;
        return;
      }
      sonrakiTur();
    });
  }
  var animasyonlar = [];
  function animasyon(sure, fn) { animasyonlar.push({ t: 0, o: sure, fn: fn }); }
  function animasyonlarGuncelle(dt) {
    for (var i = animasyonlar.length - 1; i >= 0; i--) { var a = animasyonlar[i]; a.t += dt; var k = clamp(a.t / a.o, 0, 1); a.fn(k); if (k >= 1) animasyonlar.splice(i, 1); }
  }
  var kesikler = [];
  function capraz(x, y) { kesikler.push({ x: x, y: y, t: 0, o: 0.45, a: -0.6 }); kesikler.push({ x: x, y: y, t: -0.06, o: 0.45, a: 0.7 }); }
  function kesiklerCiz(dt) {
    for (var i = kesikler.length - 1; i >= 0; i--) {
      var c = kesikler[i]; c.t += dt;
      if (c.t > c.o) { kesikler.splice(i, 1); continue; }
      if (c.t < 0) continue;
      var k = c.t / c.o, uz = L.boy * 1.4 * Math.min(1, k * 4);
      g.save(); g.translate(c.x, c.y); g.rotate(c.a);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 1 - k;
      g.strokeStyle = 'rgba(160,215,255,0.5)'; g.lineWidth = 12; g.beginPath(); g.moveTo(-uz / 2, 0); g.lineTo(uz / 2, 0); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(-uz / 2, 0); g.lineTo(uz / 2, 0); g.stroke();
      g.restore();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  /* ---------------------------------------------------------------- savunma */
  var BE = ['am', 'is', 'are', 'was', 'were'];
  var ZAMIR = [
    { k: ['i', 'me', 'my', 'mine'], tr: { i: 'ben', me: 'beni / bana', my: 'benim', mine: 'benimki' } },
    { k: ['you', 'your', 'yours'], tr: { you: 'sen / siz', your: 'senin / sizin', yours: 'seninki' } },
    { k: ['he', 'him', 'his'], tr: { he: 'o (erkek)', him: 'onu / ona', his: 'onun' } },
    { k: ['she', 'her', 'hers'], tr: { she: 'o (kız)', her: 'onu / onun', hers: 'onunki' } },
    { k: ['it', 'its'], tr: { it: 'o (şey)', its: 'onun' } },
    { k: ['we', 'us', 'our', 'ours'], tr: { we: 'biz', us: 'bizi / bize', our: 'bizim', ours: 'bizimki' } },
    { k: ['they', 'them', 'their', 'theirs'], tr: { they: 'onlar', them: 'onları / onlara', their: 'onların', theirs: 'onlarınki' } }
  ];
  var OZNE = { i: 1, you: 1, he: 1, she: 1, it: 1, we: 1, they: 1 };
  var NESNE = { me: 1, him: 1, us: 1, them: 1 };
  var IYELIK = { my: 1, your: 1, his: 1, its: 1, our: 1, their: 1 };
  var YALIN_ONCE = ['do', 'does', 'did', "don't", "doesn't", "didn't", 'can', "can't", 'could', 'will', "won't", 'would', 'should', 'must', 'may', 'might', 'to', 'let', 'make', 'help'];
  function zamirGrubu(w) { for (var i = 0; i < ZAMIR.length; i++) if (ZAMIR[i].k.indexOf(w) >= 0) return ZAMIR[i]; return null; }
  function levenshtein(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function fiilIliskisi(dogru, yanlis) {
    var d = dogru.toLowerCase(), y = yanlis.toLowerCase();
    if (/ing$/.test(d) && !/ing$/.test(y) && d.length > 4) return 'ing';
    if (/ing$/.test(y) && !/ing$/.test(d) && y.length > 4) return 'ingsiz';
    if (d === y + 's' || d === y + 'es' || (/ies$/.test(d) && d.slice(0, -3) + 'y' === y)) return 's';
    if (y === d + 's' || y === d + 'es' || (/ies$/.test(y) && y.slice(0, -3) + 'y' === d)) return 'yalin';
    if (/ed$/.test(d) && (d.slice(0, -2) === y || d.slice(0, -1) === y || d.slice(0, -3) === y)) return 'gecmis';
    return null;
  }
  function kural(tokens, idx, dogru, yanlis, kat) {
    var d = dogru.toLowerCase(), y = yanlis.toLowerCase();
    var once = idx > 0 ? tokens[idx - 1] : '', oncek = once.toLowerCase();
    var sonraki = idx + 1 < tokens.length ? tokens[idx + 1] : '';
    if (BE.indexOf(d) >= 0 && BE.indexOf(y) >= 0) {
      var ozne = idx === 0 || /^(where|what|when|why|how|who)$/i.test(once) ? sonraki : once;
      var oz = ozne.toLowerCase();
      var gecmis = d === 'was' || d === 'were';
      var genel = gecmis ? 'I / he / she / it → was · we / you / they → were' : 'I → am · he / she / it → is · we / you / they → are';
      var tekil = { am: 1, is: 1, was: 1 }, gecmisler = { was: 1, were: 1 };
      if ((!!tekil[d] === !!tekil[y]) && (!!gecmisler[d] !== !!gecmisler[y])) return 'Türkçedeki zamana bak: ' + (gecmis ? 'geçmiş zaman → ' : 'şimdiki / geniş zaman → ') + d + '.';
      if (oz === 'there') return 'There + tekil isim → ' + (gecmis ? 'was' : 'is') + ' · çoğul isim → ' + (gecmis ? 'were' : 'are') + '.';
      if (OZNE[oz]) return buyukHarf(ozne) + ' ile ' + d + ' kullanılır. (' + genel + ')';
      return (d === 'is' || d === 'was' ? 'Tekil özne' : 'Çoğul özne') + ' ile ' + d + ' kullanılır. (' + genel + ')';
    }
    var zg = zamirGrubu(d);
    if (zg && zg === zamirGrubu(y)) {
      if ((d === 'it' || d === 'you') && IYELIK[y]) return d + ' = ' + zg.tr[d] + ', ' + y + ' = ' + zg.tr[y] + '. Burada iyelik değil, zamirin kendisi gerekir: ' + d + '.';
      var rol = OZNE[d] ? 'özne (kim?)' : NESNE[d] ? 'nesne (kimi? kime?)' : IYELIK[d] ? 'iyelik (kimin?)' : 'bu biçim';
      return (d === 'i' ? 'I' : d) + ' = ' + zg.tr[d] + ', ' + (y === 'i' ? 'I' : y) + ' = ' + (zg.tr[y] || y) + '. Burada ' + rol + ' gerekir.';
    }
    if (zg && zamirGrubu(y)) return 'Türkçedeki kişiye bak: ' + d + ' = ' + zg.tr[d] + '.';
    if ((d === 'a' && y === 'an') || (d === 'an' && y === 'a')) return d === 'an' ? 'Sesli harfle başlayan kelimeden önce an: an ' + sonraki + '.' : 'Ünsüzle başlayan kelimeden önce a: a ' + sonraki + '.';
    if (d === 'the' && (y === 'then' || y === 'them')) return 'the = belirli tanımlık. ' + (y === 'then' ? 'then = sonra.' : 'them = onları / onlara.');
    if ((d === 'a' || d === 'an') && y === 'the') return 'Türkçede "bir" anlamı var: a / an kullanılır.';
    if (d === 'the' && (y === 'a' || y === 'an')) return 'Belirli bir şeyden söz ediliyor: the.';
    var fiilTuru = !kat || /^(I|S|P|V|U|X|M|K)$/.test(kat);
    if ((d === 'do' && y === 'does') || (d === 'does' && y === 'do') || (d === 'have' && y === 'has') || (d === 'has' && y === 'have')) {
      var ikili = d === 'do' || d === 'does' ? ['do', 'does'] : ['have', 'has'];
      return 'I / you / we / they ile ' + ikili[0] + ', he / she / it ile ' + ikili[1] + ' kullanılır: ' + d + '.';
    }
    if (/^(can|must|should|will|may|might|could|would)$/.test(d) && y === d + 's') return d + ' hiçbir zaman -s almaz: ' + d + '.';
    if (kat === 'G') {
      if (/^(this|that)$/.test(d) && /^(these|those)$/.test(y)) return 'this / that tekil isimle, these / those çoğul isimle kullanılır: ' + d + '.';
      if (/^(these|those)$/.test(d) && /^(this|that)$/.test(y)) return 'Çoğul isimle these / those kullanılır: ' + d + '.';
      return 'this / these = bu, bunlar (yakın) · that / those = şu, şunlar (uzak): ' + d + '.';
    }
    var farkliKelime = /^(new|news|glass|glasses|cloth|clothes|good|goods|custom|customs|manner|manners|mean|means|wood|woods|arm|arms|outdoor|outdoors|indoor|indoors)$/.test(d) && /^(new|news|glass|glasses|cloth|clothes|good|goods|custom|customs|manner|manners|mean|means|wood|woods|arm|arms|outdoor|outdoors|indoor|indoors)$/.test(y);
    var fiilYeri = YALIN_ONCE.indexOf(oncek) >= 0 || OZNE[oncek] || /^(i|you|we|they)$/.test(oncek);
    if (!fiilTuru && fiilYeri && (y === d + 's' || y === d + 'es')) return (YALIN_ONCE.indexOf(oncek) >= 0 ? once + ' kelimesinden sonra fiil yalın gelir: ' : 'I / you / we / they ile fiil -s almaz: ') + d + '.';
    if (!fiilTuru && fiilYeri && (d === y + 's' || d === y + 'es') && /^(he|she|it)$/.test(oncek)) return 'He / she / it ile geniş zamanda fiil -s alır: ' + d + '.';
    if (!fiilTuru && !farkliKelime && !fiilYeri && (d === y + 's' || d === y + 'es' || (/ies$/.test(d) && d.slice(0, -3) + 'y' === y))) return 'Burada çoğul gerekir (Türkçedeki -ler / -lar): ' + d + '.';
    if (!fiilTuru && !farkliKelime && !fiilYeri && (y === d + 's' || y === d + 'es' || (/ies$/.test(y) && y.slice(0, -3) + 'y' === d))) return 'Burada tekil gerekir: ' + d + '.';
    if (kat === 'C') {
      if (/est$/.test(d) || d === 'most') return 'En üstünlük: the + -est / the most → ' + d + '.';
      if (/er$/.test(d) || d === 'more') return 'Karşılaştırma: -er / more + than → ' + d + '.';
      if (d === 'than') return 'Karşılaştırmada "-den / -dan" = than.';
      if (d === 'as') return 'as ... as kalıbı ("... kadar"): as.';
    }
    if (kat === 'Q') return 'Soru kelimesi: Türkçedeki soruya bak → ' + d + '.';
    if (kat === 'T') return 'Zaman kelimesi: ' + d + '.';
    var once2 = idx > 1 ? tokens[idx - 2].toLowerCase() : '';
    if (kat === 'V') {
      if (/^(have|has|had|haven't|hasn't|hadn't|i've|we've|you've|they've)$/.test(oncek) || /^(have|has|had)$/.test(once2)) return 'have / has + fiilin 3. hâli (V3): ' + d + '.';
      if (BE.indexOf(oncek) >= 0 || /^(be|been|being)$/.test(oncek)) return 'Edilgen yapı: be + fiilin 3. hâli (V3) → ' + d + '.';
    }
    if (kat === 'P') {
      if (YALIN_ONCE.indexOf(oncek) >= 0) return once + ' kelimesinden sonra fiil yalın gelir: ' + d + '.';
      return 'Geçmiş zaman (-di): ' + d + '. "' + y + '" bu zamana uymaz.';
    }
    var fi = fiilTuru ? fiilIliskisi(dogru, yanlis) : null;
    if (fi === 'ing') {
      if (oncek === 'was' || oncek === 'were') return 'was / were + fiil-ing: o sırada süren iş → ' + d + '.';
      if (BE.indexOf(oncek) >= 0 || oncek === "i'm" || /'re$|'s$/.test(oncek)) return 'am / is / are + fiil-ing: şu an olan iş → ' + d + '.';
      if (/^(like|love|enjoy|hate|finish|stop|avoid|mind|keep)s?$/.test(oncek) || /^(liked|loved|enjoyed|finished|stopped|avoided)$/.test(oncek)) return once + ' kelimesinden sonra fiil -ing alır: ' + once + ' ' + d + '.';
      return 'Burada fiilin -ing hâli gerekir: ' + d + '.';
    }
    if (fi === 'ingsiz') {
      if (YALIN_ONCE.indexOf(oncek) >= 0) return once + ' kelimesinden sonra fiil yalın gelir: ' + d + '.';
      return 'am / is / are olmadan -ing kullanılmaz: ' + d + '.';
    }
    if (fi === 's') return 'He / she / it ve tekil isimlerle geniş zamanda fiil -s alır: ' + d + '.';
    if (fi === 'yalin') {
      if (YALIN_ONCE.indexOf(oncek) >= 0) return once + ' kelimesinden sonra fiil yalın gelir: ' + d + '.';
      return 'I / you / we / they ile fiil -s almaz: ' + d + '.';
    }
    if (fi === 'gecmis' || kat === 'P') {
      if (YALIN_ONCE.indexOf(y) < 0 && levenshtein(d, y) <= 3 && kat === 'P') return 'Geçmiş zaman: ' + d + '. (' + y + ' bu cümleye uymaz.)';
      return 'Geçmiş zaman (-di / -miş): ' + d + '.';
    }
    if (oncek && YALIN_ONCE.indexOf(oncek) >= 0 && kat === 'P') return once + ' kelimesinden sonra fiil yalın gelir: ' + d + '.';
    if (kat === 'E') return 'Bu kalıpta edat olarak ' + d + ' kullanılır.';
    if (kat === 'X') return 'Türkçedeki zamana bak: ' + d + ' kullanılır.';
    // ileri yapılar (ilgi zamiri, bağlaç, devrik yapı, koşul, deyim...): SLAM'in ders kartlarından kısa kural
    var dk = kat && C.kodlar && C.kodlar[kat], dt = dk && C.dersler && C.dersler[dk];
    if (dt && /^(R|L|N|Y|K|J|O|H|D|DY|KL|U|F|M|C)$/.test(kat)) return dt.title.replace(/[{}]/g, '') + ': ' + dt.short.replace(/[{}]/g, '') + ' → ' + d + '.';
    if (levenshtein(d, y) <= 2 && d.length >= 3) return '"' + y + '" ile "' + d + '" birbirine çok benziyor. Cümlenin anlamına uyan: ' + d + '.';
    return 'Cümlenin anlamına uyan kelime: ' + d + '.';
  }
  function hataPuani(dogru, yanlis, kat, li) {
    var d = dogru.toLowerCase(), y = yanlis.toLowerCase();
    li = li || 0;
    if (BE.indexOf(d) >= 0 && BE.indexOf(y) >= 0) {
      var tekil = { am: 1, is: 1, was: 1 }, gecmis = { was: 1, were: 1 };
      var zamanHatasi = (!!tekil[d] === !!tekil[y]) && (!!gecmis[d] !== !!gecmis[y]);
      if (zamanHatasi) return li >= 1 ? 5 : 3;
      var p0 = li === 0 ? 5 : li === 1 ? 2 : 1;
      return y === 'am' && d !== 'am' ? p0 - 1.5 : p0;
    }
    if (li >= 2 && (kat === 'C' || kat === 'V')) return 6;
    if (li >= 3 && /^(R|L|N|Y|K|J|O|H|D|DY|KL|U|F|M)$/.test(kat) && d !== y) return levenshtein(d, y) <= 3 || /^(R|L|K|M)$/.test(kat) ? 6 : 4;
    if (li >= 1 && (kat === 'P' || kat === 'X')) return 5;
    if (/^(I|S|P|V|U|X|M|K)$/.test(kat) && fiilIliskisi(dogru, yanlis)) return 5;
    if (kat === 'W' && (d === y + 's' || y === d + 's')) return 4;
    if (kat === 'G') return 4;
    if (kat === 'C') return 3;
    var zg = zamirGrubu(d); if (zg && zg === zamirGrubu(y)) return 4;
    if ((d === 'a' && y === 'an') || (d === 'an' && y === 'a')) return 4;
    if (d === 'the' && (y === 'then' || y === 'them')) return 3;
    if (kat === 'P' || kat === 'X') return 3;
    if (levenshtein(d, y) <= 2 && d.length >= 4) return 3;
    if (kat === 'W' && d.length >= 3) return 1;
    return 0;
  }
  function siraMaddesi() {
    var havuz = cumleler(havuzKaynagi());
    if (!havuz.length) return null;
    for (var n = 0; n < 24; n++) {
      var s = secRastgele(havuz);
      if (s.w.length < 4 || s.w.length > 12 || kullanildi(s)) continue;
      var t = s.w.map(function (o) { return o[0]; });
      var i = 1 + Math.floor(Math.random() * (t.length - 2));
      if (t[i].toLowerCase() === t[i + 1].toLowerCase()) continue;
      var y = t.slice(), tmp = y[i]; y[i] = y[i + 1]; y[i + 1] = tmp;
      kullan(s);
      return { tip: 'sira', tokens: y, idx: i, idx2: i + 1, dogru: null, tr: s.tr, kural: 'Kelime sırası yanlış. Doğru sıra: "' + t[i] + ' ' + t[i + 1] + '"', dogruCumle: s.en, klasik: false };
    }
    return null;
  }
  function savunmaMaddesi() {
    if (D.zorunluSav) { var z = D.zorunluSav; D.zorunluSav = null; return z; }
    if (Math.random() < 0.4) {
      var hz = srsHazir().filter(function (e) { return e.tur === 'hata' && !D.tekrarKullanilan[e.k]; });
      if (hz.length) { var te = hz[0]; D.tekrarKullanilan[te.k] = 1; var tm = savKopya(te.m); tm.tekrar = te; return tm; }
    }
    if (D.ozellik.sira && Math.random() < 0.38) { var sm = siraMaddesi(); if (sm) return sm; }
    var r = D.r;
    var li = seviyeZor(r.lvl);
    var hazir = HATALAR.filter(function (h, i) { return !D.kullanilanHata[i] && SEVIYELER.indexOf(h[0]) <= li && SEVIYELER.indexOf(h[0]) >= li - 1; });
    var hazirDene = hazir.length && (D.savunmaSay === 0 ? Math.random() < 0.6 : Math.random() < 0.38);
    if (hazirDene) {
      var h = secRastgele(hazir);
      D.kullanilanHata[HATALAR.indexOf(h)] = true;
      var tk = tokenle(h[1]);
      var idx = tk.indexOf(h[2]);
      var dogruTk = tk.slice(); if (h[3]) dogruTk[idx] = h[3]; else dogruTk.splice(idx, 1);
      dogruTk[0] = buyukHarf(dogruTk[0]);
      return { tokens: tk, idx: idx, dogru: h[3], tr: h[4], kural: h[5], dogruCumle: dogruTk.join(' ') + (/\?$/.test(h[1]) ? '?' : '.'), klasik: true };
    }
    var havuz = cumleler(havuzKaynagi());
    var adaylar = [];
    var enUzun = li >= 4 ? 14 : li >= 3 ? 12 : 9;
    for (var n = 0; n < 40 && adaylar.length < 14; n++) {
      var s = secRastgele(havuz);
      if (kullanildi(s) || s.w.length < 4 || s.w.length > enUzun) continue;
      for (var i = 0; i < s.w.length; i++) {
        for (var j = 1; j <= 2; j++) {
          var p = hataPuani(s.w[i][0], s.w[i][j], s.c[i], li);
          if (p > 0) adaylar.push({ s: s, i: i, j: j, p: p + Math.random() * 1.5 });
        }
      }
    }
    if (!adaylar.length) { var s0 = secRastgele(havuz); adaylar.push({ s: s0, i: s0.w.length - 1, j: 1, p: 0 }); }
    adaylar.sort(function (a, b) { return b.p - a.p; });
    var sec = adaylar[0];
    kullan(sec.s);
    var tokens = sec.s.w.map(function (o) { return o[0]; });
    var yanlis = sec.s.w[sec.i][sec.j];
    if (sec.i === 0) yanlis = buyukHarf(yanlis);
    var dogru = tokens[sec.i];
    var kr = kural(tokens, sec.i, dogru, yanlis, sec.s.c[sec.i]);
    tokens[sec.i] = yanlis;
    return { tokens: tokens, idx: sec.i, dogru: dogru, tr: sec.s.tr, kural: kr, dogruCumle: sec.s.en, klasik: false };
  }

  function savunmaBaslat() {
    if (!D || D.mod === 'bitti') return;
    D.mod = 'savunma'; D.savunmaSay++;
    var ozel = false;
    if (!D.seriKalan) {
      D.savunmaTur = (D.savunmaTur || 0) + 1;
      if (D.ozellik.seri && D.savunmaTur % 2 === 0) { D.seriKalan = 3; ozel = true; }
    }
    var m = savunmaMaddesi();
    D.sav = m;
    D.istat.savTop++;
    if (D.antrenman) $('tur').textContent = D.antrenman.i + '/' + D.antrenman.kuyruk.length;
    modYaz('Savun!', m.tip === 'sira' ? 'Sırası karışık iki kelimeden birini kes' : m.tip === 'eslesme' ? 'Yanlış eşleşmeyi kes' : m.tip === 'yazim' ? 'Yanlış yazılmış kelimeyi kes' : 'Hatalı kelimeyi kes', true, !!m.tekrar);
    $('tr').textContent = m.tr;
    kartBoyu(m.tr, 0);
    $('yuvalar').innerHTML = '';
    $('duzeltme').style.display = 'none';
    yerlesim();
    if (ozel) { ilan('ÖZEL SALDIRI', 'Üçlü seri · 3 cümle art arda', '#ff6b7d', true); rakip.parla = 1; flas = 0.25; flasRenk = '120,0,30'; }
    else if (D.seriKalan) ilan((4 - D.seriKalan) + '/3', 'Seri devam ediyor', '#ff6b7d');
    else ilan('SAVUN!', m.tip === 'sira' ? 'Sıra saldırısı' : m.tip === 'eslesme' ? 'Yanlış anlam saldırısı' : m.tip === 'yazim' ? 'Yazım saldırısı' : m.tekrar ? 'Tekrar: daha önce kaçırdığın hata' : m.klasik ? 'Türklerin sık yaptığı hata' : 'Hatalı kelimeyi bul', '#ff6b7d');
    Ses.cal('yukle', { ses: 0.7 });
    rakip.oynat([['yuklen', 0.25, true]]);
    // karolar: rakipten fırlar, satırlara dizilir
    var karolar = m.tokens.map(function (t) { return new Karo(t, 'parsomen'); });
    var bosluk = 14, maxW = W - 24, satirlar = [[]], gen = [0];
    karolar.forEach(function (k) {
      var s = satirlar.length - 1;
      if ((m.satir || gen[s] + k.w + (satirlar[s].length ? bosluk : 0) > maxW) && satirlar[s].length) { satirlar.push([]); gen.push(0); s++; }
      gen[s] += k.w + (satirlar[s].length ? bosluk : 0); satirlar[s].push(k);
    });
    var sh = karolar[0].h + 18, topH = satirlar.length * sh;
    var y0 = L.ust + Math.max(10, (L.alt - L.ust - topH) * 0.38) + karolar[0].h / 2;
    var RJ = rakip.J || rakip.eklemler(rakip.poz, rakip.x, 0);
    var sira = 0;
    satirlar.forEach(function (satir, si) {
      var x = (W - gen[si]) / 2;
      satir.forEach(function (k) {
        k.hx = x + k.w / 2; k.hy = y0 + si * sh; x += k.w + bosluk;
        k.x = RJ.sh.x; k.y = RJ.sh.y; k.bx = k.x; k.by = k.y; k.a = rnd(-3, 3); k.olcek = 0.4;
        k.faz = 'gel'; k.t = -sira * 0.05; sira++;
      });
    });
    karolar.forEach(function (k, i) { k.hataMi = i === m.idx || (m.tip === 'sira' && i === m.idx2); });
    D.karolar = karolar;
    D.kesilebilir = false;
    Ses.cal('atilma', { ses: 0.5, hiz: 1.3 });
    var sure = D.ilk && D.savunmaSay === 1 ? 0 : (m.kelime ? D.ayar.savunma(m.tip === 'eslesme' ? 6 : 3) : D.ayar.savunma(m.tokens.length)) * D.hizKat * (D.seriKalan ? 0.75 : 1) * (D.antrenman ? 1.5 : 1);
    D.savSure = sure; D.savKalan = sure;
    sonra(0.35 + sira * 0.05, function () {
      if (!D || D.mod !== 'savunma') return;
      D.kesilebilir = true;
      if (sure > 0) { $('sure').style.display = 'block'; $('sure').firstChild.style.transform = 'scaleX(1)'; }
      if (D.ilk && D.savunmaSay === 1) {
        ipucu('Rakip saldırıyor! Cümledeki tek hatalı kelimeyi kes.');
        sonra(7, function () { if (D && D.mod === 'savunma' && D.kesilebilir) D.karolar.forEach(function (k) { if (k.hataMi) k.ipucu = 0.8; }); });
      }
    });
  }
  function savunmaKes(k, aci) {
    if (!D.kesilebilir) return 'dur';
    D.kesilebilir = false;
    ipucu(null);
    $('sure').style.display = 'none';
    if (k.hataMi) {
      k.olu = true;
      Ses.cal('kes', { ses: 0.9 });
      karoKes(k, aci, 'rgba(255,210,120,0.35)');
      kivilcim(k.x, k.y, 18, '#ffd98a', 600);
      D.istat.savOk++;
      if (D.sav.tekrar) { srsDogru(D.sav.tekrar); if (D.antrenman) D.antrenman.hatirlanan++; kaydet(); }
      if (D.sav.kelime) { kelDogru(D.sav.kelime, false); kaydet(); }
      if (D.kelime) { D.kelime.kalan = Math.max(0, D.kelime.kalan - (D.sav.hasar || 10)); sonra(0.9, function () { if (D && D.kelime) { D.rakipCan = D.kelime.kalan; canCiz(); } }); }
      D.kombo++; D.enKombo = Math.max(D.enKombo, D.kombo); komboYaz();
      D.karolar.forEach(function (o) { if (o !== k) { o.faz = 'git'; o.t = 0; o.ipucu = 1; } });
      // rakip saldırır, sen savuşturursun
      rakip.izSure = 0.3;
      rakip.oynat([['atil', 0.1], ['vurus', 0.08], ['hasar', 0.2]]);
      var basOx = rakip.ox, hedef = (sen.x + L.boy * 0.75) - rakip.x;
      animasyon(0.14, function (t) { rakip.ox = basOx + (hedef - basOx) * easeOut(t); });
      Ses.cal('atilma', { ses: 0.8 });
      sen.oynat([['savun', 0.08], ['savun', 0.25], ['kaldir', 0.08], ['vurus', 0.1], ['vurus', 0.2]]);
      sonra(0.15, function () {
        Ses.cal('savustur', { ses: 1 });
        var J = sen.J; if (J) { kivilcim(J.kilic.b.x, J.kilic.b.y, 30, '#ffe9b0', 700); isik(J.kilic.b.x, J.kilic.b.y, L.boy, '#ffd98a'); halka(J.kilic.b.x, J.kilic.b.y, L.boy * 0.8, '#ffe2a0'); }
        flas = 0.3; flasRenk = '255,240,200'; durak = 0.08; sarsinti = 6;
        ilan('SAVUŞTURDUN!', 'Karşı saldırı', '#ffd98a', true);
        var b2 = rakip.ox;
        animasyon(0.3, function (t) { rakip.ox = b2 * (1 - easeOut(t)); });
      });
      gorevIlerle('savunma', 1);
      var karsi = acikVuruslar().filter(function (v) { return v.kademe >= 2 && v.kademe <= 4 && v.id !== 'klon'; }).map(function (v) { return v.id; });
      var tKarsi = 0;
      sonra(0.5, function () { tKarsi = senVurus(false, 8, null, D && D.kombo >= 5 && karsi.length ? secRastgele(karsi) : secRastgele(['donerek', 'havadan', 'hilal'])); });
      sonra(0.9, function () { if (!D) return; if (tKarsi > 0.4) sonra(tKarsi - 0.38, function () { savunmaSonuc(true); }); else savunmaSonuc(true); });
    } else {
      k.kirmizi = 1;
      Ses.cal('yanlis', { ses: 0.9 });
      savunmaHata(k);
    }
    return 'dur';
  }
  function savunmaHata(yanlisKaro) {
    D.kombo = 0; komboYaz();
    D.kesilebilir = false;
    var hk = null; D.karolar.forEach(function (o) { if (o.hataMi) { hk = o; o.kirmizi = 1; } });
    ilan(yanlisKaro ? 'YANLIŞ KELİME' : 'SÜRE BİTTİ', 'Hata buradaydı', '#ff6b7d');
    sonra(0.55, function () {
      if (!D) return;
      // rakip bir vuruş stiliyle saldırır (ustalar şimşek, gölge atılma, ejder...)
      var tR = rakipVurus(D.ayar.hasar, true);
      sonra(tR, function () { if (D) D.karolar.forEach(function (o) { o.faz = 'git'; o.t = 0; }); });
      sonra(tR + 0.68, function () { savunmaSonuc(false); });
    });
    var m = D.sav;
    var yan = m.tip === 'sira' ? m.tokens[m.idx] + ' ' + m.tokens[m.idx2] : m.tokens[m.idx];
    var dog = m.tip === 'sira' ? m.tokens[m.idx2] + ' ' + m.tokens[m.idx] : (m.dogru || '(sil)');
    D.hatalar.push({ tur: 'savunma', en: m.dogruCumle, tr: m.tr, dogru: dog, secilen: yan, kural: m.kural });
    if (m.kelime) { kelHata(m.kelime); if (D.kelime) { D.kelime.hatali[m.kelime.k] = 1; D.kelime.kalan = Math.max(0, D.kelime.kalan - (m.hasar || 10)); D.rakipCan = D.kelime.kalan; canCiz(); } }
    else srsHata({ tur: 'hata', m: m });
    kaydet();
  }
  function savunmaSonuc(basari) {
    if (!D || D.mod === 'bitti') return;
    var m = D.sav;
    var h = '';
    for (var i = 0; i < m.tokens.length; i++) {
      if (m.tip === 'sira' && i === m.idx) { h += '<s>' + kacis(m.tokens[i] + ' ' + m.tokens[i + 1]) + '</s> <ins>' + kacis(m.tokens[i + 1] + ' ' + m.tokens[i]) + '</ins> '; i++; }
      else if (i === m.idx) h += '<s>' + kacis(m.tokens[i]) + '</s>' + (m.dogru ? ' <ins>' + kacis(m.dogru) + '</ins>' : '') + ' ';
      else h += kacis(m.tokens[i]) + ' ';
    }
    $('duzeltme').innerHTML = (basari ? '✓ ' : '✗ ') + h + '<span class="kural">' + kacis(m.kural) + '</span>';
    $('duzeltme').style.display = 'block';
    $('kart').className = (basari ? 'dogru' : 'savunma') + (D.kombo >= 2 ? ' kombolu' : '');
    yerlesim();
    Konus.soyle(m.dogruCumle);
    D.mod = 'ara';
    if (D.senCan <= 0) return;
    if (D.antrenman) { D.rakipCan = D.antrenman.kuyruk.length - D.antrenman.i; canCiz(); }
    if (D.rakipCan <= 0 && !D.antrenman && !D.kelime) { sonra(0.6, rakipYenildi); return; }
    if (D.seriKalan > 1) {
      D.seriKalan--;
      sonra(1.6, function () { if (D && D.mod === 'ara') { D.karolar = []; savunmaBaslat(); } });
      return;
    }
    D.seriKalan = 0;
    D.devamBekle = false;
    sonra(1.1, function () { if (D && D.mod === 'ara') { D.devamBekle = true; ipucu('Devam etmek için dokun'); } });
    D.otoDevam = D.kelime ? 3.6 : 5.5;
  }
  function devamEt() {
    if (!D || !D.devamBekle) return;
    D.devamBekle = false; D.otoDevam = 0;
    ipucu(null);
    D.karolar = [];
    D.son = D.devamSon || 'savunma'; D.devamSon = null;
    $('duzeltme').style.display = 'none';
    sonrakiTur();
  }

  // Zaman Parşömeni: savunmada / altın düellosunda +4 sn, Hız Düellosu'nda +5 sn
  var zamanGorunur = false;
  function zamanDugmesi() {
    var zg = !!D && !D.durdu && D.mod !== 'bitti' && (kayit.esya.zaman || 0) > 0 && ((D.mod === 'savunma' && D.kesilebilir && D.savSure > 0) || (!!D.hiz && D.tur > 0));
    if (zg !== zamanGorunur) { zamanGorunur = zg; $('zaman-btn').style.display = zg ? 'flex' : 'none'; }
    if (zg) { $('zaman-say').textContent = kayit.esya.zaman; $('zaman-art').textContent = D.hiz ? '+5' : '+4'; }
  }
  function zamanKullan() {
    if (!D || !zamanGorunur || (kayit.esya.zaman || 0) <= 0) return;
    var ek = D.hiz ? 5 : 4;
    if (D.hiz) D.hiz.kalan += ek;
    else { D.savKalan += ek; D.savSure = Math.max(D.savSure, D.savKalan); }
    kayit.esya.zaman--; kaydet();
    Ses.cal('gong', { ses: 0.35, hiz: 1.6 }); Ses.cal('kelime', { ses: 0.5, hiz: 1.3 });
    yazi(W / 2, L.ust + 24, '+' + ek + ' sn', '#ffd98a', 28, 1);
    halka(W - 40, L.ust - 20, 40, '#ffd98a');
    zamanDugmesi();
  }
  function sureGuncelle(dt) {
    zamanDugmesi();
    if (!D) return;
    if (D.hiz && D.tur > 0 && D.mod !== 'bitti' && !D.durdu) {
      var hk = D.hiz.kalan;
      D.hiz.kalan -= dt;
      $('tur').textContent = Math.max(0, Math.ceil(D.hiz.kalan));
      $('can-sen').style.width = (clamp(D.hiz.kalan / D.hiz.sure, 0, 1) * 100) + '%'; $('can-sen-g').style.width = $('can-sen').style.width;
      if (D.hiz.kalan < 5.5 && Math.floor(hk) !== Math.floor(D.hiz.kalan)) Ses.cal('tik', { ses: 0.7, hiz: 1.2 });
      if (D.hiz.kalan <= 0) { D.kesilebilir = false; duelloBitti(true); return; }
    }
    if (D.mod === 'savunma' && D.kesilebilir && D.savSure > 0) {
      var once = D.savKalan;
      D.savKalan -= dt;
      $('sure').firstChild.style.transform = 'scaleX(' + clamp(D.savKalan / D.savSure, 0, 1) + ')';
      if (D.savKalan < 2.2 && Math.floor(once * 2) !== Math.floor(D.savKalan * 2)) Ses.cal('tik', { ses: 0.6, hiz: D.savKalan < 1 ? 1.3 : 1 });
      if (D.savKalan <= 0) { $('sure').style.display = 'none'; ipucu(null); savunmaHata(null); }
    }
    if (D.mod === 'ara' && D.devamBekle && D.otoDevam > 0) { D.otoDevam -= dt; if (D.otoDevam <= 0) devamEt(); }
  }

  function karolarGuncelle(dt) {
    if (!D) return;
    var kacti = false;
    for (var i = D.karolar.length - 1; i >= 0; i--) {
      var k = D.karolar[i];
      if (k.olu) { D.karolar.splice(i, 1); continue; }
      k.t += dt;
      k.ipucu = k.ipucu > 0 && k.faz !== 'git' ? k.ipucu : Math.max(0, k.ipucu - dt * 2);
      k.kirmizi = Math.max(0, k.kirmizi - dt * 0.4);
      if (k.t < 0) { k.y = H + 80; continue; }
      if (k.faz === 'cik') {
        var u = clamp(k.t / 0.5, 0, 1), e = easeOut(u);
        k.x = k.bx + (k.hx - k.bx) * e; k.y = k.by + (k.hy - k.by) * e; k.a = k.a + (k.ha - k.a) * Math.min(1, dt * 8);
        if (u >= 1) { k.faz = 'asili'; k.t = 0; }
      } else if (k.faz === 'asili') {
        k.x = k.hx + Math.sin(k.t * 1.3 + k.hy) * 5; k.y = k.hy + Math.sin(k.t * 2.1 + k.hx) * 4; k.a = k.ha + Math.sin(k.t * 1.7) * 0.03;
        if (k.t > k.asili) { k.faz = 'dus'; k.vy = 0; k.vx = rnd(-20, 20); k.va = rnd(-1, 1); }
      } else if (k.faz === 'dus') {
        k.vy += 900 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.va * dt;
        if (k.y > H + 60) { D.karolar.splice(i, 1); if (D.mod === 'hucum' && k.dogru) kacti = true; }
      } else if (k.faz === 'gel') {
        var u2 = clamp(k.t / 0.35, 0, 1), e2 = easeOut(u2);
        k.x = k.bx + (k.hx - k.bx) * e2; k.y = k.by + (k.hy - k.by) * e2 - Math.sin(u2 * Math.PI) * 40;
        k.a = k.a * (1 - Math.min(1, dt * 12)); k.olcek = 0.4 + 0.6 * e2;
        if (u2 >= 1) { k.faz = 'bekle'; k.t = 0; k.a = 0; k.olcek = 1; }
      } else if (k.faz === 'bekle') {
        k.x = k.hx + Math.sin(k.t * 1.6 + k.hx * 0.05) * 2.5; k.y = k.hy + Math.sin(k.t * 2.3 + k.hx * 0.03) * 3 + Math.min(k.t, 8) * 2;
      } else if (k.faz === 'git') {
        k.alfa -= dt * 2.6; k.y += dt * 60; k.olcek = Math.max(0.6, k.olcek - dt * 0.6);
        if (k.alfa <= 0) D.karolar.splice(i, 1);
      }
    }
    if (kacti && D.mod === 'hucum') {
      // doğru karo kaçtı: kalanlar da düşerken yeniden fırlat
      D.kombo = 0; komboYaz(); D.istat.kacan++;
      D.karolar.forEach(function (o) { o.faz = 'git'; o.t = 0; });
      D.ipucuKelime = D.ki;
      yazi(W / 2, L.alt - 20, 'Kaçtı! Tekrar', '#ffb3be', 22, 0.9);
      sonra(0.3, kelimeBaslat);
    }
  }

  function duelloBitti(kazandi) {
    if (!D || D.mod === 'bitti') return;
    if (D.takim && !D.takimSon) { takimTurBitti(kazandi); return; }
    D.mod = 'bitti'; D.kesilebilir = false; D.devamBekle = false;
    lafGizle();
    ipucu(null); $('sure').style.display = 'none';
    Ses.yogunluk(0);
    D.karolar.forEach(function (o) { o.faz = 'git'; o.t = 0; });
    var normal = !D.antrenman && !D.hiz && !D.sonsuz && !D.altin && !D.takim && !D.gc;
    if (D.gc) {
      var G0 = gcDurum(); if (G0) { G0.bitti = true; }
      var gv = gcVeri();
      ilan(gv && gv.kusursuz === 5 ? 'KUSURSUZ GÜN!' : 'GÜNÜN CÜMLESİ', gv ? gv.kusursuz + '/5 kusursuz · ' + gv.sure + ' sn' : '', '#7fd8ff', true);
      sen.oynat([['zafer', 0.4, true]]);
      rakip.oynat([['hasar', 0.1], ['diz', 0.4, true]]);
      sonra(0.3, function () { Ses.cal('zafer', { ses: 0.85 }); yaprakPatla(W / 2, L.ust + 60, 24); });
    } else if (D.hiz) {
      ilan('SÜRE BİTTİ', 'Skor ' + D.hiz.skor, '#ffe14d', true);
      sen.oynat([['zafer', 0.4, true]]);
      sonra(0.3, function () { Ses.cal('zafer', { ses: 0.9 }); });
    } else if (D.antrenman) {
      ilan('ANTRENMAN TAMAM', D.antrenman.hatirlanan + ' / ' + D.antrenman.kuyruk.length + ' hatırladın', '#9ff0c8', true);
      sen.oynat([['zafer', 0.4, true]]);
      sonra(0.3, function () { Ses.cal('zafer', { ses: 0.8 }); yaprakPatla(W / 2, L.ust + 60, 20); });
    } else {
      yavasSure = 0.9; zamanOlcek = 0.35;
      var odak = kazandi ? (rakip.J || rakip.eklemler(rakip.poz, rakip.x, 0)) : (sen.J || sen.eklemler(sen.poz, sen.x, 0));
      kamera(1.5, odak.sh.x, odak.sh.y + L.boy * 0.15, 5);
      sonra(1.1, function () { kameraSifirla(2.2); });
      if (kazandi) {
        rakip.eylemKes(); rakip.inis = function () { toz(rakip.x + rakip.ox, L.zemin, 10, 1.3); sars(6); Ses.sentez('gum', { ses: 0.5 }); rakip.oynat([['yenik', 0.25, true]]); };
        rakip.oynat([['hasar', 0.1], ['yenik', 0.6, true]]);
        var rk0 = rakip.ox; animasyon(0.5, function (k) { rakip.ox = rk0 + 50 * easeOut(k); });
        Titresim.vur('zafer');
        sonra(0.5, function () { sen.oynat([['zafer', 0.4, true]]); });
        ilan(D.takim ? 'KLAN ZAFERİ' : D.altin ? 'ALTIN SENİN' : 'ZAFER', D.takim ? D.takim.skor[0] + ' – ' + D.takim.skor[1] + ' · ' + D.takim.onlar.ad : D.altin ? '+' + D.altin.bahis + ' altın' : D.r.name + ' yenildi', '#ffd98a', true);
        sonra(0.35, function () { Ses.cal('zafer', { ses: 1 }); yaprakPatla(W / 2, L.ust + 60, 30); });
      } else {
        sen.eylemKes(); sen.inis = function () { toz(sen.x + sen.ox, L.zemin, 10, 1.3); sen.oynat([['yenik', 0.25, true]]); };
        sen.oynat([['hasar', 0.1], ['yenik', 0.6, true]]);
        sonra(0.5, function () { rakip.oynat([['zafer', 0.4, true]]); });
        ilan(D.sonsuz ? D.sonsuz.sayi + ' RAKİP' : D.takim ? 'KLAN YENİLDİ' : D.altin ? 'ALTIN GİTTİ' : 'YENİLDİN', D.sonsuz ? 'Sonsuz Yol bitti' : D.takim ? D.takim.skor[0] + ' – ' + D.takim.skor[1] : D.altin ? '−' + Math.min(D.altin.bahis, kayit.altin) + ' altın' : 'Tekrar dene', '#ff6b7d', true);
        sonra(0.3, function () { Ses.cal('yenilgi', { ses: 1 }); });
      }
    }
    // yıldız ve kilit yalnız Dojo Yolu düellolarında
    var yildiz = 0;
    if (kazandi && normal) {
      yildiz = 1 + (D.senCan >= 50 ? 1 : 0) + (D.senCan >= 80 && D.istat.yanlis <= 2 ? 1 : 0);
      if (!D.r.gunluk) {
        kayit.istat.zafer++;
        D.ilkZafer = !kayit.yildiz[D.r.id];
        kayit.yildiz[D.r.id] = Math.max(kayit.yildiz[D.r.id] || 0, yildiz);
        if (D.kelime) {
          var pk = paketBul(D.r.id), sp = pk && sonrakiPaket(pk);
          D.yeniPaket = sp && !kayit.acik[sp.id] && paketAcikMi(sp) ? sp : null;
        } else {
          var s = D.r.final ? null : sonrakiRakip(D.r);
          if (s) { D.yeniDojo = !rakipAcikMi(s); kayit.acik[s.id] = true; }
        }
      }
    }
    if (D.ilk) kayit.rehber = true;
    if (D.kelime) kayit.kelRehber = true;
    // 0.6: ofke biter, rekorlar, görevler, üst üste yenilgi sayacı, kıl payı / kusursuz zafer bonusu
    if (D.ofke) { D.ofke = false; $('ofke-cerceve').className = ''; }
    D.rekorKomboYeni = D.enKombo >= 5 && D.enKombo > (kayit.rekor.kombo || 0);
    kayit.rekor.kombo = Math.max(kayit.rekor.kombo || 0, D.enKombo);
    if (kazandi && !D.antrenman && !D.hiz && !D.gc) gorevIlerle('zafer', 1);
    if (kazandi && D.kelime) gorevIlerle('kelimeDojo', 1);
    if (D.antrenman) gorevIlerle('tekrar', 1);
    if (D.gc) gorevIlerle('gc', 1);
    gorevIlerle('kombo', D.enKombo);
    if (!kayit.yenilgiSeri) kayit.yenilgiSeri = {};
    if (normal && !D.kelime) { if (kazandi) delete kayit.yenilgiSeri[D.r.id]; else kayit.yenilgiSeri[D.r.id] = (kayit.yenilgiSeri[D.r.id] || 0) + 1; }
    D.bonus = [];
    if (kazandi && !D.antrenman && !D.hiz && !D.altin && !D.gc) {
      if (D.senCan > 0 && D.senCan <= 25) D.bonus.push(['SON NEFESTE ZAFER', 30]);
      else if (D.senCan >= 100) D.bonus.push(['KUSURSUZ ZAFER · hiç hasar almadın', 20]);
      if (D.dirildi) D.bonus.push(['Dirilip kazandın', 15]);
    }
    if (D.rekorKomboYeni) D.bonus.push(['YENİ KOMBO REKORU · x' + D.enKombo, 20]);
    // ödüller
    var xp = 0, altin = 0, ist = D.istat;
    if (D.gc) { var kz0 = D.gc.sonuc.filter(function (h) { return h === 0; }).length; xp = 25 + 12 * kz0 + 2 * ist.dogru; altin = 20 + 8 * kz0 + (kz0 === 5 ? 30 : 0); }
    else if (D.antrenman) { xp = 10 * D.antrenman.kuyruk.length + 5 * D.antrenman.hatirlanan; altin = 10; }
    else if (D.hiz) { D.rekorYeni = D.hiz.skor > (kayit.rekor.hiz || 0); kayit.rekor.hiz = Math.max(kayit.rekor.hiz || 0, D.hiz.skor); xp = Math.round(D.hiz.skor / 8); altin = Math.round(D.hiz.skor / 30); }
    else if (D.sonsuz) { var n = D.sonsuz.sayi; D.rekorYeni = n > (kayit.rekor.sonsuz || 0); kayit.rekor.sonsuz = Math.max(kayit.rekor.sonsuz || 0, n); xp = 20 + n * 30 + ist.dogru; altin = 5 + n * 10; }
    else if (D.altin) { altinSonucuUygula(kazandi); xp = 20 + 3 * ist.dogru + (kazandi ? 15 : 0); altin = 0; }
    else if (D.takim) { takimSonucuUygula(kazandi); xp = 25 + 8 * D.takim.skor[0] + ist.dogru; altin = kazandi ? 60 + 20 * D.takim.skor[0] : 15; }
    else if (D.kelime) {
      var yk = D.kelime.ogrenilen.length;
      if (kazandi) { xp = 20 + 5 * yk + 2 * ist.dogru + 10 * yildiz; altin = 15 + 8 * yildiz + (D.ilkZafer ? 20 : 0); }
      else { xp = 8 + 2 * yk + ist.dogru; altin = 5; }
    }
    else if (kazandi) {
      xp = 30 + 3 * ist.dogru + 8 * ist.kusursuz + 5 * ist.savOk + 10 * yildiz; altin = 20 + 10 * yildiz + (D.ilkZafer ? 30 : 0);
      if (D.r.gunluk) { xp *= 2; altin += 50; kayit.gunluk.tarih = bugun(); }
    } else { xp = 10 + ist.dogru; altin = 5; }
    var seriBonus = seriGuncelle();
    D.seriBonus = seriBonus;
    D.bonus.forEach(function (b) { altin += b[1]; });
    D.odul = odulVer(xp, altin + seriBonus);
    D.yildiz = yildiz; D.kazandi = kazandi;
    D.yeniMeydan = !D.altin && altinKontrol();
    var parcaL = kazandi && normal && D.r.usta === 2 && BOLUM[D.r.lvl] && !D.r.final && D.ilkZafer ? D.r.lvl : null;
    if (kazandi && D.r.final) { hikaye().finalBekliyor = true; kaydet(); }
    sonra(1.4, function () { if (parcaL) parcaSahnesi(parcaL, sonucGoster); else sonucGoster(); });
  }

  function hataKaydet(en, tr, dogru, secilen) {
    kayit.hatalar.push({ en: en, tr: tr, d: dogru, s: secilen, t: Date.now() });
    if (kayit.hatalar.length > 200) kayit.hatalar.splice(0, kayit.hatalar.length - 200);
  }

  /* ================================================================ sonuç ve menüler */
  function sonucGoster() {
    if (!D) return;
    if (D.gc) { gcSonuc(D); return; }
    var d = D, ic = '', i, o = d.odul;
    var baslik, sinif, alt;
    if (d.hiz) { baslik = d.hiz.skor + ''; sinif = 'zafer'; alt = 'Hız Düellosu · ' + (d.rekorYeni ? 'YENİ REKOR!' : 'Rekor ' + kayit.rekor.hiz); }
    else if (d.antrenman) { baslik = 'TAMAM'; sinif = 'zafer'; alt = 'Antrenman · ' + d.antrenman.hatirlanan + ' / ' + d.antrenman.kuyruk.length + ' hatırladın'; }
    else if (d.sonsuz) { baslik = d.sonsuz.sayi + ' RAKİP'; sinif = d.sonsuz.sayi ? 'zafer' : 'yenilgi'; alt = 'Sonsuz Yol · ' + (d.rekorYeni ? 'YENİ REKOR!' : 'Rekor ' + kayit.rekor.sonsuz); }
    else if (d.kelime) { baslik = d.kazandi ? 'ZAFER' : 'YENİLDİN'; sinif = d.kazandi ? 'zafer' : 'yenilgi'; alt = 'Kelime Dojosu · ' + kacis(d.r.world) + ' · ' + d.r.lvl; }
    else if (d.altin) { baslik = d.kazandi ? (d.altin.zorunlu ? 'KORUDUN' : 'KAZANDIN') : 'KAYBETTİN'; sinif = d.kazandi ? 'zafer' : 'yenilgi'; alt = (d.altin.arena ? 'Altın Arenası · ' : 'Altın Düellosu · ') + kacis(d.r.name); }
    else if (d.takim) { baslik = d.kazandi ? 'KLAN ZAFERİ' : 'KLAN YENİLDİ'; sinif = d.kazandi ? 'zafer' : 'yenilgi'; alt = 'Takım Savaşı · ' + d.takim.skor[0] + ' – ' + d.takim.skor[1] + ' · ' + kacis(d.takim.onlar.ad); }
    else { baslik = d.kazandi ? 'ZAFER' : 'YENİLDİN'; sinif = d.kazandi ? 'zafer' : 'yenilgi'; alt = (d.r.gunluk ? 'Günlük Düello · ' : '') + kacis(d.r.name) + ' · ' + d.r.lvl + ' · ' + kacis(tema.ad); }
    // neredeyse yeniyordum: rakibin canı azken yenilen oyuncuya ne kadar yaklaştığı gösterilir
    var yakinOran = d.rakipMax ? d.rakipCan / d.rakipMax : 1;
    var yakin = !d.kazandi && !d.hiz && !d.antrenman && !d.sonsuz && !d.takim && yakinOran <= 0.35;
    if (yakin) { baslik = yakinOran <= 0.12 ? 'KIL PAYI!' : 'ÇOK YAKINDIN!'; sinif = 'yenilgi yakin'; }
    ic += '<div class="sonuc-baslik d ' + sinif + '">' + baslik + '</div>';
    ic += '<div class="sonuc-alt">' + alt + '</div>';
    if (yakin) {
      var kalanKelime = Math.max(1, Math.ceil(d.rakipCan / 3.2));
      ic += '<div class="yakin-kutu"><div class="yakin-ust"><span>Rakibin canı</span><b>%' + Math.max(1, Math.round(yakinOran * 100)) + '</b></div><div class="yakin-bar"><i style="width:' + Math.max(2, Math.round(yakinOran * 100)) + '%"></i></div>' +
        '<p>' + (kalanKelime <= 1 ? 'Tek bir doğru kelime yeterdi!' : 'Sadece ' + kalanKelime + ' doğru kelime daha yeterdi!') + '</p></div>';
    }
    // rakibin son sözü: yenilince laf sokar (kıl payıysa "az kalsın" der), yenince boyun eğer
    var lafS = d.huy && !d.hiz && !d.sonsuz && !d.takim ? lafSec(d.r, d.kazandi ? 'yenildi' : yakin ? 'kil' : 'yendi', d.huy) : null;
    if (lafS) ic += '<div class="laf-sonuc ' + lafS.huy + '" style="--laf-renk:' + d.r.color + '"><canvas id="laf-portre" width="112" height="112"></canvas>' +
      '<div class="ls-ic"><span class="ls-ad">' + kacis(d.r.name) + ' · ' + kacis(HUYLAR[lafS.huy].ad) + '</span><b lang="en">“' + kacis(lafS.en) + '”</b><small>' + kacis(lafS.tr) + '</small></div>' +
      '<button class="dinle" data-en="' + kacis(lafS.en) + '" data-huy="' + lafS.huy + '">' + hoparlor() + '</button></div>';
    if (!d.kazandi && kayit.yenilgiSeri && kayit.yenilgiSeri[d.r.id] >= 2 && !d.kelime) ic += '<div class="sonuc-alt" style="color:#9ff0c8">Usta desteği hazır: rövanşta rakip %15 yorgun gelecek.</div>';
    if (d.bonus && d.bonus.length) {
      ic += '<div class="bonuslar">';
      d.bonus.forEach(function (b) { ic += '<div class="bonus-satir"><span>' + kacis(b[0]) + '</span><b>' + ALTIN_IK + '+' + b[1] + '</b></div>'; });
      ic += '</div>';
    }
    if (d.altinSonuc) ic += '<div class="bahis' + (d.altinSonuc.kazandi ? '' : ' kayip') + '">' + ALTIN_IK + '<b>' + (d.altinSonuc.kazandi ? '+' : '−') + d.altinSonuc.bahis + '</b><span>' + (d.altinSonuc.kazandi ? (d.altin.zorunlu ? 'altının güvende, haydudun altını senin' : 'rakibin altını senin') : 'altın rakibe gitti') + '</span></div>';
    if (d.takimSonuc) {
      ic += '<div class="takim-sonuc">' + amblemSvg(kayit.klan.amblem, kayit.klan.renk, 40) + '<b>' + d.takim.skor[0] + ' – ' + d.takim.skor[1] + '</b>' + amblemSvg(d.takim.onlar.amblem, d.takim.onlar.renk, 40) + '</div>';
      ic += '<div class="sonuc-alt" style="color:' + (d.takimSonuc.kupa >= 0 ? '#ffd98a' : '#ff8a95') + '">🏆 ' + (d.takimSonuc.kupa >= 0 ? '+' : '') + d.takimSonuc.kupa + ' kupa · ' + d.takimSonuc.lig + ' Ligi' + (d.takimSonuc.ligAtladi ? ' · LİG ATLADIN!' : '') + '</div>';
      ic += '<div class="liste">';
      d.takim.sonuclar.forEach(function (x, ti) { ic += '<div>' + (ti + 1) + '. tur · <b>' + kacis(d.takim.biz[ti].ad) + '</b> – ' + kacis(d.takim.onlar.uyeler[ti].ad) + ' <span style="float:right;color:' + (x ? '#9ff0c8' : '#ff8a95') + '">' + (x ? 'KAZANDI' : 'KAYBETTİ') + '</span></div>'; });
      ic += '</div>';
    }
    if (d.kazandi && !d.hiz && !d.antrenman && !d.sonsuz && !d.altin && !d.takim) { ic += '<div class="buyuk-yildiz">'; for (i = 0; i < 3; i++) ic += i < d.yildiz ? '<i>★</i>' : '★'; ic += '</div>'; }
    // ödüller
    if (o) {
      ic += '<div class="odul"><div class="xp">+' + o.xp + ' XP</div>' + (d.altin && !o.altin ? '' : '<div>' + ALTIN_IK + '+' + o.altin + '</div>') + '</div>';
      if (d.seriBonus) ic += '<div class="sonuc-alt" style="color:#ffb35a">' + kayit.seri.sayi + ' günlük seri ödülü: +' + d.seriBonus + ' altın</div>';
      if (d.tilsimHediye) ic += '<div class="sonuc-alt tilsim-hediye">' + TILSIM_IK + ' Hediye: Seri Tılsımı! Bir gün gelemezsen serini korur.</div>';
      var k1 = o.sonra, eskiOran = o.yukseldi ? 0 : clamp((o.eskiXp - k1.alt) / (k1.ust - k1.alt), 0, 1), yeniOran = clamp((kayit.xp - k1.alt) / (k1.ust - k1.alt), 0, 1);
      ic += '<div class="sonuc-xp"><div class="xp-ust"><span>' + kacis(k1.ad) + '</span><span>' + (kayit.xp - k1.alt) + ' / ' + (k1.ust - k1.alt) + ' XP</span></div><div class="xp-bar" style="--kusak:' + k1.renk + '"><i id="sonuc-xp" style="width:' + (eskiOran * 100) + '%"></i></div></div>';
    }
    // bu düelloda yapılan vuruşlar, yeni keşfedilenler, sıradaki açılacak vuruş, biten görevler
    var vs = d.vurusSay || {}, vsAnah = Object.keys(vs).filter(function (k) { return VURUS_DIZIN[k]; });
    if (vsAnah.length) {
      vsAnah.sort(function (a, b) { return VURUS_DIZIN[b].kademe - VURUS_DIZIN[a].kademe; });
      ic += '<div class="bolum">Vuruşların</div><div class="vurus-cipler">';
      vsAnah.forEach(function (k) { var yeni = d.kesfedilen && d.kesfedilen.indexOf(k) >= 0; ic += '<span class="vurus-cip k' + VURUS_DIZIN[k].kademe + (yeni ? ' yeni' : '') + '">' + kacis(VURUS_DIZIN[k].ad) + ' <b>×' + vs[k] + '</b>' + (yeni ? '<em>YENİ</em>' : '') + '</span>'; });
      ic += '</div>';
    }
    var skv = sonrakiKilitliVurus();
    if (skv && o) {
      var gerek = KUSAKLAR[skv.kusak] ? KUSAKLAR[skv.kusak].xp - kayit.xp : 0;
      ic += '<button class="sonraki-vurus" id="s-vurus"><span class="sv-ust">SIRADAKİ VURUŞ</span><b>' + kacis(skv.ad) + '</b><span class="sv-alt">' + (gerek > 0 ? kacis(KUSAKLAR[skv.kusak].ad) + '\'ta açılır · ' + gerek + ' XP kaldı' : 'Dükkânda açabilirsin') + '</span></button>';
    }
    if (d.bitenGorev && d.bitenGorev.length) ic += '<div class="sonuc-alt" style="color:#9ff0c8">✓ Görev tamam: ' + d.bitenGorev.map(kacis).join(' · ') + ' — ödülünü ana sayfadan al</div>';
    var top = d.istat.dogru + d.istat.yanlis;
    if (d.kelime) {
      var pi = paketIlerleme(paketBul(d.r.id));
      ic += '<div class="sonuc-xp"><div class="xp-ust"><span>Paket: ' + pi.tanisilan + ' tanıştın · ' + pi.ogrenilen + ' öğrendin</span><span>' + pi.ogrenilen + ' / ' + pi.toplam + '</span></div><div class="xp-bar" style="--kusak:#9ff0c8"><i style="width:' + Math.round(pi.ogrenilen / Math.max(1, pi.toplam) * 100) + '%"></i></div></div>';
      if (d.yeniPaket) ic += '<div class="sonuc-alt" style="color:#9ff0c8">Yeni paket açıldı: ' + kacis(d.yeniPaket.ad) + '</div>';
    }
    if (d.yeniDojo && d.kazandi) { var yd = sonrakiRakip(d.r); if (yd && yd.lvl !== d.r.lvl) ic += '<div class="sonuc-alt" style="color:#ffd98a">' + yd.lvl + ' seviyesi açıldı!</div>'; }
    ic += '<div class="istat">' +
      '<div><b>' + (top ? Math.round(d.istat.dogru / top * 100) : 0) + '%</b><span>Doğru kesiş</span></div>' +
      (d.kelime ? '<div><b>' + d.kelime.ogrenilen.length + '</b><span>Yeni kelime</span></div>' : d.antrenman ? '<div><b>' + d.antrenman.hatirlanan + ' / ' + d.antrenman.kuyruk.length + '</b><span>Hatırladın</span></div>' : '<div><b>' + d.istat.kusursuz + ' / ' + d.istat.cumle + '</b><span>Kusursuz cümle</span></div>') +
      (d.hiz ? '<div><b>' + d.istat.dogru + '</b><span>Doğru kelime</span></div>' : '<div><b>' + d.istat.savOk + ' / ' + d.istat.savTop + '</b><span>Savuşturulan hata</span></div>') +
      '<div><b>x' + d.enKombo + '</b><span>En uzun kombo</span></div></div>';
    if (d.hatalar.length) {
      ic += '<div class="bolum">' + (d.kelime ? 'Hataların · bu kelimeler yakında tekrar gelecek' : 'Hataların · Hata Defteri\'ne eklendi') + '</div><div class="liste">';
      d.hatalar.slice(0, 8).forEach(function (h) {
        var alt2 = h.tur === 'kelime' ? h.en + ' = ' + h.tr : h.en + (h.kural ? ' · ' + h.kural : '');
        ic += '<div><button class="dinle" data-en="' + kacis(h.en) + '">' + hoparlor() + '</button><s>' + kacis(h.secilen) + '</s> → <ins>' + kacis(h.dogru) + '</ins><small>' + kacis(alt2) + '</small></div>';
      });
      ic += '</div>';
    }
    if (d.kelime && d.kelime.ogrenilen.length) {
      ic += '<div class="bolum">Tanıştığın kelimeler</div><div class="liste">';
      d.kelime.ogrenilen.forEach(function (w) { var o = kelimeOrnek(w); ic += '<div><button class="dinle" data-en="' + kacis(w.en) + '">' + hoparlor() + '</button><b class="kd-en">' + kacis(w.en) + '</b> = ' + kacis(w.tr) + (w.pos ? ' <span class="kd-pos">' + kacis(w.pos) + '</span>' : '') + (o ? '<small>' + kacis(o.en) + '</small>' : '') + '</div>'; });
      ic += '</div>';
    }
    if (d.ogrenilen.length) {
      ic += '<div class="bolum">Kurduğun cümleler</div><div class="liste">';
      d.ogrenilen.slice(0, 12).forEach(function (q) { ic += '<div><button class="dinle" data-en="' + kacis(q.en) + '">' + hoparlor() + '</button>' + kacis(q.en) + '<small>' + kacis(q.tr) + '</small>' + tmDugme(q.en) + '</div>'; });
      ic += '</div>';
    }
    $('sonuc-ic').innerHTML = ic;
    var normal = !d.hiz && !d.antrenman && !d.sonsuz && !d.r.gunluk && !d.altin && !d.takim;
    var s = normal && !d.kelime && !d.r.final ? sonrakiRakip(d.r) : null, dip = '';
    if (d.yeniMeydan) dip += '<button class="btn d" id="s-haydut">Bir haydut altınına göz dikti!</button>';
    else if (d.takim) dip += '<button class="btn d" id="s-takim">Yeni takım savaşı</button>';
    else if (d.altin && d.altin.arena && kayit.altin >= 50) dip += '<button class="btn d" id="s-arena">Arenaya dön</button>';
    var pk = d.kelime ? paketBul(d.r.id) : null, kalanYeni = pk ? paketKelimeleri(pk.id).filter(function (w) { return !kayit.kel[w.k]; }).length : 0, sp = pk ? sonrakiPaket(pk) : null;
    if (d.yeniMeydan || d.takim || d.altin) { }
    else if (pk) {
      if (kalanYeni) dip += '<button class="btn d" id="s-kelime">Sıradaki kelimeler (' + kalanYeni + ' yeni)</button>';
      else if (sp && paketAcikMi(sp)) dip += '<button class="btn d" id="s-paket">Sonraki paket: ' + kacis(sp.ad) + '</button>';
      else dip += '<button class="btn d" id="s-kelime">Paketi tekrar et</button>';
    }
    else if (normal && d.kazandi && s && rakipAcikMi(s)) dip += '<button class="btn d" id="s-sonraki">Sonraki rakip: ' + kacis(s.name) + '</button>';
    else if (d.hiz || d.sonsuz) dip += '<button class="btn d" id="s-tekrar">Tekrar oyna</button>';
    else if (d.antrenman) dip += srsHazir().length ? '<button class="btn d" id="s-tekrar">Antrenmana devam</button>' : '';
    else if (!d.kazandi) dip += '<button class="btn d rovans' + (yakin ? ' parla' : '') + '" id="s-tekrar">' + (yakin ? 'RÖVANŞ · bu sefer bitir!' : 'RÖVANŞ') + '</button>';
    dip += '<div class="satirlar" style="margin-top:10px">' + (normal && d.kazandi && !pk ? '<button class="btn ikincil" id="s-tekrar">Tekrar</button>' : '') + '<button class="btn ikincil" id="s-harita">Ana sayfa</button></div>';
    $('sonuc-dip').innerHTML = dip;
    $('perde-sonuc').className = 'perde acik';
    var b;
    if ((b = $('s-sonraki'))) b.onclick = function () { perdeKapat(); dojoBaslat(s); };
    if ((b = $('s-haydut'))) b.onclick = function () { perdeKapat(); haritaAc(); };
    if ((b = $('s-takim'))) b.onclick = function () { perdeKapat(); takimSavasiBaslat(); };
    if ((b = $('s-arena'))) b.onclick = function () { perdeKapat(); haritaAc(); arenaAc(); };
    if ((b = $('s-kelime'))) b.onclick = function () { perdeKapat(); duelloBaslat(paketRakip(pk)); };
    if ((b = $('s-paket'))) b.onclick = function () { perdeKapat(); duelloBaslat(paketRakip(sp)); };
    if ((b = $('s-tekrar'))) b.onclick = function () {
      perdeKapat();
      if (d.hiz) hizBaslat(); else if (d.sonsuz) sonsuzBaslat(); else if (d.antrenman) antrenmanBaslat(); else duelloBaslat(d.r.gunluk ? gunlukRakip() : d.r, d.kazandi ? null : { rovans: true });
    };
    if ((b = $('s-vurus'))) b.onclick = function () { perdeKapat(); haritaAc(normal ? d.r.lvl : null); dukkanTur = 'vurus'; dukkanAc(); };
    $('s-harita').onclick = function () { perdeKapat(); if (pk) aktifYol = 'kelime'; else if (normal) aktifYol = 'cumle'; haritaAc(normal ? d.r.lvl : null); };
    Array.prototype.forEach.call($('sonuc-ic').querySelectorAll('.dinle'), function (el) { el.onclick = function () { var hy = HUYLAR[el.getAttribute('data-huy')]; Konus.soyle(el.getAttribute('data-en'), hy ? hy.ses : null); }; });
    if (lafS) { portreCiz($('laf-portre'), d.r.color, null, rakipKz(d.r)); setTimeout(function () { if ($('perde-sonuc').className.indexOf('acik') >= 0) Konus.soyle(lafS.en, lafS.ses); }, 900); }
    tmBagla($('sonuc-ic'));
    if (o) {
      setTimeout(function () { var x = $('sonuc-xp'); if (x) x.style.width = (yeniOran * 100) + '%'; }, 350);
      if (o.yukseldi) setTimeout(function () { kusakToreni(o.sonra); }, 1300);
    }
    // mağaza değerlendirmesi: yalnızca uygulamada, büyük bir zaferden sonra (3 yıldız, en az 5 zafer)
    if (d.kazandi && d.yildiz === 3 && kayit.istat.zafer >= 5 && !(o && o.yukseldi)) setTimeout(function () { Yerel.degerlendir(); }, 2500);
  }

  function gcSonuc(d) {
    var v = gcVeri(), o = d.odul, ic = '';
    if (!v) { haritaAc(); return; }
    ic += '<div class="sonuc-baslik d zafer">' + (v.kusursuz === 5 ? 'KUSURSUZ!' : v.kusursuz + '/5') + '</div>';
    ic += '<div class="sonuc-alt">Günün Cümlesi #' + v.no + ' · ' + v.sure + ' saniye</div>';
    ic += '<div class="gc-izgara">' + v.notlar.map(function (n, i) { return '<div style="--gc:' + GC_RENK[n] + ';animation-delay:' + (0.15 + i * 0.12) + 's"><b>' + GC_SEV[i] + '</b><span>' + ['kusursuz', '1–2 hata', '3+ hata', 'bitmedi'][n] + '</span></div>'; }).join('') + '</div>';
    if (o) ic += '<div class="odul"><div class="xp">+' + o.xp + ' XP</div><div>' + ALTIN_IK + '+' + o.altin + '</div></div>';
    if (d.seriBonus) ic += '<div class="sonuc-alt" style="color:#ffb35a">' + kayit.seri.sayi + ' günlük seri ödülü: +' + d.seriBonus + ' altın</div>';
    if (d.tilsimHediye) ic += '<div class="sonuc-alt tilsim-hediye">' + TILSIM_IK + ' Hediye: Seri Tılsımı! Bir gün gelemezsen serini korur.</div>';
    ic += '<div class="bolum">Bugünün cümleleri · yarın yenileri gelir</div><div class="liste">';
    d.gc.liste.forEach(function (e, i) {
      var n = gcNot(d.gc.sonuc[i]);
      ic += '<div><button class="dinle" data-en="' + kacis(e.s.en) + '">' + hoparlor() + '</button><span class="gc-etiket" style="background:' + GC_RENK[n] + '">' + e.l + '</span> ' + kacis(e.s.en) + '<small>' + kacis(e.s.tr) + '</small>' + tmDugme(e.s.en) + '</div>';
    });
    ic += '</div>';
    $('sonuc-ic').innerHTML = ic;
    $('sonuc-dip').innerHTML = '<button class="btn d parla" id="s-gc-paylas">Sonucunu paylaş</button><div class="satirlar" style="margin-top:10px"><button class="btn ikincil" id="s-gc-kart">Kartı gör</button><button class="btn ikincil" id="s-harita">Ana sayfa</button></div>';
    $('perde-sonuc').className = 'perde acik';
    $('s-gc-paylas').onclick = function () { gcPaylas(v); };
    $('s-gc-kart').onclick = function () { perdeKapat(); gcPencere(v); };
    $('s-harita').onclick = function () { perdeKapat(); haritaAc(); };
    Array.prototype.forEach.call($('sonuc-ic').querySelectorAll('.dinle'), function (el) { el.onclick = function () { Konus.soyle(el.getAttribute('data-en')); }; });
    tmBagla($('sonuc-ic'));
    if (o && o.yukseldi) setTimeout(function () { kusakToreni(o.sonra); }, 1300);
  }
  function hoparlor() { return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>'; }
  function perdeKapat() { $('perde-sonuc').className = 'perde'; $('perde-ayar').className = 'perde'; }

  function ekranGoster(id) {
    ['ekran-baslik', 'ekran-seviye', 'ekran-harita'].forEach(function (e) { $(e).className = 'ekran' + (e === id ? ' acik' : ''); });
    if (id) { hudGoster(false); D = null; $('kirmizi').className = ''; }
  }
  var aktifSekme = 'A1', aktifYol = 'cumle', aktifSinav = 'TOEFL', aktifHayat = 'BIZ', acikBolge = {};
  var SINAVLAR = ['TOEFL', 'IELTS', 'YDS', 'YOKDIL', 'TOEIC', 'CAMBRIDGE', 'PTE', 'DET'], HAYATLAR = ['BIZ', 'JOB', 'TRIP', 'TALK'];
  function sekmeOf(l) { return SINAVLAR.indexOf(l) >= 0 ? 'SINAV' : HAYATLAR.indexOf(l) >= 0 ? 'HAYAT' : l; }
  function aktifLvl() { return aktifSekme === 'SINAV' ? aktifSinav : aktifSekme === 'HAYAT' ? aktifHayat : aktifSekme; }
  var onizlemeOnbellek = {};
  function temaOnizleme(ad) {
    if (onizlemeOnbellek[ad]) return onizlemeOnbellek[ad];
    var w = 200, h = 360, k = 1.5;
    var c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
    var x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0);
    sahneCiz(x, w, h, TEMALAR[ad], k, 0);
    zeminCiz(x, w, h, Math.round(h * 0.868), TEMALAR[ad]);
    onizlemeOnbellek[ad] = c;
    return c;
  }
  function onizlemeCiz(cnv, ad) {
    var src = temaOnizleme(ad), x = cnv.getContext('2d');
    var A = cnv.width / cnv.height, sw = src.width, sh = sw / A, sy = clamp(src.height * 0.64 - sh / 2, 0, src.height - sh);
    x.drawImage(src, 0, sy, sw, sh, 0, 0, cnv.width, cnv.height);
  }
  function haritaSayaclar() {
    $('altin-say').lastChild.textContent = kayit.altin;
    $('seri-say').lastChild.textContent = (kayit.seri.gun === bugun() || kayit.seri.gun === dunTarih()) ? kayit.seri.sayi : 0;
  }
  function haritaAc(lvl) {
    D = null; zamanlayicilar = []; fx = []; klonlar = []; karartma.a = karartma.h = 0; etkiKare = 0; yavasSure = 0; zamanOlcek = 1;
    $('ofke-cerceve').className = ''; onizleme = null; $('onizleme').className = ''; lafGizle(true);
    var so = seriKoru(); if (so) haritaAc.seriOlay = so;
    Bildirim.planla();
    temaAyarla('ay'); kameraSifirla(10);
    ekranGoster('ekran-harita');
    Ses.muzik('menu');
    sen = oyuncuNinja(); sen.x = L.senX;
    if (lvl) { var sk = sekmeOf(lvl); if (sk === 'SINAV') aktifSinav = lvl; else if (sk === 'HAYAT') aktifHayat = lvl; aktifSekme = sk; }
    if (SEVIYELER.indexOf(aktifSekme) >= 0 && !seviyeAcikMi(aktifSekme)) aktifSekme = sonAcikSeviye();
    haritaSayaclar();
    var kb = kusakBilgi(), sonrakiK = KUSAKLAR[Math.min(KUSAKLAR.length - 1, kb.i + 1)];
    $('kusak-ad').textContent = kb.ad;
    $('kusak-kart').style.setProperty('--kusak', kb.renk === '#1c1c22' ? '#d6b062' : kb.renk);
    $('xp-dolu').style.width = (clamp((kayit.xp - kb.alt) / (kb.ust - kb.alt), 0, 1) * 100) + '%';
    $('xp-yazi').textContent = (kayit.xp - kb.alt) + ' / ' + (kb.ust - kb.alt) + ' XP' + (kb.siyah ? '' : ' · sonra ' + sonrakiK.ad);
    portreCiz($('kusak-portre'), oyuncuRenk(), kb.renk, oyuncuKz());
    var t = 0; for (var x in kayit.yildiz) t += kayit.yildiz[x];
    var ks = kelSayilar();
    $('toplam-yildiz').textContent = '★ ' + t;
    $('kelime-say').textContent = ks.ogrenildi;
    gcKartYaz();
    var gr = gunlukRakip(), gb = $('gunluk-btn');
    portreCiz($('gunluk-portre'), gr.color, null, rakipKz(gr));
    if (gunlukYapildi()) { gb.className = 'gunluk-kart bitti'; $('gunluk-ad').textContent = 'Bugünkü düello tamam'; $('gunluk-alt').textContent = 'Yarın yeni bir usta seni bekliyor'; $('gunluk-git').textContent = 'TAMAM'; }
    else { gb.className = 'gunluk-kart'; $('gunluk-ad').textContent = gr.name; $('gunluk-alt').textContent = '2 kat XP · +50 altın · ' + TEMALAR[gr.tema].ad; $('gunluk-git').textContent = 'SAVAŞ'; }
    var hz = srsHazir().length + kelHazir().length, bekleyen = kayit.tekrar.some(function (e) { return e.kutu < 6; }) || ks.tanis > ks.usta;
    var sir = Math.min(srsSiradaki() || Infinity, kelSiradaki() || Infinity);
    $('antrenman-yazi').textContent = hz ? hz + ' tekrar hazır' : bekleyen && isFinite(sir) ? 'Sıradaki tekrar ' + sureYaz(Math.max(60e3, sir - Date.now())) + ' sonra' : 'Öğrendiklerin burada tekrar edilir';
    var rz = $('antrenman-rozet'); rz.style.display = hz ? 'block' : 'none'; rz.textContent = hz;
    $('hiz-yazi').textContent = kayit.rekor.hiz ? 'Rekor ' + kayit.rekor.hiz : '60 saniye, en yüksek skor';
    $('sonsuz-yazi').textContent = kayit.rekor.sonsuz ? 'Rekor ' + kayit.rekor.sonsuz + ' rakip' : 'Kaç rakip yenebilirsin?';
    $('defter-say').textContent = kayit.tekrar.length;
    $('kd-say').textContent = ks.tanis;
    $('vk-say').textContent = acikVuruslar().length + ' / ' + VURUSLAR.length;
    var kl = kayit.klan;
    $('klan-yazi').textContent = kl ? kl.ad + ' · ' + klanLig(kl.kupa) : 'Yapay zekâ klanlarına karşı 5\'e 5';
    $('arena-yazi').textContent = kayit.altinD.kazanilan ? 'Kazanılan ' + kayit.altinD.kazanilan + ' altın' : 'Haydutlara karşı ödüllü düello';
    altinKontrol();
    var bk = kayit.altinD.bekleyen, hb = $('haydut-kart');
    if (bk) {
      hb.style.display = 'flex';
      $('haydut-ad').textContent = bk.ad + ' meydan okuyor';
      $('haydut-alt').textContent = bk.bahis + ' altın ortada · zorunlu düello';
      portreCiz($('haydut-kart-portre'), bk.renk, null, haydutRakip(bk).kz);
      clearTimeout(haritaAc.hT); haritaAc.hT = setTimeout(function () { if (ekranAcik('ekran-harita') && kayit.altinD.bekleyen && $('perde-altin').className.indexOf('acik') < 0) altinMeydanOkuma(); }, 650);
    } else hb.style.display = 'none';
    // hikâye kartı ve sıradaki hikâye sahnesi
    $('hikaye-kart').style.display = kayit.rehber ? 'block' : 'none';
    if (kayit.rehber) hikayeKartCiz();
    if (hikayeKontrol()) return;
    // günlük görevler ve günlük giriş ödülü
    $('gorev-kart').style.display = kayit.rehber ? 'block' : 'none';
    if (kayit.rehber) gorevCiz();
    if (!bk) {
      clearTimeout(haritaAc.gT);
      haritaAc.gT = setTimeout(function () {
        if (!ekranAcik('ekran-harita') || document.querySelector('.perde.acik')) return;
        var so = haritaAc.seriOlay; haritaAc.seriOlay = null;
        if (so) seriPencere(so, function () { setTimeout(function () { if (ekranAcik('ekran-harita') && !document.querySelector('.perde.acik')) girisKontrol(); }, 350); });
        else if (!girisKontrol()) bildirimSor();
      }, 500);
    }
    // seviye sekmeleri: A1–C2, Sınav, Hayat
    var sek = '';
    SEVIYELER.forEach(function (l) { var ac = seviyeAcikMi(l); sek += '<button data-l="' + l + '" class="' + (l === aktifSekme ? 'secili' : '') + (ac ? '' : ' kilit') + '">' + l + '</button>'; });
    sek += '<button data-l="SINAV" class="genis' + (aktifSekme === 'SINAV' ? ' secili' : '') + '">Sınav Yolu</button><button data-l="HAYAT" class="genis' + (aktifSekme === 'HAYAT' ? ' secili' : '') + '">Hayat İngilizcesi</button>';
    $('sekmeler').innerHTML = sek;
    Array.prototype.forEach.call($('sekmeler').children, function (b) {
      b.onclick = function () {
        var l = b.getAttribute('data-l');
        if (SEVIYELER.indexOf(l) >= 0 && !seviyeAcikMi(l)) { bilgiNotu('Bu seviye, önceki seviyenin ustasını yenince açılır.'); return; }
        Ses.cal('tik', { ses: 0.4 }); aktifSekme = l;
        Array.prototype.forEach.call($('sekmeler').children, function (c) { var on = c.getAttribute('data-l') === l; c.className = c.className.replace(/\s*secili/g, '') + (on ? ' secili' : ''); });
        yolCiz();
      };
    });
    yolCiz();
  }
  // seçili sekmenin içeriği: alt sekmeler (sınav / hayat), cümle-kelime seçimi, dojo ya da paket listesi
  function yolCiz() {
    var l = aktifLvl(), alt = $('alt-sekmeler');
    if (aktifSekme === 'SINAV' || aktifSekme === 'HAYAT') {
      var liste = aktifSekme === 'SINAV' ? SINAVLAR : HAYATLAR, h = '';
      liste.forEach(function (c) { h += '<button data-l="' + c + '" class="' + (c === l ? 'secili' : '') + '">' + kacis(seviyeAd(c)) + '</button>'; });
      alt.innerHTML = h; alt.style.display = 'flex';
      Array.prototype.forEach.call(alt.children, function (b) { b.onclick = function () { var c = b.getAttribute('data-l'); if (aktifSekme === 'SINAV') aktifSinav = c; else aktifHayat = c; Ses.cal('tik', { ses: 0.4 }); yolCiz(); }; });
    } else { alt.innerHTML = ''; alt.style.display = 'none'; }
    var dl = seviyeRakipleri(l), pl = seviyePaketleri(l), cs = 0, ws = 0;
    dl.forEach(function (r) { cs += (C.sentences[r.id] || []).length; });
    pl.forEach(function (p) { ws += (C.words[p.id] || []).length; });
    $('yol-sec').innerHTML = '<button data-y="cumle" class="' + (aktifYol === 'cumle' ? 'secili' : '') + '"><b>Cümle</b><span>' + dl.length + ' dojo</span></button>' +
      '<button data-y="kelime" class="' + (aktifYol === 'kelime' ? 'secili' : '') + '"><b>Kelime</b><span>' + pl.length + ' paket</span>' + (!kayit.kelRehber && kayit.rehber ? '<em class="yeni-chip">YENİ</em>' : '') + '</button>';
    Array.prototype.forEach.call($('yol-sec').children, function (b) { b.onclick = function () { aktifYol = b.getAttribute('data-y'); Ses.cal('tik', { ses: 0.4 }); yolCiz(); }; });
    var s = SEVIYE[l];
    $('seviye-bilgi').innerHTML = (s ? kacis(s.bilgi) : '') + '<span class="seviye-say">' + cs.toLocaleString('tr-TR') + ' cümle · ' + ws.toLocaleString('tr-TR') + ' kelime</span>';
    if (aktifYol === 'kelime') paketListeCiz(l); else dojoListeCiz(l);
  }
  function bolgeBaslik(ad, alt, acik, anahtar) {
    return '<button class="bolge-bas' + (acik ? ' acik' : '') + '" data-b="' + kacis(anahtar) + '"><span class="bolge-ad">' + kacis(ad) + '</span><span class="bolge-say">' + alt + '</span><i class="ok"></i></button>';
  }
  function bolgeOlaylari(l) {
    Array.prototype.forEach.call($('rakipler').querySelectorAll('.bolge-bas'), function (b) {
      b.onclick = function () { var k = b.getAttribute('data-b'), a = acikBolge[aktifYol + l]; acikBolge[aktifYol + l] = a === k ? '-' : k; Ses.cal('tik', { ses: 0.3 }); yolCiz(); };
    });
  }
  function dojoListeCiz(l) {
    var liste = seviyeRakipleri(l), siradaki = null, h = '';
    liste.forEach(function (r) { if (!siradaki && rakipAcikMi(r) && !kayit.yildiz[r.id]) siradaki = r; });
    var bolgeler = [], bm = {};
    liste.forEach(function (r) { var b = r.bolge || 'Dojolar'; if (!bm[b]) { bm[b] = { ad: b, l: [] }; bolgeler.push(bm[b]); } bm[b].l.push(r); });
    var secili = acikBolge['cumle' + l];
    if (!secili) { secili = siradaki ? siradaki.bolge : null; if (!secili) bolgeler.forEach(function (b) { if (b.l.some(rakipAcikMi)) secili = b.ad; }); if (!secili) secili = bolgeler[0].ad; }
    bolgeler.forEach(function (b) {
      var y = 0, acikSay = 0; b.l.forEach(function (r) { y += kayit.yildiz[r.id] || 0; if (kayit.yildiz[r.id]) acikSay++; });
      var acik = b.ad === secili;
      h += bolgeBaslik(b.ad, '★ ' + y + ' · ' + acikSay + '/' + b.l.length, acik, b.ad);
      if (!acik) return;
      h += '<div class="bolge-ic">';
      b.l.forEach(function (r) {
        var ac = rakipAcikMi(r), yy = kayit.yildiz[r.id] || 0, ys = '', tm = rakipTema(r);
        for (var i = 0; i < 3; i++) ys += i < yy ? '<i>★</i>' : '★';
        var chip = r.usta === 2 ? ' <em class="tekrar-chip usta-chip">SEVİYE USTASI</em>' : r.usta ? ' <em class="tekrar-chip usta-chip">USTA</em>' : '';
        var n = r.karma ? 'Bütün seviyeden karışık' : (C.sentences[r.id] || []).length + ' cümle';
        h += '<button class="rakip' + (ac ? '' : ' kilitli') + (r === siradaki ? ' siradaki' : '') + '" data-id="' + r.id + '" style="--rc:' + r.color + '">' +
          '<canvas class="yer" width="260" height="120" data-yer="' + tm + '"></canvas>' +
          '<canvas width="116" height="116" data-portre="' + r.id + '"></canvas>' +
          '<div class="bilgi"><b>' + kacis(r.name) + chip + '</b><span class="unvan">' + kacis(r.title ? r.title + ' · ' + r.world : r.world) + '</span><span class="kural">' + kacis(r.rule) + '</span><span class="yer-ad">' + kacis(TEMALAR[tm].ad) + ' · ' + n + '</span></div>' +
          '<div class="sag"><div class="yildizlar">' + ys + '</div><span class="git">' + (ac ? (yy ? 'TEKRAR' : 'DÜELLO') : 'KİLİTLİ') + '</span></div></button>';
      });
      h += '</div>';
    });
    $('rakipler').innerHTML = h;
    Array.prototype.forEach.call($('rakipler').querySelectorAll('canvas[data-portre]'), function (c) { portreCiz(c, rakipBul(c.getAttribute('data-portre'))); });
    Array.prototype.forEach.call($('rakipler').querySelectorAll('canvas.yer'), function (c) { onizlemeCiz(c, c.getAttribute('data-yer')); });
    Array.prototype.forEach.call($('rakipler').querySelectorAll('.rakip'), function (b) {
      b.onclick = function () {
        var r = rakipBul(b.getAttribute('data-id'));
        if (!rakipAcikMi(r)) { bilgiNotu('Önce bir önceki dojoyu yen.'); return; }
        Ses.cal('tik', { ses: 0.5 });
        dojoBaslat(r);
      };
    });
    bolgeOlaylari(l);
  }
  var PAKET_IK = '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6" stroke="#f5c96a" stroke-width="1.8"/><path d="M6 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2" stroke="#f5c96a" stroke-width="1.8"/><path d="M9 8h6M9 12h6M9 16h4" stroke="#fff" stroke-width="1.8"/></svg>';
  function paketListeCiz(l) {
    var pl = seviyePaketleri(l), siradaki = null, h = '';
    pl.forEach(function (p) { if (!siradaki && paketAcikMi(p)) { var q = paketIlerleme(p); if (q.tanisilan < q.toplam || !kayit.yildiz[p.id]) siradaki = p; } });
    var gruplar = [];
    for (var i = 0; i < pl.length; i += 10) gruplar.push(pl.slice(i, i + 10));
    var secili = acikBolge['kelime' + l];
    if (!secili) { gruplar.forEach(function (g, gi) { if (siradaki && g.indexOf(siradaki) >= 0) secili = 'g' + gi; }); if (!secili) secili = 'g0'; }
    gruplar.forEach(function (g, gi) {
      var o = 0, tt = 0; g.forEach(function (p) { var q = paketIlerleme(p); o += q.ogrenilen; tt += q.toplam; });
      var acik = secili === 'g' + gi;
      h += bolgeBaslik(gruplar.length > 1 ? g[0].ad + ' – ' + g[g.length - 1].ad : 'Kelime paketleri', o + ' / ' + tt + ' kelime', acik, 'g' + gi);
      if (!acik) return;
      h += '<div class="bolge-ic">';
      g.forEach(function (p) {
        var ac = paketAcikMi(p), q = paketIlerleme(p), yy = kayit.yildiz[p.id] || 0, ys = '';
        for (var i2 = 0; i2 < 3; i2++) ys += i2 < yy ? '<i>★</i>' : '★';
        var oran = Math.round(q.ogrenilen / Math.max(1, q.toplam) * 100);
        h += '<button class="rakip paket' + (ac ? '' : ' kilitli') + (p === siradaki ? ' siradaki' : '') + '" data-id="' + p.id + '" style="--rc:' + p.color + '">' +
          '<div class="paket-ik">' + PAKET_IK + '</div>' +
          '<div class="bilgi"><b>' + kacis(p.ad) + '</b><span class="unvan">' + kacis(p.ilk + ' – ' + p.son) + ' · ' + q.toplam + ' kelime</span>' +
          '<div class="paket-bar"><i style="width:' + oran + '%"></i></div><span class="kural">' + (q.tanisilan ? q.ogrenilen + ' / ' + q.toplam + ' öğrenildi' : 'Henüz başlamadın') + '</span></div>' +
          '<div class="sag"><div class="yildizlar">' + ys + '</div><span class="git">' + (ac ? (q.tanisilan >= q.toplam ? 'TEKRAR' : 'ÖĞREN') : 'KİLİTLİ') + '</span></div></button>';
      });
      h += '</div>';
    });
    $('rakipler').innerHTML = h;
    Array.prototype.forEach.call($('rakipler').querySelectorAll('.paket'), function (b) {
      b.onclick = function () {
        var p = paketBul(b.getAttribute('data-id'));
        if (!paketAcikMi(p)) {
          var lp = seviyePaketleri(p.lvl), o = lp[lp.indexOf(p) - 1];
          if (!o) { bilgiNotu('Bu seviye açılınca kelime paketleri de açılır.'); return; }
          var qq = paketIlerleme(o);
          bilgiNotu(kayit.yildiz[o.id] ? 'Önce "' + o.ad + '" paketinin yarısını öğren (' + qq.ogrenilen + ' / ' + Math.ceil(qq.toplam / 2) + ').' : 'Önce "' + o.ad + '" paketinde bir düello kazan.');
          return;
        }
        Ses.cal('tik', { ses: 0.5 });
        duelloBaslat(paketRakip(p));
      };
    });
    bolgeOlaylari(l);
  }
  function bilgiNotu(m) {
    var el = $('ipucu'); el.firstChild.textContent = m; el.style.display = 'block'; el.style.top = 'auto'; el.style.bottom = '30px';
    clearTimeout(bilgiNotu.t); bilgiNotu.t = setTimeout(function () { el.style.display = 'none'; el.style.bottom = ''; }, 2200);
  }
  function portreCiz(cnv, renk, kusakRenk, kz) {
    if (renk && renk.color) { if (!kz) kz = rakipKz(renk); renk = renk.color; }
    kz = kz || { kiyafet: 'gece', kafa: 'bant', kilic: 'celik' };
    var x = cnv.getContext('2d'), s = cnv.width;
    x.clearRect(0, 0, s, s);
    x.save(); x.beginPath(); x.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); x.clip();
    var bg = x.createRadialGradient(s * 0.5, s * 0.3, s * 0.05, s * 0.5, s * 0.5, s * 0.62);
    bg.addColorStop(0, koyu(renk, 0.75)); bg.addColorStop(0.55, koyu(renk, 0.3)); bg.addColorStop(1, '#0a0715');
    x.fillStyle = bg; x.fillRect(0, 0, s, s);
    leke(x, s * 0.6, s * 0.34, s * 0.32, s * 0.32, '#ffe8cc', 0.35);
    var n = new Ninja(1, renk); n.kz = kz;
    var J = n.eklemler(POZ.hazir, s * 0.35, 0, { B: s * 2.1, zemin: s * 2.15 });
    for (var i = 0; i < 70; i++) { n.zaman += 1 / 60; n.kumasGuncelle(J); }
    x.save(); x.translate(s * 0.014, -s * 0.014);
    n.figur(x, J, { arka: 'rgba(205,208,255,0.45)', on: 'rgba(205,208,255,0.6)', kumas: 'rgba(205,208,255,0.45)', kilic: 'rgba(205,208,255,0.6)', detay: false, kafa: kz.kafa });
    x.restore();
    var ky = KIYAFET_RENK[kz.kiyafet];
    var gr = x.createLinearGradient(s, 0, 0, s); gr.addColorStop(0, ky ? ky.ust : '#2c2646'); gr.addColorStop(0.5, ky ? ky.orta : '#0e0c18'); gr.addColorStop(1, ky ? ky.alt : '#050409');
    n.figur(x, J, { arka: ky ? ky.arka : '#060509', on: gr, kumas: renk, kumasK: koyu(renk, 0.55), kusak: kusakRenk, kilic: 'metal', goz: renk, detay: true, kafa: kz.kafa, zirh: ky && ky.zirh, zirhKoyu: ky && ky.zirhKoyu });
    x.restore();
    x.strokeStyle = rgba(renk, 0.95); x.lineWidth = s * 0.045; x.beginPath(); x.arc(s / 2, s / 2, s / 2 - s * 0.024, 0, Math.PI * 2); x.stroke();
  }

  function bildirimAyarCiz(duraklat) {
    var satir = $('ayar-bildirim'); if (!satir) return;
    var var_ = Bildirim.destek() && !duraklat;
    satir.style.display = var_ ? 'block' : 'none'; if (!var_) return;
    var ac = !!kayit.ayar.bildirim, sa = kayit.ayar.bildirimSaat || '19:30';
    satir.innerHTML = '<div class="ayar"><span>Günlük hatırlatma<small>' + (ac ? 'Her gün ' + sa + ' civarı · günde en çok 1' : 'Serin tehlikedeyken haber veririm') + '</small></span><button class="anahtar' + (ac ? ' acik' : '') + '" id="a-bildirim"></button></div>' + (ac ? saatSecici('ayar-saat', sa) : '');
    $('a-bildirim').onclick = function () {
      if (kayit.ayar.bildirim) { Bildirim.kapat(); bildirimAyarCiz(); return; }
      Bildirim.ac(function (ok) { if (!ok) bilgiNotu('Bildirim izni kapalı. Telefonunun Ayarlar > Ninja English > Bildirimler bölümünden açabilirsin.'); bildirimAyarCiz(); });
    };
    if (ac) saatBagla('ayar-saat', function (s2) { kayit.ayar.bildirimSaat = s2; kaydet(); Bildirim.planla(); bildirimAyarCiz(); });
  }
  function ayarAc(duraklat) {
    if (duraklat && D) D.durdu = true;
    $('ayar-baslik').textContent = duraklat ? 'Duraklatıldı' : 'Ayarlar';
    bildirimAyarCiz(duraklat);
    Array.prototype.forEach.call(document.querySelectorAll('.anahtar[data-ayar]'), function (a) {
      var k = a.getAttribute('data-ayar');
      a.className = 'anahtar' + (kayit.ayar[k] ? ' acik' : '');
      a.onclick = function () { kayit.ayar[k] = !kayit.ayar[k]; kaydet(); a.className = 'anahtar' + (kayit.ayar[k] ? ' acik' : ''); Ses.ayarla(); };
    });
    var sf = $('a-sifirla'); if (sf) { sf.textContent = 'İlerlemeyi sıfırla'; sf.onclick = function () { if (sf.getAttribute('data-onay') === '1') { try { localStorage.removeItem(KAYIT); } catch (e) { } location.reload(); return; } sf.setAttribute('data-onay', '1'); sf.textContent = 'Emin misin? Her şey silinir · tekrar dokun'; setTimeout(function () { sf.setAttribute('data-onay', '0'); sf.textContent = 'İlerlemeyi sıfırla'; }, 3500); }; }
    $('a-gizlilik').onclick = function () { metinAc('gizlilik'); };
    $('a-hakkinda').onclick = function () { metinAc('hakkinda'); };
    $('ayar-linkler').style.display = duraklat ? 'none' : 'flex';
    var dersR = duraklat && D && D.r && dersVarMi(D.r) && !D.hiz && !D.sonsuz && !D.altin && !D.takim ? D.r : null;
    var uyari = duraklat && D && (D.altin || D.takim || D.gc) ? (D.altin ? 'Çıkarsan ortadaki ' + D.altin.bahis + ' altını kaybedersin.' : D.gc ? 'Çıkarsan bugünkü hakkın biter; kalan cümleler kırmızı sayılır.' : 'Çıkarsan takım savaşını kaybedersin.') : '';
    $('ayar-uyari').textContent = uyari; $('ayar-uyari').style.display = uyari ? 'block' : 'none';
    var dip = duraklat
      ? '<button class="btn d" id="a-devam">Devam</button>' + (dersR ? '<button class="btn ikincil" id="a-ders">Dersi gör</button>' : '') + '<button class="btn ikincil" id="a-harita">Düellodan çık</button>'
      : '<button class="btn d" id="a-kapat">Tamam</button>';
    $('ayar-dip').innerHTML = dip;
    $('perde-ayar').className = 'perde acik';
    var b;
    if ((b = $('a-devam'))) b.onclick = function () { perdeKapat(); if (D) D.durdu = false; };
    if ((b = $('a-ders'))) b.onclick = function () { perdeKapat(); dersAc(dersR, null, function () { ayarAc(true); }); };
    if ((b = $('a-harita'))) b.onclick = function () {
      perdeKapat();
      // altın düellosundan ya da takım savaşından kaçmak yenilgi sayılır
      if (D && D.mod !== 'bitti' && D.altin) altinSonucuUygula(false);
      if (D && D.mod !== 'bitti' && D.takim) takimSonucuUygula(false);
      if (D && D.mod !== 'bitti' && D.gc) { var G1 = gcDurum(); if (G1) { G1.bitti = true; kaydet(); } }
      var l = D && D.r && SEVIYE[D.r.lvl] ? D.r.lvl : null; if (D && D.kelime) aktifYol = 'kelime'; haritaAc(l);
    };
    if ((b = $('a-kapat'))) b.onclick = perdeKapat;
  }

  // mağaza görselleri: uygulama simgesi, Android katmanlı simge, açılış ekranı (oyunun kendi çizim motoruyla)
  function simgeCiz(cnv, tur) {
    var x = cnv.getContext('2d'), w = cnv.width, h = cnv.height, s = Math.min(w, h);
    x.clearRect(0, 0, w, h);
    var arkaplan = tur !== 'on';
    if (arkaplan) {
      var gr = x.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#120c30'); gr.addColorStop(0.55, '#33205f'); gr.addColorStop(1, '#0b0c22');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
      if (tur === 'acilis') { x.fillStyle = '#0b0c22'; x.fillRect(0, 0, w, h); }
    }
    var cx = w / 2, cy = h / 2, k = tur === 'acilis' ? 0.34 : tur === 'on' ? 0.62 : 1;
    var S = s * k, ox = cx - S / 2, oy = cy - S / 2;
    if (tur !== 'on') {
      // ay ve ışıması
      var mx = ox + S * 0.52, my = oy + S * 0.46, mr = S * 0.34;
      var hl = x.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 1.9); hl.addColorStop(0, 'rgba(255,214,150,0.35)'); hl.addColorStop(1, 'rgba(255,214,150,0)');
      x.fillStyle = hl; x.fillRect(mx - mr * 2, my - mr * 2, mr * 4, mr * 4);
      var ag = x.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
      ag.addColorStop(0, '#fff6e0'); ag.addColorStop(0.7, '#ffe6bc'); ag.addColorStop(1, '#f2c98e');
      x.fillStyle = ag; x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(200,160,110,0.18)';
      [[-0.3, -0.2, 0.12], [0.25, 0.15, 0.09], [0.05, 0.4, 0.07], [-0.4, 0.3, 0.06]].forEach(function (c) { x.beginPath(); x.arc(mx + c[0] * mr, my + c[1] * mr, c[2] * mr, 0, Math.PI * 2); x.fill(); });
      // uzak dağ
      if (tur !== 'acilis') x.fillStyle = 'rgba(40,24,80,0.9)'; else x.fillStyle = 'rgba(0,0,0,0)'; x.beginPath(); x.moveTo(ox - S, oy + S * 0.86);
      for (var i = 0; i <= 12; i++) x.lineTo(ox + S * i / 12, oy + S * (0.74 + Math.sin(i * 1.7) * 0.04 + (i % 3) * 0.015));
      x.lineTo(ox + S * 2, oy + S * 2); x.lineTo(ox - S, oy + S * 2); x.closePath(); x.fill();
      if (tur !== 'acilis') { x.fillStyle = '#0b0a1c'; x.fillRect(0, oy + S * 0.9, w, h); }
    }
    if (tur === 'arka') return;
    // ninja: ayın önünde kılıç savuran siluet, arkasında kılıç izi
    var n = new Ninja(1, '#ff5a3c'); n.kz = { kiyafet: 'gece', kafa: 'bant', kilic: 'celik' }; n.kusakRenk = '#f2f2f2';
    var B = S * 0.64, nx = ox + S * 0.4, zem = oy + S * 0.86;
    var J = n.eklemler(POZ.vurus, nx, 0, { B: B, zemin: zem });
    for (var q = 0; q < 120; q++) { n.zaman += 1 / 60; n.kumasGuncelle(J); }
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    var ex = J.kf.h.x, ey = J.kf.h.y, R = B * 0.44;
    [[S * 0.075, 'rgba(90,170,255,0.3)'], [S * 0.032, 'rgba(180,225,255,0.75)'], [S * 0.012, 'rgba(255,255,255,0.98)']].forEach(function (L2) { x.strokeStyle = L2[1]; x.lineWidth = L2[0]; x.beginPath(); x.arc(ex, ey, R, -2.5, 1.35); x.stroke(); });
    x.restore();
    x.save(); x.translate(-S * 0.01, -S * 0.006);
    n.figur(x, J, { arka: 'rgba(255,226,180,0.55)', on: 'rgba(255,226,180,0.85)', kumas: 'rgba(255,226,180,0.55)', kilic: 'rgba(255,226,180,0.85)', detay: false, kafa: 'bant' });
    x.restore();
    var gg = x.createLinearGradient(nx + B * 0.3, oy, nx - B * 0.3, oy + S); gg.addColorStop(0, '#2c2646'); gg.addColorStop(0.5, '#0e0c18'); gg.addColorStop(1, '#050409');
    n.figur(x, J, { arka: '#060509', on: gg, kumas: '#ff5a3c', kumasK: koyu('#ff5a3c', 0.55), kusak: '#f2f2f2', kilic: 'metal', goz: '#ff5a3c', detay: true, kafa: 'bant' });
    if (tur === 'acilis') {
      x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.font = '900 ' + Math.round(s * 0.075) + 'px "NE Display", NE, sans-serif'; x.fillStyle = '#ffffff';
      x.fillText('NINJA', cx, oy + S * 1.22);
      x.font = '800 ' + Math.round(s * 0.034) + 'px NE, sans-serif'; x.fillStyle = '#f5c96a';
      x.fillText('E N G L I S H', cx, oy + S * 1.33);
    }
  }
  // gizlilik ve hakkında metinleri (mağaza için zorunlu bilgiler uygulamanın içinde de durur)
  var UYGULAMA = { ad: 'Ninja English', surum: '1.0.0', iletisim: '', paylasUrl: '' };
  function metinAc(tur) {
    var h;
    if (tur === 'gizlilik') {
      h = '<h2 class="baslik d" style="margin-top:0">Gizlilik</h2>' +
        '<p class="aciklama">' + UYGULAMA.ad + ' hiçbir kişisel veri toplamaz, hesap açtırmaz ve hiçbir sunucuya bilgi göndermez.</p>' +
        '<p class="aciklama"><b>Cihazında saklananlar:</b> ilerlemen (açılan dojolar, yıldızlar, XP, altın, kıyafetler, vuruşlar), kelime ve cümle tekrar kayıtların ve ayarların. Bunlar yalnızca bu cihazdaki oyun kaydında durur; uygulamayı silince ya da Ayarlar\'dan “İlerlemeyi sıfırla”ya dokununca tamamen silinir.</p>' +
        '<p class="aciklama"><b>Sesli okuma:</b> İngilizce cümleler cihazının kendi konuşma sesiyle okunur; metin bizim sunucumuza gitmez.</p>' +
        '<p class="aciklama"><b>Hatırlatmalar:</b> izin verirsen günlük hatırlatmalar yalnız bu cihazda planlanır; hiçbir sunucuya bilgi gitmez. Ayarlar\'dan kapatabilirsin.</p>' +
        '<p class="aciklama"><b>Reklam, analiz, takip:</b> yok. Üçüncü taraf takip kodu yok.</p>' +
        '<p class="aciklama"><b>Çocuklar:</b> Oyun her yaşa uygundur; çocuklardan veri toplanmaz.</p>' +
        (UYGULAMA.iletisim ? '<p class="aciklama"><b>İletişim:</b> ' + kacis(UYGULAMA.iletisim) + '</p>' : '') +
        '<p class="aciklama" style="opacity:.7">Privacy: ' + UYGULAMA.ad + ' collects no personal data. Progress is stored only on this device and can be deleted any time from Settings.</p>';
    } else {
      h = '<h2 class="baslik d" style="margin-top:0">' + UYGULAMA.ad + '</h2><p class="aciklama">Sürüm ' + UYGULAMA.surum + '</p>' +
        '<p class="aciklama">Kelimeleri kes, cümleleri kur, rakibinin hatalarını yakala. A1’den C2’ye 8.800 cümle, 10.700 kelime; sınav ve hayat İngilizcesi.</p>' +
        '<p class="aciklama"><b>Yazı tipi:</b> Inter — SIL Open Font License 1.1.<br><b>Müzik ve efektler:</b> oyun için sentezlendi, telif yok.<br><b>Sesli okuma:</b> cihazın konuşma motoru.</p>' +
        (UYGULAMA.iletisim ? '<p class="aciklama"><b>Destek:</b> ' + kacis(UYGULAMA.iletisim) + '</p>' : '');
    }
    $('metin-ic').innerHTML = h;
    $('perde-metin').className = 'perde acik';
    $('metin-kapat').onclick = function () { $('perde-metin').className = 'perde'; };
  }
  // Android geri tuşu ve uygulama arka plana geçince
  window.__NE_geri = function () {
    if (onizleme) { onizlemeBitir(); return; }
    if (sahneDurum) { sahneBitir(); return; }
    var acik = Array.prototype.filter.call(document.querySelectorAll('.perde.acik'), function () { return true; });
    if (acik.length) {
      var p = acik[acik.length - 1];
      if (p.id === 'perde-diril') { var hb = $('diril-hayir'); if (hb) hb.click(); return; }
      var b = p.querySelector('#metin-kapat, #dukkan-kapat, #a-devam, #a-kapat, #tore-tamam, #s-harita, #giris-al, .dip .btn.ikincil, .dip .btn');
      if (b) b.click(); else p.className = 'perde';
      return;
    }
    if (D && D.mod !== 'bitti' && D.mod !== 'diril') { ayarAc(true); return; }
    if (ekranAcik('ekran-seviye')) { ekranGoster('ekran-baslik'); return; }
    Yerel.cik();
  };
  window.__NE_arka = function (arka) {
    if (arka) { Ses.uyu(); Konus.sus(); if (D && D.mod !== 'bitti' && D.mod !== 'diril' && !D.durdu) ayarAc(true); }
    else Ses.uyan();
  };

  /* ================================================================ başlangıç akışı */
  $('oyna').onclick = function () {
    Ses.baslat(); Ses.uyan(); Konus.ac();
    Ses.muzik('menu');
    if (!kayit.baslangic) { if (!hikaye().giris) hikayeGiris(function () { ekranGoster('ekran-seviye'); }); else ekranGoster('ekran-seviye'); return; }
    haritaAc(sonAcikSeviye());
  };
  function sonAcikSeviye() { var s = 'A1'; SEVIYELER.forEach(function (l) { if (seviyeAcikMi(l)) s = l; }); return s; }
  Array.prototype.forEach.call(document.querySelectorAll('.secim'), function (b) {
    b.onclick = function () {
      var l = b.getAttribute('data-seviye'), li = SEVIYELER.indexOf(l);
      kayit.baslangic = l;
      C.rivals.forEach(function (r) { var ri = SEVIYELER.indexOf(r.lvl); if (ri >= 0 && ri < li) kayit.acik[r.id] = true; });
      (C.packs || []).forEach(function (p) { var pi = SEVIYELER.indexOf(p.lvl); if (pi >= 0 && pi < li) kayit.acik[p.id] = true; });
      kayit.acik[seviyeRakipleri(l)[0].id] = true;
      kaydet();
      aktifSekme = l;
      duelloBaslat(seviyeRakipleri(l)[0]);
    };
  });
  $('ayar-ac').onclick = function () { ayarAc(false); };
  $('gc-btn').onclick = function () { Ses.cal('tik', { ses: 0.5 }); if (gcBitti()) gcPencere(); else gcBaslat(); };
  $('seri-say').onclick = function () { Ses.cal('tik', { ses: 0.3 }); seriBilgi(); };
  $('durdur').onclick = function () { if (D && D.mod !== 'bitti' && D.mod !== 'diril') ayarAc(true); };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { Ses.uyu(); Konus.sus(); if (D && D.mod !== 'bitti' && D.mod !== 'diril' && !D.durdu) ayarAc(true); }
    else Ses.uyan();
  });
  window.addEventListener('resize', function () { var eskiW = W; boyutla(); karoResimOnbellek = {}; if (D) { sen.x = L.senX; rakip.x = L.rakipX; } if (Math.abs(eskiW - W) > 50) havaKur(); });

  /* ================================================================ ana döngü */
  var zaman = 0, sonT = 0, kareOrt = 0.016, kareSay = 0, kalpT = 0;
  function kare(ts) {
    requestAnimationFrame(kare);
    // __NE_CEKIM: tanıtım videosu çekimi (ağır çekimde kare kare görüntü alınır); oyunda kullanılmaz
    var hamDt = Math.min(window.__NE_CEKIM ? 0.6 : 0.05, Math.max(0, (ts - sonT) / 1000 || 0)); sonT = ts;
    var gercek = hamDt * (window.__NE_YAVAS || 1);
    if (window.__NE_CEKIM) window.__NE_SAAT = (window.__NE_SAAT || 0) + gercek;
    // uyarlanır kalite: yavaş cihazda önce çözünürlük, sonra efekt yoğunluğu düşer
    if (((D && !D.durdu) || onizleme || baslikta()) && hamDt > 0 && !document.hidden && !window.__NE_CEKIM) {
      kareOrt = kareOrt * 0.97 + hamDt * 0.03; kareSay++;
      if (kareSay > 60 && kareOrt > 0.024 && DPR_UST > 1) { DPR_UST = Math.max(1, (window.devicePixelRatio > 1.5 ? 1.5 : 1) - (DPR_UST <= 1.5 ? 0.5 : 0)); kareSay = 0; kareOrt = 0.016; boyutla(); karoResimOnbellek = {}; }
      else if (kareSay > 90 && kareOrt > 0.028 && DPR_UST <= 1 && !otoDusuk) { otoDusuk = true; kareSay = 0; kareOrt = 0.016; }
    }
    if (D && D.durdu) { ciz(0); return; }
    var dt = gercek;
    if (durak > 0) { durak -= gercek; dt = 0; }
    if (yavasSure > 0) { yavasSure -= gercek; dt *= zamanOlcek; if (yavasSure <= 0) zamanOlcek = 1; }
    zaman += dt;
    zamanlayicilarGuncelle(dt);
    animasyonlarGuncelle(dt);
    if (D) { karolarGuncelle(dt); sureGuncelle(dt); } else gosteriGuncelle(dt);
    sen.guncelle(dt); rakip.guncelle(dt);
    if (D && D.mod !== 'bitti' && !D.vsBekle) {
      // giriş ve geri sekme: ox yavaşça sıfıra döner (animasyon ya da vuruş yoksa)
      if (!animasyonlar.length) { if (!sen.eylem) sen.ox *= Math.pow(0.0005, dt); if (!rakip.eylem) rakip.ox *= Math.pow(0.0005, dt); }
    } else if (!D && acilis.bitti && !animasyonlar.length) {
      if (!sen.eylem) sen.ox *= Math.pow(0.001, dt); if (!rakip.eylem) rakip.ox *= Math.pow(0.001, dt);
    }
    // öfke aurası
    sen.aura += ((D && D.ofke ? 1 : 0) - sen.aura) * Math.min(1, dt * 5);
    // son can: kalp atışı
    if (D && D.senCan > 0 && D.senCan <= 30 && D.mod !== 'bitti' && D.mod !== 'diril' && !D.durdu) { kalpT -= gercek; if (kalpT <= 0) { kalpT = D.senCan <= 15 ? 0.75 : 1.05; Ses.sentez('kalp', { ses: 0.42 }); } } else kalpT = 0;
    fxGuncelle(dt); klonGuncelle(dt);
    karartma.a += (karartma.h - karartma.a) * Math.min(1, gercek * (karartma.hiz || 6));
    if (etkiKare > 0) etkiKare -= gercek;
    parcalarGuncelle(dt); parcaciklarGuncelle(dt); yazilarGuncelle(dt); dalgalarGuncelle(dt); ucanlarGuncelle(dt); havaGuncelle(gercek); kameraGuncelle(gercek);
    izGuncelle();
    for (var sj = 0; sj < sisler.length; sj++) { var sz = sisler[sj]; sz.x += sz.hiz * gercek; if (sz.x > 0) sz.x -= sz.w; }
    sarsinti *= Math.pow(0.002, gercek);
    flas = Math.max(0, flas - gercek * 2.2);
    ciz(dt);
  }
  var kam = { z: 1, x: 0, y: 0, hz: 1, hx: 0, hy: 0, hiz: 4 };
  function kamera(z, fx, fy, hiz) {
    kam.hz = z;
    var mx = (z - 1) * W / 2, my = (z - 1) * H / 2;
    kam.hx = clamp(-(fx - W / 2) * z, -mx, mx); kam.hy = clamp(-(fy - H / 2) * z, -my, my); kam.hiz = hiz || 4;
  }
  function kameraSifirla(hiz) { kam.hz = 1; kam.hx = 0; kam.hy = 0; kam.hiz = hiz || 3; }
  function kameraGuncelle(dt) { var k = 1 - Math.exp(-kam.hiz * dt); kam.z += (kam.hz - kam.z) * k; kam.x += (kam.hx - kam.x) * k; kam.y += (kam.hy - kam.y) * k; }
  function dunya(sx, sy) { g.setTransform(DPR, 0, 0, DPR, 0, 0); g.translate(W / 2 + kam.x + sx, H / 2 + kam.y + sy); g.scale(kam.z, kam.z); g.translate(-W / 2, -H / 2); }
  function ciz(dt) {
    var sk = kayit.ayar.sarsinti === false ? 0 : 1;
    var sx = sarsinti * sk > 0.3 ? rnd(-sarsinti, sarsinti) : 0, sy = sarsinti * sk > 0.3 ? rnd(-sarsinti, sarsinti) : 0;
    var menuOrtu = !D && (ekranAcik('ekran-harita') || ekranAcik('ekran-seviye'));
    dunya(0, 0);
    g.drawImage(arka, 0, 0, W, H);
    for (var si = 0; si < sisler.length; si++) { var ss = sisler[si]; g.drawImage(ss.img, ss.x, ss.y, ss.w, ss.h); g.drawImage(ss.img, ss.x + ss.w, ss.y, ss.w, ss.h); }
    dekorCiz();
    dunya(sx, sy);
    fxCiz(true);
    if (karartma.a > 0.005) { g.fillStyle = 'rgba(4,3,14,' + karartma.a + ')'; g.fillRect(-W, -H, W * 3, H * 3); }
    if (!menuOrtu) { rakip.ciz(); sen.ciz(); klonCiz(); kilicIziCiz(rakip); kilicIziCiz(sen); }
    dunya(0, 0);
    if (kam.z > 1.001) g.drawImage(on, 0, 0, W, H);
    else { var oy0 = Math.max(0, L.zemin - 40); g.drawImage(on, 0, Math.floor(oy0 * DPR), on.width, on.height - Math.floor(oy0 * DPR), 0, Math.floor(oy0 * DPR) / DPR, W, H - Math.floor(oy0 * DPR) / DPR); }
    dunya(sx, sy);
    havaCiz();
    kesiklerCiz(dt);
    dalgalarCiz();
    fxCiz(false);
    parcaciklarCiz();
    if (etkiKare > 0 && !menuOrtu) darbeKaresiCiz(sx, sy);
    yazilarCiz();
    if (gosteri.karo) gosteri.karo.ciz();
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.translate(sx, sy);
    if (D) {
      for (var i = 0; i < D.karolar.length; i++) D.karolar[i].ciz();
      parcalarCiz();
      ucanlarCiz();
      if (D.rehberEl) rehberEliCiz();
    } else parcalarCiz();
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    izCiz();
    if (menuOrtu) { g.fillStyle = 'rgba(8,7,22,0.66)'; g.fillRect(0, 0, W, H); }
    if (tema.simsek && simsek.a > 0.55) { g.fillStyle = 'rgba(210,225,255,' + ((simsek.a - 0.55) * 0.45) + ')'; g.fillRect(0, 0, W, H); }
    if (flas > 0 && etkiKare <= 0) { g.fillStyle = 'rgba(' + flasRenk + ',' + Math.min(0.6, flas) * (sk ? 1 : 0.3) + ')'; g.fillRect(0, 0, W, H); }
  }
  var gosteri = { karo: null };
  function rehberEliCiz() {
    var k = null;
    for (var i = 0; i < D.karolar.length; i++) if (D.karolar[i].dogru && !D.karolar[i].olu && D.karolar[i].faz === 'asili') k = D.karolar[i];
    if (!k) return;
    var p = (zaman % 1.4) / 1.4;
    var x1 = k.x - k.w * 0.9, y1 = k.y + 30, x2 = k.x + k.w * 0.9, y2 = k.y - 30;
    var e = easeInOut(clamp(p / 0.6, 0, 1));
    var x = x1 + (x2 - x1) * e, y = y1 + (y2 - y1) * e;
    g.globalAlpha = p < 0.75 ? 1 : (1 - p) / 0.25;
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x, y); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2; g.stroke();
    g.globalAlpha = 1;
  }

  // ilk kurulum
  boyutla();
  havaKur();
  gocEt();
  sen = oyuncuNinja();
  sen.x = L.senX; rakip.x = L.rakipX;
  rakip.renk = '#9b7bff';
  $('gunluk-btn').onclick = function () { if (gunlukYapildi()) { bilgiNotu('Bugünkü düelloyu tamamladın. Yarın yeni bir usta!'); return; } Ses.cal('tik', { ses: 0.5 }); duelloBaslat(gunlukRakip()); };
  $('mod-antrenman').onclick = function () { antrenmanBaslat(); };
  $('mod-hiz').onclick = function () { hizBaslat(); };
  $('mod-sonsuz').onclick = function () { sonsuzBaslat(); };
  $('mod-dukkan').onclick = function () { dukkanAc(); };
  $('mod-klan').onclick = function () { Ses.cal('tik', { ses: 0.5 }); klanAc(); };
  $('mod-arena').onclick = function () { Ses.cal('tik', { ses: 0.5 }); arenaAc(); };
  $('haydut-kart').onclick = function () { altinMeydanOkuma(); };
  $('defter-btn').onclick = function () { defterAc(); };
  $('zaman-btn').addEventListener('click', function (e) { e.stopPropagation(); zamanKullan(); });
  $('kd-btn').onclick = function () { kelimeDefteriAc(); };
  $('vk-btn').onclick = function () { Ses.cal('tik', { ses: 0.4 }); dukkanTur = 'vurus'; dukkanAc(); };
  requestAnimationFrame(kare);
  Yerel.baslat();
  $('onizleme').addEventListener('click', function () { onizlemeBitir(); });
  $('hikaye').addEventListener('click', function (e) { if (e.target.id === 'hk-gec') { sahneBitir(); return; } sahneIleri(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('pointerup', function () { Ses.uyan(); }, { passive: true });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  acilisBaslat();
  $('ekran-baslik').addEventListener('click', function (e) { if (e.target.id !== 'oyna') { Ses.baslat(); Ses.uyan(); Ses.muzik('menu'); acilisAtla(); } });
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('800 20px NE'), document.fonts.load('900 20px "NE Display"')]).then(function () { karoResimOnbellek = {}; }).catch(function () { });
  }
  // test ve hata ayıklama kancası
  window.__NE = {
    durum: function () { return D; }, kayit: function () { return kayit; }, L: L,
    baslik: function () { haritaAc(); ekranGoster('ekran-baslik'); temaAyarla('ay'); Ses.muzik('menu'); sen = oyuncuNinja(); rakip = new Ninja(-1, '#ff4d5e'); acilis.bitti = false; gosteriSay = 21; acilisBaslat(); },
    gc: function () { gcBaslat(); }, gcListe: function (g) { return gcListe(g).map(function (e) { return e.l + ': ' + e.s.en; }); }, gcPencere: function () { gcPencere(); },
    seriKoru: function () { return seriKoru(); }, seriBilgi: function () { seriBilgi(); }, bildirimSor: function () { return bildirimSor(); }, planla: function () { Bildirim.planla(); return window.__NE_planlanan; }, hedef: function () { var r = sonrakiHedef(); return r && r.id; },
    rakipHasar: function (n) { rakipHasar(n); }, senHasar: function (n) { senHasar(n); }, bitir: function (k) { duelloBitti(k); }, laf: function (t) { return lafGoster(t, { sure: 3 }); }, huy: function (id) { return huyBul(rakipBul(id)); },
    kes: function (x1, y1, x2, y2) { basili = true; darbeZinciri = null; iz = [{ x: x1, y: y1, t: zaman }]; onceki = { x: x1, y: y1 }; noktaEkle(x2, y2); basili = false; },
    devam: devamEt, ses: Ses, tema: function (ad) { temaAyarla(ad); }, temalar: TEMALAR,
    mod: { gunluk: function () { duelloBaslat(gunlukRakip()); }, antrenman: function () { antrenmanBaslat(); }, hiz: function () { hizBaslat(); }, sonsuz: function () { sonsuzBaslat(); }, dojo: function (id) { duelloBaslat(rakipBul(id)); }, giris: function (id) { dojoBaslat(rakipBul(id)); }, kelime: function (id) { duelloBaslat(paketRakip(paketBul(id))); } },
    yanlisYaz: function (w) { return yanlisYaz(w); },
    vurus: function (tip, buyuk, kimden) { var A = kimden === 'rakip' ? rakip : sen, T = A === sen ? rakip : sen; return vurusYap(A, T, tip, { hasar: 0, buyuk: !!buyuk, vur: function (n, e) { darbeGorsel(T, buyuk, e); } }); },
    vuruslar: function () { return VURUSLAR.map(function (v) { return v.id; }); },
    onizle: function (id) { vurusOnizle(id); }, hikaye: function (t, l) { if (t === 'giris') hikayeGiris(function () { haritaAc(); }); else if (t === 'bolum') bolumGiris(l, function () { haritaAc(); }); else if (t === 'final') suskunDuellosu(); else if (t === 'son') finalSon(function () { haritaAc(); }); else if (t === 'parca') parcaSahnesi(l, function () { }); }, simge: function (c, t) { simgeCiz(c, t); },
    ofke: function () { if (!D) return; D.kombo = 9; D.kombo++; D.enKombo = Math.max(D.enKombo, D.kombo); komboYaz(); komboKademe(); }, giris: function () { return girisKontrol(); }, gorevler: function () { return gorevler(); }, altinKontrol: function () { return altinKontrol(); }, haydut: function () { altinMeydanOkuma(); }, arena: function (x) { var hd = HAYDUTLAR[0]; duelloBaslat(haydutRakip({ bahis: x, ad: hd[0], renk: hd[1], kafa: hd[2] }, true), { altin: x, arena: true }); },
    klan: function () { klanAc(); }, takim: function () { takimSavasiBaslat(); }, dukkan: function (t) { if (t) dukkanTur = t; dukkanAc(); }, siraHtml: function (en) { return siraHtml(en); }, kelSayilar: function () { return kelSayilar(); }, harita: function (l, y) { if (y) aktifYol = y; haritaAc(l); },
    ornekSavunma: function (id, n) { var eski = D; D = { r: rakipBul(id), kullanilan: {}, kullanilanHata: {}, savunmaSay: 1 }; var o = []; for (var i = 0; i < n; i++) { var m = savunmaMaddesi(); o.push(m); } D = eski; return o; }
  };
})();
