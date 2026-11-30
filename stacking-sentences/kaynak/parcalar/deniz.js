/* =====================================================================
   SU ALTI TEMASI (29 Kasım 2026, kullanıcının örnek videosu) — yalnız görünüm, oynanış aynı.
   · Arka plan: turkuaz deniz, yukarıdan ışık huzmeleri, kum, mercan resifi (sabit katman: denizZemin);
     yüzen balıklar ve dalgalanan ışık her karede (denizCanli).
   · Karolar: parlak mücevher bloklar (core.js karoSprite) — turkuaz, yeşil, kırmızı, mor, altın; jöle yayı (jole.js) korunur.
   · Tahta: koyu turkuaz cam, açık mavi kenar. Patlama: su sıçraması + parıltı + kabarcık (suSicrat).
   Eski sıvı slime (slimegl.js) ve slime topağı çizimi (jole.js) kullanılmıyor.
   ===================================================================== */
const DENIZ = { kenar: '#c8f6ff', tahta: ['rgba(26,120,160,.62)', 'rgba(6,52,86,.74)'], hucre: 'rgba(3,38,66,.38)', altin: '#f3c24a', altinKoyu: '#8a5a12' };
function mucevherCiz(k, cx, cy, w, h, alpha, olcek, jel, egim) {
  if (alpha <= 0 || olcek <= 0.02) return;
  karoCizJel(karoSprite(k.txt, Math.max(0, k.ci), w, h, karoStil(k)), cx, cy, alpha, olcek, jel, egim);
}
function mucevherKontur(k, cx, cy, w, h, olcek, col, kal, alfa) {
  ctx.save(); ctx.globalAlpha = alfa; ctx.translate(cx, cy); ctx.scale(olcek, olcek);
  rr(ctx, -w / 2 - 1.5, -h / 2 - 1.5, w + 3, h + 3, Math.min(w, h) * 0.26); ctx.lineWidth = kal; ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.stroke(); ctx.restore();
}
// patlama: açık mavi su damlaları + karonun renginde birkaç damla + beyaz parıltı yıldızı + kabarcıklar
function suSicrat(x, y, col, boy) {
  const n = Math.round(clamp(boy / 5, 6, 13));
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.8, v = rnd(160, 380);
    addP({ type: 'damla', x: x + rnd(-boy * 0.2, boy * 0.2), y: y + rnd(-boy * 0.15, boy * 0.15), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.45, 0.8), max: 0.8, col: i % 3 ? '#bdf3ff' : col, s: rnd(boy * 0.05, boy * 0.1), gr: 900, drag: 0.97 });
  }
  sparkBurst(x, y, '#ffffff', 8, 240, 0.4, 'streak', 0);
  for (let i = 0; i < 4; i++) addP({ type: 'kabarcik', x: x + rnd(-boy * 0.3, boy * 0.3), y: y + rnd(-boy * 0.2, boy * 0.2), vx: rnd(-14, 14), vy: rnd(-90, -50), life: rnd(0.9, 1.5), max: 1.5, col: '#fff', s: rnd(0.6, 1.4), gr: 0, drag: 0.99 });
  ring(x, y, 'rgba(220,250,255,.75)', boy * 0.3, boy * 0.9, 0.35, 3);
}
function denizZemin(g) {   // renderBG çağırır (sabit katman)
  if (DENIZ_RESIM.zemin) { resimKapla(g, DENIZ_RESIM.zemin, 0, 0, W, H); return; }   // videodan çıkarılan arka plan
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#6fdcec'); gr.addColorStop(0.35, '#22a6cc'); gr.addColorStop(0.75, '#0f78a6'); gr.addColorStop(1, '#0a5b84');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // ışık huzmeleri (yüzeyden aşağı)
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x0 = W * (0.05 + i * 0.15), gen = W * (0.04 + (i % 3) * 0.025), uz = H * (0.55 + (i % 2) * 0.2), kay = W * 0.18;
    const lg = g.createLinearGradient(0, 0, 0, uz); lg.addColorStop(0, 'rgba(255,255,255,.2)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + gen, 0); g.lineTo(x0 + gen * 2.2 + kay, uz); g.lineTo(x0 + kay, uz); g.closePath(); g.fill();
  }
  const ys = g.createRadialGradient(W * 0.5, -H * 0.05, 0, W * 0.5, -H * 0.05, H * 0.45); ys.addColorStop(0, 'rgba(255,255,240,.35)'); ys.addColorStop(1, 'rgba(255,255,240,0)');
  g.fillStyle = ys; g.fillRect(0, 0, W, H * 0.5); g.restore();
  // kum
  const ky = H * 0.9;
  g.save(); g.beginPath(); g.moveTo(0, ky); for (let x = 0; x <= W; x += 20) g.lineTo(x, ky + Math.sin(x * 0.02) * 6); g.lineTo(W, H); g.lineTo(0, H); g.closePath();
  const kg = g.createLinearGradient(0, ky, 0, H); kg.addColorStop(0, '#e9d3a0'); kg.addColorStop(1, '#b99560'); g.fillStyle = kg; g.fill(); g.restore();
  // mercan resifi: iki yanda yoğun, ortada seyrek (tahtanın arkası sade kalsın)
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const MRC = ['#ff6f7d', '#ff9a4a', '#c86bff', '#ff5fa8', '#ffd04a', '#5fd4c8'];
  const dal = (x, y, boy, aci, kal, col, d) => {   // dallanan mercan
    const x2 = x + Math.cos(aci) * boy, y2 = y + Math.sin(aci) * boy;
    g.strokeStyle = col; g.lineWidth = kal; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    if (d > 0) { dal(x2, y2, boy * 0.72, aci - 0.45 - r() * 0.2, kal * 0.75, col, d - 1); dal(x2, y2, boy * 0.72, aci + 0.45 + r() * 0.2, kal * 0.75, col, d - 1); }
  };
  const resif = (x0, x1, yog) => {
    for (let i = 0; i < yog; i++) {
      const x = x0 + r() * (x1 - x0), y = ky + 4 + r() * 10, col = MRC[(r() * MRC.length) | 0], m = Math.min(W, H) * (0.05 + r() * 0.05), tur = r();
      g.save();
      if (tur < 0.4) dal(x, y, m, -Math.PI / 2 + (r() - 0.5) * 0.5, m * 0.22, col, 3);
      else if (tur < 0.7) {   // beyin mercanı
        g.fillStyle = col; g.beginPath(); g.ellipse(x, y, m * 0.8, m * 0.6, 0, Math.PI, 0); g.fill();
        g.strokeStyle = renkKat(col, 0.7); g.lineWidth = 1.5; for (let j = 1; j < 4; j++) { g.beginPath(); g.ellipse(x, y, m * 0.8 * j / 4, m * 0.6 * j / 4, 0, Math.PI, 0); g.stroke(); }
      } else {   // yelpaze mercan
        g.globalAlpha = 0.85; g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.arc(x, y, m * 1.1, -Math.PI * 0.85, -Math.PI * 0.15); g.closePath(); g.fill();
        g.strokeStyle = renkKat(col, 0.65); g.lineWidth = 1; for (let j = 0; j < 7; j++) { const a = -Math.PI * 0.85 + j * Math.PI * 0.7 / 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * m * 1.1, y + Math.sin(a) * m * 1.1); g.stroke(); }
      }
      g.restore();
    }
    for (let i = 0; i < yog / 2; i++) {   // yosun
      const x = x0 + r() * (x1 - x0), boy = Math.min(W, H) * (0.08 + r() * 0.1);
      g.strokeStyle = r() < 0.5 ? '#2fae6a' : '#46c97f'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, ky + 10);
      g.bezierCurveTo(x + 10, ky - boy * 0.3, x - 10, ky - boy * 0.6, x + 4, ky - boy); g.stroke();
    }
  };
  resif(-10, W * 0.3, 9); resif(W * 0.7, W + 10, 9); resif(W * 0.3, W * 0.7, 3);
  // tabanda hafif karartı (alt düğmeler okunsun)
  const ak = g.createLinearGradient(0, H * 0.8, 0, H); ak.addColorStop(0, 'rgba(4,40,70,0)'); ak.addColorStop(1, 'rgba(4,40,70,.35)'); g.fillStyle = ak; g.fillRect(0, H * 0.8, W, H * 0.2);
}
// yüzen balıklar (tahtanın arkasında): yalnız G.t'ye bağlı, rastgele sayı tüketmez
const DENIZ_BALIK = [[0.22, 34, 0, '#ffd23f', 1], [0.48, 22, 0.4, '#ff8a3d', -1], [0.66, 28, 0.7, '#ffd23f', 1], [0.83, 18, 0.15, '#7fe0ff', -1]];
function denizCanli(t) {
  if (jelAz) return;
  const m = Math.min(W, H);
  for (const [yo, hiz, faz, col, yon] of DENIZ_BALIK) {
    const boy = m * 0.045, yol = W + boy * 6, f = ((t * hiz / yol + faz) % 1 + 1) % 1;
    const x = yon > 0 ? -boy * 3 + f * yol : W + boy * 3 - f * yol, y = H * yo + Math.sin(t * 1.3 + faz * 9) * boy * 0.5;
    ctx.save(); ctx.globalAlpha = 0.75; ctx.translate(x, y); ctx.scale(yon, 1);
    const ku = Math.sin(t * 9 + faz * 5) * 0.25;
    ctx.fillStyle = renkKat(col, 0.8); ctx.beginPath(); ctx.moveTo(-boy * 0.9, 0); ctx.lineTo(-boy * 1.6, -boy * (0.55 + ku)); ctx.lineTo(-boy * 1.6, boy * (0.55 - ku)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, boy, boy * 0.62, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(20,20,30,.75)'; for (const sx of [-0.45, 0.05]) ctx.fillRect(boy * sx, -boy, boy * 0.18, boy * 2); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(boy * 0.55, -boy * 0.12, boy * 0.14, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(boy * 0.58, -boy * 0.12, boy * 0.07, 0, 7); ctx.fill();
    ctx.restore();
  }
}

/* ---- Videodaki görseller (deniz-gorsel.js: arka plan, inci istiridye, alt panel) ---- */
const DENIZ_RESIM = {};
(function () {
  if (typeof DENIZ_IMG === 'undefined') return;
  for (const ad in DENIZ_IMG) {
    const im = new Image(); im.onload = () => { DENIZ_RESIM[ad] = im; if (ad === 'zemin' && L.in) renderBG(); };
    im.src = DENIZ_IMG[ad];
  }
  try {
    const rs = document.documentElement.style;
    rs.setProperty('--zemin', `url("${DENIZ_IMG.zemin}")`); rs.setProperty('--altpanel', `url("${DENIZ_IMG.altpanel}")`);
  } catch (e) { }
})();
function resimKapla(g, im, x, y, w, h) {   // object-fit: cover
  const s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
  g.drawImage(im, x + (w - iw) / 2, y + (h - ih) * 0.35, iw, ih);
}
// Dikey ekranda Türkçe kutusu inci istiridyenin içinde: istiridye genişliği ekrana göre, yazı alanı istiridyenin iç bölgesi
const KABUK_IC = { x: 0.15, y: 0.22, w: 0.70, h: 0.45 };
const kabukVar = () => !L.land;
function kabukGenislik() { const I = L.in; return Math.min(I.w - 8, (W - 14) * KABUK_IC.w); }
function kabukGeo(ph, tavan) {   // ph: yazının istediği yükseklik → istiridye ve yazı alanı · tavan: en çok yükseklik (tahtaya yer kalsın)
  const I = L.in, yw = kabukGenislik(), sw = yw / KABUK_IC.w;
  const enAz = sw * (H < 700 ? 0.5 : 0.58), enCok = sw * 0.86;
  let sh = clamp((ph + 6) / KABUK_IC.h, enAz, enCok); if (tavan != null) sh = Math.min(sh, tavan);   // +6: yazıya küçük pay
  const sx = W / 2 - sw / 2, sy = I.y - 6;
  // kısa ekran (telefonda tarayıcı çubukları açık): istiridye sığmıyorsa düz krem kutu, tam genişlik
  if (sh < sw * 0.45) { const h = Math.max(L.stripH * 1.6, Math.min(sh, ph));   /* düz kutu yazı kadar; kalan yer tahtanın */ return { duz: true, sx: I.x + 4, sy: I.y + 2, sw: I.w - 8, sh: h, A: { x: I.x + 4, y: I.y + 2, w: I.w - 8, h } }; }
  return { sx, sy, sw, sh, A: { x: sx + sw * KABUK_IC.x, y: sy + sh * KABUK_IC.y, w: yw, h: sh * KABUK_IC.h } };
}
function kabukCiz(geo, t) {
  const im = DENIZ_RESIM.kabuk, { sx, sy, sw, sh } = geo;
  ctx.save(); ctx.shadowColor = 'rgba(0,40,70,.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  if (im) ctx.drawImage(im, sx, sy, sw, sh);
  else { rr(ctx, sx + sw * 0.04, sy + sh * 0.08, sw * 0.92, sh * 0.8, sh * 0.25); ctx.fillStyle = '#f4e6dc'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#d4a845'; ctx.stroke(); }
  ctx.restore();
  // iki yanda baloncuk (videodaki gibi): istiridyenin alt köşelerinde, tahtaya taşmaz
  const r = Math.min(sw * 0.115, sh * 0.26), yb = sy + sh - r - 2, kx = Math.max(sx + r * 0.7, r + 3);
  denizBaloncuk(kx, yb, r, [tt('İNGİLİZCEYİ'), tt('KEŞFET!') + ' 🧭'], -0.18, t);
  denizBaloncuk(W - kx, yb, r, [tt('HİKÂYELER'), tt('SENİ BEKLİYOR!'), '📖'], 0.18, t + 1.7);
}
function denizBaloncuk(x, y, r, satirlar, aci, t) {
  y += Math.sin(t * 1.6) * 2;
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.55, 'rgba(190,240,255,.28)'); g.addColorStop(1, 'rgba(160,225,255,.45)');
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(x - r * 0.5, y - r * 0.55, r * 0.16, r * 0.08, -0.7, 0, 7); ctx.fill();
  ctx.translate(x, y); ctx.rotate(aci); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let f = Math.round(r * 0.3); ctx.font = `700 ${f}px ${FONT}`;
  const en = Math.max(...satirlar.map(s => ctx.measureText(s).width)); if (en > r * 1.7) f = Math.floor(f * r * 1.7 / en);
  ctx.font = `700 ${f}px ${FONT}`;
  satirlar.forEach((s, i) => kenarliYaz(ctx, s, 0, (i - (satirlar.length - 1) / 2) * f * 1.1, '#ffffff', 'rgba(10,60,110,.9)', Math.max(2, f * 0.22)));
  ctx.restore();
}
// sol gösterge (videodaki gibi): altın çerçeveli kahverengi tüp, üstte cam küre, altta sayı halkası; dolum = hata göstergesi
function denizGosterge(t) {
  const Gg = L.gauge; if (!Gg || !Gg.h) return;
  const x = Gg.x, w = Gg.w, top = Gg.y, h = Gg.h, cx = x + w / 2;
  ctx.save();
  rr(ctx, x - 3, top - 3, w + 6, h + 6, (w + 6) / 2); ctx.fillStyle = '#5a3414'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#e9b84a'; ctx.stroke();
  rr(ctx, x, top, w, h, w / 2); ctx.fillStyle = '#3a2008'; ctx.fill();
  const r = G.gaugeShown, fh = h * r;
  if (fh > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#d98a10'); g.addColorStop(0.45, r < 0.78 ? '#ffe27a' : '#ff8a6a'); g.addColorStop(1, '#c97a08');
    rr(ctx, x, top + h - fh, w, fh, w / 2); ctx.fillStyle = g; ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x + w * 0.22, top + 4, w * 0.16, h - 8);
  // cam küre (üst) ve dolumun ucunda küçük küre
  const kure = (ky, kr) => {
    const g = ctx.createRadialGradient(cx - kr * 0.35, ky - kr * 0.35, kr * 0.1, cx, ky, kr);
    g.addColorStop(0, '#e8fdff'); g.addColorStop(0.45, '#5fd8f0'); g.addColorStop(1, '#147a9e');
    ctx.beginPath(); ctx.arc(cx, ky, kr, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#e9b84a'; ctx.stroke();
  };
  kure(top - 6, w * 0.95);
  if (fh > 2) kure(top + h - fh, w * 0.62);
  // sayı halkası (alt): kalan süre, süre yoksa yapılan hata
  const R = G.R, n = R && R.sure ? Math.max(0, Math.ceil(R.sureKalan)) : Math.round(G.hata || 0);
  const hr = w * 1.25, hy = top + h + hr - 2;
  ctx.beginPath(); ctx.arc(cx, hy, hr, 0, 7); ctx.fillStyle = '#4a2a10'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#e9b84a'; ctx.stroke();
  ctx.font = `700 ${Math.round(hr * (String(n).length > 2 ? 0.8 : 1))}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff3d6'; ctx.fillText(String(n), cx, hy + 1);
  ctx.restore();
}
