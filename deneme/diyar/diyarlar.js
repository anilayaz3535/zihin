// AÇIK DÜNYALAR — diyarlar. Numara = karakter sırası (0'dan), 21 = Efsane Kapısı. Araçlar (X) motor.js'den gelir.
export const DIYAR = {};
const S = (n, ayar, yap) => DIYAR[n] = { ayar, yap };

/* ---- ortak yapılar ---- */
const doguev = (X, x, z, ry, w, d, kat, cat, duv, direk, isik = 0xffa24a) => { // katlı doğu evi
  const { G, kt, sl, cati, pen, fener, ahs, tas } = X, P = G(x, z, ry, 1, -.1); X.BOS.push([x, z, Math.max(w, d) * .75]); X.engel(x, z, Math.max(w, d) * .5 + .7);
  kt(P, w + .8, .9, d + .8, 0, -.3, 0, tas(0x77706a)); let y = .6, a = w, b = d;
  for (let k = 0; k < kat; k++) {
    const h = k ? 2.3 : 3; kt(P, a, h, b, 0, y, 0, duv); for (const i of [-1, 1]) for (const j of [-1, 1]) sl(P, .15, .17, h, i * a / 2, y, j * b / 2, direk, 8);
    for (const j of [-1, 1]) { kt(P, a + .15, .18, .12, 0, y + h - .3, j * (b / 2 + .02), direk); const n = Math.max(1, Math.floor(a / 2));
      for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 1.9; if (!k && j > 0 && i === Math.floor(n / 2)) { kt(P, 1.4, 2.2, .1, q, y, b / 2 + .03, ahs(0x54331c)); continue; } pen(P, 1.1, .95, q, y + 1.55, j * (b / 2 + .07), j > 0 ? 0 : Math.PI, isik, .75); for (let t = -1; t <= 1; t++) kt(P, .05, 1, .04, q + t * .3, y + 1.05, j * (b / 2 + .09), direk); kt(P, 1.2, .06, .05, q, y + 1.5, j * (b / 2 + .09), direk); } }
    y += h; cati(P, a, b, k < kat - 1 ? .9 : 1.9, y - .25, cat, 1.1, .7, k === kat - 1 ? 1 : 0); if (k < kat - 1) { y += .4; a *= .76; b *= .76; }
  }
  fener(P, w / 2 - .4, 2.9, d / 2 + .7); fener(P, -w / 2 + .4, 2.9, d / 2 + .7); return P;
};
const pagoda = (X, x, z, s, kat, cat, duv, direk) => {
  const { G, kt, sl, cati, pen, tas, alt, kb } = X, P = G(x, z, 0, s, -.2); X.engel(x, z, 9 * s);
  kt(P, 13, 1.6, 13, 0, -.6, 0, tas(0x77706a)); kt(P, 11, .8, 11, 0, 1, 0, tas(0x8d867c)); for (let i = 0; i < 6; i++) kt(P, 4, .3 * (6 - i), .5, 0, 0, 5.6 + i * .45, tas(0x8d867c)); let y = 1.8, a = 8.4;
  for (let k = 0; k < kat; k++) { const h = k ? 2.5 : 3.4; kt(P, a, h, a, 0, y, 0, duv); for (let i = 0; i < 4; i++) for (const j of [-1, 1]) { sl(P, .2, .22, h, (i / 3 - .5) * a, y, j * a / 2, direk, 8); sl(P, .2, .22, h, j * a / 2, y, (i / 3 - .5) * a, direk, 8); } for (let i = 0; i < 3; i++) pen(P, a * .2, h * .45, (i - 1) * a / 3, y + h * .52, a / 2 + .06, 0); y += h; cati(P, a, a, k === kat - 1 ? 3.2 : 1.3, y - .3, cat, 1.9, 1, 0); y += k === kat - 1 ? 2.6 : .75; a *= .84; }
  sl(P, .1, .16, 4, 0, y, 0, alt(), 8); for (let i = 0; i < 5; i++) sl(P, .5 - i * .07, .5 - i * .07, .1, 0, y + .8 + i * .5, 0, alt(), 12); kb(P, .25, 0, y + 4, 0, alt()); return P;
};
const torii = (X, z, s, m, m2) => {
  const { G, kt, sl } = X, x = X.px(z), P = G(x, z, 0, s, -.2); for (const i of [-1, 1]) { sl(P, .26, .32, 5.4, i * 2.7, 0, 0, m, 16); X.engel(x + i * 2.7 * s, z, .42 * s); }
  kt(P, 6.4, .36, .42, 0, 4, 0, m); kt(P, 7.4, .45, .62, 0, 5.3, 0, m); kt(P, 8, .28, .85, 0, 5.75, 0, m2); kt(P, .5, .9, .14, 0, 4.38, 0, m2);
};
const tasfener = (X, x, z, c = 0xffb050) => {
  const { G, kt, sl, cati, tas, isl, hale } = X, P = G(x, z), t = tas(0x7d7a72); X.engel(x, z, .45); kt(P, .8, .3, .8, 0, 0, 0, t, .8); sl(P, .17, .22, 1.1, 0, .3, 0, t, 10); kt(P, .75, .15, .75, 0, 1.4, 0, t, .8); kt(P, .48, .45, .48, 0, 1.55, 0, isl(c, .9)); cati(P, .7, .7, .4, 1.98, t, .22, .12, 0); hale(P, 0, 1.8, 0, 1.6, c, .5);
};
// DİYAR KAPISI: her diyarın girişi. İçinden geçince diyar haritası açılır.
export const KAPI_Z = 18.5;
const gecit = (X, c1, c2, tk = 0x8a8478) => {
  const { G, kt, tas, T, ek, alt, D, hale, sl, kb } = X, x = X.px(KAPI_Z), P = G(x, KAPI_Z), t = tas(tk); X.BOS.push([x, KAPI_Z, 3.4]);
  for (const s of [-1, 1]) { kt(P, 1, 4.4, 1, s * 2.1, -.2, 0, t); kt(P, 1.3, .5, 1.3, s * 2.1, -.1, 0, t); kt(P, 1.25, .35, 1.25, s * 2.1, 4.1, 0, t); kb(P, .3, s * 2.1, 4.75, 0, alt()); X.engel(x + s * 2.1, KAPI_Z, .75); }
  const r = new T.Shape(); r.absarc(0, 0, 2.5, 0, Math.PI, false); r.absarc(0, 0, 1.6, Math.PI, 0, true); const g = new T.ExtrudeGeometry(r, { depth: .9, bevelEnabled: false, curveSegments: 20 }), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .4, u.getY(i) * .4); ek(P, g, t, 0, 3.6, -.45); ek(P, new T.TorusGeometry(1.62, .07, 8, 28, Math.PI), alt(), 0, 3.6, -.47); kt(P, 3.4, .12, 1.4, 0, -.05, 0, t);
  const sh = new T.Shape(); sh.moveTo(-1.6, 0); sh.lineTo(1.6, 0); sh.lineTo(1.6, 3.6); sh.absarc(0, 3.6, 1.6, 0, Math.PI, false); sh.lineTo(-1.6, 0);
  const m = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { zz: D.zaman, a: { value: new T.Color(c1) }, b: { value: new T.Color(c2) } }, vertexShader: 'varying vec2 p;void main(){p=position.xy-vec2(0.,2.4);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;uniform float zz;uniform vec3 a,b;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(p),t=zz*.5-r*1.5,c=cos(t),s=sin(t);vec2 q=mat2(c,-s,s,c)*p;float k=n(q*2.1+zz*.25)*.6+n(q*4.7-zz*.3)*.4;float v=smoothstep(.28,.8,k+.22*(1.-r/2.6));gl_FragColor=vec4(mix(a*.35,b,v)+b*pow(max(0.,1.-r/1.5),2.)*.5,.93);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const e = ek(P, new T.ShapeGeometry(sh, 20), m, 0, 0, 0); e.castShadow = false; e.userData.canli = 1; hale(P, 0, 2.4, -.3, 6.5, c2, .35);
};

/* ---- 2 NİNJA ---- */
S(2, { ova: 6, zemin: 0x2f4a30, ty: 0x8e8c94, yt: 2, yol: 1.5, ufuk: 0x3f5f86, orta: 0x16294e, tepe: 0x070d22, gunes: 0xe4ecff, ay: [-.2, .42, -.9], gd: [-.62, .66, -.42], gun: 4.2, gr: 0xb8ccff, cev: 3.4, oyun: 1.35, bul: 0x5a6f96, bm: .6, yil: 1, sis: [16, 120], sisr: 0x2c4568, dag: 1.1 }, async X => {
  const { bambu, yer, cimen, kaya, siva, ahs, kir, ucus, uzak, arka, agac, duz } = X, dv = siva(0x8a8a86), dr = ahs(0x2c2420), ct = kir(0x33415a), k = duz(0x8a1f1a, { roughness: .5 }), s = duz(0x1d1a1a);
  gecit(X, 0x1c3a8a, 0x8fc4ff, 0x5a5e68);
  doguev(X, -8.6, 1, 1.25, 6, 5, 2, ct, dv, dr); doguev(X, 8.8, -9, -1.25, 6.4, 5, 1, ct, dv, dr); doguev(X, -9.4, -21, 1.3, 6.4, 5.4, 1, ct, dv, dr); doguev(X, 9.6, -46, -1.2, 6, 5, 2, ct, dv, dr);
  pagoda(X, 0, -70, 1.25, 5, ct, dv, dr); torii(X, -16, 1.5, k, s); torii(X, -46, 1.5, k, s);
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const z = 12 - i * 6.6; if (X.acik(z)) tasfener(X, X.px(z) + e * 2.7, z); }
  bambu(yer(130, 4.4, 20, 1), 10, 0x6f9a48); bambu([...yer(100, 20, 46, 2), ...arka(46)], 13, 0x5a8a48); agac('Pine Small', 12, [...uzak(40, 50, 110), ...arka(10)], 0x4a6a4c, 0x4a4038); cimen(5000, 0x7fa05a, 2.4, 20); kaya(9, 20, .1, .5); ucus(120, 0xd8ff8a, 8, .15, { ek: 1, yan: .2 });
});

/* ---- 3 SAMURAY ---- */
S(3, { ova: 6, zemin: 0x6d8f3c, ty: 0xb0a99c, yt: 2, ufuk: 0xffd9d6, orta: 0x9cc4ec, tepe: 0x4a86cc, gunes: 0xffd0b0, gd: [-.6, .6, .55], gun: 3.5, gr: 0xffeedd, cev: .95, bul: 0xffffff, sis: [60, 330], dag: 1, kar: 42 }, async X => {
  const { G, kt, cati, pen, siva, ahs, kir, tas, duz, agac, yer, uzak, arka, cimen, cicek, kaya, ucus, bayrak, H, alt, kb, T } = X, dv = siva(0xf4efe4), dr = ahs(0x3c2a20), ct = kir(0x4a5563);
  gecit(X, 0xa8305a, 0xffd0e0, 0x9a948a);
  { const P = G(0, -74, 0, 1.3, -.3); X.engel(0, -74, 14); let a = 20; for (let i = 0; i < 3; i++) { kt(P, a, 1.5, a * .8, 0, i * 1.5 - .4, 0, tas(0x8f8a80)); a -= 1.5; } let y = 4; a = 14;
    for (let k = 0; k < 4; k++) { const h = k === 3 ? 3 : 3.4; kt(P, a, h, a * .78, 0, y, 0, dv); kt(P, a + .1, .9, a * .78 + .1, 0, y, 0, dr); for (let i = 0; i < 5 - k; i++) pen(P, .8, 1.1, (i - (4 - k) / 2) * 2.2, y + 2, a * .39 + .08, 0, 0xffcf90, .45); y += h; cati(P, a, a * .78, k === 3 ? 3.6 : 1.7, y - .3, ct, 1.8, 1.1, k === 3); if (k < 3) { const g = new T.Group(); g.position.set(0, y - .1, a * .39 + .2); P.add(g); cati(g, 3, 1.4, 1.7, 0, ct, .6, .5, 0); } y += k === 3 ? 0 : .9; a *= .77; } for (const s of [-1, 1]) kb(P, .4, s * 2.6, y + 3.7, 0, alt(), 2); }
  doguev(X, -8.8, 2, 1.2, 6.6, 5, 1, ct, dv, dr); doguev(X, 9, -8, -1.2, 6.6, 5, 2, ct, dv, dr); doguev(X, -9.6, -21, 1.25, 6.4, 5, 2, ct, dv, dr); doguev(X, 9.8, -47, -1.2, 6.4, 5, 1, ct, dv, dr);
  torii(X, -13, 1.5, duz(0xc8361f, { roughness: .5 }), duz(0x1f1c1c));
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = 10 - i * 8.8, x = X.px(z) + s * 2.8; if (X.acik(z)) i % 2 ? tasfener(X, x, z) : bayrak(X.O, x, H(x, z), z, 0, .7, 2.8, i % 4 ? '#f6f1e6' : '#b3201a', i % 4 ? '#b3201a' : '#f6e7c8', '侍', 1.2); }
  agac('Ash Medium', 8.5, [...yer(20, 5, 17, 4.5), ...arka(8)], 0xffa9c4, 0x6a5048); agac('Oak Medium', 8, yer(10, 7, 20, 5), 0xffc4d6, 0x6a5048); agac('Ash Small', 7, uzak(60, 30, 90), 0xffb0ca); agac('Pine Small', 12, [...uzak(30, 60, 115), ...arka(10)], 0x55703f); cimen(8000, 0x9dbd55); cicek(60); kaya(5, 20, .1, .4); ucus(620, 0xffb4cc, 9, 1.1, { yan: 1, kare: 1 });
});

/* ---- 7 MUAY THAI ---- */
const tay = (X, P, w, kat) => { // Tay tapınağı
  const { kt, sl, ko, ek, T, kir, alt, duz, siva, besik } = X, kz = kir(0xb5401f), yk = kir(0x2f7a4a), b = siva(0xf4ecd8);
  kt(P, w + 6, 1.4, w * .9 + 6, 0, -.6, 0, b); kt(P, w + 4, .8, w * .9 + 4, 0, .8, 0, duz(0x9a1f1a)); for (let i = 0; i < 5; i++) kt(P, 4.6, .32 * (5 - i), .5, 0, 0, w * .45 + 3 + i * .5, b); kt(P, w, 6, w * .9, 0, 1.6, 0, b); for (let i = 0; i < 6; i++) for (const j of [-1, 1]) sl(P, .32, .36, 6, (i / 5 - .5) * (w + 2), 1.6, j * (w * .45 + 1), alt(), 12); kt(P, 2.2, 4, .2, 0, 1.6, w * .45 + .08, alt());
  const al = X.M('aly', () => new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .4, metalness: .65, map: X.tuv(512, 512, (x, w, h) => { // altın alınlık: alev ve lotus kabartması
    x.fillStyle = '#d9a03a'; x.fillRect(0, 0, w, h); const uc = (k, r, q) => { x.beginPath(); x.moveTo(256 - 256 * k, h - q); x.lineTo(256, h - q - 512 * k); x.lineTo(256 + 256 * k, h - q); x.closePath(); x.strokeStyle = r; x.stroke(); };
    x.lineWidth = 12; uc(.9, '#8a1f1a', 14); x.lineWidth = 5; uc(.82, '#fff0b0', 24); x.lineWidth = 9; uc(.42, '#8a1f1a', 60);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const X = 256 + s * (70 + i * 23), Y = h - 48, b = 150 - i * 19; x.fillStyle = i % 2 ? '#a8661a' : '#f4d070'; x.beginPath(); x.moveTo(X - 11, Y); x.quadraticCurveTo(X - 14, Y - b * .5, X - s * 9, Y - b); x.quadraticCurveTo(X + 16, Y - b * .5, X + 11, Y); x.fill(); }
    for (let i = 0; i < 12; i++) { x.save(); x.translate(256, h - 118); x.rotate(i / 12 * 6.283); x.fillStyle = i % 2 ? '#a8201a' : '#ffe08a'; x.beginPath(); x.ellipse(0, -30, 8, 24, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = '#fff2c0'; x.beginPath(); x.arc(256, h - 118, 13, 0, 7); x.fill();
  }) })); let y = 7.6, a = w + 3, d = w * .9 + 3;
  for (let k = 0; k < kat; k++) { const h = a * .42, c = new T.Group(); P.add(c); c.rotation.y = Math.PI / 2; ek(c, besik(c, d, a, h, y, k % 2 ? yk : kz, .5), al); for (const j of [-1, 1]) { ko(P, .28, 3, 0, y + h - .1, j * (d / 2 + .4), alt(), 8); for (const e of [-1, 1]) ko(P, .2, 1.7, e * (a / 2 + .4), y - .2, j * (d / 2 + .4), alt(), 8).rotation.z = -e * .5; } y += h * .42; a *= .74; d *= .9; }
};
const cedi = (X, x, z, s, P0) => { const { G, alt, T, ek } = X, P = P0 || G(x, z, 0, s, -.1); if (!P0) X.engel(x, z, 4 * s); const p = [[4, 0], [4, .8], [3.5, .8], [3.5, 1.5], [3, 1.5], [3, 2.1], [2.6, 2.2], [2.7, 3], [2.4, 4.4], [1.5, 5.6], [1.1, 6], [1.2, 6.4], [.95, 6.6], [1, 7], [.75, 7.2], [.8, 7.6], [.55, 7.9], [.3, 9.4], [.12, 12], [0, 13.5]].map(q => new T.Vector2(...q)); ek(P, new T.LatheGeometry(P0 ? p.filter((q, i) => i % 2 === 0 || i > 16) : p, P0 ? 14 : 28), X.M('altd', () => { const q = alt().clone(); q.side = T.DoubleSide; return q; })); };
S(7, { ova: 7, zemin: 0x47702c, ty: 0xc8b48a, yt: 2, ufuk: 0xffe0a8, orta: 0x8cc4e0, tepe: 0x3a86c0, gunes: 0xffc060, gd: [-.6, .55, .55], gun: 3.9, gr: 0xffe6b8, cev: .95, sis: [50, 280], dag: .9, kaya: 0x6a7050 }, async X => {
  const { G, palmiye, yer, uzak, arka, agac, cimen, cicek, kaya, ucus, bayrak, H, BOS, kt, sl, besik, ek, ahs, kir, fener, T, siva, pen } = X;
  gecit(X, 0xa85a10, 0xffe0a0, 0xb8a888); tay(X, G(0, -77, 0, 1.35, -.2), 11, 3); X.engel(0, -77, 13.5); cedi(X, -13, -61, 1.05); cedi(X, 13, -61, 1.05); cedi(X, -19, -76, 1.5); cedi(X, 19, -76, 1.5);
  const ic = X.M('ahd', () => { const m = ahs(0x9a6234).clone(); m.side = T.DoubleSide; return m; });
  for (const [x, z, r] of [[-9, 1, 1.2], [9, -10, -1.2], [-9.6, -21, 1.2], [9.8, -47, -1.2]]) { const P = G(x, z, r); BOS.push([x, z, 5]); X.engel(x, z, 4.1); for (const i of [-1, 1]) for (const j of [-1, 0, 1]) sl(P, .14, .16, 3, i * 2.6, -1.2, j * 1.9, ahs(0x4a3020), 8); kt(P, 6.4, .25, 5, 0, 1.6, 0, ahs()); kt(P, 5.2, 2.6, 3.6, 0, 1.85, -.4, ahs(0x9a6234)); kt(P, 1.1, 2, .1, 0, 1.85, 1.44, ahs(0x3a2416)); for (const s of [-1, 1]) pen(P, .9, .8, s * 1.7, 3.2, 1.43, 0); ek(P, besik(P, 5.6, 4.6, 3, 4.4, kir(0x9a4a26), .7), ic); for (let i = 0; i < 5; i++) kt(P, 1.3, .1, .35, 0, i * .36, 3.8 - i * .28, ahs()); fener(P, 2.4, 3.8, 2.2); fener(P, -2.4, 3.8, 2.2); }
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const z = 12 - i * 7.6, x = X.px(z) + s * 2.9; if (!X.acik(z)) continue; if (i % 2) bayrak(X.O, x, H(x, z), z, 0, .8, 2.4, i % 4 === 1 ? '#e0a020' : '#a8201a', i % 4 === 1 ? '#a8201a' : '#ffd770', '❂', 1.4); else { const P = G(x, z), q = new T.Group(); kt(P, .9, .9, .9, 0, -.1, 0, siva(0xf4ecd8)); q.scale.setScalar(.14); q.position.y = .8; P.add(q); cedi(X, 0, 0, 1, q); X.engel(x, z, .6); } }
  palmiye([...yer(32, 5, 24, 3), ...arka(12)], 7.5); palmiye(uzak(50, 28, 90), 9); agac('Ash Medium', 11, [...yer(10, 10, 26, 5), ...arka(7)], 0x5a9a3a); agac('Ash Small', 9, uzak(60, 30, 100), 0x5a9048); agac('Bush 2', 1.8, yer(26, 4, 18, 2), 0x55803a); cimen(8000, 0x8abf4a); cicek(70); kaya(5, 20, .1, .4); ucus(160, 0xffd070, 7, .4, { kare: 1 });
});

/* ---- 21 EFSANE KAPISI ---- */
S(21, { ova: 3, zemin: 0x5a5468, zt: 1, ty: 0xa8a0a8, yt: 2, yol: 4, kiv: 0, ufuk: 0xffb880, orta: 0x7a6ab8, tepe: 0x1c2260, gunes: 0xffc890, gd: [-.5, .68, .55], gun: 3.4, gr: 0xffd8b0, cev: 1.15, bul: 0xffb0a0, sis: [50, 260], sisr: 0xb08898, dag: 1.3, kar: 26, meydan: 24, kaya: 0x6a6478 }, async X => {
  const { G, kt, sl, ek, T, tas, duz, alt, haleD, mesale, isin, O, D, kb, bayrak, ucus, agac, arka, uzak } = X, t = tas(0x8a8490), k = tas(0x6a6474), P = G(0, -30, 0, 1, -.1), y0 = 2.75, al = duz(0xc8923a, { metalness: .8, roughness: .35 });
  gecit(X, 0x5a2a9a, 0xffd890, 0x8a8490);
  for (let i = 0; i < 7; i++) kt(P, 26 - i * 1.2, .42, 2 + i * .2, 0, -.1 + i * .42, 7 - i * 1.1, duz(i % 2 ? 0x9a93a2 : 0x7c7686)); kt(P, 30, 2.85, 12, 0, -.1, -6, t);
  for (const s of [-1, 1]) { kt(P, 5, 20, 5, s * 8, y0, -3, k); kt(P, 6, 1, 6, s * 8, y0 + 20, -3, t); kt(P, 5.6, 1.2, 5.6, s * 8, y0, -3, t); for (let e = 0; e < 3; e++) kt(P, 5.3, .5, 5.3, s * 8, y0 + 5 + e * 5, -3, al); kt(P, 14, 13, 3, s * 17, y0, -4, k); kt(P, 14.6, .8, 3.6, s * 17, y0 + 13, -4, t); mesale(G(s * 5, -19), 0, 2.4, 0); mesale(G(s * 7, -9), 0, 2.4, 0); X.engel(s * 5, -19, .3); X.engel(s * 7, -9, .3); }
  const sh = new T.Shape(); sh.moveTo(-5.6, 0); sh.lineTo(5.6, 0); sh.lineTo(5.6, 21); sh.lineTo(-5.6, 21); const hl = new T.Path(); hl.moveTo(-3.6, 0); hl.lineTo(3.6, 0); hl.lineTo(3.6, 8); hl.absarc(0, 8, 3.6, 0, Math.PI, false); sh.holes.push(hl); const g = new T.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * .35, q.getY(i) * .35); ek(P, g, t, 0, y0, -4.4); kt(P, 22, 2.4, 5.4, 0, y0 + 21, -3, k); kt(P, 23, .7, 6, 0, y0 + 23.4, -3, t); kb(P, 1.3, 0, y0 + 25.4, -3, alt(), 1.1);
  ek(P, new T.TorusGeometry(3.75, .2, 10, 40, Math.PI), alt(), 0, y0 + 8, -1.4); for (const s of [-1, 1]) sl(P, .2, .2, 8, s * 3.75, y0, -1.4, alt(), 12);
  const dm = X.mt(X.tuv(512, 1024, (c, w, h) => { c.fillStyle = '#4a2a18'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = `rgba(0,0,0,${.12 + .1 * (i % 2)})`; c.fillRect(i * 64, 0, 60, h); } X.lek(c, w, h, 1500, .12); c.strokeStyle = '#d8a040'; c.lineWidth = 16; c.strokeRect(20, 20, w - 40, h - 40); for (let j = 0; j < 4; j++) { c.strokeRect(70, 70 + j * 230, w - 140, 190); c.fillStyle = '#d8a040'; c.beginPath(); c.arc(w / 2, 165 + j * 230, 34, 0, 7); c.fill(); } }), { roughness: .6 }); D.kan = [];
  for (const s of [-1, 1]) { const m = new T.Group(); m.position.set(s * 3.6, y0, -2.6); m.userData.canli = 1; P.add(m); const e = new T.Shape(); e.moveTo(0, 0); e.lineTo(-s * 3.6, 0); e.lineTo(-s * 3.6, 11.6); if (s > 0) e.absarc(-3.6, 8, 3.6, Math.PI / 2, 0, true); else e.absarc(3.6, 8, 3.6, Math.PI / 2, Math.PI, false); e.lineTo(0, 0); const d = new T.ExtrudeGeometry(e, { depth: .4, bevelEnabled: false }), u = d.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, Math.abs(u.getX(i)) / 3.6, u.getY(i) / 11.6); ek(m, d, dm).castShadow = false; D.kan.push([m, s]); }
  // taht
  const ic = new T.Group(); ic.position.set(0, y0, -14); P.add(ic); for (let i = 0; i < 4; i++) kt(ic, 7 - i * 1.3, .5, 5 - i * .9, 0, i * .5, 0, duz(0xd8b060, { metalness: .6, roughness: .4 })); kt(ic, 2.6, 1, 1.8, 0, 2, 0, duz(0x8a1420)); kt(ic, 2.8, 4.6, .4, 0, 2, -1, duz(0xb87820, { metalness: .7, roughness: .35 })); for (const s of [-1, 1]) { kt(ic, .4, 1.8, 1.8, s * 1.35, 2, 0, alt()); kb(ic, .35, s * 1.35, 7, -1, alt()); } kb(ic, .55, 0, 7.2, -1, alt());
  const is = ek(ic, new T.PlaneGeometry(24, 24), new T.MeshBasicMaterial({ fog: false, toneMapped: false, map: X.tuv(256, 256, c => { const g = c.createRadialGradient(128, 140, 5, 128, 140, 130); g.addColorStop(0, '#ffe6a8'); g.addColorStop(.35, '#c98a34'); g.addColorStop(1, '#6a2c10'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }) }), 0, 8, -5); is.castShadow = false; is.userData.canli = 1; D.isk = [haleD(P, 0, y0 + 5, -6, 22, 0xffd080, 0), isin(P, 0, y0, -6, 0xffd890, 3, 60, 0)]; D.isk[0].userData.canli = 1;
  // 21 mühür yuvası: kemerin üstünde yay
  D.yuva = []; for (let i = 0; i < 21; i++) { const s = i < 11 ? 0 : 1, j = s ? i - 11 : i, a = Math.PI * (.5 - (j / (s ? 9 : 10) - .5)), m = new T.Group(); m.position.set(s ? (j - 4.5) * 1.07 : Math.cos(a) * 4.72, s ? y0 + 18 + (j % 2) * 1.15 : y0 + 8 + Math.sin(a) * 4.9 + .35, -1.32); P.add(m); ek(m, new T.CylinderGeometry(.5, .5, .16, 24), duz(0x3a3640), 0, 0, 0, 1.571); const c = ek(m, new T.CylinderGeometry(.46, .46, .14, 32), [alt(), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .5, emissive: 0xffffff, emissiveIntensity: .55 }), alt()], 0, 0, .1); c.rotation.set(Math.PI / 2, Math.PI / 2, 0); c.castShadow = false; c.visible = false; c.userData.canli = 1; D.yuva.push(c); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) bayrak(O, s * 5.6, 0, 12 - i * 8, 0, 1.2, 3.6, '#3a2a7a', '#f2c65a', '✦', 2.4);
  agac('Pine Small', 13, [...arka(14), ...uzak(40, 40, 110)], 0x4a5a58, 0x4a4048); ucus(260, 0xffd890, 7, -.4, { ek: 1 });
});
