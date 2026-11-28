/* =====================================================================
   JÖLE (28 Kasım 2026): karolar jöle / slime gibi esner
   · Her karonun bir yay durumu var (k.jel): hareket ettiği yöne doğru uzar (s, açı a), durunca titreyerek oturur;
     düşünce yassılıp seker (q: alttan dikey ezilme). Yay az sönümlü: birkaç kez sallanıp durur.
   · Sürüklenen karo parmağı jöle gibi biraz geriden izler, hızına göre uzar ve hafifçe eğilir; bırakılınca bulunduğu
     yerden yeni hücresine esneyerek akar.
   · Patlarken önce ezilir, sonra kabarcık gibi büyüyüp söner; renkli jöle damlacıkları saçılır.
   · Görsel etki yalnız çizimdedir: hücre, hamle ve kurallar değişmez. Hareketi azalt ayarı (prefers-reduced-motion) açıksa esneme kapalı.
   ===================================================================== */
const JEL = { K: 380, D: 15, uzama: 0.00019, enUzun: 0.3, egim: 0.00009 };
const jelAz = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
function jelDurum(o) { return o.jel || (o.jel = { s: 0, v: 0, a: 0, q: 0, qv: 0, px: null, py: null }); }
// yay: hıza göre uzama hedefi; ezilme yalnız darbeyle
function jelAdim(j, x, y, dt) {
  if (dt <= 0) return;
  if (j.px == null) { j.px = x; j.py = y; }
  const vx = (x - j.px) / dt, vy = (y - j.py) / dt, hiz = Math.hypot(vx, vy);
  j.px = x; j.py = y;
  const hedef = jelAz ? 0 : Math.min(JEL.enUzun, hiz * JEL.uzama);
  if (hiz > 40) j.a = Math.atan2(vy, vx);
  j.v += (JEL.K * (hedef - j.s) - JEL.D * j.v) * dt; j.s += j.v * dt;
  j.qv += (-JEL.K * 1.1 * j.q - JEL.D * j.qv) * dt; j.q += j.qv * dt;
  if (Math.abs(j.s) < 0.002 && Math.abs(j.v) < 0.02) { j.s = 0; j.v = 0; }
  if (Math.abs(j.q) < 0.002 && Math.abs(j.qv) < 0.02) { j.q = 0; j.qv = 0; }
  j.s = clamp(j.s, -0.35, 0.4); j.q = clamp(j.q, -0.35, 0.4);
}
// darbe: + yassılır (düşüş), − uzar (kaldırma)
function jelDarbe(o, g) { if (jelAz) return; const j = jelDurum(o); j.qv += g; }
const jelHareketli = j => !!j && (Math.abs(j.s) + Math.abs(j.v) + Math.abs(j.q) + Math.abs(j.qv) > 0.01);
// tahtadaki karolar (engine.js tahtaTik her karo için çağırır)
function jelKaro(k, dt) { jelAdim(jelDurum(k), k.x, k.y, dt); }
// sürüklenen karo: parmağı yayla izler
function jelSurukleTik(dt) {
  const s = G.surukle; if (!s) return;
  if (s.rx == null) { s.rx = s.x; s.ry = s.y; jelDarbe(s, -7); }
  const f = jelAz ? 1 : Math.min(1, dt * 20);
  s.rx += (s.x - s.rx) * f; s.ry += (s.y - s.ry) * f;
  jelAdim(jelDurum(s), s.rx, s.ry, dt);
}
// jöle dönüşümüyle çizim: (cx, cy) merkez; uzama açı yönünde, ezilme alttan
function karoCizJel(sp, cx, cy, alpha, olcek, j, egim) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  const h = sp.h * olcek, q = j ? j.q : 0;
  ctx.translate(cx, cy + h * q * 0.5);   // alttan ezilme: alt kenar yerinde kalır
  if (egim) ctx.rotate(egim);
  if (j && j.s) { ctx.rotate(j.a); ctx.scale(1 + j.s, 1 - j.s * 0.7); ctx.rotate(-j.a); }
  ctx.scale(olcek * (1 + q * 0.85), olcek * (1 - q));
  ctx.drawImage(sp.c, -sp.w / 2 - sp.g, -sp.h / 2 - sp.g, sp.cw, sp.chh);
  ctx.restore();
}
// patlama: renkli jöle damlacıkları ve yumuşak halka
function jelSicrat(x, y, col, boy) {
  const n = Math.round(clamp(boy / 6, 5, 11));
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.6, v = rnd(140, 340);
    addP({ type: 'damla', x: x + rnd(-boy * 0.2, boy * 0.2), y: y + rnd(-boy * 0.15, boy * 0.15), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.45, 0.8), max: 0.8, col, s: rnd(boy * 0.06, boy * 0.12), gr: 900, drag: 0.97 });
  }
  ring(x, y, hexA(col, 0.7), boy * 0.3, boy * 0.85, 0.35, 4);
}

/* ---------------- DOĞAL SLIME (28 Kasım 2026, kullanıcı isteği) ----------------
   Karolar her karede yeniden çizilen slime topaklarıdır (önbellekli resim değil):
   · Kenar: yuvarlatılmış dörtgenden (süperelips) yola çıkıp yavaşça dalgalanır; esnedikçe (jel) dalga büyür; alt kenar
     yerçekimiyle hafif sarkar. Yarı saydam gövde, koyu kenar, iç parıltı, büyük yumuşak yansıma, iç kabarcıklar
     yavaşça yükselir; bazı topakların altından bir damla sarkıp geri çekilir. Yazı da slime ile birlikte esner.
   · Aynı renk komşular arasında topakların altından akan slime boynu (iki damlanın birleşmesi gibi).
   · Sürüklenen topak eski yerinden parmağa sakız ipliği çeker. */
const SLIME_KONTUR = 22;
let slimeSayac = 0;   // tohum rastgele sayı tüketmez (oyunun rastgele akışı değişmesin)
const slimeTohum = k => k.tohum != null ? k.tohum : (k.tohum = (++slimeSayac * 137.508) % 1000);
const slimeOnbellek = new Map();
function slimeRenk(k) { return k.kilit ? (k.dogru ? '#3fd17a' : '#8f7fa0') : KARO_RENK[Math.max(0, k.ci) % KARO_RENK.length]; }
// yerel koordinatta (merkez 0,0) topağın kenar noktaları
function slimeNoktalar(w, h, t, tohum, ses) {
  const o = [], m = Math.min(w, h), n = 3.4;
  for (let i = 0; i < SLIME_KONTUR; i++) {
    const a = i / SLIME_KONTUR * Math.PI * 2, c = Math.cos(a), si = Math.sin(a);
    let x = w / 2 * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = h / 2 * Math.sign(si) * Math.pow(Math.abs(si), 2 / n);
    const dalga = jelAz ? 0 : 0.028 * Math.sin(3 * a + t * 1.7 + tohum) + 0.018 * Math.sin(5 * a - t * 1.15 + tohum * 1.7) + ses * 0.12 * Math.sin(4 * a + t * 11);
    x *= 1 + dalga; y *= 1 + dalga;
    if (si > 0) y += m * 0.04 * si * si;   // sarkma
    o.push([x, y]);
  }
  return o;
}
function slimeYol(x, p) {   // noktalardan yumuşak kapalı eğri
  const n = p.length; x.beginPath();
  x.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  x.closePath();
}
function slimeGovdeBoyasi(col, w, h, kilit) {
  const key = col + '|' + Math.round(w) + '|' + Math.round(h) + '|' + (kilit ? 1 : 0);
  let g = slimeOnbellek.get(key); if (g) return g;
  if (slimeOnbellek.size > 200) slimeOnbellek.clear();
  const gv = ctx.createRadialGradient(-w * 0.18, -h * 0.24, Math.min(w, h) * 0.05, 0, h * 0.05, Math.max(w, h) * 0.72);
  gv.addColorStop(0, renkKatA(col, 1.6, 0.93)); gv.addColorStop(0.45, renkKatA(col, 1.08, 0.9)); gv.addColorStop(1, renkKatA(col, 0.62, 0.97));
  const ys = ctx.createRadialGradient(-w * 0.2, -h * 0.28, 0, -w * 0.2, -h * 0.28, Math.min(w, h) * 0.42);
  ys.addColorStop(0, 'rgba(255,255,255,' + (kilit ? .3 : .62) + ')'); ys.addColorStop(1, 'rgba(255,255,255,0)');
  g = { gv, ys }; slimeOnbellek.set(key, g); return g;
}
// yazı (yalnız yazı, önbellekli): slime'ın üstünde, onunla birlikte esner
function slimeYaziSprite(text, w, h, col) {
  w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h));
  const key = 'Y|' + text + '|' + col + '|' + w + '|' + h;
  let s = SPR.get(key); if (s) return s;
  if (SPR.size >= SPR_MAX) { let n = 60; for (const [k2, v] of SPR) { SPR.delete(k2); v.c.width = v.c.height = 0; if (--n <= 0) break; } }
  const c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR);
  const x = c.getContext('2d'); x.scale(DPR, DPR);
  const o = karoYaziOlc(text, w, h);
  x.translate(w / 2, h / 2 + 1); if (o.dikey) x.rotate(-Math.PI / 2);
  x.font = `700 ${o.fs}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = Math.max(2, o.fs * .24); x.strokeStyle = renkKat(col, .42); x.strokeText(text, 0, o.fs * .04);
  x.fillStyle = '#ffffff'; x.fillText(text, 0, o.fs * .04);
  s = { c, w, h, g: 0, cw: w, chh: h }; SPR.set(key, s); return s;
}
// bir slime topağı: (cx, cy) merkez, w × h boyut; jel = yay durumu; egim = ek eğim
function slimeCiz(k, cx, cy, w, h, alpha, olcek, jel, egim, t) {
  if (alpha <= 0 || olcek <= 0.02) return;
  const col = slimeRenk(k), tohum = slimeTohum(k), m = Math.min(w, h), ses = jel ? Math.min(1, Math.abs(jel.s) + Math.abs(jel.q) * 1.4) : 0;
  const q = jel ? jel.q : 0;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.translate(cx, cy + h * olcek * q * 0.5);
  if (egim) ctx.rotate(egim);
  if (jel && jel.s) { ctx.rotate(jel.a); ctx.scale(1 + jel.s, 1 - jel.s * 0.7); ctx.rotate(-jel.a); }
  ctx.scale(olcek * (1 + q * 0.85), olcek * (1 - q));
  // gölge
  ctx.save(); ctx.globalAlpha = alpha * 0.28; ctx.fillStyle = '#05121a'; ctx.beginPath(); ctx.ellipse(0, h * 0.5, w * 0.42, h * 0.09, 0, 0, 7); ctx.fill(); ctx.restore();
  const p = slimeNoktalar(w, h, t, tohum, ses), b = slimeGovdeBoyasi(col, w, h, k.kilit);
  // sarkan damla (bazı topaklarda): uzar ve geri çekilir
  if (!k.kilit && tohum % 3 < 1.1 && !jelAz) {
    const dx = (((tohum * 7) % 1) - 0.5) * w * 0.5, uz = h * (0.06 + 0.07 * (0.5 + 0.5 * Math.sin(t * 0.9 + tohum))), r = m * 0.075;
    ctx.fillStyle = b.gv; ctx.beginPath(); ctx.moveTo(dx - r * 1.3, h * 0.46); ctx.quadraticCurveTo(dx - r * 0.6, h * 0.5 + uz * 0.5, dx - r, h * 0.5 + uz);
    ctx.arc(dx, h * 0.5 + uz, r, Math.PI, 0, true); ctx.quadraticCurveTo(dx + r * 0.6, h * 0.5 + uz * 0.5, dx + r * 1.3, h * 0.46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(dx - r * 0.35, h * 0.5 + uz - r * 0.2, r * 0.28, 0, 7); ctx.fill();
  }
  // gövde
  slimeYol(ctx, p); ctx.fillStyle = b.gv; ctx.fill();
  ctx.save(); ctx.clip();
  // iç kabarcıklar: alttan yukarı yavaşça
  if (!jelAz) for (let i = 0; i < 3; i++) {
    const hz = 0.05 + ((tohum * (i + 3)) % 1) * 0.06, f = ((tohum * 0.37 * (i + 1) + t * hz) % 1 + 1) % 1;
    const bx = (((tohum * (i + 1) * 1.31) % 1) - 0.5) * w * 0.7 + Math.sin(t * 1.5 + i + tohum) * m * 0.04, by = h * 0.45 - f * h * 0.95, br = m * (0.035 + 0.025 * ((tohum * (i + 2)) % 1));
    ctx.globalAlpha = alpha * 0.55 * Math.sin(f * Math.PI); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(0.8, m * 0.012);
    ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
  }
  ctx.globalAlpha = alpha;
  // iç kenar ışıltısı ve büyük yumuşak yansıma
  slimeYol(ctx, p); ctx.lineWidth = m * 0.14; ctx.strokeStyle = renkKatA(col, 1.55, k.kilit ? 0.15 : 0.32); ctx.stroke();
  ctx.fillStyle = b.ys; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
  slimeYol(ctx, p); ctx.lineWidth = Math.max(1.2, m * 0.035); ctx.strokeStyle = renkKatA(col, 0.5, 0.75); ctx.stroke();
  // parlak nokta
  ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.ellipse(-w * 0.27, -h * 0.27, m * 0.07, m * 0.045, -0.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(-w * 0.13, -h * 0.33, m * 0.025, 0, 7); ctx.fill();
  // yazı
  const ys = slimeYaziSprite(k.txt, w, h, col); ctx.drawImage(ys.c, -w / 2, -h / 2, w, h);
  ctx.restore();
}
// topağın kenarına çizgi (seçim, hata, ipucu, etkin dizi): aynı dalgalı biçim
function slimeKontur(k, cx, cy, w, h, olcek, t, col, kal, alfa) {
  ctx.save(); ctx.globalAlpha = alfa; ctx.translate(cx, cy); ctx.scale(olcek, olcek);
  slimeYol(ctx, slimeNoktalar(w * 1.04, h * 1.04, t, slimeTohum(k), 0)); ctx.lineWidth = kal; ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.stroke(); ctx.restore();
}
// iki topak arasındaki slime boynu (topaklardan ÖNCE çizilir: üstünü topaklar örter, aradan akan slime görünür)
function slimeBoyun(x1, y1, x2, y2, en, col) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy); if (d < 1) return;
  const nx = -dy / d, ny = dx / d, uc = en / 2, bel = en * 0.32, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  ctx.beginPath(); ctx.moveTo(x1 + nx * uc, y1 + ny * uc); ctx.quadraticCurveTo(mx + nx * bel, my + ny * bel, x2 + nx * uc, y2 + ny * uc);
  ctx.lineTo(x2 - nx * uc, y2 - ny * uc); ctx.quadraticCurveTo(mx - nx * bel, my - ny * bel, x1 - nx * uc, y1 - ny * uc); ctx.closePath();
  const g = ctx.createLinearGradient(mx + nx * uc, my + ny * uc, mx - nx * uc, my - ny * uc);
  g.addColorStop(0, renkKatA(col, 1.4, 0.92)); g.addColorStop(0.5, hexA(col, 0.92)); g.addColorStop(1, renkKatA(col, 0.62, 0.95));
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, en * 0.07); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1 + nx * uc * 0.5, y1 + ny * uc * 0.5); ctx.quadraticCurveTo(mx + nx * bel * 0.5, my + ny * bel * 0.5, x2 + nx * uc * 0.5, y2 + ny * uc * 0.5); ctx.stroke(); ctx.restore();
}
function slimeKopruler(T) {
  const surukK = G.surukle ? G.surukle.k : null;
  const uygun = k => k && k.ci >= 0 && !k.kilit && !k.zincir && !k.sil && k !== surukK && (k.olcek == null || k.olcek > 0.6);
  for (let r = 0; r < T.rows; r++) for (let c = 0; c < T.cols; c++) {
    const k = T.h[r][c]; if (!uygun(k) || (k.span || 1) > 1) continue;
    const kb = karoBoyut(T, k);
    for (const [r2, c2] of [[r, c + 1], [r + 1, c]]) {
      if (r2 >= T.rows || c2 >= T.cols) continue;
      const n = T.h[r2][c2]; if (!uygun(n) || n === k || n.ci !== k.ci || (n.span || 1) > 1) continue;
      const yatay = r2 === r, d = Math.hypot(n.x - k.x, n.y - k.y), hucre = yatay ? T.cw : T.ch;
      if (d > hucre * 1.75) continue;   // fazla uzadı: koptu
      slimeBoyun(k.x, k.y, n.x, n.y, (yatay ? kb.h : kb.w) * 0.68 * clamp(1.4 - d / hucre * 0.4, 0.28, 1), slimeRenk(k));
    }
  }
}
function slimeIplik(ox, oy, x, y, m, col) {
  const d = Math.hypot(x - ox, y - oy); if (d < m * 0.3) return;
  const en = clamp(m * (1 - d / (m * 6)), m * 0.14, m * 0.8);
  ctx.save(); slimeBoyun(ox, oy, x, y, en, col);
  ctx.fillStyle = renkKatA(col, 0.95, 0.92); ctx.beginPath(); ctx.ellipse(ox, oy + m * 0.12, Math.max(en * 0.6, m * 0.16), Math.max(en * 0.35, m * 0.1), 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(ox - m * 0.06, oy + m * 0.06, m * 0.035, 0, 7); ctx.fill();
  ctx.restore();
}

/* ---------------- SLIME TEMASI ----------------
   Oyun ekranında kafe yerine slime kavanozu: koyu turkuaz-mor zemin, büyük yumuşak slime lekeleri (renderBG),
   tahta kenarı parlak yeşil slime, üst kenardan sarkan damlalar (drawTahta), yükselen kabarcıklar (parçacık 'kabarcik'). */
const SLIME_TEMA = { zemin: ['#0b2a33', '#141236'], kenar: '#7dffb0', kenarKoyu: '#1f8f5c', hucre: '#0c2a31', tahta: ['#103a40', '#0a1f2c'] };
function slimeZemin(g) {   // renderBG çağırır (sabit katman)
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, SLIME_TEMA.zemin[0]); gr.addColorStop(1, SLIME_TEMA.zemin[1]);
  g.save(); g.globalAlpha = 0.93; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
  const lekeler = [[0.12, 0.18, '#7dffb0'], [0.88, 0.3, '#ff6fb5'], [0.2, 0.75, '#5fd4ff'], [0.85, 0.85, '#b47dff'], [0.5, 0.05, '#ffd45f']];
  lekeler.forEach(([x, y, c]) => { const r = Math.max(W, H) * 0.32, rg = g.createRadialGradient(W * x, H * y, 0, W * x, H * y, r); rg.addColorStop(0, hexA(c, 0.16)); rg.addColorStop(1, hexA(c, 0)); g.fillStyle = rg; g.fillRect(0, 0, W, H); });
}
function slimeDamlalar(x0, y0, w, t) {   // tahtanın üst kenarından sarkan damlalar
  const n = Math.max(4, Math.round(w / 46));
  ctx.save(); ctx.fillStyle = SLIME_TEMA.kenar;
  for (let i = 0; i < n; i++) {
    const tohum = i * 2.37 + 0.6, x = x0 + (i + 0.5) / n * w + Math.sin(tohum * 3) * 8;
    const uz = 6 + 14 * (0.5 + 0.5 * Math.sin(t * (0.6 + (tohum % 0.5)) + tohum)), r = 3.2 + (tohum % 1.5);
    ctx.beginPath(); ctx.moveTo(x - r * 1.8, y0); ctx.quadraticCurveTo(x - r * 0.7, y0 + uz * 0.5, x - r, y0 + uz); ctx.arc(x, y0 + uz, r, Math.PI, 0, true);
    ctx.quadraticCurveTo(x + r * 0.7, y0 + uz * 0.5, x + r * 1.8, y0); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y0 + uz - r * 0.25, r * 0.3, 0, 7); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
