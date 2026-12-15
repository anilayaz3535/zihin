/*
 * Savaş Sanatı — Birleşik 3B Arena (savas-3d.js 2.0)
 *
 * - #stage içinde TEK bir WebGLRenderer: iki ayrı port canvas'ı yerine tam ekran, DPI duyarlı sahne.
 * - img/arena-3d.jpg, kamera ışınları üzerine kurulan derinlikli (2.5B) bir sahne yüzeyine projekte edilir:
 *   dinlenme kamerasında CSS arka planıyla piksel piksel çakışır, kamera hareket edince paralaks verir.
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
  url: new URL('./img/arena-3d.jpg', import.meta.url).href,
  w: 1080, h: 1920, posY: 0.62      // index.html layout() ile aynı: cover + %50 %62
};
const SIDE_COLOR = { p: 0x4de0ff, e: 0xffa833 };
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

const CHAR_CONFIG = {
  kp: {
    url: new URL('./models/kizil-pence-animation-core-loopfix.glb', import.meta.url).href, bytes: 1498080,
    height: 1.04, widthScale: 1.04, screenH: 1.65, rim: 0xff7040, idleSpeed: 1.12, breath: 2.55,
    tail: { x: 0.045, len: 0.32, y0: 0.26, y1: 0.54, amp: 0.04, freq: 1.9, wave: 3.0 },
    trail: { a: 0xffe2a6, b: 0xff2a10, stripes: 1, width: 0.20, hand: 'lead' },
    // gard: ön yumruk göğüs hizasında rakibe, arka yumruk çene dibinde; geniş ve alçak duruş
    stance: { crouch: 0.08, spineLean: 0.21, headPitch: -0.15, lArmForward: 1.0, lArmOut: 0.24, lElbowBend: 1.15,
      rArmForward: 0.8, rArmOut: 0.05, rElbowBend: 1.8, stride: 0.36, kneeBend: 0.55,
      handFlex: 0.5, lTwist: -1.2, rTwist: -1.2 }
  },
  dk: {
    url: new URL('./models/demir-kabuk-animation-core-loopfix.glb', import.meta.url).href, bytes: 1189600,
    height: 0.94, widthScale: 1.05, screenH: 1.48, rim: 0x98e08c, idleSpeed: 1.0, breath: 1.35,
    bounce: 0.5, // geniş, parlak kabuk kaide ışığını fazla topluyor: alt yansıma yarıya

    tail: null,
    trail: { a: 0xeaffd8, b: 0x3fbf5a, stripes: 0, width: 0.24, hand: 'lead' },
    stance: { crouch: 0.06, spineLean: 0.15, headPitch: -0.09, lArmForward: 0.9, lArmOut: 0.28, lElbowBend: 1.12,
      rArmForward: 0.78, rArmOut: 0.1, rElbowBend: 1.72, stride: 0.3, kneeBend: 0.46,
      handFlex: 0.45, lTwist: -1.0, rTwist: -1.0 }
  },
  gt: {
    url: new URL('./models/golge-tilki-animation-core-loopfix.glb', import.meta.url).href, bytes: 1295008,
    height: 1.05, widthScale: 0.91, screenH: 1.61, rim: 0xc096ff, idleSpeed: 1.18, breath: 2.9,
    tail: { x: 0.05, len: 0.43, y0: 0.13, y1: 0.54, amp: 0.058, freq: 2.4, wave: 2.6 },
    trail: { a: 0xf3eeff, b: 0x8a4dff, stripes: 0, width: 0.11, hand: 'rear' },
    stance: { crouch: 0.085, spineLean: 0.25, headPitch: -0.16, lArmForward: 1.02, lArmOut: 0.2, lElbowBend: 1.15,
      rArmForward: 0.8, rArmOut: 0.05, rElbowBend: 1.75, stride: 0.38, kneeBend: 0.58,
      handFlex: 0.5, lTwist: -1.2, rTwist: -1.2 }
  }
};

// Tripo bipedleri yaw=0'da +X'e bakar. 3/4 savaş profili: oyuncu sağa, rakip sola, ikisi de hafif kameraya.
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
  bg: null, bgMat: null, bgTex: null, bgReady: false,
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
const ASSET_V = '1';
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
        float ac = 1.0 - abs(vV);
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
        float fr = pow(1.0 - abs(dot(n, v)), 2.2);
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
        float a = pow(fy, 2.2) * streak * uA * smoothstep(0.0, 0.06, vUv.y + 0.02);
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
        float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5);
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
  constructor({ max = 256, mode = 'soft', gravity = [0, -6, 0], drag = 1.2, streak = 0, grow = 0, normal = false }) {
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
      ? 'float a = pow(1.0 - abs(vUv.x - 0.5) * 2.0, 1.4) * smoothstep(0.0, 0.7, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y)); vec3 col = mix(vCol, vec3(1.0), a * a * 0.7) * 1.8;'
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
      transparent: true, depthWrite: false,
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
    this.lightT = { t0: W3.sim, ms, peak: peak * 0.22 * Math.pow(U, 1.5) };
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
  loadArena();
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
  Object.assign(W3, { bg: null, bgMat: null, bgTex: null, bgReady: false, shown: false, layoutSig: '',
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
  Object.assign(R, { W, H, k, wpx, footY, U });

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
    P.baseI = 0.42 * Math.pow(U, 1.5);
  }
  W3.ambient.material.uniforms.uScale.value = U;
  for (const side of ['p', 'e']) if (W3.actors[side]) placeActorScale(W3.actors[side]);

  if (W3.bgReady) buildBackdrop(game, st);
  R.ok = true;
  return true;
}

// arena-3d.jpg'yi CSS 'cover %50 %62' dikdörtgenine birebir oturan, kamera ışınları üzerinde derinlik verilmiş ızgaraya yerleştirir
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
        uniform float uTime; uniform vec4 uTail; uniform vec3 uTailY; uniform float uTailAmp;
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
          transformed.x += sin(ph * 0.5) * uTailAmp * 0.25 * tw2;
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
      uTailY: { value: new THREE.Vector3(t?.y0 ?? 0, t?.y1 ?? 1, t?.wave ?? 3) }, uTailAmp: { value: t?.amp ?? 0 },
      uRim: { value: new THREE.Color(cfg.rim) }, uRimStr: { value: 0.2 }, uFlash: { value: new THREE.Vector3() },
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
   (silah sağ ele, miğfer başa, zırh göğüse, omuzluklar üst kollara). Pelerin gerçek kumaş gibi simüle edilir.
   Şövalye takımı: cilalı çelik, altın kakma ve zambak armaları, mavi deri kabzalar, ışıyan mavi mücevherler,
   beyaz tüy sorguçlu kanatlı miğfer, armalı kraliyet mavisi pelerin. Modeller koddan üretilir.
   Ölçüler bağlama (bind) pozundaki köşe noktalarından ölçülür; üç karakterin farklı gövdesine oturur. */
const GEAR_IDS = ['kilic', 'balta', 'cekic', 'migfer', 'zirh', 'pelerin'];

/* ---------- prosedürel dokular ---------- */
function gearRng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function gearCanvas(n, draw, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'); draw(g, n, gearRng(seed)); return c;
}
function gearTexture(c, srgb, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true; return t;
}
function speckle(g, n, R, count, cols, size = [0.5, 2.5]) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = cols[(R() * cols.length) | 0];
    g.globalAlpha = 0.05 + R() * 0.25;
    const s = size[0] + R() * (size[1] - size[0]);
    g.fillRect(R() * n, R() * n, s, s);
  }
  g.globalAlpha = 1;
}
function gearTextures() {
  if (W3.gearTex) return W3.gearTex;
  const T = {};
  // metal: fırçalanmış yüzey + çizikler (pürüzlülük ve kabartma için gri tonlu)
  const metal = gearCanvas(256, (g, n, R) => {
    g.fillStyle = '#7c7c7c'; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y++) { g.globalAlpha = 0.08 + R() * 0.12; g.fillStyle = R() < 0.5 ? '#5a5a5a' : '#a0a0a0'; g.fillRect(0, y, n, 1); }
    speckle(g, n, R, 900, ['#404040', '#b0b0b0']);
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.25 + R() * 0.5; g.strokeStyle = R() < 0.6 ? '#d8d8d8' : '#2e2e2e'; g.lineWidth = 0.5 + R();
      const x = R() * n, y = R() * n, a = R() * Math.PI, l = 6 + R() * 40;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    g.globalAlpha = 1;
  }, 11);
  T.metal = gearTexture(metal, false, 1, 1);
  // kir/aşınma: renk haritası (beyaz taban, girintilerde koyulaşma lekeleri)
  const grime = gearCanvas(256, (g, n, R) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 60; i++) {
      const x = R() * n, y = R() * n, r = 8 + R() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(70,60,50,${0.1 + R() * 0.18})`); gr.addColorStop(1, 'rgba(70,60,50,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    speckle(g, n, R, 600, ['#8a7a6a', '#ffffff', '#5a5048']);
  }, 23);
  T.grime = gearTexture(grime, true);
  // bronz: sıcak ton + yeşil patina lekeleri
  const bronze = gearCanvas(256, (g, n, R) => {
    g.fillStyle = '#b8823e'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 46; i++) {
      const x = R() * n, y = R() * n, r = 6 + R() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r);
      const pat = R() < 0.45;
      gr.addColorStop(0, pat ? `rgba(70,120,95,${0.25 + R() * 0.3})` : `rgba(60,34,14,${0.2 + R() * 0.25})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    speckle(g, n, R, 1400, ['#e2b06a', '#6a4520', '#d49a52']);
  }, 37);
  T.bronze = gearTexture(bronze, true);
  // deri: kahverengi, gözenekli; çapraz sargı şeritleri (torna UV'sinde sarmal görünür)
  const leather = gearCanvas(256, (g, n, R) => {
    g.fillStyle = '#5b3520'; g.fillRect(0, 0, n, n);
    speckle(g, n, R, 3000, ['#3a1f10', '#7a4a2c', '#4a2a18'], [0.6, 2]);
    g.save(); g.translate(n / 2, n / 2); g.rotate(-0.35); g.translate(-n, -n);
    for (let y = 0; y < n * 2; y += n / 6) {
      const gr = g.createLinearGradient(0, y, 0, y + n / 6);
      gr.addColorStop(0, 'rgba(20,8,2,.75)'); gr.addColorStop(0.18, 'rgba(140,90,55,.35)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,8,2,.55)');
      g.fillStyle = gr; g.fillRect(0, y, n * 2, n / 6);
    }
    g.restore();
  }, 41);
  T.leather = gearTexture(leather, true, 1, 1);
  // ahşap: boyuna lifler ve budaklar
  const wood = gearCanvas(256, (g, n, R) => {
    g.fillStyle = '#6a4224'; g.fillRect(0, 0, n, n);
    for (let x = 0; x < n; x += 1) { g.globalAlpha = 0.1 + R() * 0.3; g.fillStyle = R() < 0.5 ? '#3e2412' : '#8a5a32'; g.fillRect(x, 0, 1 + (R() * 2 | 0), n); }
    g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const x = R() * n, y = R() * n; g.strokeStyle = 'rgba(40,20,8,.6)'; g.lineWidth = 1.2;
      for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(x, y, k * 2.2, k * 6, 0, 0, Math.PI * 2); g.stroke(); }
    }
  }, 53);
  T.wood = gearTexture(wood, true, 1, 1);
  // keskin kenar: dövme koyu demirden parlatılmış ağza geçiş (balta ağzı)
  const edge = gearCanvas(256, (g, n, R) => {
    const gr = g.createLinearGradient(0, 0, n, 0);
    gr.addColorStop(0, '#4a4f58'); gr.addColorStop(0.62, '#646b76'); gr.addColorStop(0.8, '#c9d0da'); gr.addColorStop(1, '#f4f7fb');
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 26; i++) { // çekiç izleri
      const x = R() * n * 0.7, y = R() * n, r = 5 + R() * 9, h = g.createRadialGradient(x, y, 0, x, y, r);
      h.addColorStop(0, 'rgba(255,255,255,.12)'); h.addColorStop(0.7, 'rgba(0,0,0,.12)'); h.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    speckle(g, n, R, 700, ['#2a2d33', '#9aa2ad']);
  }, 61);
  T.edge = gearTexture(edge, true);
  // rün: koyu taş üzerinde parlayan mor işaret (ışıma haritası)
  const rune = gearCanvas(256, (g, n) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, n, n);
    g.strokeStyle = '#fff'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 18;
    g.beginPath(); g.moveTo(128, 34); g.lineTo(128, 222); g.moveTo(128, 70); g.lineTo(186, 120); g.lineTo(128, 160); g.moveTo(128, 110); g.lineTo(72, 72); g.moveTo(128, 182); g.lineTo(76, 214); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.stroke();
  });
  T.rune = gearTexture(rune, true);
  // armalı zambak (fleur-de-lis): sağ yarı eğrileri; tuval ve geometri ortak kullanır
  // pelerin kumaşı: kraliyet mavisi dokuma, altın işlemeli etek/yan şeritler, sırtta altın zambak arması (v=1 yaka)
  const cloth = gearCanvas(512, (g, n, R) => {
    const bg = g.createLinearGradient(0, 0, 0, n); bg.addColorStop(0, '#1a3684'); bg.addColorStop(1, '#122a6a');
    g.fillStyle = bg; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 2) { g.fillStyle = `rgba(0,0,20,${0.05 + R() * 0.05})`; g.fillRect(0, y, n, 1); }
    for (let x = 0; x < n; x += 2) { g.fillStyle = `rgba(140,170,255,${0.02 + R() * 0.04})`; g.fillRect(x, 0, 1, n); }
    speckle(g, n, R, 2500, ['#0c1c4c', '#3554a8'], [0.5, 1.6]);
    const band = (x, y, w, h, horiz) => {
      g.fillStyle = '#0d1a44'; g.fillRect(x, y, w, h);
      g.fillStyle = '#d8a63a'; const t = Math.max(2, Math.min(w, h) * 0.12);
      if (horiz) { g.fillRect(x, y + t, w, t * 0.6); g.fillRect(x, y + h - t * 1.6, w, t * 0.6); }
      else { g.fillRect(x + t, y, t * 0.6, h); g.fillRect(x + w - t * 1.6, y, t * 0.6, h); }
      g.strokeStyle = '#f0c85a'; g.lineWidth = Math.max(1.5, t * 0.45);
      const L = horiz ? w : h, S = horiz ? h : w, step = S * 0.9;
      for (let s = 0; s < L; s += step) {
        g.beginPath();
        if (horiz) { const cx = x + s + step / 2, cy = y + h / 2; g.moveTo(cx - step * 0.32, cy); g.lineTo(cx, cy - S * 0.22); g.lineTo(cx + step * 0.32, cy); g.lineTo(cx, cy + S * 0.22); g.closePath(); }
        else { const cy = y + s + step / 2, cx = x + w / 2; g.moveTo(cx, cy - step * 0.32); g.lineTo(cx + S * 0.22, cy); g.lineTo(cx, cy + step * 0.32); g.lineTo(cx - S * 0.22, cy); g.closePath(); }
        g.stroke();
      }
    };
    band(0, n * 0.9, n, n * 0.1, true);
    band(0, 0, n * 0.05, n * 0.9, false); band(n * 0.95, 0, n * 0.05, n * 0.9, false);
    // sırt arması: kalkan içinde altın zambak (tuval y aşağı; v=1 yaka => üstte)
    g.save(); g.translate(n / 2, n * 0.4);
    const sw = n * 0.16;
    g.beginPath(); g.moveTo(-sw, -sw * 1.1); g.lineTo(sw, -sw * 1.1); g.lineTo(sw, sw * 0.2); g.quadraticCurveTo(sw, sw * 1.0, 0, sw * 1.45); g.quadraticCurveTo(-sw, sw * 1.0, -sw, sw * 0.2); g.closePath();
    g.fillStyle = '#0d1a44'; g.fill(); g.lineWidth = n * 0.012; g.strokeStyle = '#e8b84a'; g.stroke();
    g.scale(sw * 0.85, -sw * 0.85); g.translate(0, -0.35);
    const fp = fleurPts(10); g.beginPath(); fp.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    const fg = g.createLinearGradient(0, 1, 0, -0.4); fg.addColorStop(0, '#ffe08a'); fg.addColorStop(1, '#c48a24');
    g.fillStyle = fg; g.fill(); g.lineWidth = 0.03; g.strokeStyle = '#7a5210'; g.stroke();
    g.restore();
  }, 71);
  T.cloth = gearTexture(cloth, true);
  // sorguç tüyü: beyaz telekler, uçlara doğru mavi (u: uzunluk, v: genişlik)
  const plume = gearCanvas(256, (g, n, R) => {
    const gr = g.createLinearGradient(0, 0, n, 0); gr.addColorStop(0, '#f4f6fb'); gr.addColorStop(0.72, '#e6ecf8'); gr.addColorStop(1, '#3d64c8');
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 1400; i++) { const x = R() * n, y = R() * n; g.globalAlpha = 0.15 + R() * 0.35; g.strokeStyle = R() < 0.5 ? '#9aa6c0' : '#ffffff'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + R() * 8, y + (y < n / 2 ? -1 : 1) * (6 + R() * 6)); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(120,130,150,.5)'; g.fillRect(0, n / 2 - 1.5, n, 3); // sap
  }, 83);
  T.plume = gearTexture(plume, true);
  // mavi deri kabza
  const grip = gearCanvas(256, (g, n, R) => {
    g.fillStyle = '#1e3270'; g.fillRect(0, 0, n, n);
    speckle(g, n, R, 3000, ['#0e1a40', '#3450a0', '#162860'], [0.6, 2]);
    g.save(); g.translate(n / 2, n / 2); g.rotate(-0.35); g.translate(-n, -n);
    for (let y = 0; y < n * 2; y += n / 6) {
      const gr = g.createLinearGradient(0, y, 0, y + n / 6);
      gr.addColorStop(0, 'rgba(4,8,24,.75)'); gr.addColorStop(0.18, 'rgba(120,150,230,.3)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(4,8,24,.55)');
      g.fillStyle = gr; g.fillRect(0, y, n * 2, n / 6);
    }
    g.restore();
  }, 43);
  T.grip = gearTexture(grip, true);
  W3.gearTex = T;
  return T;
}
// zambak: yarım eğri örneklenip aynalanır; birim yükseklik (y: -0.4..1)
function fleurPts(k = 8) {
  const segs = [[[0, 1], [0.2, 0.62], [0.1, 0.28]], [[0.1, 0.28], [0.3, 0.58], [0.56, 0.62]], [[0.56, 0.62], [0.8, 0.6], [0.7, 0.38]], [[0.7, 0.38], [0.62, 0.22], [0.36, 0.2]],
    [[0.36, 0.2], [0.36, 0.2], [0.36, 0.12]], [[0.36, 0.12], [0.36, 0.04], [0.36, 0.04]], [[0.36, 0.04], [0.14, 0.04], [0.14, 0.04]], [[0.14, 0.04], [0.22, -0.2], [0.36, -0.36]], [[0.36, -0.36], [0.12, -0.32], [0, -0.16]]];
  const R = [];
  for (const [a, c, b] of segs) for (let i = (R.length ? 1 : 0); i <= k; i++) { const t = i / k, u = 1 - t; R.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
  const Lh = R.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  return R.concat(Lh);
}
function fleurGeo(size, depth) {
  const sh = new THREE.Shape(); fleurPts(8).forEach(([x, y], i) => i ? sh.lineTo(x * size, y * size) : sh.moveTo(x * size, y * size));
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.5, bevelSize: size * 0.025, bevelSegments: 2, curveSegments: 6 });
  return geo;
}
function gearMats() {
  if (W3.gearMats) return W3.gearMats;
  const T = gearTextures();
  // cilalı şövalye çeliği: ayna gibi, ince fırça izleri; altın: parlak kakma
  const plate = (color, rough) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 3.2, roughnessMap: T.metal, bumpMap: T.metal, bumpScale: 0.1 });
  const glow = (color) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.userData.glow = true; return m; };
  W3.gearMats = {
    steel: plate(0xd4dbe6, 0.34),
    iron: plate(0xc8d0dc, 0.36),
    dark: plate(0x7c879a, 0.4),
    edge: plate(0xe6ebf2, 0.28),
    bronze: plate(0xf3c266, 0.3),
    gold: plate(0xffcf70, 0.28),
    leather: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.62, map: T.grip, bumpMap: T.grip, bumpScale: 2.2 }),
    wood: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.55, map: T.wood, bumpMap: T.wood, bumpScale: 1.4 }),
    gem: new THREE.MeshPhysicalMaterial({ color: 0x2f6bff, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x1a48ff, emissiveIntensity: 0.9 }),
    gemGlow: glow(0x6f9dff),
    plume: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.75, map: T.plume, side: THREE.DoubleSide }),
    cape: new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: T.cloth, roughness: 0.8, metalness: 0, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0x8fb0ff), side: THREE.FrontSide }),
    lining: new THREE.MeshStandardMaterial({ color: 0x8a6420, roughness: 0.55, metalness: 0.2, side: THREE.BackSide })
  };
  return W3.gearMats;
}

/* ---------- geometri yardımcıları ---------- */
// torna (lathe): [r, y] noktaları; ölçek s ile
function lathe(pts, s, seg = 28) { return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r) * s, y * s)), seg); }
// sargı kabartmalı sap: yarıçap r, y0..y1, n sargı
function wrapLathe(r, y0, y1, n, s) {
  const pts = [], N = n * 6;
  pts.push([r * 0.85, y0]);
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([r * (1 + 0.09 * Math.abs(Math.sin(t * n * Math.PI))), y0 + (y1 - y0) * t]); }
  pts.push([r * 0.85, y1]);
  return lathe(pts, s, 22);
}
// düzlemsel UV (geometri koordinatından)
function planarUV(geo, ax = 'x', ay = 'y', k = 1, ox = 0, oy = 0) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p['get' + ax.toUpperCase()](i) * k + ox; uv[i * 2 + 1] = p['get' + ay.toUpperCase()](i) * k + oy; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
// yuvarlatılmış kutu
function roundedBox(w, h, d, r, seg = 4) {
  const geo = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(THREE.MathUtils.clamp(v.x, -ix, ix), THREE.MathUtils.clamp(v.y, -iy, iy), THREE.MathUtils.clamp(v.z, -iz, iz));
    v.sub(c); if (v.lengthSq() > 0) v.setLength(r); v.add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
function mesh(geo, mat, parent, pos, rot, scl) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scl) (typeof scl === 'number' ? m.scale.setScalar(scl) : m.scale.set(scl[0], scl[1], scl[2]));
  if (parent) parent.add(m);
  return m;
}
function rivets(parent, pts, r, mat) {
  const geo = new THREE.SphereGeometry(r, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const im = new THREE.InstancedMesh(geo, mat, pts.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  pts.forEach(([p, n], i) => { q.setFromUnitVectors(up, n.clone().normalize()); m4.compose(p, q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); });
  im.frustumCulled = false; parent.add(im); return im;
}

/* ---------- silahlar (yerel +Y: bıçak yönü, tutuş merkezi orijinde; L: karakter boyu) ---------- */
// dövme bıçak: elmas kesit + oluk, sivri uç
function bladeGeo(len, w0, th, y0) {
  const N = 16, pos = [], uv = [], idx = [];
  const prof = t => {
    let w = w0 * (1 - 0.22 * t); if (t > 0.82) w *= Math.max(0.02, (1 - t) / 0.18);
    const f = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.12), d = th * (1 - 0.35 * t);
    const top = [[w, 0], [w * 0.55, d * 0.8], [w * 0.22, d], [0, d * (1 - 0.45 * f)], [-w * 0.22, d], [-w * 0.55, d * 0.8], [-w, 0]];
    return top.concat(top.slice(1, -1).reverse().map(([x, z]) => [x, -z]));
  };
  const K = prof(0).length;
  for (let i = 0; i <= N; i++) { const t = i / N, y = y0 + len * t, P = prof(t); P.forEach(([x, z], k) => { pos.push(x, y, z); uv.push(k / K, t * 3); }); }
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K, c = a + K, d = b + K; idx.push(a, c, b, b, c, d); }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo = geo.toNonIndexed(); geo.computeVertexNormals();
  return geo;
}
// ışıyan mavi mücevher (parıltı katmanında)
function gemAt(g, M, r, pos, scl) { const m = mesh(new THREE.SphereGeometry(r, 18, 12), M.gem, g, pos, null, scl); m.layers.enable(BLOOM_LAYER); return m; }
function gearWeapon(id, L, M) {
  const g = new THREE.Group();
  if (id === 'kilic') {
    // şövalye uzun kılıcı: mavi deri kabza, tekerlek topuz, düz haç siper, ayna cilalı bıçak
    mesh(wrapLathe(0.0118, -0.06, 0.05, 8, L), M.leather, g);
    mesh(lathe([[0.009, -0.062], [0.0135, -0.064], [0.0125, -0.07], [0.007, -0.072]], L, 20), M.gold, g);
    mesh(lathe([[0.009, 0.048], [0.0135, 0.05], [0.0125, 0.056], [0.008, 0.058]], L, 20), M.gold, g);
    const pm = mesh(new THREE.CylinderGeometry(0.021 * L, 0.021 * L, 0.012 * L, 28), M.gold, g, [0, -0.086 * L, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.TorusGeometry(0.019 * L, 0.0035 * L, 8, 28), M.gold, g, [0, -0.086 * L, 0], null, [1, 1, 1.6]);
    for (const sz of [-1, 1]) gemAt(g, M, 0.0085 * L, [0, -0.086 * L, sz * 0.0055 * L], [1, 1, 0.5]);
    mesh(new THREE.ConeGeometry(0.006 * L, 0.012 * L, 12), M.gold, g, [0, -0.111 * L, 0], [Math.PI, 0, 0]);
    pm.userData.k = 1;
    // haç siper: incelen kollar, uçlarda üçlü yonca
    const gy = 0.064 * L;
    mesh(lathe([[0.004, -0.095], [0.0085, -0.07], [0.0095, -0.02], [0.012, 0], [0.0095, 0.02], [0.0085, 0.07], [0.004, 0.095]], L, 12), M.gold, g, [0, gy, 0], [0, 0, Math.PI / 2], [1, 1, 0.8]);
    for (const sx of [-1, 1]) {
      for (const [dx, dy] of [[0.004, 0.012], [0.016, 0], [0.004, -0.012]]) mesh(new THREE.SphereGeometry(0.0075 * L, 14, 10), M.gold, g, [sx * (0.095 + dx) * L, gy + dy * L, 0], null, [1, 1, 0.7]);
    }
    mesh(roundedBox(0.03 * L, 0.03 * L, 0.016 * L, 0.006 * L, 3), M.gold, g, [0, gy, 0], [0, 0, Math.PI / 4]);
    for (const sz of [-1, 1]) gemAt(g, M, 0.0075 * L, [0, gy, sz * 0.0075 * L], [1, 1, 0.45]);
    mesh(bladeGeo(0.43 * L, 0.02 * L, 0.0056 * L, 0.074 * L), M.steel, g);
    // bıçak kökünde altın zambak kakma (iki yüz)
    for (const sz of [-1, 1]) { const f = mesh(fleurGeo(0.026 * L, 0.0008 * L), M.gold, g, [0, 0.088 * L, sz * 0.0052 * L], [0, sz < 0 ? Math.PI : 0, 0]); f.scale.set(0.7, 1, 1); }
  } else if (id === 'balta') {
    // şövalye savaş baltası: cilalı sakallı baş, altın kakma sırt, mavi sargılı sap
    mesh(lathe([[0, -0.1], [0.012, -0.1], [0.0142, -0.085], [0.0134, 0.1], [0.0122, 0.3], [0.013, 0.43], [0, 0.435]], L, 18), M.wood, g);
    mesh(wrapLathe(0.0156, -0.075, 0.04, 6, L), M.leather, g);
    mesh(wrapLathe(0.0148, 0.16, 0.22, 3, L), M.leather, g);
    mesh(lathe([[0, -0.118], [0.009, -0.118], [0.017, -0.106], [0.016, -0.095], [0.0135, -0.09]], L, 20), M.gold, g);
    gemAt(g, M, 0.006 * L, [0, -0.12 * L, 0]);
    for (const y of [0.048, 0.15, 0.232, 0.3]) mesh(new THREE.TorusGeometry(0.0142 * L, 0.0026 * L, 8, 24), M.gold, g, [0, y * L, 0], [Math.PI / 2, 0, 0]);
    const sh = new THREE.Shape();
    sh.moveTo(0.012, 0.036); sh.lineTo(0.05, 0.036);
    sh.quadraticCurveTo(0.1, 0.048, 0.138, 0.085);
    sh.quadraticCurveTo(0.176, 0.02, 0.164, -0.045);
    sh.quadraticCurveTo(0.15, -0.098, 0.122, -0.12);
    sh.quadraticCurveTo(0.094, -0.085, 0.06, -0.048);
    sh.quadraticCurveTo(0.04, -0.036, 0.012, -0.036); sh.lineTo(0.012, 0.036);
    const hg = new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 3, curveSegments: 22 });
    hg.translate(0, 0, -0.008);
    { const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = THREE.MathUtils.clamp((x - 0.04) / 0.13, 0, 1); p.setZ(i, p.getZ(i) * (1 - 0.85 * k * k * (3 - 2 * k))); } hg.computeVertexNormals(); }
    hg.scale(L, L, L);
    const hy = 0.355 * L;
    mesh(hg, M.steel, g, [0, hy, 0]);
    // altın kenar şeridi (sırt boyunca) ve yüzlerde zambak
    const tr = new THREE.CatmullRomCurve3([[0.05, 0.034], [0.1, 0.046], [0.136, 0.08]].map(([x, y]) => new THREE.Vector3(x * L, hy + y * L, 0)));
    mesh(new THREE.TubeGeometry(tr, 16, 0.004 * L, 8), M.gold, g, null, null, [1, 1, 2.2]);
    const tb = new THREE.CatmullRomCurve3([[0.06, -0.046], [0.094, -0.083], [0.12, -0.116]].map(([x, y]) => new THREE.Vector3(x * L, hy + y * L, 0)));
    mesh(new THREE.TubeGeometry(tb, 16, 0.004 * L, 8), M.gold, g, null, null, [1, 1, 2.2]);
    for (const sz of [-1, 1]) mesh(fleurGeo(0.032 * L, 0.001 * L), M.gold, g, [0.075 * L, hy - 0.012 * L, sz * 0.0105 * L], [0, sz < 0 ? Math.PI : 0, 0]);
    mesh(lathe([[0.0165, -0.044], [0.0205, -0.04], [0.0215, 0.04], [0.0165, 0.044]], L, 20), M.gold, g, [0, hy, 0]);
    mesh(new THREE.ConeGeometry(0.012 * L, 0.05 * L, 4), M.steel, g, [-0.04 * L, hy, 0], [0, Math.PI / 4, Math.PI / 2], [1, 1, 0.6]);
    mesh(new THREE.ConeGeometry(0.008 * L, 0.04 * L, 4), M.steel, g, [0, 0.455 * L, 0], [0, Math.PI / 4, 0]);
  } else {
    // şövalye savaş çekici: çelik sap, altın bantlar, sekizgen yüzler, iki yanda altın zambak arması
    mesh(lathe([[0, -0.1], [0.0105, -0.1], [0.0115, 0.34], [0.016, 0.355], [0, 0.36]], L, 16), M.dark, g);
    mesh(wrapLathe(0.015, -0.08, 0.04, 6, L), M.leather, g);
    mesh(lathe([[0, -0.13], [0.006, -0.128], [0.017, -0.106], [0.016, -0.095], [0.012, -0.09]], L, 8), M.gold, g);
    gemAt(g, M, 0.006 * L, [0, -0.133 * L, 0]);
    for (const y of [0.05, 0.2]) mesh(new THREE.TorusGeometry(0.0125 * L, 0.0028 * L, 8, 22), M.gold, g, [0, y * L, 0], [Math.PI / 2, 0, 0]);
    for (const sx of [-1, 1]) mesh(roundedBox(0.007 * L, 0.07 * L, 0.028 * L, 0.003 * L, 2), M.gold, g, [sx * 0.012 * L, 0.33 * L, 0]);
    const hy = 0.4 * L, head = new THREE.Group(); head.position.y = hy; g.add(head);
    mesh(roundedBox(0.12 * L, 0.08 * L, 0.08 * L, 0.012 * L), M.iron, head);
    for (const sx of [-1, 1]) {
      mesh(new THREE.CylinderGeometry(0.05 * L, 0.045 * L, 0.028 * L, 8, 1), M.dark, head, [sx * 0.068 * L, 0, 0], [0, 0, -sx * Math.PI / 2]).rotateY(Math.PI / 8);
      mesh(new THREE.CylinderGeometry(0.042 * L, 0.047 * L, 0.008 * L, 8, 1), M.steel, head, [sx * 0.085 * L, 0, 0], [0, 0, -sx * Math.PI / 2]).rotateY(Math.PI / 8);
      mesh(roundedBox(0.01 * L, 0.088 * L, 0.088 * L, 0.004 * L, 2), M.gold, head, [sx * 0.04 * L, 0, 0]);
    }
    for (const sz of [-1, 1]) {
      mesh(fleurGeo(0.048 * L, 0.0015 * L), M.gold, head, [0, -0.012 * L, sz * 0.0405 * L], [0, sz < 0 ? Math.PI : 0, 0]);
      gemAt(head, M, 0.0055 * L, [0, 0.008 * L, sz * 0.043 * L], [1, 1, 0.5]);
    }
    mesh(new THREE.ConeGeometry(0.014 * L, 0.055 * L, 4), M.steel, head, [0, 0.065 * L, 0], [0, Math.PI / 4, 0]);
  }
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return g;
}

/* ---------- şövalye miğferi (kanonik: ileri +Z, yukarı +Y; birim yarıçap): açık yüzlü, kanatlı, tüy sorguçlu ---------- */
const _rbX = new THREE.Vector3(1, 0, 0);
function ribbonGeo(curve, w0, w1, n, twist) {
  const pos = [], uv = [], idx = [], P = curve.getSpacedPoints(n), side = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n, tg = curve.getTangentAt(Math.min(0.999, t)), w = (w0 + (w1 - w0) * t) * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) ** 0.5;
    side.crossVectors(tg, _rbX).normalize().applyAxisAngle(tg, twist * t);
    pos.push(P[i].x - side.x * w, P[i].y - side.y * w, P[i].z - side.z * w, P[i].x + side.x * w, P[i].y + side.y * w, P[i].z + side.z * w);
    uv.push(t, 0, t, 1);
    if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
function helmetGroup(M, ears) {
  const g = new THREE.Group();
  mesh(lathe([[0, 1.0], [0.2, 0.985], [0.45, 0.9], [0.68, 0.74], [0.86, 0.52], [0.97, 0.27], [1.02, 0.04], [1.04, -0.1]], 1, 48), M.steel, g).material.side = THREE.DoubleSide;
  // enselik: arkada aşağı ve dışa açılan plaka
  const ng = new THREE.SphereGeometry(1.05, 28, 8, Math.PI * 1.08, Math.PI * 0.84, Math.PI * 0.52, Math.PI * 0.2), np = ng.attributes.position;
  for (let i = 0; i < np.count; i++) { const y = np.getY(i), k = 1 + Math.max(0, -y - 0.05) * 0.45; np.setX(i, np.getX(i) * k); np.setZ(i, np.getZ(i) * k); }
  ng.computeVertexNormals(); mesh(ng, M.steel, g).material.side = THREE.DoubleSide;
  const nb = []; for (let i = 0; i <= 20; i++) { const ph = Math.PI * 1.08 + Math.PI * 0.84 * i / 20, th = Math.PI * 0.72, r = 1.05 * (1 + (Math.cos(th) * -1.05 - 0.05) * 0.45); nb.push(new THREE.Vector3(-Math.cos(ph) * Math.sin(th) * r, Math.cos(th) * 1.05, Math.sin(ph) * Math.sin(th) * r)); }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nb), 30, 0.03, 8), M.gold, g);
  // altın alın bandı, perçinler, tepe sırtı
  mesh(lathe([[1.03, -0.13], [1.068, -0.11], [1.074, 0.03], [1.036, 0.06]], 1, 48), M.gold, g);
  const rv = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); rv.push([n.clone().multiplyScalar(1.074).setY(-0.04), n]); }
  rivets(g, rv, 0.03, M.steel);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.5, 0.88), new THREE.Vector3(0, 0.88, 0.5), new THREE.Vector3(0, 1.02, 0), new THREE.Vector3(0, 0.88, -0.5), new THREE.Vector3(0, 0.55, -0.85)]), 30, 0.035, 8), M.gold, g);
  for (const s of [-1, 1]) mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.62, 0.62, 0.62), new THREE.Vector3(s * 0.4, 0.92, 0.32), new THREE.Vector3(s * 0.2, 1.0, 0)].map(v => v.normalize().multiplyScalar(1.01))), 20, 0.022, 6), M.gold, g);
  // alında altın zambak + mücevher
  const fl = mesh(fleurGeo(0.3, 0.02), M.gold, g, [0, 0.12, 1.02], [-0.32, 0, 0]);
  gemAt(g, M, 0.055, [0, 0.03, 1.09], [1, 1, 0.6]);
  // şakaklarda altın kanatlar: geriye ve yukarı süzülen dört tüy
  for (const s of [-1, 1]) {
    const wg = new THREE.Group(); wg.position.set(s * 1.03, -0.02, 0.18); wg.rotation.y = Math.PI / 2; wg.rotation.x = 0; g.add(wg);
    for (let k = 0; k < 4; k++) {
      const len = 0.8 - k * 0.12, ang = 0.7 - k * 0.2, w = 0.09 - k * 0.01, sh = new THREE.Shape();
      const tx = Math.cos(ang) * len, ty = Math.sin(ang) * len, nx = -Math.sin(ang) * w, ny = Math.cos(ang) * w;
      sh.moveTo(0, 0); sh.quadraticCurveTo(tx * 0.5 + nx * 1.6, ty * 0.5 + ny * 1.6, tx, ty); sh.quadraticCurveTo(tx * 0.55 - nx * 0.6, ty * 0.55 - ny * 0.6, 0, -0.02);
      const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 10 });
      mesh(fg, M.gold, wg, [0, 0, s * k * 0.012 - 0.01]);
    }
  }
  // yanak plakaları (kulaklı karakterde kısa)
  for (const s of [-1, 1]) {
    const cg = new THREE.SphereGeometry(1.06, 16, 8, Math.PI / 2 + s * 0.62 - 0.36, 0.72, Math.PI * 0.53, Math.PI * (ears ? 0.17 : 0.22));
    mesh(cg, M.steel, g).material.side = THREE.DoubleSide;
  }
  // tüy sorguç: tepeden geriye akan beyaz-mavi tüyler
  const so = new THREE.Vector3(0, 0.86, -0.5);
  mesh(lathe([[0.05, -0.04], [0.075, 0.0], [0.07, 0.12], [0.05, 0.16]], 1, 16), M.gold, g, [so.x, so.y, so.z], [-0.6, 0, 0]);
  for (let k = 0; k < 11; k++) {
    const sx = (k - 5) * 0.04, R = gearRng(97 + k), lift = 0.42 + R() * 0.16, back = 1.25 + R() * 0.35;
    const c = new THREE.CatmullRomCurve3([so.clone().add(new THREE.Vector3(sx * 0.5, 0.08, -0.03)), new THREE.Vector3(sx * 1.4, so.y + lift, so.z - back * 0.35), new THREE.Vector3(sx * 2.2, so.y + lift * 0.75, so.z - back * 0.75), new THREE.Vector3(sx * 2.6, so.y + lift * 0.1 - 0.12, so.z - back)]);
    mesh(ribbonGeo(c, 0.13, 0.08, 18, (k - 5) * 0.12), M.plume, g);
  }
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return g;
}

/* ---------- göğüs zırhı (kanonik; rx yarı genişlik, hy yarı yükseklik, fd ön derinlik) ---------- */
function cuirassGroup(M, rx, hy, fd) {
  const g = new THREE.Group();
  const th0 = Math.PI * 0.14, th1 = Math.PI * 0.78;
  const shape = (x, y, z) => { // kas kabartmalı göğüs: orta sırt + iki göğüs kabarıklığı
    const ridge = 0.05 * Math.exp(-(x * x) / 0.012);
    const pec = 0.07 * Math.exp(-(((Math.abs(x) - 0.42) ** 2) + ((y - 0.28) ** 2)) / 0.06);
    const abs = 0.025 * Math.exp(-((x * x) / 0.05 + ((y + 0.25) ** 2) / 0.03));
    return z * (1 + ridge + pec + abs);
  };
  const geo = new THREE.SphereGeometry(1, 44, 26, 0, Math.PI, th0, th1 - th0), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * rx, y * hy, shape(x, y, z) * fd); }
  geo.computeVertexNormals();
  mesh(geo, M.iron, g).material = M.iron;
  const inner = mesh(geo, M.lining || (M.lining = new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.9, side: THREE.BackSide })), g); inner.scale.setScalar(0.985);
  // kenar süsleri: yaka, kol oyukları ve etek kıvrımı
  const edgePts = (th, f0, f1, n = 30) => { const a = []; for (let i = 0; i <= n; i++) { const ph = f0 + (f1 - f0) * i / n, s = Math.sin(th), x = -Math.cos(ph) * s, y = Math.cos(th), z = Math.sin(ph) * s; a.push(new THREE.Vector3(x * rx, y * hy, shape(x, y, z) * fd * 1.01)); } return a; };
  const trim = (pts, r, mat) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, r, 8), mat, g);
  const tr = Math.min(rx, fd) * 0.045;
  trim(edgePts(th0, 0.02, Math.PI - 0.02), tr, M.gold);
  trim(edgePts(th1, 0.02, Math.PI - 0.02), tr * 1.2, M.gold);
  const side = [];
  for (const ph of [0.02, Math.PI - 0.02]) { const a = []; for (let i = 0; i <= 16; i++) { const th = th0 + (th1 - th0) * i / 16, s = Math.sin(th), x = -Math.cos(ph) * s, y = Math.cos(th), z = Math.sin(ph) * s; a.push(new THREE.Vector3(x * rx, y * hy, shape(x, y, z) * fd)); } side.push(a); }
  side.forEach(a => trim(a, tr, M.gold));
  // perçinler etek boyunca
  const rv = edgePts(th1 - 0.06, 0.25, Math.PI - 0.25, 9).map(v => [v, v.clone().setY(0).normalize()]);
  rivets(g, rv, tr * 1.1, M.gold);
  // karın lamları: üst üste binen iki demir şerit
  for (let k = 0; k < 2; k++) {
    const y = -hy * (0.66 + 0.24 * k), rr = 1 - 0.05 * k;
    const lg = new THREE.CylinderGeometry(rx * 0.93 * rr, rx * 0.9 * rr, hy * 0.26, 30, 1, true, -Math.PI * 0.62, Math.PI * 1.24);
    const lm = mesh(lg, M.dark, g, [0, y, 0], null, [1, 1, (fd * 0.95 * rr) / (rx * 0.93 * rr)]); lm.material.side = THREE.DoubleSide;
    const tp = []; for (let i = 0; i <= 24; i++) { const a = -Math.PI * 0.62 + Math.PI * 1.24 * i / 24; tp.push(new THREE.Vector3(Math.sin(a) * rx * 0.9 * rr, y - hy * 0.13, Math.cos(a) * fd * 0.93 * rr)); }
    trim(tp, tr * 0.9, M.gold);
  }
  // göğüs arması: altın zambak ve mavi mücevher
  mesh(fleurGeo(hy * 0.42, hy * 0.02), M.gold, g, [0, -hy * 0.05, fd * 1.075], [-0.2, 0, 0]);
  gemAt(g, M, hy * 0.05, [0, -hy * 0.06, fd * 1.11], [1, 1, 0.6]);
  g.traverse(o => { if (o.isMesh || o.isInstancedMesh) o.frustumCulled = false; });
  return g;
}
// omuzluk: üç kat lam, kenarları bronz, perçinli (kanonik: kubbe +Y)
function pauldronGroup(M, r) {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const rr = r * (1 - k * 0.12), y = -k * r * 0.26;
    const dome = mesh(new THREE.SphereGeometry(rr, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), k ? M.dark : M.iron, g, [0, y, 0], null, [1.08, 0.66, 1]);
    dome.material.side = THREE.DoubleSide;
    mesh(new THREE.TorusGeometry(rr, rr * 0.06, 6, 26), M.gold, g, [0, y, 0], [Math.PI / 2, 0, 0], [1.08, 1, 1]);
  }
  const rv = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, n = new THREE.Vector3(Math.sin(a), 0.5, Math.cos(a)).normalize(); rv.push([new THREE.Vector3(Math.sin(a) * r * 1.0, r * 0.18, Math.cos(a) * r * 0.93), n]); }
  rivets(g, rv, r * 0.07, M.gold);
  g.traverse(o => { if (o.isMesh || o.isInstancedMesh) o.frustumCulled = false; });
  return g;
}

/* ---------- pelerin: kumaş simülasyonu (dünya uzayında, omuzlara iğneli) ---------- */
const CAPE_C = 13, CAPE_R = 14;
const _cv1 = new THREE.Vector3(), _cv2 = new THREE.Vector3(), _cv3 = new THREE.Vector3(), _cM = new THREE.Matrix4();
function capeCreate(a, holder, pinsLocal, len, body) {
  const M = gearMats(), n = CAPE_C * CAPE_R;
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
        if (wt >= 0.5) { acc[k].box.expandByPoint(v); acc[k].c.add(v); acc[k].n++; }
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
  a.gearStat = { H, all, ...acc, mesh: meshes[0], bp, halfW, slice };
  if (/geardbg/.test(location.search)) { window.__W3 = W3; window.__T3 = THREE; }
  if (/geardbg/.test(location.search)) (window.__gs = window.__gs || {})[a.ch] = { H, all: [all.min.toArray(), all.max.toArray()], bp: Object.fromEntries(Object.entries(bp).filter(([k]) => /Head|Neck|Spine|Hip|Pelvis|Upperarm|Clav|Hand|Forearm|Thigh|Waist/.test(k)).map(([k, v]) => [k, v.toArray().map(x => +x.toFixed(3))])), chest: [acc.chest.box.min.toArray(), acc.chest.box.max.toArray(), acc.chest.n], halfW, slice, head: [acc.head.box.min.toArray(), acc.head.box.max.toArray()], hand: acc.hand.c.toArray() };
  return a.gearStat;
}
// model uzayında kurulan eşyayı bir kemiğe bağla (bağlama pozunda tam yerine oturur, sonra kemikle hareket eder)
function gearMount(a, boneName, obj) {
  const st = a.gearStat, sk = st.mesh.skeleton;
  const i = sk.bones.findIndex(b => b.name === boneName);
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
function weaponAim(a) {
  const w = a.weaponObj; if (!w || !w.parent) return;
  a.anchor.updateMatrixWorld(true);
  const hq = new THREE.Quaternion(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  w.parent.matrixWorld.decompose(t1, hq, t2);
  const fwd = new THREE.Vector3(1, 0, 0).transformDirection(a.model.matrixWorld); fwd.y = 0; fwd.normalize();
  const d = new THREE.Vector3(0, 1, 0).multiplyScalar(Math.cos(0.7)).addScaledVector(fwd, Math.sin(0.7)).normalize();
  const side = fwd.clone().addScaledVector(d, -fwd.dot(d)).normalize();
  const z = new THREE.Vector3().crossVectors(side, d);
  const qd = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, d, z));
  w.quaternion.copy(hq.invert().multiply(qd));
}
/* ---------- eşyaları karaktere tak ---------- */
function gearBuild(a) {
  const st = gearStats(a);
  if (!st || !(st.H > 0)) return;
  const M = gearMats(), L = st.H, bp = st.bp, fwdRot = Math.PI / 2;
  const ids = (a.gearKey || '').split(',').filter(x => GEAR_IDS.includes(x));
  // model uzayı: ileri +X, yukarı +Y, sağ +Z (bağlama pozu). Kanonik (ileri +Z) parçalar Y'de 90° döndürülür.
  for (const id of ids) {
    if (id === 'kilic' || id === 'balta' || id === 'cekic') {
      if (!st.hand.n) continue;
      const w = gearWeapon(id, L, M);
      const arm = st.hand.c.clone().sub(bp.R_Forearm || st.chest.c).normalize();
      const up = new THREE.Vector3(1, 0, 0).addScaledVector(arm, -arm.x).normalize();
      w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
      w.position.copy(st.hand.c).addScaledVector(arm, -0.01 * L);
      if (gearMount(a, 'R_Hand', w)) { a.weaponObj = w; a.weaponAimAt = (W3.sim || 0) + 900; }
    } else if (id === 'migfer') {
      const hd = bp.Head;
      if (!hd || !st.head.n) continue;
      const hb = st.head.box, sz = hb.getSize(new THREE.Vector3());
      const r = sz.z * 0.5 * (a.ch === 'dk' ? 0.86 : 0.9);
      const g = helmetGroup(M, a.ch !== 'dk');
      g.scale.set(r * 0.93, r * 0.86, r * 1.05);
      g.rotation.y = fwdRot;
      if (a.ch === 'dk') g.position.set((hb.min.x + hb.max.x) / 2 - sz.x * 0.08, hb.max.y - r * 0.62, hd.z);
      else g.position.set(hd.x + r * 0.2, hd.y + r * (a.ch === 'gt' ? 1.16 : 1.08), hd.z);
      gearMount(a, 'Head', g);
    } else if (id === 'zirh') {
      const sp = bp.Spine02 || bp.Spine01, nk = bp.NeckTwist01 || bp.Head, sl = st.slice;
      if (!sp || !nk || !isFinite(sl.front)) continue;
      const hw = st.halfW, top = nk.y, bot = (bp.Spine01 || sp).y - 0.03 * L, h = top - bot;
      const g = cuirassGroup(M, hw * 0.98, h * 0.62, (sl.front - sp.x) * 1.12 + 0.01 * L);
      g.rotation.y = fwdRot;
      g.position.set(sp.x, bot + h * 0.5, sp.z);
      gearMount(a, 'Spine02', g) || gearMount(a, 'Spine01', g);
      for (const [bn, sz] of [['L_Upperarm', -1], ['R_Upperarm', 1]]) {
        const ua = bp[bn]; if (!ua) continue;
        const r = hw * (a.ch === 'dk' ? 0.4 : 0.48), pad = pauldronGroup(M, r);
        pad.position.set(ua.x, ua.y + r * 0.12, ua.z + sz * r * 0.3);
        pad.rotation.x = -sz * 0.4;
        gearMount(a, bn, pad);
      }
    } else if (id === 'pelerin') {
      const sp = bp.Spine02 || bp.Spine01, nk = bp.NeckTwist01 || bp.Head, sl = st.slice;
      if (!sp || !nk || !isFinite(sl.back)) continue;
      const hw = st.halfW, bd = (sp.x - sl.back) * (a.ch === 'dk' ? 1.06 : 1.12) + 0.012 * L, rt = hw * (a.ch === 'dk' ? 1.12 : 1.1);
      const top = nk.y - 0.012 * L, len = Math.max(0.3 * L, top - (st.all.min.y + (a.ch === 'dk' ? 0.1 : 0.2) * L));
      const holder = gearMount(a, 'Spine02', new THREE.Group()) ? a.gearObjs[a.gearObjs.length - 1] : null;
      if (!holder) continue;
      const pins = [];
      for (let i = 0; i < CAPE_C; i++) { const ph = -1.45 + 2.9 * i / (CAPE_C - 1); pins.push(new THREE.Vector3(sp.x - bd * Math.cos(ph), top - 0.02 * L * Math.abs(ph), sp.z + rt * Math.sin(ph))); }
      // yaka: iğne noktaları boyunca kalın altın kordon + iki broş
      const collar = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pins), 24, 0.007 * L, 8), M.gold); collar.frustumCulled = false; holder.add(collar);
      for (const p of [pins[0], pins[CAPE_C - 1]]) {
        const b = new THREE.Group(); b.position.copy(p);
        mesh(new THREE.CylinderGeometry(0.02 * L, 0.02 * L, 0.006 * L, 20), M.gold, b, null, [0, 0, Math.PI / 2]);
        mesh(new THREE.SphereGeometry(0.009 * L, 12, 8), M.gem, b, [0.004 * L, 0, 0]);
        b.lookAt(p.clone().add(new THREE.Vector3(1, 0, 0))); holder.add(b);
      }
      capeCreate(a, holder, pins, len, { center: new THREE.Vector3(sp.x, sp.y, sp.z), y0: (st.all.min.y + 0.12 * L) - sp.y, rf: (sp.x - sl.back) * 1.06 + 0.006 * L, rs: hw * 1.02 });
    }
  }
}
function gearClear(a) {
  for (const h of a.gearObjs || []) {
    h.parent?.remove(h);
    h.traverse(o => { if (o.isMesh || o.isInstancedMesh) o.geometry?.dispose(); });
  }
  if (a.cape) { W3.scene?.remove(a.cape.grp); a.cape.geo.dispose(); a.cape = null; }
  a.gearObjs = []; a.weaponObj = null;
}
function applyGear(a) {
  const key = (a.port && a.port.dataset.gear) || '';
  if (a.gearKey === key && a.gearObjs) return;
  gearClear(a);
  a.gearKey = key;
  if (key) try { gearBuild(a); } catch (err) { console.warn('[Savaş Sanatı 3B] eşya takılamadı', err); gearClear(a); }
}

function mkPose(inRate, outRate) { return { w: 0, target: 0, inRate, outRate }; }

function placeActorScale(a) {
  const R = W3.rest;
  a.footRef = undefined;
  if (!R.k) return;
  a.worldH = (a.cfg.screenH * R.wpx) / R.k;
  a.baseScale = a.worldH / a.cfg.height;
  a.pedX = a.side === 'p' ? -PED_X : PED_X;
}

function disposeActor(a) {
  try {
    a.mixer?.stopAllAction();
    a.mixer?.uncacheRoot(a.root);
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
    R(lead.up, AXIS_Z, (st.lArmForward + breath * 0.04) * w);
    R(lead.up, AXIS_X, lead.out * st.lArmOut * w);
    R(lead.fo, AXIS_Z, (st.lElbowBend + breath * 0.03) * w);
    R(lead.fo, AXIS_Y, sf * (st.lTwist ?? 0.28) * w);
    R(rear.up, AXIS_Z, (st.rArmForward - breath * 0.03) * w);
    R(rear.up, AXIS_X, rear.out * st.rArmOut * w);
    R(rear.fo, AXIS_Z, (st.rElbowBend + breath * 0.04) * w);
    R(rear.fo, AXIS_Y, -sf * (st.rTwist ?? 0.34) * w);
    // bilek: yumruk boğumları rakibe dönük, el ayası saklı (açık el hissi yok)
    if (st.handFlex) {
      R(lead.ha, AXIS_Z, (st.handFlex + breath * 0.02) * w);
      R(rear.ha, AXIS_Z, (st.handFlex * 0.8 - breath * 0.02) * w);
    }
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

  // aktif blok: kollar çapraz siper
  let w = P.guard.w;
  if (w > 0.01) {
    a.model.position.y -= 0.035 * w;
    R(b.spine01, AXIS_Z, -0.10 * w);
    R(b.spine02, AXIS_Z, -0.12 * w);
    R(b.head, AXIS_Z, -(a.ch === 'dk' ? 0.34 : 0.12) * w);
    R(fLeg.th, AXIS_Z, 0.24 * w); R(fLeg.ca, AXIS_Z, -0.36 * w);
    R(bLeg.th, AXIS_Z, -0.16 * w); R(bLeg.ca, AXIS_Z, -0.30 * w);
    R(lead.up, AXIS_Z, 1.30 * w); R(lead.up, AXIS_X, -lead.out * 0.62 * w); R(lead.fo, AXIS_Z, 1.75 * w);
    R(rear.up, AXIS_Z, 1.12 * w); R(rear.up, AXIS_X, -rear.out * 0.70 * w); R(rear.fo, AXIS_Z, 1.95 * w);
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
      R(lead.up, AXIS_Z, (2.6 + pump * 0.2) * w); R(lead.up, AXIS_X, lead.out * 0.2 * w); R(lead.fo, AXIS_Z, 0.35 * w);
      R(rear.up, AXIS_Z, 0.45 * w); R(rear.up, AXIS_X, rear.out * 0.55 * w); R(rear.fo, AXIS_Z, 1.5 * w);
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
  const tgt = _v1.copy(R.target).lerp(_v2.copy(C.pt), C.amt * 0.5);
  const dist = R.dist * (1 - C.amt * 0.42);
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

function spawnHandTrail(a, ms = 360) {
  const fx = W3.fx;
  if (!fx || !a.bones) return;
  const tc = a.cfg.trail;
  const { lead, rear } = limbs(a);
  const bone = (tc.hand === 'rear' ? rear.ha : lead.ha) || (tc.hand === 'rear' ? rear.fo : lead.fo);
  if (!bone) return;
  const rb = fx.ribbons.get();
  const U = rb.mat.uniforms;
  U.uColA.value.set(tc.a); U.uColB.value.set(tc.b);
  U.uStripes.value = tc.stripes; U.uBright.value = 1.9; U.uTrail.value = 1; U.uTail.value = 1; U.uProg.value = 1; U.uFade.value = 1;
  const hist = [];
  const tr = { done: false };
  a.trails.push(tr);
  const width = tc.width * W3.rest.U * 0.5;
  fx.add({
    t0: W3.sim, ms: ms + 220,
    update(p, now) {
      if (tr.done) return false;
      const e = now - this.t0;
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
  spawnFlash(c, hot, 0.9 * big, 240, 0.85);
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

/* ============================== ana döngü ============================== */
const _vFoot = new THREE.Vector3(), _vToe = new THREE.Vector3();
function updateActor(a, simDt, tSec) {
  if (a.deferred && W3.sim >= a.deferred.at) { const f = a.deferred.fn; a.deferred = null; f(); }
  a.mixer.update(simDt);
  updateTravel(a);
  const T = a.travel, R = W3.rest;
  const introQ = clamp((W3.sim - a.intro) / 520, 0, 1);
  const introS = a.intro ? eBack(introQ) : 1;
  a.anchor.position.set(a.pedX + T.x, T.y, T.z);
  const s = a.baseScale * T.s;
  a.anchor.scale.set(s * T.sx, s * T.sy * (0.02 + 0.98 * introS), s * T.sx);
  applyMotion(a, W3.sim);
  applyPoses(a, simDt || 1 / 600, tSec);
  if (a.cape) { try { a.anchor.updateMatrixWorld(true); capeStep(a, simDt, tSec); } catch (err) { console.warn('[Savaş Sanatı 3B] pelerin', err); W3.scene.remove(a.cape.grp); a.cape = null; } }
  if (a.weaponObj && a.weaponAimAt && W3.sim >= a.weaponAimAt) { a.weaponAimAt = 0; try { weaponAim(a); } catch (_) {} }
  // malzeme uniformları
  a.uni.uTime.value = tSec + a.phase;
  // yumruk: beklerken sıkılı; Kızıl Pençe vuruşta pençelerini açar, yenilgide eller gevşer
  const fistTo = a.pose.defeat.w > 0.5 ? 0.35 : (a.ch === 'kp' && a.oneShot) ? 0.2 : 1;
  a.uni.uFist.value.x = damp(a.uni.uFist.value.x, fistTo, 12, simDt || 1 / 600);
  a.flash = Math.max(0, a.flash - simDt * 4.5);
  const low = a.port?.parentElement?.classList.contains('low');
  const crit = a.port?.parentElement?.classList.contains('critical');
  const koz = W3.sim < a.kozUntil;
  const rim = a.uni.uRim.value, rs = a.uni.uRimStr;
  if (koz) { rim.set(0xffd36b); rs.value = 1.0 + 0.4 * Math.sin(tSec * 18); }
  else if (a.auraUntil && W3.sim < a.auraUntil) { rim.copy(a.auraCol); rs.value = 1.1 + 0.45 * Math.sin(tSec * 22); }
  else if (low) { rim.set(0xff3547); rs.value = 0.55 + (crit ? 0.55 : 0.35) * (0.5 + 0.5 * Math.sin(tSec * (crit ? 9 : 5.5))); }
  else { rim.set(a.cfg.rim); rs.value = 0.2; } // netlik: kalın renkli kontur karakteri puslu gösteriyordu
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
  if (W3.shown || !ready || W3.state === 'failed') { st.classList.remove('s3d-wait'); return; }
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
        if (other) setTravel(a, 'step', { ms: (o.ms ?? 860) - 90, dx: (other.pedX - a.pedX) * 0.22 });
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
        if (other) setTravel(a, 'step', { ms: (o.ms ?? 860) - 90, dx: (other.pedX - a.pedX) * 0.2 });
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
      const to = o.px != null ? px(o.px) : (o.x ?? (other ? (other.pedX - a.pedX) * 0.55 : a.dir));
      const deep = other ? Math.abs(to) / Math.max(1e-3, Math.abs(other.pedX - a.pedX)) : 0;
      setTravel(a, 'lunge', { ms: o.ms ?? 420, to, z: deep > 0.3 ? (o.z ?? 0.5) * a.worldH : 0, prep: clamp(o.prep ?? 0.18, 0.06, 0.32), prepAmt: clamp((o.prep ?? 0.12) / 0.12, 0.4, 1.8) });
      const mid = other ? new THREE.Vector3((a.pedX + to + other.anchor.position.x) / 2, a.worldH * 0.5, 0) : chestOf(a);
      cameraFocus(mid, o.zoom ?? 0.22, (o.ms ?? 420) + 700, Math.min(300, (o.ms ?? 420) * 0.6));
      return true;
    }
    case 'knockback': {
      clearCombatPoses(a);
      const power = o.power ?? 1;
      setTravel(a, 'knock', { ms: o.ms ?? 620, push: 0.28 * R.U * power, lift: (o.lift ?? 0.08) * a.worldH * power });
      a.flash = 0.75; a.flashCol.set(o.color ? toColor(o.color) : 0xffe8d0);
      setPose(a, 'hit', 160);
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
      setTravel(a, 'teleport', { ms: o.ms ?? 260, to: px(o.px ?? 0), color2: o.color2 || '#9b6dff' });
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
  const arena = W3.bgReady ? 1 : 0;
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
  for (const c of order.slice(0, 2)) loadTemplate(c).catch(() => {});
}
window.Savas3D = Object.freeze({ play, mountAll: queueScan, hitStop, shake, screenOf, burstPx, active, status, preload: preloadAll, version: '2.5.0' });
queueScan();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preloadAll, { once: true });
else preloadAll();
