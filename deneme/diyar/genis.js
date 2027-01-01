// AÇIK DÜNYALAR — geniş harita: yol ağı, nehir, köprü, tepeler, sıradağ çemberi, oyuncuyla gezen gölge ve küçük harita.
// Diyarın C.bg ayarı: { R, yol:[{w,t,p}], su:[[x,z,w]], gol:[[x,z,r]], meydan:[[x,z,r,t]], tepe:[[x,z,r,h]], duz:[[x,z,r,gecis,h]], kopru:[{x,z,a,l,w,h,k}], tarla:[{x,z,w,d,a,c}], kapi, bas, usta, halk }
import * as T from 'three';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const hs = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b; };
const fb = (x, y, o = 4) => { let s = 0, k = .5, t = 0; for (let i = 0; i < o; i++) { s += vn(x, y) * k; t += k; x = x * 2.03 + 17; y = y * 2.03 + 5; k *= .5; } return s / t; };
// yumuşak eğri: köşe noktalarından sık noktalar
const egri = (p, ad = 6) => { const L = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / ad)); for (let j = 0; j < n; j++) { const t = j / n; L.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } } L.push(p[p.length - 1]); return L; };

export function bgKur(C, NO, D, BOS, rnd) {
  const S = C.bg, R = S.R, E = R + 14, M = 416, AD = 2 * E / M;
  /* ---- uzaklık alanları: yola, toprak yola, suya ---- */
  const alan = () => new Float32Array(M * M).fill(40), YT = alan(), YP = alan(), SU = alan(), TR = new Float32Array(M * M);
  const ix = v => (v + E) / AD - .5, cz = i => (i + .5) * AD - E;
  const damga = (F, a, b, wa, wb) => { const g = 30 + Math.max(wa, wb), x0 = Math.max(0, Math.floor(ix(Math.min(a[0], b[0]) - g))), x1 = Math.min(M - 1, Math.ceil(ix(Math.max(a[0], b[0]) + g))), z0 = Math.max(0, Math.floor(ix(Math.min(a[1], b[1]) - g))), z1 = Math.min(M - 1, Math.ceil(ix(Math.max(a[1], b[1]) + g))), dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz || 1;
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const x = cz(i) - a[0], z = cz(j) - a[1], t = cl((x * dx + z * dz) / q, 0, 1), d = Math.hypot(x - dx * t, z - dz * t) - (wa + (wb - wa) * t), k = j * M + i; if (d < F[k]) F[k] = d; } };
  for (const y of S.yol) { const L = egri(y.p); for (let i = 0; i < L.length - 1; i++) damga(y.t ? YT : YP, L[i], L[i + 1], y.w, y.w); }
  for (const [x, z, r, t] of S.meydan || []) damga(t ? YT : YP, [x, z], [x, z], r, r);
  if (S.su) { const L = egri(S.su, 9); for (let i = 0; i < L.length - 1; i++) damga(SU, L[i], L[i + 1], L[i][2], L[i + 1][2]); } for (const [x, z, r] of S.gol || []) { damga(SU, [x, z], [x, z], r, r); damga(SU, [x + r * .5, z + r * .25], [x - r * .3, z - r * .4], r * .75, r * .6); }
  for (const t of S.tarla || []) { const c = Math.cos(t.a || 0), s = Math.sin(t.a || 0), g = Math.hypot(t.w, t.d) / 2 + 2; for (let j = Math.max(0, Math.floor(ix(t.z - g))); j <= Math.min(M - 1, Math.ceil(ix(t.z + g))); j++) for (let i = Math.max(0, Math.floor(ix(t.x - g))); i <= Math.min(M - 1, Math.ceil(ix(t.x + g))); i++) { const x = cz(i) - t.x, z = cz(j) - t.z, u = Math.abs(x * c - z * s) - t.w / 2, v = Math.abs(x * s + z * c) - t.d / 2, d = Math.max(u, v); if (d < 1) TR[j * M + i] = Math.max(TR[j * M + i], cl(.5 - d * .5, 0, 1) * (t.c ? 1 : .5)); } }
  const oku = F => (x, z) => { const a = cl(ix(x), 0, M - 1.001), b = cl(ix(z), 0, M - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * M + i; return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + M] * (1 - u) + F[k + M + 1] * u) * v; };
  const yT = oku(YT), yP = oku(YP), suU = oku(SU), tar = oku(TR), yol = (x, z) => Math.min(yT(x, z), yP(x, z));

  /* ---- yer biçimi: su yüzü 0 ---- */
  const h = (x, z) => {
    const r = Math.hypot(x, z), s = suU(x, z), ya = yol(x, z); let y = (S.taban ?? 4) + (fb(x * .0105 + NO * 7, z * .0105 + 3, 4) - .45) * C.ova;
    for (const [a, b, q, t] of S.tepe || []) { const d = Math.hypot(x - a, z - b) / q; if (d < 1) y += t * (1 - sm(0, 1, d)) * (.85 + .3 * vn(x * .06, z * .06)); }
    y += (fb(x * .07, z * .07, 2) - .5) * 2.2 * sm(0, 9, ya); if (S.su || S.gol) { if (y < 2) y = 2 - (2 - y) * .12; }
    const g = sm(R - 26, R + 120, r + (fb(x * .012 + 9, z * .012, 2) - .5) * 46); if (g > 0) y += C.dag * g * (26 + 190 * Math.pow(fb(x * .0085 + 40 + NO, z * .0085, 5), 1.5)) * (s < 40 ? .12 + .88 * sm(0, 40, s) : 1);
    for (const [a, b, q, w, t] of S.duz || []) { const d = Math.hypot(x - a, z - b); if (d < q + w) y += (t - y) * (1 - sm(q, q + w, d)); }
    if (s < 30) { y = 1.5 + (y - 1.5) * sm(-2, 30, s); if (s < 3) y += (-2.8 - y) * (1 - sm(-6, 3, s)); }
    return y;
  };
  /* ---- zemin ağı: içeride sık, dışarıda seyrek; parçalara bölünür, görünmeyen çizilmez ---- */
  const AR = 3, n0 = Math.ceil((R + 6) / AR), IN = n0 * AR, EX = []; { let a = IN, d = AR; while (a < R + 290) { d *= 1.16; a += d; EX.push(a); } }
  const AX = [...EX.map(v => -v).reverse()]; for (let i = -n0; i <= n0; i++) AX.push(i * AR); AX.push(...EX); const N = AX.length, no = EX.length, YH = new Float32Array(N * N);
  const bul = v => { if (v >= -IN && v < IN) return no + Math.floor((v + IN) / AR); let i = v < 0 ? 0 : no + 2 * n0; const son = v < 0 ? no - 1 : N - 2; while (i < son && AX[i + 1] <= v) i++; return cl(i, 0, N - 2); };
  const KP = (S.kopru || []).map(k => ({ ...k, c: Math.cos(k.a || 0), s: Math.sin(k.a || 0) })), kop = (x, z) => { for (const k of KP) { const a = x - k.x, b = z - k.z, u = a * k.s + b * k.c, v = a * k.c - b * k.s; if (Math.abs(u) <= k.l / 2 && Math.abs(v) <= k.w / 2) { const t = u / (k.l / 2); return k.h + k.k * (1 - t * t); } } return null; };
  const zY = (x, z) => { const i = bul(x), j = bul(z), u = cl((x - AX[i]) / (AX[i + 1] - AX[i]), 0, 1), v = cl((z - AX[j]) / (AX[j + 1] - AX[j]), 0, 1), k = j * N + i, a = YH[k], b = YH[k + 1], c = YH[k + N], d = YH[k + N + 1]; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
  const B = { h, yol, yT, su: suU, tar, R, KP, zY };
  B.zemin = async ({ renderer, O, TEX, tas, ct, tt, AK, nefes }) => {
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) YH[j * N + i] = h(AX[i], AX[j]); if (j % 24 === 23) await nefes(); }
    D.Y = (x, z) => { const k = kop(x, z); return k == null ? zY(x, z) : Math.max(k, zY(x, z)); };
    const NR = new Int8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(N - 1, j + 1), x = (YH[j * N + a] - YH[j * N + b]) / (AX[b] - AX[a]), z = (YH[c * N + i] - YH[d * N + i]) / (AX[d] - AX[c]), l = 127 / Math.hypot(x, 1, z), k = (j * N + i) * 4; NR[k] = x * l; NR[k + 1] = l; NR[k + 2] = z * l; }
    await nefes();
    const px = new Uint8Array(M * M * 4), q8 = v => cl(Math.round((v + 4) / 16 * 255), 0, 255); for (let i = 0; i < M * M; i++) { px[i * 4] = q8(YT[i]); px[i * 4 + 1] = q8(YP[i]); px[i * 4 + 2] = TR[i] * 255; px[i * 4 + 3] = q8(SU[i]); }
    const mk = new T.DataTexture(px, M, M); mk.magFilter = mk.minFilter = T.LinearFilter; mk.needsUpdate = true; TEX.push(mk); B.px = px;
    const uC = k => ({ value: new T.Color(k) }), yt = C.yt === 2 ? tas(0xb0aaa0).map : tt, YK = C.yt === 2 ? (q => (q.r + q.g + q.b) / 3 * Math.pow(AK, -2.2))(new T.Color(0xb0aaa0)) : 1;
    const gm = new T.MeshStandardMaterial({ roughness: C.puruz, metalness: 0 }); gm.userData.an = 'gz' + NO; gm.onBeforeCompile = s => {
      Object.assign(s.uniforms, { ct: { value: C.zt ? tt : ct }, tt: { value: tt }, yt: { value: yt }, mk: { value: mk }, cA: uC(C.zemin), cA2: uC(C.zemin2 ?? C.zemin), cB: uC(C.ty), cT: uC(C.tp ?? 0x8a6a44), cK: uC(C.kaya), cE: uC(C.ekin ?? 0x9a7a3a) }); s.vertexShader = 'varying vec3 vP;varying vec3 vNN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNN=normal;');
      s.fragmentShader = `varying vec3 vP;varying vec3 vNN;uniform sampler2D ct,tt,yt,mk;uniform vec3 cA,cA2,cB,cK,cT,cE;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}\n` + s.fragmentShader.replace('#include <map_fragment>', `vec2 q=vP.xz;vec3 w=vec3(.33),nn=normalize(vNN);float a=dot(texture2D(ct,q*.16).rgb,w)*.45+dot(texture2D(ct,q*.037).rgb,w)*.35+dot(texture2D(ct,q*.0083).rgb,w)*.2;float tb=dot(texture2D(tt,q*.14).rgb,w),b=dot(texture2D(yt,q*${C.yt === 2 ? '.3' : '.14'}).rgb,w)*${YK.toFixed(4)};float kk=dot(texture2D(tt,vP.xy*.05+vP.zz*.03).rgb,w),kk2=dot(texture2D(tt,vP.zy*.013+vP.xx*.009).rgb,w);
vec4 m4=texture2D(mk,q/${(2 * E).toFixed(1)}+.5);float ic=step(max(abs(q.x),abs(q.y)),${(E - 2).toFixed(1)}),n1=(gn(q*1.7)-.5)*.9,n2=(gn(q*.55)-.5)*1.5;float vK=(1.-smoothstep(-.15,.5,m4.r*16.-4.+n1))*ic,vT=(1.-smoothstep(-.9,.9,m4.g*16.-4.+n1+n2))*ic,eT=smoothstep(.2,.45,m4.b)*ic,eS=(1.-smoothstep(.5,2.1,vP.y+(a-.3)*2.+n2*.3))*step(.001,1.-m4.a);
float mn=gn(q*.014+3.)*.65+gn(q*.05)*.35;vec3 c1=mix(cA,cA2,smoothstep(.35,.72,mn))*(${C.zt ? '.55+a*2.6' : '.35+a*2.4'})*(.8+.4*gn(q*.12));vec3 c2=cB*(${C.yt === 2 ? '.35+b*1.7' : '.5+b*2.9'}),c3=cT*(.5+tb*2.7);
c1=mix(c1,cE*(.5+tb*2.4)*(.82+.25*sin(q.x*4.2+n1)),eT);c1=mix(c1,cT*(.5+tb*2.3)*.8,eS*${C.su0 ?? '.8'});c1=mix(c1,c3,vT);float e=1.-smoothstep(${C.dik},nn.y);vec3 cc=mix(mix(c1,c2,vK),cK*(.25+kk*2.2+kk2*1.6)*(.75+.5*gn(vP.xy*.13+vP.zz*.1)),e*(1.-vK)*(1.-vT*.7));cc=mix(cc,vec3(.86,.89,.96),smoothstep(${C.kar.toFixed(1)},${(C.kar + 16).toFixed(1)},vP.y+(a-.3)*26.)*smoothstep(.4,.7,nn.y)*(1.-vK*.62));diffuseColor.rgb*=cc;`).replace('#include <emissivemap_fragment>', C.lav ? `#include <emissivemap_fragment>
{float n1=abs(gn(vP.xz*.35+gn(vP.xz*.9)*1.4)-.5),n2=abs(gn(vP.xz*.11+7.)-.5);float cz=(1.-smoothstep(.0,.045,n1))*(1.-smoothstep(.1,.3,n2))+(1.-smoothstep(.0,.03,n2))*.8;cz*=(1.-max(vK,vT))*(1.-.85*smoothstep(12.,46.,vP.y));totalEmissiveRadiance+=vec3(2.4,.42,.03)*cz*(.75+.25*sin(zz*2.+vP.x*.4+vP.z*.3));}` : '#include <emissivemap_fragment>'); if (C.lav) { s.uniforms.zz = D.zaman; s.fragmentShader = 'uniform float zz;\n' + s.fragmentShader; }
    };
    const P = 28; for (let j = 0; j < N - 1; j += P) for (let i = 0; i < N - 1; i += P) { const w = Math.min(P, N - 1 - i), d = Math.min(P, N - 1 - j), W = w + 1, p = new Float32Array(W * (d + 1) * 3), nr = new Int8Array(W * (d + 1) * 4), id = new Uint16Array(w * d * 6); let k = 0;
      for (let b = 0; b <= d; b++) for (let a = 0; a <= w; a++, k++) { const t = (j + b) * N + i + a; p[k * 3] = AX[i + a]; p[k * 3 + 1] = YH[t]; p[k * 3 + 2] = AX[j + b]; nr.set(NR.subarray(t * 4, t * 4 + 4), k * 4); } k = 0;
      for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) { const o = b * W + a; id.set([o, o + W, o + 1, o + 1, o + W, o + W + 1], k); k += 6; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 4, true)); g.setIndex(new T.BufferAttribute(id, 1)); g.computeBoundingSphere(); const o = new T.Mesh(g, gm); o.receiveShadow = true; o.userData.canli = 1; O.add(o); }
    return gm;
  };
  const egim = (x, z) => { const e = .7; return Math.hypot(D.Y(x + e, z) - D.Y(x - e, z), D.Y(x, z + e) - D.Y(x, z - e)) / (2 * e); }; B.egim = egim;
  /* ---- yer seçimi ---- */
  B.yer = (n, f = null, { ara = 4, y = 2.2, s = 3, r = .6, ust = 60, dik = .8, rr = R + 26 } = {}) => { const L = [], K = new Map(), h = ara, key = (x, z) => Math.floor(x / h) * 9999 + Math.floor(z / h); for (let t = 0; t < n * 14 && L.length < n; t++) { const a = rnd() * 6.2832, q = Math.sqrt(rnd()) * rr, x = Math.cos(a) * q, z = Math.sin(a) * q; if (f && rnd() > f(x, z)) continue; if (yol(x, z) < y + r || suU(x, z) < s || tar(x, z) > .02) continue; const Y = D.Y(x, z); if (Y > ust || egim(x, z) > dik || BOS.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r)) continue;
    let ok = true; for (let i = -1; i < 2 && ok; i++) for (let j = -1; j < 2 && ok; j++) for (const p of K.get(key(x + i * h, z + j * h)) || []) if (Math.hypot(p[0] - x, p[1] - z) < ara) { ok = false; break; } if (!ok) continue; const p = [x, z], k = key(x, z); L.push(p); K.has(k) ? K.get(k).push(p) : K.set(k, [p]); } return L; };
  // otlar: kareye göre hep aynı yerde çıkar. yog: metrekareye kaç tane · ek: ekin tarlası için
  B.kare = (yog, f, ek = 0) => (ci, cj, h) => { let sd = ((ci * 73856093) ^ (cj * 19349663) ^ (NO * 83492791)) >>> 0; const q = () => (sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296; q(); const X = (ci + .5) * h, Z = (cj + .5) * h, A = []; if (Math.hypot(X, Z) > R + 30 || !ek && yol(X, Z) < -h || suU(X, Z) < -h) return new Float32Array(0); const yk = BOS.filter(b => Math.hypot(b[0] - X, b[1] - Z) < b[2] + h * .71);
    for (let i = 0, n = Math.round(yog * h * h); i < n; i++) { const x = (ci + q()) * h, z = (cj + q()) * h; if (ek ? tar(x, z) < ek - .2 || tar(x, z) > ek + .2 : yT(x, z) < .5 || yP(x, z) < .35 || suU(x, z) < 1.8 || tar(x, z) > .1 || yk.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2] * .86) || egim(x, z) > .75) continue; const m = f(x, z, q); if (m) A.push(...m.elements); } return new Float32Array(A); };

  /* ---- yürüme: yakındaki engeller, su ve sarp yamaç ---- */
  B.bitir = D => {
    const G = 16, K = new Map(), TUM = D.engel, son = { i: 1e9, j: 1e9 }; D.tum = TUM; for (const e of TUM) for (let i = Math.floor((e[0] - e[2] - 1) / G); i <= Math.floor((e[0] + e[2] + 1) / G); i++) for (let j = Math.floor((e[1] - e[2] - 1) / G); j <= Math.floor((e[1] + e[2] + 1) / G); j++) { const k = i * 4096 + j; K.has(k) ? K.get(k).push(e) : K.set(k, [e]); }
    D.yakin = (x, z) => { const i = Math.floor(x / G), j = Math.floor(z / G); if (i === son.i && j === son.j) return; son.i = i; son.j = j; const S = new Set(); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const e of K.get((i + a) * 4096 + j + b) || []) S.add(e); D.engel = [...S]; };
    const yasak = (x, z) => Math.hypot(x, z) > R || kop(x, z) == null && (zY(x, z) < -.25 || egim(x, z) > 1.25 && yol(x, z) > 1); D.yasak = yasak;
    D.git = (P, x, z) => { // suya, uçuruma girmez; kıyı boyunca kayar
      if (!yasak(P.x, P.z)) { P.ok = [P.x, P.z]; return; } const dx = P.x - x, dz = P.z - z; if (!yasak(x, z)) for (const a of [.35, -.35, .8, -.8, 1.25, -1.25]) { const c = Math.cos(a), s = Math.sin(a), k = c, X = x + (dx * c - dz * s) * k, Z = z + (dx * s + dz * c) * k; if (!yasak(X, Z)) { P.x = X; P.z = Z; D.carp(P); if (!yasak(P.x, P.z)) { P.ok = [P.x, P.z]; return; } } }
      [P.x, P.z] = yasak(x, z) && P.ok ? P.ok : [x, z]; };
    // küçük harita
    const W = 384, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), im = g.createImageData(W, W), rk = k => { const q = new T.Color(k); return [q.r, q.g, q.b].map(v => 255 * Math.pow(v, 1 / 2.2)); }, kA = rk(C.zemin), kB = rk(C.zemin2 ?? C.zemin), kY = rk(C.ty).map(v => Math.min(255, v * 1.15)), kT = rk(C.tp ?? 0x8a6a44).map(v => Math.min(255, v * 1.25)), kK = rk(C.kaya), kE = [214, 178, 84], kS = C.suR || [58, 120, 168];
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = ((i + .5) / W * 2 - 1) * E, z = ((j + .5) / W * 2 - 1) * E, y = zY(x, z), e = (zY(x + 2, z + 2) - zY(x - 2, z - 2)) * .09, r = Math.hypot(x, z); let q = vn(x * .014 + 3, z * .014 + 3) > .5 ? kB : kA; if (r > R) q = kK; if (tar(x, z) > .25) q = kE; if (yP(x, z) < .6) q = kT; if (yT(x, z) < .6) q = kY; if (y < 0) q = kS; const b = y < 0 ? 1 : cl(1.05 - e, .55, 1.4), k = (j * W + i) * 4; for (let t = 0; t < 3; t++) im.data[k + t] = q[t] * b; im.data[k + 3] = 255; } g.putImageData(im, 0, 0);
    const at = v => (v / E + 1) / 2 * W; g.fillStyle = 'rgba(22,48,24,.5)'; for (const e of TUM) if (e[2] < 1) { g.beginPath(); g.arc(at(e[0]), at(e[1]), 1.5, 0, 7); g.fill(); } for (const e of TUM) if (e[2] > 1.5) { g.fillStyle = '#5a2c22'; g.beginPath(); g.arc(at(e[0]), at(e[1]), Math.max(1.6, e[2] * W / E / 2 * .8), 0, 7); g.fill(); }
    for (const k of KP) { g.save(); g.translate(at(k.x), at(k.z)); g.rotate(-(k.a || 0)); g.fillStyle = '#e8dcc0'; g.fillRect(-k.w * W / E / 4, -k.l * W / E / 4, k.w * W / E / 2, k.l * W / E / 2); g.restore(); }
    D.harita = c; D.hk = v => at(v); D.hol = W / (2 * E); D.R = R; D.buyuk = true;
  };
  return B;
}

/* ---- gölge: yakında keskin ve oyuncuyla gezer, uzakta bütün harita için bir kez çizilir ---- */
export function bgGolge({ renderer, O, D, GY }) {
  const S = 2048, yap = (s, tip) => { const dt = new T.DepthTexture(s, s, tip); dt.minFilter = dt.magFilter = T.NearestFilter; return [dt, new T.WebGLRenderTarget(s, s, { depthTexture: dt, minFilter: T.NearestFilter, magFilter: T.NearestFilter })]; };
  const [dt, srt] = yap(S, T.UnsignedIntType), [du, sru] = yap(S, T.UnsignedShortType), mG = new T.Matrix4(), mU = new T.Matrix4(), sS = new T.Scene(), K = [], ORT = {}, IM = [];
  const orn = m => { const al = m.alphaTest > 0, k = al ? m.uuid : 'd'; if (ORT[k]) return ORT[k]; const q = ORT[k] = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }); if (al) { q.map = m.map; q.alphaMap = m.alphaMap; q.alphaTest = m.alphaTest; } return q; };
  const cam = new T.OrthographicCamera(); cam.up.set(0, 0, -1); if (Math.abs(GY.z) > .75) cam.up.set(1, 0, 0); cam.position.copy(GY); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); const q0 = cam.quaternion.clone(), sag = new T.Vector3(1, 0, 0).applyQuaternion(q0), yuk = new T.Vector3(0, 1, 0).applyQuaternion(q0);
  const ciz = (rt, M, x, z, y, yr, uz) => { const b = new T.Box3(), iv = new T.Matrix4().makeRotationFromQuaternion(q0).invert(), v = new T.Vector3(); for (const a of [-yr, yr]) for (const c of [-yr, yr]) for (const e of [-3, 5]) b.expandByPoint(v.set(a, e, c).applyMatrix4(iv)); const h = Math.max(b.max.x, -b.min.x), k = Math.max(b.max.y, -b.min.y), c = new T.Vector3(x, y, z), tx = 2 * h / S, ty = 2 * k / S, a = Math.round(c.dot(sag) / tx) * tx, e = Math.round(c.dot(yuk) / ty) * ty;
    cam.position.copy(GY).multiplyScalar(c.dot(GY) + uz).addScaledVector(sag, a).addScaledVector(yuk, e); Object.assign(cam, { left: -h, right: h, top: k, bottom: -k, near: 1, far: uz * 2 }); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    for (const [o, A, n] of IM) { let t = 0; const B = o.instanceMatrix.array, r2 = (yr + 30) ** 2; for (let i = 0, j = 0; i < n; i++, j += 16) { const dx = A[j + 12] - x, dz = A[j + 14] - z; if (dx * dx + dz * dz > r2) continue; for (let e = 0; e < 16; e++) B[t * 16 + e] = A[j + e]; t++; } o.count = t; o.visible = t > 0; o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, t * 16); o.instanceMatrix.needsUpdate = true; }
    const er = renderer.getRenderTarget(), se = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sS, cam); renderer.setRenderTarget(er); renderer.shadowMap.enabled = se; M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); };
  let sx = 1e9, sz = 1e9;
  return { S, dt, srt, du, mG, mU,
    kur: async () => { O.updateMatrixWorld(true); O.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.userData.sg || Array.isArray(o.material)) return; const m = new T.Mesh(o.geometry, orn(o.material)); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); sS.add(m); });
      for (const k of D.kul) { if (!k.golge || !k.A) continue; for (const q of k.uz ? [k.uz] : k.L) { const o = new T.InstancedMesh(q.sh || q.ge, orn(q.sm || q.ma), k.n); o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); IM.push([o, k.A, k.n]); sS.add(o); } }
      ciz(sru, mU, 0, 0, 0, D.R0 || 335, 600); sx = D.bas[0]; sz = D.bas[1]; ciz(srt, mG, sx, sz, D.Y(sx, sz), 50, 170); },
    izle: (x, z) => { if (Math.hypot(x - sx, z - sz) < 13) return; sx = x; sz = z; ciz(srt, mG, x, z, D.Y(x, z), 50, 170); },
    at: () => { srt.dispose(); dt.dispose(); sru.dispose(); du.dispose(); for (const k in ORT) ORT[k].dispose(); for (const [o] of IM) o.dispose(); sS.traverse(o => { if (o.geometry) o.geometry.dispose(); }); },
    sh: ['float dGg(){', 'uniform highp sampler2D dU;uniform mat4 mU;float dGn();float dGu(){vec3 p=(mU*vec4(vDG-kG,1.)).xyz*.5+.5;if(p.x<.002||p.y<.002||p.x>.998||p.y>.998)return 1.;p.z-=.0016;vec2 t=p.xy/pG-.5,f=fract(t),u=(floor(t)+.5)*pG;vec4 d=step(vec4(p.z),vec4(texture2D(dU,u).r,texture2D(dU,u+vec2(pG.x,0.)).r,texture2D(dU,u+vec2(0.,pG.y)).r,texture2D(dU,u+pG).r));return mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y);}\nfloat dGg(){vec2 p=abs((mG*vec4(vDG-kG,1.)).xy);float k=smoothstep(.82,.98,max(p.x,p.y));return k>=1.?dGu():k<=0.?dGn():mix(dGn(),dGu(),k);}\nfloat dGn(){'] };
}
