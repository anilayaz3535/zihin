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
