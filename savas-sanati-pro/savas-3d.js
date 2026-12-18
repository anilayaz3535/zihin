/*
 * Savaş Sanatı — Birleşik 3B Arena (savas-3d.js 2.0)
 *
 * - #stage içinde TEK bir WebGLRenderer: iki ayrı port canvas'ı yerine tam ekran, DPI duyarlı sahne.
 * - Arena gerçek 3B modeldir (models/arena/arena.glb, 10.9): karakterlerden bağımsız W3.arenaGroup içinde, zemini y = 0'da.
 *   Model açılamazsa img/arena-tapinak.jpg derinlikli (2.5B) bir yüzeye projekte edilir.
 * - Kamera, sol (x = -1.15) ve sağ (x = +1.15) rün kaidelerini index.html'in yerleştirdiği savaşçı
 *   noktalarına milimetrik oturtacak şekilde her yerleşim değişiminde yeniden çözülür.
 * - Yaklaşma / çarpışma / geri savrulma / ışınlanma dünya koordinatlarında (X, Y, Z) yapılır.
 * - Karaktere özel savaş duruşları, guard / stunned / victory / defeat pozları, anticipation ve hit-stop.
 * - Sinematik kamera yönetmeni: nefes alan idle salınımı, aksiyon odağı, yönlü travma sarsıntısı.
 * - 3B VFX: GLSL pençe/hançer yayları, altıgen enerji kubbesi, yükselen rün halkaları, gölge zincirleri,
 *   enerji küresi, şok halkaları, GPU kıvılcım/kor/duman partikülleri, ateşböcekleri.
 * - Seçici bloom (yalnızca VFX katmanı) + ACES Filmic ton eşleme, uyarlanır kalite, 2B yedeğe güvenli dönüş.
 *
 * Arayüz geriye dönük uyumludur: window.Savas3D.play(side, name, options) -> boolean
 */
/* Motor dinamik yüklenir: index.html başarısız indirmede bu modülü ?r=N ile yeniden ister; aynı ek motora da
   geçer, böylece tarayıcının önbelleğe aldığı "başarısız" kayıt yerine gerçekten yeniden indirilir. */
const { THREE, GLTFLoader, cloneSkinned } = await import('./vendor/savas3d-runtime.js' + (new URL(import.meta.url).searchParams.get('r') ? '?r=' + new URL(import.meta.url).searchParams.get('r') : ''));
if (window.Savas3D) throw new Error('3B modülü zaten yüklü'); // paralel yeniden denemenin fazlası

/* ============================== sabitler ============================== */
const PED_X = 1.15;                 // kaide merkezleri: sol -1.15, sağ +1.15 (dünya birimi)
const BLOOM_LAYER = 1;
const ARENA = {
  url: new URL('./img/arena-tapinak.jpg', import.meta.url).href,
  w: 1080, h: 1920, posY: 0.62      // index.html layout() ile aynı: cover + %50 %62
};
// 3B arena (models/arena/arena.glb). Karakterlerden bağımsız W3.arenaGroup içinde durur; dünya y = 0 zeminidir.
// Ölçüler GLB'nin kendi uzayındadır (boy = 1), bu yüzden aynı modelin gltf-transform çıktısı da dosya değiştirilerek kullanılabilir:
//   gltf-transform optimize arena.glb models/arena/arena.glb --compress quantize --texture-compress webp --texture-size 2048
// (meshopt/draco sıkıştırması çözücü ister; paketli çalışma zamanında yok → --compress quantize)
const ARENA3D = {
  url: new URL('./models/arena/arena.glb', import.meta.url).href, bytes: 720568,
  // rünlü zemin modelde öne doğru ~23,5° eğik: bu yükseklik eğrisi çıkarılınca taban dümdüz y = 0'a oturur
  fz: [-0.16, -0.06, -0.02, 0.02, 0.06, 0.10, 0.14, 0.18, 0.22, 0.26, 0.30, 0.34, 0.38],
  fy: [0.3146, 0.3130, 0.2990, 0.2877, 0.2754, 0.2619, 0.2463, 0.2290, 0.2126, 0.1909, 0.1730, 0.1450, 0.1300],
  z0: 0.17,      // rün çemberinin merkezi → dövüş hattı (dünya z = 0)
  kz: 1.83,      // zemin derinliği esnetilir: çember yuvarlak olur
  zb: -0.05,     // bu çizginin arkası (merdiven, sütun) esnetilmez
  bowlX: 0.315, bowlZ: 0.085, bowlY: 0.088,
  plat: 0.774, wing: 0.42, wingZ: 0.6 // platform eni; sütunların |x| ve arkadaki derinliği
};
const SIDE_COLOR = { p: 0x4de0ff, e: 0xffa833 };
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

const CHAR_CONFIG = {
  kp: {
    url: new URL('./models/kizil-pence-animation-core-loopfix.glb', import.meta.url).href, bytes: 718744,
    // foot: ayak ortasının modele göre kayması · front/back: ayak ortasından öne/arkaya siluet payı (kart genişliği birimi, p/e tarafı)
    foot: { p: 0.25, e: 0.07 }, front: { p: 0.5, e: 0.48 }, back: { p: 0.30, e: 0.66 },
    cut: { p: [0.40, 0.62], e: [0.40, 0.68] }, girth: 0.12, // cut: temas anında elin [ileri, yükseklik] konumu · girth: gövde yarıçapı (boy birimi)
    height: 1.04, widthScale: 1.04, screenH: 1.65, rim: 0xff7040, idleSpeed: 1.12, breath: 2.55,
    tail: { x: 0.045, len: 0.32, y0: 0.26, y1: 0.54, amp: 0.04, freq: 1.9, wave: 3.0, curl: [0.07, 0.07] },
    trail: { a: 0xffe2a6, b: 0xff2a10, stripes: 1, width: 0.20, hand: 'lead' },
    // gard: ön yumruk göğüs hizasında rakibe, arka yumruk çene dibinde; geniş ve alçak duruş
    stance: { crouch: 0.08, spineLean: 0.21, headPitch: -0.15, lArmForward: 1.0, lArmOut: 0.24, lElbowBend: 1.15,
      rArmForward: 0.8, rArmOut: 0.05, rElbowBend: 1.8, stride: 0.36, kneeBend: 0.55,
      handFlex: 0.5, lTwist: -1.2, rTwist: -1.2 }
  },
  dk: {
    url: new URL('./models/demir-kabuk-animation-core-loopfix.glb', import.meta.url).href, bytes: 554116,
    foot: { p: 0.07, e: -0.05 }, front: { p: 0.72, e: 0.68 }, back: { p: 0.55, e: 0.56 },
    cut: { p: [0.66, 0.5], e: [0.76, 0.55] }, girth: 0.2,
    height: 0.94, widthScale: 1.05, screenH: 1.48, rim: 0x98e08c, idleSpeed: 1.0, breath: 1.35,
    bounce: 0.5, // geniş, parlak kabuk kaide ışığını fazla topluyor: alt yansıma yarıya

    tail: null,
    trail: { a: 0xeaffd8, b: 0x3fbf5a, stripes: 0, width: 0.24, hand: 'lead' },
    stance: { crouch: 0.06, spineLean: 0.15, headPitch: -0.09, lArmForward: 0.9, lArmOut: 0.28, lElbowBend: 1.12,
      rArmForward: 0.78, rArmOut: 0.1, rElbowBend: 1.72, stride: 0.3, kneeBend: 0.46,
      handFlex: 0.45, lTwist: -1.0, rTwist: -1.0 }
  },
  gt: {
    url: new URL('./models/golge-tilki-animation-core-loopfix.glb', import.meta.url).href, bytes: 642228,
    foot: { p: 0.28, e: 0.14 }, front: { p: 0.48, e: 0.5 }, back: { p: 0.34, e: 0.72 },
    cut: { p: [0.36, 0.72], e: [0.27, 0.80] }, girth: 0.1,
    height: 1.05, widthScale: 0.91, screenH: 1.61, rim: 0xc096ff, idleSpeed: 1.18, breath: 2.9,
    tail: { x: 0.05, len: 0.43, y0: 0.13, y1: 0.54, amp: 0.058, freq: 2.4, wave: 2.6, curl: [0.15, 0.17] } /* curl: uç içe ve yukarı kıvrılır → kuyruk kadraja sığar */,
    trail: { a: 0xf3eeff, b: 0x8a4dff, stripes: 0, width: 0.11, hand: 'rear' },
    stance: { crouch: 0.085, spineLean: 0.25, headPitch: -0.16, lArmForward: 1.02, lArmOut: 0.2, lElbowBend: 1.15,
      rArmForward: 0.8, rArmOut: 0.05, rElbowBend: 1.75, stride: 0.38, kneeBend: 0.58,
      handFlex: 0.5, lTwist: -1.2, rTwist: -1.2,
      // ince yapılı ve burnu önde: silah kolu biraz daha aşağıda ve dışarıda, kabza burna değmez
      armed: { fwd: 0.3, out: 0.4, bend: 0.95, tw: -1.2, flex: 0.3 } }
  }
};

// Tripo bipedleri yaw=0'da +X'e bakar. 3/4 savaş profili: oyuncu sağa, rakip sola, ikisi de hafif kameraya.
// silah tutan kolun gard pozu (karaktere özel stance.armed ile değiştirilebilir)
const ARMED = { fwd: 0.45, out: 0.3, bend: 1.05, tw: -1.2, flex: 0.3 };
// silaha özel kol pozu: balta ağır ve uzun saplı, yumruk omuz önünde ve dışta, sap yukarı-dışa
// oyuncu tarafında silah eli kameraya yakın arka eldir: yumruk öne uzatılır, sap yüzün önünden geçmez
const ARMED_W = {
  // kılıçla siper (oyuncu): kol öne uzanır, dik bıçak yüzün önünü kapatmaz
  kilic_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 }, cekic_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 },
  balta_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 }, mizrak_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 }, cift_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 }, asa_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 },
  simsek_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 }, gurz_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 }, topuz_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 }, ates_p_g: { fwd: 1.05, out: 0.3, bend: 0.5 } };
function armedPose(a, guard) {
  if (!a.armed) return null;
  const st = a.cfg.stance;
  const ks = a.armed + '_' + a.side, aw = st.armedW || {};
  return (guard && (aw[ks + '_g'] || ARMED_W[ks + '_g'])) || aw[ks] || aw[a.armed] || ARMED_W[ks] || ARMED_W[a.armed] || st.armed || ARMED;
}
const BASE_YAW = { p: -0.62, e: -(Math.PI - 0.62) };

/* ============================== yardımcılar ============================== */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const eOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const eIn = t => Math.pow(clamp(t, 0, 1), 3);
const eInOut = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = t => { t = clamp(t, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const noise = (t, s = 0) => Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.13 + s * 1.9) * 0.3 + Math.sin(t * 7.21 + s * 3.7) * 0.2;
function toColor(c, fb = 0xffffff) {
  try { return new THREE.Color(c ?? fb); } catch (_) { return new THREE.Color(fb); }
}
const OUT_GLSL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3();
const _qParentWorld = new THREE.Quaternion(), _qModelWorld = new THREE.Quaternion();
const _qInvParent = new THREE.Quaternion(), _qDelta = new THREE.Quaternion();
const _vAxis = new THREE.Vector3();

/* ============================== dünya durumu ============================== */
const W3 = {
  state: 'off',                 // off | live | failed
  stage: null, canvas: null, renderer: null, scene: null, camera: null,
  bg: null, bgMat: null, bgTex: null, bgReady: false, arenaGroup: null, arenaMat: null, arenaFx: null, trailGlow: 0,
  layoutSig: '',
  rest: { ok: false, pos: new THREE.Vector3(), target: new THREE.Vector3(), dir: new THREE.Vector3(), dist: 6,
    k: 100, wpx: 150, footY: 0, W: 1, H: 1, U: 1, offX: 0, offY: 0 },
  actors: { p: null, e: null },
  loading: { p: '', e: '' },
  peds: {}, lights: {},
  sim: 0, freezeUntil: 0, lastNow: 0, raf: 0,
  cam: { pt: new THREE.Vector3(), amt: 0, dolly: 0, t0: 0, inMs: 160, hold: 300, outMs: 600, active: false,
    trauma: 0, tdir: 0, lastHit: null, roll: 0 },
  fx: null, bloom: null, quality: 2, ema: 16, slowT: 0, grace: 0, shown: false
};

/* Kalıcı varlık önbelleği (Cache API): modeller ve arena ilk açılışta telefona kaydedilir, sonraki her
   açılışta ağa gitmeden anında yüklenir. Anahtar sürümlüdür: ASSET_V artınca eski kayıtlar silinir.
   Yalnız 3B varlıkları saklanır (HTML/JS değil) → eski sürüm sayfa takılması riski yok. */
const ASSET_V = '3'; // 3 (10.14): karakter modelleri küçültüldü (WebP doku, nicemlenmiş köşe, seyreltilmiş animasyon); 2: Gölge Tilki kuyruk düzeltmesi
const ASSET_CACHE = 'savas3d-varlik-v' + ASSET_V;
let assetCacheP = null;
// Ne olursa olsun takılmasın: iOS'ta Cache API ve ağ istekleri bazen ne başarılı ne hatalı olur, sonsuza dek
// bekler. Her adım süre sınırlıdır; süre dolarsa önbellek atlanır / indirme iptal edilip yeniden denenir.
const withTimeout = (p, ms, fallback) => Promise.race([p, new Promise(r => setTimeout(() => r(fallback), ms))]);
function assetCache() {
  if (!assetCacheP) {
    assetCacheP = withTimeout((async () => {
      try {
        if (!window.caches || !window.isSecureContext) return null;
        caches.keys().then(ks => ks.forEach(k => { if (k.startsWith('savas3d-varlik-') && k !== ASSET_CACHE) caches.delete(k); })).catch(() => {});
        return await caches.open(ASSET_CACHE);
      } catch (_) { return null; }
    })(), 2500, null);
  }
  return assetCacheP;
}
// tek indirme denemesi: başlık 12 sn içinde gelmezse ya da 10 sn boyunca hiç bayt gelmezse iptal
async function fetchOnce(url, bytes, onProg) {
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  let timer = 0;
  const arm = ms => { clearTimeout(timer); timer = setTimeout(() => ac?.abort(), ms); };
  const stall = new Promise((_, rej) => { ac?.signal.addEventListener('abort', () => rej(new Error('indirme takıldı (zaman aşımı)'))); });
  try {
    arm(12000);
    const res = await Promise.race([fetch(url, { credentials: 'same-origin', signal: ac?.signal }), stall]);
    if (!res.ok) throw new Error(`${url.split('/').pop()} ${res.status}`);
    const type = res.headers.get('content-type') || 'application/octet-stream';
    if (!(res.body && res.body.getReader)) { arm(30000); return { buf: await Promise.race([res.arrayBuffer(), stall]), type }; }
    const total = bytes || +res.headers.get('content-length') || 0;
    const rd = res.body.getReader(), parts = [];
    let got = 0;
    for (;;) {
      arm(10000);
      const { done, value } = await Promise.race([rd.read(), stall]);
      if (done) break;
      parts.push(value); got += value.length;
      if (total) onProg?.(Math.min(0.99, got / total));
    }
    const out = new Uint8Array(got);
    let o = 0;
    for (const part of parts) { out.set(part, o); o += part.length; }
    return { buf: out.buffer, type };
  } finally { clearTimeout(timer); }
}
async function fetchAsset(url, bytes, onProg) {
  const cache = await assetCache();
  if (cache) {
    try {
      const hit = await withTimeout(cache.match(url), 2500, null);
      if (hit) {
        const b = await withTimeout(hit.arrayBuffer(), 4000, null);
        if (b && b.byteLength) { W3.cacheHits = (W3.cacheHits || 0) + 1; onProg?.(1); return b; }
      }
    } catch (_) {}
  }
  let r;
  for (let i = 0; ; i++) {
    try { r = await fetchOnce(url, bytes, onProg); break; }
    catch (err) {
      W3.netRetries = (W3.netRetries || 0) + 1;
      if (i >= 4) throw err;
      await new Promise(res => setTimeout(res, 600 * (i + 1)));
    }
  }
  // kaydetmeyi bekleme: önbellek yavaşsa/takılırsa bile 3B gecikmesin
  if (cache) { try { cache.put(url, new Response(r.buf.slice(0), { headers: { 'Content-Type': r.type } })).catch(() => {}); } catch (_) {} }
  return r.buf;
}

const templatePromises = new Map();
function loadTemplate(ch) {
  const cfg = CHAR_CONFIG[ch];
  if (!cfg) return Promise.reject(new Error(`Bilinmeyen 3B karakter: ${ch}`));
  if (!templatePromises.has(ch)) {
    const pr = (W3.prog = W3.prog || {});
    pr[ch] = 0;
    templatePromises.set(ch, fetchAsset(cfg.url, cfg.bytes, f => { pr[ch] = Math.max(pr[ch] || 0, Math.min(0.99, f)); })
      .then(buf => new Promise((resolve, reject) => new GLTFLoader().parse(buf, '', resolve, reject)))
      .then(g => { pr[ch] = 1; return g; })
      .catch(err => { delete pr[ch]; templatePromises.delete(ch); throw err; }));
  }
  return templatePromises.get(ch);
}

/* ============================== kanvas dokuları ============================== */
let contactTex = null;
function getContactTexture() {
  if (contactTex) return contactTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, 'rgba(1,2,5,0.95)');
  g.addColorStop(0.35, 'rgba(1,2,5,0.78)');
  g.addColorStop(0.7, 'rgba(1,2,5,0.22)');
  g.addColorStop(1, 'rgba(1,2,5,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  contactTex = new THREE.CanvasTexture(c);
  return contactTex;
}

let shadowTex = null;
function getShadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(2,4,9,0.86)');
  g.addColorStop(0.42, 'rgba(2,4,9,0.52)');
  g.addColorStop(0.76, 'rgba(2,4,9,0.14)');
  g.addColorStop(1, 'rgba(2,4,9,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}

/* ============================== shader malzemeleri ============================== */
const FS_VERT_UV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

function additive(mat) {
  mat.transparent = true;
  mat.depthWrite = false;
  mat.blending = THREE.AdditiveBlending;
  return mat;
}

function ribbonMaterial() {
  return additive(new THREE.ShaderMaterial({
    uniforms: {
      uColA: { value: new THREE.Color() }, uColB: { value: new THREE.Color() },
      uProg: { value: 1 }, uTail: { value: 0.5 }, uFade: { value: 1 }, uStripes: { value: 0 },
      uBright: { value: 1.6 }, uTrail: { value: 0 }
    },
    vertexShader: `attribute float aU; attribute float aV; varying float vU; varying float vV;
      void main(){ vU = aU; vV = aV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColA; uniform vec3 uColB; uniform float uProg; uniform float uTail; uniform float uFade;
      uniform float uStripes; uniform float uBright; uniform float uTrail; varying float vU; varying float vV;
      void main(){
        float d = uProg - vU;
        if (d < 0.0) discard;
        float tail = 1.0 - smoothstep(0.0, uTail, d);
        float ac = max(0.0, 1.0 - abs(vV)); // kenarda eksiye düşerse pow() NaN verir, bloom bunu koyu kareye büyütür
        float core = pow(ac, 3.0);
        float soft = pow(ac, 0.9);
        float taper = mix(sin(3.14159 * clamp(vU, 0.0, 1.0)), pow(clamp(vU, 0.0, 1.0), 0.7), uTrail);
        float head = 1.0 + 2.0 * exp(-d * 26.0) * (1.0 - uTrail);
        float a = (soft * 0.55 + core) * tail * taper * uFade;
        if (uStripes > 0.5) { float s = abs(sin((vV * 0.5 + 0.5) * 9.42477)); a *= 0.12 + 0.88 * pow(s, 3.0); }
        vec3 col = mix(uColB, uColA, core) * uBright * head + vec3(1.0) * pow(core, 8.0) * tail * 0.8;
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
        ${OUT_GLSL}
      }`,
    side: THREE.DoubleSide
  }));
}

function runeMaterial() {
  return additive(new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() }, uA: { value: 1 }, uRot: { value: 0 }, uInner: { value: 0.25 } },
    vertexShader: FS_VERT_UV,
    fragmentShader: `uniform vec3 uCol; uniform float uA; uniform float uRot; uniform float uInner; varying vec2 vUv;
      void main(){
        vec2 c = vUv * 2.0 - 1.0; float r = length(c);
        if (r > 1.0) discard;
        float ang = atan(c.y, c.x) + uRot;
        float ring1 = exp(-pow((r - 0.93) * 48.0, 2.0));
        float ring2 = exp(-pow((r - 0.70) * 64.0, 2.0));
        float ring3 = exp(-pow((r - 0.47) * 56.0, 2.0)) * 0.75;
        float seg = ang * 3.8197;
        float band = smoothstep(0.73, 0.76, r) * (1.0 - smoothstep(0.87, 0.90, r));
        float glyph = band * step(0.48, fract(seg)) * step(0.28, fract(r * 9.0 + floor(seg) * 0.37));
        float ticks = smoothstep(0.55, 1.0, abs(sin(ang * 36.0))) * smoothstep(0.50, 0.52, r) * (1.0 - smoothstep(0.66, 0.68, r)) * 0.55;
        float star = exp(-pow(abs(sin(ang * 3.0 - uRot * 2.0)) * r * 9.0, 2.0)) * (1.0 - smoothstep(0.30, 0.46, r)) * 0.5;
        float inner = (1.0 - smoothstep(0.0, 0.55, r)) * uInner;
        float a = (ring1 + ring2 + ring3 + glyph * 0.9 + ticks + star + inner) * uA;
        gl_FragColor = vec4(uCol * 1.2 + vec3(1.0) * ring1 * 0.25, clamp(a, 0.0, 1.0));
        ${OUT_GLSL}
      }`,
    side: THREE.DoubleSide
  }));
}

function ringMaterial() {
  return additive(new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() }, uR: { value: 0.2 }, uW: { value: 0.08 }, uA: { value: 1 } },
    vertexShader: FS_VERT_UV,
    fragmentShader: `uniform vec3 uCol; uniform float uR; uniform float uW; uniform float uA; varying vec2 vUv;
      void main(){
        vec2 c = vUv * 2.0 - 1.0; float r = length(c);
        float ring = exp(-pow((r - uR) / uW, 2.0));
        float a = ring * uA * (1.0 - smoothstep(0.94, 1.0, r));
        gl_FragColor = vec4(mix(uCol, vec3(1.0), ring * 0.25) * 1.15, clamp(a, 0.0, 1.0));
        ${OUT_GLSL}
      }`,
    side: THREE.DoubleSide
  }));
}

function flashMaterial() {
  return additive(new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() }, uA: { value: 1 } },
    vertexShader: FS_VERT_UV,
    fragmentShader: `uniform vec3 uCol; uniform float uA; varying vec2 vUv;
      void main(){
        vec2 c = vUv * 2.0 - 1.0; float r = length(c);
        float glow = pow(max(0.0, 1.0 - r), 2.4);
        float streak = pow(max(0.0, 1.0 - abs(c.y) * 16.0), 2.0) * (1.0 - abs(c.x)) * 0.8;
        float streak2 = pow(max(0.0, 1.0 - abs(c.x) * 22.0), 2.0) * (1.0 - abs(c.y)) * 0.35;
        float a = (glow + streak + streak2) * uA;
        gl_FragColor = vec4(mix(uCol, vec3(1.0), glow * 0.5) * 1.3, clamp(a, 0.0, 1.0));
        ${OUT_GLSL}
      }`
  }));
}

function shieldMaterial() {
  return additive(new THREE.ShaderMaterial({
    uniforms: {
      uCol: { value: new THREE.Color() }, uFade: { value: 0 }, uTime: { value: 0 },
      uHit0: { value: new THREE.Vector4(0, 0, 1, -1) }, uHit1: { value: new THREE.Vector4(0, 0, 1, -1) }
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vP = normalize(position); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz;
        vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uFade; uniform float uTime; uniform vec4 uHit0; uniform vec4 uHit1;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      float hexLine(vec2 p){
        vec2 r = vec2(1.0, 1.7320508); vec2 h = r * 0.5;
        vec2 a = mod(p, r) - h; vec2 b = mod(p - h, r) - h;
        vec2 g = dot(a, a) < dot(b, b) ? a : b; g = abs(g);
        float d = max(dot(g, normalize(vec2(1.0, 1.7320508))), g.x);
        return smoothstep(0.40, 0.47, d);
      }
      float ripple(vec4 h){
        if (h.w < 0.0) return 0.0;
        float ang = acos(clamp(dot(vP, normalize(h.xyz)), -1.0, 1.0));
        return exp(-pow((ang - h.w * 2.6) * 8.0, 2.0)) * (1.0 - smoothstep(0.0, 0.95, h.w));
      }
      void main(){
        vec3 n = normalize(vN); vec3 v = normalize(vV);
        float fr = pow(max(0.0, 1.0 - abs(dot(n, v))), 2.2);
        vec2 uv = vec2(atan(vP.x, vP.z) * 2.6, vP.y * 2.9) * 2.4;
        float hx = hexLine(uv);
        float rp = ripple(uHit0) + ripple(uHit1);
        float scan = 0.5 + 0.5 * sin(vP.y * 22.0 - uTime * 6.0);
        float edgeFade = smoothstep(0.0, 0.25, 1.0 - abs(vP.y) * 1.05);
        float a = (0.03 + hx * (0.16 + 0.12 * scan) + fr * 0.5 + min(rp, 1.0) * 0.5) * uFade * edgeFade;
        vec3 col = mix(uCol, vec3(1.0), clamp(rp * 0.6 + hx * 0.1, 0.0, 1.0)) * 1.15;
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
        ${OUT_GLSL}
      }`,
    side: THREE.DoubleSide
  }));
}

function pillarMaterial() {
  return additive(new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() }, uA: { value: 0 }, uTime: { value: 0 } },
    vertexShader: FS_VERT_UV,
    fragmentShader: `uniform vec3 uCol; uniform float uA; uniform float uTime; varying vec2 vUv;
      void main(){
        float fy = 1.0 - vUv.y;
        float streak = 0.35 + 0.65 * pow(abs(sin(vUv.x * 31.4159 + uTime * 2.5)), 6.0);
        float a = pow(max(0.0, fy), 2.2) * streak * uA * smoothstep(0.0, 0.06, vUv.y + 0.02);
        gl_FragColor = vec4(uCol, clamp(a, 0.0, 1.0));
        ${OUT_GLSL}
      }`,
    side: THREE.DoubleSide
  }));
}

function chainMaterial() {
  return additive(new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() }, uProg: { value: 0 }, uA: { value: 1 }, uLinks: { value: 26 } },
    vertexShader: FS_VERT_UV,
    fragmentShader: `uniform vec3 uCol; uniform float uProg; uniform float uA; uniform float uLinks; varying vec2 vUv;
      void main(){
        if (vUv.x > uProg) discard;
        float l = fract(vUv.x * uLinks);
        float link = smoothstep(0.0, 0.14, l) * (1.0 - smoothstep(0.86, 1.0, l));
        float alt = mod(floor(vUv.x * uLinks), 2.0);
        float hole = alt < 0.5 ? smoothstep(0.18, 0.30, abs(l - 0.5)) : 1.0;
        float around = 0.45 + 0.55 * abs(sin(vUv.y * 6.2831));
        float head = exp(-(uProg - vUv.x) * 28.0);
        float a = link * (0.4 + 0.6 * hole) * around * uA;
        vec3 col = mix(uCol, vec3(1.0), 0.04 + head * 0.45) * 0.95;
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
        ${OUT_GLSL}
      }`,
    side: THREE.DoubleSide
  }));
}

function orbMaterial() {
  return additive(new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() }, uA: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz;
        vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uA; uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        float fr = pow(max(0.0, 1.0 - abs(dot(normalize(vN), normalize(vV)))), 1.5);
        float sw = 0.5 + 0.5 * sin(vP.x * 9.0 + uTime * 13.0) * sin(vP.y * 7.0 - uTime * 9.0);
        vec3 col = mix(vec3(1.0), uCol, fr) * (1.4 + sw * 0.9);
        gl_FragColor = vec4(col, clamp((0.5 + fr * 0.7) * uA, 0.0, 1.0));
        ${OUT_GLSL}
      }`
  }));
}

/* ============================== GPU partikülleri ============================== */
// Tüm hareket köşe gölgelendiricisinde analitik hesaplanır; CPU yalnızca doğum anında tek bir yuvaya yazar.
class GPUParticles {
  constructor({ max = 256, mode = 'soft', gravity = [0, -6, 0], drag = 1.2, streak = 0, grow = 0, normal = false, side = THREE.DoubleSide }) { // gölgelendirici kareyi ters çevirir: çift yüz olmazsa hiç görünmez
    this.max = max;
    this.cursor = 0;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.getAttribute('position'));
    this.aP0 = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aV0 = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aLife = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < max; i++) { this.aLife.array[i * 4] = -1e6; this.aLife.array[i * 4 + 1] = 1; }
    g.setAttribute('aP0', this.aP0); g.setAttribute('aV0', this.aV0);
    g.setAttribute('aLife', this.aLife); g.setAttribute('aCol', this.aCol);
    g.instanceCount = max;
    const shapeGLSL = mode === 'streak'
      ? 'float a = pow(max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0), 1.4) * smoothstep(0.0, 0.7, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y)); vec3 col = mix(vCol, vec3(1.0), a * a * 0.7) * 1.8;'
      : mode === 'flame' // alev dili: altı yuvarlak, yukarı (hareket yönünde) incelir; beyaza kaçmaz
        ? 'vec2 q = vUv - 0.5; float w = 0.5 * (1.0 - smoothstep(-0.1, 0.5, q.y) * 0.85); float r = length(vec2(q.x / max(w, 0.04), (q.y + 0.08) * 1.9)); float a = pow(max(0.0, 1.0 - r), 1.15); vec3 col = vCol * (0.75 + 0.9 * a);'
      : mode === 'smoke'
        ? 'float r = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - r), 1.6) * 0.55; vec3 col = vCol;'
        : 'float r = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - r), 2.2); vec3 col = mix(vCol, vec3(1.0), a * 0.5) * 1.7;';
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uGrav: { value: new THREE.Vector3(...gravity) }, uDrag: { value: drag },
        uStreak: { value: streak }, uGrow: { value: grow }
      },
      vertexShader: `attribute vec3 aP0; attribute vec3 aV0; attribute vec4 aLife; attribute vec3 aCol;
        uniform float uTime; uniform vec3 uGrav; uniform float uDrag; uniform float uStreak; uniform float uGrow;
        varying vec2 vUv; varying vec3 vCol; varying float vA;
        void main(){
          float age = uTime - aLife.x;
          float k = age / aLife.y;
          if (age < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
          float d = max(uDrag, 0.001);
          float e = (1.0 - exp(-d * age)) / d;
          vec3 p = aP0 + aV0 * e + uGrav * (age - e) / d;
          vec3 v = aV0 * exp(-d * age) + uGrav * (1.0 - exp(-d * age)) / d;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vec3 vv = (modelViewMatrix * vec4(v, 0.0)).xyz;
          vec2 dir = length(vv.xy) > 1e-4 ? normalize(vv.xy) : vec2(0.0, 1.0);
          vec2 nrm = vec2(-dir.y, dir.x);
          float size = aLife.z * (1.0 + uGrow * k);
          float len = size + length(vv.xy) * uStreak;
          mv.xy += dir * position.y * len + nrm * position.x * size;
          gl_Position = projectionMatrix * mv;
          vUv = position.xy + 0.5; vCol = aCol;
          vA = (1.0 - k) * smoothstep(0.0, 0.06, k + 0.01) * aLife.w;
        }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vCol; varying float vA;
        void main(){ ${shapeGLSL} gl_FragColor = vec4(col, clamp(a * vA, 0.0, 1.0)); ${OUT_GLSL} }`,
      side, transparent: true, depthWrite: false,
      blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = normal ? 5 : 20;
    if (!normal) this.mesh.layers.enable(BLOOM_LAYER);
    this.dirty = false;
  }
  emit(p, v, life, size, color, alpha = 1) {
    const i = this.cursor;
    this.cursor = (i + 1) % this.max;
    this.aP0.array.set([p.x, p.y, p.z], i * 3);
    this.aV0.array.set([v.x, v.y, v.z], i * 3);
    this.aLife.array.set([W3.sim / 1000, life, size, alpha], i * 4);
    this.aCol.array.set([color.r, color.g, color.b], i * 3);
    this.dirty = true;
  }
  update() {
    this.mat.uniforms.uTime.value = W3.sim / 1000;
    if (this.dirty) {
      this.aP0.needsUpdate = this.aV0.needsUpdate = this.aLife.needsUpdate = this.aCol.needsUpdate = true;
      this.dirty = false;
    }
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); }
}

/* ambient: ateşböcekleri ve yükselen korlar (tamamen GPU, CPU maliyeti yok) */
function makeAmbient() {
  const N = 72;
  const base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute('position', base.getAttribute('position'));
  const seeds = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    seeds[i * 4] = (Math.random() * 2 - 1) * 3.4;
    seeds[i * 4 + 1] = 0.25 + Math.random() * 3.6;
    seeds[i * 4 + 2] = -3.5 + Math.random() * 4.6;
    seeds[i * 4 + 3] = Math.random();
  }
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  g.instanceCount = N;
  const mat = additive(new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uSize: { value: 0.03 },
      uColA: { value: new THREE.Color(0xffe39a) }, uColB: { value: new THREE.Color(0xff7a2a) } },
    vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform float uScale; uniform float uSize;
      uniform vec3 uColA; uniform vec3 uColB; varying vec2 vUv; varying float vA; varying vec3 vCol;
      void main(){
        float s = aSeed.w; float t = uTime;
        vec3 p = aSeed.xyz;
        if (fract(s * 7.13) > 0.64) {
          float h = fract(t * (0.035 + fract(s * 3.1) * 0.05) + s);
          p.y = mix(-0.1, 3.9, h);
          p.x += sin(t * 1.1 + s * 20.0) * 0.22;
          vA = sin(3.14159 * h) * (0.6 + 0.4 * sin(t * 9.0 + s * 40.0));
          vCol = uColB;
        } else {
          p += vec3(sin(t * 0.31 + s * 17.0), sin(t * 0.47 + s * 11.0) * 0.5, cos(t * 0.27 + s * 13.0)) * 0.35;
          vA = pow(max(0.0, sin(t * (0.6 + fract(s * 5.3)) + s * 30.0)), 3.0);
          vCol = uColA;
        }
        p *= uScale;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float sz = uSize * uScale * (0.6 + fract(s * 9.7) * 0.9);
        mv.xy += position.xy * sz;
        gl_Position = projectionMatrix * mv;
        vUv = position.xy + 0.5;
      }`,
    fragmentShader: `varying vec2 vUv; varying float vA; varying vec3 vCol;
      void main(){ float r = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - r), 2.0) * vA;
        gl_FragColor = vec4(vCol * 1.8, clamp(a, 0.0, 1.0)); ${OUT_GLSL} }`
  }));
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 15;
  mesh.layers.enable(BLOOM_LAYER);
  return mesh;
}

/* ============================== şerit (yay) ============================== */
class Ribbon {
  constructor(seg = 30) {
    this.seg = seg;
    const n = (seg + 1) * 2;
    this.pos = new Float32Array(n * 3);
    const aU = new Float32Array(n), aV = new Float32Array(n), idx = [];
    for (let i = 0; i <= seg; i++) {
      aU[i * 2] = aU[i * 2 + 1] = i / seg;
      aV[i * 2] = -1; aV[i * 2 + 1] = 1;
      if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    this.attr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.attr);
    g.setAttribute('aU', new THREE.BufferAttribute(aU, 1));
    g.setAttribute('aV', new THREE.BufferAttribute(aV, 1));
    g.setIndex(idx);
    this.mat = ribbonMaterial();
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 22;
    this.mesh.layers.enable(BLOOM_LAYER);
    this.mesh.visible = false;
  }
  build(points, width, camPos) {
    const m = points.length;
    if (m < 2) return;
    const seg = this.seg;
    for (let i = 0; i <= seg; i++) {
      const f = (i / seg) * (m - 1);
      const i0 = Math.min(m - 2, Math.floor(f)), t = f - i0;
      _v1.lerpVectors(points[i0], points[i0 + 1], t);
      _v2.subVectors(points[i0 + 1], points[i0]);
      if (_v2.lengthSq() < 1e-10) _v2.set(1, 0, 0);
      _v3.subVectors(camPos, _v1);
      _v4.crossVectors(_v2, _v3).normalize();
      const w = typeof width === 'function' ? width(i / seg) : width;
      const o = i * 6;
      this.pos[o] = _v1.x - _v4.x * w; this.pos[o + 1] = _v1.y - _v4.y * w; this.pos[o + 2] = _v1.z - _v4.z * w;
      this.pos[o + 3] = _v1.x + _v4.x * w; this.pos[o + 4] = _v1.y + _v4.y * w; this.pos[o + 5] = _v1.z + _v4.z * w;
    }
    this.attr.needsUpdate = true;
  }
  // bıçak izi: şeridin iki kenarı kılıcın alt ve uç noktalarının geçtiği yoldur (Catmull-Rom ile yumuşatılır)
  buildBlade(h) {
    const m = h.length, seg = this.seg, at = (k, i, c) => h[i < 0 ? 0 : i >= m ? m - 1 : i][k][c];
    if (m < 2) return;
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, f = u * (m - 1), j = Math.min(m - 2, Math.floor(f)), t = f - j, t2 = t * t, t3 = t2 * t;
      const cr = (k, c) => 0.5 * (2 * at(k, j, c) + (at(k, j + 1, c) - at(k, j - 1, c)) * t
        + (2 * at(k, j - 1, c) - 5 * at(k, j, c) + 4 * at(k, j + 1, c) - at(k, j + 2, c)) * t2
        + (3 * at(k, j, c) - at(k, j - 1, c) - 3 * at(k, j + 1, c) + at(k, j + 2, c)) * t3);
      const o = i * 6, g = 0.55 * (1 - u); // kuyrukta uca doğru incelir
      ['x', 'y', 'z'].forEach((c, n) => { const a = cr('lo', c), b = cr('hi', c); this.pos[o + n] = a + (b - a) * g; this.pos[o + 3 + n] = b; });
    }
    this.attr.needsUpdate = true;
  }
}

/* ============================== VFX yöneticisi (havuzlu) ============================== */
class Pool {
  constructor(make) { this.make = make; this.free = []; this.all = []; }
  get() { const o = this.free.pop() || this.make(); if (!this.all.includes(o)) this.all.push(o); return o; }
  put(o) { if (!this.free.includes(o)) this.free.push(o); }
}

function billboard(mat) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.frustumCulled = false;
  m.renderOrder = 24;
  m.layers.enable(BLOOM_LAYER);
  m.visible = false;
  return m;
}

class FXSystem {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.root = new THREE.Group();
    scene.add(this.root);
    const add = o => { this.root.add(o.mesh || o); return o; };
    this.ribbons = new Pool(() => add(new Ribbon(30)));
    this.rings = new Pool(() => add(billboard(ringMaterial())));
    this.flashes = new Pool(() => add(billboard(flashMaterial())));
    this.runes = new Pool(() => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), runeMaterial());
      m.rotation.x = -Math.PI / 2; m.frustumCulled = false; m.renderOrder = 12; m.layers.enable(BLOOM_LAYER); m.visible = false;
      return add(m);
    });
    this.pillars = new Pool(() => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 36, 1, true), pillarMaterial());
      m.frustumCulled = false; m.renderOrder = 13; m.layers.enable(BLOOM_LAYER); m.visible = false;
      return add(m);
    });
    this.shields = new Pool(() => {
      const L = Math.PI * 0.74;
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 44, 28, Math.PI / 2 - L / 2, L, Math.PI * 0.16, Math.PI * 0.66), shieldMaterial());
      m.frustumCulled = false; m.renderOrder = 26; m.layers.enable(BLOOM_LAYER); m.visible = false;
      return add(m);
    });
    this.orbs = new Pool(() => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), orbMaterial());
      m.frustumCulled = false; m.renderOrder = 25; m.layers.enable(BLOOM_LAYER); m.visible = false;
      return add(m);
    });
    this.chainSets = new Map();
    this.sparks = new GPUParticles({ max: 360, mode: 'streak', gravity: [0, -7.5, 0], drag: 2.4, streak: 0.045 });
    this.embers = new GPUParticles({ max: 420, mode: 'soft', gravity: [0, 1.1, 0], drag: 1.6, grow: -0.4 });
    this.smoke = new GPUParticles({ max: 120, mode: 'smoke', gravity: [0, 0.5, 0], drag: 2.2, grow: 1.6, normal: true });
    scene.add(this.sparks.mesh, this.embers.mesh, this.smoke.mesh);
    this.impactLight = new THREE.PointLight(0xffffff, 0, 4, 1.6);
    scene.add(this.impactLight);
    this.lightT = { t0: -1, ms: 1, peak: 0 };
  }
  add(e) { this.list.push(e); return e; }
  update(dt) {
    const now = W3.sim;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      const p = (now - e.t0) / e.ms;
      let alive = true;
      try { alive = e.update(clamp(p, 0, 1), now, dt) !== false && p < 1; } catch (err) { alive = false; }
      if (!alive) { try { e.end && e.end(); } catch (_) {} this.list.splice(i, 1); }
    }
    this.sparks.update(); this.embers.update(); this.smoke.update();
    if (this.flame) { this.flame.update(); this.flameS.update(); }
    const L = this.lightT;
    if (L.t0 >= 0) {
      const q = (now - L.t0) / L.ms;
      this.impactLight.intensity = q >= 1 ? 0 : L.peak * Math.pow(1 - q, 2);
      if (q >= 1) L.t0 = -1;
    }
  }
  lightFlash(pos, color, peak = 30, ms = 260) {
    const U = W3.rest.U;
    this.impactLight.position.copy(pos).add(_v1.set(0, 0, 0.35 * U));
    this.impactLight.color.copy(color);
    this.impactLight.distance = 3.2 * U;
    this.lightT = { t0: W3.sim, ms, peak: peak * 0.13 * Math.pow(U, 1.5) };
  }
  clear() {
    for (const e of this.list) { try { e.end && e.end(); } catch (_) {} }
    this.list.length = 0;
  }
  burstSparks(pos, color, n = 18, speed = 3.2, spread = 1, upBias = 0.6) {
    const U = W3.rest.U, c = toColor(color);
    const cnt = REDUCED ? Math.ceil(n * 0.5) : n;
    for (let i = 0; i < cnt; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      const s = speed * (0.45 + Math.random() * 0.8) * U;
      _v2.set(Math.sin(ph) * Math.cos(th) * spread, Math.cos(ph) * 0.8 + upBias, Math.sin(ph) * Math.sin(th) * 0.6 * spread).normalize().multiplyScalar(s);
      const hot = Math.random() < 0.35;
      this.sparks.emit(pos, _v2, 0.32 + Math.random() * 0.38, (0.012 + Math.random() * 0.012) * U, hot ? _c1.setRGB(1, 0.95, 0.8) : c);
    }
    for (let i = 0; i < cnt * 0.6; i++) {
      _v2.set((Math.random() - 0.5) * 1.6, Math.random() * 1.4, (Math.random() - 0.5) * 0.8).multiplyScalar(U);
      this.embers.emit(pos, _v2, 0.5 + Math.random() * 0.6, (0.02 + Math.random() * 0.03) * U, c);
    }
  }
}
const _c1 = new THREE.Color();

/* ============================== bloom (seçici) ============================== */
class Bloom {
  constructor(renderer) {
    this.r = renderer;
    const o = { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
    this.a = new THREE.WebGLRenderTarget(1, 1, o);
    this.b = new THREE.WebGLRenderTarget(1, 1, o);
    this.texel = new THREE.Vector2(1, 1);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const vs = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.blur = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: null }, uDir: { value: new THREE.Vector2() } },
      vertexShader: vs,
      fragmentShader: `uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
        void main(){
          vec4 c = texture2D(tMap, vUv) * 0.227027;
          c += texture2D(tMap, vUv + uDir * 1.3846153846) * 0.3162162162;
          c += texture2D(tMap, vUv - uDir * 1.3846153846) * 0.3162162162;
          c += texture2D(tMap, vUv + uDir * 3.2307692308) * 0.0702702703;
          c += texture2D(tMap, vUv - uDir * 3.2307692308) * 0.0702702703;
          gl_FragColor = c;
        }`,
      depthTest: false, depthWrite: false, toneMapped: false
    });
    this.comp = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: null }, uStr: { value: 0.6 } },
      vertexShader: vs,
      fragmentShader: `uniform sampler2D tMap; uniform float uStr; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tMap, vUv).rgb * uStr; c = c / (1.0 + c * 0.4); gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false
    });
    this.mesh = new THREE.Mesh(tri, this.blur);
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.mesh);
  }
  setSize(w, h) {
    const bw = Math.max(1, Math.round(w / 3)), bh = Math.max(1, Math.round(h / 3));
    this.a.setSize(bw, bh); this.b.setSize(bw, bh);
    this.texel.set(1 / bw, 1 / bh);
  }
  render(scene, camera) {
    const r = this.r;
    const mask = camera.layers.mask;
    camera.layers.set(BLOOM_LAYER);
    r.setRenderTarget(this.a);
    r.render(scene, camera);
    camera.layers.mask = mask;
    this.mesh.material = this.blur;
    const u = this.blur.uniforms;
    for (let i = 0; i < 2; i++) {
      const s = 1 + i * 1.6;
      u.tMap.value = this.a.texture; u.uDir.value.set(this.texel.x * s, 0);
      r.setRenderTarget(this.b); r.render(this.scene, this.cam);
      u.tMap.value = this.b.texture; u.uDir.value.set(0, this.texel.y * s);
      r.setRenderTarget(this.a); r.render(this.scene, this.cam);
    }
    r.setRenderTarget(null);
    this.mesh.material = this.comp;
    this.comp.uniforms.tMap.value = this.a.texture;
    const ac = r.autoClear;
    r.autoClear = false;
    r.render(this.scene, this.cam);
    r.autoClear = ac;
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.blur.dispose(); this.comp.dispose(); this.mesh.geometry.dispose(); }
}

/* ============================== sahne kurulumu ============================== */
function bootStage() {
  if (W3.state === 'live') return true;
  if (W3.state === 'failed') return false;
  const stage = document.getElementById('stage');
  if (!stage) return false;
  let renderer;
  try {
    const probe = document.createElement('canvas');
    const ok = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!ok) throw new Error('WebGL yok');
    renderer = new THREE.WebGLRenderer({
      antialias: true, alpha: false, stencil: false, // MSAA: mobil döşeme (tile) GPU'larda ucuz, kenarları temizler
      powerPreference: 'high-performance', preserveDrawingBuffer: false
    });
  } catch (err) {
    W3.state = 'failed';
    console.warn('[Savaş Sanatı 3B] WebGL başlatılamadı; 2B görünüm korunuyor.', err);
    noteState('WebGL başlatılamadı');
    return false;
  }
  W3.stage = stage;
  W3.renderer = renderer;
  renderer.setClearColor(0x05080c, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = false;
  W3.coarse = matchMedia('(pointer: coarse)').matches;
  W3.maxAniso = Math.min(W3.coarse ? 8 : 16, renderer.capabilities.getMaxAnisotropy() || 1);
  W3.quality = W3.startQuality ?? 3; // 3: HD (yerel DPR, piksel bütçesi içinde) → 2: DPR 2 → 1: 1.5 → 0: 1 ; kalite otomatik düşürülmez
  applyQuality();
  const canvas = renderer.domElement;
  canvas.className = 'sava-3d-stage';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('tabindex', '-1');
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); teardown('WebGL bağlamı kaybedildi', true); }, false);
  stage.insertBefore(canvas, stage.firstChild);
  W3.canvas = canvas;

  const scene = new THREE.Scene();
  W3.scene = scene;
  W3.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 200);

  // ışıklar: alacakaranlık orman ambiyansı + iki meşale + ay ışığı (arka kontur)
  const L = W3.lights;
  L.hemi = new THREE.HemisphereLight(0xffe6c7, 0x172235, 0.78); // düz dolgu azaltıldı → form/doku gölgeleri okunur
  L.key = new THREE.DirectionalLight(0xffd9a6, 2.45); L.key.position.set(-3.2, 5, 5);
  L.key2 = new THREE.DirectionalLight(0xffb06a, 1.05); L.key2.position.set(3.6, 4.2, 3.8);
  L.moon = new THREE.DirectionalLight(0x86b8ff, 1.3); L.moon.position.set(0.4, 6, -4.5);
  scene.add(L.hemi, L.key, L.key2, L.moon);

  // kaideler: rün ışığı (bounce), yerde parlayan rün çemberi
  for (const side of ['p', 'e']) {
    const col = new THREE.Color(SIDE_COLOR[side]);
    const light = new THREE.PointLight(col, 2, 3, 1.5);
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), runeMaterial());
    rune.rotation.x = -Math.PI / 2;
    rune.renderOrder = 4;
    rune.layers.enable(BLOOM_LAYER);
    rune.material.uniforms.uCol.value.copy(col);
    rune.material.uniforms.uInner.value = 0.32;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: getShadowTexture(), transparent: true, depthWrite: false, opacity: 0.9, toneMapped: false
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.renderOrder = 3;
    // ayak altı temas gölgesi: rün ışığının da üstüne basılır (renderOrder 5) → ayak zemine "oturur"
    const feet = [0, 1].map(() => {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
        map: getContactTexture(), transparent: true, depthWrite: false, opacity: 0.85, toneMapped: false
      }));
      f.rotation.x = -Math.PI / 2;
      f.renderOrder = 5;
      f.layers.enable(BLOOM_LAYER); // bloom geçişinde de rün parıltısını ayak altında söndürür
      scene.add(f);
      return f;
    });
    scene.add(light, rune, shadow);
    W3.peds[side] = { light, rune, shadow, feet, col, boost: 0, boostCol: new THREE.Color(), baseCol: col.clone() };
  }

  // ortam yansıması: küçük prosedürel stüdyo → PMREM (zırh/kabuk/göz parlaması için IBL)
  try { buildEnvironment(renderer, scene); } catch (err) { console.info('[Savaş Sanatı 3B] ortam yansıması atlandı', err); }

  W3.ambient = makeAmbient();
  scene.add(W3.ambient);
  W3.fx = new FXSystem(scene);
  try { W3.bloom = new Bloom(renderer); } catch (_) { W3.bloom = null; }

  // arena dokusu
  // arena: kalıcı önbellekten (yoksa ağdan indirip kaydeder) → blob URL ile doku
  const bootRenderer = renderer;
  let arenaTries = 0;
  const loadArena = () => fetchAsset(ARENA.url, 0).then(buf => {
    const u = URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' }));
    new THREE.TextureLoader().load(u, tex => { URL.revokeObjectURL(u); if (W3.renderer === bootRenderer) onArena(tex); }, undefined, err => { URL.revokeObjectURL(u); arenaFail(err); });
  }).catch(arenaFail);
  // önce 3B arena; indirilemez ya da açılamazsa düz arena görseline (img/arena-tapinak.jpg) düşülür
  const loadArena3D = () => {
    const pr = (W3.prog = W3.prog || {}); pr.arena = 0;
    fetchAsset(ARENA3D.url, ARENA3D.bytes, f => { pr.arena = Math.max(pr.arena || 0, Math.min(0.99, f)); })
      .then(buf => new Promise((res, rej) => new GLTFLoader().parse(buf, '', res, rej)))
      .then(g => {
        if (W3.renderer !== bootRenderer || W3.state !== 'live') return;
        mountArena(g); pr.arena = 1; W3.bgReady = true; W3.layoutSig = '';
      })
      .catch(err => {
        if (W3.renderer !== bootRenderer || W3.state !== 'live') return;
        console.warn('[Savaş Sanatı 3B] 3B arena açılamadı; düz arena görseli kullanılıyor.', err);
        noteState('3B arena açılamadı'); pr.arena = 1; loadArena();
      });
  };
  loadArena3D();
  // zayıf bağlantı: 2B'ye kalıcı düşmek yerine bekleyip yeniden dene (sahne bu arada gizli kalır)
  function arenaFail(err) {
    if (W3.renderer !== bootRenderer || W3.state !== 'live') return;
    arenaTries++;
    console.warn(`[Savaş Sanatı 3B] arena dokusu yüklenemedi (deneme ${arenaTries}); yeniden denenecek.`, err);
    noteState(`arena indirilemedi, deneme ${arenaTries}`);
    setTimeout(loadArena, Math.min(15000, 2000 * arenaTries));
  }
  function onArena(tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.anisotropy = W3.maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    W3.bgTex = tex;
    W3.bgReady = true;
    W3.layoutSig = '';
  }

  W3.state = 'live';
  W3.lastNow = performance.now();
  W3.grace = performance.now() + 4000;
  if (!W3.raf) W3.raf = requestAnimationFrame(tick);
  return true;
}

// Hedef piksel oranı. Ara değer (ör. 2.7) yerine yerel DPR ya da tam kademe seçilir:
// tarayıcı tuvali yeniden örneklemez → yazı/kontur bulanıklaşmaz.
function targetPixelRatio(w, h) {
  const dpr = window.devicePixelRatio || 1;
  const q = W3.quality;
  if (q >= 3) {
    // telefon/tablet: en çok 2x. 3x + MSAA, iOS uygulama içi tarayıcıların GPU bellek sınırını aşıp
    // WebGL bağlamını düşürüyordu; 2x ile 3x arasındaki fark telefonda gözle ayırt edilmiyor.
    if (W3.coarse) return Math.min(dpr, 2);
    const area = Math.max(1, (w || innerWidth) * (h || innerHeight));
    if (area * dpr * dpr <= 4.6e6) return Math.min(dpr, 3);
    return Math.min(dpr, 2);
  }
  return Math.min(dpr, q === 2 ? 2 : q === 1 ? 1.5 : 1);
}
function buildEnvironment(renderer, scene) {
  const env = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; void main(){
      float y = vP.y;
      vec3 low = vec3(0.10, 0.07, 0.05), mid = vec3(0.16, 0.17, 0.21), top = vec3(0.20, 0.25, 0.36);
      vec3 c = y < 0.0 ? mix(mid, low, clamp(-y * 2.0, 0.0, 1.0)) : mix(mid, top, clamp(y * 1.6, 0.0, 1.0));
      gl_FragColor = vec4(c, 1.0); }`
  }));
  env.add(sky);
  const panel = (col, k, x, y, z, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0.6, 0); env.add(m); return m;
  };
  panel(0xffd2a0, 5.0, -4.5, 5, 5, 4, 3);   // sıcak ana ışık (meşale/ay arası)
  panel(0xffa860, 2.0, 5, 3.5, 3.5, 2.5, 2.5); // ikinci meşale
  panel(0x8fb8ff, 3.2, 0.5, 4.5, -6, 6, 2.5);  // arka soğuk kontur
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.035);
  pm.dispose();
  env.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  scene.environment = rt.texture;
  W3.envRT = rt;
}

function applyQuality() {
  const st = W3.stage || document.getElementById('stage');
  const pr = targetPixelRatio(st?.clientWidth, st?.clientHeight);
  if (Math.abs(W3.renderer.getPixelRatio() - pr) > 0.01) W3.renderer.setPixelRatio(pr);
  W3.layoutSig = '';
}

// 3B kapanma nedenini sakla (Ayarlar > Sürüm satırında gösterilir; gerçek cihaz teşhisi için)
function noteState(reason) {
  try {
    localStorage.setItem('s3d-durum', JSON.stringify({ r: reason, q: W3.quality,
      pr: W3.renderer ? W3.renderer.getPixelRatio() : 0, ema: Math.round(W3.ema), t: Date.now() }));
  } catch (_) {}
}

// retry: GPU bağlamı düşerse (iOS uygulama içi tarayıcıda bellek baskısı, arka plana alma) kalıcı 2B yerine
// sahne AYNI kalitede yeniden kurulur; en çok 2 deneme.
function teardown(reason, retry = false) {
  if (W3.state !== 'live') { if (!retry) W3.state = 'failed'; return; }
  const again = retry && (W3.retries = (W3.retries || 0) + 1) <= 2;
  console.warn(`[Savaş Sanatı 3B] ${again ? '3B yeniden kuruluyor' : '2B yedeğe dönülüyor'} (${reason}).`);
  noteState(reason + (again ? ' → yeniden kuruldu' : ''));
  W3.state = 'failed';
  for (const side of ['p', 'e']) {
    const a = W3.actors[side];
    if (a) { a.port?.classList.remove('has-3d'); disposeActor(a); }
  }
  document.querySelectorAll('.fighter .port.fig.has-3d').forEach(p => p.classList.remove('has-3d'));
  W3.stage?.classList.remove('s3d');
  try { W3.fx?.clear(); } catch (_) {}
  try { W3.bloom?.dispose(); } catch (_) {}
  try { W3.envRT?.dispose(); W3.envRT = null; } catch (_) {}
  W3.stage?.classList.remove('s3d-wait');
  try { W3.renderer?.dispose(); } catch (_) {}
  W3.canvas?.remove();
  if (W3.raf) cancelAnimationFrame(W3.raf);
  W3.raf = 0;
  if (!again) return;
  // temiz yeniden kurulum: eski bağlama bağlı nesneleri bırak
  try { W3.bgMat?.dispose(); W3.bgTex?.dispose(); W3.bg?.geometry.dispose(); } catch (_) {}
  try { W3.arenaGroup?.traverse(o => { o.geometry?.dispose?.(); if (o.material) { o.material.uniforms?.uMap?.value?.dispose?.(); o.material.uniforms?.uEm?.value?.dispose?.(); o.material.dispose(); } }); } catch (_) {}
  Object.assign(W3, { arenaGroup: null, arenaMat: null, arenaFx: null, bg: null, bgMat: null, bgTex: null, bgReady: false, shown: false, layoutSig: '',
    scene: null, renderer: null, canvas: null, fx: null, bloom: null, ambient: null,
    loading: { p: '', e: '' }, actors: { p: null, e: null }, peds: {}, lights: {}, warmed: false,
    startQuality: W3.quality, ema: 16, slowT: 0, state: 'off' });
  setTimeout(queueScan, 700);
}

/* ============================== yerleşim: kamera çözümü + derinlikli arka plan ============================== */
function readFighter(id, stage) {
  const f = document.getElementById(id);
  if (!f) return null;
  const x = parseFloat(f.style.getPropertyValue('--x'));
  const y = parseFloat(f.style.getPropertyValue('--y'));
  if (Number.isFinite(x) && Number.isFinite(y)) return { x, y, w: f.offsetWidth };
  const port = f.querySelector('.port');
  if (!port) return null;
  const r = port.getBoundingClientRect(), s = stage.getBoundingClientRect();
  return { x: r.left - s.left + r.width / 2, y: r.bottom - s.top, w: f.offsetWidth };
}

function project(v, W, H) {
  _v4.copy(v).project(W3.camera);
  return { x: (_v4.x + 1) * 0.5 * W, y: (1 - _v4.y) * 0.5 * H, z: _v4.z };
}

function updateRest() {
  const st = W3.stage, game = document.getElementById('game');
  const W = st.clientWidth, H = st.clientHeight;
  if (W < 40 || H < 40) return false;
  const a = readFighter('fP', st), b = readFighter('fE', st);
  if (!a || !b || b.x - a.x < 20) return false;
  const GW = game ? game.clientWidth : W, GH = game ? game.clientHeight : H;
  { const pr = targetPixelRatio(W, H); if (Math.abs(W3.renderer.getPixelRatio() - pr) > 0.01) W3.renderer.setPixelRatio(pr); }
  const sig = [W, H, a.x, a.y, b.x, b.y, a.w, GW, GH, st.offsetTop, st.offsetLeft, W3.bgReady, W3.renderer.getPixelRatio()].join('|');
  if (sig === W3.layoutSig) return W3.rest.ok;
  W3.layoutSig = sig;

  const R = W3.rest;
  const xL = a.x, xR = b.x, footY = (a.y + b.y) / 2, wpx = a.w || 150;
  const k = (xR - xL) / (2 * PED_X);
  const kpH = (CHAR_CONFIG.kp.screenH * wpx) / k;   // referans boy (dünya)
  const U = kpH / CHAR_CONFIG.kp.height;            // eski 3B birimi -> dünya
  Object.assign(R, { W, H, k, wpx, footY, U, cx: (xL + xR) / 2 });

  const cam = W3.camera;
  cam.fov = W / H > 1.2 ? 26 : 30;
  cam.aspect = W / H;
  cam.clearViewOffset();
  cam.near = 0.05 * U;
  cam.far = 120 * U;
  const pitch = 0.17;
  R.target.set(0, kpH * 0.46, 0);
  R.dir.set(0, Math.sin(pitch), Math.cos(pitch));
  let dist = 8 * U;
  const pl = new THREE.Vector3(-PED_X, 0, 0), pr = new THREE.Vector3(PED_X, 0, 0), p0 = new THREE.Vector3();
  for (let i = 0; i < 6; i++) {
    cam.position.copy(R.target).addScaledVector(R.dir, dist);
    cam.lookAt(R.target);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    const gl = project(pl, W, H), gr = project(pr, W, H);
    const g = gr.x - gl.x;
    if (g <= 1) break;
    dist *= g / (xR - xL);
  }
  R.dist = dist;
  R.pos.copy(cam.position);
  const gl = project(pl, W, H), gr = project(pr, W, H);
  const dx = (xL + xR) / 2 - (gl.x + gr.x) / 2;
  const dy = footY - (gl.y + gr.y) / 2;
  R.offX = -dx; R.offY = -dy;
  cam.setViewOffset(W, H, -dx, -dy, W, H);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);

  // kesirli CSS boyutu: çizim tamponu ekran pikseline birebir oturur (yarım piksel ölçek bulanıklığı yok)
  const rc = st.getBoundingClientRect();
  W3.renderer.setSize(rc.width || W, rc.height || H, false);
  const db = W3.renderer.getDrawingBufferSize(new THREE.Vector2());
  W3.bloom?.setSize(db.x, db.y);

  // kaideler
  const runeR = (0.74 * wpx) / k;
  for (const side of ['p', 'e']) {
    const P = W3.peds[side], x = side === 'p' ? -PED_X : PED_X;
    P.rune.position.set(x, 0.006 * U, 0);
    P.rune.scale.setScalar(runeR);
    P.light.position.set(x, 0.14 * U, 0.42 * U);
    P.light.distance = 2.9 * U;
    P.baseI = 0.2 * Math.pow(U, 1.5); // ayaklar artık ışığın tam üstünde: bacak dokusu yıkanmasın
  }
  W3.ambient.material.uniforms.uScale.value = U;
  for (const side of ['p', 'e']) if (W3.actors[side]) placeActorScale(W3.actors[side]);

  if (W3.arenaGroup) placeArena();
  else if (W3.bgReady && W3.bgTex) buildBackdrop(game, st);
  R.ok = true;
  return true;
}

/* ============================== 3B arena ============================== */
// GLB'yi dünyaya oturtur: zemin eğimi alınır, mangal gibi yüksek parçalar dik kalır, taş kabartması ayak altında yumuşatılır
function seatArenaPoint(x, y, z, out) {
  const A = ARENA3D, fz = A.fz, fy = A.fy, n = fz.length;
  const floor = q => { if (q <= fz[0]) return fy[0]; if (q >= fz[n - 1]) return fy[n - 1]; let i = 1; while (fz[i] < q) i++; return lerp(fy[i - 1], fy[i], (q - fz[i - 1]) / (fz[i] - fz[i - 1])); };
  let h = y - floor(z), Z = z > A.zb ? (z - A.z0) * A.kz : (A.zb - A.z0) * A.kz + (z - A.zb);
  if (Math.abs(Math.abs(x) - A.bowlX) < 0.06 && z > 0.03 && z < 0.145 && h < 0.16) {
    const b = clamp((h - 0.004) / 0.02, 0, 1);
    h = lerp(h, y - floor(A.bowlZ), b); Z = lerp(Z, (A.bowlZ - A.z0) * A.kz + (z - A.bowlZ), b);
  }
  h -= 0.6 * h * Math.exp(-(h * h) / 0.000144);
  return out.set(x, h - 0.0012, Z);
}
const ARENA_VERT = `uniform mat3 uUvT; varying vec2 vUv; varying vec3 vP;
  void main(){ vUv = (uUvT * vec3(uv, 1.0)).xy; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// ışığı dokusuna işli arena için tek geçişli hafif gölgelendirici: PBR yok, telefonda düz resim kadar ucuz
const ARENA_FRAG = `uniform sampler2D uMap; uniform sampler2D uEm; uniform float uHasE; uniform vec2 uRes; uniform float uTime; uniform float uDim;
  uniform float uDanger; uniform vec2 uFlick; uniform vec3 uHaze; uniform vec3 uPool; uniform vec3 uColP; uniform vec3 uColE; varying vec2 vUv; varying vec3 vP;
  void main(){
    float far = (1.0 - smoothstep(-0.72, -0.10, vP.z));
    vec3 a = texture2D(uMap, vUv, far * 1.5).rgb;                 // uzak plan hafif yumuşak: dövüşçülerle yarışmaz
    vec3 e = uHasE > 0.5 ? texture2D(uEm, vUv, far).rgb : a * smoothstep(0.06, 0.24, min(a.g, a.b) - a.r);
    float lum = dot(a, vec3(0.2126, 0.7152, 0.0722));
    vec3 col = mix(a, lum * vec3(0.84, 0.95, 1.2), 0.16 + 0.34 * far);
    col *= mix(1.12, 0.7, far);
    // mangal ışığı
    vec3 q = vec3(abs(vP.x) - 0.299, vP.y - 0.14, vP.z + 0.19);
    float w = (vP.x < 0.0 ? uFlick.x : uFlick.y) / (1.0 + dot(q, q) * 70.0);
    col += a * vec3(1.0, 0.44, 0.14) * w * 1.5;
    // karakterlerin taraf rengi zemine vurur
    vec2 d1 = (vP.xz - vec2(uPool.z - uPool.x, 0.0)) / uPool.y, d2 = (vP.xz - vec2(uPool.z + uPool.x, 0.0)) / uPool.y;
    float fl = (1.0 - smoothstep(0.0, 0.03, abs(vP.y)));
    col *= mix(1.0, 0.74, fl);                                    // rünlü zemin bir ton kısık: ayaklar ve gölgeler okunur
    col += (a + 0.02) * (uColP * exp(-dot(d1, d1)) + uColE * exp(-dot(d2, d2))) * fl * 0.5;
    // uzak plan pusu: koyu zırhlı siluetin arkası bir ton açık kalır
    col = mix(col, uHaze, far * 0.36 * (1.0 - smoothstep(0.12, 0.95, vP.y)));
    col *= mix(1.0, 0.3, (1.0 - smoothstep(-0.2, -0.01, vP.y)));          // basamaklar alt panele doğru kararır
    vec2 s = gl_FragCoord.xy / uRes;
    float vig = (1.0 - smoothstep(0.3, 1.15, length((s - vec2(0.5, 0.46)) * vec2(1.0, 1.1))));
    col *= mix(0.42, 1.0, vig) * uDim;
    col += e * (0.75 + 0.2 * sin(uTime * 1.7 + vP.x * 9.0)) * mix(0.7, 1.0, uDim) * mix(0.55, 1.0, vig) * mix(1.0, 0.5, fl);
    col = mix(col, col * vec3(1.3, 0.66, 0.62), uDanger * (0.16 + 0.07 * sin(uTime * 4.0)) * (1.0 - vig * 0.5));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;
function mountArena(gltf) {
  const G = new THREE.Group(); G.name = 'arenaGroup';
  const U = { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uDim: { value: 1 }, uDanger: { value: 0 }, uFlick: { value: new THREE.Vector2(1, 1) },
    uHaze: { value: new THREE.Color(0x3a4768) }, uPool: { value: new THREE.Vector3(0.2, 0.14, 0) }, uColP: { value: new THREE.Color(0x1d8fb8) }, uColE: { value: new THREE.Color(0xc46a16) } };
  const root = gltf.scene || gltf.scenes[0], v = new THREE.Vector3(), q = new THREE.Vector3();
  root.updateMatrixWorld(true);
  let tris = 0;
  root.traverse(m => {
    if (!m.isMesh) return;
    const src = m.geometry.attributes.position, n = src.count, pos = new Float32Array(n * 3), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(src, i).applyMatrix4(m.matrixWorld); seatArenaPoint(v.x, v.y, v.z, q).toArray(pos, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', m.geometry.attributes.uv); if (m.geometry.index) g.setIndex(m.geometry.index);
    tris += (g.index ? g.index.count : n) / 3;
    const M = Array.isArray(m.material) ? m.material[0] : m.material, map = M.map, em = M.emissiveMap;
    for (const t of [map, em]) if (t) { t.anisotropy = W3.maxAniso; t.colorSpace = THREE.SRGBColorSpace; t.updateMatrix(); t.needsUpdate = true; }
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...U, uMap: { value: map }, uEm: { value: em || map }, uHasE: { value: em ? 1 : 0 }, uUvT: { value: map ? map.matrix : new THREE.Matrix3() } },
      vertexShader: ARENA_VERT, fragmentShader: ARENA_FRAG, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 6
    });
    const mesh = new THREE.Mesh(g, mat); mesh.name = 'arena'; mesh.frustumCulled = false; mesh.renderOrder = -50; mesh.matrixAutoUpdate = false; G.add(mesh);
  });
  if (!tris) throw new Error('arena GLB boş');
  // sütunların arasından görünen gece göğü: ay ışığı, sis ve uzak dağlar
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uDim: U.uDim, uRes: U.uRes, uDanger: U.uDanger }, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uDim; uniform vec2 uRes; uniform float uDanger; varying vec2 vP;
      float h1(float n){ return fract(sin(n * 91.7) * 4375.5); }
      float ridge(float x, float k, float s){ float i = floor(x * k), f = fract(x * k); f = f * f * (3.0 - 2.0 * f); return mix(h1(i + s), h1(i + 1.0 + s), f); }
      void main(){
        vec2 p = vP; float y = p.y;
        vec3 col = mix(vec3(0.040, 0.066, 0.140), vec3(0.008, 0.013, 0.034), smoothstep(0.15, 1.25, y));
        float m = length((p - vec2(0.0, 0.62)) * vec2(1.0, 0.82));
        col += vec3(0.10, 0.14, 0.26) * exp(-m * m * 7.0) * 0.72 + vec3(0.36, 0.46, 0.68) * exp(-m * m * 90.0) * 0.2;
        vec2 c = floor(p * 70.0), f = fract(p * 70.0) - 0.5; float st = h1(dot(c, vec2(1.0, 57.0)));
        col += vec3(0.5, 0.6, 0.85) * step(0.985, st) * (1.0 - smoothstep(0.0, 0.16, length(f))) * smoothstep(0.5, 0.9, y) * (0.6 + 0.4 * sin(uTime * 1.3 + st * 90.0));
        float r1 = 0.30 + 0.17 * ridge(p.x, 5.0, 3.0) + 0.05 * ridge(p.x, 17.0, 8.0), r2 = 0.17 + 0.13 * ridge(p.x, 7.0, 21.0) + 0.04 * ridge(p.x, 23.0, 5.0);
        col = mix(col, vec3(0.040, 0.058, 0.110), (1.0 - smoothstep(-0.012, 0.012, y - r1)));
        col = mix(col, vec3(0.021, 0.034, 0.070), (1.0 - smoothstep(-0.012, 0.012, y - r2)));
        float my = (y - 0.10) * 5.2, mist = exp(-my * my) * (0.75 + 0.25 * sin(p.x * 7.0 + uTime * 0.12) * sin(p.x * 3.1 - uTime * 0.07));
        col = mix(col, vec3(0.048, 0.070, 0.130), mist * 0.7);
        vec2 s = gl_FragCoord.xy / uRes;
        col *= mix(0.5, 1.0, (1.0 - smoothstep(0.3, 1.15, length((s - vec2(0.5, 0.46)) * vec2(1.0, 1.1))))) * uDim;
        col = mix(col, col * vec3(1.5, 0.6, 0.6), uDanger * 0.2);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }` }));
  sky.position.set(0, 0, -1.15); sky.renderOrder = -90; sky.frustumCulled = false; G.add(sky);
  // mangal alevleri
  const flame = [-1, 1].map(sd => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.135), additive(new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uSeed: { value: sd * 3.7 }, uDim: U.uDim }, vertexShader: FS_VERT_UV,
      fragmentShader: `uniform float uTime; uniform float uSeed; uniform float uDim; varying vec2 vUv;
        void main(){
          vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y); float t = uTime * 1.9 + uSeed;
          p.x += (sin(p.y * 7.0 - t * 4.1) * 0.16 + sin(p.y * 13.0 - t * 6.7 + 1.3) * 0.09) * p.y;
          // üç dil: ortadaki uzun, yanlar kısa; kenarlar titreşir
          float b = 0.0;
          for (int i = 0; i < 3; i++) {
            float fi = float(i) - 1.0, hgt = (i == 1 ? 0.95 : 0.6) * (0.86 + 0.14 * sin(t * (5.0 + fi) + fi * 2.0));
            float y = p.y / hgt, w = (0.34 - 0.08 * abs(fi)) * (1.0 - pow(clamp(y, 0.0, 1.0), 1.5)) * (0.8 + 0.2 * sin(y * 8.0 - t * 7.0 + fi * 2.1)) + 0.012;
            b = max(b, (1.0 - smoothstep(0.0, 1.0, abs(p.x - fi * 0.36 * (1.0 - 0.5 * p.y)) / w)) * (1.0 - smoothstep(0.5, 1.02, y)));
          }
          b *= smoothstep(0.0, 0.12, p.y);
          vec3 col = mix(vec3(0.62, 0.07, 0.005), vec3(1.0, 0.42, 0.07), smoothstep(0.05, 0.6, b));
          col = mix(col, vec3(1.0, 0.8, 0.42), smoothstep(0.62, 1.0, b) * (1.0 - p.y));
          gl_FragColor = vec4(col, clamp(b * 1.15, 0.0, 1.0) * mix(0.7, 1.0, uDim)); ${OUT_GLSL}
        }` })));
    f.position.set(sd * 0.299, ARENA3D.bowlY + 0.064, -0.185); f.renderOrder = 1; f.frustumCulled = false; G.add(f); return f;
  });
  W3.scene.add(G);
  Object.assign(W3, { arenaGroup: G, arenaMat: U, arenaFx: { flame, sky, tris } });
}
// ölçek: platform dövüş hattında ekranı, sütunlar arkada kenarları kaplar; karakter mesafesi (PED_X, k) değişince kendisi uyar
function placeArena() {
  const R = W3.rest, A = ARENA3D, w = R.W / R.k, h = 0.51 * w;
  const back = 1 + PULL * 0.42; // kamera geri çekildiğinde de kenar boşluğu görünmez
  const s1 = (w * back) / A.plat, den = A.wing - (A.wingZ * h) / R.dist, s2 = den > 0.05 ? (h * 1.04) / den : 1e9;
  const s = clamp(s2, s1, s1 * 1.25);
  W3.arenaGroup.scale.setScalar(s); W3.arenaGroup.position.set((R.W / 2 - R.cx) / R.k, 0, 0); // arena ekranda ortalı; karakterler kendi kaidesinde W3.arenaGroup.updateMatrixWorld(true);
  const U = W3.arenaMat; U.uRes.value.copy(W3.renderer.getDrawingBufferSize(new THREE.Vector2()));
  U.uPool.value.set(PED_X / s, (0.62 * R.wpx) / R.k / s, -W3.arenaGroup.position.x / s);
  R.arenaS = s;
}

// arena-tapinak.jpg'yi CSS 'cover %50 %62' dikdörtgenine birebir oturan, kamera ışınları üzerinde derinlik verilmiş ızgaraya yerleştirir
function buildBackdrop(game, st) {
  const R = W3.rest, cam = W3.camera;
  const GW = game ? game.clientWidth : R.W, GH = game ? game.clientHeight : R.H;
  const sc = Math.max(GW / ARENA.w, GH / ARENA.h);
  const ox = (GW - ARENA.w * sc) * 0.5, oy = (GH - ARENA.h * sc) * ARENA.posY;
  const sx = st.offsetLeft || 0, sy = st.offsetTop || 0;
  const rect = { x: ox - sx, y: oy - sy, w: ARENA.w * sc, h: ARENA.h * sc };

  const pedDepth = -_v1.set(0, 0, 0).applyMatrix4(cam.matrixWorldInverse).z;
  const horizon = R.footY - R.H * 0.42;
  const NX = 22, NY = 40, u0 = -0.3, u1 = 1.3, v0 = -0.12, v1 = 1.12;
  const count = (NX + 1) * (NY + 1);
  const pos = new Float32Array(count * 3), uv = new Float32Array(count * 2), far = new Float32Array(count);
  const inv = cam.projectionMatrixInverse, mw = cam.matrixWorld;
  let n = 0;
  for (let j = 0; j <= NY; j++) {
    const v = lerp(v0, v1, j / NY);
    const syp = rect.y + v * rect.h;
    let depth, farT;
    if (syp >= R.footY) {
      depth = pedDepth * lerp(1, 0.74, sstep((syp - R.footY) / (R.H * 0.55)));
      farT = 0;
    } else {
      const f = clamp((R.footY - syp) / Math.max(40, R.footY - horizon), 0, 1.7);
      depth = pedDepth * (1 + 1.9 * Math.pow(f, 1.45));
      farT = clamp(f / 1.4, 0, 1);
    }
    for (let i = 0; i <= NX; i++) {
      const u = lerp(u0, u1, i / NX);
      const sxp = rect.x + u * rect.w;
      _v2.set((sxp / R.W) * 2 - 1, 1 - (syp / R.H) * 2, 0.5).applyMatrix4(inv);
      _v2.multiplyScalar(depth / -_v2.z).applyMatrix4(mw);
      pos.set([_v2.x, _v2.y, _v2.z], n * 3);
      uv.set([u, 1 - v], n * 2);
      far[n] = farT;
      n++;
    }
  }
  const idx = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aFar', new THREE.BufferAttribute(far, 1));
  g.setIndex(idx);
  if (!W3.bgMat) {
    W3.bgMat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: W3.bgTex }, uRes: { value: new THREE.Vector2(1, 1) }, uHaze: { value: new THREE.Color(0x9fb8ff) },
        uDim: { value: 0.96 }, uDanger: { value: 0 }, uTime: { value: 0 } },
      vertexShader: `attribute float aFar; varying vec2 vUv; varying float vFar;
        void main(){ vUv = uv; vFar = aFar; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec2 uRes; uniform vec3 uHaze; uniform float uDim; uniform float uDanger; uniform float uTime;
        varying vec2 vUv; varying float vFar;
        void main(){
          vec3 col = texture2D(uMap, vUv).rgb;
          col = mix(col, col * uHaze + vec3(0.006, 0.01, 0.02), vFar * 0.28);
          // atmosferik ayrışma: uzak plan biraz soğuk, az doygun ve bir ton koyu → karakter silüeti öne çıkar
          float lum = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(col, vec3(lum) * vec3(0.9, 0.97, 1.1), clamp(vFar, 0.0, 1.0) * 0.24);
          col *= 1.0 - clamp(vFar, 0.0, 1.0) * 0.1;
          vec2 q = gl_FragCoord.xy / uRes;
          float vig = smoothstep(1.2, 0.32, length((q - vec2(0.5, 0.42)) * vec2(1.0, 1.15)));
          col *= mix(0.58, 1.0, vig) * uDim;
          col = mix(col, col * vec3(1.25, 0.72, 0.7), uDanger * (0.12 + 0.06 * sin(uTime * 4.0)) * (1.0 - vig * 0.6));
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false, toneMapped: false
    });
  }
  W3.bgMat.uniforms.uMap.value = W3.bgTex;
  const db = W3.renderer.getDrawingBufferSize(new THREE.Vector2());
  W3.bgMat.uniforms.uRes.value.copy(db);
  if (W3.bg) { W3.bg.geometry.dispose(); W3.bg.geometry = g; }
  else {
    W3.bg = new THREE.Mesh(g, W3.bgMat);
    W3.bg.renderOrder = -100;
    W3.bg.frustumCulled = false;
    W3.scene.add(W3.bg);
  }
}

/* ============================== karakterler ============================== */
function collectBones(model) {
  const map = new Map();
  model.traverse(node => { if (node.name) map.set(node.name, node); });
  const g = n => map.get(n) || null;
  return {
    hip: g('Hip') || g('Pelvis'), pelvis: g('Pelvis'), waist: g('Waist'), spine01: g('Spine01'), spine02: g('Spine02'),
    neck: g('NeckTwist01'), head: g('Head'),
    lClav: g('L_Clavicle'), lUpper: g('L_Upperarm'), lFore: g('L_Forearm'), lHand: g('L_Hand'),
    rClav: g('R_Clavicle'), rUpper: g('R_Upperarm'), rFore: g('R_Forearm'), rHand: g('R_Hand'),
    lThigh: g('L_Thigh'), lCalf: g('L_Calf'), lFoot: g('L_Foot'), rThigh: g('R_Thigh'), rCalf: g('R_Calf'), rFoot: g('R_Foot')
  };
}

function rotateBoneModelAxis(bone, modelRoot, axisModel, angle) {
  if (!bone || !bone.parent || Math.abs(angle) < 1e-4) return;
  modelRoot.getWorldQuaternion(_qModelWorld);
  bone.parent.getWorldQuaternion(_qParentWorld);
  _qInvParent.copy(_qParentWorld).invert();
  _vAxis.copy(axisModel).applyQuaternion(_qModelWorld).applyQuaternion(_qInvParent).normalize();
  _qDelta.setFromAxisAngle(_vAxis, angle);
  bone.quaternion.premultiply(_qDelta);
}

function patchMaterial(m, actor) {
  const cfg = actor.cfg, U = actor.uni;
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, U);
    const tail = cfg.tail ? 1 : 0;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform vec4 uTail; uniform vec3 uTailY; uniform float uTailAmp; uniform vec2 uTailCurl;
        uniform vec4 uHandL; uniform vec4 uHandR; uniform vec2 uFist;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_SKINNING
        {
          // parmak kemiği yok: el ağırlıklı köşeleri bilekte toplayıp kapalı yumruk / kıvrık pençe hissi
          float wl = dot(skinWeight, vec4(lessThan(abs(skinIndex - vec4(uHandL.w)), vec4(0.5))));
          float wr = dot(skinWeight, vec4(lessThan(abs(skinIndex - vec4(uHandR.w)), vec4(0.5))));
          vec3 hc = wl > wr ? uHandL.xyz : uHandR.xyz;
          float fw = smoothstep(0.4, 0.92, max(wl, wr)) * uFist.x;
          vec3 hd = transformed - hc; float hl = length(hd);
          float nl = hl > uFist.y ? uFist.y + (hl - uFist.y) * 0.22 : hl;
          transformed = mix(transformed, hc + hd * (nl / max(hl, 1e-5)), fw);
        }
        #endif
        #if ${tail}
          float tw = clamp((uTail.x - position.x) / uTail.y, 0.0, 1.0);
          tw = tw * tw * (3.0 - 2.0 * tw);
          tw *= smoothstep(uTailY.x - 0.05, uTailY.x + 0.02, position.y) * (1.0 - smoothstep(uTailY.y - 0.02, uTailY.y + 0.05, position.y));
          float ph = uTime * uTail.w - tw * uTailY.z;
          float tw2 = tw * tw;
          transformed.z += sin(ph) * uTailAmp * tw2;
          transformed.y += cos(ph * 0.9 + 0.6) * uTailAmp * 0.5 * tw2;
          transformed.x += sin(ph * 0.5) * uTailAmp * 0.25 * tw2 + uTailCurl.x * tw2;
          transformed.y += uTailCurl.y * tw2;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `
        #ifdef USE_MAP
          // doku keskinleştirme (unsharp mask, 4 komşu): 1K dokulardaki kürk/pul/dikiş detayını belirginleştirir
          vec4 sampledDiffuseColor = texture2D(map, vMapUv);
          vec2 txl = 1.0 / vec2(textureSize(map, 0));
          vec3 nbr = (texture2D(map, vMapUv + vec2(txl.x, 0.0)).rgb + texture2D(map, vMapUv - vec2(txl.x, 0.0)).rgb
                    + texture2D(map, vMapUv + vec2(0.0, txl.y)).rgb + texture2D(map, vMapUv - vec2(0.0, txl.y)).rgb) * 0.25;
          sampledDiffuseColor.rgb = max(sampledDiffuseColor.rgb + (sampledDiffuseColor.rgb - nbr) * uSharp, vec3(0.0));
          diffuseColor *= sampledDiffuseColor;
        #endif`)
      .replace('#include <common>', `#include <common>
        uniform float uSharp;
        uniform vec3 uRim; uniform float uRimStr; uniform vec3 uFlash; uniform vec3 uBounce; uniform vec3 uKey;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec3 rN = normalize(normal); vec3 rV = normalize(vViewPosition);
          float rimF = pow(1.0 - clamp(abs(dot(rN, rV)), 0.0, 1.0), 3.2);
          totalEmissiveRadiance += uRim * rimF * uRimStr + uFlash * (0.18 + 0.82 * rimF);
          float upN = clamp(rN.y, 0.0, 1.0), dnN = clamp(-rN.y, 0.0, 1.0);
          float edge = pow(1.0 - clamp(abs(dot(rN, rV)), 0.0, 1.0), 2.4);
          // üst kontur (omuz/kafa/kuyruk sırtı): ince soğuk-beyaz ay ışığı rim'i → arka plandan ayrışır
          totalEmissiveRadiance += uKey * edge * smoothstep(0.05, 0.75, upN);
          // alt kontur: kaide rün renginde yansıma (bounce) — zemine bağlar
          totalEmissiveRadiance += uBounce * (dnN * 0.16 + edge * smoothstep(0.0, 0.7, dnN) * 0.55);
        }`)
      .replace('#include <opaque_fragment>', `
        // netlik: ACES ton eşleme renkleri soldurup karakteri arka plana karıştırıyordu → hafif doygunluk +
        // orta tonlarda kontrast (yalnız karakter malzemesinde; ek geçiş/bellek yok)
        {
          float lum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
          outgoingLight = max(mix(vec3(lum), outgoingLight, 1.2), vec3(0.0));
          outgoingLight *= pow(max(lum, 1e-4) / 0.18, 0.12);
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `savas3d-${cfg.tail ? 'tail' : 'notail'}`;
}

// el kemiğine bağlı köşelerden bilek merkezi (bind uzayı) — yumruk sıkma için
function measureHands(actor) {
  let mesh = null;
  actor.model.traverse(o => { if (!mesh && o.isSkinnedMesh) mesh = o; });
  if (!mesh) return;
  const sk = mesh.skeleton, g = mesh.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if (!pos || !si || !sw) return;
  let ext = 0;
  [['L_Hand', 'uHandL'], ['R_Hand', 'uHandR']].forEach(([nm, key]) => {
    const h = sk.bones.findIndex(b => b.name === nm);
    if (h < 0) return;
    const wr = new THREE.Vector3(), all = new THREE.Vector3(), v = new THREE.Vector3();
    let nw = 0, na = 0;
    for (let j = 0; j < pos.count; j++) {
      let wt = 0;
      for (let c = 0; c < 4; c++) if (si.getComponent(j, c) === h) wt += sw.getComponent(j, c);
      if (wt > 0.3 && wt < 0.7) { v.fromBufferAttribute(pos, j); wr.add(v); nw++; }
      else if (wt >= 0.9) { v.fromBufferAttribute(pos, j); all.add(v); na++; }
    }
    if (!na) return;
    all.divideScalar(na);
    const c = nw ? wr.divideScalar(nw).lerp(all, 0.35) : all;
    let md = 0;
    for (let j = 0; j < pos.count; j += 1) {
      let wt = 0;
      for (let k = 0; k < 4; k++) if (si.getComponent(j, k) === h) wt += sw.getComponent(j, k);
      if (wt >= 0.9) md = Math.max(md, v.fromBufferAttribute(pos, j).distanceTo(c));
    }
    ext = Math.max(ext, md);
    actor.uni[key].value.set(c.x, c.y, c.z, h);
  });
  if (ext > 0) actor.uni.uFist.value.y = ext * 0.3;
}

function stylizeMaterials(actor) {
  const runeTint = new THREE.Color(actor.side === 'p' ? 0x16384d : 0x45280a);
  actor.materials = [];
  actor.model.traverse(obj => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const tuned = mats.map(src => {
      const m = src.clone();
      // HD: aşırı mat yumuşatma kaldırıldı (zırh/kabuk çizgisi ve göz parlaması görünür), metal hâlâ sınırlı
      if ('roughness' in m) m.roughness = Math.min(1, Math.max(0.56, (m.roughness ?? 0.85) * 0.98));
      if ('metalness' in m) m.metalness = Math.min(0.3, (m.metalness ?? 0.15) * 0.75);
      if ('envMapIntensity' in m) m.envMapIntensity = 0.38; // gri ortam yansıması karakteri sisli gösteriyordu
      if (m.normalMap && m.normalScale) m.normalScale.multiplyScalar(1.6); // kürk/pul/zırh kabartması
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
        const tx = m[key];
        if (!tx) continue;
        tx.anisotropy = W3.maxAniso || 8;      // eğik açıdaki yüzeylerde (omuz, bacak, kuyruk) doku netliği
        tx.minFilter = THREE.LinearMipmapLinearFilter;
        tx.magFilter = THREE.LinearFilter;
        tx.needsUpdate = true;
      }
      if (m.emissive) { m.emissive.copy(runeTint); m.emissiveIntensity = 0.08 * (actor.cfg.bounce ?? 1); }
      if (m.color) m.color.multiplyScalar(1.06);
      if (m.isMeshStandardMaterial) patchMaterial(m, actor);
      m.needsUpdate = true;
      actor.materials.push(m);
      return m;
    });
    obj.material = Array.isArray(obj.material) ? tuned : tuned[0];
    obj.frustumCulled = false;
  });
}

function createActor(side, ch, port, gltf) {
  const cfg = CHAR_CONFIG[ch];
  const t = cfg.tail;
  const a = {
    side, ch, cfg, port, gltf, dir: side === 'p' ? 1 : -1,
    anchor: new THREE.Group(), root: new THREE.Group(), model: null, bones: null,
    actions: new Map(), clips: new Map(), mixer: null, activeAction: null, oneShot: null,
    motion: null, state: 'idle', stanceWeight: 1, baseYaw: BASE_YAW[side], phase: side === 'p' ? 0 : 1.85,
    travel: { x: 0, y: 0, z: 0, zTo: 0, sx: 1, sy: 1, s: 1 }, tw: null, deferred: null,
    pose: { guard: mkPose(9, 6), stunned: mkPose(14, 5), victory: mkPose(4, 5), defeat: mkPose(3.5, 5),
      windup: mkPose(22, 16), hit: mkPose(30, 7), trapReady: mkPose(8, 6) },
    poseUntil: {}, flash: 0, flashCol: new THREE.Color(1, 1, 1), kozUntil: 0, intro: 0, worldH: 1,
    trails: [],
    uni: {
      uTime: { value: 0 }, uTail: { value: new THREE.Vector4(t?.x ?? 0, t?.len ?? 1, 0, t?.freq ?? 0) },
      uTailY: { value: new THREE.Vector3(t?.y0 ?? 0, t?.y1 ?? 1, t?.wave ?? 3) }, uTailAmp: { value: t?.amp ?? 0 }, uTailCurl: { value: new THREE.Vector2(...(t?.curl || [0, 0])) },
      uRim: { value: new THREE.Color(cfg.rim) }, uRimStr: { value: 0.28 }, uFlash: { value: new THREE.Vector3() },
      uBounce: { value: new THREE.Color(SIDE_COLOR[side]).multiplyScalar(0.16 * (cfg.bounce ?? 1)) },
      uKey: { value: new THREE.Color(0xbcd2ff).multiplyScalar(0.26) },
      uHandL: { value: new THREE.Vector4(0, 0, 0, -9) }, uHandR: { value: new THREE.Vector4(0, 0, 0, -9) },
      uFist: { value: new THREE.Vector2(1, 0.04) },
      uSharp: { value: 0.85 }
    }
  };
  const model = cloneSkinned(gltf.scene);
  a.model = model;
  stylizeMaterials(a);
  try { measureHands(a); } catch (e) { /* yumruk sıkma isteğe bağlı */ }
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y < 0.01) throw new Error(`${ch} modelinin ölçüsü alınamadı.`);
  const scale = cfg.height / size.y;
  const ws = cfg.widthScale ?? 1;
  model.scale.set(scale * ws, scale, scale * ws);
  a.baseModelY = -box.min.y * scale;
  model.position.set(0, a.baseModelY, 0);
  a.root.rotation.y = a.baseYaw;
  a.root.add(model);
  a.anchor.add(a.root);
  W3.scene.add(a.anchor);
  a.bones = collectBones(model);
  // taban payı: bağlama pozunda ayak/parmak kemiğinin yerden yüksekliği → duruş alçalınca ayak zemine gömülmez (groundFeet)
  a.anchor.updateMatrixWorld(true);
  a.soles = [a.bones.lFoot, a.bones.rFoot, model.getObjectByName('L_ToeBase'), model.getObjectByName('R_ToeBase')].filter(Boolean)
    .map(bone => ({ bone, y: bone.getWorldPosition(new THREE.Vector3()).y }));
  a.clips = new Map(gltf.animations.map(c => [c.name.toLowerCase(), c]));
  a.mixer = new THREE.AnimationMixer(a.root);
  for (const [name, clip] of a.clips) a.actions.set(name, a.mixer.clipAction(clip));
  a.mixer.addEventListener('finished', ev => {
    if (ev.action === a.oneShot) { a.oneShot = null; startIdle(a, 0.16); }
  });
  placeActorScale(a);
  applyGear(a);
  startIdle(a, 0);
  beginIntro(a);
  return a;
}

/* ============================== eşyalar (10.0) ==============================
   Oyun sayfası karakter kutusuna data-gear="kilic,migfer,zirh,pelerin" yazar; burada eşyalar kemiklere takılır
   (silah sağ ele, miğfer başa, zırh göğse). Pelerin gerçek kumaş gibi simüle edilir.
   Modeller models/gear/ klasöründeki GLB dosyalarından yüklenir; dosya yoksa o eşya 3B'de gösterilmez.
   Ölçüler bağlama (bind) pozundaki köşe noktalarından ölçülür; üç karakterin farklı gövdesine oturur. */
const GEAR_IDS = ['kilic', 'balta', 'cekic', 'mizrak', 'cift', 'asa', 'simsek', 'gurz', 'topuz', 'ates', 'migfer', 'zirh', 'bel', 'cizme', 'omuz', 'pelerin'];

/* ---------- eşya modelleri: models/gear/<id>.glb (yoksa 3B'de takılmaz; 2B rozet ve bonus çalışır) ----------
   Beklenen dışa aktarım: Y yukarı, ön yüz +Z (glTF varsayılanı), merkezde. Silahlar dik: sap aşağıda, uç yukarıda.
   Pelerin: models/gear/pelerin.png|jpg kumaş dokusu (yoksa pelerin.glb içindeki ilk doku) kumaş simülasyonuna giydirilir.
   GEAR_FIT her eşyanın oturma ayarıdır; modeller gelince göz kararıyla ince ayarlanır. */
const GEAR_FIT = {
  // Kanatlı Rün Kılıcı (kilic.glb): grip = kabzanın ortası (alttan oran). sword: duruma göre bıçak açısı
  // (rad: 0 = dik yukarı, π/2 = rakibe yatay) ve bıçak boyunca iz; bıçak hiçbir pozda zemine gömülmez.
  // hold: kabzanın yumruk içinde bileğe ve el sırtına doğru kayması (el boyunun oranı), parmaklar kabzayı sarar
  kilic: { len: 0.6, grip: 0.185, fist: true, hold: { kp: [0.13, 0.2], gt: [0.13, 0.2] }, tilt: 0.55, cs: { gte: { tilt: 0.7 }, kpe: { tilt: 0.5 } },
    side: { p: { guard: { tilt: 0.78 } } }, guard: { tilt: 0.32 }, sword: { victory: { tilt: 0.12 }, stunned: { tilt: 2.4 }, defeat: { tilt: 2.5 }, trap: { tilt: 0.95 }, tip: 0.815, trail: [0.34, 0.84] } },
// Buz Rünlü Savaş Baltası (balta.glb): çift ağızlı, +X = büyük ağız
  balta: { len: 0.56, grip: 0.19, fist: true, hold: { kp: [0.13, 0.2], gt: [0.13, 0.2] }, tilt: 0.5,
    side: { p: { tilt: 0.6, guard: { tilt: 0.85 } } }, guard: { tilt: 0.08 }, sword: { victory: { tilt: 0.1 }, stunned: { tilt: 2.4 }, defeat: { tilt: 2.5 }, trap: { tilt: 1.15 }, tip: 0.81, trail: [0.4, 0.78] } },
  // Kor Rünlü Savaş Çekici (cekic.glb): +X = çekicin ağır yüzü (rakibe bakar), −X = sivri gaga
  cekic: { len: 0.54, grip: 0.24, axis: true, fist: true, hold: { kp: [0.13, 0.2], gt: [0.13, 0.2] }, tilt: 0.5,
    side: { p: { tilt: 0.6, guard: { tilt: 0.85 } } }, guard: { tilt: 0.08 }, sword: { victory: { tilt: 0.1 }, stunned: { tilt: 2.4 }, defeat: { tilt: 2.5 }, trap: { tilt: 1.15 }, tip: 0.76, trail: [0.4, 0.72] } },
  // Şimşek Mızrağı (mizrak.glb): uzun sap, ortaya yakın tutulur; uç yukarıda, rakibin başının üstünden geçer
  mizrak: { len: 0.95, grip: 0.31, fist: true, hold: { kp: [0.13, 0.2], gt: [0.13, 0.2] }, tilt: 0.32,
    side: { p: { tilt: 0.38, guard: { tilt: 0.7 } } }, guard: { tilt: 0.12 }, sword: { victory: { tilt: 0.1 }, stunned: { tilt: 2.0 }, defeat: { tilt: 2.3 }, trap: { tilt: 0.75 }, tip: 0.69, trail: [0.36, 0.7] } },
  // Çift Uçlu Mızrak (cift.glb): iki ucu da bıçak, tam ortadan tutulur. butt: alt ucun kabzaya uzaklığı (o da zemine gömülmez),
  // trail2: alt bıçağın vuruş izi
  cift: { len: 1.05, grip: 0.48, fist: true, hold: { kp: [0.13, 0.2], gt: [0.13, 0.2] }, tilt: 0.5,
    side: { p: { tilt: 0.55, guard: { tilt: 0.85 } } }, guard: { tilt: 0.3 }, sword: { victory: { tilt: 0.3 }, stunned: { tilt: 2.0 }, defeat: { tilt: 2.1 }, trap: { tilt: 0.95 },
      tip: 0.52, butt: 0.48, trail: [0.2, 0.52], trail2: [-0.17, -0.47] } },
  // Kristal Asa (asa.glb): deri sargısından tutulur, kristal küre yukarıda
  asa: { len: 0.86, grip: 0.355, fist: true, hold: { kp: [0.13, 0.2], gt: [0.13, 0.2] }, tilt: 0.32,
    side: { p: { tilt: 0.4, guard: { tilt: 0.75 } } }, guard: { tilt: 0.14 }, sword: { victory: { tilt: 0.12 }, stunned: { tilt: 2.0 }, defeat: { tilt: 2.2 }, trap: { tilt: 0.85 },
      tip: 0.645, butt: 0.355, trail: [0.32, 0.64] } },
  // Şimşek Çekici (simsek.glb): +X = ağır yüz (rakibe bakar), −X = sivri gaga. bolt: üzerinde dolaşan canlı şimşekler (boltStep)
  simsek: { len: 0.55, grip: 0.27, axis: true, fist: true, hold: { kp: [0.13, 0.2], gt: [0.13, 0.2] }, tilt: 0.5,
    side: { p: { tilt: 0.6, guard: { tilt: 0.85 } } }, guard: { tilt: 0.08 }, sword: { victory: { tilt: 0.1 }, stunned: { tilt: 2.4 }, defeat: { tilt: 2.5 }, trap: { tilt: 1.15 }, tip: 0.73, trail: [0.38, 0.7], bolt: 0.27 },
    cs: { dkp: { tilt: 0.85, guard: { tilt: 1.28 }, trap: { tilt: 1.45 } }, gtp: { tilt: 0.85, guard: { tilt: 1.08 }, trap: { tilt: 1.3 } } } },
  // Kristal Gürz (gurz.glb): dikenli küre, mor kristaller; üzerinde mor enerji dolaşır (BOLTS.gurz)
  gurz: { len: 0.55, grip: 0.27, axis: true, fist: true, hold: { kp: [0.13, 0.2], gt: [0.13, 0.2] }, tilt: 0.5,
    side: { p: { tilt: 0.6, guard: { tilt: 0.85 } } }, guard: { tilt: 0.08 }, sword: { victory: { tilt: 0.1 }, stunned: { tilt: 2.4 }, defeat: { tilt: 2.5 }, trap: { tilt: 1.15 }, tip: 0.73, trail: [0.38, 0.7], bolt: 0.27 },
    cs: { dkp: { tilt: 0.85, guard: { tilt: 1.2 }, trap: { tilt: 1.4 } }, gtp: { tilt: 0.8, guard: { tilt: 1.05 }, trap: { tilt: 1.25 } } } },
  // Zincirli Topuz (topuz.glb: 'sap' + 'top' iki ayrı parça): zincir ve top fizikle sallanır (flailStep)
  topuz: { len: 0.4, grip: 0.32, axis: true, flail: true, fist: true, hold: { kp: [0.13, 0.2], gt: [0.13, 0.2] }, tilt: 0.8,
    side: { p: { tilt: 0.8, guard: { tilt: 1.0 } } }, guard: { tilt: 0.7 }, sword: { victory: { tilt: 0.05 }, stunned: { tilt: 2.2 }, defeat: { tilt: 2.3 }, trap: { tilt: 1.2 }, tip: 0.72, trail: [0, 1] } },
  migfer: { w: 1.12, top: 0.02, ch: { gt: { dy: 0.03 }, kp: { dy: 0.02 } } },
  // Büyülü Göğüslük (zirh.glb, savunma, 10.13): gövdeye ölçülerek giydirilir (armorFit).
  // w: omuz eklemleri arası genişliğe göre zırh genişliği · d: göğüs derinliğine göre zırh derinliği · low: zırhın alt ucu
  // leğen kemiğinin ne kadar altında (boyun oranı) · gap: gövdeyle zırh arasında bırakılan en az boşluk · glow: rün ışığı
  zirh: { torso: true, w: 1.12, d: 1.22, low: 0.035, gap: 0.007, glow: 1.6, ch: { dk: { shell: 1.05 } } },
  // Zırhlı Kemer (bel.glb, 10.15): up: üst kenarın belin ne kadar üstünde olduğu · len: eteğin uyluk boyunca inişi ·
  // leg: etek ucunun uyluğa eşlik payı (0 = hiç, 1 = tamamen)
  bel: { region: 'hips', w: 1.1, d: 1.12, up: 0.35, len: 0.55, aspect: 1, leg: 0.55, gap: 0.006, glow: 1.5, ch: {} },
  // Büyülü Çizme (cizme.glb, 10.16): top: üst kenar dizin ne kadar üstünde (diz–kalça payı) · w: baldır genişliğine göre ·
  // d: ayak uzunluğuna göre · sole: taban kalınlığı (yerin altına) · dx: ileri/geri kaydırma
  cizme: { region: 'legs', top: 0.22, w: 1.3, d: 1.12, sole: 0.004, gap: 0.004, glow: 1.5, ch: { dk: { top: 0.85, w: 1.15 } } },
  // Büyülü Omuzluk (omuz.glb, 10.17): size: üst kol uzunluğuna göre boy · jy: omuz ekleminin kubbe içindeki yüksekliği (0 alt, 1 tepe) ·
  // arm: üst kolu izleme payı (kalanı köprücük) · dx/dy/dz: ileri, yukarı, dışa kaydırma · maxK: çakışmada en çok büyütme
  // Rünlü Pelerin (pelerin.webp + pelerin-isik.webp, 10.18): kumaş simülasyonu. rt: iğne yayının yarı genişliği (omuz genişliğine göre) ·
  // span: iğne yayının açısı · rs: sırt kapsülünün yan yarıçapı (omuz genişliğine göre)
  // bd: iğnelerin omurganın ne kadar gerisinde olduğu (sırt derinliğine göre) · up: iğnelerin boyundan ne kadar yukarıda olduğu
  pelerin: { ch: { dk: { rt: 1.5, span: 1.2, rs: 1.55, bd: 0.72, up: 0.13 } } },
  omuz: { region: 'shoulders', size: 1.55, jy: 0.68, arm: 0.65, gap: 0.004, maxK: 1.3, glow: 1.5, ch: {} }
};
GEAR_FIT.ates = GEAR_FIT.topuz; // Ateş Topuzu (ates.glb): aynı ölçü ve fizik, görünüşü FLAIL_STYLE.ates
const gearAsset = new Map();
// models/gear/liste.json: mevcut dosyaların listesi (ör. ["kilic.glb","pelerin.png"]); boş 404 istekleri olmasın diye
let gearList = null;
function gearHas(name) {
  if (!gearList) gearList = fetch(new URL('./models/gear/liste.json', import.meta.url).href, { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : [])).then(j => new Set(Array.isArray(j) ? j : [])).catch(() => new Set());
  return gearList.then(set => set.has(name));
}
async function gearFetch(url) {
  if (!(await gearHas(url.split('/').pop()))) return null;
  return fetch(url).then(r => (r.ok ? r : null)).catch(() => null);
}
function loadGearAsset(id) {
  if (gearAsset.has(id)) return gearAsset.get(id);
  const base = new URL('./models/gear/', import.meta.url).href;
  let pr;
  if (id === 'pelerin') {
    pr = (async () => {
      for (const ext of ['png', 'jpg', 'webp']) {
        const r = await gearFetch(base + 'pelerin.' + ext);
        if (r && /image/.test(r.headers.get('content-type') || 'image')) {
          const bmp = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY' }).catch(() => null);
          if (bmp) {
            const t = new THREE.Texture(bmp); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true;
            // 10.18: rünlerin ışığı (pelerin-isik.webp, varsa)
            let emi = null;
            const re = await gearFetch(base + 'pelerin-isik.webp');
            if (re) { const eb = await createImageBitmap(await re.blob(), { imageOrientation: 'flipY' }).catch(() => null); if (eb) { emi = new THREE.Texture(eb); emi.colorSpace = THREE.SRGBColorSpace; emi.flipY = false; emi.needsUpdate = true; } }
            return { tex: t, emi };
          }
        }
      }
      const g = await gearGLB(base + 'pelerin.glb');
      let tex = null; g?.scene.traverse(o => { if (!tex && o.isMesh && o.material?.map) tex = o.material.map; });
      return tex ? { tex } : null;
    })();
  } else pr = (async () => {
    // önce koddan kurulan model (models/gear/<id>.js, build…(THREE) dışa aktarır; tutuş noktası orijinde), yoksa GLB
    if (await gearHas(id + '.js')) {
      const m = await import(base + id + '.js');
      const fn = Object.values(m).find(f => typeof f === 'function');
      const g = fn && fn(THREE);
      if (g && g.isObject3D) return { scene: g, origin: true };
    }
    const g = await gearGLB(base + id + '.glb');
    return g ? { scene: g.scene } : null;
  })();
  pr = pr.catch(err => { console.warn('[Savaş Sanatı 3B] eşya modeli yüklenemedi', id, err); return null; });
  gearAsset.set(id, pr);
  return pr;
}
// eşya modelleri de kalıcı önbellekte (10.14): ikinci açılıştan itibaren ağa gitmez.
// GEAR_V: models/gear içindeki bir dosya değişince artır (telefondaki eski kopya yenilensin).
const GEAR_V = '1';
async function gearGLB(url) {
  if (!(await gearHas(url.split('/').pop()))) return null;
  const buf = await fetchAsset(url + '?g=' + GEAR_V).catch(() => null);
  if (!buf) return null;
  return new Promise((res, rej) => new GLTFLoader().parse(buf, '', res, rej));
}
// modelin kopyasını ölçüp hazırlar: gölge, çerçeve dışı kırpma kapalı, sınır kutusu
function gearClone(asset) {
  const o = asset.scene.clone(true);
  o.traverse(m => {
    if (!m.isMesh) return;
    m.frustumCulled = false; m.castShadow = true;
    // metal yüzeyler arenanın ortam yansımasını güçlü alsın (aksi halde donuk/plastik görünür)
    const mt = m.material;
    if (mt && !mt.userData.gearTuned && mt.metalness >= 0.5) { mt.envMapIntensity = 2.8; mt.userData.gearTuned = true; }
  });
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  return { o, box, size: box.getSize(new THREE.Vector3()), c: box.getCenter(new THREE.Vector3()) };
}

/* ---------- savunma: gövdeye giydirilen zırhlar (10.13 göğüslük, 10.15 kemer) ----------
   Zırh kendi şeklini korur. Her karakterin bağlama pozundaki gövdesine ölçülerek oturtulur (omuz hizası, bel, genişlik,
   derinlik); gövdenin zırhı deldiği yerler silindirik dilimlerle dışa itilir (zırhın kalınlığı korunur). Her köşe en yakın
   gövde köşelerinin yalnız gövde kemiklerine (kalça, bel, omurga, boyun, köprücük) giden ağırlıklarını alır: zırh omurgayla
   eğilir, kollar kol deliklerinden serbest çıkar. Sonuç karakter başına bir kez hesaplanır (armorGeo). */
const ARMOR_BONE = /^(Hip|Pelvis|Waist|Spine0[12]|NeckTwist0[12]|[LR]_Clavicle)$/;
// kalça (kemer): üst halka kalçaya/bele bağlı; etek uyluk kemiklerinden de ağırlık alır ama yalnız kısmen (leg) →
// bacak kalkınca etek açılır, uyluğa gömülmez, aşırı da gerilmez. Çarpışma: kalça + uyluk noktaları, kuyruk hariç.
const HIP_SKIN = /^(Hip|Pelvis|Waist|Spine01|[LR]_Thigh|[LR]_ThighTwist0[12])$/, HIP_HIT = /^(Hip|Pelvis|Waist|[LR]_Thigh|[LR]_ThighTwist0[12])$/, THIGH = /Thigh/;
const armorGeo = new Map();
function armorGeometry(st, src, F, ch) {
  const body = st.mesh, bg = body.geometry, bones = body.skeleton.bones, L = st.H, bp = st.bp;
  const hips = F.region === 'hips';
  const okB = bones.map(b => (hips ? HIP_SKIN : ARMOR_BONE).test(b.name)), okH = hips ? bones.map(b => HIP_HIT.test(b.name)) : okB;
  const bpos = bg.attributes.position, bsi = bg.attributes.skinIndex, bsw = bg.attributes.skinWeight, nb = bpos.count;
  const BX = new Float32Array(nb * 3), TW = new Float32Array(nb), HW = new Float32Array(nb), v = new THREE.Vector3();
  const tl = (CHAR_CONFIG[ch] || {}).tail; // kuyruk köşeleri (gölgelendiricideki tanımla aynı) ölçüme girmez
  const isTail = j => !!tl && bpos.getX(j) < tl.x && bpos.getY(j) > tl.y0 - 0.05 && bpos.getY(j) < tl.y1 + 0.05;
  for (let j = 0; j < nb; j++) {
    v.fromBufferAttribute(bpos, j).applyMatrix4(body.bindMatrix); BX[3 * j] = v.x; BX[3 * j + 1] = v.y; BX[3 * j + 2] = v.z;
    let t = 0, h = 0; for (let c = 0; c < 4; c++) { const bi = bsi.getComponent(j, c), w = bsw.getComponent(j, c); if (okB[bi]) t += w; if (okH[bi]) h += w; }
    if (hips && isTail(j)) t = h = 0;
    TW[j] = t; HW[j] = h;
  }
  const C = { ...F, ...((F.ch && F.ch[ch]) || {}) };
  const ua = bp.L_Upperarm, ub = bp.R_Upperarm, pel = bp.Pelvis || bp.Hip, hd = bp.Head;
  let zc = ua && ub ? (ua.z + ub.z) / 2 : (bp.Spine02 || pel).z, halfW = st.halfW, sl = st.slice;
  // kalça: üst kenar belin biraz üstü, alt kenar uyluğun ortası; genişlik/derinlik bu banttaki kalça+uyluk noktalarından
  let hip = null;
  if (hips) {
    const tA = bp.L_Thigh, tB = bp.R_Thigh, cA = bp.L_Calf, cB = bp.R_Calf, s1 = bp.Spine01 || pel;
    zc = tA && tB ? (tA.z + tB.z) / 2 : pel.z;
    const thY = tA && tB ? (tA.y + tB.y) / 2 : pel.y, cfY = cA && cB ? (cA.y + cB.y) / 2 : thY - 0.2 * L;
    const yTop = s1.y + (s1.y - pel.y) * (C.up ?? 0.35), yBot = thY - (C.len ?? 0.55) * (thY - cfY);
    let hw = 0, x0 = Infinity, x1 = -Infinity;
    for (let j = 0; j < nb; j++) {
      if (HW[j] < 0.5) continue; const y = BX[3 * j + 1]; if (y < yBot || y > yTop) continue;
      hw = Math.max(hw, Math.abs(BX[3 * j + 2] - zc)); x0 = Math.min(x0, BX[3 * j]); x1 = Math.max(x1, BX[3 * j]);
    }
    if (!(hw > 0)) { hw = halfW; x0 = sl.back; x1 = sl.front; }
    hip = { yTop, yBot, hw, x0, x1, pelY: pel.y };
    halfW = hw;
  }
  // kabuk (Demir Kabuk): sırt yüzeyi kabuktur → zırh omurganın önü kadar simetrik ölçülür, arka yarısı kabuğun içinde kalır
  const spX = (bp.Spine02 || pel).x, front = hip ? hip.x1 : sl.front, back = hip ? hip.x0 : C.shell ? spX - (sl.front - spX) * (C.shell === true ? 1 : C.shell) : sl.back;
  const xc = (front + back) / 2, depth = Math.max(0.05 * L, front - back);
  // omuz üstü: gövde noktalarından, omuz eklemleri hizasında (baş hariç) en yüksek nokta
  let yS = -Infinity;
  for (let j = 0; j < nb; j++) {
    if (TW[j] < 0.5) continue; const y = BX[3 * j + 1], dz = Math.abs(BX[3 * j + 2] - zc);
    if (dz > 0.45 * halfW && dz < 1.05 * halfW && (!hd || y < hd.y) && y > yS) yS = y;
  }
  if (!isFinite(yS)) yS = (ua ? ua.y : st.chest.box.max.y) + 0.02 * L;
  let yB = pel.y - (C.low ?? 0.035) * L;
  if (hip) { yS = hip.yTop; yB = hip.yBot; }
  // zırhın kendi ölçüleri (glTF: genişlik X, yukarı Y, ön +Z)
  const gp = src.attributes.position, gn = src.attributes.normal, n = gp.count;
  const box = new THREE.Box3().setFromBufferAttribute(gp), W = box.max.x - box.min.x, D = box.max.z - box.min.z;
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  let ysA = -Infinity; for (let i = 0; i < n; i++) if (Math.abs(gp.getX(i) - cx) > 0.3 * W) ysA = Math.max(ysA, gp.getY(i));
  if (!isFinite(ysA)) ysA = box.max.y * 0.85;
  if (hip) ysA = box.max.y; // kemer: tepesi belde
  let sy = (yS - yB) / Math.max(1e-6, ysA - box.min.y); const sw = (2 * halfW * C.w) / W, sd = (depth * C.d) / D;
  // kemer: modelin en/boy oranı korunur (dikey ölçek genişlikten), üst kenar belde kalır
  if (hip && C.aspect) { sy = sw * C.aspect; yB = yS - (box.max.y - box.min.y) * sy; hip.yBot = yB; }

  const P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // glTF ön yüzü (+Z) karakterin önüne (+X): x = z, z = -x
    P[3 * i] = xc + (C.dx || 0) * L + (gp.getZ(i) - cz) * sd; P[3 * i + 1] = yB + (gp.getY(i) - box.min.y) * sy; P[3 * i + 2] = zc - (gp.getX(i) - cx) * sw;
    v.set(gn.getZ(i) / sd, gn.getY(i) / sy, -gn.getX(i) / sw).normalize(); N[3 * i] = v.x; N[3 * i + 1] = v.y; N[3 * i + 2] = v.z;
  }
  // gövde zırhı delmesin: yükseklik × açı dilimlerinde gövdenin en dış yarıçapı ile zırhın en iç yarıçapı karşılaştırılır
  const yLo = yB, yHi = yB + (box.max.y - box.min.y) * sy, NY = 30, NT = 48, gap = (C.gap ?? 0.007) * L;
  const rB = new Float32Array(NY * NT).fill(-1), rA = new Float32Array(NY * NT).fill(1e9), cxy = new Float32Array(NY), cn = new Float32Array(NY);
  const yi = y => Math.min(NY - 1, Math.max(0, Math.floor((y - yLo) / (yHi - yLo) * NY)));
  // gövde noktası: gövde kemiklerine bağlı, omuz eklemlerinin içinde (bağlama pozunda yana açık kollar hesaba girmez), başın altında
  const inT = hip ? (j => HW[j] >= 0.5)
    : (j => TW[j] >= 0.5 && Math.abs(BX[3 * j + 2] - zc) <= 0.92 * halfW && (!hd || BX[3 * j + 1] < hd.y) && BX[3 * j] >= back - 0.01 * L);
  for (let j = 0; j < nb; j++) if (inT(j) && BX[3 * j + 1] >= yLo && BX[3 * j + 1] <= yHi) { const k = yi(BX[3 * j + 1]); cxy[k] += BX[3 * j]; cn[k]++; }
  for (let k = 0; k < NY; k++) cxy[k] = cn[k] ? cxy[k] / cn[k] : xc;
  for (let k = 1; k < NY; k++) if (!cn[k]) cxy[k] = cxy[k - 1];
  const ti = (dx, dz) => ((Math.floor((Math.atan2(dz, dx) / (2 * Math.PI) + 1) * NT)) % NT);
  for (let j = 0; j < nb; j++) {
    if (!inT(j)) continue; const y = BX[3 * j + 1]; if (y < yLo || y > yHi) continue;
    const k = yi(y), dx = BX[3 * j] - cxy[k], dz = BX[3 * j + 2] - zc, b = k * NT + ti(dx, dz), r = Math.hypot(dx, dz);
    if (r > rB[b]) rB[b] = r;
  }
  for (let i = 0; i < n; i++) {
    const k = yi(P[3 * i + 1]), dx = P[3 * i] - cxy[k], dz = P[3 * i + 2] - zc, b = k * NT + ti(dx, dz), r = Math.hypot(dx, dz);
    if (r < rA[b]) rA[b] = r;
  }
  let def = new Float32Array(NY * NT);
  const maxP = (C.maxPush ?? 0.045) * L;
  for (let b = 0; b < NY * NT; b++) if (rB[b] >= 0 && rA[b] < 1e8) def[b] = Math.min(maxP, Math.max(0, rB[b] + gap - rA[b]));
  // yayma: komşu dilimlere taşır (en büyük) sonra yumuşatır → zırh yüzeyi dalgalanmaz
  const at = (k, t) => def[Math.min(NY - 1, Math.max(0, k)) * NT + ((t + NT) % NT)];
  for (let pass = 0; pass < 4; pass++) {
    const out = new Float32Array(NY * NT);
    for (let k = 0; k < NY; k++) for (let t = 0; t < NT; t++) {
      if (pass < 2) { let m = 0; for (let a2 = -1; a2 <= 1; a2++) for (let b2 = -1; b2 <= 1; b2++) m = Math.max(m, at(k + a2, t + b2)); out[k * NT + t] = m; }
      else { let s2 = 0; for (let a2 = -1; a2 <= 1; a2++) for (let b2 = -1; b2 <= 1; b2++) s2 += at(k + a2, t + b2) * (a2 || b2 ? 1 : 2); out[k * NT + t] = s2 / 10; }
    }
    def = out;
  }
  if (/geardbg/.test(location.search)) (window.__armor = window.__armor || {})[ch] = { yS, yB, ysA, sy, sw, sd, xc, zc, depth, halfW, maxDef: Math.max(...def), nDef: def.filter(x => x > 0.001).length };
  for (let i = 0; i < n; i++) {
    const fy = Math.min(NY - 1.001, Math.max(0, (P[3 * i + 1] - yLo) / (yHi - yLo) * NY - 0.5)), k0 = Math.floor(fy), k1 = Math.min(NY - 1, k0 + 1), wy = fy - k0;
    const dx = P[3 * i] - cxy[k0], dz = P[3 * i + 2] - zc, r = Math.hypot(dx, dz); if (r < 1e-6) continue;
    const ft = (Math.atan2(dz, dx) / (2 * Math.PI) + 1) * NT - 0.5, t0 = Math.floor(ft), wt = ft - t0;
    const d = (at(k0, t0) * (1 - wt) + at(k0, t0 + 1) * wt) * (1 - wy) + (at(k1, t0) * (1 - wt) + at(k1, t0 + 1) * wt) * wy;
    if (d > 0) { P[3 * i] += dx / r * d; P[3 * i + 2] += dz / r * d; }
  }
  // deri ağırlıkları: en yakın gövde köşelerinden, yalnız gövde kemikleri (yeniden normalize)
  const cell = 0.035 * L, grid = new Map(), gk = (x, y, z) => Math.floor(x / cell) + ',' + Math.floor(y / cell) + ',' + Math.floor(z / cell);
  for (let j = 0; j < nb; j++) if (TW[j] >= 0.25) { const kk = gk(BX[3 * j], BX[3 * j + 1], BX[3 * j + 2]); (grid.get(kk) || grid.set(kk, []).get(kk)).push(j); }
  const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), sp2 = bones.findIndex(b => b.name === (hip ? 'Pelvis' : 'Spine02'));
  const pelI = Math.max(0, bones.findIndex(b => b.name === 'Pelvis'));
  const acc = new Float32Array(bones.length), near = [];
  for (let i = 0; i < n; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], gx = Math.floor(x / cell), gy = Math.floor(y / cell), gz = Math.floor(z / cell);
    near.length = 0;
    for (let rr = 1; rr <= 4 && near.length < 8; rr++) {
      near.length = 0;
      for (let a2 = -rr; a2 <= rr; a2++) for (let b2 = -rr; b2 <= rr; b2++) for (let c2 = -rr; c2 <= rr; c2++) {
        const list = grid.get((gx + a2) + ',' + (gy + b2) + ',' + (gz + c2)); if (!list) continue;
        for (const j of list) { const d2 = (BX[3 * j] - x) ** 2 + (BX[3 * j + 1] - y) ** 2 + (BX[3 * j + 2] - z) ** 2; near.push(d2, j); }
      }
    }
    acc.fill(0);
    if (near.length) {
      const idx = []; for (let q = 0; q < near.length; q += 2) idx.push(q); idx.sort((p1, p2) => near[p1] - near[p2]);
      for (let q = 0; q < Math.min(8, idx.length); q++) {
        const j = near[idx[q] + 1], w0 = 1 / (near[idx[q]] + 1e-6 * L * L), tw = TW[j];
        for (let c = 0; c < 4; c++) { const bi = bsi.getComponent(j, c); if (okB[bi]) acc[bi] += w0 * bsw.getComponent(j, c) / tw; }
      }
    }
    if (hip) {
      const f = (C.leg ?? 0.55) * Math.min(1, Math.max(0, (hip.pelY - P[3 * i + 1]) / Math.max(1e-6, hip.pelY - hip.yBot)));
      for (let bi = 0; bi < acc.length; bi++) if (acc[bi] > 0 && THIGH.test(bones[bi].name)) { const r = acc[bi] * (1 - f); acc[bi] -= r; acc[pelI] += r; }
    }
    const top = []; for (let bi = 0; bi < acc.length; bi++) if (acc[bi] > 0) top.push(bi);
    top.sort((p1, p2) => acc[p2] - acc[p1]); top.length = Math.min(4, top.length);
    let sum = 0; for (const bi of top) sum += acc[bi];
    if (!top.length || sum <= 0) { SI[4 * i] = Math.max(0, sp2); SW[4 * i] = 1; continue; }
    top.forEach((bi, c) => { SI[4 * i + c] = bi; SW[4 * i + c] = acc[bi] / sum; });
  }
  // gövdenin yerel uzayına (bağlama matrisinin tersi)
  const inv = new THREE.Matrix4().copy(body.bindMatrix).invert(), nm = new THREE.Matrix3().getNormalMatrix(inv);
  for (let i = 0; i < n; i++) {
    v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]).applyMatrix4(inv); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z;
    v.set(N[3 * i], N[3 * i + 1], N[3 * i + 2]).applyMatrix3(nm).normalize(); N[3 * i] = v.x; N[3 * i + 1] = v.y; N[3 * i + 2] = v.z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (src.attributes.uv) g.setAttribute('uv', src.attributes.uv);
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  if (src.index) g.setIndex(src.index);
  g.computeBoundingSphere();
  return g;
}
/* ---------- çizme (10.16) ----------
   İki çizme tek modelde yan yana (glTF +X sol bacak, −X sağ). Her biri kendi bacağına ölçülür: taban yere (ayak köşelerinin
   en altı), üst kenar dizin biraz üstüne (top: diz–kalça arasının payı), genişlik baldıra (w), boy ayak uzunluğuna (d).
   Bacağın zırhı deldiği yerler yükseklik × açı dilimlerinde, o bacağın kendi ekseni etrafında dışa itilir; deri ağırlıkları
   yalnız o bacağın uyluk/baldır/ayak kemiklerinden alınır: dizlik uyluğu, inik baldırı, ayakkabı ayağı izler. */
function bootGeometry(st, src, F, ch) {
  const body = st.mesh, bg = body.geometry, skel = body.skeleton, bones = skel.bones, L = st.H;
  const C = { ...F, ...((F.ch && F.ch[ch]) || {}) };
  const bpos = bg.attributes.position, bsi = bg.attributes.skinIndex, bsw = bg.attributes.skinWeight, nb = bpos.count;
  const v = new THREE.Vector3(), M4 = new THREE.Matrix4();
  const jpos = name => { const i = bones.findIndex(b => b.name === name); if (i < 0) return null; M4.copy(skel.boneInverses[i]).invert(); return new THREE.Vector3().setFromMatrixPosition(M4).applyMatrix4(body.bindMatrix); };
  const BX = new Float32Array(nb * 3);
  for (let j = 0; j < nb; j++) { v.fromBufferAttribute(bpos, j).applyMatrix4(body.bindMatrix); BX[3 * j] = v.x; BX[3 * j + 1] = v.y; BX[3 * j + 2] = v.z; }
  const gp = src.attributes.position, gn = src.attributes.normal, n = gp.count;
  const box = new THREE.Box3().setFromBufferAttribute(gp), gcx = (box.min.x + box.max.x) / 2;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  const dbg = {};
  for (const side of ['L', 'R']) {
    const mine = []; for (let i = 0; i < n; i++) if ((gp.getX(i) > gcx) === (side === 'L')) mine.push(i);
    const bre = re => bones.map(b => re.test(b.name));
    const ok = bre(new RegExp('^' + side + '_(Thigh|ThighTwist0[12]|Calf|CalfTwist0[12]|Foot|ToeBase)$'));
    const okCalf = bre(new RegExp('^' + side + '_(Calf|CalfTwist0[12])$')), okFoot = bre(new RegExp('^' + side + '_(Foot|ToeBase)$'));
    const TW = new Float32Array(nb), CW = new Float32Array(nb), FW = new Float32Array(nb);
    for (let j = 0; j < nb; j++) for (let c = 0; c < 4; c++) {
      const bi = bsi.getComponent(j, c), w = bsw.getComponent(j, c);
      if (ok[bi]) TW[j] += w; if (okCalf[bi]) CW[j] += w; if (okFoot[bi]) FW[j] += w;
    }
    const th = jpos(side + '_Thigh'), kn = jpos(side + '_Calf');
    let fx0 = Infinity, fx1 = -Infinity, fy0 = Infinity, cz0 = Infinity, cz1 = -Infinity;
    for (let j = 0; j < nb; j++) {
      if (FW[j] >= 0.5) { fx0 = Math.min(fx0, BX[3 * j]); fx1 = Math.max(fx1, BX[3 * j]); fy0 = Math.min(fy0, BX[3 * j + 1]); }
      if (CW[j] >= 0.5) { cz0 = Math.min(cz0, BX[3 * j + 2]); cz1 = Math.max(cz1, BX[3 * j + 2]); }
    }
    if (!th || !kn || !isFinite(fx0) || !isFinite(cz0)) { for (const i of mine) { SI[4 * i] = 0; SW[4 * i] = 1; } continue; }
    const yF = Math.max(0, fy0) - (C.sole ?? 0.004) * L, yT = kn.y + (th.y - kn.y) * (C.top ?? 0.22);
    const zc = (cz0 + cz1) / 2, legW = cz1 - cz0, fxc = (fx0 + fx1) / 2 + (C.dx || 0) * L, footLen = fx1 - fx0;
    let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
    for (const i of mine) { const x = gp.getX(i), y = gp.getY(i), z = gp.getZ(i); bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }
    const sy = (yT - yF) / Math.max(1e-6, by1 - by0), sw = legW * (C.w ?? 1.3) / Math.max(1e-6, bx1 - bx0), sd = footLen * (C.d ?? 1.12) / Math.max(1e-6, bz1 - bz0);
    const bxc = (bx0 + bx1) / 2, bzc = (bz0 + bz1) / 2;
    for (const i of mine) {
      P[3 * i] = fxc + (gp.getZ(i) - bzc) * sd; P[3 * i + 1] = yF + (gp.getY(i) - by0) * sy; P[3 * i + 2] = zc - (gp.getX(i) - bxc) * sw;
      v.set(gn.getZ(i) / sd, gn.getY(i) / sy, -gn.getX(i) / sw).normalize(); N[3 * i] = v.x; N[3 * i + 1] = v.y; N[3 * i + 2] = v.z;
    }
    // bacak zırhı delmesin: dilim başına bacak ekseni (o yükseklikteki bacak köşelerinin ortası)
    const NY = 28, NT = 36, gap = (C.gap ?? 0.004) * L, maxP = (C.maxPush ?? 0.03) * L;
    const yi = y => Math.min(NY - 1, Math.max(0, Math.floor((y - yF) / (yT - yF) * NY)));
    const cxs = new Float32Array(NY), czs = new Float32Array(NY), cnt = new Float32Array(NY);
    const inLeg = j => TW[j] >= 0.5 && BX[3 * j + 1] >= yF && BX[3 * j + 1] <= yT;
    for (let j = 0; j < nb; j++) if (inLeg(j)) { const k = yi(BX[3 * j + 1]); cxs[k] += BX[3 * j]; czs[k] += BX[3 * j + 2]; cnt[k]++; }
    for (let k = 0; k < NY; k++) if (cnt[k]) { cxs[k] /= cnt[k]; czs[k] /= cnt[k]; }
    for (let k = 1; k < NY; k++) if (!cnt[k]) { cxs[k] = cxs[k - 1]; czs[k] = czs[k - 1]; }
    for (let k = NY - 2; k >= 0; k--) if (!cnt[k] && cnt[k + 1]) { cxs[k] = cxs[k + 1]; czs[k] = czs[k + 1]; }
    const ti = (dx, dz) => Math.floor((Math.atan2(dz, dx) / (2 * Math.PI) + 1) * NT) % NT;
    const rB = new Float32Array(NY * NT).fill(-1), rA = new Float32Array(NY * NT).fill(1e9);
    for (let j = 0; j < nb; j++) if (inLeg(j)) { const k = yi(BX[3 * j + 1]), dx = BX[3 * j] - cxs[k], dz = BX[3 * j + 2] - czs[k], b = k * NT + ti(dx, dz); rB[b] = Math.max(rB[b], Math.hypot(dx, dz)); }
    for (const i of mine) { const k = yi(P[3 * i + 1]), dx = P[3 * i] - cxs[k], dz = P[3 * i + 2] - czs[k], b = k * NT + ti(dx, dz); rA[b] = Math.min(rA[b], Math.hypot(dx, dz)); }
    let def = new Float32Array(NY * NT);
    for (let b = 0; b < NY * NT; b++) if (rB[b] >= 0 && rA[b] < 1e8) def[b] = Math.min(maxP, Math.max(0, rB[b] + gap - rA[b]));
    const at = (k, t) => def[Math.min(NY - 1, Math.max(0, k)) * NT + ((t + NT) % NT)];
    for (let pass = 0; pass < 4; pass++) {
      const o2 = new Float32Array(NY * NT);
      for (let k = 0; k < NY; k++) for (let t = 0; t < NT; t++) {
        if (pass < 2) { let m = 0; for (let a2 = -1; a2 <= 1; a2++) for (let b2 = -1; b2 <= 1; b2++) m = Math.max(m, at(k + a2, t + b2)); o2[k * NT + t] = m; }
        else { let s2 = 0; for (let a2 = -1; a2 <= 1; a2++) for (let b2 = -1; b2 <= 1; b2++) s2 += at(k + a2, t + b2) * (a2 || b2 ? 1 : 2); o2[k * NT + t] = s2 / 10; }
      }
      def = o2;
    }
    let mx = 0; for (const d of def) mx = Math.max(mx, d);
    for (const i of mine) {
      const fy = Math.min(NY - 1.001, Math.max(0, (P[3 * i + 1] - yF) / (yT - yF) * NY - 0.5)), k0 = Math.floor(fy), k1 = Math.min(NY - 1, k0 + 1), wy = fy - k0;
      const dx = P[3 * i] - cxs[k0], dz = P[3 * i + 2] - czs[k0], r = Math.hypot(dx, dz); if (r < 1e-6) continue;
      const ft = (Math.atan2(dz, dx) / (2 * Math.PI) + 1) * NT - 0.5, t0 = Math.floor(ft), wt = ft - t0;
      const d = (at(k0, t0) * (1 - wt) + at(k0, t0 + 1) * wt) * (1 - wy) + (at(k1, t0) * (1 - wt) + at(k1, t0 + 1) * wt) * wy;
      if (d > 0) { P[3 * i] += dx / r * d; P[3 * i + 2] += dz / r * d; }
    }
    // deri: o bacağın en yakın 8 köşesinden, yalnız o bacağın kemikleri
    const cell = 0.03 * L, grid = new Map();
    for (let j = 0; j < nb; j++) if (TW[j] >= 0.25) { const kk = Math.floor(BX[3 * j] / cell) + ',' + Math.floor(BX[3 * j + 1] / cell) + ',' + Math.floor(BX[3 * j + 2] / cell); (grid.get(kk) || grid.set(kk, []).get(kk)).push(j); }
    const acc = new Float32Array(bones.length), near = [], fallback = Math.max(0, bones.findIndex(b => b.name === side + '_Calf'));
    for (const i of mine) {
      const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], gx = Math.floor(x / cell), gy = Math.floor(y / cell), gz = Math.floor(z / cell);
      for (let rr = 1; rr <= 4; rr++) {
        near.length = 0;
        for (let a2 = -rr; a2 <= rr; a2++) for (let b2 = -rr; b2 <= rr; b2++) for (let c2 = -rr; c2 <= rr; c2++) {
          const list = grid.get((gx + a2) + ',' + (gy + b2) + ',' + (gz + c2)); if (!list) continue;
          for (const j of list) near.push((BX[3 * j] - x) ** 2 + (BX[3 * j + 1] - y) ** 2 + (BX[3 * j + 2] - z) ** 2, j);
        }
        if (near.length >= 16) break;
      }
      acc.fill(0);
      const idx = []; for (let q = 0; q < near.length; q += 2) idx.push(q); idx.sort((p1, p2) => near[p1] - near[p2]);
      for (let q = 0; q < Math.min(8, idx.length); q++) {
        const j = near[idx[q] + 1], w0 = 1 / (near[idx[q]] + 1e-6 * L * L);
        for (let c = 0; c < 4; c++) { const bi = bsi.getComponent(j, c); if (ok[bi]) acc[bi] += w0 * bsw.getComponent(j, c) / TW[j]; }
      }
      const top = []; for (let bi = 0; bi < acc.length; bi++) if (acc[bi] > 0) top.push(bi);
      top.sort((p1, p2) => acc[p2] - acc[p1]); top.length = Math.min(4, top.length);
      let sum = 0; for (const bi of top) sum += acc[bi];
      if (!top.length || sum <= 0) { SI[4 * i] = fallback; SW[4 * i] = 1; continue; }
      top.forEach((bi, c) => { SI[4 * i + c] = bi; SW[4 * i + c] = acc[bi] / sum; });
    }
    dbg[side] = { yF, yT, zc, legW, footLen, fxc, sy, sw, sd, maxDef: mx };
  }
  if (/geardbg/.test(location.search)) (window.__boot = window.__boot || {})[ch] = dbg;
  const inv = new THREE.Matrix4().copy(body.bindMatrix).invert(), nm = new THREE.Matrix3().getNormalMatrix(inv);
  for (let i = 0; i < n; i++) {
    v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]).applyMatrix4(inv); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z;
    v.set(N[3 * i], N[3 * i + 1], N[3 * i + 2]).applyMatrix3(nm).normalize(); N[3 * i] = v.x; N[3 * i + 1] = v.y; N[3 * i + 2] = v.z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (src.attributes.uv) g.setAttribute('uv', src.attributes.uv);
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  if (src.index) g.setIndex(src.index);
  g.computeBoundingSphere();
  return g;
}
/* ---------- omuzluk (10.17) ----------
   İki omuzluk tek modelde (glTF +X sol omuz). Her biri kol aşağıdayken nasıl duracaksa öyle kurulur: kayışların ortası
   (kolun geçtiği sütun) omuz ekleminin altına, eklem kubbenin jy yüksekliğine; boyut üst kol uzunluğuna göre (size).
   Sonra bağlama pozundaki kol yönüne döndürülür. Şekli bozulmasın diye bütün omuzluk aynı ağırlıkla bağlanır:
   arm kadar üst kol, kalanı köprücük → kolu izler, kol kalkınca omuza yaslanır. Kol/omuz köşeleri içeri girerse
   omuzluk kol ekseni etrafında eşit oranda büyütülür (en çok maxK). */
function pauldronGeometry(st, src, F, ch) {
  const body = st.mesh, bg = body.geometry, skel = body.skeleton, bones = skel.bones, L = st.H;
  const C = { ...F, ...((F.ch && F.ch[ch]) || {}) };
  const bpos = bg.attributes.position, bsi = bg.attributes.skinIndex, bsw = bg.attributes.skinWeight, nb = bpos.count;
  const v = new THREE.Vector3(), M4 = new THREE.Matrix4(), bi = name => bones.findIndex(b => b.name === name);
  const jpos = name => { const i = bi(name); if (i < 0) return null; M4.copy(skel.boneInverses[i]).invert(); return new THREE.Vector3().setFromMatrixPosition(M4).applyMatrix4(body.bindMatrix); };
  const gp = src.attributes.position, gn = src.attributes.normal, n = gp.count;
  const box = new THREE.Box3().setFromBufferAttribute(gp), gcx = (box.min.x + box.max.x) / 2, Hp = box.max.y - box.min.y;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  const q = new THREE.Quaternion(), qi = new THREE.Quaternion(), down = new THREE.Vector3(0, -1, 0), dbg = {};
  // iki omuzluk aynı boyda: iki üst kolun ortalama uzunluğu (bağlama pozunda kollar birebir simetrik değil)
  const arms = ['L', 'R'].map(sd => { const a = jpos(sd + '_Upperarm'), b = jpos(sd + '_Forearm'); return a && b ? a.distanceTo(b) : 0; }).filter(x => x > 0);
  const ellAvg = arms.length ? arms.reduce((x, y) => x + y, 0) / arms.length : 0.14 * L;
  for (const side of ['L', 'R']) {
    const mine = []; for (let i = 0; i < n; i++) if ((gp.getX(i) > gcx) === (side === 'L')) mine.push(i);
    const J = jpos(side + '_Upperarm'), E = jpos(side + '_Forearm'), iU = bi(side + '_Upperarm'), iC = bi(side + '_Clavicle');
    if (!J || !E || iU < 0) { for (const i of mine) { SI[4 * i] = Math.max(0, iC); SW[4 * i] = 1; } continue; }
    const d = E.clone().sub(J), ell = d.length(); d.normalize();
    q.setFromUnitVectors(down, d); qi.copy(q).invert();
    // kayış sütunu: omuzluğun alt %22'sindeki köşelerin ortası (kolun geçtiği yer)
    let sx = 0, sz = 0, sn = 0;
    for (const i of mine) if (gp.getY(i) < box.min.y + 0.22 * Hp) { sx += gp.getX(i); sz += gp.getZ(i); sn++; }
    const gxa = sn ? sx / sn : (side === 'L' ? 1 : -1) * 0.3 * (box.max.x - box.min.x), gza = sn ? sz / sn : 0;
    const s = (C.size ?? 1) * ellAvg / Hp, jy = box.min.y + (C.jy ?? 0.7) * Hp;
    const out = side === 'L' ? -1 : 1; // model uzayında dışa (sol omuz −Z)
    // kol aşağıdayken (kanonik) konumlar: x = z_gltf, z = −x_gltf; eklem J'de
    const Pc = new Float32Array(mine.length * 3);
    mine.forEach((i, k) => {
      Pc[3 * k] = (gp.getZ(i) - gza) * s + (C.dx || 0) * L; Pc[3 * k + 1] = (gp.getY(i) - jy) * s + (C.dy || 0) * L; Pc[3 * k + 2] = -(gp.getX(i) - gxa) * s + out * (C.dz || 0) * L;
    });
    // çakışma: kol/omuz köşeleri kanonik çerçevede, kol ekseni etrafında; omuzluk eşit oranda büyütülür
    const re = new RegExp('^' + side + '_(Clavicle|Upperarm|UpperarmTwist0[12])$'), okA = bones.map(b => re.test(b.name));
    let y0 = Infinity, y1 = -Infinity; for (let k = 0; k < mine.length; k++) { y0 = Math.min(y0, Pc[3 * k + 1]); y1 = Math.max(y1, Pc[3 * k + 1]); }
    const NY = 16, NT = 32, rB = new Float32Array(NY * NT).fill(-1), rA = new Float32Array(NY * NT).fill(1e9), gap = (C.gap ?? 0.004) * L;
    const yi = y => Math.min(NY - 1, Math.max(0, Math.floor((y - y0) / (y1 - y0) * NY))), ti = (a, b) => Math.floor((Math.atan2(b, a) / (2 * Math.PI) + 1) * NT) % NT;
    for (let j = 0; j < nb; j++) {
      let w = 0; for (let c = 0; c < 4; c++) if (okA[bsi.getComponent(j, c)]) w += bsw.getComponent(j, c);
      if (w < 0.5) continue;
      v.fromBufferAttribute(bpos, j).applyMatrix4(body.bindMatrix).sub(J).applyQuaternion(qi);
      if (v.y < y0 || v.y > y1) continue;
      const b = yi(v.y) * NT + ti(v.x, v.z); rB[b] = Math.max(rB[b], Math.hypot(v.x, v.z));
    }
    for (let k = 0; k < mine.length; k++) { const x = Pc[3 * k], z = Pc[3 * k + 2], b = yi(Pc[3 * k + 1]) * NT + ti(x, z); rA[b] = Math.min(rA[b], Math.hypot(x, z)); }
    let K = 1; for (let b = 0; b < NY * NT; b++) if (rB[b] > 0 && rA[b] < 1e8 && rA[b] > 1e-4) K = Math.max(K, (rB[b] + gap) / rA[b]);
    K = Math.min(K, C.maxK ?? 1.5);
    const wU = C.arm ?? 0.65;
    mine.forEach((i, k) => {
      v.set(Pc[3 * k] * K, Pc[3 * k + 1], Pc[3 * k + 2] * K).applyQuaternion(q).add(J);
      P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z;
      v.set(gn.getZ(i), gn.getY(i), -gn.getX(i)).applyQuaternion(q).normalize(); N[3 * i] = v.x; N[3 * i + 1] = v.y; N[3 * i + 2] = v.z;
      SI[4 * i] = iU; SW[4 * i] = iC >= 0 ? wU : 1; if (iC >= 0) { SI[4 * i + 1] = iC; SW[4 * i + 1] = 1 - wU; }
    });
    dbg[side] = { ell, s, K, armDeg: Math.acos(-d.y) * 180 / Math.PI };
  }
  if (/geardbg/.test(location.search)) (window.__pauldron = window.__pauldron || {})[ch] = dbg;
  const inv = new THREE.Matrix4().copy(body.bindMatrix).invert(), nm = new THREE.Matrix3().getNormalMatrix(inv);
  for (let i = 0; i < n; i++) {
    v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]).applyMatrix4(inv); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z;
    v.set(N[3 * i], N[3 * i + 1], N[3 * i + 2]).applyMatrix3(nm).normalize(); N[3 * i] = v.x; N[3 * i + 1] = v.y; N[3 * i + 2] = v.z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (src.attributes.uv) g.setAttribute('uv', src.attributes.uv);
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  if (src.index) g.setIndex(src.index);
  g.computeBoundingSphere();
  return g;
}
// zırh malzemesi: karakterle aynı kontur ışığı ve vuruş parlaması; rünler kendi ışığını verir
function armorMaterial(src, a, F) {
  const m = src.clone();
  m.envMapIntensity = 1.5;
  if (m.emissiveMap) { m.emissive = new THREE.Color(1, 1, 1); m.emissiveIntensity = F.glow ?? 1.5; }
  for (const key of ['map', 'emissiveMap', 'normalMap']) { const tx = m[key]; if (tx) { tx.anisotropy = W3.maxAniso || 8; tx.needsUpdate = true; } }
  const U = a.uni;
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { uRim: U.uRim, uRimStr: U.uRimStr, uFlash: U.uFlash, uBounce: U.uBounce, uKey: U.uKey });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uRim; uniform float uRimStr; uniform vec3 uFlash; uniform vec3 uBounce; uniform vec3 uKey;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec3 rN = normalize(normal); vec3 rV = normalize(vViewPosition);
          float rimF = pow(1.0 - clamp(abs(dot(rN, rV)), 0.0, 1.0), 3.2);
          totalEmissiveRadiance += uRim * rimF * uRimStr + uFlash * (0.18 + 0.82 * rimF);
          float upN = clamp(rN.y, 0.0, 1.0), dnN = clamp(-rN.y, 0.0, 1.0), edge = pow(1.0 - clamp(abs(dot(rN, rV)), 0.0, 1.0), 2.4);
          totalEmissiveRadiance += uKey * edge * smoothstep(0.05, 0.75, upN);
          totalEmissiveRadiance += uBounce * (dnN * 0.16 + edge * smoothstep(0.0, 0.7, dnN) * 0.55);
        }`);
  };
  m.customProgramCacheKey = () => 'savas3d-zirh';
  return m;
}
function armorFit(a, st, A, id, F) {
  let src = null; A.scene.traverse(o => { if (!src && o.isMesh) src = o; });
  if (!src || !st.mesh || !st.mesh.parent) return null;
  const key = a.ch + ':' + id;
  let g = armorGeo.get(key);
  if (!g) { g = (F.region === 'legs' ? bootGeometry : F.region === 'shoulders' ? pauldronGeometry : armorGeometry)(st, src.geometry, F, a.ch); armorGeo.set(key, g); }
  const mats = (a.armorMats = a.armorMats || new Map());
  if (!mats.has(id)) mats.set(id, armorMaterial(src.material, a, F));
  const sm = new THREE.SkinnedMesh(g, mats.get(id));
  sm.name = 'zirh-' + id; sm.frustumCulled = false; sm.castShadow = true; sm.userData.gear = true;
  sm.bind(st.mesh.skeleton, st.mesh.bindMatrix);
  st.mesh.parent.add(sm);
  return sm;
}

/* ---------- pelerin: kumaş simülasyonu (dünya uzayında, omuzlara iğneli) ---------- */
const CAPE_C = 13, CAPE_R = 14;
const _cv1 = new THREE.Vector3(), _cv2 = new THREE.Vector3(), _cv3 = new THREE.Vector3(), _cM = new THREE.Matrix4();
function capeCreate(a, holder, pinsLocal, len, body, tex, emi) {
  const n = CAPE_C * CAPE_R;
  // 10.18: dokunun saydam kenarı kesilir (pelerinin kendi silueti), rünler emi dokusuyla parlar
  const M = W3.capeMat && W3.capeMat.tex === tex ? W3.capeMat : (W3.capeMat = {
    tex,
    cape: new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tex, roughness: 0.8, metalness: 0, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x777777), side: THREE.FrontSide, alphaTest: 0.5,
      ...(emi ? { emissiveMap: emi, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1.5 } : {}) }),
    lining: new THREE.MeshStandardMaterial({ color: 0x9a9a9a, map: tex, roughness: 0.9, metalness: 0, side: THREE.BackSide, alphaTest: 0.5 })
  });
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let j = 0; j < CAPE_R; j++) for (let i = 0; i < CAPE_C; i++) { const k = j * CAPE_C + i; uv[k * 2] = i / (CAPE_C - 1); uv[k * 2 + 1] = 1 - j / (CAPE_R - 1); }
  for (let j = 0; j < CAPE_R - 1; j++) for (let i = 0; i < CAPE_C - 1; i++) { const a0 = j * CAPE_C + i, b0 = a0 + 1, c0 = a0 + CAPE_C, d0 = c0 + 1; idx.push(a0, c0, b0, b0, c0, d0); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const outer = new THREE.Mesh(geo, M.cape), inner = new THREE.Mesh(geo, M.lining);
  const grp = new THREE.Group(); grp.add(outer, inner); grp.frustumCulled = false; outer.frustumCulled = inner.frustumCulled = false;
  W3.scene.add(grp);
  a.cape = { grp, geo, holder, pinsLocal, len, body, p: new Float32Array(n * 3), q: new Float32Array(n * 3), ready: false, seg: 0, hrest: [], fold: 1 };
}
function capeReset(c, pins, down) {
  for (let j = 0; j < CAPE_R; j++) for (let i = 0; i < CAPE_C; i++) {
    const k = (j * CAPE_C + i) * 3, t = j / (CAPE_R - 1), P = pins[i];
    const flare = 1 + 0.45 * t;
    c.p[k] = P.x + down.x * c.seg * j + (P.x - pins.mid.x) * (flare - 1) + pins.back.x * c.seg * j * 0.15;
    c.p[k + 1] = P.y + down.y * c.seg * j;
    c.p[k + 2] = P.z + down.z * c.seg * j + (P.z - pins.mid.z) * (flare - 1) + pins.back.z * c.seg * j * 0.15;
  }
  c.q.set(c.p); c.ready = true;
}
function capeStep(a, dt, tSec) {
  const c = a.cape; if (!c || !c.holder.parent) return;
  const k0 = a.motion && a.motion.kind, roll = k0 === 'shell' || k0 === 'shellSpin' || k0 === 'groundPound';
  c.fold = damp(c.fold, roll ? 0 : 1, roll ? 30 : 6, dt || 1 / 600);
  c.grp.visible = c.fold > 0.08 && W3.shown !== false;
  if (!c.grp.visible) { c.ready = false; return; }
  const hm = c.holder.matrixWorld;
  // iğne noktaları (dünya)
  const pins = c.pinsLocal.map(v => v.clone().applyMatrix4(hm));
  pins.mid = pins[(CAPE_C - 1) >> 1];
  const sc = _cv1.setFromMatrixScale(hm).x;
  const fwd = _cv2.set(1, 0, 0).transformDirection(a.model.matrixWorld); fwd.y = 0; fwd.normalize();
  pins.back = fwd.clone().negate();
  const segLen = (c.len * sc) / (CAPE_R - 1);
  if (!c.ready || Math.abs(segLen - c.seg) > c.seg * 0.25 || pins[0].distanceTo(_cv3.fromArray(c.p, 0)) > segLen * 6) {
    c.seg = segLen; c.hrest = []; for (let i = 0; i < CAPE_C - 1; i++) c.hrest.push(pins[i].distanceTo(pins[i + 1]));
    capeReset(c, pins, new THREE.Vector3(0, -1, 0));
  }
  c.seg = segLen;
  // gövde (sırt) çarpışma kapsülü: dünya uzayında
  const B = c.body, bc = B.center.clone().applyMatrix4(hm), by0 = B.y0 * sc, rf = B.rf * sc, rs = B.rs * sc;
  const right = _cv3.crossVectors(new THREE.Vector3(0, 1, 0), fwd).normalize();
  const steps = Math.min(4, Math.max(1, Math.ceil((dt || 1 / 60) / (1 / 60)))), h = (dt || 1 / 60) / steps;
  const g = -9.8 * sc * 0.9, P = c.p, Q = c.q;
  const wind = Math.sin(tSec * 1.3 + a.phase) * 0.6 + Math.sin(tSec * 2.9) * 0.3;
  for (let s = 0; s < steps; s++) {
    for (let j = 1; j < CAPE_R; j++) for (let i = 0; i < CAPE_C; i++) {
      const k = (j * CAPE_C + i) * 3;
      for (let e = 0; e < 3; e++) {
        let v = (P[k + e] - Q[k + e]) * 0.982;
        const lim = segLen * 0.9; if (v > lim) v = lim; else if (v < -lim) v = -lim;
        Q[k + e] = P[k + e];
        let acc = e === 1 ? g : 0;
        acc += (e === 0 ? -fwd.x : e === 2 ? -fwd.z : 0) * sc * 1.2 * (0.6 + 0.4 * wind) * (j / CAPE_R);
        P[k + e] += v + acc * h * h;
      }
    }
    for (let i = 0; i < CAPE_C; i++) { const k = i * 3; Q[k] = P[k]; Q[k + 1] = P[k + 1]; Q[k + 2] = P[k + 2]; P[k] = pins[i].x; P[k + 1] = pins[i].y; P[k + 2] = pins[i].z; }
    for (let it = 0; it < 6; it++) {
      const cons = (ka, kb, rest, wa) => {
        const dx = P[kb] - P[ka], dy = P[kb + 1] - P[ka + 1], dz = P[kb + 2] - P[ka + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
        const f = (d - rest) / d, fa = f * wa, fb = f * (1 - wa);
        P[ka] += dx * fa; P[ka + 1] += dy * fa; P[ka + 2] += dz * fa;
        P[kb] -= dx * fb; P[kb + 1] -= dy * fb; P[kb + 2] -= dz * fb;
      };
      for (let j = 0; j < CAPE_R; j++) for (let i = 0; i < CAPE_C; i++) {
        const k = (j * CAPE_C + i) * 3, top = j === 0;
        if (i < CAPE_C - 1 && !top) cons(k, k + 3, c.hrest[i] * (1 + 0.45 * j / (CAPE_R - 1)), 0.5);
        if (j < CAPE_R - 1) cons(k, k + CAPE_C * 3, segLen, top ? 0 : 0.5);
      }
      // sırt kapsülüne çarpma: kumaş gövdenin içine girmesin
      for (let j = 1; j < CAPE_R; j++) for (let i = 0; i < CAPE_C; i++) {
        const k = (j * CAPE_C + i) * 3, dx = P[k] - bc.x, dy = P[k + 1] - bc.y, dz = P[k + 2] - bc.z;
        if (dy < by0) continue;
        const lf = dx * fwd.x + dz * fwd.z, lr = dx * right.x + dz * right.z, e = (lf / rf) ** 2 + (lr / rs) ** 2;
        if (e < 1) { const m = 1 / Math.sqrt(e || 1e-6), nf = lf * m - lf, nr = lr * m - lr; P[k] += fwd.x * nf + right.x * nr; P[k + 2] += fwd.z * nf + right.z * nr; }
      }
    }
  }
  // katlanma (yuvarlanmada toplanır) ve ağ güncellemesi
  const out = c.geo.attributes.position.array, f = c.fold;
  for (let j = 0; j < CAPE_R; j++) for (let i = 0; i < CAPE_C; i++) {
    const k = (j * CAPE_C + i) * 3, pk = i * 3;
    // dikey kumaş kıvrımları: aşağı indikçe derinleşen dalga (simülasyonu bozmadan görüntüde)
    const t = j / (CAPE_R - 1), fo = Math.sin((i / (CAPE_C - 1)) * Math.PI * 4 + 0.6) * segLen * 0.55 * t * (0.85 + 0.15 * Math.sin(tSec * 1.7 + i));
    out[k] = P[pk] + (P[k] - P[pk]) * f + pins.back.x * fo; out[k + 1] = P[pk + 1] + (P[k + 1] - P[pk + 1]) * f; out[k + 2] = P[pk + 2] + (P[k + 2] - P[pk + 2]) * f + pins.back.z * fo;
  }
  c.geo.attributes.position.needsUpdate = true;
  c.geo.computeVertexNormals();
}

// bağlama pozunda kemik bölgelerinin model uzayındaki ölçüleri
// kapalı yumruğun bağlama uzayındaki merkezi: gölgelendiricideki yumruk formülü CPU'da bir kez uygulanır
function fistCenter(a, mesh) {
  if (a.fistC !== undefined) return a.fistC;
  a.fistC = null;
  const h = a.uni && a.uni.uHandR && a.uni.uHandR.value, g = mesh && mesh.geometry;
  if (!h || h.w < 0 || !g) return null;
  const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if (!pos || !si || !sw) return null;
  const fy = a.uni.uFist.value.y, hx = h.x, hy = h.y, hz = h.z;
  let sx = 0, sy = 0, sz = 0, n = 0;
  for (let i = 0; i < pos.count; i++) {
    let wt = 0;
    for (let c = 0; c < 4; c++) if (Math.abs(si.getComponent(i, c) - h.w) < 0.5) wt += sw.getComponent(i, c);
    if (wt < 0.4) continue;
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const dx = x - hx, dy = y - hy, dz = z - hz, hl = Math.hypot(dx, dy, dz) || 1e-5;
    const nl = hl > fy ? fy + (hl - fy) * 0.22 : hl, f = sstep((wt - 0.4) / 0.52), k = nl / hl;
    sx += x + (hx + dx * k - x) * f; sy += y + (hy + dy * k - y) * f; sz += z + (hz + dz * k - z) * f; n++;
  }
  if (n) a.fistC = new THREE.Vector3(sx / n, sy / n, sz / n);
  return a.fistC;
}
function gearStats(a) {
  if (a.gearStat) return a.gearStat;
  const meshes = [];
  a.model.traverse(o => { if (o.isSkinnedMesh && o.skeleton) meshes.push(o); });
  if (!meshes.length) return null;
  const want = { head: ['Head'], chest: ['Spine02', 'Spine01'], hand: ['R_Hand'], fore: ['R_Forearm'], neck: ['NeckTwist01', 'Neck'] };
  const acc = {}; for (const k in want) acc[k] = { box: new THREE.Box3(), c: new THREE.Vector3(), n: 0 };
  const all = new THREE.Box3(), v = new THREE.Vector3();
  for (const mesh of meshes) {
    const g = mesh.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (!pos || !si || !sw) continue;
    const names = mesh.skeleton.bones.map(b => b.name);
    const idx = {}; for (const k in want) idx[k] = want[k].map(n => names.indexOf(n)).filter(i => i >= 0);
    for (let j = 0; j < pos.count; j++) {
      v.fromBufferAttribute(pos, j).applyMatrix4(mesh.bindMatrix);
      all.expandByPoint(v);
      for (const k in want) {
        let wt = 0;
        for (let c = 0; c < 4; c++) if (idx[k].includes(si.getComponent(j, c))) wt += sw.getComponent(j, c);
        if (wt >= 0.5) { acc[k].box.expandByPoint(v); acc[k].c.add(v); acc[k].n++; if (k === 'hand') (acc.hand.pts = acc.hand.pts || []).push(v.x, v.y, v.z); }
      }
    }
  }
  for (const k in acc) if (acc[k].n) acc[k].c.divideScalar(acc[k].n);
  const H = all.max.y - all.min.y;
  // kemiklerin bağlama pozundaki yerleri (model uzayı)
  const bp = {}, sk0 = meshes[0].skeleton, m4 = new THREE.Matrix4();
  sk0.bones.forEach((bn, i) => { bp[bn.name] = new THREE.Vector3().setFromMatrixPosition(m4.copy(sk0.boneInverses[i]).invert()); });
  // göğüs kesiti: omurga hizasında gövdenin ön (göğüs) ve arka (sırt/kabuk) yüzeyi
  const sp = bp.Spine02 || bp.Spine01, nk = bp.NeckTwist01 || bp.Head;
  const halfW = bp.L_Upperarm && bp.R_Upperarm ? Math.abs(bp.R_Upperarm.z - bp.L_Upperarm.z) / 2 : 0.1 * H;
  const slice = { front: -Infinity, back: Infinity, y0: sp ? sp.y - 0.02 * H : 0, y1: nk ? nk.y - 0.01 * H : 0 };
  if (sp && nk) for (const mesh of meshes) {
    const pos = mesh.geometry.attributes.position; if (!pos) continue;
    for (let j = 0; j < pos.count; j++) {
      v.fromBufferAttribute(pos, j).applyMatrix4(mesh.bindMatrix);
      if (v.y < slice.y0 || v.y > slice.y1 || Math.abs(v.z - sp.z) > halfW * 0.55) continue;
      if (v.x > slice.front) slice.front = v.x;
      if (v.x < slice.back) slice.back = v.x;
    }
  }
  const grip = handFrame(acc.hand.pts, bp.R_Hand, H);
  delete acc.hand.pts;
  a.gearStat = { H, all, ...acc, mesh: meshes[0], bp, halfW, slice, grip };
  if (/geardbg/.test(location.search)) { window.__W3 = W3; window.__T3 = THREE; }
  if (/geardbg/.test(location.search)) (window.__gs = window.__gs || {})[a.ch] = { H, all: [all.min.toArray(), all.max.toArray()], bp: Object.fromEntries(Object.entries(bp).filter(([k]) => /Head|Neck|Spine|Hip|Pelvis|Upperarm|Clav|Hand|Forearm|Thigh|Waist/.test(k)).map(([k, v]) => [k, v.toArray().map(x => +x.toFixed(3))])), chest: [acc.chest.box.min.toArray(), acc.chest.box.max.toArray(), acc.chest.n], halfW, slice, head: [acc.head.box.min.toArray(), acc.head.box.max.toArray()], hand: acc.hand.c.toArray() };
  return a.gearStat;
}
// avuç çerçevesi (bağlama pozu): parmak yönü, avuç içi normali, başparmak yönü ve sapın oturacağı nokta.
// El modellerinde parmak kemiği yok; sap avucun ortasına, avuç içine yaslanır ve elle birlikte hareket eder.
function handFrame(pts, hb, H) {
  if (!pts || pts.length < 30 || !hb) return null;
  const n = pts.length / 3, m = new THREE.Vector3();
  for (let i = 0; i < pts.length; i += 3) m.x += pts[i], m.y += pts[i + 1], m.z += pts[i + 2];
  m.divideScalar(n);
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < pts.length; i += 3) {
    const d = [pts[i] - m.x, pts[i + 1] - m.y, pts[i + 2] - m.z];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) C[r][c] += d[r] * d[c] / n;
  }
  // Jacobi: simetrik 3x3 özvektörler
  const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 30; it++) {
    let p = 0, q = 1;
    if (Math.abs(C[0][2]) > Math.abs(C[p][q])) { p = 0; q = 2; }
    if (Math.abs(C[1][2]) > Math.abs(C[p][q])) { p = 1; q = 2; }
    if (Math.abs(C[p][q]) < 1e-12) break;
    const th = 0.5 * Math.atan2(2 * C[p][q], C[q][q] - C[p][p]), co = Math.cos(th), si = Math.sin(th);
    for (let k = 0; k < 3; k++) { const a = C[k][p], b = C[k][q]; C[k][p] = co * a - si * b; C[k][q] = si * a + co * b; }
    for (let k = 0; k < 3; k++) { const a = C[p][k], b = C[q][k]; C[p][k] = co * a - si * b; C[q][k] = si * a + co * b; }
    for (let k = 0; k < 3; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = co * a - si * b; V[k][q] = si * a + co * b; }
  }
  let lo = 0; for (let k = 1; k < 3; k++) if (C[k][k] < C[lo][lo]) lo = k;
  const nrm = new THREE.Vector3(V[0][lo], V[1][lo], V[2][lo]).normalize();
  if (nrm.y > 0) nrm.negate();                                  // avuç içi: bağlama pozunda aşağı bakar
  const fing = m.clone().sub(hb); fing.addScaledVector(nrm, -fing.dot(nrm)).normalize(); // bilekten parmaklara
  const thumb = new THREE.Vector3().crossVectors(nrm, fing).normalize();
  if (thumb.x < 0) thumb.negate();                              // başparmak tarafı: bağlama pozunda ileri (+X)
  // avucun orta bandı (bilekle parmak kökleri arası) ve avuç içi yüzeyi
  let len = 0; for (let i = 0; i < pts.length; i += 3) len = Math.max(len, (pts[i] - hb.x) * fing.x + (pts[i + 1] - hb.y) * fing.y + (pts[i + 2] - hb.z) * fing.z);
  const pc = new THREE.Vector3(); let pn = 0, hi = -Infinity;
  for (let i = 0; i < pts.length; i += 3) {
    const dx = pts[i] - hb.x, dy = pts[i + 1] - hb.y, dz = pts[i + 2] - hb.z;
    const t = dx * fing.x + dy * fing.y + dz * fing.z;
    if (t < len * 0.2 || t > len * 0.6) continue;
    pc.x += pts[i]; pc.y += pts[i + 1]; pc.z += pts[i + 2]; pn++;
    hi = Math.max(hi, dx * nrm.x + dy * nrm.y + dz * nrm.z);
  }
  if (!pn) return null;
  pc.divideScalar(pn);
  // palm: avuç ortasından avuç içi yüzeyine uzaklık (normal boyunca)
  return { c: pc, fing, nrm, thumb, len, palm: hi - pc.clone().sub(hb).dot(nrm) };
}
// model uzayında kurulan eşyayı bir kemiğe bağla (bağlama pozunda tam yerine oturur, sonra kemikle hareket eder)
function gearMount(a, boneName, obj) {
  const st = a.gearStat, sk = st.mesh.skeleton;
  let i = sk.bones.findIndex(b => b.name === boneName);
  // farklı adlandırılmış iskeletler için yedek: sağ el → bilek → ön kol (R_Hand, RightHand, hand_r, wrist.R …)
  if (i < 0 && boneName === 'R_Hand') {
    const nm = b => b.name.toLowerCase().replace(/[^a-z]/g, ''), right = n => /^(r|right)|(r|right)$/.test(n);
    for (const k of ['hand', 'wrist', 'forearm']) { i = sk.bones.findIndex(b => { const n = nm(b); return n.includes(k) && right(n.replace(k, '')); }); if (i >= 0) break; }
  }
  if (i < 0) return false;
  const holder = new THREE.Group();
  holder.matrixAutoUpdate = false;
  holder.matrix.copy(sk.boneInverses[i]);
  holder.add(obj);
  holder.userData.gear = true;
  sk.bones[i].add(holder);
  a.gearObjs.push(holder);
  return true;
}
// silahın tutuş açısı: ilk gard pozunda bıçak yukarı ve hafif rakibe doğru, balta/çekiç başı ileri bakacak şekilde
// bir kez ayarlanır; sonra elle birlikte döner (vuruşlarda doğal savrulur)
// sapı avuçta tutan yön: bıçak başparmak ekseninde (sg: hangi uçtan çıkacağı), biraz parmaklara doğru eğik
function gripOrient(w, G, sg) {
  const up = G.thumb.clone().multiplyScalar(sg).multiplyScalar(Math.cos(0.45)).addScaledVector(G.fing, Math.sin(0.45)).normalize();
  const x = G.fing.clone().addScaledVector(up, -G.fing.dot(up)).normalize();
  w.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, new THREE.Vector3().crossVectors(x, up)));
}
const _wa = { hq: new THREE.Quaternion(), qd: new THREE.Quaternion(), t1: new THREE.Vector3(), t2: new THREE.Vector3(),
  fwd: new THREE.Vector3(), rgt: new THREE.Vector3(), d: new THREE.Vector3(), side: new THREE.Vector3(), z: new THREE.Vector3(), m: new THREE.Matrix4() };
// k = 1: anında oturt; k < 1: hedef açıya yumuşak yaklaş (beklemede her karede, gard pozundan bağımsız tutarlı açı)
function weaponAim(a, k = 1, aim = null) {
  const w = a.weaponObj; if (!w || !w.parent) return;
  const V = _wa;
  w.parent.updateWorldMatrix(true, false);
  w.parent.matrixWorld.decompose(V.t1, V.hq, V.t2);
  V.fwd.set(1, 0, 0).transformDirection(a.model.matrixWorld); V.fwd.y = 0; V.fwd.normalize();
  // siperde gövde öne eğilip baş iner: varsa silahın siper açısı kullanılır (sap yüzün önüne düşmez)
  const gd = aim || (a.pose.guard.w > 0.5 && w.userData.guardAim);
  const tilt = gd ? gd.tilt : w.userData.grip ? (w.userData.tilt ?? 0.95) : 0.7;
  V.d.set(0, Math.cos(tilt), 0).addScaledVector(V.fwd, Math.sin(tilt)).normalize();
  // yana açılma: sap gövdenin sağ dışına (+) ya da içine/arkasına (−) yatar, baş ve gövdeyle kesişmez
  const lat = (gd ? gd.lat : w.userData.lat) || 0;
  if (lat) {
    V.rgt.set(0, 0, 1).transformDirection(a.model.matrixWorld); V.rgt.y = 0; V.rgt.normalize();
    V.d.multiplyScalar(Math.cos(lat)).addScaledVector(V.rgt, Math.sin(lat)).normalize();
  }
  V.side.copy(V.fwd).addScaledVector(V.d, -V.fwd.dot(V.d)).normalize();
  V.z.crossVectors(V.side, V.d);
  V.qd.setFromRotationMatrix(V.m.makeBasis(V.side, V.d, V.z));
  V.hq.invert().multiply(V.qd);
  if (k >= 1) w.quaternion.copy(V.hq); else w.quaternion.slerp(V.hq, k);
}
/* ---------- kılıç: bıçak yönü, zemin sınırı ve bıçak izi ---------- */
const _sw = { g: new THREE.Vector3(), s: new THREE.Vector3(), d: new THREE.Vector3(), n: new THREE.Vector3(),
  q: new THREE.Quaternion(), r: new THREE.Quaternion(), pq: new THREE.Quaternion() };
const swordOf = a => (a.weaponObj && a.weaponObj.userData.sword) || null;
// kılıcın kabzadan uca doğru `at` uzaklığındaki noktası (dünya uzayı; at: kılıç boyunun oranı)
function bladePoint(a, at, out) {
  const w = a.weaponObj, S = w.userData.sword, f = a.flail;
  if (f && f.ready) { const b = f.x[f.n + 1], e = f.x[f.n]; return out.copy(b).sub(e).normalize().multiplyScalar((at * 1.9 - 0.75) * FL.R * f.u).add(b); } // topuzda iz topu izler
  return out.set(0, at * S.h, 0).applyMatrix4(w.matrixWorld);
}
// her karede: elle dönen asıl açı (q0) saklanır; uç zeminin altına inerse bıçak zemine yaslanır
function swordStep(a, dt) {
  const w = a.weaponObj, S = swordOf(a);
  if (!S || !w.parent || a.weaponAimAt) return;
  const P = a.pose, aim = P.victory.w > 0.25 ? S.victory : P.stunned.w > 0.4 ? S.stunned : P.defeat.w > 0.3 && a.dir < 0 ? S.defeat: P.trapReady.w > 0.4 && a.dir > 0 && a.state === 'idle' ? S.trap : null;
  if (aim) weaponAim(a, 1 - Math.exp(-9 * dt), aim);
  (S.q0 || (S.q0 = new THREE.Quaternion())).copy(w.quaternion);
  w.updateWorldMatrix(true, false);
  w.matrixWorld.decompose(_sw.g, _sw.q, _sw.s);
  const L = S.tip * S.h * _sw.s.y, floor = 0.012 * a.worldH;
  _sw.d.set(0, 1, 0).applyQuaternion(_sw.q);
  const B = (S.butt || 0) * S.h * _sw.s.y, up = _sw.g.y + _sw.d.y * L < floor, dn = !up && B && _sw.g.y - _sw.d.y * B < floor;
  if (up || dn) { // üst uç ya da (çift uçlu silahta) alt uç zeminin altında
    const ny = clamp(up ? (floor - _sw.g.y) / L : (_sw.g.y - floor) / B, -0.98, 0.98);
    _sw.n.set(_sw.d.x, 0, _sw.d.z);
    if (_sw.n.lengthSq() < 1e-4) _sw.n.set(a.dir, 0, 0.25);
    _sw.n.normalize().multiplyScalar(Math.sqrt(1 - ny * ny)); _sw.n.y = ny;
    _sw.q.premultiply(_sw.r.setFromUnitVectors(_sw.d, _sw.n));
    w.parent.matrixWorld.decompose(_sw.g, _sw.pq, _sw.s);
    w.quaternion.copy(_sw.pq.invert().multiply(_sw.q));
    w.updateWorldMatrix(false, false);
  }
}
/* ---------- Şimşek Çekici ve Kristal Gürz: silahın üzerinde dolaşan canlı ışıklar ---------- */
// uçlar model ölçüsünde (boy = 1, y alttan); out: gövdeden dışarı kabarma, z2: kameraya bakan yüze geçer
// p: yanma olasılığı, slow: yenilenme yavaşlığı, halo/core: renkler
const BOLTS = {
  simsek: { p: 0.72, slow: 1, halo: [0.01, 0.2, 1.0], core: [0.12, 0.52, 1.0], list: [
  { a: [0.236, 0.76, 0], b: [0.2, 0.872, -0.07], j: 0.05, out: 0.055 },
  { a: [0.236, 0.75, 0.01], b: [0.205, 0.65, 0.07], j: 0.05, out: 0.05 },
  { a: [0.236, 0.77, 0], b: [0.225, 0.80, 0.1], j: 0.06, out: 0.06 },
  { a: [-0.13, 0.75, 0.096], b: [0.17, 0.77, 0.1], j: 0.035, out: 0.008, z2: 1 },
  { a: [-0.24, 0.77, 0.02], b: [-0.36, 0.765, 0], j: 0.012, out: 0.035, ax: 'x' },
  { a: [0.03, 0.875, 0.03], b: [0, 0.965, 0], j: 0.01, out: 0.035, ax: 'y' },
  { a: [0.05, 0.63, 0.02], b: [0.036, 0.47, 0.02], j: 0.012, out: 0.03, ax: 'y' },
  { a: [-0.06, 0.1, 0.03], b: [0.01, 0.03, 0], j: 0.012, out: 0.025, ax: 'y' }
  ] },
  gurz: { p: 0.6, slow: 1.5, halo: [0.42, 0.02, 1.0], core: [0.78, 0.3, 1.0], list: [
  { a: [0.228, 0.76, 0], b: [0.13, 0.865, 0.1], j: 0.025, out: 0.03 },
  { a: [0.228, 0.755, 0], b: [0.14, 0.65, 0.09], j: 0.025, out: 0.03 },
  { a: [0.005, 0.975, 0], b: [0.11, 0.885, 0.06], j: 0.02, out: 0.02 },
  { a: [0.005, 0.975, 0], b: [-0.1, 0.885, -0.05], j: 0.02, out: 0.02 },
  { a: [-0.08, 0.8, 0.16], b: [0.09, 0.7, 0.16], j: 0.035, out: 0.02, z2: 1 },
  { a: [-0.215, 0.76, 0], b: [-0.14, 0.87, 0.05], j: 0.02, out: 0.03 },
  { a: [0.045, 0.53, 0.02], b: [0.03, 0.42, 0.02], j: 0.01, out: 0.025, ax: 'y' },
  { a: [-0.05, 0.075, 0.02], b: [0.005, 0.015, 0], j: 0.01, out: 0.02, ax: 'y' }
  ] }
};
const BOLT_N = 9, _bt = { c: new THREE.Vector3(), m: new THREE.Matrix4(), t: new THREE.Vector3(), v: new THREE.Vector3(), s: new THREE.Vector3(), p: new THREE.Vector3() };
function boltMesh(set, count) {
  const list = { length: count }, n = list.length * BOLT_N, g = new THREE.BufferGeometry(), ix = [], side = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { side[i * 2] = -1; side[i * 2 + 1] = 1; if (i % BOLT_N) { const o = i * 2; ix.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aI', new THREE.BufferAttribute(new Float32Array(n * 2), 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aV', new THREE.BufferAttribute(side, 1)); g.setIndex(ix);
  const mat = additive(new THREE.ShaderMaterial({
    uniforms: { uHalo: { value: new THREE.Vector3(...set.halo) }, uCore: { value: new THREE.Vector3(...set.core) } },
    vertexShader: 'attribute float aV; attribute float aI; varying float vV; varying float vI; void main(){ vV = aV; vI = aI; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float vV; varying float vI; uniform vec3 uHalo; uniform vec3 uCore;
      void main(){
        float c = max(0.0, 1.0 - abs(vV)), core = smoothstep(0.62, 0.86, c), halo = c * c;
        vec3 col = uHalo * halo * 1.2 + uCore * core * 0.9;
        gl_FragColor = vec4(col, clamp((halo * 0.6 + core) * vI, 0.0, 1.0));
        ${OUT_GLSL}
      }`, side: THREE.DoubleSide }));
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 22; mesh.castShadow = false; mesh.layers.enable(BLOOM_LAYER);
  return mesh;
}
function boltMake(w, id) {
  const set = BOLTS[id], list = set.list, mesh = boltMesh(set, list.length);
  w.add(mesh);
  w.userData.boltFx = { mesh, set, b: list.map((_, i) => ({ t0: -1e9, ms: 0, k: 0, pts: Array.from({ length: BOLT_N }, () => new THREE.Vector3()), i })) };
}
// kırık yolu kameraya dönük ince şerit olarak yazar (h: ölçek, yo: y kayması)
function boltRibbon(B, k, pts, cam, wd, I, h = 1, yo = 0) {
  const pos = B.mesh.geometry.attributes.position, aI = B.mesh.geometry.attributes.aI;
  for (let i = 0; i < BOLT_N; i++) {
    const P = pts[i], o = (k * BOLT_N + i) * 2;
    _bt.t.copy(pts[Math.min(BOLT_N - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]);
    _bt.s.crossVectors(_bt.t, _bt.p.copy(cam).sub(P)).normalize().multiplyScalar(wd * (1 - 0.55 * Math.abs(i / (BOLT_N - 1) * 2 - 1)));
    const y = P.y - yo;
    pos.setXYZ(o, (P.x - _bt.s.x) * h, (y - _bt.s.y) * h, (P.z - _bt.s.z) * h); pos.setXYZ(o + 1, (P.x + _bt.s.x) * h, (y + _bt.s.y) * h, (P.z + _bt.s.z) * h);
    aI.setX(o, I); aI.setX(o + 1, I);
  }
}
function boltStep(a) {
  const w = a.weaponObj, S = swordOf(a), B = w && w.userData.boltFx;
  if (!B || !W3.camera) return;
  const now = W3.sim || 0, h = S.h, hot = a.oneShot || a.pose.windup.w > 0.2 || a.pose.victory.w > 0.3 ? 1 : 0, dim = a.pose.defeat.w > 0.3 ? 0.45 : 1;
  const pos = B.mesh.geometry.attributes.position, aI = B.mesh.geometry.attributes.aI, R = Math.random;
  _bt.c.copy(W3.camera.position).applyMatrix4(_bt.m.copy(w.matrixWorld).invert()).divideScalar(h); _bt.c.y += S.bolt; // kamera, silah uzayında
  const zs = _bt.c.z < 0 ? -1 : 1;
  for (const b of B.b) {
    const D = B.set.list[b.i];
    if (now - b.t0 > b.ms || now < b.t0) { // yeni kırık yol
      b.t0 = now; b.ms = ((REDUCED ? 900 : hot ? 95 : 150) + R() * 120) * B.set.slow;
      b.k = W3.quality < 1 && b.i % 2 ? 0 : R() < (hot ? 0.95 : B.set.p) ? 0.6 + 0.4 * R() : 0;
      const j = () => (R() - 0.5) * 2 * D.j, z = D.z2 ? zs : 1, A = [D.a[0] + j() * 0.6, D.a[1] + j() * 0.6, D.a[2] * z + (D.z2 ? 0 : j() * 0.6)], C = [D.b[0] + j() * 0.5, D.b[1] + j() * 0.5, D.b[2] * z + (D.z2 ? 0 : j())];
      for (let i = 0; i < BOLT_N; i++) {
        const u = i / (BOLT_N - 1), e = Math.sin(Math.PI * u), x = A[0] + (C[0] - A[0]) * u, y = A[1] + (C[1] - A[1]) * u, zz = A[2] + (C[2] - A[2]) * u;
        // gövdeden dışarı: kafa çevresinde kafa merkezinden, sapta eksenden uzağa
        _bt.v.set(D.ax === 'x' ? 0 : x, D.ax === 'y' ? 0 : y - 0.76, zz); if (_bt.v.lengthSq() < 1e-6) _bt.v.set(1, 0, 0); _bt.v.normalize();
        const n = 0.026 * Math.min(1, e * 1.6);
        b.pts[i].set(x + (R() - 0.5) * 2 * n, y + (R() - 0.5) * 2 * n, zz + (R() - 0.5) * 1.2 * n).addScaledVector(_bt.v, D.out * e * (0.7 + 0.6 * R()));
      }
    }
    const q = clamp((now - b.t0) / b.ms, 0, 1), I = b.k * dim * (hot ? 1.25 : 0.9) * (REDUCED ? Math.sin(Math.PI * q) : 1 - 0.75 * q * q), wd = (hot ? 0.026 : 0.02) * (1 - 0.35 * q);
    boltRibbon(B, b.i, b.pts, _bt.c, wd, I, h, S.bolt);
  }
  pos.needsUpdate = true; aI.needsUpdate = true;
}
/* ---------- Zincirli Topuz: halka halka zincir ve ağır top (verlet, dünya uzayında) ---------- */
// ölçüler sap boyuna göre (sap = 1). p: halka aralığı, r: tel kalınlığı, w: halka yarı eni, eye: sap ucundaki göz, be: top merkezi → göz
const FL = { n: 6, p: 0.094, r: 0.0145, w: 0.036, eye: 0.048, be: 0.279, R: 0.2, Rs: 0.285 };
const FL_BODY = { kp: 0.15, gt: 0.13, dk: 0.25 };
const _fl = { e: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), d: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3(), m: new THREE.Matrix4(), c: new THREE.Vector3(), t: new THREE.Vector3(), k: new THREE.Vector3(), ax: new THREE.Vector3(), g: new THREE.Vector3() };
function flailLinkGeo() {
  const { p, r, w } = FL, h = p / 2 + r - w, per = 4 * h + 2 * Math.PI * w, arc = Math.PI * w;
  class Link extends THREE.Curve { // uzun kenarları düz, uçları yarım daire
    getPoint(t, out = new THREE.Vector3()) {
      let d = t * per;
      if (d < 2 * h) return out.set(w, -h + d, 0); d -= 2 * h;
      if (d < arc) return out.set(w * Math.cos(d / w), h + w * Math.sin(d / w), 0); d -= arc;
      if (d < 2 * h) return out.set(-w, h - d, 0); d -= 2 * h;
      return out.set(-w * Math.cos(d / w), -h - w * Math.sin(d / w), 0);
    }
  }
  const parts = [new THREE.TubeGeometry(new Link(), 30, r, 7, true)];
  for (const x of [w, -w]) { const b = new THREE.TorusGeometry(r * 1.05, r * 0.3, 4, 9); b.rotateX(Math.PI / 2); b.translate(x, 0, 0); parts.push(b); } // orta bilezik
  const P = [], N = [], I = []; let o = 0;
  for (const g of parts) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + o); o += g.attributes.position.count; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I);
  return g;
}
// görünüş: zincir metali, dolaşan ışığın rengi; fire: topun çevresinde alev ve kıvılcım
const FLAIL_STYLE = {
  topuz: { color: 0x4d586a, emissive: 0x03101e, light: { halo: [0.0, 0.17, 0.75], core: [0.12, 0.55, 1.0] }, slow: 1, p: 0.68 },
  ates: { color: 0x6a3a22, emissive: 0x220a02, light: { halo: [0.9, 0.17, 0.0], core: [1.0, 0.5, 0.06] }, slow: 1.6, p: 0.55, fire: true, trail: { a: 0xfff0b4, b: 0xff4408 } }
};
function flailMake(a, ball, id) {
  const st = FLAIL_STYLE[id] || FLAIL_STYLE.topuz, grp = new THREE.Group(), bg = new THREE.Group(), n = FL.n;
  const mat = new THREE.MeshStandardMaterial({ color: st.color, metalness: 0.62, roughness: 0.5, envMapIntensity: 1.5, emissive: st.emissive });
  const links = new THREE.InstancedMesh(flailLinkGeo(), mat, n + 2);
  links.frustumCulled = false; links.castShadow = true; bg.add(ball);
  const mesh = boltMesh(st.light, 5); grp.add(bg, links, mesh); W3.scene.add(grp);
  const V = () => Array.from({ length: n + 2 }, () => new THREE.Vector3());
  a.flail = { st, grp, bg, links, n, em: 0, eo: new THREE.Vector3(), x: V(), o: V(), eye: new THREE.Vector3(), u: 0, ready: false, spin: 0, th: 0, fx: { mesh }, b: [0, 1, 2, 3, 4].map(i => ({ i, t0: -1e9, ms: 0, k: 0, j: [], A: new THREE.Vector3(), C: new THREE.Vector3(), pts: Array.from({ length: BOLT_N }, () => new THREE.Vector3()) })) };
}
function flailDrop(a) {
  const f = a.flail; if (!f) return;
  W3.scene?.remove(f.grp); f.links.geometry.dispose(); f.links.material.dispose(); f.links.dispose(); f.fx.mesh.geometry.dispose(); f.fx.mesh.material.dispose(); a.flail = null;
}
// gövdeden (dikey silindir) dışarı it; ball: sekme payı
function flailPush(x, o, act, rad, bounce) {
  const H = act.worldH, c = act.anchor.position; const yf = (x.y - c.y) / H; if (yf > 1.06) return false;
  const R = (FL_BODY[act.ch] || 0.15) * H * (yf > 0.8 ? 0.8 : 1) + rad * (yf > 0.94 ? Math.max(0, (1.06 - yf) / 0.12) : 1), dx = x.x - c.x, dz = x.z - c.z, d = Math.hypot(dx, dz); if (d >= R) return false;
  const nx = d > 1e-5 ? dx / d : act.dir, nz = d > 1e-5 ? dz / d : 0, vn = (x.x - o.x) * nx + (x.z - o.z) * nz;
  x.x = c.x + nx * R; x.z = c.z + nz * R; // normal hız sıfırlanır, payı kadar geri seker
  const v2 = (x.x - o.x) * nx + (x.z - o.z) * nz, want = vn < 0 ? -bounce * vn : vn; o.x += nx * (v2 - want); o.z += nz * (v2 - want);
  return true;
}
function flailStep(a, dt, tSec) {
  const f = a.flail, w = a.weaponObj, S = swordOf(a); if (!w || !w.parent || !S) return;
  f.grp.visible = W3.shown !== false && a.anchor.visible !== false;
  const x = f.x, o = f.o, n = f.n, B = n + 1, H = a.worldH, E = _fl.e;
  w.updateWorldMatrix(true, false); w.matrixWorld.decompose(_fl.t, _fl.q, _fl.s);
  const u = S.h * _fl.s.x, seg = FL.p * u, arm = FL.be * u, full = seg * n + arm, rest = i => (i === n ? arm : seg);
  E.set(0, (1 + FL.eye - GEAR_FIT.topuz.grip) * S.h, 0).applyMatrix4(w.matrixWorld);
  const opp = W3.actors[a.side === 'p' ? 'e' : 'p'], R = FL.R * u, Rs = FL.Rs * u, floor = Rs * 0.82;
  if (!f.ready || Math.abs(u - f.u) > 0.2 * u || f.eye.distanceTo(E) > full * 1.3) { // ilk kurulum ya da ışınlanma: zincir dümdüz sarkar
    for (let i = 0; i <= B; i++) { x[i].set(E.x + a.dir * 0.02 * H * i / B, E.y - (i === B ? full : seg * i), E.z); if (x[i].y < floor) { x[i].x += a.dir * (floor - x[i].y) * 0.8; x[i].y = floor; } o[i].copy(x[i]); }
    f.eye.copy(E); f.ready = true;
  }
  f.u = u;
  const P = a.pose, win = P.victory.w > 0.35 ? 1 : 0, wind = !win && P.windup.w > 0.25 ? 1 : 0, now = W3.sim || 0;
  // beklerken gösteri: birkaç saniyede bir topu önünde iki tur çevirir
  const calm = !REDUCED && a.state === 'idle' && !a.oneShot && !win && !wind && P.guard.w < 0.2 && P.trapReady.w < 0.2 && P.stunned.w < 0.2 && P.defeat.w < 0.2 && P.hit.w < 0.1;
  if (!calm || !f.nx || now < f.nx - 9000) f.nx = now + 1500 + Math.random() * 2200;
  const tw = calm && now > f.nx ? 1 : 0; if (tw && now > f.nx + 1500) f.nx = now + 2600 + Math.random() * 2600;
  f.spin = damp(f.spin, win || wind || tw, win ? 2.2 : tw ? 5 : wind ? 9 : 4, dt || 1 / 600);
  if (dt > 0) {
    const N = Math.min(20, Math.max(1, Math.ceil(dt * 480))), h = dt / N, g = -8.2 * H * h * h, kb = Math.exp(-(a.oneShot || win || wind || tw ? 0.6 : 1.25) * h), kl = Math.exp(-3 * h), vmax = (a.hitAim ? 40 : a.oneShot || win || wind || tw ? 16 : 3.1) * H * h; // saldırı dışında top savrulup dolanmaz, çabuk durulur
    for (let k = 1; k <= N; k++) {
      _fl.g.lerpVectors(f.eye, E, k / N);
      if (calm && !tw) { const w0 = 4.6 * (tSec + (k / N - 1) * dt) + (a.phase || 0); x[B].x += Math.sin(w0) * 1.5 * H * h * h; x[B].z += Math.cos(w0 * 0.93) * 1.15 * H * h * h; } // beklerken hafif salınım
      for (let i = 1; i <= B; i++) {
        const X = x[i], O = o[i], d = i === B ? kb : kl; _fl.d.subVectors(X, O).multiplyScalar(d); { const L = _fl.d.length(); if (L > vmax) _fl.d.multiplyScalar(vmax / L); } O.copy(X); X.add(_fl.d); X.y += g;
      }
      if (f.spin > 0.02 && (win || wind || tw)) { // savurma: top hedef çember üzerinde hızlanır (zaferde baş üstünde yatay, kurulurken yanda dikey)
        f.th += h * (win ? 9.5 : tw ? 9 : 15); const c = Math.cos(f.th), q = Math.sin(f.th), r = full * 0.93;
        if (win) _fl.c.set(c * r, full * 0.1, q * r * 0.8); else if (tw) _fl.c.set(a.dir * c * r * 0.28, q * r * 0.92, c * r * 0.95); else _fl.c.set(-a.dir * c * r * 0.75, q * r * 0.75, 0.2 * full);
        _fl.c.add(_fl.g); x[B].addScaledVector(_fl.c.sub(x[B]), f.spin * (win ? 70 : 110) * h * h * 8);
      } else f.th = win ? f.th : tw ? f.th : -1.4; // dönüş alttan başlar
      const HA = a.hitAim; if (HA && !HA.fired) { // vuruş: top arkadan tepeye, oradan rakibin gövdesine
        const q = (now - HA.t0) / HA.ms, hv = _fl.c.subVectors(HA.other ? bodyPoint(HA.other, a, HA.at, _hs.c) : E, _fl.g), pc = Math.atan2(Math.abs(hv.x), hv.y), ph = q < 0.6 ? lerp(-2.2, -0.9, clamp(q / 0.6, 0, 1)) : lerp(-0.9, pc, Math.pow(clamp((q - 0.6) / 0.38, 0, 1), 1.5)), r = Math.min(full * 0.97, q > 0.9 ? Math.max(hv.length(), R) : full);
        _fl.c.set(a.dir * Math.sin(ph) * r, Math.cos(ph) * r, hv.z * clamp((q - 0.6) / 0.4, 0, 1)).add(_fl.g); x[B].lerp(_fl.c, 1 - Math.exp(-42 * h));
      }
      x[0].copy(_fl.g); o[0].copy(_fl.g);
      for (let it = 0; it < 7; it++) {
        for (let i = 0; i < B; i++) {
          const A = x[i], C = x[i + 1], l = rest(i), d = _fl.d.subVectors(C, A), m = d.length() || 1e-6, wa = i === 0 ? 0 : 1, wb = i + 1 === B ? 0.07 : 1, e = (m - l) / m / (wa + wb);
          A.addScaledVector(d, e * wa); C.addScaledVector(d, -e * wb);
        }
      }
      { const d = _fl.d.subVectors(x[B], x[0]), m = d.length(); if (m > full) x[B].addScaledVector(d, (full - m) / m); }
      // zemin, gövdeler, sap ve rakibin topu
      const X = x[B], O = o[B];
      if (X.y < floor) { X.y = floor; O.y = X.y + (O.y - X.y) * 0.25; O.x += (X.x - O.x) * Math.min(1, 7 * h); O.z += (X.z - O.z) * Math.min(1, 7 * h); }
      for (let i = 1; i < B; i++) if (x[i].y < FL.r * u * 1.6) x[i].y = FL.r * u * 1.6;
      if (!win) {
        flailPush(X, O, a, R * 0.95, 0);
        if (opp && opp.anchor && opp.worldH) flailPush(X, O, opp, a.oneShot ? R * 0.2 : R * 0.9, 0.3);
        _fl.ax.set(0, 1, 0).applyQuaternion(_fl.q); _fl.k.subVectors(X, _fl.t); const t = clamp(_fl.k.dot(_fl.ax), -0.3 * u, 0.66 * u); _fl.k.addScaledVector(_fl.ax, -t); const m = _fl.k.length(), min = R * 1.18;
        if (m < min) X.addScaledVector(_fl.k, (min - m) / (m || 1e-6));
      }
      const F = opp && opp.flail; if (F && F.ready) { const Y = F.x[F.n + 1], d = _fl.d.subVectors(X, Y), m = d.length(), min = R + FL.R * F.u; if (m < min && m > 1e-6) { X.addScaledVector(d, (min - m) / m * 0.5); Y.addScaledVector(d, -(min - m) / m * 0.5); } }
    }
    f.eye.copy(E);
  } else { _fl.d.subVectors(E, f.eye); if (_fl.d.lengthSq() > 0) { for (let i = 0; i <= B; i++) { x[i].add(_fl.d); o[i].add(_fl.d); } f.eye.copy(E); } }
  // halkalar: her biri öncekine 90° dönük
  const nrm = _fl.n.set(1, 0, 0).applyQuaternion(_fl.q), Yh = _fl.ax.set(0, 1, 0).applyQuaternion(_fl.q), put = (k, c, y, nx) => {
    _fl.b.crossVectors(nx, y); _fl.m.makeBasis(nx, y, _fl.b).scale(_fl.s.set(u, u, u)).setPosition(c); f.links.setMatrixAt(k, _fl.m);
  };
  put(0, _fl.c.copy(E).addScaledVector(Yh, -seg / 2), Yh, nrm);
  for (let i = 0; i <= n; i++) {
    const d = _fl.d.subVectors(x[i + 1], x[i]).normalize(); nrm.addScaledVector(d, -nrm.dot(d)); if (nrm.lengthSq() < 1e-6) nrm.set(d.y, -d.x, 0.01); nrm.normalize();
    const nx = i % 2 ? _fl.k.copy(nrm) : _fl.k.crossVectors(d, nrm);
    if (i < n) put(i + 1, _fl.c.addVectors(x[i], x[i + 1]).multiplyScalar(0.5), d, nx);
    else { // topun gözü ve top
      d.negate(); _fl.c.copy(x[n]).addScaledVector(d, -seg / 2); _fl.b.crossVectors(nx, d); put(n + 1, _fl.c, d, nx);
      _fl.m.makeBasis(nx, d, _fl.b); f.bg.quaternion.setFromRotationMatrix(_fl.m); f.bg.position.copy(x[B]); f.bg.scale.setScalar(u);
    }
  }
  f.links.instanceMatrix.needsUpdate = true;
  flailLight(a, f, u, win || wind || tw || a.oneShot);
  if (f.st.fire && dt > 0) flailFire(a, f, u, dt, win || wind || tw || a.oneShot);
}
// alev: topun üstünden yükselen sıcak parçacıklar, hızlanınca arkada kıvılcım izi
const _ff = { p: new THREE.Vector3(), v: new THREE.Vector3(), d: new THREE.Vector3(), c: new THREE.Color() };
function flailFire(a, f, u, dt, hot) {
  const fx = W3.fx; if (!fx) return;
  if (!fx.flame) { // gölgelendirici kareyi ters çevirdiği için çift yüz şart, yoksa hiç görünmez
    fx.flame = new GPUParticles({ max: 420, mode: 'flame', gravity: [0, 2.2, 0], drag: 1.4, streak: 0.085, grow: -0.6, side: THREE.DoubleSide });
    fx.flameS = new GPUParticles({ max: 160, mode: 'streak', gravity: [0, -5, 0], drag: 2, streak: 0.04, side: THREE.DoubleSide });
    W3.scene.add(fx.flame.mesh, fx.flameS.mesh);
  }
  const X = f.x[f.n + 1], R = Math.random, sp = _ff.d.subVectors(X, f.eo).length() / dt; if (sp > 60 * u) { f.eo.copy(X); return; }
  const rate = (REDUCED ? 20 : W3.quality < 1 ? 40 : 84) + (hot ? 130 : 0) * Math.min(1, sp / (9 * u)), dim = a.pose.defeat.w > 0.3 ? 0.4 : 1;
  f.em = Math.min(10, f.em + rate * dim * dt);
  while (f.em >= 1) {
    f.em--; const t = R(), th = R() * 6.283, y = R() * 1.55 - 0.55, r = Math.sqrt(Math.max(0, 1 - y * y));
    _ff.p.copy(f.eo).addScaledVector(_ff.d, t); // iki kare arasında eşit dağılsın
    _ff.p.x += Math.cos(th) * r * FL.R * u * 0.95; _ff.p.y += y * FL.R * u * 0.9; _ff.p.z += Math.sin(th) * r * FL.R * u * 0.95;
    _ff.v.copy(_ff.d).multiplyScalar(0.12 / dt); _ff.v.x += (R() - 0.5) * 0.5 * u; _ff.v.z += (R() - 0.5) * 0.4 * u; _ff.v.y += (1.0 + R() * 1.1) * u;
    const k = R(); if (k < 0.28) _ff.c.setRGB(1, 0.5, 0.07); else if (k < 0.72) _ff.c.setRGB(1, 0.22, 0.015); else _ff.c.setRGB(0.75, 0.06, 0.004);
    fx.flame.emit(_ff.p, _ff.v, 0.24 + R() * 0.28, (0.1 + R() * 0.1) * u, _ff.c, 0.56);
    if (hot && R() < 0.16) { _ff.v.x += (R() - 0.5) * 3 * u; _ff.v.y += R() * 1.5 * u; _ff.v.z += (R() - 0.5) * 2 * u; fx.flameS.emit(_ff.p, _ff.v, 0.3 + R() * 0.3, 0.03 * u, _ff.c); }
    if (R() < 0.09) { const i = 1 + Math.floor(R() * f.n); _ff.p.copy(f.x[i]); _ff.v.set((R() - 0.5) * 0.4 * u, (0.6 + R() * 0.6) * u, (R() - 0.5) * 0.3 * u); fx.flame.emit(_ff.p, _ff.v, 0.35 + R() * 0.3, 0.05 * u, _ff.c.setRGB(1, 0.4, 0.04), 0.8); }
  }
  f.eo.copy(X);
}
// zincir boyunca ve topun üstünde dolaşan ışık
function flailLight(a, f, u, hot) {
  const now = W3.sim || 0, R = Math.random, cam = W3.camera.position, dim = a.pose.defeat.w > 0.3 ? 0.45 : 1, X = f.x[f.n + 1];
  for (const b of f.b) {
    if (now - b.t0 > b.ms || now < b.t0) {
      b.t0 = now; b.ms = ((REDUCED ? 900 : hot ? 100 : 170) + R() * 130) * f.st.slow; b.k = W3.quality < 1 && b.i % 2 ? 0 : R() < (hot ? 0.95 : f.st.p) ? 0.6 + 0.4 * R() : 0;
      b.j = Array.from({ length: BOLT_N }, () => [(R() - 0.5) * 2, (R() - 0.5) * 2, (R() - 0.5) * 2]);
      b.A.set(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); b.C.set(R() - 0.5, R() - 0.5, R() - 0.5).normalize().lerp(b.A, 0.35).normalize(); b.lo = R() * 0.35;
    }
    for (let i = 0; i < BOLT_N; i++) {
      const t = i / (BOLT_N - 1), p = b.pts[i], j = b.j[i], e = Math.sin(Math.PI * t);
      if (b.i < 2) { const q = (b.lo + t * 0.65) * f.n, k = Math.min(f.n - 1, Math.floor(q)); p.lerpVectors(f.x[k], f.x[k + 1], q - k); const z = u * (0.022 + 0.034 * e); p.x += j[0] * z; p.y += j[1] * z; p.z += j[2] * z; }
      else { p.lerpVectors(b.A, b.C, t).normalize().multiplyScalar(u * FL.R * (1.06 + 0.22 * e + 0.1 * j[0])); p.x += j[1] * 0.02 * u; p.y += j[2] * 0.02 * u; p.add(X); }
    }
    const q = clamp((now - b.t0) / b.ms, 0, 1), I = b.k * dim * (hot ? 1.25 : 0.9) * (REDUCED ? Math.sin(Math.PI * q) : 1 - 0.75 * q * q);
    boltRibbon(f.fx, b.i, b.pts, cam, u * (hot ? 0.03 : 0.023) * (1 - 0.35 * q), I);
  }
  f.fx.mesh.geometry.attributes.position.needsUpdate = true; f.fx.mesh.geometry.attributes.aI.needsUpdate = true;
}
/* ---------- eşyaları karaktere tak ---------- */
function gearBuild(a, assets) {
  const st = gearStats(a);
  if (!st || !(st.H > 0)) return;
  const L = st.H, bp = st.bp, fwdRot = Math.PI / 2;
  // model uzayı: ileri +X, yukarı +Y, sağ +Z (bağlama pozu). glTF ön yüzü (+Z) Y'de 90° döndürülür.
  for (const id in assets) {
    const A = assets[id], F = GEAR_FIT[id] || {};
    if (!A) continue;
    if (id === 'kilic' || id === 'balta' || id === 'cekic' || id === 'mizrak' || id === 'cift' || id === 'asa' || id === 'simsek' || id === 'gurz' || id === 'topuz' || id === 'ates') {
      if (!st.hand.n || !A.scene) continue;
      const { o, box, size, c } = gearClone(A), ball = F.flail ? o.getObjectByName('top') : null, s = (F.len * L) / (F.flail ? 1 : Math.max(1e-6, size.y));
      if (ball) ball.parent.remove(ball);
      // tutuş noktası orijine: sapın alt ucundan grip oranı kadar yukarı
      if (A.origin || F.flail) o.position.set(0, 0, 0); else o.position.set(F.axis ? 0 : -c.x, -(box.min.y + size.y * F.grip), F.axis ? 0 : -c.z); // axis: başı simetrik olmayan çekiçte sap tam elin ortasından geçer
      const w = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(s); inner.add(o); w.add(inner);
      const G = st.grip;
      if (G) {
        // sap avuç içine yaslanır: bıçak başparmak yönünde, ağzı parmak yönünde, yassı yüzü avuca bakar
        // sap yumruğun ortasından geçer; açı ilk gard pozunda dünyaya göre ayarlanır (bıçak yukarı, hafif rakibe)
        const fc = F.fist && fistCenter(a, st.mesh);
        if (fc) {
          // sap, gölgelendiricinin kapattığı yumruğun gerçek ortasından geçer (havada/kaymış durmaz)
          w.position.copy(fc);
          const ho = F.hold && F.hold[a.ch];
          if (ho) w.position.addScaledVector(G.fing, -ho[0] * G.len).addScaledVector(G.nrm, -ho[1] * G.len);
        } else w.position.copy(G.c).addScaledVector(G.nrm, G.palm * (((F.side && F.side[a.side]) || {}).gp ?? F.gp ?? 0.5));
        const Fc = { ...((F.ch && F.ch[a.ch]) || {}), ...((F.side && F.side[a.side]) || {}), ...((F.cs && F.cs[a.ch + a.side]) || {}) }, tl = Fc.tilt ?? F.tilt, la = Fc.lat ?? F.lat;
        w.userData.grip = G; if (tl != null) w.userData.tilt = tl; if (la) w.userData.lat = la; if (Fc.guard || F.guard) w.userData.guardAim = Fc.guard || F.guard;
        if (F.sword) w.userData.sword = { ...F.sword, ...(Fc.trap ? { trap: Fc.trap } : {}), h: F.len * L };
        gripOrient(w, G, 1);
        if (gearMount(a, 'R_Hand', w)) { a.weaponObj = w; a.armed = id; a.weaponAimAt = (W3.sim || 0) + 1; if (F.sword && F.sword.bolt) boltMake(w, id); if (ball) flailMake(a, ball, id); }
      } else {
        const arm = st.hand.c.clone().sub(bp.R_Forearm || st.chest.c).normalize();
        w.position.copy(st.hand.c).addScaledVector(arm, -0.01 * L);
        if (gearMount(a, 'R_Hand', w)) { a.weaponObj = w; a.weaponAimAt = (W3.sim || 0) + 900; }
      }
    } else if (id === 'migfer') {
      const hd = bp.Head; if (!hd || !st.head.n || !A.scene) continue;
      const hb = st.head.box, hs = hb.getSize(new THREE.Vector3()), off = (F.ch && F.ch[a.ch]) || {};
      const { o, box, size, c } = gearClone(A), s = (hs.z * F.w) / Math.max(1e-6, size.x);
      o.position.set(-c.x, -box.max.y, -c.z);
      const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(s); inner.add(o); g.add(inner);
      g.rotation.y = fwdRot;
      g.position.set((hb.min.x + hb.max.x) / 2 + (off.dx || 0) * L, hb.max.y + (F.top + (off.dy || 0)) * L, hd.z);
      gearMount(a, 'Head', g);
    } else if (F.torso || F.region) {
      // savunma (10.13+): gövdeye ölçülerek giydirilen, gövde kemikleriyle bükülen zırh (göğüs, kemer)
      if (!A.scene || !isFinite(st.slice.front)) continue;
      const sm = armorFit(a, st, A, id, F);
      if (sm) a.gearObjs.push(sm);
    } else if (id === 'pelerin') {
      const sp = bp.Spine02 || bp.Spine01, nk = bp.NeckTwist01 || bp.Head, sl = st.slice;
      if (!sp || !nk || !isFinite(sl.back) || !A.tex) continue;
      // 10.18: iğne yayı ve sırt kapsülü karaktere göre (Demir Kabuk'ta kabuğun çevresine açılır, kumaş kabuğun içine düşmesin)
      const PC = { ...(GEAR_FIT.pelerin || {}), ...((GEAR_FIT.pelerin?.ch || {})[a.ch] || {}) };
      const hw = st.halfW, bd = (sp.x - sl.back) * (PC.bd ?? (a.ch === 'dk' ? 1.06 : 1.12)) + 0.012 * L, rt = hw * (PC.rt ?? (a.ch === 'dk' ? 1.12 : 1.1)), span = PC.span ?? 1.45;
      const top = nk.y - 0.012 * L + (PC.up || 0) * L, len = Math.max(0.3 * L, top - (st.all.min.y + (a.ch === 'dk' ? 0.1 : 0.2) * L));
      const holder = gearMount(a, 'Spine02', new THREE.Group()) ? a.gearObjs[a.gearObjs.length - 1] : null;
      if (!holder) continue;
      const pins = [];
      for (let i = 0; i < CAPE_C; i++) { const ph = -span + 2 * span * i / (CAPE_C - 1); pins.push(new THREE.Vector3(sp.x - bd * Math.cos(ph), top - 0.02 * L * Math.abs(ph), sp.z + rt * Math.sin(ph))); }
      capeCreate(a, holder, pins, len, { center: new THREE.Vector3(sp.x, sp.y, sp.z), y0: (st.all.min.y + 0.12 * L) - sp.y, rf: (sp.x - sl.back) * 1.06 + 0.006 * L, rs: hw * (PC.rs ?? 1.02) }, A.tex, A.emi);
    }
  }
}
function gearClear(a) {
  for (const h of a.gearObjs || []) {
    h.parent?.remove(h); // modeller ortak şablondan kopyalanır: geometri atılmaz
  }
  if (a.cape) { W3.scene?.remove(a.cape.grp); a.cape.geo.dispose(); a.cape = null; }
  flailDrop(a);
  { const B = a.weaponObj && a.weaponObj.userData.boltFx; if (B) { B.mesh.geometry.dispose(); B.mesh.material.dispose(); } }
  a.gearObjs = []; a.weaponObj = null; a.armed = null;
}
function applyGear(a) {
  const key = (a.port && a.port.dataset.gear) || '';
  if (a.gearKey === key && a.gearObjs) return;
  gearClear(a);
  a.gearKey = key;
  const ids = key.split(',').filter(x => GEAR_IDS.includes(x));
  if (!ids.length) return;
  Promise.all(ids.map(id => loadGearAsset(id).then(v => [id, v]))).then(list => {
    if (a.gearKey !== key || a.disposed || !a.model) return;
    const assets = Object.fromEntries(list.filter(([, v]) => v));
    if (!Object.keys(assets).length) return;
    gearClear(a); a.gearKey = key;
    try { gearBuild(a, assets); } catch (err) { console.warn('[Savaş Sanatı 3B] eşya takılamadı', err); gearClear(a); }
  });
}

function mkPose(inRate, outRate) { return { w: 0, target: 0, inRate, outRate }; }

function placeActorScale(a) {
  const R = W3.rest;
  a.footRef = undefined;
  if (!R.k) return;
  a.worldH = (a.cfg.screenH * R.wpx) / R.k;
  a.baseScale = a.worldH / a.cfg.height;
  a.pedX = (a.side === 'p' ? -PED_X : PED_X) - a.dir * (a.cfg.foot[a.side] * R.wpx) / R.k; // ayak ortası kaidenin tam üstünde
}

function disposeActor(a) {
  try {
    a.mixer?.stopAllAction();
    a.mixer?.uncacheRoot(a.root);
    a.disposed = true;
    gearClear(a);
    W3.scene?.remove(a.anchor);
    for (const m of a.materials || []) m.dispose();
    for (const tr of a.trails) tr.done = true;
  } catch (_) {}
  if (W3.actors[a.side] === a) W3.actors[a.side] = null;
}

function resetActor(a) {
  a.tw = null;
  a.deferred = null;
  a.travel = { x: 0, y: 0, z: 0, zTo: 0, sx: 1, sy: 1, s: 1 };
  for (const k in a.pose) { a.pose[k].w = 0; a.pose[k].target = 0; }
  a.poseUntil = {};
  a.kozUntil = 0;
  a.flash = 0;
  startIdle(a, 0);
  beginIntro(a);
}

function beginIntro(a) {
  a.intro = W3.sim;
  const P = W3.peds[a.side];
  if (P) { P.boost = 1.4; P.boostCol.copy(P.baseCol); }
}

/* ============================== klip kontrolü ============================== */
function resetRootTransform(a) {
  if (!a.root) return;
  a.root.position.set(0, 0, 0);
  a.root.rotation.set(0, a.baseYaw, 0);
  a.root.scale.set(1, 1, 1);
}

function startIdle(a, fade = 0.16) {
  const idle = a.actions.get('idle');
  if (!idle) return;
  a.motion = null;
  resetRootTransform(a);
  if (a.activeAction && a.activeAction !== idle) a.activeAction.fadeOut(fade);
  idle.reset();
  idle.enabled = true;
  idle.clampWhenFinished = false;
  idle.setLoop(THREE.LoopRepeat, Infinity);
  idle.setEffectiveTimeScale(a.cfg.idleSpeed);
  idle.setEffectiveWeight(1);
  if (fade > 0) idle.fadeIn(fade);
  idle.play();
  a.activeAction = idle;
  a.oneShot = null;
  a.state = 'idle';
}

function startClip(a, clipName, { loop = false, speed = 1, fade = 0.1, startTime = 0 } = {}) {
  const action = a.actions.get(clipName);
  if (!action) return null;
  if (a.activeAction && a.activeAction !== action) a.activeAction.fadeOut(fade);
  action.reset();
  if (startTime > 0) action.time = Math.min(startTime, Math.max(0, action.getClip().duration - 0.15));
  action.enabled = true;
  action.clampWhenFinished = !loop;
  action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  action.setEffectiveTimeScale(speed);
  action.setEffectiveWeight(1);
  if (fade > 0) action.fadeIn(fade);
  action.play();
  a.activeAction = action;
  a.oneShot = loop ? null : action;
  return action;
}

/* ============================== poz katmanı ============================== */
function limbs(a) {
  const b = a.bones, sf = a.dir;
  const L = { up: b.lUpper, fo: b.lFore, ha: b.lHand, cl: b.lClav, out: 1 };
  const Rr = { up: b.rUpper, fo: b.rFore, ha: b.rHand, cl: b.rClav, out: -1 };
  return {
    lead: sf > 0 ? L : Rr, rear: sf > 0 ? Rr : L,
    fLeg: sf > 0 ? { th: b.lThigh, ca: b.lCalf } : { th: b.rThigh, ca: b.rCalf },
    bLeg: sf > 0 ? { th: b.rThigh, ca: b.rCalf } : { th: b.lThigh, ca: b.lCalf }
  };
}

function applyPoses(a, dt, t) {
  const b = a.bones;
  if (!b || !a.model) return;
  const R = (bone, axis, ang) => rotateBoneModelAxis(bone, a.model, axis, ang);
  const P = a.pose;
  for (const k in P) {
    const p = P[k];
    if (a.poseUntil[k] && W3.sim > a.poseUntil[k]) { p.target = 0; a.poseUntil[k] = 0; }
    p.w = damp(p.w, p.target, p.target > p.w ? p.inRate : p.outRate, dt);
    if (p.w < 0.002 && p.target === 0) p.w = 0;
  }
  const big = Math.max(P.guard.w, P.stunned.w, P.victory.w, P.defeat.w);
  const targetW = (a.state === 'idle' ? 1 : a.state === 'walk' ? 0.35 : a.state === 'duck' ? 0.85 : 0) * (1 - big);
  a.stanceWeight = damp(a.stanceWeight, targetW, targetW > a.stanceWeight ? 7.5 : 14, dt);
  const ws = a.stanceWeight;
  const st = a.cfg.stance;
  const tt = t + a.phase;
  const breath = Math.sin(tt * a.cfg.breath);
  const bob = Math.sin(tt * 1.12);
  const sf = a.dir;
  const { lead, rear, fLeg, bLeg } = limbs(a);

  a.anchor.updateMatrixWorld(true);
  a.model.position.set(0, a.baseModelY, 0);

  if (ws > 0.01) {
    const w = ws;
    a.model.position.y += -st.crouch * w + Math.max(0, breath) * 0.008 * w;
    R(b.spine01, AXIS_Z, -(st.spineLean * 0.55 + breath * 0.025) * w);
    R(b.spine02, AXIS_Z, -(st.spineLean * 0.45 + breath * 0.03) * w);
    R(b.spine01, AXIS_Y, sf * (0.14 + bob * 0.04) * w);
    R(b.head, AXIS_Z, -st.headPitch * w);
    R(b.head, AXIS_Y, -sf * 0.14 * w);
    R(fLeg.th, AXIS_Z, (st.stride + 0.14) * w);
    R(fLeg.ca, AXIS_Z, -(st.kneeBend + 0.10) * w);
    R(bLeg.th, AXIS_Z, -(st.stride * 0.65) * w);
    R(bLeg.ca, AXIS_Z, -(st.kneeBend * 0.72) * w);
    // silahlıyken silah tutan sağ kol (oyuncuda arka, rakipte ön kol) kendi gard pozunu alır:
    // yumruk çeneden indirilip göğsün önüne ve hafif yana alınır, silah yüzü ve gövdeyi kesmez
    const arm = armedPose(a);
    const LP = arm && sf < 0 ? arm : { fwd: st.lArmForward, out: st.lArmOut, bend: st.lElbowBend, tw: st.lTwist ?? 0.28, flex: st.handFlex };
    const RP = arm && sf > 0 ? arm : { fwd: st.rArmForward, out: st.rArmOut, bend: st.rElbowBend, tw: st.rTwist ?? 0.34, flex: (st.handFlex || 0) * 0.8 };
    R(lead.up, AXIS_Z, (LP.fwd + breath * 0.04) * w);
    R(lead.up, AXIS_X, lead.out * LP.out * w);
    R(lead.fo, AXIS_Z, (LP.bend + breath * 0.03) * w);
    R(lead.fo, AXIS_Y, sf * LP.tw * w);
    R(rear.up, AXIS_Z, (RP.fwd - breath * 0.03) * w);
    R(rear.up, AXIS_X, rear.out * RP.out * w);
    R(rear.fo, AXIS_Z, (RP.bend + breath * 0.04) * w);
    R(rear.fo, AXIS_Y, -sf * RP.tw * w);
    // bilek: yumruk boğumları rakibe dönük, el ayası saklı (açık el hissi yok)
    if (LP.flex) R(lead.ha, AXIS_Z, (LP.flex + breath * 0.02) * w);
    if (RP.flex) R(rear.ha, AXIS_Z, (RP.flex - breath * 0.02) * w);
    if (st.clavIn) { R(lead.cl, AXIS_Z, st.clavIn * w); R(rear.cl, AXIS_Z, st.clavIn * 0.7 * w); }

    // imza duruşları
    if (a.ch === 'kp') {
      // yırtıcı: daha öne eğik, pençeler ritmik açılıp kapanır
      R(b.spine02, AXIS_Z, -0.07 * w);
      // pençeler kasılı ve sabit; yalnız hafif gerilim titremesi
      const flexA = 0.05 * Math.sin(tt * a.cfg.breath + 1.0);
      const flexB = 0.05 * Math.sin(tt * a.cfg.breath + 2.6);
      R(lead.ha, AXIS_Z, flexA * w);
      R(rear.ha, AXIS_Z, flexB * w);
      R(lead.ha, AXIS_X, lead.out * 0.22 * w);
      R(rear.ha, AXIS_X, rear.out * 0.18 * w);
    } else if (a.ch === 'dk') {
      // tank: omuzlar içe, siper kollar, ağır ve güçlü nefes
      const heavy = Math.sin(tt * a.cfg.breath);
      a.model.position.y += -0.01 * w * (1 + heavy);
      R(b.spine02, AXIS_Z, -0.05 * heavy * w);
      R(b.spine01, AXIS_Z, 0.02 * heavy * w);
      R(lead.up, AXIS_X, -lead.out * 0.20 * w);
      R(rear.up, AXIS_X, -rear.out * 0.24 * w);
      R(lead.cl, AXIS_Y, sf * 0.10 * w);
      R(rear.cl, AXIS_Y, sf * 0.10 * w);
      R(b.head, AXIS_Z, -0.05 * w);
    } else if (a.ch === 'gt') {
      // çevik suikastçı: ayak ucunda sekme, ağırlık aktarma, yan eğik baş
      const hop = Math.abs(Math.sin(tt * 3.4));
      const shift = Math.sin(tt * 1.7);
      a.model.position.y += hop * 0.016 * w;
      a.model.position.z += shift * 0.026 * w;
      R(b.hip, AXIS_X, shift * 0.05 * w);
      R(b.spine02, AXIS_X, -shift * 0.04 * w);
      R(b.head, AXIS_X, 0.17 * w);
    }
  }

  // vuruş klipleri belden çok öne katlanıyordu: gövde dikleştirilir, hamleyi silah yapar → iki siluet üst üste binmez
  a.upW = damp(a.upW || 0, (a.motion && /^(slash|bite|leapStrike)$/.test(a.motion.kind)) ? 1 : 0, 18, dt);
  if (a.upW > 0.01) { const u = a.upW * (a.ch === 'gt' ? 2.2 : a.ch === 'dk' ? 1.6 : 1.15); R(b.waist, AXIS_Z, 0.1 * u); R(b.spine01, AXIS_Z, 0.13 * u); R(b.spine02, AXIS_Z, 0.09 * u); R(b.head, AXIS_Z, -0.1 * u); }

  // aktif blok: kollar çapraz siper
  let w = P.guard.w;
  if (w > 0.01) {
    a.model.position.y -= 0.035 * w;
    R(b.spine01, AXIS_Z, -0.10 * w);
    R(b.spine02, AXIS_Z, -0.12 * w);
    R(b.head, AXIS_Z, -(a.ch === 'dk' ? 0.34 : 0.12) * w);
    R(fLeg.th, AXIS_Z, 0.24 * w); R(fLeg.ca, AXIS_Z, -0.36 * w);
    R(bLeg.th, AXIS_Z, -0.16 * w); R(bLeg.ca, AXIS_Z, -0.30 * w);
    // silahlıyken silah kolu çapraz siperle yüze çekilmez: yumruk göğüs önünde, dirsek dışa açık kalır
    const ga = armedPose(a, true), gA = ga && [ga.fwd, ga.out, ga.bend];
    const gL = gA && sf < 0 ? gA : [1.30, -0.62, 1.75];
    const gR = gA && sf > 0 ? gA : [1.12, -0.70, 1.95];
    R(lead.up, AXIS_Z, gL[0] * w); R(lead.up, AXIS_X, lead.out * gL[1] * w); R(lead.fo, AXIS_Z, gL[2] * w);
    R(rear.up, AXIS_Z, gR[0] * w); R(rear.up, AXIS_X, rear.out * gR[1] * w); R(rear.fo, AXIS_Z, gR[2] * w);
  }

  // tuzak hazırlığı: alçak, yaylanmış
  w = P.trapReady.w;
  if (w > 0.01) {
    a.model.position.y -= 0.06 * w;
    R(b.spine01, AXIS_Z, -0.22 * w);
    R(fLeg.th, AXIS_Z, 0.40 * w); R(fLeg.ca, AXIS_Z, -0.70 * w);
    R(bLeg.th, AXIS_Z, -0.05 * w); R(bLeg.ca, AXIS_Z, -0.60 * w);
    R(lead.up, AXIS_Z, 0.5 * w); R(lead.up, AXIS_X, lead.out * 0.55 * w);
    R(rear.up, AXIS_Z, 0.2 * w); R(rear.up, AXIS_X, rear.out * 0.65 * w);
  }

  // sersemleme / zincirlenme: diz çökme + titreme
  w = P.stunned.w;
  if (w > 0.01) {
    const tr = Math.sin(t * 57) * 0.035 + Math.sin(t * 41 + 1.3) * 0.02;
    a.model.position.y -= 0.15 * a.cfg.height * w;
    a.model.position.z += tr * 0.12 * w;
    R(fLeg.th, AXIS_Z, 0.85 * w); R(fLeg.ca, AXIS_Z, -1.45 * w);
    R(bLeg.th, AXIS_Z, 0.55 * w); R(bLeg.ca, AXIS_Z, -1.5 * w);
    R(b.spine01, AXIS_Z, (-0.32 + tr) * w);
    R(b.spine02, AXIS_Z, (-0.22 - tr) * w);
    R(b.head, AXIS_Z, -0.32 * w); R(b.head, AXIS_X, (0.15 + tr * 2) * w);
    R(lead.up, AXIS_Z, 0.30 * w); R(lead.up, AXIS_X, -lead.out * 0.12 * w); R(lead.fo, AXIS_Z, 0.5 * w);
    R(rear.up, AXIS_Z, 0.15 * w); R(rear.up, AXIS_X, -rear.out * 0.10 * w); R(rear.fo, AXIS_Z, 0.4 * w);
  }

  // zafer
  w = P.victory.w;
  if (w > 0.01) {
    const vt = (W3.sim - (a.victoryAt || 0)) / 1000;
    const pump = vt < 1.6 ? Math.abs(Math.sin(vt * 4.2)) * (1 - vt / 1.6) : 0;
    a.model.position.y += pump * 0.03 * w;
    R(b.spine01, AXIS_Z, 0.12 * w); R(b.spine02, AXIS_Z, 0.10 * w);
    R(b.head, AXIS_Z, (a.ch === 'kp' ? 0.38 : 0.2) * w);
    if (a.ch === 'dk') {
      R(lead.up, AXIS_Z, 1.1 * w); R(lead.up, AXIS_X, lead.out * 1.15 * w); R(lead.fo, AXIS_Z, 1.9 * w);
      R(rear.up, AXIS_Z, 1.0 * w); R(rear.up, AXIS_X, rear.out * 1.15 * w); R(rear.fo, AXIS_Z, 1.9 * w);
    } else {
      // kılıç varsa havaya kalkan kol her zaman kılıcı tutan sağ koldur
      const swR = swordOf(a) && sf > 0, hi = swR ? rear : lead, lo = swR ? lead : rear;
      R(hi.up, AXIS_Z, (2.6 + pump * 0.2) * w); R(hi.up, AXIS_X, hi.out * 0.2 * w); R(hi.fo, AXIS_Z, 0.35 * w);
      R(lo.up, AXIS_Z, 0.45 * w); R(lo.up, AXIS_X, lo.out * 0.55 * w); R(lo.fo, AXIS_Z, 1.5 * w);
    }
    R(fLeg.th, AXIS_Z, 0.18 * w); R(bLeg.th, AXIS_Z, -0.2 * w);
  }

  // yenilgi: diz çökmüş, yorgun
  w = P.defeat.w;
  if (w > 0.01) {
    const pant = Math.sin(t * 3.1) * 0.05;
    a.model.position.y -= 0.26 * a.cfg.height * w;
    R(fLeg.th, AXIS_Z, 1.30 * w); R(fLeg.ca, AXIS_Z, -1.40 * w);
    R(bLeg.th, AXIS_Z, -0.10 * w); R(bLeg.ca, AXIS_Z, -1.75 * w);
    R(b.spine01, AXIS_Z, (-0.45 - pant) * w); R(b.spine02, AXIS_Z, (-0.32 - pant) * w);
    R(b.head, AXIS_Z, -0.42 * w);
    R(lead.up, AXIS_Z, 0.65 * w); R(lead.fo, AXIS_Z, 0.55 * w);
    R(rear.up, AXIS_Z, 0.12 * w); R(rear.up, AXIS_X, rear.out * 0.12 * w); R(rear.fo, AXIS_Z, 0.25 * w);
  }

  // anticipation: saldırıdan önce geri gerilme
  w = P.windup.w;
  if (w > 0.01) {
    a.model.position.y -= 0.03 * w;
    R(b.spine01, AXIS_Y, -sf * 0.34 * w);
    R(b.spine01, AXIS_Z, 0.14 * w);
    R(lead.up, AXIS_Z, -0.55 * w); R(lead.up, AXIS_X, lead.out * 0.35 * w);
    R(lead.fo, AXIS_Z, 0.8 * w);
    R(fLeg.ca, AXIS_Z, -0.3 * w); R(bLeg.ca, AXIS_Z, -0.3 * w);
  }

  // darbe tepkisi (whiplash)
  w = P.hit.w;
  if (w > 0.01) {
    R(b.spine01, AXIS_Z, 0.30 * w); R(b.spine02, AXIS_Z, 0.18 * w);
    R(b.head, AXIS_Z, 0.32 * w); R(b.head, AXIS_X, 0.18 * w);
    R(lead.up, AXIS_X, lead.out * 0.45 * w); R(rear.up, AXIS_X, rear.out * 0.5 * w);
  }
}

/* ============================== kök hareketleri (eski birim, sim saati) ============================== */
function applyMotion(a, now) {
  if (!a.root) return;
  const dir = a.dir;
  if (!a.motion) {
    if (a.state === 'idle') {
      const t = now * 0.001 + a.phase;
      const breath = Math.sin(t * a.cfg.breath * 0.9);
      const shift = Math.sin(t * 1.12);
      a.root.position.set(shift * 0.012 * dir, 0, 0);
      a.root.rotation.set(0, a.baseYaw + shift * 0.055, breath * 0.014 * dir);
      a.root.scale.set(1 + breath * 0.01, 1 + breath * 0.012, 1 + breath * 0.008);
    }
    return;
  }
  const m = a.motion;
  const raw = (now - m.started) / m.durationMs;
  if (raw >= 1) {
    a.motion = null;
    resetRootTransform(a);
    if (m.returnToIdle) startIdle(a, 0.14);
    return;
  }
  const p = clamp(raw, 0, 1);
  const arc = Math.sin(Math.PI * p);
  if (m.kind === 'jump' || m.kind === 'evadeJump' || m.kind === 'approachJump') {
    const prep = p < 0.16 ? -0.055 * Math.sin((p / 0.16) * Math.PI) : 0;
    const airP = p < 0.14 ? 0 : Math.min(1, (p - 0.14) / 0.78);
    const airArc = Math.sin(Math.PI * airP);
    const land = p > 0.9 ? -0.032 * Math.sin(((p - 0.9) / 0.1) * Math.PI) : 0;
    const xShift = m.kind === 'evadeJump' ? -dir * 0.08 * airArc : m.kind === 'approachJump' ? dir * 0.07 * airArc : 0;
    const leanZ = m.kind === 'evadeJump' ? dir * 0.10 * airArc : -dir * 0.12 * airArc;
    a.root.position.set(xShift, prep + m.height * airArc + land, 0);
    a.root.rotation.set(0, a.baseYaw + (m.kind === 'approachJump' ? dir * 0.09 * airArc : 0), leanZ);
    a.root.scale.set(1, 1, 1);
  } else if (m.kind === 'leapStrike') {
    if (!m.slashed && p >= 0.42) {
      m.slashed = true;
      startClip(a, 'slash', { loop: false, speed: 2.15, fade: 0.06, startTime: 1.62 });
      spawnHandTrail(a, 340);
    }
    const airP = p < 0.12 ? 0 : Math.min(1, (p - 0.12) / 0.8);
    const airArc = Math.sin(Math.PI * airP);
    a.root.position.set(dir * 0.11 * airArc, m.height * airArc, 0);
    a.root.rotation.set(0, a.baseYaw + dir * 0.18 * airArc, -dir * 0.14 * airArc);
    a.root.scale.set(1, 1, 1);
  } else if (m.kind === 'duck' || m.kind === 'evadeDuck') {
    const d = p < 0.2 ? p / 0.2 : p < 0.75 ? 1 : (1 - p) / 0.25;
    const xOff = m.kind === 'evadeDuck' ? -dir * 0.08 * d : 0;
    a.root.position.set(xOff, -0.17 * d, 0);
    a.root.rotation.set(0, a.baseYaw - dir * 0.10 * d, -dir * 0.20 * d);
    a.root.scale.set(1 + 0.07 * d, 1 - 0.24 * d, 1 + 0.05 * d);
  } else if (m.kind === 'lowStrike') {
    const c = p < 0.22 ? p / 0.22 : p < 0.78 ? 1 : (1 - p) / 0.22;
    a.root.position.set(dir * 0.14 * Math.sin(Math.PI * p), -0.14 * c, 0);
    a.root.rotation.set(0, a.baseYaw + dir * 0.18 * c, -dir * 0.18 * c);
    a.root.scale.set(1 + 0.06 * c, 1 - 0.19 * c, 1);
  } else if (m.kind === 'shell') {
    const spinP = clamp((p - 0.14) / 0.74, 0, 1);
    const tuck = Math.sin(Math.PI * spinP);
    a.root.position.set(dir * 0.07 * arc, 0.26 * arc, 0);
    a.root.rotation.set(0, a.baseYaw + dir * 0.36 * tuck, -dir * spinP * Math.PI * 2);
    a.root.scale.set(1 - 0.14 * tuck, 1 - 0.18 * tuck, 1 - 0.10 * tuck);
  } else if (m.kind === 'shellSpin') {
    // gerçek kabuk topu: büzülür, gövde merkezi etrafında birkaç tur döner (ayak ekseninde değil)
    const tuck = p < 0.12 ? sstep(p / 0.12) : p > 0.88 ? sstep((1 - p) / 0.12) : 1;
    const phi = -dir * m.spins * Math.PI * 2 * eInOut(clamp((p - 0.06) / 0.86, 0, 1));
    const c = 0.4 * tuck, lift = m.height * Math.sin(Math.PI * p);
    a.root.position.set(c * Math.sin(phi), c - c * Math.cos(phi) + lift, 0);
    a.root.rotation.set(0, a.baseYaw + dir * 0.3 * tuck, phi);
    a.root.scale.set(1 - 0.16 * tuck, 1 - 0.22 * tuck, 1 - 0.12 * tuck);
  } else if (m.kind === 'groundPound') {
    // çömel → takla atarak yüksel → havada asılı kal → hızla çakıl → inişte ezil
    let y = 0, sy = 1, sx = 1, flip = 0, tuck = 0;
    if (p < 0.12) { const q = p / 0.12; y = -0.06 * sstep(q); sy = 1 - 0.16 * sstep(q); sx = 1 + 0.08 * sstep(q); }
    else if (p < 0.5) { const q = (p - 0.12) / 0.38; y = m.height * eOut(q); tuck = sstep(q * 2); flip = eInOut(q); }
    else if (p < 0.64) { y = m.height * (1 + 0.04 * Math.sin(((p - 0.5) / 0.14) * Math.PI)); tuck = 1; flip = 1; }
    else if (p < 0.78) { const q = (p - 0.64) / 0.14; y = m.height * (1 - eIn(q)); tuck = 1 - q; flip = 1; sy = 1 + 0.12 * q; sx = 1 - 0.06 * q; }
    else { const q = (p - 0.78) / 0.22; const k = Math.sin(Math.PI * Math.min(1, q * 1.6)) * (1 - q); sy = 1 - 0.28 * k; sx = 1 + 0.16 * k; y = -0.02 * k; }
    const phi = -dir * Math.PI * 2 * flip, c = 0.4 * tuck;
    a.root.position.set(c * Math.sin(phi), y + c - c * Math.cos(phi), 0);
    a.root.rotation.set(0, a.baseYaw, phi);
    a.root.scale.set(sx * (1 - 0.12 * tuck), sy * (1 - 0.16 * tuck), sx * (1 - 0.1 * tuck));
  } else if (m.kind === 'bite') {
    const snap = p < 0.26 ? -0.07 * (p / 0.26) : p < 0.65 ? 0.16 * Math.sin(((p - 0.26) / 0.39) * Math.PI) : 0;
    const yDip = p < 0.26 ? -0.10 * (p / 0.26) : 0.09 * Math.sin(Math.PI * Math.max(0, (p - 0.26) / 0.74));
    a.root.position.set(dir * snap, yDip, 0);
    a.root.rotation.set(0, a.baseYaw + dir * 0.24 * arc, -dir * 0.20 * arc);
    a.root.scale.set(1, 1, 1);
  } else if (m.kind === 'hit') {
    const recoil = p < 0.24 ? p / 0.24 : Math.max(0, 1 - (p - 0.24) / 0.76);
    a.root.position.set(-dir * 0.13 * recoil, 0.04 * Math.sin(Math.PI * p), 0);
    a.root.rotation.set(0, a.baseYaw - dir * 0.30 * recoil, dir * 0.25 * recoil);
    a.root.scale.set(1, 1, 1);
  } else if (m.kind === 'retreat') {
    a.root.position.set(-dir * 0.06 * arc, 0.18 * arc, 0);
    a.root.rotation.set(0, a.baseYaw - dir * 0.08 * arc, dir * 0.09 * arc);
    a.root.scale.set(1, 1, 1);
  } else if (m.kind === 'slash') {
    const twist = p < 0.22 ? -0.16 * (p / 0.22) : Math.sin(Math.PI * Math.min(1, (p - 0.22) / 0.78)) * 0.28;
    a.root.position.set(dir * 0.08 * arc, 0.05 * arc, 0);
    a.root.rotation.set(0, a.baseYaw + dir * twist, -dir * 0.11 * arc);
    a.root.scale.set(1, 1, 1);
  }
}

/* ============================== dünya yolculuğu (X/Y/Z, yay fiziği) ============================== */
function setTravel(a, kind, o) {
  a.tw = Object.assign({ kind, t0: W3.sim, from: a.travel.x, fromY: a.travel.y }, o);
}

function updateTravel(a) {
  const T = a.travel, tw = a.tw, U = W3.rest.U, dir = a.dir;
  T.sx = T.sy = 1;
  T.z = damp(T.z, T.zTo, 9, 1 / 60);
  if (!tw) {
    T.x = Math.abs(T.x) < 1e-4 ? 0 : T.x;
    T.y = 0;
    T.s = damp(T.s, 1, 18, 1 / 60);
    return;
  }
  const p = clamp((W3.sim - tw.t0) / tw.ms, 0, 1);
  if (tw.kind === 'lunge') {
    const prep = tw.prep, back = -dir * 0.11 * U * tw.prepAmt, over = dir * 0.07 * U;
    if (p < prep) {
      const q = p / prep;
      T.x = tw.from + back * eOut(q);
      T.sy = 1 - 0.07 * sstep(q); T.sx = 1 + 0.05 * sstep(q);
    } else if (p < 0.86) {
      const q = (p - prep) / (0.86 - prep);
      T.x = lerp(tw.from + back, tw.to + over, 1 - Math.pow(1 - q, 2.4));
      T.sy = 1 + 0.06 * Math.sin(Math.PI * q); T.sx = 1 - 0.04 * Math.sin(Math.PI * q);
    } else {
      const q = (p - 0.86) / 0.14;
      T.x = lerp(tw.to + over, tw.to, eOut(q));
      T.sy = 1 - 0.06 * Math.sin(Math.PI * q); T.sx = 1 + 0.04 * Math.sin(Math.PI * q);
    }
    T.y = 0;
    T.zTo = tw.z || 0;
  } else if (tw.kind === 'strike') {
    // geri yaylan → öne derin hamle (temasa doğru hızlanır) → darbede kal
    const b = tw.from - dir * tw.back;
    if (p < 0.4) { const q = eOut(p / 0.4); T.x = lerp(tw.from, b, q); T.sy = 1 - 0.06 * q; T.sx = 1 + 0.04 * q; T.y = 0; }
    else { const q = (p - 0.4) / 0.6; T.x = lerp(b, tw.to, Math.pow(q, 1.55)); T.y = tw.hop * Math.sin(Math.PI * Math.min(1, q * 1.08)); T.sy = 1 + 0.05 * Math.sin(Math.PI * q); T.sx = 1 - 0.03 * Math.sin(Math.PI * q); }
    T.zTo = tw.z || 0;
    if (p >= 1) { T.x = tw.to; T.y = 0; if (W3.sim - tw.t0 > tw.ms + tw.hold) { a.tw = null; if (tw.home) setTravel(a, 'retreat', { ms: 360, hop: 0.05 * a.worldH }); } return; }
  } else if (tw.kind === 'knock') {
    T.zTo = 0;
    const peak = tw.from - dir * tw.push;
    if (p < 0.18) {
      const q = eOut(p / 0.18);
      T.x = lerp(tw.from, peak, q);
      T.y = tw.lift * Math.sin(Math.PI * 0.5 * q);
    } else {
      const q = (p - 0.18) / 0.82;
      T.x = lerp(peak, 0, eBack(Math.min(1, q * 1.08)));
      T.y = tw.lift * Math.max(0, Math.cos(Math.PI * 0.5 * Math.min(1, q * 1.9)));
      if (q > 0.45 && q < 0.75) { const s = Math.sin(Math.PI * (q - 0.45) / 0.3); T.sy = 1 - 0.08 * s; T.sx = 1 + 0.05 * s; }
    }
  } else if (tw.kind === 'retreat') {
    T.zTo = 0;
    T.x = lerp(tw.from, 0, eInOut(p));
    T.y = tw.hop * Math.sin(Math.PI * p);
    if (p > 0.82) { const s = Math.sin(Math.PI * (p - 0.82) / 0.18); T.sy = 1 - 0.07 * s; T.sx = 1 + 0.05 * s; }
  } else if (tw.kind === 'home') {
    T.zTo = 0;
    T.x = lerp(tw.from, 0, eOut(p));
    T.y = lerp(tw.fromY, 0, eOut(p));
  } else if (tw.kind === 'step') {
    T.x = tw.from + tw.dx * Math.sin(Math.PI * p);
  } else if (tw.kind === 'teleport') {
    if (p < 0.45) { T.x = tw.from; T.s = Math.max(0.02, 1 - eIn(p / 0.45)); T.sy = 1 + 0.5 * (1 - T.s); }
    else {
      if (!tw.moved) { tw.moved = true; T.x = tw.to; smokePuff(a, tw.color2); }
      T.x = tw.to; T.s = Math.max(0.02, eBack((p - 0.45) / 0.55));
    }
  }
  if (p >= 1) {
    if (tw.kind === 'lunge') T.x = tw.to;
    else if (tw.kind === 'teleport') { T.x = tw.to; T.s = 1; }
    else if (tw.kind === 'step') T.x = tw.from;
    else T.x = 0;
    T.y = 0;
    a.tw = null;
  }
}

/* ============================== kamera yönetmeni ============================== */
function cameraFocus(pt, amt = 0.3, ms = 900, inMs = 160) {
  const C = W3.cam;
  C.pt.copy(pt);
  C.amtTarget = clamp(amt, 0, 0.6);
  C.t0 = performance.now();
  C.inMs = inMs;
  C.hold = Math.max(0, ms - inMs - 450);
  C.outMs = 450;
  C.active = true;
  C.startAmt = C.amt;
}

function addTrauma(amount, dirX = 0) {
  const C = W3.cam;
  C.trauma = clamp(C.trauma + amount * (REDUCED ? 0.35 : 1), 0, 1);
  if (dirX) C.tdir = Math.sign(dirX);
}

// kadraj koruması: ayaklar ve silah uçları ekranda kalacak en büyük yakınlaştırmayı bulur (gerekirse kamera biraz geri çekilir)
const _gp = Array.from({ length: 12 }, () => new THREE.Vector3()), _gq = new THREE.Vector3(), _gt = new THREE.Vector3();
function guardPoints() {
  let n = 0; const R = W3.rest;
  for (const s of ['p', 'e']) {
    const a = W3.actors[s]; if (!a || !a.worldH) continue;
    const x = feetX(a) + a.travel.x, z = a.travel.z, e = ((0.3 + 0.2 * a.pose.hit.w) * R.wpx) / R.k;
    _gp[n++].set(x - e, 0, z); _gp[n++].set(x + e, 0, z); _gp[n++].set(x, a.worldH + a.travel.y, z);
    const S = swordOf(a);
    if (S && S.tip) { try { bladePoint(a, S.tip, _gp[n++]); } catch (_) { n--; } }
  }
  return n;
}
function fitsAt(amt, n) {
  const R = W3.rest, C = W3.cam, cam = W3.camera;
  _gt.copy(R.target).lerp(_gq.copy(C.pt), Math.max(0, amt) * 0.5);
  cam.position.copy(_gt).addScaledVector(R.dir, R.dist * (1 - amt * 0.42));
  cam.lookAt(_gt); cam.updateMatrixWorld();
  const m = 1 - 14 / R.W;
  for (let i = 0; i < n; i++) if (Math.abs(_gq.copy(_gp[i]).project(cam).x) > m) return false;
  return true;
}
const PULL = 0.26; // kamera en fazla bu kadar geri çekilir
function frameLimit() {
  const n = guardPoints();
  if (!n) return 0.6;
  let lo = -PULL, hi = Math.max(0, W3.cam.amt);
  if (fitsAt(hi, n)) return 0.6;
  for (let i = 0; i < 6; i++) { const mid = (lo + hi) / 2; if (fitsAt(mid, n)) lo = mid; else hi = mid; }
  return lo;
}
function updateCamera(dt, nowReal) {
  const R = W3.rest, C = W3.cam, cam = W3.camera;
  if (C.active) {
    const e = nowReal - C.t0;
    if (e < C.inMs) C.amt = lerp(C.startAmt, C.amtTarget, eOut(e / C.inMs));
    else if (e < C.inMs + C.hold) C.amt = C.amtTarget;
    else if (e < C.inMs + C.hold + C.outMs) C.amt = lerp(C.amtTarget, 0, eInOut((e - C.inMs - C.hold) / C.outMs));
    else { C.amt = 0; C.active = false; }
  }
  const t = nowReal / 1000;
  const want = frameLimit();
  C.lim = damp(C.lim ?? 0.6, want, want < (C.lim ?? 0.6) ? 16 : 3, dt);
  const amt = Math.min(C.amt, C.lim);
  const tgt = _v1.copy(R.target).lerp(_v2.copy(C.pt), Math.max(0, amt) * 0.5);
  const dist = R.dist * (1 - amt * 0.42);
  const pos = _v3.copy(tgt).addScaledVector(R.dir, dist);
  const sway = REDUCED ? 0.3 : 1;
  pos.x += Math.sin(t * 0.23) * 0.012 * R.dist * sway;
  pos.y += Math.sin(t * 0.37 + 1.1) * 0.006 * R.dist * sway;
  tgt.x += Math.sin(t * 0.19 + 0.5) * 0.004 * R.dist * sway;
  // yönlü travma sarsıntısı
  C.trauma = Math.max(0, C.trauma - dt * 1.7);
  const s = C.trauma * C.trauma;
  let roll = 0;
  if (s > 1e-4) {
    const n1 = noise(t * 21, 1.3), n2 = noise(t * 23, 4.1), n3 = noise(t * 19, 7.7);
    const amp = 0.022 * R.dist * s;
    pos.x += (C.tdir * 0.55 * Math.abs(n1) + n1 * 0.6) * amp;
    pos.y += n2 * amp * 0.6;
    tgt.x += C.tdir * 0.4 * Math.abs(n3) * amp;
    roll = n3 * 0.035 * s;
  }
  // ?geardbg: eşya oturtma kontrolü için karakterin göğsü etrafında yörünge kamera (W3.dbgCam = {side, az, el, dist, yf})
  const O = W3.dbgCam;
  if (O && W3.actors[O.side]) { const Ac = W3.actors[O.side], Dd = O.dist * (Ac.worldH || 1); chestOf(Ac, O.yf ?? 0.6, tgt); pos.set(tgt.x + Math.sin(O.az) * Math.cos(O.el) * Dd, tgt.y + Math.sin(O.el) * Dd, tgt.z + Math.cos(O.az) * Math.cos(O.el) * Dd); roll = 0; }
  cam.position.copy(pos);
  cam.lookAt(tgt);
  if (roll) cam.rotateZ(roll);
  cam.updateMatrixWorld();
}

/* ============================== VFX ============================== */
function chestOf(a, yf = 0.55, out = new THREE.Vector3()) {
  return out.set(a.anchor.position.x, a.anchor.position.y + (a.root.position.y * a.baseScale) + a.worldH * yf, a.anchor.position.z + 0.05 * W3.rest.U);
}

function camBasis() {
  const cam = W3.camera;
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(cam.quaternion);
  return { right, up, fwd };
}

// kameraya dönük düzlemde kavisli yay noktaları
function arcPoints(center, rx, ry, a0, a1, bulge, mirror, basis, n = 36) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), ang = lerp(a0, a1, u);
    const p = center.clone()
      .addScaledVector(basis.right, Math.cos(ang) * rx * mirror)
      .addScaledVector(basis.up, Math.sin(ang) * ry)
      .addScaledVector(basis.fwd, Math.sin(Math.PI * u) * bulge);
    pts.push(p);
  }
  return pts;
}

function spawnArc(pts, { colA, colB, width, stripes = 0, sweepMs = 150, fadeMs = 380, delay = 0, bright = 1.6, tail = 0.55 }) {
  const fx = W3.fx;
  const rb = fx.ribbons.get();
  const cam = W3.camera;
  rb.build(pts, u => width * (0.35 + 0.65 * Math.sin(Math.PI * clamp(u, 0, 1))), cam.position);
  const U = rb.mat.uniforms;
  U.uColA.value.copy(toColor(colA)); U.uColB.value.copy(toColor(colB));
  U.uStripes.value = stripes; U.uBright.value = bright; U.uTrail.value = 0; U.uTail.value = tail;
  U.uProg.value = 0; U.uFade.value = 1;
  rb.mesh.visible = false;
  const total = delay + sweepMs + fadeMs;
  fx.add({
    t0: W3.sim, ms: total,
    update(p, now) {
      const e = now - this.t0;
      if (e < delay) { rb.mesh.visible = false; return true; }
      rb.mesh.visible = true;
      const s = (e - delay) / sweepMs;
      U.uProg.value = Math.min(1 + tail, eOut(Math.min(1, s)) * (1 + tail));
      U.uFade.value = e < delay + sweepMs ? 1 : 1 - eIn((e - delay - sweepMs) / fadeMs);
      return true;
    },
    end() { rb.mesh.visible = false; fx.ribbons.put(rb); }
  });
}

function spawnHandTrail(a, ms = 360, key = 'trail') {
  const fx = W3.fx;
  if (!fx || !a.bones) return;
  if (key === 'trail') W3.trailGlow = (W3.sim || 0) + ms + 60;
  if (key === 'trail' && swordOf(a) && swordOf(a).trail2) spawnHandTrail(a, ms, 'trail2'); // çift uçlu silah: iki iz
  const tc = (a.flail && a.flail.st.trail) ? { ...a.cfg.trail, ...a.flail.st.trail } : a.cfg.trail;
  const { lead, rear } = limbs(a);
  const bone = (tc.hand === 'rear' ? rear.ha : lead.ha) || (tc.hand === 'rear' ? rear.fo : lead.fo);
  if (!bone) return;
  const rb = fx.ribbons.get();
  const U = rb.mat.uniforms;
  U.uColA.value.set(tc.a); U.uColB.value.set(tc.b);
  U.uStripes.value = tc.stripes; U.uBright.value = 1.9; U.uTrail.value = 1; U.uTail.value = 1; U.uProg.value = 1; U.uFade.value = 1;
  const hist = [], blade = swordOf(a) ? [] : null;
  if (blade) U.uStripes.value = 0; // kılıçta pençe çizgileri yerine tek, geniş bıçak izi
  const tr = { done: false };
  a.trails.push(tr);
  const width = tc.width * W3.rest.U * 0.5;
  fx.add({
    t0: W3.sim, ms: ms + 220,
    update(p, now) {
      if (tr.done) return false;
      const e = now - this.t0;
      if (blade) {
        const S = swordOf(a);
        if (!S || !S[key]) return false;
        if (e < ms) {
          const lo = bladePoint(a, S[key][0], new THREE.Vector3()), hi = bladePoint(a, S[key][1], new THREE.Vector3());
          lo.z += 0.02 * W3.rest.U; hi.z += 0.02 * W3.rest.U;
          const last = blade[blade.length - 1];
          if (!last || last.hi.distanceToSquared(hi) > 1e-5) blade.push({ lo, hi });
          if (blade.length > 18) blade.shift();
        } else if (blade.length > 3) blade.shift();
        if (blade.length >= 3) { rb.buildBlade(blade); rb.mesh.visible = true; }
        U.uFade.value = e < ms ? 1 : 1 - (e - ms) / 220;
        return true;
      }
      if (e < ms) {
        const wp = bone.getWorldPosition(new THREE.Vector3());
        wp.z += 0.04 * W3.rest.U;
        hist.push(wp);
        if (hist.length > 18) hist.shift();
      } else if (hist.length > 2) hist.shift();
      if (hist.length >= 3) {
        rb.build(hist, u => width * (0.2 + 0.8 * u), W3.camera.position);
        rb.mesh.visible = true;
      }
      U.uFade.value = e < ms ? 1 : 1 - (e - ms) / 220;
      return true;
    },
    end() {
      rb.mesh.visible = false; fx.ribbons.put(rb);
      const i = a.trails.indexOf(tr); if (i >= 0) a.trails.splice(i, 1);
    }
  });
}

function spawnRing(pos, color, { r0 = 0.1, r1 = 0.9, size = 1, ms = 520, ground = false, width = 0.09, alpha = 0.75, delay = 0 } = {}) {
  const fx = W3.fx, m = fx.rings.get();
  const U = m.material.uniforms, sz = size * W3.rest.U * 0.55;
  U.uCol.value.copy(toColor(color)); U.uW.value = width;
  m.position.copy(pos);
  m.scale.set(sz, sz, sz);
  m.visible = false;
  fx.add({
    t0: W3.sim, ms: ms + delay,
    update(p, now) {
      const e = now - this.t0 - delay;
      if (e < 0) return true;
      const q = e / ms;
      m.visible = true;
      if (ground) m.quaternion.setFromAxisAngle(AXIS_X, -Math.PI / 2);
      else m.quaternion.copy(W3.camera.quaternion);
      U.uR.value = lerp(r0, r1, eOut(q));
      U.uA.value = alpha * (1 - eIn(q));
      return true;
    },
    end() { m.visible = false; fx.rings.put(m); }
  });
}

function spawnFlash(pos, color, size = 0.9, ms = 220, alpha = 1) {
  const fx = W3.fx, m = fx.flashes.get();
  const U = m.material.uniforms, sz = size * W3.rest.U;
  U.uCol.value.copy(toColor(color));
  m.position.copy(pos);
  m.visible = true;
  fx.add({
    t0: W3.sim, ms,
    update(p) {
      m.quaternion.copy(W3.camera.quaternion);
      const s = sz * (0.6 + 0.6 * eOut(p));
      m.scale.set(s * 1.6, s, s);
      U.uA.value = alpha * (1 - eIn(p));
      return true;
    },
    end() { m.visible = false; fx.flashes.put(m); }
  });
}

function smokePuff(a, color = '#5a3d99', n = 16) {
  const fx = W3.fx, U = W3.rest.U;
  const c = toColor(color);
  const base = chestOf(a, 0.35, new THREE.Vector3());
  for (let i = 0; i < n; i++) {
    _v1.set(base.x + (Math.random() - 0.5) * 0.5 * U, Math.random() * a.worldH * 0.8, base.z + (Math.random() - 0.5) * 0.3 * U);
    _v2.set((Math.random() - 0.5) * 1.4, Math.random() * 0.9, (Math.random() - 0.5) * 0.6).multiplyScalar(U);
    fx.smoke.emit(_v1, _v2, 0.55 + Math.random() * 0.4, (0.16 + Math.random() * 0.14) * U, c, 0.85);
  }
  for (let i = 0; i < n; i++) {
    _v1.set(base.x + (Math.random() - 0.5) * 0.4 * U, Math.random() * a.worldH * 0.9, base.z);
    _v2.set((Math.random() - 0.5) * 1.2, 0.4 + Math.random(), (Math.random() - 0.5) * 0.5).multiplyScalar(U);
    fx.embers.emit(_v1, _v2, 0.5 + Math.random() * 0.4, 0.03 * U, _c1.set(0xb48cff));
  }
}

function vfxClaw(target, from) {
  const a = W3.actors[target], att = W3.actors[from];
  if (!a) return false;
  const b = camBasis(), U = W3.rest.U;
  const c = chestOf(a, 0.56, new THREE.Vector3());
  const mirror = from === 'p' ? 1 : -1;
  const cfg = (att && att.cfg.trail) || CHAR_CONFIG.kp.trail;
  const H = a.worldH;
  // üç paralel pençe izi, çapraz ve hafif kameraya kabarık
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * 0.11 * H;
    const center = c.clone().addScaledVector(b.right, (-0.38 * H + off * 0.6) * mirror).addScaledVector(b.up, 0.42 * H + off);
    const pts = arcPoints(center, 0.62 * H, 0.78 * H, -0.08, -1.18, 0.12 * H, mirror, b);
    spawnArc(pts, { colA: cfg.a, colB: cfg.b, width: (i === 1 ? 0.034 : 0.026) * H, sweepMs: 120, fadeMs: 420, delay: i * 26, bright: 2 });
  }
  W3.fx.burstSparks(c, cfg.b, 16, 3, 1, 0.4);
  spawnFlash(c, cfg.b, 0.42, 180, 0.55);
  W3.fx.lightFlash(c, toColor(cfg.b), 40);
  void U;
  return true;
}

// silahın gövdeye değdiği noktada: çelik kıvılcımı, kısa parlama, darbe halkası, zırhtan kopan parçalar
function vfxContact(side, o = {}) {
  const a = W3.actors[side], K = W3.contact, fx = W3.fx; if (!a) return false;
  const U = W3.rest.U, big = o.big ?? 1, col = toColor(o.color || '#ffb347'), hot = new THREE.Color(0xfff0c8);
  const p = K && K.side !== side && W3.sim - K.at < 500 ? K.pt.clone() : chestOf(a, 0.6, new THREE.Vector3());
  const d = -a.dir; p.z += 0.05 * U;
  spawnFlash(p, hot, 0.16 * big, 120, 0.75);
  spawnRing(p, hot, { r0: 0.06, r1: 0.9, size: 0.7 * big, ms: 220, width: 0.09, alpha: 0.6 });
  spawnRing(p, col, { r0: 0.05, r1: 1.05, size: 1.05 * big, ms: 340, width: 0.05, delay: 40, alpha: 0.55 });
  fx.burstSparks(p, hot, Math.round(14 * big), 3.2, 1, 0.5);
  for (let i = 0; i < 26 * big; i++) { // vuruş yönünde yelpaze
    const th = (Math.random() - 0.4) * 1.9, v = (2.4 + Math.random() * 3.6) * U;
    fx.sparks.emit(p, _v2.set(d * Math.cos(th) * v, Math.sin(th) * v, (Math.random() - 0.3) * 0.6 * v), 0.3 + Math.random() * 0.4, (0.013 + Math.random() * 0.013) * U, i % 3 ? col : hot);
  }
  for (let i = 0; i < 9 * big; i++) fx.embers.emit(p, _v2.set(d * (0.5 + Math.random() * 1.5), 0.8 + Math.random() * 1.5, (Math.random() - 0.5)).multiplyScalar(U), 0.5 + Math.random() * 0.4, (0.035 + Math.random() * 0.03) * U, i % 2 ? col : hot);
  fx.lightFlash(p, col, 18 * big, 220);
  a.flash = Math.max(a.flash, 0.34); a.flashCol.set(0xfff0d8);
  return true;
}
function vfxSlash(target, colA = 0xfff2c4, colB = 0xffa640, n = 3) {
  const a = W3.actors[target];
  if (!a) return false;
  const b = camBasis(), H = a.worldH;
  const c = chestOf(a, 0.55, new THREE.Vector3());
  const mirror = target === 'e' ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * 0.12 * H;
    const center = c.clone().addScaledVector(b.right, (-0.55 * H + off) * mirror).addScaledVector(b.up, 0.1 * H - off * 0.5);
    const pts = arcPoints(center, 0.62 * H, 0.62 * H, 1.15, -0.75, 0.1 * H, mirror, b);
    spawnArc(pts, { colA, colB, width: 0.022 * H, sweepMs: 140, fadeMs: 360, delay: i * 30, bright: 1.6 });
  }
  return true;
}

function vfxX(target, color) {
  const a = W3.actors[target];
  if (!a) return false;
  const b = camBasis(), H = a.worldH;
  const c = chestOf(a, 0.55, new THREE.Vector3());
  const col = toColor(color || '#b48cff');
  const p1 = [c.clone().addScaledVector(b.right, -0.36 * H).addScaledVector(b.up, 0.34 * H), c.clone().addScaledVector(b.fwd, 0.08 * H), c.clone().addScaledVector(b.right, 0.36 * H).addScaledVector(b.up, -0.34 * H)];
  const p2 = [c.clone().addScaledVector(b.right, 0.36 * H).addScaledVector(b.up, 0.34 * H), c.clone().addScaledVector(b.fwd, 0.08 * H), c.clone().addScaledVector(b.right, -0.36 * H).addScaledVector(b.up, -0.34 * H)];
  const smooth = pts => new THREE.CatmullRomCurve3(pts).getPoints(24);
  spawnArc(smooth(p1), { colA: 0xf6f0ff, colB: col, width: 0.03 * H, sweepMs: 110, fadeMs: 420 });
  spawnArc(smooth(p2), { colA: 0xf6f0ff, colB: col, width: 0.03 * H, sweepMs: 110, fadeMs: 420, delay: 70 });
  W3.fx.burstSparks(c, col, 14, 2.8);
  return true;
}

function vfxBite(target, from) {
  const a = W3.actors[target], att = W3.actors[from];
  if (!a) return false;
  const b = camBasis(), H = a.worldH;
  const c = chestOf(a, 0.62, new THREE.Vector3());
  const cfg = (att && att.ch === 'gt' ? att.cfg.trail : CHAR_CONFIG.gt.trail);
  // üst ve alt çene yayları birbirine kapanır
  const up = arcPoints(c.clone().addScaledVector(b.up, 0.28 * H), 0.32 * H, 0.22 * H, Math.PI * 1.05, Math.PI * 1.95, 0.08 * H, 1, b);
  const lo = arcPoints(c.clone().addScaledVector(b.up, -0.28 * H), 0.32 * H, 0.22 * H, Math.PI * 0.95, Math.PI * 0.05, 0.08 * H, 1, b);
  spawnArc(up, { colA: cfg.a, colB: cfg.b, width: 0.03 * H, sweepMs: 120, fadeMs: 420, bright: 2 });
  spawnArc(lo, { colA: cfg.a, colB: cfg.b, width: 0.03 * H, sweepMs: 120, fadeMs: 420, delay: 40, bright: 2 });
  W3.fx.burstSparks(c, cfg.b, 14, 2.6);
  spawnFlash(c, cfg.b, 0.4, 180, 0.55);
  return true;
}

function vfxShellHit(target) {
  const a = W3.actors[target];
  if (!a) return false;
  const c = chestOf(a, 0.5, new THREE.Vector3());
  const col = toColor('#8fd18a');
  spawnRing(c, col, { r0: 0.08, r1: 0.95, size: 1.5, ms: 520, width: 0.07 });
  spawnRing(c, 0xeaffd8, { r0: 0.05, r1: 0.7, size: 1.1, ms: 380, width: 0.05, delay: 60 });
  spawnRing(new THREE.Vector3(a.anchor.position.x, 0.02 * W3.rest.U, 0), col, { r0: 0.1, r1: 0.95, size: 2.2, ms: 620, ground: true, width: 0.06 });
  W3.fx.burstSparks(c, col, 22, 3.6, 1.2, 0.2);
  spawnFlash(c, col, 0.5, 200, 0.6);
  W3.fx.lightFlash(c, col, 45);
  return true;
}

function vfxShield(side, color = '#45b8ff', ms = 1150) {
  const a = W3.actors[side];
  if (!a) return false;
  const fx = W3.fx, m = fx.shields.get(), U = m.material.uniforms;
  const col = toColor(color);
  U.uCol.value.copy(col);
  U.uHit0.value.set(0, 0.1, 1, -1);
  U.uHit1.value.set(0.25, 0.35, 1, -1);
  m.visible = true;
  const H = a.worldH;
  const opp = W3.actors[side === 'p' ? 'e' : 'p'];
  const hits = [Math.min(ms * 0.32, 360), Math.min(ms * 0.62, 700)];
  fx.add({
    t0: W3.sim, ms,
    update(p, now) {
      const e = now - this.t0;
      const c = chestOf(a, 0.5, _v1);
      m.position.copy(c).add(_v2.set(a.dir * 0.06 * H, 0.02 * H, 0.04 * H));
      const lookPt = opp ? chestOf(opp, 0.5, _v3) : _v3.set(c.x + a.dir, c.y, 0);
      lookPt.z += 1.4 * H;
      m.lookAt(lookPt);
      const grow = eBack(Math.min(1, e / 260));
      const R = 0.4 * H * grow;
      m.scale.set(R * 0.92, R * 1.22, R * 0.92);
      U.uFade.value = e < 200 ? e / 200 : 1 - eIn(Math.max(0, (p - 0.72) / 0.28));
      U.uTime.value = now / 1000;
      if (e > hits[0]) U.uHit0.value.w = (e - hits[0]) / 1000;
      if (e > hits[1]) U.uHit1.value.w = (e - hits[1]) / 1000;
      return true;
    },
    end() { m.visible = false; fx.shields.put(m); }
  });
  W3.fx.lightFlash(chestOf(a, 0.5, new THREE.Vector3()), col, 22, 420);
  return true;
}

function vfxRune(side, color = '#b47bff', dim = false) {
  const a = W3.actors[side];
  if (!a) return false;
  const fx = W3.fx, H = a.worldH, U = W3.rest.U;
  const col = toColor(color);
  const R0 = 0.42 * H;
  const rings = [0, 1, 2].map(i => {
    const m = fx.runes.get();
    m.material.uniforms.uCol.value.copy(i === 1 ? toColor(0xffb347) : col);
    m.material.uniforms.uInner.value = i === 0 ? 0.35 : 0.0;
    m.visible = false;
    return m;
  });
  const pillar = dim ? null : fx.pillars.get();
  if (pillar) { pillar.material.uniforms.uCol.value.copy(col); pillar.visible = false; }
  const heights = [0.02, 0.32, 0.62];
  const total = dim ? 900 : 1450;
  const x = a.anchor.position.x;
  fx.add({
    t0: W3.sim, ms: total,
    update(p, now) {
      const e = now - this.t0;
      rings.forEach((m, i) => {
        const d = i * 90, q = clamp((e - d) / 420, 0, 1);
        m.visible = e > d;
        const ax = a.anchor.position.x;
        m.position.set(dim ? x : ax, (0.006 + heights[i] * H * eOut(q) * (dim ? 0.2 : 1)) * 1, 0);
        const s = R0 * (i === 0 ? 1.15 : 1 - i * 0.12) * eBack(q);
        m.scale.setScalar(Math.max(0.001, s));
        m.material.uniforms.uRot.value = (i % 2 ? -1 : 1) * now * 0.0035 * (1 + i * 0.4);
        m.material.uniforms.uA.value = (dim ? 0.38 : 0.7) * (1 - eIn(Math.max(0, (p - 0.6) / 0.4)));
      });
      if (pillar) {
        const q = clamp(e / 260, 0, 1);
        pillar.visible = true;
        pillar.position.set(a.anchor.position.x, H * 0.55, 0);
        pillar.scale.set(R0 * 0.7, H * 1.1 * eOut(q), R0 * 0.7);
        pillar.material.uniforms.uA.value = 0.3 * eOut(q) * (1 - eIn(Math.max(0, (p - 0.35) / 0.55)));
        pillar.material.uniforms.uTime.value = now / 1000;
      }
      return true;
    },
    end() {
      rings.forEach(m => { m.visible = false; fx.runes.put(m); });
      if (pillar) { pillar.visible = false; fx.pillars.put(pillar); }
    }
  });
  if (!dim) {
    const base = new THREE.Vector3(a.anchor.position.x, 0.05 * U, 0);
    for (let i = 0; i < 26; i++) {
      const ang = Math.random() * Math.PI * 2, r = R0 * (0.6 + Math.random() * 0.4);
      _v1.set(base.x + Math.cos(ang) * r, base.y, Math.sin(ang) * r * 0.6);
      _v2.set(-Math.cos(ang) * 0.3, 1.6 + Math.random() * 1.6, -Math.sin(ang) * 0.2).multiplyScalar(U);
      fx.embers.emit(_v1, _v2, 0.6 + Math.random() * 0.4, 0.035 * U, i % 3 ? col : _c1.set(0xffb347));
    }
    fx.lightFlash(base.clone().setY(0.3 * H), col, 18, 500);
  }
  return true;
}

function chainGeometries(H) {
  const key = H.toFixed(3);
  if (W3.chainGeo && W3.chainGeo.key === key) return W3.chainGeo.list;
  if (W3.chainGeo) W3.chainGeo.list.forEach(g => g.dispose());
  const list = [];
  for (let i = 0; i < 3; i++) {
    const pts = [];
    const turns = 1.35, ph = i * 2.1, y0 = (0.18 + i * 0.2) * H, y1 = y0 + 0.36 * H;
    for (let s = 0; s <= 40; s++) {
      const u = s / 40, ang = ph + u * turns * Math.PI * 2;
      const rr = 0.34 * H * (1 - 0.1 * Math.sin(Math.PI * u));
      pts.push(new THREE.Vector3(Math.cos(ang) * rr, lerp(y0, y1, u), Math.sin(ang) * rr * 0.75));
    }
    // yerden yükselen başlangıç
    pts.unshift(new THREE.Vector3(Math.cos(ph) * 0.5 * H, 0, Math.sin(ph) * 0.4 * H));
    list.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.016 * H, 6, false));
  }
  W3.chainGeo = { key, list };
  return list;
}

function vfxChains(side, color = '#b48cff', ms = 1500) {
  const a = W3.actors[side];
  if (!a) return false;
  const fx = W3.fx, H = a.worldH;
  const geos = chainGeometries(H);
  let set = fx.chainSets.get(side);
  if (!set) {
    set = { group: new THREE.Group(), meshes: [0, 1, 2].map(() => {
      const m = new THREE.Mesh(geos[0], chainMaterial());
      m.frustumCulled = false; m.renderOrder = 23; m.layers.enable(BLOOM_LAYER);
      return m;
    }), busy: false };
    set.meshes.forEach(m => set.group.add(m));
    fx.root.add(set.group);
    fx.chainSets.set(side, set);
  }
  set.meshes.forEach((m, i) => { m.geometry = geos[i]; m.material.uniforms.uCol.value.copy(toColor(color)); m.material.uniforms.uProg.value = 0; });
  set.group.visible = true;
  set.token = (set.token || 0) + 1;
  const token = set.token;
  fx.add({
    t0: W3.sim, ms,
    update(p, now) {
      if (set.token !== token) return false;
      const e = now - this.t0;
      set.group.position.set(a.anchor.position.x, a.anchor.position.y, 0);
      const squeeze = 1.18 - 0.28 * eOut(clamp((e - 260) / 400, 0, 1));
      set.group.scale.set(squeeze, 1, squeeze);
      set.group.rotation.y = Math.sin(now * 0.004) * 0.15;
      set.meshes.forEach((m, i) => {
        const u = m.material.uniforms;
        u.uProg.value = eOut(clamp((e - i * 60) / 320, 0, 1));
        u.uA.value = 0.72 * (1 - eIn(Math.max(0, (p - 0.6) / 0.4))) * (0.85 + 0.15 * Math.sin(now * 0.03 + i));
      });
      return true;
    },
    end() { if (set.token === token) set.group.visible = false; }
  });
  return true;
}

function vfxOrb(from, to, color = '#45b8ff', ms = 330) {
  const a = W3.actors[from], b = W3.actors[to];
  if (!a || !b) return false;
  const fx = W3.fx, m = fx.orbs.get(), U = W3.rest.U;
  const col = toColor(color);
  m.material.uniforms.uCol.value.copy(col);
  m.visible = true;
  const H = a.worldH;
  let last = 0;
  fx.add({
    t0: W3.sim, ms,
    update(p, now) {
      const s = chestOf(a, 0.5, _v1), e = chestOf(b, 0.5, _v2);
      const q = eIn(p) * 0.35 + p * 0.65;
      m.position.lerpVectors(s, e, q);
      m.position.y += Math.sin(Math.PI * q) * 0.18 * H;
      m.position.z += Math.sin(Math.PI * q) * 0.12 * H;
      const r = 0.09 * H * (1 + 0.15 * Math.sin(now * 0.05));
      m.scale.setScalar(r);
      m.material.uniforms.uTime.value = now / 1000;
      m.material.uniforms.uA.value = Math.min(1, p * 6);
      if (now - last > 16) {
        last = now;
        for (let i = 0; i < 3; i++) {
          _v3.set((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4).multiplyScalar(U);
          fx.embers.emit(m.position, _v3, 0.35, 0.05 * U * (0.6 + Math.random()), col);
        }
      }
      return true;
    },
    end() {
      m.visible = false; fx.orbs.put(m);
      const e = chestOf(b, 0.5, new THREE.Vector3());
      spawnRing(e, col, { r0: 0.05, r1: 0.9, size: 1.3, ms: 460 });
      fx.burstSparks(e, col, 16, 3);
    }
  });
  return true;
}

function vfxWave(side, color) {
  const a = W3.actors[side];
  if (!a) return false;
  const c = chestOf(a, 0.5, new THREE.Vector3());
  spawnRing(c, color || '#8fdcff', { r0: 0.1, r1: 1, size: 1.6, ms: 620, width: 0.06 });
  spawnRing(new THREE.Vector3(a.anchor.position.x, 0.02 * W3.rest.U, 0), color || '#8fdcff', { r0: 0.1, r1: 1, size: 2.4, ms: 700, ground: true, width: 0.05 });
  return true;
}

function vfxBurst(side, color) {
  const a = W3.actors[side];
  if (!a) return false;
  const c = chestOf(a, 0.55, new THREE.Vector3());
  spawnFlash(c, color || '#ffd36b', 0.5, 210, 0.65);
  W3.fx.burstSparks(c, color || '#ffd36b', 12, 2.6);
  W3.fx.lightFlash(c, toColor(color || '#ffd36b'), 36);
  return true;
}

function kozCharge(side) {
  const a = W3.actors[side];
  if (!a) return false;
  const fx = W3.fx, U = W3.rest.U, H = a.worldH;
  const gold = toColor('#ffd36b');
  a.kozUntil = W3.sim + 1400;
  const P = W3.peds[side];
  if (P) { P.boost = 2.2; P.boostCol.copy(gold); }
  const base = new THREE.Vector3(a.anchor.position.x, 0, 0);
  for (let i = 0; i < 46; i++) {
    const ang = (i / 46) * Math.PI * 6, r = 0.42 * H;
    _v1.set(base.x + Math.cos(ang) * r, (i / 46) * 0.3 * H, Math.sin(ang) * r * 0.6);
    _v2.set(-Math.sin(ang) * 0.5, 1.2 + Math.random() * 1.2, Math.cos(ang) * 0.3).multiplyScalar(U);
    fx.embers.emit(_v1, _v2, 0.8 + Math.random() * 0.5, 0.04 * U, i % 4 ? gold : _c1.set(0xffffff));
  }
  spawnRing(new THREE.Vector3(base.x, 0.02 * U, 0), gold, { r0: 0.15, r1: 1, size: 1.8 * H / Math.max(U, 1e-3) / 2.4, ms: 700, ground: true, width: 0.07 });
  spawnRing(chestOf(a, 0.5, new THREE.Vector3()), gold, { r0: 1, r1: 0.1, size: 1.6, ms: 520, width: 0.08 });
  fx.lightFlash(chestOf(a, 0.5, new THREE.Vector3()), gold, 30, 700);
  return true;
}

// özel saldırı hazırlığı: karakter renginde aura (kontur + kıvılcım sarmalı + yer halkası)
function auraCharge(side, color, ms = 1300) {
  const a = W3.actors[side];
  if (!a) return false;
  const fx = W3.fx, U = W3.rest.U, H = a.worldH;
  const col = toColor(color || '#ff5b3a'), hot = col.clone().lerp(new THREE.Color(0xffffff), 0.55);
  a.auraUntil = W3.sim + ms; a.auraCol = col.clone();
  const P = W3.peds[side];
  if (P) { P.boost = 2.4; P.boostCol.copy(col); }
  const base = new THREE.Vector3(a.anchor.position.x, 0, 0);
  for (let i = 0; i < 56; i++) {
    const ang = (i / 56) * Math.PI * 7, r = 0.46 * H;
    _v1.set(base.x + Math.cos(ang) * r, (i / 56) * 0.4 * H, Math.sin(ang) * r * 0.6);
    _v2.set(-Math.sin(ang) * 0.6, 1.4 + Math.random() * 1.4, Math.cos(ang) * 0.35).multiplyScalar(U);
    fx.embers.emit(_v1, _v2, 0.7 + Math.random() * 0.5, 0.045 * U, i % 3 ? col : hot);
  }
  const c = chestOf(a, 0.55, new THREE.Vector3());
  spawnRing(new THREE.Vector3(c.x, 0.02 * U, 0), col, { r0: 0.1, r1: 1, size: 2.2 * H / Math.max(U, 1e-3) / 2.4, ms: 650, ground: true, width: 0.08 });
  spawnRing(c, hot, { r0: 1, r1: 0.1, size: 1.8, ms: 480, width: 0.09 });
  spawnRing(c, col, { r0: 0.1, r1: 1.1, size: 2.2, ms: 640, width: 0.05, delay: 380 });
  spawnFlash(c, col, 0.7, 260, 0.6);
  fx.lightFlash(c, col, 45, 800);
  return true;
}
// güçlü darbe: göğüste iç içe halkalar + yerde şok halkası + kıvılcım/kor patlaması
function vfxImpact(side, color, big = 1) {
  const a = W3.actors[side];
  if (!a) return false;
  const fx = W3.fx, U = W3.rest.U, H = a.worldH;
  const col = toColor(color || '#ffb347'), hot = col.clone().lerp(new THREE.Color(0xffffff), 0.6);
  const c = chestOf(a, 0.5, new THREE.Vector3());
  spawnRing(c, hot, { r0: 0.05, r1: 0.9, size: 1.6 * big, ms: 360, width: 0.1 });
  spawnRing(c, col, { r0: 0.05, r1: 1.15, size: 2.1 * big, ms: 560, width: 0.06, delay: 60 });
  spawnRing(new THREE.Vector3(c.x, 0.02 * U, 0), col, { r0: 0.08, r1: 1.05, size: 2.8 * big * H / Math.max(U, 1e-3) / 2.4, ms: 700, ground: true, width: 0.07 });
  fx.burstSparks(c, col, Math.round(30 * big), 4.4, 1.3, 0.3);
  fx.burstSparks(c, hot, Math.round(12 * big), 2.6, 1, 0.8);
  for (let i = 0; i < 24 * big; i++) {
    _v1.set(c.x + (Math.random() - 0.5) * 0.3 * H, 0.04 * U, (Math.random() - 0.5) * 0.3 * U);
    _v2.set((Math.random() - 0.5) * 2.6, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 1.2).multiplyScalar(U);
    fx.embers.emit(_v1, _v2, 0.5 + Math.random() * 0.5, 0.04 * U, i % 2 ? col : hot);
  }
  spawnFlash(c, hot, 0.58 * big, 200, 0.7); // patlama silueti örtmesin: daha küçük ve kısa
  fx.lightFlash(c, col, 70 * big, 420);
  return true;
}

function vfxDash(side, color, ms = 350) {
  const a = W3.actors[side];
  if (!a) return false;
  const fx = W3.fx, U = W3.rest.U, col = toColor(color || '#ffffff');
  let last = 0;
  fx.add({
    t0: W3.sim, ms,
    update(p, now) {
      if (now - last < 18) return true;
      last = now;
      for (let i = 0; i < 4; i++) {
        _v1.set(a.anchor.position.x - a.dir * 0.08 * U, a.anchor.position.y + Math.random() * a.worldH * 0.9, (Math.random() - 0.5) * 0.2 * U);
        _v2.set(-a.dir * (1.5 + Math.random() * 1.5), (Math.random() - 0.5) * 0.3, 0).multiplyScalar(U);
        fx.sparks.emit(_v1, _v2, 0.22, 0.012 * U, col, 0.7);
      }
      return true;
    }
  });
  return true;
}

function vfxHeal(side) {
  const a = W3.actors[side];
  if (!a) return false;
  const fx = W3.fx, U = W3.rest.U, H = a.worldH;
  const col = toColor('#5ee38f');
  for (let i = 0; i < 30; i++) {
    const ang = Math.random() * Math.PI * 2, r = 0.36 * H * Math.random();
    _v1.set(a.anchor.position.x + Math.cos(ang) * r, Math.random() * 0.4 * H, Math.sin(ang) * r * 0.5);
    _v2.set(0, 0.9 + Math.random() * 1.1, 0).multiplyScalar(U);
    fx.embers.emit(_v1, _v2, 0.8 + Math.random() * 0.5, 0.045 * U, col);
  }
  spawnRing(new THREE.Vector3(a.anchor.position.x, 0.02 * U, 0), col, { r0: 0.2, r1: 1, size: 1.8, ms: 700, ground: true });
  return true;
}

function trapSnap(side, o = {}) {
  const a = W3.actors[side];
  if (!a) return false;
  vfxRune(side, o.color || '#b47bff');
  if (o.chains) vfxChains(side, '#b48cff', o.ms ? o.ms + 700 : 1500);
  setPose(a, 'stunned', o.ms ?? 650);
  a.flash = 0.5; a.flashCol.set(0xb48cff);
  addTrauma(0.35, 0);
  return true;
}

/* ============================== dövüş mesafesi ============================== */
const PAD = { touch: 0.42, clash: 0.62, slam: 0.04, strike: 0.44 }; // siluetler arasında kalan boşluk (kart genişliği birimi)
const feetX = a => (a.side === 'p' ? -PED_X : PED_X);
// iki karakterin ayak ortaları arasındaki en kısa mesafe: gövdeler bundan fazla yaklaşamaz
const nearDist = (a, b, pad = PAD.touch) => ((a.cfg.front[a.side] + b.cfg.front[b.side] + pad) * W3.rest.wpx) / W3.rest.k;
const travelEnd = a => (a.tw && (a.tw.kind === 'lunge' || a.tw.kind === 'teleport' || a.tw.kind === 'strike')) ? a.tw.to : a.tw && a.tw.kind === 'knock' ? 0 : a.travel.x;
// a'nın rakibine doğru gidebileceği en uzak nokta (travel.x)
function reachLimit(a, b, pad) { return Math.max(0, Math.abs(feetX(b) + travelEnd(b) - feetX(a)) - nearDist(a, b, pad)); }
const stepIn = (a, b) => { const x = travelEnd(a); return a.dir * clamp(reachLimit(a, b) - x * a.dir, 0, 0.45 * Math.abs(b.pedX - a.pedX)); };
const clampReach = (a, b, to, pad) => (b && to * a.dir > 0 ? a.dir * Math.min(Math.abs(to), reachLimit(a, b, pad)) : to);

/* ============================== silahla vuruş: gerçek temas ==============================
   Savas3D.strike(side, o) → temas anında çözülen Promise ({ x, y } sahne pikseli). Silah, rakibin gövdesindeki noktaya nişan alır;
   hamle mesafesi silahın boyuna göre her karede hesaplanır: ucu gövdeye değer, gövdeler üst üste binmez.
   o: ms temas süresi · at hedef yüksekliği (boy oranı) · deep derin hamle · share karşılıklı vuruşta payı · style 'leap' | 'low' · miss ıska · home kendi yerine döner */
const CUT = { t0: 1.62, top: 1.95, tc: 2.07, end: 2.32 }; // slash klibinin kurulma, tepe, temas ve bitiş anları (sn)
const _hs = { h: new THREE.Vector3(), c: new THREE.Vector3(), v: new THREE.Vector3(), f: new THREE.Vector3(), d: new THREE.Vector3(), s: new THREE.Vector3(), z: new THREE.Vector3(), lo: new THREE.Vector3(), hi: new THREE.Vector3(),
  q: new THREE.Quaternion(), pq: new THREE.Quaternion(), m: new THREE.Matrix4(), t1: new THREE.Vector3(), t2: new THREE.Vector3() };
// rakibin gövdesinde, saldırana ve kameraya bakan yüzeydeki nokta
function bodyPoint(b, from, at, out) {
  const r = b.cfg.girth * b.worldH;
  b.bones.hip.getWorldPosition(_hs.lo); (b.bones.neck || b.bones.spine02).getWorldPosition(_hs.hi);
  const y = b.anchor.position.y + (b.root.position.y * b.baseScale) + at * b.worldH, k = clamp((y - _hs.lo.y) / Math.max(1e-3, _hs.hi.y - _hs.lo.y), 0, 1);
  out.lerpVectors(_hs.lo, _hs.hi, k);
  out.x += from.dir * r * 0.86 * -1; out.z += r * 0.55;
  return out;
}
function weaponReach(a) {
  const S = swordOf(a); if (!S) return 0.05 * a.worldH;
  a.weaponObj.matrixWorld.decompose(_hs.t1, _hs.q, _hs.t2);
  const L = S.tip * S.h * _hs.t2.y;
  return a.flail && a.flail.u ? L * 0.72 + (FL.p * a.flail.n + FL.be) * a.flail.u * 0.85 : L;
}
// silahı dünyada d yönüne çevirir; s = kesen ağzın baktığı yön
function weaponDir(a, d, s) {
  const w = a.weaponObj; if (!w || !w.parent) return;
  w.parent.updateWorldMatrix(true, false);
  w.parent.matrixWorld.decompose(_hs.t1, _hs.pq, _hs.t2);
  _hs.z.crossVectors(s, d);
  w.quaternion.copy(_hs.pq.invert().multiply(_hs.q.setFromRotationMatrix(_hs.m.makeBasis(s, d, _hs.z))));
  w.updateWorldMatrix(false, false);
}
function beginStrike(a, other, o = {}) {
  clearCombatPoses(a); a.deferred = null; a.pose.windup.target = 0;
  const ms = o.ms ?? 480, hold = o.hold ?? 330, H = a.worldH;
  a.state = 'slash';
  const act = startClip(a, 'slash', { loop: false, speed: 1, fade: 0.07, startTime: CUT.t0 });
  a.motion = { kind: o.style === 'leap' ? 'leapStrike' : o.style === 'low' ? 'lowStrike' : 'slash', slashed: true, height: o.height ?? 0.2, started: W3.sim, durationMs: ms + hold, returnToIdle: true };
  if (a.hitAim && a.hitAim.res) a.hitAim.res(null);
  const A = a.hitAim = { t0: W3.sim, ms, act, other, at: o.at ?? 0.6, share: o.share ?? 1, deep: o.deep ? 1 : 0, miss: !!o.miss, from: a.travel.x, fired: false, trail: false, phi0: null, res: null, pt: new THREE.Vector3() };
  setTravel(a, 'strike', { ms, to: a.travel.x, back: (o.prep ?? (o.deep ? 0.15 : 0.05)) * H, hop: (o.hop ?? (o.deep ? 0.05 : 0.02)) * H, z: (o.z ?? 0.1) * H, hold, home: !!o.home });
  strikeTarget(a, true);
  const mid = new THREE.Vector3((feetX(a) + a.tw.to + feetX(other) + travelEnd(other)) / 2, H * 0.5, 0);
  cameraFocus(mid, o.zoom ?? 0.2, ms + 650, ms * 0.8);
  return A;
}
// hamlenin varacağı yer: silahın %80'i + elin ileri payı kadar uzakta dur
function strikeTarget(a, snap) {
  const A = a.hitAim, b = A.other, H = a.worldH, tw = a.tw; if (!tw || tw.kind !== 'strike') return;
  const C = bodyPoint(b, a, A.at, _hs.c), cut = a.cfg.cut[a.side], L = weaponReach(a), dy = (A.at * b.worldH) - cut[1] * H;
  const dh = Math.sqrt(Math.max(0.0025 * H * H, (0.8 * L) ** 2 - dy * dy));
  const bx = C.x - b.travel.x + (A.share < 1 ? 0 : travelEnd(b)); // rakibin duracağı yere göre
  const at = d => (bx - a.dir * (d + cut[0] * H) - feetX(a)) * a.dir; // el ile gövde arasında d kadar silah kalacak yer
  let f = at(dh);
  const f0 = A.from * a.dir, max = Math.max(Math.min(f0, 0), Math.min(at((a.flail ? 0.8 : 0.5) * L), Math.abs(feetX(b) + (A.share < 1 ? 0 : travelEnd(b)) - feetX(a)) - nearDist(a, b, swordOf(a) ? PAD.strike + (A.share < 1 ? 0.36 : 0) : PAD.slam)));
  A.max = f0 + (max - f0) * A.share + (0.1 * W3.rest.wpx) / W3.rest.k;
  f = clamp(f, Math.min(max, f0 + (A.deep ? (0.34 * W3.rest.wpx) / W3.rest.k : 0)), max);
  const to = a.dir * (f0 + (f - f0) * A.share);
  tw.to = snap ? to : lerp(tw.to, to, 0.35);
}
function strikeStep(a, dt) {
  const A = a.hitAim, b = A.other, e = W3.sim - A.t0, q = e / A.ms, H = a.worldH;
  if (!b || b.disposed || e > A.ms + 360 || a.state !== 'slash' && a.state !== 'leapStrike' && a.state !== 'lowStrike') { if (A.res) { A.res(null); A.res = null; } a.hitAim = null; return; }
  // klip hızı: kurulma yavaş, iniş sert, temas tam A.ms anında
  const R = (x0, x1, f) => (x1 - x0) / Math.max(0.02, (f * A.ms) / 1000);
  if (A.act) A.act.timeScale = q < 0.64 ? R(CUT.t0, CUT.top, 0.64) : q < 1 ? R(CUT.top, CUT.tc, 0.36) : e < A.ms + 130 ? (CUT.end - CUT.tc) / 0.13 : 0.9;
  if (q < 1) strikeTarget(a, false);
  if (!A.trail && q > 0.55) { A.trail = true; spawnHandTrail(a, A.ms * 0.45 + 170); }
  const C = bodyPoint(b, a, A.at, _hs.c), S = swordOf(a);
  a.bones.rHand.getWorldPosition(_hs.h);
  if (S) {
    const v = _hs.v.subVectors(C, _hs.h), L = weaponReach(a); v.z = Math.max(v.z, 0.03 * H); const len = v.length(); // silah gövdenin içinden değil kameraya bakan yüzünden geçer
    const room = (C.x - _hs.h.x) * a.dir, need = (a.flail ? 0.72 : 0.42) * L; // el gövdeye girmesin: silahın yarısı arada kalır
    if (q > 0.7 && q < 1 && room < need && a.tw && a.tw.kind === 'strike') a.tw.to -= a.dir * Math.min(need - room, 0.12 * H) * 0.6;
    else if (q > 0.78 && q < 1 && len > L * 0.97 && a.tw) a.tw.to = a.dir * Math.min(A.max, a.tw.to * a.dir + Math.min(len - L * 0.97, 0.05 * H) * 0.5); // son düzeltme: uç havada kalmasın
    _hs.f.set(v.x, 0, v.z); if (_hs.f.lengthSq() < 1e-5 || _hs.f.x * a.dir < 0) _hs.f.set(a.dir, 0, 0.2); _hs.f.normalize();
    const pc = clamp(Math.atan2(Math.hypot(v.x, v.z), v.y), 0.5, 2.3);
    if (A.phi0 == null) { a.weaponObj.getWorldQuaternion(_hs.q); _hs.d.set(0, 1, 0).applyQuaternion(_hs.q); A.phi0 = Math.atan2(_hs.d.x * a.dir, _hs.d.y); }
    const top = A.ms < 320 ? -0.35 : -0.95;
    const phi = q < 0.45 ? lerp(A.phi0, top, eInOut(q / 0.45)) : q < 0.6 ? top : q < 1 ? lerp(top, pc, Math.pow((q - 0.6) / 0.4, 1.7)) : pc + 0.85 * eOut(clamp((e - A.ms) / 200, 0, 1));
    const c = Math.cos(phi), n = Math.sin(phi);
    _hs.d.set(0, c, 0).addScaledVector(_hs.f, n); _hs.s.copy(_hs.f).multiplyScalar(c); _hs.s.y -= n;
    weaponDir(a, _hs.d, _hs.s);
  }
  if (!A.fired) {
    let hit = q >= 1;
    if (!hit && q > 0.84 && S && !a.flail) { // silah gövdeye daha erken değdiyse beklemeden
      bladePoint(a, S.tip, _hs.hi); const ab = _hs.t1.subVectors(_hs.hi, _hs.h), t = clamp(_hs.t2.subVectors(C, _hs.h).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1);
      hit = _hs.t2.copy(_hs.h).addScaledVector(ab, t).distanceTo(C) < 0.03 * H;
    }
    if (hit) {
      A.fired = true; A.pt.copy(C); if (!A.miss) { W3.contact = { pt: C.clone(), dir: a.dir, at: W3.sim, side: a.side }; b.hitFrom = C.y / b.worldH; }
      if (A.res) { const sp = toStage(C); A.res(A.miss ? null : { x: sp.x, y: sp.y }); A.res = null; }
    }
  }
}
function toStage(p) { const R = W3.rest, v = _hs.t1.copy(p).project(W3.camera); return { x: (v.x * 0.5 + 0.5) * R.W, y: (0.5 - v.y * 0.5) * R.H }; }
function strikeApi(side, o = {}) {
  const a = W3.actors[side], b = W3.actors[side === 'p' ? 'e' : 'p'];
  if (!active() || !a || !b || !W3.rest.ok || !a.bones || !a.bones.rHand || !b.bones.hip) return null;
  let A; try { A = beginStrike(a, b, o); } catch (err) { console.warn('[Savaş Sanatı 3B] vuruş', err); return null; }
  return new Promise(res => { let done = false; const fin = v => { if (!done) { done = true; res(v); } }; A.res = fin; setTimeout(() => fin(toStage(bodyPoint(b, a, A.at, _hs.c))), (o.ms ?? 480) + 3200); }); // yavaş cihazda oyun saati geride kalabilir: yedek süre geniş
}

/* ============================== pozlar ============================== */
function setPose(a, name, ms = 0) {
  if (!a.pose[name]) return;
  a.pose[name].target = 1;
  a.poseUntil[name] = ms ? W3.sim + ms : 0;
}
function clearPose(a, name) {
  if (name) { if (a.pose[name]) { a.pose[name].target = 0; a.poseUntil[name] = 0; } return; }
  for (const k in a.pose) { a.pose[k].target = 0; a.poseUntil[k] = 0; }
}
function clearCombatPoses(a) { ['guard', 'trapReady', 'stunned'].forEach(k => clearPose(a, k)); }

/* ============================== anticipation ile saldırı başlatma ============================== */
function strike(a, fn, windupMs) {
  const ms = windupMs ?? 95;
  if (ms <= 0) { fn(); return; }
  clearCombatPoses(a);
  a.pose.windup.target = 1;
  a.deferred = { at: W3.sim + ms, fn: () => { a.pose.windup.target = 0; fn(); } };
}

const _vFoot = new THREE.Vector3(), _vToe = new THREE.Vector3();
// 3B zemin gerçek bir yüzey: en alttaki ayak tabanı y = 0'ın altına inerse karakter o kadar yükseltilir
function groundFeet(a) {
  if (!a.soles || !a.soles.length) return;
  a.anchor.updateMatrixWorld(true);
  const s = a.anchor.scale.y;
  let lift = 0;
  for (const q of a.soles) lift = Math.max(lift, q.y * s - q.bone.getWorldPosition(_vFoot).y);
  if (lift > 0) { a.anchor.position.y += Math.min(lift, 0.14 * a.worldH); a.anchor.updateMatrixWorld(true); }
}

/* ============================== ana döngü ============================== */
function updateActor(a, simDt, tSec) {
  if (a.deferred && W3.sim >= a.deferred.at) { const f = a.deferred.fn; a.deferred = null; f(); }
  // pozlar kemiklere üstüne eklenir. Vuruş donmasında (simDt = 0) mikser kemikleri yeniden yazmaz; ham klip pozu
  // saklanıp geri yüklenmezse eğilme her karede birikir ve karakter ikiye katlanır
  if (!a.boneSet) { a.boneSet = []; a.model.traverse(o => { if (o.isBone) a.boneSet.push(o); }); a.boneQ = null; }
  if (a.boneQ) for (let i = 0; i < a.boneSet.length; i++) a.boneSet[i].quaternion.fromArray(a.boneQ, i * 4);
  a.mixer.update(simDt);
  a.boneQ = a.boneQ || new Float32Array(a.boneSet.length * 4);
  for (let i = 0; i < a.boneSet.length; i++) a.boneSet[i].quaternion.toArray(a.boneQ, i * 4);
  updateTravel(a);
  const T = a.travel, R = W3.rest;
  const introQ = clamp((W3.sim - a.intro) / 520, 0, 1);
  const introS = a.intro ? eBack(introQ) : 1;
  a.anchor.position.set(a.pedX + T.x, T.y, T.z);
  const s = a.baseScale * T.s;
  a.anchor.scale.set(s * T.sx, s * T.sy * (0.02 + 0.98 * introS), s * T.sx);
  applyMotion(a, W3.sim);
  applyPoses(a, simDt || 1 / 600, tSec);
  groundFeet(a);
  if (a.cape) { try { a.anchor.updateMatrixWorld(true); capeStep(a, simDt, tSec); } catch (err) { console.warn('[Savaş Sanatı 3B] pelerin', err); W3.scene.remove(a.cape.grp); a.cape = null; } }
  { const S = swordOf(a); if (S && S.q0) a.weaponObj.quaternion.copy(S.q0); } // zemin düzeltmesi birikmesin
  if (a.hitAim && !a.weaponAimAt) { try { strikeStep(a, simDt); } catch (err) { console.warn('[Savaş Sanatı 3B] vuruş', err); a.hitAim.res?.(null); a.hitAim = null; } }
  else if (a.weaponObj && a.weaponAimAt && W3.sim >= a.weaponAimAt) { a.weaponAimAt = 0; try { weaponAim(a); } catch (_) {} }
  else if (a.weaponObj && !a.weaponAimAt && a.state === 'idle' && (a.stanceWeight > 0.85 || a.pose.guard.w > 0.5) && a.pose.windup.w < 0.05 && a.pose.hit.w < 0.05) {
    // beklemede silah hedef gard açısına yumuşakça döner; vuruş/savunma sırasında ele bağlı kalıp doğal savrulur
    try { weaponAim(a, 1 - Math.exp(-6 * (simDt || 1 / 600))); } catch (_) {}
  }
  if (swordOf(a)) { try { swordStep(a, simDt || 1 / 600); boltStep(a); } catch (_) {} }
  if (a.flail) { try { flailStep(a, simDt, tSec); } catch (err) { console.warn('[Savaş Sanatı 3B] zincir', err); flailDrop(a); } }
  // malzeme uniformları
  a.uni.uTime.value = tSec + a.phase;
  // yumruk: beklerken sıkılı; Kızıl Pençe vuruşta pençelerini açar, yenilgide eller gevşer
  // kılıç tutarken yumruk hep kapalı kalır (kabza elden kaymış görünmez)
  const fistTo = swordOf(a) ? 1 : a.pose.defeat.w > 0.5 ? 0.35 : (a.ch === 'kp' && a.oneShot) ? 0.2 : 1;
  a.uni.uFist.value.x = damp(a.uni.uFist.value.x, fistTo, 12, simDt || 1 / 600);
  a.flash = Math.max(0, a.flash - simDt * 4.5);
  const low = a.port?.parentElement?.classList.contains('low');
  const crit = a.port?.parentElement?.classList.contains('critical');
  const koz = W3.sim < a.kozUntil;
  const rim = a.uni.uRim.value, rs = a.uni.uRimStr;
  if (koz) { rim.set(0xffd36b); rs.value = 1.0 + 0.4 * Math.sin(tSec * 18); }
  else if (a.auraUntil && W3.sim < a.auraUntil) { rim.copy(a.auraCol); rs.value = 1.1 + 0.45 * Math.sin(tSec * 22); }
  else if (low) { rim.set(0xff3547); rs.value = 0.55 + (crit ? 0.55 : 0.35) * (0.5 + 0.5 * Math.sin(tSec * (crit ? 9 : 5.5))); }
  else { rim.set(a.cfg.rim); rs.value = 0.28; } // netlik: kalın renkli kontur karakteri puslu gösteriyordu
  if (a.intro && introQ < 1) { a.flash = Math.max(a.flash, 1 - introQ); a.flashCol.copy(W3.peds[a.side].baseCol); }
  const f = a.flash * a.flash;
  a.uni.uFlash.value.set(a.flashCol.r * f * 0.9, a.flashCol.g * f * 0.9, a.flashCol.b * f * 0.9);
  // temas gölgesi
  const P = W3.peds[a.side];
  if (P) {
    const lift = Math.max(0, T.y + a.root.position.y * a.baseScale) / Math.max(a.worldH, 1e-3);
    const sh = P.shadow;
    sh.position.set(a.anchor.position.x, 0.004 * R.U, a.anchor.position.z + 0.02 * R.U);
    const w = a.worldH * 0.62 * Math.max(0.45, 1 - lift * 2.2) * T.s;
    sh.scale.set(w * (a.ch === 'dk' ? 1.15 : 1), w * 0.62, 1);
    sh.material.opacity = Math.max(0.22, 0.9 - lift * 2.6) * Math.min(1, introS + 0.2);
    if (P.feet && a.bones?.lFoot) {
      const fb = [a.bones.lFoot, a.bones.rFoot], tb = a.toes || (a.toes = [a.model.getObjectByName('L_ToeBase'), a.model.getObjectByName('R_ToeBase')]);
      const gy = 0.006 * R.U, fs = a.worldH * (a.ch === 'dk' ? 0.2 : 0.17) * T.s;
      a.anchor.updateMatrixWorld(true);
      for (let i = 0; i < 2; i++) {
        const m = P.feet[i];
        if (!fb[i]) { m.visible = false; continue; }
        fb[i].getWorldPosition(_vFoot);
        if (tb[i]) { tb[i].getWorldPosition(_vToe); _vFoot.lerp(_vToe, 0.55); }
        // bilek yüksekliği referansı: oturmuş haldeki en düşük değer
        const h = _vFoot.y;
        if (introQ >= 1 && a.state === 'idle' && a.stanceWeight > 0.9 && T.y < 0.01 * a.worldH) a.footRef = Math.min(a.footRef ?? h, h + 0.0005);
        const ref = a.footRef ?? a.worldH * 0.04;
        const up = Math.max(0, h - ref) / Math.max(a.worldH, 1e-3);
        const k = clamp(1.15 - up * 4.5, 0, 1);
        m.visible = k > 0.02;
        m.position.set(_vFoot.x, gy, _vFoot.z + 0.01 * R.U);
        const ss = fs * (1.25 - 0.35 * k);
        m.scale.set(ss * 1.25, ss * 0.7, 1);
        m.material.opacity = 0.9 * k * k * Math.min(1, introS + 0.1);
      }
    }
  }
}

function tick(now) {
  W3.raf = requestAnimationFrame(tick);
  const realDt = clamp((now - W3.lastNow) / 1000, 0, 0.2);
  W3.lastNow = now;
  if (document.hidden || W3.state !== 'live') return;
  const st = W3.stage;
  if (!st || !st.isConnected || st.offsetParent === null || st.clientWidth < 40) return;
  const actors = ['p', 'e'].map(s => W3.actors[s]).filter(Boolean);
  if (!actors.length) return;
  if (!updateRest()) return;
  if (!W3.bgReady) return;

  const frozen = now < W3.freezeUntil;
  const simDt = frozen ? 0 : realDt;
  W3.sim += simDt * 1000;
  const tSec = W3.sim / 1000;

  for (const a of actors) updateActor(a, Math.min(simDt, 0.05), tSec);
  W3.fx.update(simDt);
  updateCamera(realDt, now);

  // ışık titremesi, kaide nabzı
  const L = W3.lights, U = W3.rest.U;
  L.key.intensity = 2.2 + Math.sin(now * 0.0073) * 0.14 + Math.sin(now * 0.0131) * 0.08;
  L.key2.intensity = 1.0 + Math.sin(now * 0.0061 + 1) * 0.12;
  const danger = st.classList.contains('danger');
  for (const side of ['p', 'e']) {
    const P = W3.peds[side];
    P.boost = Math.max(0, P.boost - realDt * 1.6);
    const pulse = 0.85 + 0.15 * Math.sin(now * 0.0024 + (side === 'e' ? 1.7 : 0));
    const lm = W3.actors[side]?.cfg.bounce ?? 1; // kaide ışığının karaktere vuran payı (Demir Kabuk'ta kısık)
    P.light.intensity = (P.baseI || 2) * (pulse * (0.35 + 0.65 * lm) + P.boost * 0.9);
    const ru = P.rune.material.uniforms;
    ru.uA.value = (0.42 + 0.12 * Math.sin(now * 0.0021 + (side === 'e' ? 2 : 0))) + P.boost * 0.5;
    ru.uRot.value = now * 0.00018 * (side === 'p' ? 1 : -1);
    ru.uCol.value.copy(P.baseCol).lerp(P.boostCol, clamp(P.boost, 0, 1) * (P.boostCol.equals(P.baseCol) ? 0 : 1));
    P.light.color.copy(ru.uCol.value);
  }
  W3.ambient.material.uniforms.uTime.value = now / 1000;
  if (W3.arenaMat) {
    const A = W3.arenaMat, t = now / 1000;
    A.uTime.value = t; A.uDanger.value = damp(A.uDanger.value, danger ? 1 : 0, 3, realDt);
    A.uFlick.value.set(1 + 0.12 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 13.1), 1 + 0.12 * Math.sin(t * 6.7 + 1.4) + 0.08 * Math.sin(t * 12.3 + 0.6));
    // silah savrulurken sahne kısılır: savrulma izi ve siluetler öne çıkar
    A.uDim.value = damp(A.uDim.value, W3.sim < W3.trailGlow ? 0.6 : 1, W3.sim < W3.trailGlow ? 16 : 5, realDt);
  }
  if (W3.bgMat) {
    W3.bgMat.uniforms.uDanger.value = damp(W3.bgMat.uniforms.uDanger.value, danger ? 1 : 0, 3, realDt);
    W3.bgMat.uniforms.uTime.value = now / 1000;
  }
  void U;

  const r = W3.renderer;
  r.setRenderTarget(null);
  r.render(W3.scene, W3.camera);
  if (W3.bloom && W3.quality >= 1) {
    try { W3.bloom.render(W3.scene, W3.camera); } catch (err) { W3.bloom = null; }
  }

  if (!W3.shown) {
    W3.shown = true;
    noteState(W3.retries ? `açık (yeniden kurulum ${W3.retries})` : 'açık');
    W3.canvas.classList.add('on');
    st.classList.add('s3d');
    st.classList.remove('s3d-wait');
  }
  for (const a of actors) if (a.port && !a.port.classList.contains('has-3d')) a.port.classList.add('has-3d');
  monitorPerf(realDt * 1000, now);
}

const PERF_LOCK = /[?&]s3dnoperf\b/.test(location.search);
function monitorPerf(ms, now) {
  // Kullanıcı kararı: görüntü kalitesi ASLA otomatik düşürülmez ve yavaşlık yüzünden 3B kapatılmaz.
  // Kare süresi yalnızca Ayarlar'daki tanı satırı için ölçülür (tekil uzun kareler ortalamaya katılmaz).
  if (!ms || PERF_LOCK || ms > 110) return;
  W3.ema = W3.ema * 0.93 + ms * 0.07;
}

/* ============================== tarama / bağlama ============================== */
let scanQueued = false;
function scan() {
  scanQueued = false;
  W3.scans = (W3.scans || 0) + 1;
  if (W3.state === 'failed') return;
  if (window.__s3dHold && !W3.shown) return; // oyuncu bu maça 2B başladı: ortasında 3B'ye geçilmez
  holdForReady();
  for (const side of ['p', 'e']) {
    const port = document.querySelector(side === 'p' ? '#fP .port.fig[data-ch]' : '#fE .port.fig[data-ch]');
    if (!port) continue;
    const ch = port.dataset.ch;
    if (!CHAR_CONFIG[ch]) continue;
    if (!bootStage()) return;
    const a = W3.actors[side];
    if (a && a.ch === ch) {
      if (a.port !== port) {
        a.port.classList.remove('has-3d');
        a.port = port;
        resetActor(a);
        if (W3.shown) port.classList.add('has-3d');
      }
      applyGear(a);
      continue;
    }
    if (a) { a.port.classList.remove('has-3d'); disposeActor(a); }
    const key = ch;
    if (W3.loading[side] === key) continue;
    W3.loading[side] = key;
    loadTemplate(ch).then(gltf => {
      if (W3.loading[side] === key) W3.loading[side] = '';
      if (W3.state !== 'live') return;
      const cur = document.querySelector(side === 'p' ? '#fP .port.fig[data-ch]' : '#fE .port.fig[data-ch]');
      if (!cur || cur.dataset.ch !== ch) { queueScan(); return; }
      if (W3.actors[side] && W3.actors[side].ch === ch) return;
      try {
        W3.actors[side] = createActor(side, ch, cur, gltf);
        // tüm shader'ları (karakter + gizli efekt havuzları) maç başında bir kez derle:
        // aksi halde iOS'ta ilk çatışmada efekt shader'ları derlenirken oyun donuyordu
        if (W3.actors.p && W3.actors.e && !W3.warmed) warmShaders();
        W3.grace = Math.max(W3.grace, performance.now() + 3000);
        if (W3.shown) cur.classList.add('has-3d');
      } catch (err) {
        console.warn(`[Savaş Sanatı 3B] ${ch} sahneye alınamadı; 2B görünüm korunuyor.`, err);
      }
    }).catch(err => {
      if (W3.loading[side] === key) W3.loading[side] = '';
      console.warn(`[Savaş Sanatı 3B] ${ch} modeli yüklenemedi; yeniden denenecek.`, err);
      W3.modelFails = (W3.modelFails || 0) + 1;
      noteState(`${ch} modeli indirilemedi, deneme ${W3.modelFails}`);
      setTimeout(queueScan, Math.min(15000, 2000 * W3.modelFails));
    });
  }
}
function warmShaders() {
  W3.warmed = true;
  const hidden = [];
  try {
    W3.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && !o.visible) { hidden.push(o); o.visible = true; } });
    W3.renderer.compile(W3.scene, W3.camera);
  } catch (err) { console.info('[Savaş Sanatı 3B] shader ön derleme atlandı', err); }
  for (const o of hidden) o.visible = false;
}
// Maç açıldığında modeller zaten inmişse 3B birkaç kare içinde gelir: arada 2B figür gösterme.
// Güvenlik: 2,5 sn'de 3B gelmezse 2B figür geri görünür (oyun asla boş sahnede kalmaz).
function holdForReady() {
  const st = document.getElementById('stage');
  if (!st) return;
  const ports = [...document.querySelectorAll('.fighter .port.fig[data-ch]')];
  const ready = ports.length && ports.every(p => (W3.prog || {})[p.dataset.ch] === 1);
  if (W3.shown || !ready || W3.state === 'failed' || window.__s3dHold) { st.classList.remove('s3d-wait'); return; }
  if (st.classList.contains('s3d-wait')) return;
  st.classList.add('s3d-wait');
  clearTimeout(W3.holdT);
  W3.holdT = setTimeout(() => st.classList.remove('s3d-wait'), 2500);
}
function queueScan() {
  if (scanQueued) return;
  scanQueued = true;
  // iOS indirme penceresi / arka plan sırasında rAF durabiliyor: zamanlayıcı yedeği taramanın kaçmasını önler
  const run = () => { if (scanQueued) scan(); };
  requestAnimationFrame(run);
  setTimeout(run, 400);
}

/* ============================== genel arayüz ============================== */
function hitStop(ms = 90) {
  if (W3.state !== 'live') return false;
  const m = clamp(ms, 40, 220);
  W3.freezeUntil = Math.max(W3.freezeUntil, performance.now() + m);
  return true;
}

function shake(power = 0.55, dirX) {
  if (!active()) return false;
  const C = W3.cam;
  const d = dirX ?? (C.lastHit ? -W3.actors[C.lastHit]?.dir || 0 : 0);
  addTrauma(power, d);
  return true;
}

function active(side) {
  if (W3.state !== 'live' || !W3.shown) return false;
  if (side) return !!(W3.actors[side] && W3.actors[side].port?.classList.contains('has-3d'));
  return !!(W3.actors.p || W3.actors.e);
}

function screenOf(side, yf = 0.5) {
  const a = W3.actors[side];
  if (!active(side) || !a || !W3.rest.ok) return null;
  const p = chestOf(a, yf, new THREE.Vector3());
  const s = project(p, W3.rest.W, W3.rest.H);
  return { x: s.x, y: s.y };
}

function worldFromPx(x, y) {
  const R = W3.rest, cam = W3.camera;
  _v1.set((x / R.W) * 2 - 1, 1 - (y / R.H) * 2, 0.5).unproject(cam);
  _v2.copy(_v1).sub(cam.position).normalize();
  const t = -cam.position.z / (_v2.z || -1e-6);
  return new THREE.Vector3().copy(cam.position).addScaledVector(_v2, t);
}

function burstPx(x, y, color, n = 18) {
  if (!active()) return false;
  const p = worldFromPx(x, y);
  W3.fx.burstSparks(p, color, n, 3.4);
  spawnFlash(p, color, 0.45, 190, 0.6);
  W3.fx.lightFlash(p, toColor(color), 40);
  return true;
}

function play(side, name, options = {}) {
  const cmd = String(name || '').toLowerCase();
  const a = W3.actors[side];
  if (!a || !a.port || !a.port.isConnected || !active(side)) return false;
  const o = options || {};
  const now = W3.sim;
  const R = W3.rest;
  const px = v => (Number(v) || 0) / (R.k || 100);
  const other = W3.actors[side === 'p' ? 'e' : 'p'];

  switch (cmd) {
    /* --- temel durumlar (geriye dönük) --- */
    case 'idle':
      startIdle(a, o.fade ?? 0.16);
      return true;
    case 'walk': case 'footwork':
      a.motion = null; resetRootTransform(a); a.state = 'walk';
      return Boolean(startClip(a, 'walk', { loop: true, speed: o.speed ?? 1.25, fade: o.fade ?? 0.12 }));
    case 'run':
      a.motion = null; resetRootTransform(a); a.state = 'run';
      return Boolean(startClip(a, 'run', { loop: Boolean(o.loop), speed: o.speed ?? 1.35, fade: o.fade ?? 0.08 }));
    case 'shell':
      strike(a, () => {
        a.state = 'shell';
        startClip(a, 'jump', { loop: false, speed: o.speed ?? 1.85, fade: o.fade ?? 0.06, startTime: 0.28 });
        a.motion = { kind: 'shell', started: W3.sim, durationMs: o.ms ?? 820, returnToIdle: true };
      }, o.windup ?? 80);
      return true;
    case 'shellspin':
      clearCombatPoses(a); a.state = 'shell';
      startClip(a, 'jump', { loop: false, speed: o.speed ?? 1.85, fade: 0.05, startTime: 0.28 });
      a.motion = { kind: 'shellSpin', started: W3.sim, durationMs: o.ms ?? 600, spins: o.spins ?? 2, height: o.height ?? 0.1, returnToIdle: true };
      return true;
    case 'groundpound':
      clearCombatPoses(a); a.state = 'leapStrike';
      startClip(a, 'jump', { loop: false, speed: o.speed ?? 1.5, fade: 0.05, startTime: 0.28 });
      a.motion = { kind: 'groundPound', started: W3.sim, durationMs: o.ms ?? 820, height: o.height ?? 0.7, returnToIdle: true };
      return true;
    case 'bite':
      strike(a, () => {
        a.state = 'bite';
        startClip(a, 'slash', { loop: false, speed: o.speed ?? 2.15, fade: o.fade ?? 0.05, startTime: 1.62 });
        a.motion = { kind: 'bite', started: W3.sim, durationMs: o.ms ?? 580, returnToIdle: true };
        spawnHandTrail(a, 300);
      }, o.windup ?? 90);
      return true;
    case 'jump': case 'evadejump': case 'approachjump': {
      a.state = 'jump';
      const act = startClip(a, 'jump', { loop: false, speed: o.speed ?? 1.65, fade: o.fade ?? 0.06, startTime: 0.28 });
      a.motion = {
        kind: cmd === 'evadejump' ? 'evadeJump' : cmd === 'approachjump' ? 'approachJump' : 'jump',
        started: now, durationMs: o.ms ?? 860,
        height: o.height ?? (cmd === 'evadejump' ? 0.28 : 0.22),
        returnToIdle: o.returnToIdle ?? (cmd !== 'approachjump')
      };
      return Boolean(act);
    }
    case 'leapstrike':
      strike(a, () => {
        a.state = 'leapStrike';
        startClip(a, 'jump', { loop: false, speed: o.speed ?? 1.75, fade: o.fade ?? 0.05, startTime: 0.28 });
        a.motion = { kind: 'leapStrike', started: W3.sim, durationMs: (o.ms ?? 860) - 90, height: o.height ?? 0.25, slashed: false, returnToIdle: true };
        if (other) setTravel(a, 'step', { ms: (o.ms ?? 860) - 90, dx: stepIn(a, other) });
      }, 90);
      return true;
    case 'duck': case 'evadeduck': {
      a.state = 'duck';
      const act = startClip(a, 'idle', { loop: true, speed: 1.5, fade: 0.06 });
      a.motion = { kind: cmd === 'evadeduck' ? 'evadeDuck' : 'duck', started: now, durationMs: o.ms ?? 860, returnToIdle: true };
      return Boolean(act);
    }
    case 'lowstrike':
      strike(a, () => {
        a.state = 'lowStrike';
        startClip(a, 'slash', { loop: false, speed: o.speed ?? 2.05, fade: o.fade ?? 0.05, startTime: 1.58 });
        a.motion = { kind: 'lowStrike', started: W3.sim, durationMs: (o.ms ?? 860) - 90, returnToIdle: true };
        if (other) setTravel(a, 'step', { ms: (o.ms ?? 860) - 90, dx: stepIn(a, other) });
        spawnHandTrail(a, 360);
      }, 90);
      return true;
    case 'hit': case 'knock': {
      a.state = 'hit';
      clearPose(a, 'guard'); clearPose(a, 'trapReady');
      const act = startClip(a, 'idle', { loop: true, speed: 1.4, fade: 0.05 });
      a.motion = { kind: 'hit', started: now, durationMs: o.ms ?? 620, returnToIdle: true };
      a.flash = 1; a.flashCol.set(o.color ? toColor(o.color) : 0xffffff);
      setPose(a, 'hit', 140);
      W3.cam.lastHit = side;
      return Boolean(act);
    }
    case 'retreat': {
      a.state = 'retreat';
      startClip(a, 'jump', { loop: false, speed: 1.95, fade: 0.07, startTime: 0.3 });
      a.motion = { kind: 'retreat', started: now, durationMs: o.ms ?? 520, returnToIdle: true };
      if (Math.abs(a.travel.x) > 1e-3 || a.tw) setTravel(a, 'retreat', { ms: o.ms ?? 520, hop: (o.hop ?? 0.1) * a.worldH * 0.5 });
      return true;
    }
    case 'slash': case 'strike':
      strike(a, () => {
        a.state = 'slash';
        startClip(a, 'slash', { loop: false, speed: o.speed ?? 1.95, fade: o.fade ?? 0.05, startTime: 1.55 });
        a.motion = { kind: 'slash', started: W3.sim, durationMs: o.ms ?? 560, returnToIdle: true };
        spawnHandTrail(a, 360);
      }, o.windup ?? 95);
      return true;

    /* --- dünya koordinatında yer değiştirme --- */
    case 'lunge': {
      clearCombatPoses(a);
      const to = clampReach(a, other, o.px != null ? px(o.px) : (o.x ?? (other ? (other.pedX - a.pedX) * 0.55 : a.dir)), o.pad);
      const deep = other ? Math.abs(to) / Math.max(1e-3, Math.abs(other.pedX - a.pedX)) : 0;
      setTravel(a, 'lunge', { ms: o.ms ?? 420, to, z: deep > 0.3 ? (o.z ?? 0.16) * a.worldH : 0, prep: clamp(o.prep ?? 0.18, 0.06, 0.32), prepAmt: clamp((o.prep ?? 0.12) / 0.12, 0.4, 1.8) });
      const mid = other ? new THREE.Vector3((a.pedX + to + other.anchor.position.x) / 2, a.worldH * 0.5, 0) : chestOf(a);
      cameraFocus(mid, o.zoom ?? 0.22, (o.ms ?? 420) + 700, Math.min(300, (o.ms ?? 420) * 0.6));
      return true;
    }
    case 'knockback': {
      clearCombatPoses(a);
      const power = o.power ?? 1;
      // ekran kenarına kalan pay: savrulan karakter sahneden taşmaz (kamera da gerekirse geri çekilir)
      const sx = R.cx + (feetX(a) + a.travel.x) * R.k, room = ((a.side === 'p' ? sx : R.W - sx) - 0.55 * R.wpx) / R.k;
      setTravel(a, 'knock', { ms: o.ms ?? 620, push: Math.min(0.28 * R.U * power, Math.max(0.12 * R.U, room)), lift: (o.lift ?? 0.08) * a.worldH * power });
      a.flash = 0.45; a.flashCol.set(o.color ? toColor(o.color) : 0xffe8d0);
      setPose(a, 'hit', 260);
      W3.cam.lastHit = side;
      addTrauma(0.38 + 0.22 * power, -a.dir);
      return true;
    }
    case 'home': case 'settle':
      if (!a.tw && Math.abs(a.travel.x) > 0.25 * R.U) setTravel(a, 'retreat', { ms: o.ms ?? 380, hop: 0.06 * a.worldH });
      else if (Math.abs(a.travel.x) > 1e-3 || Math.abs(a.travel.y) > 1e-3) setTravel(a, 'home', { ms: o.ms ?? 260 });
      clearCombatPoses(a);
      return true;
    case 'teleport':
      setTravel(a, 'teleport', { ms: o.ms ?? 260, to: clampReach(a, other, px(o.px ?? 0)), color2: o.color2 || '#9b6dff' });
      smokePuff(a, o.color || '#5a3d99');
      return true;
    case 'step':
      setTravel(a, 'step', { ms: o.ms ?? 600, dx: px(o.px ?? 0) });
      return true;

    /* --- poz / durum makinesi --- */
    case 'guard': case 'shield':
      setPose(a, 'guard', o.ms ?? 0);
      if (cmd === 'shield' || o.vfx) vfxShield(side, o.color);
      return true;
    case 'trapready':
      setPose(a, 'trapReady', o.ms ?? 0);
      return true;
    case 'stunned': case 'chained':
      setPose(a, 'stunned', o.ms ?? 900);
      if (cmd === 'chained') vfxChains(side, o.color, (o.ms ?? 900) + 500);
      return true;
    case 'victory':
      clearPose(a); a.victoryAt = W3.sim; setPose(a, 'victory');
      kozCharge(side); a.kozUntil = W3.sim + 900;
      cameraFocus(chestOf(a, 0.5, new THREE.Vector3()), 0.3, o.ms ?? 2600, 700);
      return true;
    case 'defeat':
      clearPose(a); setPose(a, 'defeat');
      return true;
    case 'clear': case 'relax':
      clearPose(a);
      return true;
    case 'stancefor':
      if (o.move === 'D') setPose(a, 'guard');
      else if (o.move === 'T') setPose(a, 'trapReady');
      if (o.koz) kozCharge(side);
      return true;
    case 'trapsnap':
      return trapSnap(side, o);
    case 'kozcharge':
      return kozCharge(side);
    case 'camerafocus': {
      const pt = o.center || !a ? new THREE.Vector3(0, R.target.y, 0) : chestOf(a, 0.5, new THREE.Vector3());
      cameraFocus(pt, o.zoom ?? 0.3, o.ms ?? 700, o.inMs ?? 150);
      return true;
    }
    case 'trauma': case 'shake':
      addTrauma(o.power ?? 0.5, o.dir ?? -a.dir);
      return true;
    case 'hitstop':
      return hitStop(o.ms ?? 90);

    /* --- 3B VFX --- */
    case 'vfxclaw': return vfxClaw(side, o.from || (side === 'p' ? 'e' : 'p'));
    case 'vfxbite': return vfxBite(side, o.from || (side === 'p' ? 'e' : 'p'));
    case 'vfxcontact': return vfxContact(side, o);
    case 'vfxslash': return vfxSlash(side, o.colA, o.colB);
    case 'vfxx': return vfxX(side, o.color);
    case 'vfxshellhit': return vfxShellHit(side);
    case 'vfxshield': return vfxShield(side, o.color, o.ms);
    case 'vfxrune': return vfxRune(side, o.color, !!o.dim);
    case 'vfxchains': return vfxChains(side, o.color, o.ms);
    case 'vfxsparks': {
      const p = o.center && other ? new THREE.Vector3((a.anchor.position.x + other.anchor.position.x) / 2, a.worldH * (o.yf ?? 0.55), 0.05 * R.U) : chestOf(a, o.yf ?? 0.55, new THREE.Vector3());
      W3.fx.burstSparks(p, o.color || '#ffd36b', o.n ?? 18, o.speed ?? 3.2);
      if (o.flash !== false) spawnFlash(p, o.color || '#ffd36b', 0.38, 170, 0.5);
      return true;
    }
    case 'vfxorb': return vfxOrb(side, o.to || (side === 'p' ? 'e' : 'p'), o.color, o.ms);
    case 'vfxwave': return vfxWave(side, o.color);
    case 'vfxburst': return vfxBurst(side, o.color);
    case 'vfxshock': {
      const c = chestOf(a, 0.5, new THREE.Vector3());
      spawnRing(c, '#ffd36b', { r0: 0.05, r1: 1, size: 2, ms: 700, width: 0.05 });
      return kozCharge(side);
    }
    case 'vfxsmoke': smokePuff(a, o.color); return true;
    case 'vfxdash': return vfxDash(side, o.color, o.ms);
    case 'vfxheal': return vfxHeal(side);
    case 'aura': return auraCharge(side, o.color, o.ms);
    case 'vfximpact': return vfxImpact(side, o.color, o.big ?? 1);
    default: {
      const act = startClip(a, cmd, { loop: Boolean(o.loop), speed: o.speed ?? 1, fade: o.fade ?? 0.1 });
      return Boolean(act);
    }
  }
}

// bekçi: maç ekranı varken 3B hâlâ başlamamışsa (kaçmış tetik) yeniden dene
setInterval(() => {
  if (W3.state === 'off' && !document.hidden && document.querySelector('#fP .port.fig[data-ch]')) queueScan();
}, 1500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) queueScan(); });
// boyamadan önce (mikro görev) 2B figür gizlensin → tek kare bile 2B görünmesin
new MutationObserver(() => { try { holdForReady(); } catch (_) {} queueScan(); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-ch', 'data-gear'] });
document.addEventListener('visibilitychange', () => { W3.lastNow = performance.now(); });
window.addEventListener('resize', () => { W3.layoutSig = ''; queueScan(); }, { passive: true });
if (/[?&]s3ddebug\b/.test(location.search)) window.__S3D = { W3, THREE, setPose, CHAR_CONFIG };
// yükleme göstergesi için 0..1: maçtaki iki karakter modeli + arena dokusu + sahne kurulumu
function loadProgress() {
  const chs = [...document.querySelectorAll('.fighter .port.fig[data-ch]')].map(p => p.dataset.ch).filter(c => CHAR_CONFIG[c]);
  if (!chs.length) return 0;
  const pr = W3.prog || {};
  let sum = 0;
  for (const c of chs) sum += (pr[c] ?? 0) * 0.8 + (Object.values(W3.actors).some(a => a && a.ch === c) ? 0.2 : 0);
  const arena = W3.bgReady ? 1 : (W3.prog && W3.prog.arena) || 0;
  return Math.min(W3.shown ? 1 : 0.99, (sum + arena * 0.5) / (chs.length + 0.5));
}
function status() {
  return { state: W3.state, q: W3.quality, pr: W3.renderer ? W3.renderer.getPixelRatio() : 0,
    ms: Math.round(W3.ema), retries: W3.retries || 0, net: W3.netRetries || 0, shown: W3.shown, scans: W3.scans || 0, cache: W3.cacheHits || 0, prog: loadProgress(),
    ports: document.querySelectorAll('.fighter .port.fig[data-ch]').length,
    actors: ['p', 'e'].filter(k => W3.actors[k]).length };
}
// Oyun açılır açılmaz: sahneyi kur, arena dokusunu ve üç karakter modelini menüdeyken arka planda indir
// (önce kayıtlı oyuncu/rakip seçimi). Maç başladığında 3B, indirme beklemeden hemen açılır.
// Menüde çizim yapılmaz (sahne görünmezken tick erken döner), yalnızca indirme ve kurulum.
function preloadAll() {
  if (W3.state === 'failed') return;
  try { if (!bootStage()) return; } catch (_) { return; }
  let pref = {};
  try { pref = JSON.parse(localStorage.getItem('sst-ayar') || '{}') || {}; } catch (_) {}
  const order = [pref.pc, pref.ec, ...Object.keys(CHAR_CONFIG)].filter((c, i, a) => CHAR_CONFIG[c] && a.indexOf(c) === i);
  // yalnız kayıtlı oyuncu + rakip: üçüncü modeli de çözmek iPhone'da ~50 MB fazladan bellek demekti
  // maçta görünecek silahlar da menüdeyken hazırlanır: maç başında elde gecikmeli belirmesin
  Promise.all(order.slice(0, 2).map(c => loadTemplate(c).catch(() => {}))).then(() => {
    const ids = new Set(), rd = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (_) { return {}; } };
    const ay = rd('sst-ayar'), eq = (rd('sst-cuzdan').eq || {})[ay.pc || 'kp'] || {};
    for (const id of Object.values(eq)) if (GEAR_IDS.includes(id)) ids.add(id); // oyuncunun kuşandığı silah ve zırhlar
    if (ay.diff !== 'kolay') ids.add(ay.diff === 'zor' ? 'cift' : 'balta'); // yapay zekanın kuşandığı
    if (ay.diff === 'zor') { ids.add('zirh'); ids.add('bel'); ids.add('cizme'); ids.add('omuz'); ids.add('pelerin'); }
    ids.forEach(id => loadGearAsset(id));
  }).catch(() => {});
}
// index.html için: yerleşim payları ve iki karakter arasındaki en kısa mesafe (px)
const body = (ch, side) => { const c = CHAR_CONFIG[ch]; return c ? { front: c.front[side], back: c.back[side] } : null; };
const near = (pad = 'touch') => { const a = W3.actors.p, b = W3.actors.e; return a && b && W3.rest.ok ? nearDist(a, b, PAD[pad] ?? pad) * W3.rest.k : 0; };
window.Savas3D = Object.freeze({ play, mountAll: queueScan, hitStop, shake, screenOf, burstPx, active, status, preload: preloadAll, body, near, strike: strikeApi, version: '2.7.0' });
queueScan();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preloadAll, { once: true });
else preloadAll();
