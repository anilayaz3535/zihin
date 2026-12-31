// AÇIK DÜNYALAR — diyar motoru: arazi, gök, ışık, bitki, yapı parçaları ve telefon için hafifletme.
// Yol z=+22'den z=-60'a iner, büyük yapı z≈-66'dadır. Diyarların kendisi diyarlar.js içinde.
import * as T from 'three';
const { DIYAR } = await import('./diyarlar.js' + new URL(import.meta.url).search); // aynı sürüm

const V3 = (x, y, z) => new T.Vector3(x, y, z), cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const hs = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b; };
const fb = (x, y, o = 4) => { let s = 0, k = .5, t = 0; for (let i = 0; i < o; i++) { s += vn(x, y) * k; t += k; x = x * 2.03 + 17; y = y * 2.03 + 5; k *= .5; } return s / t; };
const M4 = (x, y, z, ry, sx, sy = sx, sz = sx, rx = 0, rz = 0) => new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V3(sx, sy, sz));
const nefes = () => new Promise(r => setTimeout(r, 0)); // yükleme çubuğu akar, ekran donmaz

/* ---------- bitki ve doku paketi (bir kez iner) ---------- */
let pakS = null;
async function paketAc(url, ilerle) {
  const r = await fetch(url); if (!r.ok) throw Error('varlık ' + r.status);
  const top = +r.headers.get('content-length') || 2470000, L = []; let n = 0;
  if (r.body && r.body.getReader) { const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; L.push(value); n += value.length; ilerle(Math.min(1, n / top)); } } else L.push(new Uint8Array(await r.arrayBuffer()));
  const b = new Uint8Array(L.reduce((s, x) => s + x.length, 0)); n = 0; for (const x of L) { b.set(x, n); n += x.length; }
  const hl = new DataView(b.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + hl))), of = 4 + hl, img = {}, P = { H, geo: {}, img };
  await Promise.all(Object.entries(H.img).map(([k, v]) => new Promise((ok, no) => { const m = new Image(), u = URL.createObjectURL(new Blob([b.subarray(of + v.d[0], of + v.d[0] + v.d[1])], { type: v.t })); m.onload = () => { URL.revokeObjectURL(u); img[k] = m; ok(); }; m.onerror = () => no(Error('resim ' + k)); m.src = u; })));
  P.g = ad => { // her diyar kendi kopyasını alır, çıkınca bellekten atılır
    const g = H.geo[ad], o = new T.BufferGeometry(), al = (A, [o, l]) => new A(b.buffer.slice(of + o, of + o + l));
    o.setAttribute('position', new T.BufferAttribute(al(Float32Array, g.p), 3)); o.setAttribute('normal', new T.BufferAttribute(al(Int8Array, g.q), 4, true)); o.setAttribute('uv', new T.BufferAttribute(al(Float32Array, g.u), 2)); o.setIndex(new T.BufferAttribute(al(Uint16Array, g.i), 1)); return o;
  };
  return P;
}
const paket = (url, il) => pakS || (pakS = paketAc(url, il).catch(e => { pakS = null; throw e; }));

/* ---------- diyar ---------- */
// o: { renderer, scene, world, camera, sun, hemi, no, url, asama(0-1), zemin }
export async function diyarKur(o) {
  const { renderer, scene, world, camera, sun, no: NO } = o, asama = o.asama || (() => {});
  const PK = await paket(o.url, k => asama(k * .45)); asama(.45);
  const O = new T.Group(); O.visible = false;
  const D = { O, NO, engel: [], adim: [], kul: [] }, TEX = [], MAT = new Set(), GEO = new Set();
  let sd = 1000 + NO * 77; const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296, rr = (a, b) => a + (b - a) * rnd();
  const C = { yol: 1.9, kiv: 1.6, ova: 14, dag: 1, dagr: [80, 150], zemin: 0x5c7a2e, zt: 0, ty: 0x9a7650, yt: 1, kaya: 0x7d776c, kar: 999, ufuk: 0xffc890, orta: 0x6f9ad8, tepe: 0x2a4f9c, gunes: 0xffb060, gd: [-.55, .55, .62], ay: null, gun: 3.6, gr: 0xffe0b8, cev: 1, oyun: .8, bul: 0xffffff, bm: .85, yil: 0, sis: [50, 330], sisr: null, meydan: 22 };
  const uZ = { value: 0 }, uKr = { value: 0 }, uKay = { value: V3(0, 0, 0) }; D.zaman = uZ; D.kr = uKr; // kr: yakın planda dünya kararır

  /* ---- arazi biçimi ---- */
  const px = z => C.kiv * Math.sin(z * .085) * sm(-62, -40, z), yd = (x, z) => z > -62 ? Math.abs(x - px(z)) : Math.hypot(x, z + 62);
  const H = (x, z) => {
    const d = yd(x, z), r = Math.hypot(x, z + 18); let h = (fb(x * .03 + NO * 7, z * .03 + 3) - .4) * C.ova + (fb(x * .12, z * .12, 2) - .5) * 1.1 * Math.min(1, C.ova / 8);
    const g = sm(C.dagr[0], C.dagr[1], r); if (g > 0) h += C.dag * g * (12 + 66 * Math.pow(fb(x * .018 + 40 + NO, z * .018, 5), 1.5) * 1.4);
    h *= sm(3.5, 24, d) * (NO === 21 ? 1 : sm(5.5, 13, Math.hypot(x - px(-34), z + 34))); return h * sm(C.meydan * .62, C.meydan * 1.35, Math.hypot(x, z + 66));
  };
  D.px = px;

  /* ---- dokular ve yüzeyler ---- */
  const tuv = (w, hh, f, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; f(c.getContext('2d'), w, hh); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; TEX.push(t); return t; };
  const dok = (ad, renk = true, fy = true) => { const t = new T.Texture(PK.img[ad]); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = renk ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = !!fy; t.anisotropy = 4; t.needsUpdate = true; TEX.push(t); return t; };
  const lek = (x, w, hh, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,240,210'},${rnd() * a})`; const s = 1 + rnd() * 5; x.fillRect(rnd() * w, rnd() * hh, s * 2, s); } };
  const kr = c => { const q = new T.Color(c); return v => `rgb(${[q.r, q.g, q.b].map(e => Math.round(255 * Math.min(1, Math.pow(e, 1 / 2.2) * v))).join(',')})`; };
  const ME = {}, M = (k, f) => ME[k] || (ME[k] = f());
  const mt = (t, o = {}) => new T.MeshStandardMaterial(Object.assign({ map: t, roughness: .92, bumpMap: t, bumpScale: 1.5 }, o));
  const duz = (c, o = {}) => M('d' + c + JSON.stringify(o), () => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o)));
  const tas = (c = 0x8a8274) => M('t' + c, () => mt(tuv(512, 512, (x, w, q) => { const k = kr(c); x.fillStyle = k(.45); x.fillRect(0, 0, w, q); for (let r = 0; r < 8; r++) for (let i = -1, e; i < 5; i++) { const v = .82 + rnd() * .36; if (i < 0) e = v; x.fillStyle = k(i === 4 ? e : v); const X = i * 102.4 + (r % 2) * 51.2 + 3, Y = r * 64 + 3; x.fillRect(X, Y, 97.4, 58); x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(X + 5, Y + 3, 87, 4); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X + 5, Y + 50, 87, 6); } lek(x, w, q, 2600, .13); })));
  const ahs = (c = 0x7a4a2a) => M('a' + c, () => mt(tuv(256, 256, (x, w, q) => { const k = kr(c); for (let i = 0; i < 5; i++) { x.fillStyle = k(.75 + rnd() * .4); x.fillRect(i * 52, 0, 50, q); for (let j = 0; j < 26; j++) { x.fillStyle = `rgba(20,8,0,${rnd() * .28})`; x.fillRect(i * 52 + rnd() * 48, rnd() * q - 60, 1.5, 60 + rnd() * 160); } x.fillStyle = 'rgba(10,4,0,.7)'; x.fillRect(i * 52 + 50, 0, 3, q); } })));
  const siva = (c = 0xd9c7a2) => M('s' + c, () => mt(tuv(256, 256, (x, w, q) => { x.fillStyle = kr(c)(1); x.fillRect(0, 0, w, q); lek(x, w, q, 1500, .08); }), { bumpScale: .4 }));
  const kir = (c = 0xa8402c) => M('k' + c, () => mt(tuv(256, 256, (x, w, q) => { const k = kr(c), a = k(1.1), b = k(.5); x.fillStyle = b; x.fillRect(0, 0, w, q); for (let r = 0; r < 8; r++) for (let i = 0; i < 8; i++) { const X = i * 32, Y = r * 32, g = x.createLinearGradient(X, 0, X + 32, 0); g.addColorStop(0, b); g.addColorStop(.45, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.moveTo(X + 1, Y); x.lineTo(X + 31, Y); x.lineTo(X + 31, Y + 22); x.quadraticCurveTo(X + 16, Y + 36, X + 1, Y + 22); x.fill(); x.fillStyle = `rgba(0,0,0,${rnd() * .2})`; x.fillRect(X, Y, 32, 30); } }), { side: T.DoubleSide, roughness: .7 }));
  const alt = () => duz(0xe0a83c, { roughness: .32, metalness: .8 }), isl = (c, g = 1.2) => M('i' + c + g, () => new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(.2), emissive: c, emissiveIntensity: g }));

  /* ---- yapı parçaları ---- */
  const uv = (ge, k) => { const p = ge.attributes.position, n = ge.attributes.normal, u = ge.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)); if (b > .7) u.setXY(i, p.getX(i) * k, p.getZ(i) * k); else if (a > .7) u.setXY(i, p.getZ(i) * k, p.getY(i) * k); else u.setXY(i, p.getX(i) * k, p.getY(i) * k); } return ge; };
  const ek = (P, ge, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(ge, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; P.add(o); return o; };
  const kt = (P, w, hh, d, x, y, z, m, k = .4) => ek(P, uv(new T.BoxGeometry(w, hh, d), k), m, x, y + hh / 2, z), sl = (P, r1, r2, hh, x, y, z, m, s = 14) => ek(P, new T.CylinderGeometry(r1, r2, hh, Math.min(s, r2 < .2 ? 8 : 16)), m, x, y + hh / 2, z), ko = (P, r, hh, x, y, z, m, s = 14) => ek(P, new T.ConeGeometry(r, hh, Math.min(s, 14)), m, x, y + hh / 2, z);
  const kb = (P, r, x, y, z, m, sy = 1) => { const o = ek(P, new T.SphereGeometry(r, r < .5 ? 12 : 20, r < .5 ? 8 : 14), m, x, y, z); o.scale.y = sy; return o; };
  const G = (x, z, ry = 0, s = 1, dy = 0, P = O) => { const g = new T.Group(); g.position.set(x, H(x, z) + dy, z); g.rotation.y = ry; g.scale.setScalar(s); P.add(g); return g; };
  const cati = (P, w, d, hh, y, m, sac = 1.1, uc = .75, al = 1) => {
    const n = w > 3 ? 14 : 8, g = new T.PlaneGeometry(2, 2, n, n), p = g.attributes.position, u = g.attributes.uv, W2 = w / 2 + sac, D2 = d / 2 + sac, rd = Math.max(0, w - d) / 2 + .25;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), t = Math.max(Math.abs(a), Math.abs(b)), c = Math.min(Math.abs(a), Math.abs(b)) / (t || 1), X = a * W2, Z = b * D2; p.setXYZ(i, X + (1 - t) * a * rd * 1.2, y + Math.pow(1 - t, 1.45) * hh + Math.pow(c, 5) * Math.pow(t, 3) * uc, Z); u.setXY(i, (Math.abs(a) > Math.abs(b) ? Z : X) * .42, t * 2.6); }
    g.computeVertexNormals(); if (g.attributes.normal.getY(Math.floor(p.count / 2) + 3) < 0) { g.index.array.reverse(); g.computeVertexNormals(); }
    const o = ek(P, g, m); if (al) { const s = sl(P, .16, .16, rd * 2 + .6, 0, 0, 0, alt(), 8); s.rotation.z = Math.PI / 2; s.position.y = y + hh + .02; kb(P, .24, 0, y + hh + .3, 0, alt()); } return o;
  };
  const besik = (P, w, d, hh, y, m, sac = .6) => { // iki yana eğimli çatı; dönen: ön ve arka üçgen
    const L = Math.hypot(d / 2 + sac, hh * (1 + sac / (d / 2))), a = Math.atan2(hh, d / 2); for (const s of [-1, 1]) { const o = ek(P, uv(new T.BoxGeometry(w + sac * 2, .16, L), .42), m, 0, y + hh / 2 - hh * sac / d, s * (d / 4 + sac / 2)); o.rotation.x = s * a; }
    const g = new T.BufferGeometry(), v = []; for (const s of [-1, 1]) v.push(s * w / 2, y, -d / 2, s * w / 2, y, d / 2, s * w / 2, y + hh, 0); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, .5, 1, 0, 0, 1, 0, .5, 1], 2)); g.computeVertexNormals(); return g;
  };
  // ışık haleleri ve alevler tek çizimde toplanır
  const HL = [], hx = tuv(128, 128, x => { const q = x.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
  const hale = (P, x, y, z, s, c = 0xffa040, k = .8, tur = 0) => { HL.push([P, V3(x, y, z), s, new T.Color(c), k, rnd() * 9, tur]); };
  const haleD = (P, x, y, z, s, c = 0xffa040, k = .8) => { const o = new T.Sprite(new T.SpriteMaterial({ map: hx, color: c, opacity: k, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); o.position.set(x, y, z); o.scale.setScalar(s); P.add(o); return o; };
  const fnm = c => M('fn' + c, () => { const m = tuv(64, 128, (q, w, h) => { const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#401c10'); g.addColorStop(.12, '#8a6a5a'); g.addColorStop(.55, '#ffffff'); g.addColorStop(.88, '#8a6a5a'); g.addColorStop(1, '#401c10'); q.fillStyle = g; q.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { q.fillStyle = 'rgba(30,8,0,.45)'; q.fillRect(0, i * 9 + 4, w, 2); } }); return new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(.35), emissive: c, emissiveMap: m, emissiveIntensity: 1.25 }); });
  const fener = (P, x, y, z, c = 0xff8a2a, r = .24) => { kb(P, r, x, y, z, fnm(c), 1.25).castShadow = false; for (const s of [-1, 1]) sl(P, r * .42, r * .42, r * .22, x, y + s * r * 1.2 - r * .11, z, duz(0x2a1c10), 8); hale(P, x, y, z, r * 5.5, c, .4); };
  const mesale = (P, x, y, z) => { sl(P, .07, .09, y, x, 0, z, ahs(0x3d2816), 8); ko(P, .16, .3, x, y, z, duz(0x2a2622), 10).rotation.x = Math.PI; hale(P, x, y + .2, z, 1.05, 0xff6a14, 1, 1); hale(P, x, y + .2, z, .7, 0xffc860, 1, 1); hale(P, x, y + .5, z, 1.9, 0xff8a30, .6); };
  const vit = () => tuv(256, 128, (q, w, h) => { const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#b0a090'); g.addColorStop(1, '#3c3430'); q.fillStyle = g; q.fillRect(0, 0, w, h); q.fillStyle = '#0c0a0a'; for (let i = 0; i <= 4; i++) q.fillRect(i * 63, 0, 5, h); q.fillRect(0, 0, w, 5); q.fillRect(0, h - 11, w, 11); });
  const pen = (P, w, h, x, y, z, ry, c = 0xffa24a, g = .9) => { const o = ek(P, new T.PlaneGeometry(w, h), M('pn' + c + g, () => new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(.15), emissive: c, emissiveMap: M('vit', vit), emissiveIntensity: g * 1.25, roughness: .4 })), x, y, z, 0, ry); o.castShadow = false; return o; };
  const bayrak = (P, x, y, z, ry, w, q, c1, c2, sem, dir = 2.6) => { // kumaş rüzgârı gölgelendiricide: işlemciye yük bindirmez
    const m = M('b' + c1 + c2 + sem, () => { const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .85, map: tuv(256, 512, (x, w, q) => { x.fillStyle = c1; x.fillRect(0, 0, w, q); x.strokeStyle = c2; x.lineWidth = 12; x.strokeRect(12, 12, w - 24, q - 24); x.fillStyle = c2; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 170px Inter,sans-serif'; x.fillText(sem, 128, 220); }) }); m.userData.ruz = 1; return m; });
    sl(P, .06, .08, q + dir, x - Math.sin(ry) * .14, y, z - Math.cos(ry) * .14, ahs(0x4a3020), 8); const ge = new T.PlaneGeometry(w, q, 5, 8); ge.translate(0, -q / 2, 0); if (P === O) D.engel.push([x, z, .16]); return ek(P, ge, m, x, y + q + dir - .3, z, 0, ry);
  };

  /* ---- çok sayıda aynı nesne: yalnız kameranın gördüğü ve yakın olanlar çizilir ---- */
  // L: [{ge, ma, golge}] yakın parçalar · uz: uzakta yerine geçen resim · dm: görünme uzaklığı · ln: resme geçiş uzaklığı
  const cok = (L, ms, { r = 1, dm = 400, uz = null, ln = 0, golge = true } = {}) => {
    if (!ms.length) return; const A = new Float32Array(ms.length * 16); ms.forEach((q, i) => q.toArray(A, i * 16));
    const yap = q => { const m = new T.InstancedMesh(q.ge, q.ma, ms.length); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceMatrix.array.set(A); m.castShadow = false; m.userData.sg = golge; O.add(m); return m; };
    D.kul.push({ A, n: ms.length, r, dm, ln, Y: L.map(yap), U: uz ? yap(uz) : null });
  };
  const _f = V3(0, 0, 0), _p = V3(0, 0, 0), kS = { x: 1e9, z: 1e9, a: 9, f: 0 };
  D.gor = zorla => { // kameranın gördüklerini seç (kamera belirgin oynayınca)
    camera.getWorldDirection(_f); _p.copy(camera.position).sub(uKay.value); const a = Math.atan2(_f.x, _f.z), da = Math.abs(Math.atan2(Math.sin(a - kS.a), Math.cos(a - kS.a)));
    if (!zorla && Math.hypot(_p.x - kS.x, _p.z - kS.z) < 1.2 && da < .07 && kS.f === camera.fov * camera.aspect) return; Object.assign(kS, { x: _p.x, z: _p.z, a, f: camera.fov * camera.aspect });
    const yar = Math.min(1.5, Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.max(.6, camera.aspect)) + .2), ck = Math.cos(yar), sk = Math.sin(yar), fx = Math.sin(a), fz = Math.cos(a);
    for (const k of D.kul) {
      let y = 0, u = 0; const A = k.A, U = k.U && k.U.instanceMatrix.array, d2 = k.dm * k.dm, l2 = k.ln * k.ln, Y0 = k.Y[0].instanceMatrix.array;
      for (let i = 0, j = 0; i < k.n; i++, j += 16) {
        const dx = A[j + 12] - _p.x, dz = A[j + 14] - _p.z, q = dx * dx + dz * dz; if (q > d2) continue;
        const il = dx * fx + dz * fz, yn = Math.abs(dx * fz - dz * fx); if (yn * ck - il * sk > k.r + 1.4 || il < -k.r - 1.4) continue;
        if (U && q > l2) { for (let e = 0; e < 16; e++) U[u * 16 + e] = A[j + e]; u++; } else { for (let e = 0; e < 16; e++) Y0[y * 16 + e] = A[j + e]; y++; }
      }
      k.Y.forEach((m, i) => { if (i) m.instanceMatrix.array.set(Y0.subarray(0, y * 16)); m.count = y; m.visible = y > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, y * 16); m.instanceMatrix.needsUpdate = true; });
      if (k.U) { k.U.count = u; k.U.visible = u > 0; k.U.instanceMatrix.clearUpdateRanges(); k.U.instanceMatrix.addUpdateRange(0, u * 16); k.U.instanceMatrix.needsUpdate = true; }
    }
  };
  const hepsi = () => { for (const k of D.kul) for (const m of k.Y) { m.instanceMatrix.array.set(k.A); m.count = k.n; m.visible = true; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.needsUpdate = true; } };

  /* ---- yer seçimi ---- */
  const BOS = [], bosmu = (x, z, r) => BOS.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + r); D.BOS = BOS;
  const yer = (n, a, b, ara = 0, z0 = 14, z1 = -58, r = .5) => { const L = []; for (let i = 0; i < n * 40 && L.length < n; i++) { const z = rr(z1, z0), s = rnd() < .5 ? -1 : 1, x = px(z) + s * (a + Math.pow(rnd(), 1.3) * (b - a)); if (!bosmu(x, z, r) || Math.hypot(x, z + 66) < C.meydan * .8) continue; if (ara && L.some(q => Math.hypot(q[0] - x, q[1] - z) < ara)) continue; L.push([x, z]); } return L; };
  const uzak = (n, a, b) => { const L = []; for (let i = 0; i < n * 20 && L.length < n; i++) { const t = rnd() * 6.28, r = rr(a, b), x = Math.cos(t) * r, z = -18 + Math.sin(t) * r; if (yd(x, z) < 16 || H(x, z) > 32 || Math.hypot(x, z + 66) < C.meydan * 1.2) continue; L.push([x, z]); } return L; };
  const arka = n => { const L = []; for (let i = 0; i < n * 20 && L.length < n; i++) { const x = rr(-34, 34), z = rr(23, 48); if (Math.abs(x) < 7 && z < 27 || L.some(q => Math.hypot(q[0] - x, q[1] - z) < 4)) continue; L.push([x, z]); } return L; }; // geldiğin yönde boşluk kalmasın

  /* ---- ağaç ---- */
  const yaprakS = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat gl=dot(sampledDiffuseColor.rgb,vec3(.33));diffuseColor.rgb=diffuse*(.45+gl*1.7);').replace('#include <normal_fragment_begin>', DZ); };
  const DZ = '{float yk=length(vViewPosition);if(yk<5.&&fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)>smoothstep(2.6,5.,yk))discard;}float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;';
  const govS = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', DZ.slice(0, DZ.indexOf('float faceD')).replace('yk<5.', 'yk<5.2').replace('2.6,5.', '3.6,5.2') + '\n#include <normal_fragment_begin>'); }; m.userData.an = 'gv'; return m; };
  const resimS = s => { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(position.x*.35,1.,position.z*.35));'); s.fragmentShader = 'uniform vec3 kR;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 rs=texture2D(map,vMapUv);diffuseColor.rgb=mix(diffuse*(.45+rs.r*1.7),kR*(.35+rs.r*1.3),step(.5,rs.g))*(.62+.62*rs.b);').replace('#include <normal_fragment_begin>', DZ.slice(DZ.indexOf('float faceD'))); };
  const agac = (on, hed, L, c = 0x55753a, tr = 0x6a5442) => {
    const A = PK.H.agac[on], k = hed / A.h, cal = on[0] === 'B', K = L.map(([x, z]) => { const s = k * rr(.78, 1.22); if (yd(x, z) < 30) D.engel.push([x, z, cal ? .5 : .32 + hed * .012]); return M4(x, H(x, z) - .12, z, rnd() * 6.28, s); });
    const Y = A.p.map(q => ({ ge: PK.g(q.g), ma: M('ag' + on + q.g + c + tr, () => { const t = dok(q.img, true, q.rep ? q.rep[2] : 1); if (q.rep) t.repeat.set(q.rep[0], q.rep[1]); const m = new T.MeshStandardMaterial({ map: t, color: q.y ? c : tr, roughness: .95, side: q.y ? T.DoubleSide : T.FrontSide, alphaTest: q.y ? .28 : 0 }); if (q.y) { m.onBeforeCompile = yaprakS; m.userData.an = 'yp'; } else { m.color.multiplyScalar(1.6); govS(m); } /* kameranın dibindeki gövde görüşü kapatmaz */ return m; }) }));
    if (cal) { cok(Y, K, { r: 2, dm: 60 }); return; }
    const g = new T.BufferGeometry(), v = [], u = [], n = [], ix = []; for (let e = 0; e < 2; e++) { const b = v.length / 3; for (const [a, h] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { v.push(e ? 0 : a * A.r, A.y0 + h * A.h, e ? -a * A.r : 0); n.push(0, 1, 0); u.push(e * .5 + (a + 1) / 4, h); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new T.MeshStandardMaterial({ map: dok(on + '@', false), alphaMap: dok(on + '@a', false), alphaTest: .4, color: c, roughness: .95, side: T.DoubleSide }), kR = { value: new T.Color(tr).multiplyScalar(1.6) }; m.onBeforeCompile = s => { s.uniforms.kR = kR; resimS(s); }; m.userData.an = 'rs';
    cok(Y, K, { r: A.r * k * 1.2, uz: { ge: g, ma: m }, ln: 27 });
  };
  const birl = L => { // geometrileri tek parça yap (konum, yön, doku)
    let n = 0, m = 0; for (const g of L) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2), ix = new (n > 65535 ? Uint32Array : Uint16Array)(m); let a = 0, b = 0;
    for (const g of L) { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, c = P.count; p.set(P.array.length === c * 3 ? P.array : P.array.subarray(0, c * 3), a * 3); q.set(N.array, a * 3); u.set(U.array, a * 2); if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) ix[b + i] = I[i] + a; b += I.length; } else { for (let i = 0; i < c; i++) ix[b + i] = a + i; b += c; } a += c; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
  };
  const tr = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(M4(x, y, z, ry, s, s, s, rx, rz));
  const duzN = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', DZ); }; m.userData.an = 'dz'; return m; };
  const palmiye = (L, hh = 6.5, c = 0x5f8f32) => {
    const gv = [], n = 9; for (let i = 0; i < n; i++) { const y = i / n * hh, g = new T.CylinderGeometry(.13 + .05 * (1 - i / n), .17 + .05 * (1 - i / n), hh / n + .05, 7); tr(g, Math.pow(i / n, 2) * 1.1, y + hh / n / 2, 0, 0, 0, -.05 - .12 * i / n); gv.push(g); }
    const yp = []; for (let i = 0; i < 15; i++) { const g = new T.PlaneGeometry(1, 2.9, 2, 8), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const u = p.getX(j), v = p.getY(j) / 2.9 + .5, e = -1.7 * v * v + (.75 - (i % 3) * .55) * v; p.setXYZ(j, u * .95 * Math.pow(Math.sin(Math.min(1, v * .92 + .08) * Math.PI), .5), e - Math.abs(u) * .45, v * 2.8); } g.computeVertexNormals(); tr(g, 1.1, hh + .02, 0, 0, i / 15 * 6.283 + (i % 3) * .2, 0); yp.push(g); }
    const yt = M('pyt', () => tuv(128, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, h); x.stroke(); for (let i = 0; i < 46; i++) { const y = i / 46 * h; x.strokeStyle = `rgb(${200 + rnd() * 55},${200 + rnd() * 55},${200 + rnd() * 55})`; x.lineWidth = 4.4; x.beginPath(); x.moveTo(64, y + 6); x.lineTo(1, y - 16); x.moveTo(64, y + 6); x.lineTo(127, y - 16); x.stroke(); } }));
    cok([{ ge: birl(gv), ma: ahs(0x8a6a48) }, { ge: birl(yp), ma: M('py' + c, () => duzN(new T.MeshStandardMaterial({ map: yt, color: c, alphaTest: .35, side: T.DoubleSide, roughness: .8 }))) }], L.map(([x, z]) => { D.engel.push([x, z, .32]); return M4(x, H(x, z) - .1, z, rnd() * 6.28, rr(.8, 1.2)); }), { r: 4, dm: 130 });
  };
  const bambu = (L, hh = 9, c = 0x6f9a3c) => {
    const g = []; for (let i = 0; i < 9; i++) { g.push(tr(new T.CylinderGeometry(.075, .08, hh / 9 - .03, 6, 1, true), 0, (i + .5) * hh / 9, 0)); g.push(tr(new T.CylinderGeometry(.092, .092, .05, 6, 1, true), 0, (i + 1) * hh / 9, 0)); }
    const yp = []; for (let i = 0; i < 34; i++) { const q = new T.PlaneGeometry(.8, .8); q.rotateX(-.4 - rnd() * .6); tr(q, 0, 0, .55); tr(q, 0, hh * (.38 + rnd() * .64), 0, 0, rnd() * 6.3, 0); yp.push(q); }
    const yt = M('byt', () => tuv(128, 128, x => { x.clearRect(0, 0, 128, 128); for (let i = 0; i < 13; i++) { const k = 190 + rnd() * 65; x.fillStyle = `rgb(${k},${k},${k})`; x.save(); x.translate(64, 118); x.rotate((i - 6) * .24); x.beginPath(); x.ellipse(0, -56, 5.5, 46, 0, 0, 7); x.fill(); x.restore(); } }));
    cok([{ ge: birl(g), ma: M('bg' + c, () => govS(new T.MeshStandardMaterial({ color: c, roughness: .5 }))) }, { ge: birl(yp), ma: M('by' + c, () => duzN(new T.MeshStandardMaterial({ map: yt, color: new T.Color(c).multiplyScalar(1.15), alphaTest: .4, side: T.DoubleSide }))) }], L.map(([x, z]) => { if (yd(x, z) < 18) D.engel.push([x, z, .14]); return M4(x, H(x, z) - .1, z, rnd() * 6.28, rr(.8, 1.3), rr(.8, 1.25), rr(.8, 1.3), rr(-.05, .05), rr(-.05, .05)); }), { r: 1.5, dm: 75 });
  };
  // çimen: rüzgârda sallanır, uzakta yere iner (birden kaybolmaz)
  const cimen = (n, c, a = C.yol + .7, b = 26, boy = 1) => {
    const dm = 34, m = new T.MeshStandardMaterial({ map: dok('grass', true, PK.H.geo.grass.fy), alphaTest: .45, side: T.DoubleSide, roughness: 1, color: c });
    m.onBeforeCompile = s => { s.uniforms.zz = uZ; s.vertexShader = 'uniform float zz;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 wp=instanceMatrix*vec4(position,1.);float ww=position.y*position.y*.045;transformed.x+=ww*sin(zz*1.9+wp.x*.35+wp.z*.2);transformed.z+=ww*cos(zz*1.5+wp.z*.3);transformed.y*=1.-smoothstep(${(dm * .62).toFixed(1)},${(dm - 1).toFixed(1)},distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,cameraPosition.xz));`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', DZ.slice(DZ.indexOf('float faceD'))); }; m.userData.an = 'cm';
    const ms = []; for (const [x, q] of yer(n, a, b, 0, 27, -60, 0)) { if (fb(x * .16 + 9, q * .16, 2) < .36) continue; const s = rr(.28, .5) * boy; ms.push(M4(x, H(x, q) - .06, q, rnd() * 6.3, s * 1.25, s * rr(.8, 1.3), s * 1.25)); } cok([{ ge: PK.g('grass'), ma: m }], ms, { r: .6, dm, golge: false });
  };
  const parca = ad => Object.keys(PK.H.geo).filter(k => k.replace(/\d$/, '') === ad.replace(/\d$/, '') && (ad === k || !/\d$/.test(ad)));
  const cicek = (n, b = 9) => { for (const ad of ['flower_white', 'flower_yellow']) { // parçalar tek geometri: renk köşelerde
    const L = [], rk = []; for (const k of parca(ad)) { const g = PK.g(k), q = PK.H.geo[k], cc = new T.Color(q.c), u = g.attributes.uv; let px = null, im = q.img && PK.img[q.img]; if (im) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); px = x.getImageData(0, 0, c.width, c.height).data; }
      for (let i = 0; i < u.count; i++) { const o = cc.clone(); if (px) { const a = Math.min(im.width - 1, Math.floor((u.getX(i) - Math.floor(u.getX(i))) * im.width)), v = u.getY(i) - Math.floor(u.getY(i)), e = (Math.min(im.height - 1, Math.floor((q.fy ? 1 - v : v) * im.height)) * im.width + a) * 4; o.multiply(new T.Color().setRGB(px[e] / 255, px[e + 1] / 255, px[e + 2] / 255, T.SRGBColorSpace)); } rk.push(o.r, o.g, o.b); }
      const N = g.attributes.normal, f = new Float32Array(N.count * 3); for (let i = 0; i < N.count; i++) f.set([N.getX(i), N.getY(i), N.getZ(i)], i * 3); g.setAttribute('normal', new T.BufferAttribute(f, 3)); L.push(g); }
    const g = birl(L); g.setAttribute('color', new T.Float32BufferAttribute(rk, 3)); g.computeBoundingBox(); const k = .42 / (g.boundingBox.max.y - g.boundingBox.min.y);
    cok([{ ge: g, ma: M('cck', () => new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .9 })) }], yer(n, C.yol + .6, b).map(([x, z]) => M4(x, H(x, z), z, rnd() * 6, k * rr(.7, 1.2))), { r: .5, dm: 22, golge: false }); } };
  const kaya = (n, b, s0, s1) => { for (const q of ['rock1', 'rock2', 'rock3']) cok([{ ge: PK.g(q), ma: M('ky', () => new T.MeshStandardMaterial({ map: dok('rock1', true, PK.H.geo.rock1.fy), roughness: 1 })) }], yer(n, C.yol + 1.2, b).map(([x, z]) => { const s = rr(s0, s1) * (Math.abs(x - px(z)) < 5 ? .4 : 1); D.engel.push([x, z, s * 1.6]); return M4(x, H(x, z), z, rnd() * 6, s, s * rr(.7, 1.3), s); }), { r: 2, dm: 70 }); };
  // yağan / uçuşan tanecikler kamerayla birlikte gezer
  const ucus = (n, c, boy, hiz, { yan = .4, ek: e = 0, kare = 0 } = {}) => {
    const p = new Float32Array(n * 3), f = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = rnd(); p[i * 3 + 1] = rnd(); p[i * 3 + 2] = rnd(); f[i] = rnd(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('f', new T.BufferAttribute(f, 1)); const ks = { value: V3(0, 0, 0) }, pk = { value: 1 };
    D.adim.push(() => { ks.value.copy(camera.position).sub(uKay.value); pk.value = renderer.domElement.height / 960; });
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: e ? T.AdditiveBlending : T.NormalBlending, uniforms: { zz: uZ, ks, pk, c: { value: new T.Color(c) } }, vertexShader: `attribute float f;uniform float zz,pk;uniform vec3 ks;varying float vf;void main(){vec3 B=vec3(38.,16.,38.);vec3 q=position*B;q.y-=zz*${hiz.toFixed(2)}*(.7+.6*f);q.x+=zz*${yan.toFixed(2)}+sin(zz*(1.+f)+f*20.)*.6;vec3 o=ks+vec3(-19.,-4.,-19.);q=o+mod(q-o,B);vf=f;vec4 v=modelViewMatrix*vec4(q,1.);gl_PointSize=pk*min(26.,${boy.toFixed(1)}*(.6+.8*f)*22./-v.z);if(-v.z<2.)gl_PointSize=0.;gl_Position=projectionMatrix*v;}`, fragmentShader: `varying float vf;uniform vec3 c;void main(){vec2 q=gl_PointCoord-.5;${kare ? 'float s=sin(vf*40.),k=cos(vf*40.);q=mat2(k,-s,s,k)*q;if(dot(q*vec2(1.,1.9),q*vec2(1.,1.9))>.2)discard;float a=.95;' : 'float a=smoothstep(.5,.1,length(q));'}gl_FragColor=vec4(c*(.8+.4*vf),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const o = new T.Points(g, m); o.frustumCulled = false; o.userData.canli = 1; O.add(o);
  };
  const isin = (P, x, y, z, c, r, q, o = .5, rx = 0, rz = 0) => { const m = ek(P, new T.CylinderGeometry(r * 1.5, r, q, 28, 1, true).translate(0, q / 2, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(c) }, o: { value: o } }, vertexShader: 'varying vec2 u;varying vec3 n,e;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,e;uniform vec3 c;uniform float o;void main(){float k=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*1.5,pow(1.-u.y,1.5)*pow(k,1.4)*o);}' }), x, y, z, rx, 0, rz); m.castShadow = false; m.userData.canli = 1; return m; };

  const acik = z => NO === 21 || Math.abs(z + 34) > 5.8; // ustanın meydanında direk, fener olmaz
  const X = { acik, T, O, D, NO, C, G, H, px, yd, V3, rnd, rr, sm, fb, hs, tuv, lek, kr, M, mt, duz, tas, ahs, siva, kir, alt, isl, uv, ek, kt, sl, ko, kb, cati, besik, hale, haleD, fener, mesale, pen, bayrak, M4, cok, yer, uzak, arka, agac, birl, tr, palmiye, bambu, cimen, cicek, kaya, isin, ucus, BOS, engel: (x, z, r) => D.engel.push([x, z, r]) };
  const R = DIYAR[NO]; Object.assign(C, R.ayar); D.GY = V3(...C.gd).normalize(); D.usta = [px(-34), -34]; D.halk = [[px(-5) + 4.5, -4, Math.PI], [px(-5) + 4.5, -6.6, 0], [px(-30) - 4.3, -30, 1.2]]; if (NO !== 21) { BOS.push([px(-5) + 4.5, -5.3, 3], [px(-30) - 4.3, -30, 2.2], [D.usta[0], D.usta[1], 5.6]); } await nefes();

  /* ---- zemin ---- */
  const N = 128, B = 420, zg = new T.PlaneGeometry(B, B, N, N); zg.rotateX(-Math.PI / 2); const ps = zg.attributes.position, hx1 = t => Math.sign(t) * Math.pow(Math.abs(t), 1.7) * B / 2, hz1 = t => Math.sign(t) * Math.pow(Math.abs(t), 1.3) * B / 2 - 18, ZH = new Float32Array(ps.count);
  for (let i = 0; i < ps.count; i++) { const x = hx1(ps.getX(i) / (B / 2)), z = hz1(ps.getZ(i) / (B / 2)); ZH[i] = H(x, z); ps.setXYZ(i, x, ZH[i], z); if (i % 4000 === 3999) await nefes(); } zg.computeVertexNormals();
  D.Y = (x, z) => { // çizilen zeminin tam yüksekliği (ayak havada kalmaz, batmaz)
    const a = (Math.sign(x) * Math.pow(Math.abs(x) / (B / 2), 1 / 1.7) + 1) / 2 * N, q = (z + 18) / (B / 2), b = (Math.sign(q) * Math.pow(Math.abs(q), 1 / 1.3) + 1) / 2 * N, i = cl(Math.floor(a), 0, N - 1), j = cl(Math.floor(b), 0, N - 1), X0 = hx1(i / N * 2 - 1), X1 = hx1((i + 1) / N * 2 - 1), Z0 = hz1(j / N * 2 - 1), Z1 = hz1((j + 1) / N * 2 - 1), u = cl((x - X0) / (X1 - X0), 0, 1), v = cl((z - Z0) / (Z1 - Z0), 0, 1), W = N + 1, h00 = ZH[j * W + i], h10 = ZH[j * W + i + 1], h01 = ZH[(j + 1) * W + i], h11 = ZH[(j + 1) * W + i + 1];
    return u + v <= 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
  };
  const ct = dok('cim'), tt = dok('toprak'), yt = C.yt === 2 ? tas(0xb0aaa0).map : tt, uC = k => ({ value: new T.Color(k) });
  const gm = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }); gm.userData.an = 'zm' + NO; gm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { ct: { value: C.zt ? tt : ct }, tt: { value: tt }, yt: { value: yt }, cA: uC(C.zemin), cB: uC(C.ty), cK: uC(C.kaya) }); s.vertexShader = 'varying vec3 vP;varying vec3 vNN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNN=normal;');
    s.fragmentShader = `varying vec3 vP;varying vec3 vNN;uniform sampler2D ct,tt,yt;uniform vec3 cA,cB,cK;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}\n` + s.fragmentShader.replace('#include <map_fragment>', `vec2 q=vP.xz;vec3 w=vec3(.33);float a=dot(texture2D(ct,q*.16).rgb,w)*.55+dot(texture2D(ct,q*.037).rgb,w)*.45;float b=dot(texture2D(yt,q*${C.yt === 2 ? '.3' : '.14'}).rgb,w);float kk=dot(texture2D(tt,vP.xy*.05+vP.zz*.03).rgb,w);
float yx=${C.kiv.toFixed(2)}*sin(q.y*.085)*smoothstep(-62.,-40.,q.y),yu=q.y>-62.?abs(q.x-yx):length(vec2(q.x,q.y+62.));float vK=1.-smoothstep(${(C.yol - .1).toFixed(2)},${(C.yol + .5).toFixed(2)},yu+(gn(q*1.7)-.5)*.5);vK=max(vK,(1.-smoothstep(${(C.meydan * .62).toFixed(1)},${(C.meydan * .7).toFixed(1)},length(vec2(q.x,q.y+66.))+(gn(q*.9)-.5)*1.4)));${NO === 21 ? '' : `vK=max(vK,1.-smoothstep(5.,5.5,length(q-vec2(${D.usta[0].toFixed(2)},${D.usta[1].toFixed(1)}))+(gn(q*1.7)-.5)*.6));`}vK*=1.-smoothstep(18.,30.,q.y);
vec3 c1=cA*(${C.zt ? '.55+a*2.6' : '.35+a*2.4'})*(.8+.4*gn(q*.12));vec3 c2=cB*(${C.yt === 2 ? '.35+b*1.7' : '.5+b*2.9'});float e=1.-smoothstep(.62,.86,vNN.y);vec3 cc=mix(mix(c1,c2,vK),cK*(.2+kk*3.7)*(.75+.5*gn(vP.xy*.13+vP.zz*.1)),e*(1.-vK));cc=mix(cc,vec3(.86,.89,.96),smoothstep(${C.kar.toFixed(1)},${(C.kar + 14).toFixed(1)},vP.y+(a-.3)*18.)*smoothstep(.45,.75,vNN.y));diffuseColor.rgb*=cc;`);
  }; const zm = ek(O, zg, gm); zm.castShadow = false; zm.receiveShadow = true; zm.userData.canli = 1; zm.userData.sg = true; asama(.55); await nefes();

  /* ---- gök: bulutlar bir kez dokuya çizilir, ekranda ucuza kayar ---- */
  const tam = new T.Mesh(new T.PlaneGeometry(2, 2), null), kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), ciz = (m, rt) => { tam.material = m; const e = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(tam, kam); renderer.setRenderTarget(e); m.dispose(); };
  const blt = new T.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping });
  ciz(new T.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;float h(vec2 p,float P){p=mod(p,P);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i,P),h(i+vec2(1,0),P),f.x),mix(h(i+vec2(0,1),P),h(i+vec2(1,1),P),f.x),f.y);}void main(){float s=0.,k=.5,P=12.;vec2 p=u*12.;for(int i=0;i<6;i++){s+=n(p,P)*k;p=p*2.+7.;P*=2.;k*=.5;}gl_FragColor=vec4(s,s,s,1.);}' }), blt);
  const GY = C.ay ? V3(...C.ay).normalize() : D.GY, gu = { gy: { value: GY }, z: uZ, bl: { value: blt.texture }, u1: uC(C.ufuk), u2: uC(C.orta), u3: uC(C.tepe), gc: uC(C.gunes), bc: uC(C.bul), kr: uKr };
  const gmt = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: gu, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 gy,u1,u2,u3,gc,bc;uniform float z,kr;uniform sampler2D bl;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(u1,u2,smoothstep(0.,.3,y));c=mix(c,u3,smoothstep(.22,.85,y));float s=max(dot(v,gy),0.);
${C.yil ? `vec2 k=vec2(atan(v.x,v.z)*60.,v.y*90.);vec2 i=floor(k);float r=h(i);vec2 o=fract(k)-.5-(vec2(h(i+3.),h(i+9.))-.5)*.7;c+=vec3(.9,.95,1.)*step(.93,r)*smoothstep(.16,.02,length(o))*${C.yil.toFixed(1)}*smoothstep(.05,.3,y);c+=gc*(smoothstep(.9982,.9987,s)*(.75+.35*texture2D(bl,v.xy*3.3).r)+pow(s,300.)*.35+pow(s,14.)*.12);` : 'c+=gc*(pow(s,6.)*.28+pow(s,60.)*.5+pow(s,900.)*4.);'}
vec2 q=v.xz/(y+.16)*1.25/12.+vec2(z*.001,0.);float b=smoothstep(.46,.78,texture2D(bl,q).r),b2=texture2D(bl,q*1.7+.25).r;c=mix(c,mix(bc*.62,bc,smoothstep(.3,.7,b2)+pow(s,4.)*.4),b*smoothstep(.02,.16,y)*${C.bm.toFixed(2)});gl_FragColor=vec4(c*(1.-kr),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const gk = new T.Mesh(new T.SphereGeometry(330, 40, 24), gmt); gk.renderOrder = 60; gk.position.y = -6; gk.castShadow = false; gk.userData.canli = 1;
  const es = new T.Scene(), al = new T.Mesh(new T.CircleGeometry(200, 32), new T.MeshBasicMaterial({ color: new T.Color(C.zemin).lerp(new T.Color(C.ty), .6).multiplyScalar(.75), side: T.DoubleSide })); es.add(gk, al); al.rotation.x = -Math.PI / 2; al.position.y = -9;
  const pm = new T.PMREMGenerator(renderer), cev = pm.fromScene(es, 0, 1, 800); pm.dispose(); al.geometry.dispose(); al.material.dispose(); O.add(gk); D.gok = gk; await nefes();

  /* ---- diyarın yapıları ---- */
  await R.yap(X); asama(.72); await nefes(); O.updateMatrixWorld(true);
  // hale ve alev: iki toplu çizim
  const alv = tuv(128, 256, q => { for (let i = 0; i < 60; i++) { const u = i / 60, y = 225 - u * 200, r = (44 * Math.pow(Math.sin(Math.min(1, (1 - u) * .93 + .07) * Math.PI * .62 + .35), 2)) * (1 - u * .55) + 2, g = q.createRadialGradient(64, y, 0, 64, y, r); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 256); } });
  for (const tur of [0, 1]) { const L = HL.filter(q => q[6] === tur); if (!L.length) continue; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(L.length * 4), c = new Float32Array(L.length * 4), f = new Float32Array(L.length);
    L.forEach(([P, v, s, r, k, e], i) => { const w = v.clone().applyMatrix4(P.matrixWorld), S = P.matrixWorld.getMaxScaleOnAxis(); a.set([w.x, w.y, w.z, s * S], i * 4); c.set([r.r, r.g, r.b, k], i * 4); f[i] = e; }); g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('c', new T.InstancedBufferAttribute(c, 4)); g.setAttribute('f', new T.InstancedBufferAttribute(f, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { m: { value: tur ? alv : hx }, zz: uZ }, vertexShader: `attribute vec4 a,c;attribute float f;uniform float zz;varying vec2 u;varying vec4 vc;void main(){u=position.xy+.5;vec4 v=modelViewMatrix*vec4(a.xyz,1.);${tur ? 'v.xy+=vec2(position.x*.62*(1.+.1*sin(zz*13.+f)),position.y+.38)*a.w*vec2(1.,1.+.16*sin(zz*10.+f*2.)+.08*sin(zz*23.+f));' : 'v.xy+=position.xy*a.w*(1.+.08*sin(zz*9.+f)+.05*sin(zz*17.+f*2.));'}vc=c;vc.a*=smoothstep(.6,2.4,-v.z)*(1.-smoothstep(60.,130.,-v.z)*.6);gl_Position=projectionMatrix*v;}`, fragmentShader: 'uniform sampler2D m;varying vec2 u;varying vec4 vc;void main(){gl_FragColor=vec4(vc.rgb,texture2D(m,u).a*vc.a);\n#include <colorspace_fragment>\n}' });
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 70; o.castShadow = false; o.userData.canli = 1; O.add(o); }
  // hareketsiz parçalar yüzeyine göre tek parçaya birleşir (yüzlerce çizim yerine birkaç düzine)
  { const S = new Map(), sil = []; (function gez(p) { for (const o of p.children) { if (o.userData.canli) continue; if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material)) { const k = o.material.uuid + (o.castShadow ? 1 : 0); if (!S.has(k)) S.set(k, { m: o.material, g: o.castShadow, L: [] }); let g = o.geometry; if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g = g.clone().applyMatrix4(o.matrixWorld); S.get(k).L.push(g); sil.push(o); } gez(o); } })(O);
    for (const o of sil) { o.geometry.dispose(); if (!o.children.length) o.removeFromParent(); else o.geometry = new T.BufferGeometry(); } for (const { m, g, L } of S.values()) { const o = new T.Mesh(birl(L), m); o.castShadow = false; o.userData.sg = g; O.add(o); for (const q of L) q.dispose(); } for (let i = O.children.length - 1; i >= 0; i--) { const q = O.children[i]; if (q.isGroup && !q.userData.canli) { let d = false; q.traverse(e => { if (e !== q && !e.isGroup || e.userData.canli) d = true; }); if (!d) q.removeFromParent(); } } }
  await nefes();

  /* ---- hareketsiz gölge: güneşten bir kez çizilir, her karede yeniden hesaplanmaz ---- */
  const SW = 1536, SH = 2560, gk1 = new T.OrthographicCamera(), dt = new T.DepthTexture(SW, SH, T.UnsignedIntType); dt.minFilter = dt.magFilter = T.NearestFilter; const srt = new T.WebGLRenderTarget(SW, SH, { depthTexture: dt, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  gk1.up.set(0, 0, -1); if (Math.abs(GY.z) > .75) gk1.up.set(1, 0, 0); gk1.position.copy(GY).multiplyScalar(160).add(V3(0, 0, -34)); gk1.lookAt(0, 0, -34); gk1.updateMatrixWorld(); { const b = new T.Box3(), iv = gk1.matrixWorldInverse; for (const x of [-26, 26]) for (const z of [-90, 26]) for (const y of [-1, 3]) b.expandByPoint(V3(x, y, z).applyMatrix4(iv)); Object.assign(gk1, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: 1, far: 360 }); gk1.updateProjectionMatrix(); }
  const gM = new T.Matrix4().multiplyMatrices(gk1.projectionMatrix, gk1.matrixWorldInverse), dS = new T.Scene(), sg = [], ORT = {}, orn = m => { const al = m.alphaTest > 0, k = al ? m.uuid : m.side; if (ORT[k]) return ORT[k]; const q = ORT[k] = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }); if (al) { q.map = m.map; q.alphaMap = m.alphaMap; q.alphaTest = m.alphaTest; } return q; };
  hepsi(); const gizli = []; O.traverse(o => { if (!o.isMesh) return; if (o.userData.sg && !Array.isArray(o.material)) { sg.push([o, o.material]); o.material = orn(o.material); } else if (o.visible) { gizli.push(o); o.visible = false; } }); for (const k of D.kul) if (k.U) { k.U.visible = false; }
  O.visible = true; dS.add(O); { const e = renderer.getRenderTarget(), a = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.setRenderTarget(srt); renderer.clear(); renderer.render(dS, gk1); renderer.setRenderTarget(e); renderer.shadowMap.enabled = a; } O.visible = false; dS.remove(O); for (const [o, m] of sg) o.material = m; for (const o of gizli) o.visible = true; for (const k in ORT) ORT[k].dispose(); asama(.82); await nefes();
  const gU = { dG: { value: dt }, mG: { value: gM }, kG: uKay, pG: { value: new T.Vector2(1 / SW, 1 / SH) }, kr: uKr }, L0 = T.ShaderChunk.lights_fragment_begin, li = L0.indexOf('directionalLightShadow = directionalLightShadows'), LB = li < 0 ? '' : (L0.slice(0, li) + 'directLight.color*=dyG;\n\t\t' + L0.slice(li)).replace('NUM_POINT_LIGHTS > 0', 'NUM_POINT_LIGHTS > 99').replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\t#if UNROLLED_LOOP_INDEX > 0\n\t\tdirectLight.color=vec3(0.);\n\t\t#endif'); // dövüşçülerin kenar ve köşe ışıkları dünyayı boyamaz // yalnız güneş (gölge atan tek yön ışığı)
  if (!LB.includes('dyG')) throw Error('gölge');
  const golgele = m => { // yüzeye hazır gölge eklenir; benzer yüzeyler aynı programı paylaşır (açılış uzamaz)
    const e = m.userData.an ? m.onBeforeCompile : null, rz = m.userData.ruz; m.onBeforeCompile = s => { if (e) e.call(m, s); Object.assign(s.uniforms, gU); if (rz) s.uniforms.zz = uZ;
      s.vertexShader = `varying vec3 vDG;${rz ? 'uniform float zz;' : ''}\n` + s.vertexShader.replace('#include <project_vertex>', `${rz ? 'float rk=1.-uv.y,rf=position.x*.7+position.z*.9;transformed+=normal*rk*(.2+.2*sin(zz*3.1+uv.x*1.2+position.y*1.6+rf)+.09*sin(zz*5.3+position.y*3.+rf));' : ''}vec4 dq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ndq=instanceMatrix*dq;\n#endif\nvDG=(modelMatrix*dq).xyz;\n#include <project_vertex>`);
      if (rz) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{float a=.38*(1.-uv.y)*cos(zz*3.1+uv.x*1.2+position.y*1.6+position.x*.7+position.z*.9);objectNormal.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*objectNormal.xz;}');
      s.fragmentShader = 'varying vec3 vDG;uniform highp sampler2D dG;uniform mat4 mG;uniform vec3 kG;uniform vec2 pG;uniform float kr;\nfloat dGo(vec2 u,float z){vec2 t=u/pG-.5,f=fract(t);u=(floor(t)+.5)*pG;vec4 d=step(vec4(z),vec4(texture2D(dG,u).r,texture2D(dG,u+vec2(pG.x,0.)).r,texture2D(dG,u+vec2(0.,pG.y)).r,texture2D(dG,u+pG).r));return mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y);}\nfloat dGg(){vec3 p=(mG*vec4(vDG-kG,1.)).xyz*.5+.5;if(p.x<.002||p.y<.002||p.x>.998||p.y>.998)return 1.;p.z-=.0009;return .5*(dGo(p.xy+pG*vec2(-.6,.5),p.z)+dGo(p.xy+pG*vec2(.6,-.5),p.z));}\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', 'float dyG=dGg();\n' + LB).replace('#include <opaque_fragment>', 'outgoingLight*=1.-kr;\n#include <opaque_fragment>'); };
    const ad = 'dy' + (m.userData.an || '') + (rz ? 'r' : ''); m.customProgramCacheKey = () => ad;
  };
  O.traverse(o => { if (o.material) for (const m of [].concat(o.material)) { if (!MAT.has(m)) { MAT.add(m); if (m.isMeshStandardMaterial) golgele(m); } } if (o.geometry) GEO.add(o.geometry); });
  for (const k in ME) if (ME[k].isMaterial) MAT.add(ME[k]);

  /* ---- ışık ve sis ---- */
  const eski = { env: scene.environment, ei: scene.environmentIntensity, fog: scene.fog, h: o.hemi.intensity, sc: sun.color.getHex(), si: sun.intensity }; D.gun = C.gun;
  D.ac = () => { world.add(O); O.visible = true; scene.environment = cev.texture; scene.environmentIntensity = C.cev; scene.fog = new T.Fog(C.sisr ?? new T.Color(C.ufuk).lerp(new T.Color(C.orta), .25), C.sis[0], C.sis[1]); o.hemi.intensity = eski.h * C.oyun; sun.color.set(C.gr); sun.intensity = C.gun; };
  D.yerlestir = (x, z, y = 0) => { O.position.set(x, y + o.zemin, z); uKay.value.copy(O.position); }; // dövüşte diyar kaydırılır, ring hep merkezde kalır
  D.guncel = dt => { uZ.value += dt; for (const f of D.adim) f(dt); gk.position.x = camera.position.x - O.position.x; gk.position.z = camera.position.z - O.position.z; D.gor(); };
  D.kapat = () => { O.removeFromParent(); scene.environment = eski.env; scene.environmentIntensity = eski.ei; scene.fog = eski.fog; o.hemi.intensity = eski.h; sun.color.setHex(eski.sc); sun.intensity = eski.si; for (const m of MAT) m.dispose(); for (const g of GEO) g.dispose(); for (const t of TEX) t.dispose(); O.traverse(q => { if (q.isInstancedMesh) q.dispose(); }); blt.dispose(); srt.dispose(); dt.dispose(); cev.dispose(); };
  // yürürken içinden geçilmez: ağaç, ev, direk
  D.carp = (p, r = .38) => { for (let t = 0; t < 2; t++) for (const [x, z, q] of D.engel) { const dx = p.x - x, dz = p.z - z, m = q + r, d2 = dx * dx + dz * dz; if (d2 < m * m) { const d = Math.sqrt(d2) || .01; p.x = x + dx / d * m; p.z = z + dz / d * m; } } return p; };
  D.seyrelt = () => { for (const k of D.kul) if (k.dm < 40) k.n = k.n >> 1; D.gor(true); }; // zayıf telefon
  D.uc = () => { let n = 0, c = 0; O.traverse(o => { if (o.isMesh && o.visible) { c++; const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return [Math.round(n), c]; };
  asama(.86); return D;
}
