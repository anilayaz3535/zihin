/* =====================================================================
   SANAT: balık, dekor ve rehber karakter (Bilge Ahtapot Pofi) vektör çizimleri (30 Kasım 2026)
   Emoji yerine geçen, tutarlı ve sevimli SVG kütüphanesi. Hepsi sağa bakar.
   Stil: yumuşak gradyanlar, rengin koyusundan kontur, beyaz parlak vurgu, büyük sevimli göz, yanak pembeliği.
   · balikSanat(id, { ac, w })  → SVG (viewBox 0 0 120 90). ac: aç balık (göz yarı kapalı, renk soluk).
   · dekorSanat(id)             → SVG (viewBox 0 0 100 100), altı zemine oturur.
   · pofiSanat(ifade)           → SVG (viewBox 0 0 160 160): 'mutlu' | 'anlatiyor' | 'sasirdi' | 'kutluyor'.
   · sanatResim(svg)            → HTMLImageElement (önbellekli; tuvalde çizmek için).
   · SANAT_BALIK_IDLER, SANAT_DEKOR_IDLER.
   Her çizim kendi gradyan kimliklerini benzersiz önekle üretir (aynı sayfada çakışmaz).
   SVG metinleri yalnız ASCII karakterdir (data URI güvenli).
   ===================================================================== */
const SANAT_BALIK_IDLER = ['neon', 'lepistes', 'japon', 'palyaco', 'zebra', 'karides', 'yengec', 'melek', 'beta', 'denizanasi', 'altintetra', 'kristal',
  'balon', 'cerrah', 'papagan', 'kalamar', 'ahtapot', 'istakoz', 'kaplumbaga', 'aslan', 'gokkusagi', 'altinbalon',
  'yunus', 'kopek', 'fok', 'balina', 'mavibalina', 'cekic', 'pembeyunus', 'altinbalina',
  'kiyiprens', 'resifkralice', 'gemikaptan', 'kelpbilge', 'magarafener', 'saraykral'];
const SANAT_DEKOR_IDLER = ['yosun', 'yosun2', 'mercan', 'mercan2', 'deniztakimi', 'yildiz', 'kabuk', 'tas', 'gemi', 'sandik', 'kale', 'heykel', 'dalgic', 'kopru', 'deniz_feneri', 'istiridye'];

/* ---------------- renk ve çizim yardımcıları ---------------- */
const snHex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const snKaris = (a, b, t) => '#' + snHex(a).map((v, i) => Math.round(v + (snHex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const snKoyu = (c, k) => snKaris(c, '#1a0f2e', k == null ? 0.45 : k);
const snAcik = (c, k) => snKaris(c, '#ffffff', k == null ? 0.45 : k);
const snN = v => Math.round(v * 10) / 10;
let snSayac = 0;
// çizim bağlamı: benzersiz önek ve <defs>
function snBaglam() {
  const S = { on: 'sn' + (++snSayac) + '_', n: 0, defs: [] };
  S.id = () => S.on + (++S.n);
  S.lg = (stops, x1, y1, x2, y2) => { const i = S.id(); S.defs.push(`<linearGradient id="${i}" x1="${x1 == null ? 0 : x1}" y1="${y1 == null ? 0 : y1}" x2="${x2 == null ? 0 : x2}" y2="${y2 == null ? 1 : y2}">${stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] != null ? ` stop-opacity="${s[2]}"` : ''}/>`).join('')}</linearGradient>`); return `url(#${i})`; };
  S.rg = (stops, cx, cy, r, fx, fy) => { const i = S.id(); S.defs.push(`<radialGradient id="${i}" cx="${cx == null ? 0.5 : cx}" cy="${cy == null ? 0.5 : cy}" r="${r == null ? 0.5 : r}"${fx != null ? ` fx="${fx}" fy="${fy}"` : ''}>${stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] != null ? ` stop-opacity="${s[2]}"` : ''}/>`).join('')}</radialGradient>`); return `url(#${i})`; };
  S.klip = d => { const i = S.id(); S.defs.push(`<clipPath id="${i}"><path d="${d}"/></clipPath>`); return `url(#${i})`; };
  S.soluk = () => { const i = S.id(); S.defs.push(`<filter id="${i}"><feColorMatrix type="saturate" values="0.35"/><feComponentTransfer><feFuncR type="linear" slope="0.9" intercept="0.06"/><feFuncG type="linear" slope="0.9" intercept="0.06"/><feFuncB type="linear" slope="0.9" intercept="0.08"/></feComponentTransfer></filter>`); return `url(#${i})`; };
  S.parilti = () => { const i = S.id(); S.defs.push(`<filter id="${i}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>`); return `url(#${i})`; };
  S.svg = (vb, govde, w) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${w ? ` width="${w}" height="${snN(w * vb.split(' ')[3] / vb.split(' ')[2])}"` : ''}><defs>${S.defs.join('')}</defs>${govde}</svg>`;
  return S;
}
// büyük sevimli göz; ac: göz kapağı yarı kapalı
function snGoz(S, x, y, r, o) {
  o = o || {};
  const iris = o.iris || '#1f2547', k = o.kontur || '#1f2547';
  let s = `<circle cx="${snN(x)}" cy="${snN(y)}" r="${snN(r)}" fill="#ffffff" stroke="${k}" stroke-width="${snN(Math.max(1.2, r * 0.2))}"/>`;
  const ix = x + r * 0.16, iy = y + r * 0.06, ir = r * 0.64;
  s += `<circle cx="${snN(ix)}" cy="${snN(iy)}" r="${snN(ir)}" fill="${S.rg([[0, snAcik(iris, 0.25)], [0.7, iris], [1, '#0b0d1c']], 0.4, 0.35, 0.6)}"/>`;
  s += `<circle cx="${snN(ix - ir * 0.32)}" cy="${snN(iy - ir * 0.36)}" r="${snN(ir * 0.36)}" fill="#ffffff"/><circle cx="${snN(ix + ir * 0.38)}" cy="${snN(iy + ir * 0.32)}" r="${snN(ir * 0.16)}" fill="#ffffff" opacity="0.85"/>`;
  if (o.ac) s += `<path d="M${snN(x - r * 1.05)} ${snN(y + r * 0.05)} A${snN(r * 1.05)} ${snN(r * 1.05)} 0 0 1 ${snN(x + r * 1.05)} ${snN(y + r * 0.05)} Z" fill="${o.kapak || '#9aa'}" stroke="${k}" stroke-width="${snN(Math.max(1.2, r * 0.2))}"/>`
    + `<path d="M${snN(x - r * 0.7)} ${snN(y - r * 1.3)} L${snN(x + r * 0.6)} ${snN(y - r * 1.55)}" stroke="${k}" stroke-width="${snN(Math.max(1, r * 0.16))}" stroke-linecap="round"/>`;
  return s;
}
const snYanak = (x, y, r) => `<ellipse cx="${snN(x)}" cy="${snN(y)}" rx="${snN(r)}" ry="${snN(r * 0.58)}" fill="#ff6fa0" opacity="0.42"/>`;
function snAgiz(x, y, s, k, ac) {
  return ac ? `<path d="M${snN(x - s)} ${snN(y + s * 0.5)} Q${snN(x - s * 0.2)} ${snN(y - s * 0.4)} ${snN(x + s * 0.5)} ${snN(y + s * 0.35)}" fill="none" stroke="${k}" stroke-width="1.6" stroke-linecap="round"/>`
    : `<path d="M${snN(x - s)} ${snN(y)} Q${snN(x - s * 0.15)} ${snN(y + s * 0.95)} ${snN(x + s * 0.5)} ${snN(y - s * 0.1)}" fill="none" stroke="${k}" stroke-width="1.7" stroke-linecap="round"/>`;
}
const snParlak = (x, y, rx, ry, a) => `<ellipse cx="${snN(x)}" cy="${snN(y)}" rx="${snN(rx)}" ry="${snN(ry)}" fill="#ffffff" opacity="0.5" transform="rotate(${a || -12} ${snN(x)} ${snN(y)})"/><circle cx="${snN(x + rx * 1.15)}" cy="${snN(y + ry * 0.2)}" r="${snN(Math.max(0.9, ry * 0.32))}" fill="#ffffff" opacity="0.6"/>`;
// dört köşeli ışıltı yıldızı
const snYildizcik = (x, y, r, c) => `<path d="M${snN(x)} ${snN(y - r)} Q${snN(x + r * 0.18)} ${snN(y - r * 0.18)} ${snN(x + r)} ${snN(y)} Q${snN(x + r * 0.18)} ${snN(y + r * 0.18)} ${snN(x)} ${snN(y + r)} Q${snN(x - r * 0.18)} ${snN(y + r * 0.18)} ${snN(x - r)} ${snN(y)} Q${snN(x - r * 0.18)} ${snN(y - r * 0.18)} ${snN(x)} ${snN(y - r)}Z" fill="${c || '#fffbe0'}"/>`;
function snIsiltilar(noktalar, c) { return noktalar.map(p => snYildizcik(p[0], p[1], p[2], c)).join(''); }

/* ---------------- genel balık gövdesi ----------------
   p: { x0, x1, yc, h (yarı yükseklik), ust, alt (karın), yuz (gövde ön tonu, ops.),
        kuyruk: { tip: catal|yelpaze|yuvarlak|cift|uzun|hilal, boy, acik, renk, renk2 },
        sirt: { tip: yuvarlak|sivri|uzun|diken|yelken, a, b, boy, renk }, alt_yuzgec: { a, b, boy, renk, tip },
        gogus: renk, desen: [...], goz: { r, dx, dy }, agiz: tip, ekler: [...] } */
function snBalikYol(p) {
  const { x0, x1, yc, h } = p, L = x1 - x0, b = p.burun == null ? 0.45 : p.burun, ust = p.ustKat || 1, alt = p.altKat || 1;
  return `M${snN(x0)} ${snN(yc)} C${snN(x0 + L * 0.16)} ${snN(yc - h * 1.02 * ust)} ${snN(x1 - L * 0.34)} ${snN(yc - h * 1.1 * ust)} ${snN(x1 - L * 0.07)} ${snN(yc - h * b * ust)} Q${snN(x1 + L * 0.01)} ${snN(yc)} ${snN(x1 - L * 0.07)} ${snN(yc + h * b * alt)} C${snN(x1 - L * 0.34)} ${snN(yc + h * 1.1 * alt)} ${snN(x0 + L * 0.16)} ${snN(yc + h * 1.02 * alt)} ${snN(x0)} ${snN(yc)}Z`;
}
// gövdenin x noktasındaki üst / alt kenarı (yaklaşık)
function snKenar(p, t, alt) { const s = Math.pow(Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, t))), 0.62); return p.yc + (alt ? 1 : -1) * p.h * s * (alt ? (p.altKat || 1) : (p.ustKat || 1)) * 0.98; }
function snKuyruk(S, p, k) {
  const q = p.kuyruk || {}, tx = p.x0 + 3, ty = p.yc, T = q.boy || 22, A = q.acik || p.h * 0.95, h = p.h, tip = q.tip || 'catal';
  const r1 = q.renk || p.ust, r2 = q.renk2 || snAcik(r1, 0.25);
  const dol = S.lg([[0, r1], [1, r2]], 1, 0, 0, 0);
  let d, cizgi = '';
  if (tip === 'catal') d = `M${tx} ${ty - h * 0.22} C${tx - T * 0.35} ${ty - h * 0.3} ${tx - T * 0.75} ${ty - A * 0.95} ${tx - T} ${ty - A * 1.05} Q${tx - T * 0.62} ${ty} ${tx - T} ${ty + A * 1.05} C${tx - T * 0.75} ${ty + A * 0.95} ${tx - T * 0.35} ${ty + h * 0.3} ${tx} ${ty + h * 0.22}Z`;
  else if (tip === 'yelpaze') d = `M${tx} ${ty - h * 0.2} C${tx - T * 0.3} ${ty - A * 0.85} ${tx - T * 1.05} ${ty - A * 1.25} ${tx - T * 1.02} ${ty - A * 0.2} Q${tx - T * 1.12} ${ty} ${tx - T * 1.02} ${ty + A * 0.2} C${tx - T * 1.05} ${ty + A * 1.25} ${tx - T * 0.3} ${ty + A * 0.85} ${tx} ${ty + h * 0.2}Z`;
  else if (tip === 'yuvarlak') d = `M${tx} ${ty - h * 0.24} C${tx - T * 0.5} ${ty - A * 0.95} ${tx - T * 1.1} ${ty - A * 0.7} ${tx - T} ${ty} C${tx - T * 1.1} ${ty + A * 0.7} ${tx - T * 0.5} ${ty + A * 0.95} ${tx} ${ty + h * 0.24}Z`;
  else if (tip === 'uzun') d = `M${tx} ${ty - h * 0.3} C${tx - T * 0.35} ${ty - A * 1.35} ${tx - T * 1.05} ${ty - A * 1.2} ${tx - T * 0.98} ${ty - A * 0.55} Q${tx - T * 0.85} ${ty - A * 0.3} ${tx - T * 1.06} ${ty - A * 0.08} Q${tx - T * 0.86} ${ty + A * 0.18} ${tx - T * 1.04} ${ty + A * 0.45} C${tx - T * 1.08} ${ty + A * 1.2} ${tx - T * 0.35} ${ty + A * 1.35} ${tx} ${ty + h * 0.3}Z`;
  else if (tip === 'hilal') d = `M${tx} ${ty - 3} C${tx - T * 0.3} ${ty - 6} ${tx - T * 0.55} ${ty - A * 0.8} ${tx - T * 0.72} ${ty - A * 1.05} Q${tx - T * 0.5} ${ty} ${tx - T * 0.7} ${ty + A * 0.75} C${tx - T * 0.45} ${ty + A * 0.55} ${tx - T * 0.25} ${ty + 5} ${tx} ${ty + 3}Z`;
  else if (tip === 'cift') {   // japon balığı: iki dalgalı lob
    const lob = sg => `M${tx} ${ty + sg * h * 0.05} C${tx - T * 0.25} ${ty - sg * A * 0.5} ${tx - T * 0.8} ${ty - sg * A * 1.25} ${tx - T * 1.08} ${ty - sg * A * 0.95} Q${tx - T * 0.95} ${ty - sg * A * 0.55} ${tx - T * 1.1} ${ty - sg * A * 0.2} Q${tx - T * 0.6} ${ty - sg * A * 0.05} ${tx} ${ty + sg * h * 0.22}Z`;
    return `<path d="${lob(1)}" fill="${dol}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round" opacity="0.95"/><path d="${lob(-1)}" fill="${dol}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/>`
      + [-0.7, -0.35, 0.35, 0.7].map(f => `<path d="M${tx - 2} ${ty} Q${tx - T * 0.5} ${ty + f * A * 0.6} ${tx - T * 0.95} ${ty + f * A * 1.1}" stroke="${k}" stroke-width="0.9" opacity="0.3" fill="none"/>`).join('');
  }
  if (tip !== 'hilal') cizgi = [-0.75, -0.4, 0, 0.4, 0.75].map(f => `<path d="M${tx - 2} ${snN(ty + f * h * 0.15)} Q${snN(tx - T * 0.5)} ${snN(ty + f * A * 0.55)} ${snN(tx - T * 0.92)} ${snN(ty + f * A * (tip === 'catal' ? 0.95 : 0.9))}" stroke="${k}" stroke-width="0.9" opacity="0.28" fill="none"/>`).join('');
  return `<path d="${d}" fill="${dol}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/>${cizgi}`;
}
// sırt / karın yüzgeci (gövdenin arkasında çizilir)
function snYuzgec(S, p, f, alt, k) {
  if (!f) return '';
  const L = p.x1 - p.x0, a = f.a == null ? 0.28 : f.a, b = f.b == null ? 0.62 : f.b, xa = p.x0 + L * a, xb = p.x0 + L * b, sg = alt ? 1 : -1;
  const ya = snKenar(p, a, alt) - sg * 3, yb = snKenar(p, b, alt) - sg * 3, H = f.boy || p.h * 0.6, tip = f.tip || 'sivri';
  const renk = f.renk || p.ust, dol = S.lg(alt ? [[0, renk], [1, snAcik(renk, 0.3)]] : [[0, snAcik(renk, 0.3)], [1, renk]]);
  let d;
  if (tip === 'yuvarlak') d = `M${snN(xa)} ${snN(ya)} C${snN(xa + (xb - xa) * 0.1)} ${snN(ya + sg * H)} ${snN(xb - (xb - xa) * 0.15)} ${snN(yb + sg * H * 1.05)} ${snN(xb)} ${snN(yb)}Z`;
  else if (tip === 'uzun') d = `M${snN(xa)} ${snN(ya)} C${snN(xa)} ${snN(ya + sg * H * 0.9)} ${snN(xb - (xb - xa) * 0.4)} ${snN(yb + sg * H * 1.4)} ${snN(xb - (xb - xa) * 1.1)} ${snN(yb + sg * H * 1.5)} Q${snN(xb - (xb - xa) * 0.55)} ${snN(yb + sg * H * 0.7)} ${snN(xb)} ${snN(yb)}Z`;
  else if (tip === 'geri') d = `M${snN(xa)} ${snN(ya)} C${snN(xa + (xb - xa) * 0.25)} ${snN(ya + sg * H * 0.6)} ${snN(xa - (xb - xa) * 0.05)} ${snN(ya + sg * H * 1.15)} ${snN(xa - (xb - xa) * 0.35)} ${snN(ya + sg * H * 1.4)} C${snN(xa + (xb - xa) * 0.35)} ${snN(yb + sg * H * 0.75)} ${snN(xb - 2)} ${snN(yb + sg * H * 0.25)} ${snN(xb)} ${snN(yb)}Z`;   // melek: uzun, geriye sivrilen
  else if (tip === 'yelken') d = `M${snN(xa)} ${snN(ya)} C${snN(xa + 2)} ${snN(ya + sg * H * 1.2)} ${snN(xa + (xb - xa) * 0.3)} ${snN(ya + sg * H * 1.35)} ${snN(xa + (xb - xa) * 0.55)} ${snN(ya + sg * H * 1.3)} C${snN(xb - 2)} ${snN(yb + sg * H * 0.9)} ${snN(xb)} ${snN(yb + sg * H * 0.4)} ${snN(xb)} ${snN(yb)}Z`;
  else if (tip === 'diken') {
    let s = '', n = f.n || 7;
    const zar = `M${snN(xa)} ${snN(ya)} ` + Array.from({ length: n }, (_, i) => { const t = i / (n - 1), x = xa + (xb - xa) * t, y = ya + (yb - ya) * t; return `L${snN(x - 3)} ${snN(y + sg * H * (1 - t * 0.35))} L${snN(x + (xb - xa) / (n - 1) * 0.5)} ${snN(y + sg * H * 0.45)}`; }).join(' ') + ` L${snN(xb)} ${snN(yb)}Z`;
    s += `<path d="${zar}" fill="${dol}" stroke="${k}" stroke-width="1.3" stroke-linejoin="round" opacity="0.92"/>`;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), x = xa + (xb - xa) * t, y = ya + (yb - ya) * t; s += `<path d="M${snN(x)} ${snN(y)} L${snN(x - 3)} ${snN(y + sg * H * (1 - t * 0.35))}" stroke="${k}" stroke-width="1.4" stroke-linecap="round"/>`; }
    return s;
  } else d = `M${snN(xa)} ${snN(ya)} C${snN(xa + (xb - xa) * 0.15)} ${snN(ya + sg * H * 0.8)} ${snN(xa + (xb - xa) * 0.4)} ${snN(ya + sg * H * 1.05)} ${snN(xa + (xb - xa) * 0.3)} ${snN(ya + sg * H * 1.1)} C${snN(xa + (xb - xa) * 0.75)} ${snN(ya + sg * H * 0.8)} ${snN(xb - 1)} ${snN(yb + sg * H * 0.25)} ${snN(xb)} ${snN(yb)}Z`;
  const cz = [0.25, 0.5, 0.75].map(t => { const x = xa + (xb - xa) * t, y = ya + (yb - ya) * t; return `<path d="M${snN(x)} ${snN(y)} L${snN(x - (xb - xa) * 0.18)} ${snN(y + sg * H * 0.75)}" stroke="${k}" stroke-width="0.8" opacity="0.28"/>`; }).join('');
  return `<path d="${d}" fill="${dol}" stroke="${k}" stroke-width="1.6" stroke-linejoin="round"/>${cz}`;
}
// gövde deseni (gövdeye kırpılır)
function snDesen(S, p, ds, k) {
  const { x0, x1, yc, h } = p, L = x1 - x0;
  return (ds || []).map(d => {
    if (d.t === 'bant') return (d.x || [0.3, 0.62]).map(t => { const bx = x0 + L * t, w = d.w || 4.5; return `<path d="M${snN(bx - w)} ${snN(yc - h - 6)} C${snN(bx - w - 4)} ${snN(yc - h * 0.3)} ${snN(bx - w - 4)} ${snN(yc + h * 0.3)} ${snN(bx - w)} ${snN(yc + h + 6)} L${snN(bx + w)} ${snN(yc + h + 6)} C${snN(bx + w - 4)} ${snN(yc + h * 0.3)} ${snN(bx + w - 4)} ${snN(yc - h * 0.3)} ${snN(bx + w)} ${snN(yc - h - 6)}Z" fill="${d.renk || '#fff'}" stroke="${d.kenar || '#1b1b2a'}" stroke-width="${d.kk || 2.2}"/>`; }).join('');
    if (d.t === 'serit') return `<path d="M${x0 - 2} ${snN(yc - h * d.y1)} Q${snN(x0 + L * 0.5)} ${snN(yc - h * d.y1 - 3)} ${x1 + 2} ${snN(yc - h * d.y1 + 1)} L${x1 + 2} ${snN(yc - h * d.y2 + 1)} Q${snN(x0 + L * 0.5)} ${snN(yc - h * d.y2 - 2)} ${x0 - 2} ${snN(yc - h * d.y2)}Z" fill="${S.lg([[0, d.renk2 || d.renk], [0.5, d.renk], [1, d.renk2 || d.renk]], 0, 0, 1, 0)}" opacity="${d.op || 1}"/>`;
    if (d.t === 'leke') return `<ellipse cx="${snN(x0 + L * d.x)}" cy="${snN(yc + h * d.y)}" rx="${snN(L * d.rx)}" ry="${snN(h * d.ry)}" fill="${d.renk}" opacity="${d.op || 1}" transform="rotate(${d.a || 0} ${snN(x0 + L * d.x)} ${snN(yc + h * d.y)})"/>`;
    if (d.t === 'yatay') return (d.y || [-0.45, 0, 0.45]).map(y => `<path d="M${x0 - 2} ${snN(yc + h * y)} Q${snN(x0 + L * 0.5)} ${snN(yc + h * y - 2.5)} ${x1 + 2} ${snN(yc + h * y)}" stroke="${d.renk}" stroke-width="${d.w || 3.2}" fill="none" stroke-linecap="round"/>`).join('');
    if (d.t === 'dikey') return (d.x || [0.25, 0.42, 0.59, 0.76]).map(t => { const bx = x0 + L * t; return `<path d="M${snN(bx)} ${snN(yc - h - 4)} Q${snN(bx - 3)} ${snN(yc)} ${snN(bx)} ${snN(yc + h + 4)}" stroke="${d.renk}" stroke-width="${d.w || 3}" fill="none" opacity="${d.op || 1}"/>`; }).join('');
    if (d.t === 'pul') { let s = ''; for (let i = 0; i < 6; i++) for (let j = -2; j <= 2; j++) { const x = x0 + L * (0.2 + i * 0.1) + (j % 2 ? 3 : 0), y = yc + j * h * 0.32; s += `<path d="M${snN(x - 3.2)} ${snN(y - 2)} Q${snN(x)} ${snN(y + 2.8)} ${snN(x + 3.2)} ${snN(y - 2)}" stroke="${d.renk || k}" stroke-width="0.9" fill="none" opacity="${d.op || 0.3}"/>`; } return s; }
    if (d.t === 'benek') return (d.n || [[0.3, -0.4, 2.2], [0.45, 0.2, 1.8], [0.6, -0.25, 2], [0.38, 0.55, 1.6], [0.7, 0.35, 1.5]]).map(q => `<circle cx="${snN(x0 + L * q[0])}" cy="${snN(yc + h * q[1])}" r="${q[2]}" fill="${d.renk}" opacity="${d.op || 0.85}"/>`).join('');
    return '';
  }).join('');
}
function snBalik(S, p, o) {
  const k = p.kontur || snKoyu(p.ust, 0.5), L = p.x1 - p.x0, yol = snBalikYol(p), ac = o && o.ac;
  const govdeDol = S.lg([[0, snAcik(p.ust, 0.12)], [0.45, p.ust], [0.78, p.orta || snKaris(p.ust, p.alt, 0.5)], [1, p.alt]]);
  let s = '';
  if (p.parilti) s += `<ellipse cx="${snN(p.x0 + L * 0.45)}" cy="${p.yc}" rx="${snN(L * 0.7)}" ry="${snN(p.h * 1.6)}" fill="${S.rg([[0, p.parilti, 0.55], [1, p.parilti, 0]])}"/>`;
  s += snKuyruk(S, p, k) + snYuzgec(S, p, p.sirt, false, k) + snYuzgec(S, p, p.alt_yuzgec, true, k);
  s += `<path d="${yol}" fill="${govdeDol}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/>`;
  const klip = S.klip(yol);
  s += `<g clip-path="${klip}">${snDesen(S, p, p.desen, k)}`
    + `<path d="M${p.x0} ${snN(p.yc + p.h * 0.25)} Q${snN(p.x0 + L * 0.55)} ${snN(p.yc + p.h * 0.55)} ${p.x1} ${snN(p.yc + p.h * 0.1)} L${p.x1} ${p.yc + p.h + 4} L${p.x0} ${p.yc + p.h + 4}Z" fill="${p.alt}" opacity="0.32"/>`
    + `<ellipse cx="${snN(p.x0 + L * 0.42)}" cy="${snN(p.yc + p.h * 0.95)}" rx="${snN(L * 0.55)}" ry="${snN(p.h * 0.35)}" fill="${snKoyu(p.alt, 0.6)}" opacity="0.14"/></g>`;
  const gx = p.x1 - L * (p.solungac || 0.3);
  s += `<path d="M${snN(gx)} ${snN(p.yc - p.h * 0.55)} Q${snN(gx - 5)} ${p.yc} ${snN(gx)} ${snN(p.yc + p.h * 0.55)}" stroke="${k}" stroke-width="1.3" fill="none" opacity="0.35" stroke-linecap="round"/>`;
  // göğüs yüzgeci
  const pr = p.gogus || p.kuyruk && p.kuyruk.renk || p.ust, px = p.x0 + L * 0.56, py = p.yc + p.h * 0.32;
  s += `<path d="M${snN(px + 2)} ${snN(py - 2)} C${snN(px - 5)} ${snN(py - 6)} ${snN(px - 14)} ${snN(py)} ${snN(px - 12)} ${snN(py + 7)} C${snN(px - 8)} ${snN(py + 9)} ${snN(px - 1)} ${snN(py + 5)} ${snN(px + 2)} ${snN(py - 2)}Z" fill="${S.lg([[0, snAcik(pr, 0.35)], [1, pr]], 0, 0, 1, 1)}" stroke="${k}" stroke-width="1.4" stroke-linejoin="round" opacity="0.95"/>`;
  s += snParlak(p.x0 + L * 0.5, p.yc - p.h * 0.62, L * 0.15, p.h * 0.13);
  const g = p.goz || {}, gr = g.r || Math.max(5, Math.min(10, p.h * 0.34)), ex = p.x1 - L * (g.dx || 0.2), ey = p.yc - p.h * (g.dy == null ? 0.18 : g.dy);
  s += snYanak(ex + gr * 0.2, ey + gr * 1.35, gr * 0.6) + snGoz(S, ex, ey, gr, { ac, kapak: snKoyu(p.ust, 0.15), iris: g.iris });
  if (p.agiz !== 'yok') s += p.agiz === 'gaga' ? `<path d="M${snN(p.x1 - 5)} ${snN(p.yc + p.h * 0.05)} Q${snN(p.x1 + 3)} ${snN(p.yc + p.h * 0.12)} ${snN(p.x1 - 3)} ${snN(p.yc + p.h * 0.42)} Q${snN(p.x1 - 7)} ${snN(p.yc + p.h * 0.3)} ${snN(p.x1 - 5)} ${snN(p.yc + p.h * 0.05)}Z" fill="#fdf4e3" stroke="${k}" stroke-width="1.4"/>${ac ? snAgiz(p.x1 - 7, p.yc + p.h * 0.35, 3, k, ac) : ''}`
    : snAgiz(p.x1 - L * 0.06, p.yc + p.h * 0.2, Math.max(3, p.h * 0.18), k, ac);
  return s;
}

/* ---------------- aksesuarlar ---------------- */
function snTac(S, x, y, w, renk) {   // x: orta, y: taban
  const h = w * 0.72, k = '#8a5a00', g = S.lg([[0, '#fff2a8'], [0.45, renk || '#ffcf2e'], [1, '#e08a00']]);
  return `<path d="M${snN(x - w / 2)} ${snN(y)} L${snN(x - w / 2 - 1)} ${snN(y - h * 0.75)} L${snN(x - w * 0.22)} ${snN(y - h * 0.4)} L${snN(x)} ${snN(y - h)} L${snN(x + w * 0.22)} ${snN(y - h * 0.4)} L${snN(x + w / 2 + 1)} ${snN(y - h * 0.75)} L${snN(x + w / 2)} ${snN(y)}Z" fill="${g}" stroke="${k}" stroke-width="1.4" stroke-linejoin="round"/>`
    + `<rect x="${snN(x - w / 2)}" y="${snN(y - h * 0.2)}" width="${snN(w)}" height="${snN(h * 0.2)}" rx="1" fill="#f0a500" stroke="${k}" stroke-width="1"/>`
    + `<circle cx="${snN(x)}" cy="${snN(y - h * 0.52)}" r="${snN(w * 0.1)}" fill="#ff3d7a" stroke="${k}" stroke-width="0.8"/><circle cx="${snN(x - w / 2 - 1)}" cy="${snN(y - h * 0.78)}" r="${snN(w * 0.07)}" fill="#fff6c4"/><circle cx="${snN(x)}" cy="${snN(y - h)}" r="${snN(w * 0.08)}" fill="#fff6c4"/><circle cx="${snN(x + w / 2 + 1)}" cy="${snN(y - h * 0.78)}" r="${snN(w * 0.07)}" fill="#fff6c4"/>`;
}
function snSapka(S, x, y, w) {   // kaptan şapkası
  return `<path d="M${snN(x - w * 0.55)} ${snN(y)} Q${snN(x)} ${snN(y - w * 0.12)} ${snN(x + w * 0.62)} ${snN(y + 1)} Q${snN(x + w * 0.2)} ${snN(y + w * 0.12)} ${snN(x - w * 0.55)} ${snN(y)}Z" fill="#1d2a4a"/>`
    + `<path d="M${snN(x - w * 0.42)} ${snN(y - 1)} C${snN(x - w * 0.5)} ${snN(y - w * 0.55)} ${snN(x + w * 0.45)} ${snN(y - w * 0.62)} ${snN(x + w * 0.45)} ${snN(y - 1)}Z" fill="${S.lg([[0, '#ffffff'], [1, '#d5dde8']])}" stroke="#1d2a4a" stroke-width="1.4"/>`
    + `<rect x="${snN(x - w * 0.42)}" y="${snN(y - w * 0.2)}" width="${snN(w * 0.87)}" height="${snN(w * 0.18)}" fill="#1d2a4a"/>`
    + `<circle cx="${snN(x + w * 0.02)}" cy="${snN(y - w * 0.11)}" r="${snN(w * 0.08)}" fill="#ffcf2e" stroke="#8a5a00" stroke-width="0.7"/>`;
}
function snGozluk(x, y, r) {
  return `<circle cx="${snN(x)}" cy="${snN(y)}" r="${snN(r)}" fill="#bfe8ff" fill-opacity="0.18" stroke="#5a3a1a" stroke-width="1.6"/><path d="M${snN(x + r)} ${snN(y - 1)} Q${snN(x + r + 3)} ${snN(y - 3)} ${snN(x + r + 5)} ${snN(y - 1)}" stroke="#5a3a1a" stroke-width="1.4" fill="none"/><path d="M${snN(x - r)} ${snN(y - 1)} L${snN(x - r - 7)} ${snN(y - 3)}" stroke="#5a3a1a" stroke-width="1.4"/>`;
}

/* ---------------- tür tanımları ---------------- */
const SN_TUR = {
  neon: { x0: 34, x1: 102, yc: 46, h: 15, ust: '#7fa2bc', alt: '#eef5f8', burun: 0.4, kuyruk: { tip: 'catal', boy: 22, acik: 15, renk: '#c9dbe6', renk2: '#ecf4f7' }, sirt: { a: 0.4, b: 0.55, boy: 10 }, alt_yuzgec: { a: 0.45, b: 0.65, boy: 7, renk: '#e9eef2' },
    desen: [{ t: 'leke', x: 0.28, y: 0.45, rx: 0.4, ry: 0.55, renk: '#ff3a52', op: 0.95 }, { t: 'serit', y1: 0.25, y2: -0.08, renk: '#20e8ff', renk2: '#1a7dff' }], gogus: '#d8e4ec' },
  lepistes: { x0: 50, x1: 104, yc: 44, h: 13, ust: '#8fc79a', alt: '#f2f7e9', kuyruk: { tip: 'yelpaze', boy: 38, acik: 24, renk: '#ff8a3c', renk2: '#7a4cff' }, sirt: { a: 0.35, b: 0.7, boy: 11, tip: 'uzun', renk: '#ffb23c' },
    desen: [{ t: 'benek', renk: '#ff9d4a', n: [[0.32, -0.2, 2], [0.48, 0.3, 1.6], [0.25, 0.35, 1.4]] }], gogus: '#ffcf8a' },
  japon: { x0: 40, x1: 100, yc: 46, h: 22, ust: '#ff7a18', alt: '#ffe082', burun: 0.5, kuyruk: { tip: 'cift', boy: 34, acik: 22, renk: '#ff8a26', renk2: '#ffd9a0' }, sirt: { a: 0.3, b: 0.68, boy: 16, tip: 'yelken', renk: '#ff9a3a' },
    alt_yuzgec: { a: 0.4, b: 0.6, boy: 9, tip: 'yuvarlak', renk: '#ffb24d' }, desen: [{ t: 'pul', renk: '#b84a00', op: 0.35 }], gogus: '#ffb04a' },
  palyaco: { x0: 36, x1: 102, yc: 46, h: 20, ust: '#ff7a12', alt: '#ffae4d', kontur: '#2a1408', burun: 0.55, kuyruk: { tip: 'yuvarlak', boy: 17, acik: 17, renk: '#ff8a1f', renk2: '#ffa94a' }, sirt: { a: 0.25, b: 0.7, boy: 11, tip: 'yuvarlak', renk: '#ff8a1f' },
    alt_yuzgec: { a: 0.42, b: 0.62, boy: 8, tip: 'yuvarlak', renk: '#ff8a1f' }, desen: [{ t: 'bant', x: [0.04, 0.42, 0.78], w: 4.6 }], gogus: '#ff9a2e' },
  zebra: { x0: 34, x1: 102, yc: 46, h: 14, ust: '#e9d67a', alt: '#fff7d6', burun: 0.4, kuyruk: { tip: 'catal', boy: 22, acik: 14, renk: '#e8d68a', renk2: '#fff2c4' }, sirt: { a: 0.45, b: 0.6, boy: 8 }, alt_yuzgec: { a: 0.45, b: 0.7, boy: 7 },
    desen: [{ t: 'yatay', y: [-0.5, -0.05, 0.4], renk: '#2a5ed8', w: 3.4 }], gogus: '#f2e4a0' },
  melek: { x0: 46, x1: 98, yc: 45, h: 24, ust: '#dfe6ee', alt: '#ffffff', burun: 0.55, ustKat: 1.05, kuyruk: { tip: 'catal', boy: 14, acik: 14, renk: '#d4dde8' }, sirt: { a: 0.2, b: 0.72, boy: 30, tip: 'geri', renk: '#cfd8e3' },
    alt_yuzgec: { a: 0.2, b: 0.72, boy: 30, tip: 'geri', renk: '#cfd8e3' }, desen: [{ t: 'dikey', x: [0.22, 0.48, 0.74], renk: '#2a2a3a', w: 3.6 }, { t: 'leke', x: 0.85, y: -0.65, rx: 0.12, ry: 0.25, renk: '#ffce4a', op: 0.9 }], gogus: '#e2e8f0' },
  beta: { x0: 50, x1: 102, yc: 44, h: 14, ust: '#5a3fd8', alt: '#9f7bff', burun: 0.42, kuyruk: { tip: 'uzun', boy: 44, acik: 26, renk: '#6b45e6', renk2: '#ff3f8f' }, sirt: { a: 0.25, b: 0.68, boy: 18, tip: 'uzun', renk: '#7a52ff' },
    alt_yuzgec: { a: 0.2, b: 0.7, boy: 22, tip: 'uzun', renk: '#e8377f' }, desen: [{ t: 'pul', renk: '#c9b8ff', op: 0.35 }], gogus: '#ff6fa8' },
  altintetra: { x0: 34, x1: 102, yc: 46, h: 15, ust: '#ffc21a', alt: '#fff3b0', burun: 0.4, parilti: '#ffe680', kuyruk: { tip: 'catal', boy: 22, acik: 15, renk: '#ffd34d', renk2: '#fff1a8' }, sirt: { a: 0.4, b: 0.55, boy: 10, renk: '#ffcf33' },
    alt_yuzgec: { a: 0.45, b: 0.65, boy: 7, renk: '#ffe07a' }, desen: [{ t: 'serit', y1: 0.22, y2: -0.06, renk: '#fff8d6', renk2: '#ffe27a', op: 0.9 }, { t: 'pul', renk: '#c98a00', op: 0.3 }], gogus: '#ffe680', isilti: true },
  cerrah: { x0: 34, x1: 102, yc: 46, h: 22, ust: '#1f5ae8', alt: '#4f93ff', burun: 0.55, kuyruk: { tip: 'catal', boy: 20, acik: 18, renk: '#ffd21f', renk2: '#ffe880' }, sirt: { a: 0.15, b: 0.85, boy: 8, tip: 'yuvarlak', renk: '#1c4fd0' },
    alt_yuzgec: { a: 0.25, b: 0.8, boy: 7, tip: 'yuvarlak', renk: '#1c4fd0' }, desen: [{ t: 'leke', x: 0.4, y: -0.35, rx: 0.3, ry: 0.32, renk: '#111a3c', a: 8 }, { t: 'leke', x: 0.15, y: 0.2, rx: 0.14, ry: 0.4, renk: '#111a3c', a: -20 }], gogus: '#ffd21f' },
  papagan: { x0: 34, x1: 102, yc: 46, h: 21, ust: '#18b8a0', alt: '#8ef0c2', burun: 0.55, agiz: 'gaga', kuyruk: { tip: 'catal', boy: 19, acik: 18, renk: '#2fd1b8', renk2: '#ff7ab8' }, sirt: { a: 0.2, b: 0.75, boy: 9, tip: 'yuvarlak', renk: '#ff7ab8' },
    alt_yuzgec: { a: 0.4, b: 0.7, boy: 7, tip: 'yuvarlak', renk: '#ff7ab8' }, desen: [{ t: 'pul', renk: '#0b6a5c', op: 0.4 }, { t: 'leke', x: 0.82, y: -0.3, rx: 0.12, ry: 0.35, renk: '#ff9cc8', op: 0.75 }], gogus: '#ff9cc8' },
  aslan: { x0: 40, x1: 100, yc: 48, h: 18, ust: '#e8574a', alt: '#fff0e6', burun: 0.5, kuyruk: { tip: 'yuvarlak', boy: 16, acik: 15, renk: '#f2a08f', renk2: '#ffe1d6' }, sirt: { a: 0.15, b: 0.8, boy: 30, tip: 'diken', n: 8, renk: '#f5c2b6' },
    alt_yuzgec: { a: 0.4, b: 0.7, boy: 12, tip: 'diken', n: 4, renk: '#f5c2b6' }, desen: [{ t: 'dikey', x: [0.15, 0.3, 0.45, 0.6, 0.75], renk: '#fff3ea', w: 3.4 }, { t: 'dikey', x: [0.08, 0.37, 0.67], renk: '#8a1f1a', w: 1.6, op: 0.5 }], gogus: '#f7b2a4', aslanYelpaze: true },
  kiyiprens: { x0: 40, x1: 100, yc: 50, h: 17, ust: '#18c6c0', alt: '#fff2a6', burun: 0.48, kuyruk: { tip: 'yelpaze', boy: 24, acik: 18, renk: '#ffd23f', renk2: '#3fe6d2' }, sirt: { a: 0.3, b: 0.7, boy: 10, tip: 'yuvarlak', renk: '#ffd23f' },
    desen: [{ t: 'serit', y1: 0.15, y2: -0.15, renk: '#ffe76a', renk2: '#ffc21a', op: 0.85 }], gogus: '#ffd23f', parilti: '#7ffff0', ek: 'tac', isilti: true },
  resifkralice: { x0: 42, x1: 100, yc: 50, h: 19, ust: '#ff5e7e', alt: '#ffd0a6', burun: 0.5, kuyruk: { tip: 'uzun', boy: 32, acik: 22, renk: '#ff6b8a', renk2: '#ffb36b' }, sirt: { a: 0.25, b: 0.72, boy: 16, tip: 'uzun', renk: '#ff8a6b' },
    alt_yuzgec: { a: 0.35, b: 0.7, boy: 14, tip: 'uzun', renk: '#ffb36b' }, desen: [{ t: 'pul', renk: '#b8243f', op: 0.35 }, { t: 'benek', renk: '#fff0c8', op: 0.7 }], gogus: '#ffb36b', parilti: '#ffb3c8', ek: 'tac', isilti: true },
  gemikaptan: { x0: 36, x1: 100, yc: 50, h: 20, ust: '#2f6fd6', alt: '#e8f2ff', burun: 0.5, kuyruk: { tip: 'catal', boy: 20, acik: 18, renk: '#2f6fd6', renk2: '#9cc4ff' }, sirt: { a: 0.3, b: 0.65, boy: 10, tip: 'yuvarlak', renk: '#2a5bb8' },
    alt_yuzgec: { a: 0.45, b: 0.65, boy: 7, tip: 'yuvarlak' }, desen: [{ t: 'yatay', y: [0.35, 0.7], renk: '#ffffff', w: 3 }], gogus: '#9cc4ff', ek: 'sapka' },
  kelpbilge: { x0: 36, x1: 100, yc: 50, h: 20, ust: '#4f9a3a', alt: '#d8f0b0', burun: 0.55, kuyruk: { tip: 'yuvarlak', boy: 18, acik: 17, renk: '#5fae48', renk2: '#a8d878' }, sirt: { a: 0.25, b: 0.7, boy: 11, tip: 'yuvarlak', renk: '#3e8a2e' },
    alt_yuzgec: { a: 0.45, b: 0.65, boy: 7, tip: 'yuvarlak' }, desen: [{ t: 'benek', renk: '#2f6a22', op: 0.45 }], gogus: '#8ec868', ek: 'gozluk' },
  saraykral: { x0: 36, x1: 100, yc: 52, h: 23, ust: '#7a3fd8', alt: '#ffd76a', orta: '#c070e0', burun: 0.55, kuyruk: { tip: 'uzun', boy: 32, acik: 24, renk: '#6a2fc8', renk2: '#ffcf3a' }, sirt: { a: 0.2, b: 0.75, boy: 16, tip: 'uzun', renk: '#5a24b0' },
    alt_yuzgec: { a: 0.3, b: 0.72, boy: 16, tip: 'uzun', renk: '#ffcf3a' }, desen: [{ t: 'pul', renk: '#ffe9a0', op: 0.4 }], gogus: '#ffcf3a', parilti: '#d9b3ff', ek: 'tac', isilti: true },
  _genel: { x0: 36, x1: 102, yc: 46, h: 19, ust: '#2fc0d8', alt: '#d8fbff', burun: 0.5, kuyruk: { tip: 'catal', boy: 20, acik: 17 }, sirt: { a: 0.3, b: 0.65, boy: 10, tip: 'yuvarlak' }, desen: [{ t: 'pul', op: 0.3 }] },
};

/* ---------------- özel canlılar ---------------- */
function snKarides(S, ac, krs) {
  const r = krs ? '#cfe9ff' : '#ff7f8e', k = krs ? '#5c8fbf' : '#a12a3e', op = krs ? 0.78 : 1;
  const seg = [[30, 54, 9], [40, 48, 11], [52, 44, 12.5], [65, 42, 13.5], [78, 43, 14]];
  let s = '';
  s += `<path d="M24 58 C14 50 10 60 14 68 C19 66 22 62 27 62Z" fill="${S.lg([[0, snAcik(r, 0.2)], [1, r]])}" stroke="${k}" stroke-width="1.6" opacity="${op}"/><path d="M24 58 C18 64 18 72 26 76 C27 70 28 66 30 62Z" fill="${S.lg([[0, r], [1, snAcik(r, 0.3)]])}" stroke="${k}" stroke-width="1.6" opacity="${op}"/>`;
  for (let i = 0; i < 5; i++) s += `<path d="M${seg[i][0] - 3} ${seg[i][1] + seg[i][2] * 0.8} l-2 9" stroke="${k}" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/>`;
  seg.forEach(([x, y, rr], i) => { s += `<ellipse cx="${x}" cy="${y}" rx="${rr * 0.85}" ry="${rr}" fill="${S.lg([[0, snAcik(r, 0.35)], [0.6, r], [1, snKoyu(r, 0.15)]])}" stroke="${k}" stroke-width="1.6" opacity="${op}"/>`; });
  s += `<path d="M78 30 C92 28 104 34 106 44 C104 52 94 56 84 56 C78 50 76 38 78 30Z" fill="${S.lg([[0, snAcik(r, 0.4)], [0.6, r], [1, snKoyu(r, 0.12)]])}" stroke="${k}" stroke-width="1.8" opacity="${op}"/>`;
  s += `<path d="M100 34 C108 22 114 16 118 12" stroke="${k}" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M98 36 C110 30 116 30 119 34" stroke="${k}" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M104 38 L113 36" stroke="${k}" stroke-width="2" stroke-linecap="round"/>`;
  [84, 90, 96].forEach(x => { s += `<path d="M${x} 55 q2 6 -2 11" stroke="${k}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`; });
  s += snParlak(60, 36, 12, 3.5) + snYanak(98, 49, 4) + snGoz(S, 94, 38, 6.5, { ac, kapak: snKoyu(r, 0.1) }) + snAgiz(103, 48, 3, k, ac);
  if (krs) s += snIsiltilar([[40, 30, 4], [70, 26, 3], [20, 46, 3], [108, 58, 3.5]], '#ffffff');
  return s;
}
function snYengec(S, ac) {
  const r = '#f2453d', k = '#7a1410', g = S.lg([[0, '#ff8a6a'], [0.55, r], [1, '#c22a24']]);
  let s = '';
  for (let i = 0; i < 3; i++) { s += `<path d="M${40 - i * 3} ${60 + i * 4} q-12 2 -16 12" stroke="${k}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M${80 + i * 3} ${60 + i * 4} q12 2 16 12" stroke="${k}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`; }
  const kiskac = (x, y, sg) => `<path d="M${x} ${y + 14} Q${x - sg * 6} ${y + 2} ${x} ${y - 4}" stroke="${r}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${x - 7} ${y - 6} C${x - 12} ${y - 18} ${x + 4} ${y - 26} ${x + 10} ${y - 16} L${x + 2} ${y - 12} L${x + 9} ${y - 8} C${x + 6} ${y} ${x - 4} ${y + 2} ${x - 7} ${y - 6}Z" fill="${g}" stroke="${k}" stroke-width="1.6"/>`;
  s += kiskac(22, 40, 1) + kiskac(96, 40, -1);
  s += `<path d="M28 56 C28 34 92 34 92 56 C92 72 28 72 28 56Z" fill="${g}" stroke="${k}" stroke-width="2"/>`;
  s += `<path d="M36 62 Q60 72 84 62" stroke="${k}" stroke-width="1.2" fill="none" opacity="0.4"/>` + snParlak(48, 44, 11, 3.5);
  s += `<path d="M50 40 L48 28 M70 40 L72 28" stroke="${k}" stroke-width="2.6" stroke-linecap="round"/>` + snGoz(S, 48, 25, 7, { ac, kapak: '#d23a30' }) + snGoz(S, 72, 25, 7, { ac, kapak: '#d23a30' });
  s += snYanak(44, 56, 5) + snYanak(76, 56, 5) + snAgiz(61, 55, 5, k, ac);
  return s;
}
function snDenizanasi(S, ac) {
  const k = '#8a3fa8';
  let s = `<ellipse cx="60" cy="44" rx="46" ry="38" fill="${S.rg([[0, '#ffb8f0', 0.4], [1, '#ffb8f0', 0]])}"/>`;
  for (let i = 0; i < 6; i++) { const x = 34 + i * 10.5; s += `<path d="M${x} 50 C${x - 6} 60 ${x + 6} 68 ${x - 2} 78 C${x - 8} 84 ${x + 2} 88 ${x - 3} 90" stroke="${i % 2 ? '#c46ae0' : '#ff8fd0'}" stroke-width="${i % 2 ? 2.2 : 3}" fill="none" stroke-linecap="round" opacity="0.85"/>`; }
  s += `<path d="M20 50 C18 20 40 8 60 8 C82 8 102 20 100 50 C94 56 88 50 80 54 C72 58 66 52 60 56 C54 52 48 58 40 54 C32 50 26 56 20 50Z" fill="${S.lg([[0, '#ffd6f4'], [0.5, '#ee8ae0'], [1, '#b46ae8']])}" fill-opacity="0.92" stroke="${k}" stroke-width="2"/>`;
  s += `<path d="M28 40 Q60 30 92 40" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.35"/>` + snParlak(44, 20, 12, 5, -18);
  s += snGoz(S, 48, 34, 6.5, { ac, kapak: '#d27ad8', iris: '#3a1d55' }) + snGoz(S, 72, 34, 6.5, { ac, kapak: '#d27ad8', iris: '#3a1d55' }) + snYanak(40, 44, 5) + snYanak(80, 44, 5) + snAgiz(61, 43, 4, k, ac);
  return s;
}
function snKalamar(S, ac) {
  const r = '#ff9a7a', k = '#a8402a', g = S.lg([[0, '#ffd2be'], [0.55, r], [1, '#e86a52']]);
  let s = '';
  for (let i = 0; i < 5; i++) { const y = 40 + i * 5; s += `<path d="M30 ${y} C18 ${y + (i - 2) * 3} 12 ${y + (i - 2) * 6} 4 ${y + (i - 2) * 9}" stroke="${r}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 ${y} C18 ${y + (i - 2) * 3} 12 ${y + (i - 2) * 6} 4 ${y + (i - 2) * 9}" stroke="${k}" stroke-width="0.8" fill="none" opacity="0.4"/>`; }
  s += `<path d="M100 30 L118 18 L112 44 L118 70 L100 60Z" fill="${S.lg([[0, r], [1, '#ffc0a8']], 0, 0, 1, 0)}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/>`;
  s += `<path d="M26 46 C30 30 50 26 76 28 C96 30 108 38 110 46 C108 54 96 62 76 64 C50 66 30 62 26 46Z" fill="${g}" stroke="${k}" stroke-width="2"/>`;
  s += [[60, 38, 2.5], [76, 52, 2], [88, 40, 2.2], [68, 56, 1.6], [96, 50, 1.6]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#d0503a" opacity="0.5"/>`).join('');
  s += snParlak(66, 33, 16, 3.5) + snGoz(S, 40, 42, 8, { ac, kapak: '#ff9a7a' }) + snYanak(42, 54, 5) + snAgiz(31, 52, 3, k, ac);
  return s;
}
function snAhtapot(S, ac, gokkusagi, cx, cy, sk) {   // gövde merkezi cx, cy; ölçek sk
  cx = cx || 60; cy = cy || 36; sk = sk || 1;
  const k = gokkusagi ? '#5a2a8a' : '#7a2a6a';
  const dol = gokkusagi ? S.lg([[0, '#ff6b8a'], [0.2, '#ffb23c'], [0.4, '#ffe14a'], [0.6, '#5fe08a'], [0.8, '#3fb8ff'], [1, '#9a6bff']], 0, 0, 1, 1) : S.lg([[0, '#ff9ac8'], [0.55, '#e05fa6'], [1, '#a83c86']]);
  const kol = gokkusagi ? ['#ff6b8a', '#ffb23c', '#5fe08a', '#3fb8ff', '#9a6bff', '#ff8ad0'] : null;
  let s = '';
  for (let i = 0; i < 6; i++) {
    const x = cx + (i - 2.5) * 11 * sk, ex = x + (i - 2.5) * 6 * sk, ey = cy + 46 * sk, c = kol ? kol[i] : '#e86aa8';
    s += `<path d="M${snN(x)} ${snN(cy + 14 * sk)} C${snN(x + (i - 2.5) * 2)} ${snN(cy + 32 * sk)} ${snN(ex - 10 * sk * (i < 3 ? -1 : 1))} ${snN(ey - 4 * sk)} ${snN(ex)} ${snN(ey)} C${snN(ex + 6 * sk * (i < 3 ? -1 : 1))} ${snN(ey + 3 * sk)} ${snN(ex + 8 * sk * (i < 3 ? -1 : 1))} ${snN(ey - 6 * sk)} ${snN(ex + 4 * sk * (i < 3 ? -1 : 1))} ${snN(ey - 8 * sk)}" stroke="${k}" stroke-width="${snN(9 * sk)}" fill="none" stroke-linecap="round"/>`
      + `<path d="M${snN(x)} ${snN(cy + 14 * sk)} C${snN(x + (i - 2.5) * 2)} ${snN(cy + 32 * sk)} ${snN(ex - 10 * sk * (i < 3 ? -1 : 1))} ${snN(ey - 4 * sk)} ${snN(ex)} ${snN(ey)} C${snN(ex + 6 * sk * (i < 3 ? -1 : 1))} ${snN(ey + 3 * sk)} ${snN(ex + 8 * sk * (i < 3 ? -1 : 1))} ${snN(ey - 6 * sk)} ${snN(ex + 4 * sk * (i < 3 ? -1 : 1))} ${snN(ey - 8 * sk)}" stroke="${c}" stroke-width="${snN(6 * sk)}" fill="none" stroke-linecap="round"/>`;
    for (let j = 1; j <= 2; j++) s += `<circle cx="${snN(x + (ex - x) * j * 0.3)}" cy="${snN(cy + 14 * sk + (ey - cy - 14 * sk) * j * 0.32)}" r="${snN(1.4 * sk)}" fill="#fff0f6" opacity="0.8"/>`;
  }
  s += `<path d="M${snN(cx - 32 * sk)} ${snN(cy + 14 * sk)} C${snN(cx - 36 * sk)} ${snN(cy - 22 * sk)} ${snN(cx - 16 * sk)} ${snN(cy - 34 * sk)} ${snN(cx + 2 * sk)} ${snN(cy - 34 * sk)} C${snN(cx + 22 * sk)} ${snN(cy - 34 * sk)} ${snN(cx + 38 * sk)} ${snN(cy - 20 * sk)} ${snN(cx + 34 * sk)} ${snN(cy + 14 * sk)} C${snN(cx + 20 * sk)} ${snN(cy + 22 * sk)} ${snN(cx - 18 * sk)} ${snN(cy + 22 * sk)} ${snN(cx - 32 * sk)} ${snN(cy + 14 * sk)}Z" fill="${dol}" stroke="${k}" stroke-width="2.2"/>`;
  s += snParlak(cx - 14 * sk, cy - 22 * sk, 9 * sk, 4 * sk, -25) + [[cx + 18, cy - 18, 2.4], [cx + 24, cy - 6, 1.8], [cx - 22, cy - 4, 1.6]].map(q => `<circle cx="${snN(cx + (q[0] - cx) * sk)}" cy="${snN(cy + (q[1] - cy) * sk)}" r="${snN(q[2] * sk)}" fill="#ffffff" opacity="0.35"/>`).join('');
  return { s, k };
}
function snAhtapotTam(S, ac, gk) {
  const a = snAhtapot(S, ac, gk, 60, 34, 0.9);
  return a.s + snGoz(S, 50, 30, 7, { ac, kapak: gk ? '#ffb23c' : '#e05fa6' }) + snGoz(S, 72, 30, 7, { ac, kapak: gk ? '#3fb8ff' : '#e05fa6' }) + snYanak(43, 42, 5) + snYanak(80, 42, 5) + snAgiz(62, 42, 4, a.k, ac)
    + (gk ? snIsiltilar([[16, 18, 4], [104, 22, 4.5], [100, 66, 3]], '#ffffff') : '');
}
function snIstakoz(S, ac) {
  const r = '#e8402e', k = '#7a160c', g = S.lg([[0, '#ff8a6a'], [0.55, r], [1, '#b8241a']]);
  let s = `<path d="M22 46 L8 34 Q6 46 8 58 Z" fill="${g}" stroke="${k}" stroke-width="1.6" stroke-linejoin="round"/>`;
  [[30, 46, 9], [40, 46, 10], [51, 46, 11], [62, 46, 12]].forEach(([x, y, rr]) => { s += `<ellipse cx="${x}" cy="${y}" rx="${rr * 0.75}" ry="${rr}" fill="${g}" stroke="${k}" stroke-width="1.6"/>`; });
  [70, 78, 86].forEach(x => { s += `<path d="M${x} 56 q-2 8 -7 12" stroke="${k}" stroke-width="2" fill="none" stroke-linecap="round"/>`; });
  const kiskac = (y, sg) => `<path d="M88 ${46 + sg * 6} Q98 ${46 + sg * 14} 102 ${46 + sg * 16}" stroke="${r}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M100 ${46 + sg * 10} C112 ${46 + sg * 6} 120 ${46 + sg * 16} 116 ${46 + sg * 24} L108 ${46 + sg * 18} L112 ${46 + sg * 28} C104 ${46 + sg * 30} 96 ${46 + sg * 22} 100 ${46 + sg * 10}Z" fill="${g}" stroke="${k}" stroke-width="1.6"/>`;
  s += `<g transform="translate(-2 4) scale(0.95)">${kiskac(0, -1)}</g>` + kiskac(0, 1);
  s += `<path d="M66 46 C66 32 96 30 100 44 C100 56 70 60 66 46Z" fill="${g}" stroke="${k}" stroke-width="2"/>` + snParlak(78, 36, 9, 3);
  s += `<path d="M96 38 C106 22 114 14 120 10 M94 40 C108 34 116 34 120 38" stroke="${k}" stroke-width="1.3" fill="none"/>` + snGoz(S, 88, 38, 6.2, { ac, kapak: '#e8402e' }) + snYanak(90, 48, 4) + snAgiz(97, 47, 2.8, k, ac);
  return s;
}
function snKaplumbaga(S, ac) {
  const k = '#2a5a2a', kab = S.lg([[0, '#9ad86a'], [0.6, '#4f9a3a'], [1, '#2f6a28']]), ten = S.lg([[0, '#d8f0a0'], [1, '#8ec868']]);
  let s = `<path d="M38 58 C28 64 20 76 16 80 C26 80 38 74 46 64Z" fill="${ten}" stroke="${k}" stroke-width="1.6"/><path d="M72 30 C80 18 92 12 100 12 C96 22 88 30 78 36Z" fill="${ten}" stroke="${k}" stroke-width="1.6"/><path d="M74 60 C84 70 96 76 104 76 C98 68 88 60 80 56Z" fill="${ten}" stroke="${k}" stroke-width="1.6"/><path d="M26 48 L12 46 L24 54Z" fill="${ten}" stroke="${k}" stroke-width="1.4"/>`;
  s += `<path d="M84 40 C90 32 106 32 110 42 C112 52 100 58 90 54Z" fill="${ten}" stroke="${k}" stroke-width="1.8"/>`;
  s += `<path d="M22 48 C22 22 84 18 88 46 C86 62 26 66 22 48Z" fill="${kab}" stroke="${k}" stroke-width="2"/>`;
  const alti = (x, y, r) => `<path d="M${snN(x - r)} ${y} L${snN(x - r / 2)} ${snN(y - r * 0.86)} L${snN(x + r / 2)} ${snN(y - r * 0.86)} L${snN(x + r)} ${y} L${snN(x + r / 2)} ${snN(y + r * 0.86)} L${snN(x - r / 2)} ${snN(y + r * 0.86)}Z" fill="#7cc04e" stroke="${k}" stroke-width="1.3" opacity="0.9"/>`;
  s += alti(55, 40, 9) + alti(39, 44, 7) + alti(71, 44, 7) + alti(47, 28, 6) + alti(63, 28, 6);
  s += `<path d="M24 52 Q55 62 86 52" stroke="#f2e6a0" stroke-width="3" fill="none" opacity="0.7"/>` + snParlak(44, 26, 10, 3.5);
  s += snGoz(S, 98, 42, 5.8, { ac, kapak: '#8ec868' }) + snYanak(100, 50, 3.6) + snAgiz(106, 49, 2.6, k, ac);
  return s;
}
// yunus, köpek balığı, çekiç, balina, fok
function snMemeli(S, tip, ac, renk) {
  const r = renk.r, k = renk.k, g = S.lg([[0, snAcik(r, 0.2)], [0.55, r], [1, snKoyu(r, 0.12)]]), karin = renk.karin;
  let s = '', govde;
  if (tip === 'yunus') {
    s += `<path d="M30 46 C22 40 14 32 6 30 C10 38 10 44 8 48 C14 50 22 50 30 48Z" fill="${g}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/><path d="M56 28 C58 16 66 10 72 8 C70 16 70 24 72 30Z" fill="${g}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/>`;
    govde = `M28 47 C40 26 76 22 96 34 C104 38 112 40 116 44 C112 48 104 49 96 50 C82 64 46 66 28 47Z`;
    s += `<path d="${govde}" fill="${g}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<g clip-path="${S.klip(govde)}"><path d="M28 50 C50 46 80 46 116 46 L116 70 L28 70Z" fill="${karin}"/></g>`;
    s += `<path d="M66 50 C70 60 64 66 58 68 C60 60 60 54 62 50Z" fill="${g}" stroke="${k}" stroke-width="1.6"/>` + snParlak(64, 32, 13, 3.5) + snGoz(S, 92, 38, 5.6, { ac, kapak: r }) + snYanak(94, 46, 3.6) + snAgiz(110, 47, 4, k, ac);
    s += `<circle cx="86" cy="28" r="1.6" fill="${k}" opacity="0.5"/>`;
  } else if (tip === 'kopek' || tip === 'cekic') {
    s += `<path d="M28 46 L8 22 Q14 44 12 70 Z" fill="${g}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/><path d="M54 30 C56 18 62 10 70 6 C68 16 70 24 74 30Z" fill="${g}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/>`;
    govde = tip === 'cekic' ? `M26 46 C40 28 74 26 90 34 L96 26 C100 22 106 22 106 28 L106 64 C106 70 100 70 96 66 L90 58 C74 66 40 64 26 46Z`
      : `M26 46 C40 28 78 24 100 36 C108 40 114 44 116 48 C110 54 100 58 90 58 C74 66 40 64 26 46Z`;
    s += `<path d="${govde}" fill="${g}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<g clip-path="${S.klip(govde)}"><path d="M26 50 C50 50 90 52 118 50 L118 72 L26 72Z" fill="${karin}"/></g>`;
    s += `<path d="M58 50 C62 62 56 68 48 70 C50 62 50 56 52 50Z" fill="${g}" stroke="${k}" stroke-width="1.6"/>`;
    s += [74, 78, 82].map(x => `<path d="M${x} 42 q-2 6 0 10" stroke="${k}" stroke-width="1.2" fill="none" opacity="0.5"/>`).join('') + snParlak(62, 32, 13, 3.5);
    if (tip === 'cekic') s += snGoz(S, 101, 30, 5, { ac, kapak: r }) + snGoz(S, 101, 62, 4.5, { ac, kapak: r }) + snAgiz(104, 47, 4, k, ac);
    else s += snGoz(S, 92, 40, 5.6, { ac, kapak: r }) + snYanak(94, 49, 3.8) + snAgiz(108, 51, 4.2, k, ac) + (ac ? '' : `<path d="M104 52 l1.5 2.2 l1.5 -2" fill="#ffffff" stroke="${k}" stroke-width="0.6"/>`);
  } else if (tip === 'fok') {
    govde = `M20 58 C22 40 50 32 76 34 C96 34 108 42 110 52 C108 62 96 66 80 64 C60 70 30 72 20 58Z`;
    s += `<path d="M22 58 C14 52 8 56 4 62 C10 64 16 66 22 64Z M22 60 C16 66 12 72 14 78 C20 72 24 68 26 64Z" fill="${g}" stroke="${k}" stroke-width="1.6"/>`;
    s += `<path d="${govde}" fill="${g}" stroke="${k}" stroke-width="2"/><g clip-path="${S.klip(govde)}"><path d="M20 60 C50 58 90 60 112 56 L112 74 L20 74Z" fill="${karin}"/></g>`;
    s += [[46, 44, 2.2], [56, 50, 1.6], [40, 54, 1.8], [64, 42, 1.4], [32, 50, 1.4]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${k}" opacity="0.25"/>`).join('');
    s += `<path d="M66 62 C70 72 62 78 54 78 C56 72 58 66 60 62Z" fill="${g}" stroke="${k}" stroke-width="1.6"/>` + snParlak(66, 40, 12, 3.5);
    s += snGoz(S, 92, 44, 6.4, { ac, kapak: r }) + snYanak(94, 54, 4) + `<ellipse cx="106" cy="52" rx="3.2" ry="2.4" fill="#2a2a3a"/>` + snAgiz(104, 57, 3.5, k, ac);
    s += `<path d="M100 56 L116 52 M100 57 L117 58 M100 58 L114 63" stroke="#ffffff" stroke-width="0.9" opacity="0.8"/>`;
  } else {   // balina
    const uzun = renk.uzun;
    s += `<path d="M24 44 C16 36 10 28 4 26 C6 34 8 40 10 46 C8 52 6 58 4 66 C10 64 16 56 24 50Z" fill="${g}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/>`;
    govde = uzun ? `M22 48 C30 32 70 26 100 34 C110 38 116 46 114 54 C110 62 96 66 76 66 C50 66 28 60 22 48Z` : `M22 48 C28 22 76 16 100 30 C112 38 116 48 112 58 C104 70 80 74 58 72 C38 70 24 62 22 48Z`;
    s += `<path d="${govde}" fill="${g}" stroke="${k}" stroke-width="2.2" stroke-linejoin="round"/>`;
    s += `<g clip-path="${S.klip(govde)}"><path d="M22 58 C50 54 90 56 118 52 L118 80 L22 80Z" fill="${karin}"/>${[58, 62, 66, 70].map(y => `<path d="M40 ${y} Q78 ${y + 2} 112 ${y - 4}" stroke="${k}" stroke-width="1" fill="none" opacity="0.25"/>`).join('')}`
      + (uzun ? [[40, 40, 3], [56, 36, 2.5], [70, 42, 2], [48, 48, 2]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#ffffff" opacity="0.18"/>`).join('') : '') + `</g>`;
    s += `<path d="M64 62 C68 72 62 78 52 80 C54 72 56 66 58 62Z" fill="${g}" stroke="${k}" stroke-width="1.6"/>` + snParlak(60, uzun ? 38 : 30, 16, 4);
    if (!ac && !uzun) s += `<path d="M78 22 C76 12 70 8 66 10 M78 22 C80 12 86 8 90 10 M78 22 L78 10" stroke="#9fe4ff" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="66" cy="9" r="2.2" fill="#c8f2ff"/><circle cx="90" cy="9" r="2.2" fill="#c8f2ff"/><circle cx="78" cy="7" r="2.4" fill="#c8f2ff"/>`;
    s += snGoz(S, 96, 46, 5.8, { ac, kapak: r }) + snYanak(97, 55, 4.2) + snAgiz(108, 56, 4.5, k, ac);
  }
  if (renk.isilti) s += snIsiltilar([[30, 22, 4], [100, 20, 4.5], [40, 76, 3.5], [112, 70, 3]], '#fffbe0');
  return s;
}
function snBalon(S, ac, altin) {
  const r = altin ? '#ffc21a' : '#f2c26a', k = altin ? '#8a5a00' : '#7a5020', g = S.rg([[0, altin ? '#fff6b0' : '#fff2cf'], [0.6, r], [1, altin ? '#e08a00' : '#c88a3a']], 0.42, 0.38, 0.65);
  let s = altin ? `<circle cx="60" cy="46" r="44" fill="${S.rg([[0, '#ffe680', 0.55], [1, '#ffe680', 0]])}"/>` : '';
  s += `<path d="M24 46 C14 36 8 38 6 46 C8 54 14 56 24 46Z" fill="${S.lg([[0, r], [1, snAcik(r, 0.4)]], 1, 0, 0, 0)}" stroke="${k}" stroke-width="1.6"/>`;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x1 = 62 + Math.cos(a) * 33, y1 = 46 + Math.sin(a) * 30, x2 = 62 + Math.cos(a) * 41, y2 = 46 + Math.sin(a) * 38; if (Math.cos(a) > 0.85) continue; s += `<path d="M${snN(x1 - Math.sin(a) * 2.5)} ${snN(y1 + Math.cos(a) * 2.5)} L${snN(x2)} ${snN(y2)} L${snN(x1 + Math.sin(a) * 2.5)} ${snN(y1 - Math.cos(a) * 2.5)}Z" fill="${snAcik(r, 0.3)}" stroke="${k}" stroke-width="1.2" stroke-linejoin="round"/>`; }
  s += `<ellipse cx="62" cy="46" rx="36" ry="33" fill="${g}" stroke="${k}" stroke-width="2"/>`;
  s += `<path d="M30 54 Q62 82 96 54 L96 80 L30 80Z" fill="#fff8e6" opacity="0.5" clip-path="${S.klip('M26 46 A36 33 0 0 0 98 46 A36 33 0 0 0 26 46Z')}"/>`;
  s += [[44, 38, 2], [52, 58, 1.8], [72, 62, 1.6], [40, 52, 1.5], [80, 30, 1.4]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${k}" opacity="0.35"/>`).join('');
  s += `<path d="M56 20 C60 12 70 12 74 18" fill="${snAcik(r, 0.2)}" stroke="${k}" stroke-width="1.4"/>` + snParlak(48, 26, 11, 5, -25);
  s += snGoz(S, 78, 38, 9, { ac, kapak: r }) + snYanak(82, 54, 6) + `<ellipse cx="96" cy="52" rx="4" ry="${ac ? 2 : 4.5}" fill="#c23a5a" stroke="${k}" stroke-width="1.4"/>`;
  if (altin) s += snIsiltilar([[20, 20, 5], [104, 18, 4], [26, 78, 3.5], [108, 76, 4]], '#ffffff');
  return s;
}
function snFener(S, ac) {   // mağara fener balığı
  const k = '#0e1640', g = S.lg([[0, '#3a4f9a'], [0.6, '#1f2d6a'], [1, '#141c48']]);
  let s = `<circle cx="104" cy="16" r="16" fill="${S.rg([[0, '#fff6a0', 0.9], [0.4, '#ffe14a', 0.5], [1, '#ffe14a', 0]])}"/>`;
  s += `<path d="M24 46 C14 34 8 32 4 36 C8 44 8 50 4 58 C10 60 16 56 24 50Z" fill="${S.lg([[0, '#2a3a80'], [1, '#4a64b8']], 1, 0, 0, 0)}" stroke="${k}" stroke-width="1.6"/>`;
  const govde = `M22 48 C24 22 64 12 90 22 C104 28 112 40 110 52 C108 66 92 76 66 76 C42 76 22 66 22 48Z`;
  s += `<path d="${govde}" fill="${g}" stroke="${k}" stroke-width="2.2"/>`;
  s += `<g clip-path="${S.klip(govde)}"><path d="M22 60 C60 56 90 60 112 56 L112 80 L22 80Z" fill="#4a5fb0" opacity="0.6"/>${[[40, 36, 1.6], [52, 30, 1.2], [46, 50, 1.4], [62, 40, 1]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#9fe8ff" opacity="0.7"/>`).join('')}</g>`;
  s += `<path d="M78 22 C82 8 94 4 102 14" stroke="#2a3a80" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="104" cy="16" r="6" fill="${S.rg([[0, '#ffffff'], [0.4, '#fff59a'], [1, '#ffc21a']])}" stroke="#c08a00" stroke-width="1.2"/>`;
  s += `<path d="M84 58 Q98 70 110 56 Q98 62 84 58Z" fill="#2a0e2a" stroke="${k}" stroke-width="1.6"/>` + (ac ? '' : `<path d="M88 59 l2 3 l2 -2 l2 3 l2 -2 l2 3 l2 -3" stroke="#ffffff" stroke-width="1.2" fill="none" stroke-linejoin="round"/>`);
  s += snParlak(50, 26, 14, 4) + snGoz(S, 84, 38, 9, { ac, kapak: '#2a3a80', iris: '#10204a' }) + snYanak(76, 54, 5);
  s += snIsiltilar([[14, 18, 3], [30, 80, 2.5]], '#bff4ff');
  return s;
}

/* ---------------- dışa açılanlar ---------------- */
function balikSanat(id, o) {
  o = o || {};
  const S = snBaglam(), ac = !!o.ac;
  let g;
  if (id === 'karides') g = snKarides(S, ac, false);
  else if (id === 'kristal') g = snKarides(S, ac, true);
  else if (id === 'yengec') g = snYengec(S, ac);
  else if (id === 'denizanasi') g = snDenizanasi(S, ac);
  else if (id === 'kalamar') g = `<g transform="translate(120 0) scale(-1 1)">${snKalamar(S, ac)}</g>`;   // dokunaçlar önde, sağa yüzer
  else if (id === 'ahtapot') g = snAhtapotTam(S, ac, false);
  else if (id === 'gokkusagi') g = snAhtapotTam(S, ac, true);
  else if (id === 'istakoz') g = snIstakoz(S, ac);
  else if (id === 'kaplumbaga') g = snKaplumbaga(S, ac);
  else if (id === 'balon') g = snBalon(S, ac, false);
  else if (id === 'altinbalon') g = snBalon(S, ac, true);
  else if (id === 'magarafener') g = snFener(S, ac);
  else if (id === 'yunus') g = snMemeli(S, 'yunus', ac, { r: '#6f9fc8', k: '#24456a', karin: '#e8f4ff' });
  else if (id === 'pembeyunus') g = snMemeli(S, 'yunus', ac, { r: '#ff9cc4', k: '#8a3a5e', karin: '#fff0f6' });
  else if (id === 'kopek') g = snMemeli(S, 'kopek', ac, { r: '#7d93ab', k: '#2a3a4e', karin: '#f2f6fa' });
  else if (id === 'cekic') g = snMemeli(S, 'cekic', ac, { r: '#8fa2a8', k: '#2e3e44', karin: '#f4f2e8' });
  else if (id === 'fok') g = snMemeli(S, 'fok', ac, { r: '#9aa3ae', k: '#3a404a', karin: '#e8e2d6' });
  else if (id === 'balina') g = snMemeli(S, 'balina', ac, { r: '#3f7fd8', k: '#183a70', karin: '#d6ecff' });
  else if (id === 'mavibalina') g = snMemeli(S, 'balina', ac, { r: '#4f6f9a', k: '#1e2f48', karin: '#c8d8ea', uzun: true });
  else if (id === 'altinbalina') g = snMemeli(S, 'balina', ac, { r: '#ffc21a', k: '#7a5000', karin: '#fff2b0', isilti: true });
  else {
    const p = SN_TUR[id] || SN_TUR._genel;
    g = snBalik(S, p, { ac });
    if (p.aslanYelpaze) {   // aslan balığı: büyük çizgili göğüs yelpazesi
      const k = snKoyu(p.ust, 0.5), d = 'M72 58 C62 60 48 66 40 78 C46 84 58 82 66 74 C70 68 72 62 72 58Z';
      g += `<path d="${d}" fill="#fbe0d8" stroke="${k}" stroke-width="1.4"/><g clip-path="${S.klip(d)}">` + [0, 1, 2, 3, 4].map(i => `<path d="M72 58 L${36 + i * 7} ${86 - i * 2}" stroke="${i % 2 ? '#fff6f0' : '#e8574a'}" stroke-width="3.2"/>`).join('') + `</g>`;
    }
    const L = p.x1 - p.x0, gx = p.x1 - L * 0.2, gy = p.yc - p.h * 0.18, ty = snKenar(p, 0.75, false);
    if (p.ek === 'tac') g += snTac(S, p.x0 + L * 0.66, ty + 3, Math.max(14, p.h * 0.95));
    else if (p.ek === 'sapka') g += snSapka(S, p.x0 + L * 0.68, ty + 4, 26);
    else if (p.ek === 'gozluk') g += snGozluk(gx, gy, Math.max(5, Math.min(10, p.h * 0.34)) + 2.8) + `<path d="M${snN(p.x1 - 8)} ${snN(p.yc + p.h * 0.32)} q-4 8 -10 9 M${snN(p.x1 - 5)} ${snN(p.yc + p.h * 0.32)} q0 8 -4 11" stroke="#ffffff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.9"/>`;
    if (p.isilti) g += snIsiltilar([[p.x0 - 2, p.yc - p.h - 8, 4], [p.x1 - 4, p.yc + p.h + 6, 3.5], [p.x0 + L * 0.4, 8, 3]], '#fffbe0');
  }
  if (ac) g = `<g filter="${S.soluk()}">${g}</g>`;
  return S.svg('0 0 120 90', g, o.w || 120);
}

/* ---------------- dekor ---------------- */
function dekorSanat(id) {
  const S = snBaglam();
  let s = '';
  const golge = (x, w) => `<ellipse cx="${x}" cy="97" rx="${w}" ry="3.2" fill="#0a2a3a" opacity="0.25"/>`;
  if (id === 'yosun' || id === 'yosun2') {
    const c1 = id === 'yosun' ? '#3fbf5a' : '#c83f8a', c2 = id === 'yosun' ? '#1f8a3a' : '#7a1f5e', k = id === 'yosun' ? '#155a2a' : '#4a0f38';
    s += golge(50, 22);
    [[34, 90, -1], [52, 96, 1], [68, 78, -1]].forEach(([x, h, sg]) => {
      const d = `M${x - 7} 98 C${x - 14 + sg * 8} ${98 - h * 0.32} ${x + 6 + sg * 12} ${98 - h * 0.62} ${x + sg * 5} ${98 - h} C${x + 12 + sg * 6} ${98 - h * 0.6} ${x + sg * 12} ${98 - h * 0.3} ${x + 7} 98Z`;
      s += `<path d="${d}" fill="${S.lg([[0, snAcik(c1, 0.3)], [1, c2]])}" stroke="${k}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${x} 96 C${x - 2 + sg * 5} ${98 - h * 0.38} ${x + 3 + sg * 8} ${98 - h * 0.66} ${x + sg * 4} ${98 - h * 0.94}" stroke="${snAcik(c1, 0.55)}" stroke-width="1.4" fill="none" opacity="0.8"/>`;
      for (let j = 1; j <= 3; j++) { const y = 98 - h * (0.18 + j * 0.2), yon = j % 2 ? 1 : -1, xx = x + sg * (j % 2 ? 6 : 2) + yon * 3; s += `<path d="M${xx} ${y} C${xx + yon * 6} ${y - 9} ${xx + yon * 15} ${y - 7} ${xx + yon * 17} ${y - 2} C${xx + yon * 11} ${y + 2} ${xx + yon * 5} ${y + 2} ${xx} ${y}Z" fill="${S.lg([[0, snAcik(c1, 0.25)], [1, c1]], 0, 0, 1, 0)}" stroke="${k}" stroke-width="1.2"/>`; }
    });
  } else if (id === 'mercan') {
    const k = '#a12a5a';
    s += golge(50, 26);
    const dal = (x1, y1, x2, y2, w) => `<path d="M${x1} ${y1} Q${(x1 + x2) / 2 + (x2 > x1 ? -4 : 4)} ${(y1 + y2) / 2} ${x2} ${y2}" stroke="${k}" stroke-width="${w + 3}" stroke-linecap="round" fill="none"/><path d="M${x1} ${y1} Q${(x1 + x2) / 2 + (x2 > x1 ? -4 : 4)} ${(y1 + y2) / 2} ${x2} ${y2}" stroke="#ff7aa8" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
    s += dal(50, 98, 50, 60, 9) + dal(50, 72, 30, 48, 7) + dal(50, 70, 72, 40, 7) + dal(34, 54, 22, 34, 5) + dal(32, 52, 40, 30, 5) + dal(68, 46, 60, 22, 5) + dal(70, 44, 84, 26, 5) + dal(50, 62, 52, 36, 5);
    s += [[22, 34], [40, 30], [60, 22], [84, 26], [52, 36]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="#ffb0cc" stroke="${k}" stroke-width="1.3"/>`).join('');
    s += [[46, 80], [58, 58], [36, 60], [70, 50]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="1.4" fill="#ffe0ec"/>`).join('');
  } else if (id === 'mercan2') {
    const k = '#9a4a10';
    s += golge(50, 34) + `<path d="M14 98 C10 66 30 44 50 44 C72 44 90 66 86 98Z" fill="${S.rg([[0, '#ffd08a'], [0.7, '#ff9a3c'], [1, '#d86a1a']], 0.45, 0.35, 0.7)}" stroke="${k}" stroke-width="2"/>`;
    s += [0, 1, 2, 3].map(i => `<path d="M${20 + i * 3} ${92 - i * 2} C${24 + i * 4} ${66 - i * 4} ${44} ${54 + i * 2} ${50} ${54 + i * 6} C${58} ${52 + i * 3} ${76 - i * 4} ${66 - i * 3} ${80 - i * 3} ${92 - i * 2}" stroke="${k}" stroke-width="1.6" fill="none" opacity="0.55"/>`).join('');
    s += snParlak(38, 56, 10, 3.5, -20);
  } else if (id === 'deniztakimi') {
    s += golge(50, 24) + `<path d="M30 98 C30 80 70 80 70 98Z" fill="${S.lg([[0, '#ffd27a'], [1, '#e88a2a']])}" stroke="#9a4a10" stroke-width="1.8"/>`;
    for (let i = 0; i < 11; i++) { const a = -Math.PI * (0.1 + i * 0.08), x2 = 50 + Math.cos(a) * 34, y2 = 84 + Math.sin(a) * 40; s += `<path d="M50 84 Q${snN(50 + Math.cos(a) * 18 + (i % 2 ? 5 : -5))} ${snN(84 + Math.sin(a) * 22)} ${snN(x2)} ${snN(y2)}" stroke="#a83c86" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="M50 84 Q${snN(50 + Math.cos(a) * 18 + (i % 2 ? 5 : -5))} ${snN(84 + Math.sin(a) * 22)} ${snN(x2)} ${snN(y2)}" stroke="${i % 2 ? '#ff8ad0' : '#c46ae0'}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="${snN(x2)}" cy="${snN(y2)}" r="2.4" fill="#ffe0f4"/>`; }
  } else if (id === 'yildiz') {
    const k = '#a8401a', p = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 32; return `${snN(50 + Math.cos(a) * r)} ${snN(70 + Math.sin(a) * r * 0.82)}`; });
    s += golge(50, 30) + `<path d="M${p.join(' L')}Z" fill="${S.rg([[0, '#ffd08a'], [0.6, '#ff8a3c'], [1, '#e85a1a']], 0.5, 0.5, 0.6)}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/>`;
    s += [[50, 58], [40, 66], [60, 66], [44, 78], [56, 78], [50, 70], [30, 64], [70, 64], [50, 46]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="1.8" fill="#fff0d6"/>`).join('') + snParlak(44, 60, 6, 2.5, -30);
  } else if (id === 'kabuk' || id === 'istiridye') {
    const k = '#8a5a6a';
    if (id === 'kabuk') {
      s += golge(50, 30) + `<path d="M20 94 C14 70 30 48 50 46 C70 48 86 70 80 94 Q50 100 20 94Z" fill="${S.lg([[0, '#fff0e6'], [0.6, '#ffc8c0'], [1, '#e8909a']])}" stroke="${k}" stroke-width="2"/>`;
      s += [-3, -2, -1, 0, 1, 2, 3].map(i => `<path d="M50 94 L${50 + i * 9} ${54 + Math.abs(i) * 5}" stroke="${k}" stroke-width="1.4" opacity="0.5"/>`).join('');
      s += `<path d="M38 94 Q50 88 62 94Z" fill="#e8909a" stroke="${k}" stroke-width="1.4"/>` + snParlak(40, 60, 8, 3, -30);
    } else {
      s += golge(50, 36) + `<path d="M14 82 C10 56 34 36 50 34 C66 36 90 56 86 82Z" fill="${S.lg([[0, '#e8e0f0'], [1, '#9a8aa8']])}" stroke="#5a4a6a" stroke-width="2"/>`;
      s += `<path d="M14 82 C24 98 76 98 86 82 C70 88 30 88 14 82Z" fill="${S.lg([[0, '#fff0f6'], [1, '#d8b8d0']])}" stroke="#5a4a6a" stroke-width="2"/>`;
      s += `<path d="M20 80 C30 60 70 60 80 80Z" fill="${S.rg([[0, '#ffe6f0'], [1, '#d6a8c8']])}"/>`;
      s += `<circle cx="50" cy="74" r="10" fill="${S.rg([[0, '#ffffff'], [0.5, '#f4eef8'], [1, '#c8b8e0']], 0.38, 0.35, 0.7)}" stroke="#8a7aa0" stroke-width="1.2"/><circle cx="46" cy="70" r="3" fill="#ffffff"/>`;
    }
  } else if (id === 'tas') {
    s += golge(50, 40) + `<path d="M8 98 C6 82 22 74 36 78 C40 66 62 62 70 74 C84 70 96 82 92 98Z" fill="${S.lg([[0, '#b8c2cc'], [1, '#6a7682']])}" stroke="#3a4450" stroke-width="2"/><path d="M36 78 C40 86 40 94 38 98 M70 74 C66 84 68 92 70 98" stroke="#3a4450" stroke-width="1.3" fill="none" opacity="0.5"/>` + snParlak(26, 82, 7, 2.5) + snParlak(56, 72, 7, 2.5) + `<path d="M14 92 q6 -4 12 0" stroke="#4fae5a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  } else if (id === 'gemi') {
    const k = '#3a220e', t = S.lg([[0, '#b07a4a'], [1, '#6a4220']]);
    s += golge(50, 44) + `<path d="M6 80 L94 74 L84 98 L16 98Z" fill="${t}" stroke="${k}" stroke-width="2" stroke-linejoin="round" transform="rotate(-6 50 86)"/>`;
    s += [84, 90].map(y => `<path d="M10 ${y} L90 ${y - 6}" stroke="${k}" stroke-width="1.2" opacity="0.5" transform="rotate(-6 50 86)"/>`).join('');
    s += `<path d="M46 80 L52 22" stroke="${k}" stroke-width="5" stroke-linecap="round"/><path d="M46 80 L52 22" stroke="#8a5a2a" stroke-width="3" stroke-linecap="round"/><path d="M52 28 C70 34 72 50 50 58 C58 46 58 38 52 28Z" fill="${S.lg([[0, '#f6ecd6'], [1, '#c8b89a']])}" stroke="${k}" stroke-width="1.5" opacity="0.92"/>`;
    s += `<circle cx="28" cy="84" r="4" fill="#1a3a4a" stroke="${k}" stroke-width="1.4"/><circle cx="66" cy="80" r="4" fill="#1a3a4a" stroke="${k}" stroke-width="1.4"/><path d="M76 72 q10 -4 14 4" stroke="#4fae5a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M12 82 q-4 -10 2 -16" stroke="#4fae5a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  } else if (id === 'sandik') {
    const k = '#3a220e', t = S.lg([[0, '#b8804a'], [1, '#7a4a20']]);
    s += golge(50, 38) + `<path d="M18 62 L24 30 L80 26 L82 62Z" fill="${S.lg([[0, '#9a6a3a'], [1, '#5a3418']])}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/><path d="M24 30 L80 26 M22 44 L81 42" stroke="#d8a020" stroke-width="3"/>`;
    s += `<circle cx="50" cy="56" r="22" fill="${S.rg([[0, '#fff6a0', 0.8], [1, '#fff6a0', 0]])}"/>`;
    s += [[30, 60], [40, 56], [50, 54], [60, 55], [70, 59], [36, 62], [46, 60], [56, 60], [64, 62], [50, 50]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="5" fill="${S.rg([[0, '#fff6b0'], [0.6, '#ffd23f'], [1, '#e09a00']], 0.4, 0.35, 0.7)}" stroke="#a87000" stroke-width="1"/>`).join('');
    s += `<path d="M18 62 L82 62 L82 96 L18 96Z" fill="${t}" stroke="${k}" stroke-width="2"/><path d="M18 62 L82 62 M18 78 L82 78 M28 62 L28 96 M72 62 L72 96" stroke="#d8a020" stroke-width="3"/>`;
    s += `<rect x="45" y="70" width="10" height="12" rx="2" fill="#ffd23f" stroke="#8a5a00" stroke-width="1.2"/>` + snParlak(24, 68, 5, 2) + snIsiltilar([[34, 44, 4], [66, 42, 4.5], [52, 38, 3.5]], '#fffbe0');
  } else if (id === 'kale') {
    const k = '#7a5a2a', t = S.lg([[0, '#ffe2a8'], [1, '#d8a85a']]);
    s += golge(50, 42) + `<path d="M12 98 L12 60 L20 60 L20 54 L28 54 L28 60 L36 60 L36 54 L44 54 L44 60 L56 60 L56 54 L64 54 L64 60 L72 60 L72 54 L80 54 L80 60 L88 60 L88 98Z" fill="${t}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<path d="M38 60 L38 30 L42 24 L46 30 L46 26 L54 26 L54 30 L58 24 L62 30 L62 60Z" fill="${t}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/><path d="M50 26 L50 10 L62 14 L50 18" fill="#ff5a7a" stroke="${k}" stroke-width="1.4"/>`;
    s += `<path d="M42 98 L42 82 C42 74 58 74 58 82 L58 98Z" fill="#3a2a1a"/><rect x="46" y="38" width="8" height="10" rx="4" fill="#3a2a1a"/><rect x="20" y="70" width="7" height="9" rx="3.5" fill="#3a2a1a"/><rect x="73" y="70" width="7" height="9" rx="3.5" fill="#3a2a1a"/>`;
    s += snParlak(22, 64, 6, 2) + `<path d="M84 96 q6 -12 2 -20" stroke="#4fae5a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  } else if (id === 'heykel') {
    const k = '#4a5a62', t = S.lg([[0, '#d8e2e6'], [1, '#8a9aa2']]);
    s += golge(50, 40) + `<path d="M10 98 C14 88 30 84 50 84 C70 84 86 88 90 98Z" fill="#e8d6a8" stroke="#a89060" stroke-width="1.6"/>`;
    s += `<path d="M28 90 C24 60 32 30 52 28 C70 28 78 50 76 66 L82 72 L76 76 L76 84 C70 90 56 92 48 90Z" fill="${t}" stroke="${k}" stroke-width="2" stroke-linejoin="round" transform="rotate(-8 50 70)"/>`;
    s += `<path d="M30 30 C34 14 66 12 72 30 C62 24 40 24 30 30Z" fill="${S.lg([[0, '#9ad86a'], [1, '#4f9a3a']])}" stroke="#2a5a2a" stroke-width="1.4" transform="rotate(-8 50 70)"/>`;
    s += `<path d="M60 52 q6 -3 10 0" stroke="${k}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M58 70 q6 3 12 0" stroke="${k}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M40 46 C36 56 38 66 44 74" stroke="${k}" stroke-width="1.4" fill="none" opacity="0.5"/><path d="M34 62 L42 70 L36 76" stroke="${k}" stroke-width="1.2" fill="none" opacity="0.5"/>`;
  } else if (id === 'dalgic') {
    const k = '#5a3a0e', t = S.rg([[0, '#fff2b0'], [0.55, '#e8b040'], [1, '#a87010']], 0.4, 0.35, 0.7);
    s += golge(50, 34) + `<path d="M20 98 L22 84 L78 84 L80 98Z" fill="${S.lg([[0, '#d8a040'], [1, '#8a5a10']])}" stroke="${k}" stroke-width="2"/>`;
    s += `<circle cx="50" cy="58" r="30" fill="${t}" stroke="${k}" stroke-width="2.2"/><circle cx="50" cy="58" r="15" fill="${S.rg([[0, '#9fe8ff'], [1, '#2a6a8a']])}" stroke="${k}" stroke-width="3"/>`;
    s += `<circle cx="22" cy="60" r="6" fill="${S.rg([[0, '#bff4ff'], [1, '#3a7a9a']])}" stroke="${k}" stroke-width="2"/><circle cx="78" cy="60" r="6" fill="${S.rg([[0, '#bff4ff'], [1, '#3a7a9a']])}" stroke="${k}" stroke-width="2"/>`;
    s += [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * Math.PI * 2; return `<circle cx="${snN(50 + Math.cos(a) * 15)}" cy="${snN(58 + Math.sin(a) * 15)}" r="1.4" fill="#ffe680" stroke="${k}" stroke-width="0.6"/>`; }).join('') + `<path d="M44 52 q4 -4 8 -2" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.8" stroke-linecap="round"/>` + snParlak(36, 40, 7, 3, -30);
    s += `<circle cx="70" cy="20" r="3" fill="none" stroke="#ffffff" stroke-width="1.2" opacity="0.8"/><circle cx="76" cy="10" r="2" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.7"/>`;
  } else if (id === 'kopru') {
    const k = '#4a4a5a', t = S.lg([[0, '#c8ccd8'], [1, '#7a8094']]);
    s += golge(50, 46) + `<path d="M6 98 L6 50 C6 26 94 26 94 50 L94 98 L74 98 L74 60 C74 42 26 42 26 60 L26 98Z" fill="${t}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/>`;
    s += [[10, 56, 12, 8], [12, 70, 10, 8], [78, 56, 12, 8], [80, 72, 10, 8], [30, 36, 14, 7], [50, 33, 14, 7], [66, 38, 12, 7]].map(q => `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" rx="2" fill="none" stroke="${k}" stroke-width="1.1" opacity="0.5"/>`).join('');
    s += `<path d="M26 60 C30 48 42 44 50 44" stroke="#4fae5a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M86 96 q4 -14 -2 -22" stroke="#4fae5a" stroke-width="3" fill="none" stroke-linecap="round"/>` + snParlak(24, 36, 9, 2.5, -10);
  } else if (id === 'deniz_feneri') {
    const k = '#5a2a2a';
    s += golge(50, 26) + `<circle cx="50" cy="22" r="22" fill="${S.rg([[0, '#fff6a0', 0.8], [1, '#fff6a0', 0]])}"/><path d="M30 98 L36 92 L64 92 L70 98Z" fill="#8a9aa2" stroke="#3a4a52" stroke-width="1.6"/>`;
    s += `<path d="M38 92 L42 34 L58 34 L62 92Z" fill="#ffffff" stroke="${k}" stroke-width="2" stroke-linejoin="round"/><g clip-path="${S.klip('M38 92 L42 34 L58 34 L62 92Z')}"><rect x="30" y="44" width="40" height="10" fill="#e8403a"/><rect x="30" y="66" width="40" height="10" fill="#e8403a"/></g>`;
    s += `<rect x="40" y="22" width="20" height="12" rx="2" fill="${S.rg([[0, '#ffffff'], [0.5, '#fff59a'], [1, '#ffc21a']])}" stroke="${k}" stroke-width="1.8"/><path d="M38 22 L50 10 L62 22Z" fill="#e8403a" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/><rect x="36" y="33" width="28" height="4" rx="1" fill="#3a4a52"/><path d="M46 92 L46 82 C46 78 54 78 54 82 L54 92Z" fill="#3a2a1a"/>`;
  } else {   // bilinmeyen: küçük taş
    s += golge(50, 22) + `<path d="M28 98 C24 84 40 76 52 80 C64 76 78 86 72 98Z" fill="${S.lg([[0, '#b8c2cc'], [1, '#6a7682']])}" stroke="#3a4450" stroke-width="2"/>` + snParlak(44, 84, 6, 2.2);
  }
  return S.svg('0 0 100 100', s);
}

/* ---------------- Bilge Ahtapot Pofi ---------------- */
function pofiSanat(ifade) {
  ifade = ifade || 'mutlu';
  const S = snBaglam(), k = '#5a2470', ten = S.lg([[0, '#d8a8ff'], [0.5, '#b46ae8'], [1, '#8a3fc8']]), kolR = '#b46ae8';
  const kol = (d) => `<path d="${d}" stroke="${k}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${kolR}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  let s = `<ellipse cx="80" cy="150" rx="46" ry="6" fill="#0a2a3a" opacity="0.22"/>`;
  // alt kollar
  s += kol('M52 108 C40 122 34 138 22 140 C16 140 14 134 20 132') + kol('M66 114 C62 130 60 144 52 150') + kol('M94 114 C98 130 100 144 108 150') + kol('M108 108 C120 122 126 138 138 140 C144 140 146 134 140 132');
  [[24, 136], [54, 146], [106, 146], [136, 136], [40, 128], [120, 128]].forEach(q => { s += `<circle cx="${q[0]}" cy="${q[1]}" r="2.2" fill="#f4dcff"/>`; });
  // üst kollar (ifadeye göre)
  if (ifade === 'kutluyor') s += kol('M46 100 C30 88 22 66 26 48') + kol('M114 100 C130 88 138 66 134 48');
  else if (ifade === 'anlatiyor') s += kol('M46 102 C32 104 24 116 28 126') + kol('M114 100 C130 90 138 72 132 58');
  else s += kol('M46 102 C32 104 24 116 28 126') + kol('M114 102 C128 104 136 112 134 120');
  // kitap (mutlu / anlatıyor / şaşırdı: sol kolda)
  if (ifade !== 'kutluyor') s += `<g transform="rotate(-12 30 124)"><rect x="14" y="112" width="30" height="22" rx="2" fill="#2f6fd6" stroke="#1d2a4a" stroke-width="1.6"/><rect x="17" y="115" width="24" height="16" rx="1" fill="#fdf4e3"/><path d="M29 115 L29 131" stroke="#1d2a4a" stroke-width="1.2"/><path d="M20 119 h6 M20 123 h6 M32 119 h6 M32 123 h6" stroke="#8a7a6a" stroke-width="1"/></g>`;
  // baş
  s += `<path d="M30 92 C24 44 52 16 80 16 C108 16 136 44 130 92 C122 112 38 112 30 92Z" fill="${ten}" stroke="${k}" stroke-width="2.6"/>`;
  s += `<path d="M38 96 C60 108 100 108 122 96" stroke="#f4dcff" stroke-width="3" fill="none" opacity="0.5"/>` + snParlak(56, 34, 14, 7, -28);
  s += [[104, 34, 3.2], [112, 48, 2.4], [48, 58, 2], [96, 26, 2]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#f4dcff" opacity="0.55"/>`).join('');
  // gözler ve gözlük
  const gr = ifade === 'sasirdi' ? 12.5 : 11;
  s += snGoz(S, 62, 66, gr, { iris: '#2a1440' }) + snGoz(S, 98, 66, gr, { iris: '#2a1440' });
  s += `<circle cx="62" cy="66" r="16" fill="#cfefff" fill-opacity="0.14" stroke="#6a3a10" stroke-width="2.6"/><circle cx="98" cy="66" r="16" fill="#cfefff" fill-opacity="0.14" stroke="#6a3a10" stroke-width="2.6"/><path d="M78 64 Q80 60 82 64" stroke="#6a3a10" stroke-width="2.4" fill="none"/>`;
  s += `<path d="M${ifade === 'sasirdi' ? '50 44 Q62 36 72 44' : '50 46 Q62 42 72 46'}" stroke="${k}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="${ifade === 'sasirdi' ? 'M88 44 Q98 36 110 44' : 'M88 46 Q98 42 110 46'}" stroke="${k}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  s += snYanak(46, 86, 7) + snYanak(114, 86, 7);
  // ağız
  if (ifade === 'sasirdi') s += `<ellipse cx="80" cy="92" rx="6" ry="7.5" fill="#7a1f4a" stroke="${k}" stroke-width="2"/>`;
  else if (ifade === 'anlatiyor') s += `<path d="M70 88 Q80 102 90 88 Q80 92 70 88Z" fill="#7a1f4a" stroke="${k}" stroke-width="2" stroke-linejoin="round"/><path d="M74 93 Q80 98 86 93" fill="#ff7aa8"/>`;
  else if (ifade === 'kutluyor') s += `<path d="M66 86 Q80 106 94 86 Q80 92 66 86Z" fill="#7a1f4a" stroke="${k}" stroke-width="2" stroke-linejoin="round"/><path d="M72 93 Q80 101 88 93" fill="#ff7aa8"/>`;
  else s += `<path d="M68 88 Q80 100 92 88" stroke="${k}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  if (ifade === 'kutluyor') s += snIsiltilar([[18, 30, 7], [142, 30, 7], [30, 12, 4.5], [130, 12, 4.5], [80, 6, 4]], '#ffe14a');
  if (ifade === 'sasirdi') s += `<path d="M134 22 q4 -10 10 -2 q4 6 -4 10 l-1 6" stroke="#ffe14a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="139" cy="42" r="2" fill="#ffe14a"/>`;
  return S.svg('0 0 160 160', s);
}

/* ---------------- tuvalde çizim için resim (önbellekli) ---------------- */
const SANAT_RESIM = new Map();
function sanatResim(svg) {
  let im = SANAT_RESIM.get(svg);
  if (im) return im;
  im = new Image(); im.decoding = 'async';
  im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  if (SANAT_RESIM.size > 300) SANAT_RESIM.delete(SANAT_RESIM.keys().next().value);
  SANAT_RESIM.set(svg, im);
  return im;
}
