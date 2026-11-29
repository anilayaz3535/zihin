/* =====================================================================
   AKIŞ MODU (29 Kasım 2026, oyuncu geri bildirimi: "zor", "akış daha akıcı olmalı")
   Sürüklemek ve aramak yok: baloncuk tahtasındaki kelimelere SIRAYLA DOKUN, kelime uçarak cümle çubuğuna yerleşir.
   · Bölüm = 5 cümle (~1 dk). Yönerge okunmaz; Türkçe cümle okunurken dokunmaya başlanabilir; cümle bitince İngilizcesi
     okunur ve sıradaki cümle hemen gelir.
   · Bağışlayıcı: yanlış dokunuş yalnız titrer (kombo biter); aynı cümlede 2 yanlışta sıradaki kelime parlar; 💡 ipucu her zaman.
     Süre, can, hata göstergesi yok.
   · Tuzak kelime az: A1 1 · A2 1 · B1 2 · B2+ 3 (cümlenin kendi yanlış seçeneklerinden: am yerine is…).
   · Cümleler oyuncunun Kariyer'deki sıradaki bölümünden (seviyesi hak ettiği seviye); kısa cümleler önce.
   · XP, seri, rozet, günlük hedef olaylardan sayılır (bolumBasladi / cumleTamam / bolumBitti, mod 'akis').
     Kariyer yıldızlarına ve kilitlerine dokunmaz (seviye sınavla hak edilir).
   · İngilizce cümle Türkçenin altında görünür (Kariyer'deki göster / gizle seçimi geçerli).
   ===================================================================== */
const AKIS_CUMLE = 5, AKIS_TUZAK = [1, 1, 2, 3, 3, 3], AKIS_UZUN = [7, 8, 10, 12, 13, 14];
let AK = null, akEl = null;
const akSeviye = () => { const l = SEVIYE[kayit.sonLvl] && seviyeHak(kayit.sonLvl) ? kayit.sonLvl : sonAcikSeviye(); return SEVIYELER.indexOf(l) >= 0 ? l : 'A1'; };
function akisCumleler(lvl) {
  const li = clamp(SEVIYELER.indexOf(lvl), 0, 5), r = siradakiBolum('cumle', lvl) || seviyeRakipleri(lvl).find(cumleliMi);
  // sıradaki bölümün ve aynı seviyedeki açık bölümlerin cümleleri (sınav bölümleri hariç); kısa cümleler önce
  const kaynak = [r].concat(seviyeRakipleri(lvl).filter(x => x !== r && rakipAcikMi(x))).filter(x => x && cumleliMi(x) && !x.usta);
  const havuz = [];
  kaynak.forEach(x => cumleler(x.id).forEach(s => { if (s.w.length >= 3 && s.w.length <= AKIS_UZUN[li]) havuz.push(s); }));
  const son = new Set(kayit.akisSon || []), sec = [];
  karistir(havuz.filter(s => !son.has(s.en))).concat(karistir(havuz.filter(s => son.has(s.en)))).forEach(s => { if (sec.length < AKIS_CUMLE && !sec.some(x => x.en === s.en)) sec.push(s); });
  sec.sort((a, b) => a.w.length - b.w.length);   // ısınarak başla
  return { r, liste: sec, li };
}
function akisBaslat() {
  sesAc(); akisKapat(); strKapat(); if (G.state !== 'menu') demo();
  D = null; Konus.sus(); Ses.muzik('duello');
  const lvl = akSeviye(), c = akisCumleler(lvl);
  if (!c.liste.length) { not(tt('Bu seviyede cümle bulunamadı.')); return; }
  AK = { lvl, li: c.li, r: c.r, liste: c.liste, i: -1, puan: 0, kombo: 0, enKombo: 0, hata: 0, kusursuz: 0, patlayan: 0, enZincir: 0, super: 0, sayac: 0, g: [], xp0: kayit.xp, t0: Date.now(), bitti: false };
  ekranlariKapat();
  akEl = document.createElement('div'); akEl.id = 'akis'; document.body.appendChild(akEl); document.body.classList.add('akista');
  akEl.innerHTML = `<div class="ak-deniz" aria-hidden="true"><i class="isik"></i><i class="kum"></i><i class="yosun y1"></i><i class="yosun y2"></i><i class="yosun y3"></i><i class="yosun y4"></i>
      <span class="mercan">🪸</span><span class="mercan m2">🐚</span><span class="bal b1">🐠</span><span class="bal b2">🐟</span><span class="bal b3">🐢</span>
      ${[8, 22, 37, 55, 71, 88].map((x, i) => `<i class="kab" style="left:${x}%;animation-delay:${-i * 1.3}s;animation-duration:${6 + (i % 3)}s"></i>`).join('')}</div>
    <div class="ak-ust"><button class="ak-x" id="ak-x" aria-label="${tt('Çık')}">✕</button><b>🐠 ${tt('AKIŞ')} · ${lvl}</b>
      <span class="ak-noktalar" id="ak-noktalar">${'<i></i>'.repeat(AKIS_CUMLE)}</span><span class="ak-puan" id="ak-puan">0</span></div>
    <div class="ak-tr" id="ak-tr" role="button"></div>
    <div class="ak-cubuk" id="ak-cubuk"></div>
    <div class="ak-tahta" id="ak-tahta"></div>
    <div class="ak-alt"><span class="ak-kombo" id="ak-kombo"></span><button class="ak-ipucu" id="ak-ipucu">💡 ${tt('İpucu')}</button></div>
    <div class="ak-panel" id="ak-panel"></div>`;
  $('#ak-x').onclick = () => { Ses.cal('tik', { ses: 0.4 }); akisCik(); };
  $('#ak-ipucu').onclick = () => { sesAc(); akisIpucu(true); };
  $('#ak-tr').onclick = () => { sesAc(); const s = AK && AK.liste[AK.i]; if (s) Konus.tr(s.tr.replace(/;/g, ','), { zorla: true }); };
  Olay.yay('bolumBasladi', { mod: 'akis', r: 'akis:' + (c.r ? c.r.id : lvl), lvl, devam: false, goster: !!kayit.ayar.ingCumle });
  Olcum.olay('akis_basladi', { lvl });
  akisSiradaki();
}
/* ---- Baloncuk tahtası: kelimeler slime baloncuk; doğru kelimeye dokununca ona değen aynı renk baloncuklar onunla patlar,
   boşluğa yukarıdan yenileri düşer, düşüşte 3+ aynı renk değerse zincirleme patlar (×2, ×3…). Cümlenin gereken kelimeleri
   ASLA patlamaz (yalnız tuzak 'z' ve dolgu 'd' baloncuklar) → patlama cümleyi bozamaz, patladıkça tahta sadeleşir.
   Su altı teması: kelimeler parlak mücevher blok; patlayan blok su sıçratıp hava kabarcığına dönüşür.
   Her 5 doğru dokunuşta süper kabarcık (gökkuşağı yanardöner hava kabarcığı): tüm tuzakları ve en kalabalık rengin dolgularını patlatır. ---- */
const AK_SUT0 = 5, AK_RENK = 4, AK_ZINCIR_TAVAN = 3, AK_RENKLER = ['#22b4d4', '#2fb45c', '#e8473c', '#9a4fe0'];   // su altı mücevher renkleri (deniz.js ile aynı)
const akBekle = ms => new Promise(r => setTimeout(r, window.__akHizli ? 0 : ms));
const akHucre = (M, r, c) => M.g.find(x => x.r === r && x.c === c);
const akPatlar = x => x.tip === 'z' || x.tip === 'd';
function akKomsu(M, x) { return M.g.filter(y => Math.abs(y.r - x.r) + Math.abs(y.c - x.c) === 1); }
function akGrup(M, x, kosul) {   // x'ten başlayıp kosul'u sağlayan aynı renk komşulara yayılır
  const g = [x], gor = new Set([x]);
  for (let i = 0; i < g.length; i++) akKomsu(M, g[i]).forEach(y => { if (!gor.has(y) && y.renk === x.renk && kosul(y)) { gor.add(y); g.push(y); } });
  return g;
}
function akGuvenliRenk(M, r, c) {   // komşusunda olmayan renk (zincir tavanında yeni baloncuklar için)
  const yasak = new Set([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].map(([a, b]) => akHucre(M, a, b)).filter(Boolean).map(y => y.renk));
  const ok = [...Array(AK_RENK).keys()].filter(k => !yasak.has(k)); return ok.length ? ok[(Math.random() * ok.length) | 0] : (Math.random() * AK_RENK) | 0;
}
function akYeni(M, tip, t, r, c, renk) { const x = { id: ++M.sayac, tip, t: t || '', r, c, renk: renk == null ? (Math.random() * AK_RENK) | 0 : renk, el: null }; M.g.push(x); return x; }
function akBoyut(t) { const n = t.length; return n <= 3 ? 18 : n <= 5 ? 16 : n <= 7 ? 14 : n <= 9 ? 12.5 : 11; }   // bloğa tek satır sığsın (sığmazsa akCiz küçültür)
function akCiz(M, x, dusus) {   // baloncuğu oluşturur ya da yerini günceller (top geçişi = düşüş)
  const tb = $('#ak-tahta'); if (!tb) return;
  if (!x.el) {
    const b = document.createElement('button'); b.className = 'ak-b ' + x.tip; b.setAttribute('lang', 'en'); b.dataset.id = x.id;
    b.innerHTML = x.tip === 's' ? '<span></span>' : `<span style="font-size:${akBoyut(x.t)}px">${esc(x.t)}</span>`;
    b.style.setProperty('--r', AK_RENKLER[x.renk]); b.style.setProperty('--x', x.c); b.style.setProperty('--y', dusus == null ? x.r : dusus);
    b.onclick = () => akisDokun(x); tb.appendChild(b); x.el = b;
    const sp = b.firstChild; for (let f = akBoyut(x.t); x.tip !== 's' && f > 8 && sp.scrollWidth > sp.clientWidth + 1; f -= 0.5) sp.style.fontSize = f + 'px';
    if (dusus != null) { void b.offsetWidth; }
  }
  x.el.style.setProperty('--x', x.c); x.el.style.setProperty('--y', x.r);
}
function akTahtaKur(M) {
  const s = M.s, tuzak = [];
  s.w.forEach(o => [o[1], o[2]].forEach(t => { if (t && M.need.indexOf(t) < 0 && tuzak.indexOf(t) < 0) tuzak.push(t); }));
  const kel = M.need.map(t => ['k', t]).concat(karistir(tuzak).slice(0, AKIS_TUZAK[M.li]).map(t => ['z', t]));
  M.sut = kel.some(([, t]) => t.length >= 9) ? 4 : AK_SUT0;   // uzun kelimede balıklar geniş olsun
  M.satir = Math.max(4, Math.ceil((kel.length + 4) / M.sut)); M.g = [];
  const hucreler = karistir([...Array(M.satir * M.sut).keys()]);
  kel.forEach(([tip, t], i) => akYeni(M, tip, t, (hucreler[i] / M.sut) | 0, hucreler[i] % M.sut));
  hucreler.slice(kel.length).forEach(h => akYeni(M, 'd', '', (h / M.sut) | 0, h % M.sut));
  // başlangıçta kendiliğinden patlayacak (3+ aynı renk dolgu/tuzak) küme olmasın
  for (let tur = 0; tur < 30; tur++) {
    const kume = M.g.filter(akPatlar).map(x => akGrup(M, x, akPatlar)).find(g => g.length >= 3); if (!kume) break;
    kume[1].renk = akGuvenliRenk(M, kume[1].r, kume[1].c);
  }
  const tb = $('#ak-tahta'); tb.innerHTML = ''; tb.style.setProperty('--sat', M.satir); tb.style.setProperty('--sut', M.sut);
  M.g.slice().sort((a, b) => b.r - a.r).forEach((x, i) => akCiz(M, x, x.r - M.satir - 1));
}
function akisSiradaki() {
  const M = AK; if (!M) return;
  M.i++;
  if (M.i >= M.liste.length) { akisBitti(); return; }
  const s = M.liste[M.i];
  M.s = s; M.need = s.w.map(o => o[0]); M.k = 0; M.cHata = 0; M.yardim = false; M.mesgul = false;
  const goster = !!kayit.ayar.ingCumle;
  $('#ak-tr').innerHTML = `<small>${tt('Bu cümleyi kur')} 🔊</small><b>“${esc(s.tr)}”</b>${goster ? `<em lang="en">${esc(s.en)}</em>` : ''}`;
  $('#ak-cubuk').innerHTML = M.need.map((t, j) => `<span class="ak-yuva${j === 0 ? ' sira' : ''}" data-j="${j}"></span>`).join('');
  akTahtaKur(M);
  $('#ak-noktalar').querySelectorAll('i').forEach((e, j) => { e.className = j < M.i ? 'tamam' : j === M.i ? 'simdi' : ''; });
  Konus.tr(s.tr.replace(/;/g, ','));   // beklemeden: okunurken dokunulabilir
}
const akNorm = t => String(t).toLocaleLowerCase('en');
function akPuan(M, n, x, y, renk) {
  M.puan += n; $('#ak-puan').textContent = M.puan;
  if (x == null) return;
  const e = document.createElement('div'); e.className = 'ak-arti'; e.textContent = '+' + n; e.style.left = x + 'px'; e.style.top = y + 'px';
  if (renk) e.style.color = renk; document.body.appendChild(e); setTimeout(() => e.remove(), 800);
}
function akDamla(x, y, renk, n) {
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'ak-damla'; const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 60;
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.background = renk;
    d.style.setProperty('--dx', Math.cos(a) * v * 0.6 + 'px'); d.style.setProperty('--dy', -(30 + Math.random() * 70) + 'px');   // hava kabarcığı: yukarı
    document.body.appendChild(d); setTimeout(() => d.remove(), 800);
  }
}
const akMerkez = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
async function akPatlat(M, liste, zincir) {   // baloncukları patlatır, puan verir, düşürür
  if (!liste.length) return;
  const kat = Math.min(zincir, 6);
  liste.forEach((x, i) => {
    if (x.el) { const [cx, cy] = akMerkez(x.el); akDamla(cx, cy, AK_RENKLER[x.renk], 5); x.el.classList.add('pat'); const el = x.el; setTimeout(() => el.remove(), 200); }
  });
  const [cx, cy] = liste[0].el ? akMerkez(liste[0].el) : [null, null];
  M.patlayan += liste.length; akPuan(M, 5 * liste.length * kat, cx, cy);
  Ses.cal('pop', { ses: 0.5 + Math.min(0.4, liste.length * 0.06), hiz: 1 + (zincir - 1) * 0.12 }); Yerel.titret('hafif');
  if (zincir >= 2) akYazi(tt('ZİNCİR ×{n}!', { n: zincir }), cy);
  M.g = M.g.filter(x => liste.indexOf(x) < 0);
  await akBekle(170);
  if (AK !== M) return;
  await akDus(M, zincir);
}
async function akZincir(M, zincir) {   // düşüşten sonra 3+ aynı renk dolgu/tuzak kümeleri kendiliğinden patlar
  for (; AK === M; zincir++) {
    const gor = new Set(), pat = [];
    M.g.filter(akPatlar).forEach(x => { if (gor.has(x)) return; const g = akGrup(M, x, akPatlar); g.forEach(y => gor.add(y)); if (g.length >= 3) pat.push(...g); });
    if (!pat.length) break;
    M.enZincir = Math.max(M.enZincir, zincir);
    await akPatlat(M, pat, zincir);
  }
}
function akYazi(metin, y) {
  const t = $('#ak-tahta'); if (!t) return; const r = t.getBoundingClientRect();
  const e = document.createElement('div'); e.className = 'ak-yazi'; e.textContent = metin;
  e.style.left = (r.left + r.width / 2) + 'px'; e.style.top = (y == null ? r.top + r.height / 2 : y) + 'px';
  document.body.appendChild(e); setTimeout(() => e.remove(), 900);
}
async function akisDokun(x) {
  const M = AK; if (!M || M.bitti || M.mesgul || M.k >= M.need.length || M.g.indexOf(x) < 0) return;
  sesAc();
  if (x.tip === 'd') { x.el.classList.remove('tit'); void x.el.offsetWidth; x.el.classList.add('tit'); Ses.cal('tik', { ses: 0.3 }); return; }
  if (x.tip === 's') { M.mesgul = true; await akSuper(M, x); if (AK === M) M.mesgul = false; return; }
  if (x.tip !== 'k' || akNorm(x.t) !== akNorm(M.need[M.k])) {   // yanlış: titrer, kombo biter; 2 yanlışta sıradaki parlar
    M.hata++; M.cHata++; if (M.kombo >= 3) Olay.yay('komboBitti', { n: M.kombo }); M.kombo = 0; akisKombo();
    x.el.classList.remove('yanlis'); void x.el.offsetWidth; x.el.classList.add('yanlis');
    Ses.cal('geri', { ses: 0.45 }); Yerel.titret('hafif');
    Olay.yay('hata', { tip: 'akis', kelime: x.t, mesaj: '', kural: '' });
    if (M.cHata >= 2) akisIpucu(false);
    return;
  }
  // doğru: kelime uçarak yuvasına; ona değen aynı renk tuzak/dolgu baloncuklar onunla patlar
  M.mesgul = true;
  const j = M.k, yuva = $('#ak-cubuk').querySelector(`.ak-yuva[data-j="${j}"]`), b = x.el, a = b.getBoundingClientRect(), y = yuva.getBoundingClientRect();
  const kume = akGrup(M, x, akPatlar).slice(1);
  const uc = b.cloneNode(true); uc.className = 'ak-b k ucan'; uc.onclick = null;
  Object.assign(uc.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
  document.body.appendChild(uc); b.remove(); x.el = null;
  requestAnimationFrame(() => { uc.style.transform = `translate(${y.left + y.width / 2 - (a.left + a.width / 2)}px, ${y.top + y.height / 2 - (a.top + a.height / 2)}px) scale(${Math.min(1, y.height / a.height)})`; });
  M.k++; M.kombo++; M.enKombo = Math.max(M.enKombo, M.kombo);
  akPuan(M, Math.round(10 * (1 + Math.min(M.kombo, 20) * 0.1)));
  Ses.nota(Math.min(9, j + 2), 0.4);
  Olay.yay('dogruHamle', { tip: 'akis', kelime: M.need[j] }); if (M.kombo >= 2) Olay.yay('kombo', { n: M.kombo });
  akisKombo();
  setTimeout(() => {
    uc.remove();
    yuva.textContent = M.need[j]; yuva.classList.add('dolu'); yuva.classList.remove('sira'); yuva.style.setProperty('--r', AK_RENKLER[x.renk]);
    const sy = $('#ak-cubuk').querySelector(`.ak-yuva[data-j="${M.k}"]`); if (sy) sy.classList.add('sira');
  }, 260);
  M.g = M.g.filter(z => z !== x);
  if (kume.length) await akPatlat(M, kume, 1); else await akDus(M, 1);   // kelimenin yeri her durumda dolar
  await akZincir(M, 2);
  if (AK !== M) return;
  if (M.kombo > 0 && M.kombo % 5 === 0 && M.k < M.need.length) akSuperVer(M);
  M.mesgul = false;
  if (M.k >= M.need.length) akisCumleBitti();
}
async function akDus(M, zincir) {   // yerçekimi: sütunlarda aşağı kaydır, boşluğa üstten yeni dolgu baloncuk düşür
  for (let c = 0; c < M.sut; c++) {
    const sut = M.g.filter(x => x.c === c).sort((a, b) => b.r - a.r);
    sut.forEach((x, i) => { x.r = M.satir - 1 - i; });
    const eksik = M.satir - sut.length;
    for (let k = 0; k < eksik; k++) {
      const r = eksik - 1 - k, y = akYeni(M, 'd', '', r, c);
      if (zincir >= AK_ZINCIR_TAVAN) y.renk = akGuvenliRenk(M, r, c);   // sonsuz zincir olmasın
      akCiz(M, y, r - eksik - 1);
    }
    sut.forEach(x => akCiz(M, x));
  }
  await akBekle(250);
}
function akSuperVer(M) {
  const d = M.g.filter(x => x.tip === 'd'); if (!d.length) return;
  const x = d[(Math.random() * d.length) | 0]; x.tip = 's'; if (x.el) { x.el.remove(); x.el = null; } akCiz(M, x);
  Ses.cal('yukselis', { ses: 0.45 }); akYazi(tt('SÜPER KABARCIK!'));
}
async function akSuper(M, x) {   // tüm tuzaklar + en kalabalık rengin dolguları
  const say = {}; M.g.forEach(y => { if (y.tip === 'd') say[y.renk] = (say[y.renk] || 0) + 1; });
  const renk = +Object.keys(say).sort((a, b) => say[b] - say[a])[0];
  const pat = [x].concat(M.g.filter(y => y !== x && (y.tip === 'z' || (y.tip === 'd' && y.renk === renk))));
  M.super++; Ses.cal('patlama', { ses: 0.6 }); Yerel.titret('orta');
  if (x.el) { const [cx, cy] = akMerkez(x.el); akDamla(cx, cy, '#fff', 16); }
  await akPatlat(M, pat, 2);
  await akZincir(M, 3);
}
function akisIpucu(istendi) {
  const M = AK; if (!M || M.bitti || M.k >= M.need.length) return;
  if (istendi) M.yardim = true;
  const x = M.g.find(y => y.tip === 'k' && akNorm(y.t) === akNorm(M.need[M.k]));
  if (x && x.el) { x.el.classList.remove('isik'); void x.el.offsetWidth; x.el.classList.add('isik'); Ses.cal('tik', { ses: 0.4 }); }
}
function akisKombo() { const e = $('#ak-kombo'); if (e) { e.textContent = AK.kombo >= 3 ? tt('KOMBO x{n}', { n: AK.kombo }) : ''; e.classList.toggle('var', AK.kombo >= 3); } }
function akisCumleBitti() {
  const M = AK, s = M.s, temiz = M.cHata === 0 && !M.yardim;
  if (temiz) M.kusursuz++;
  M.mesgul = true;
  Olay.yay('cumleTamam', { kusursuz: temiz, en: s.en });
  kayit.akisSon = (kayit.akisSon || []).concat(s.en).slice(-40);
  setTimeout(() => {   // cümle patlaması: yuvalar soldan sağa patlar, sonra tahta temizlenir
    if (AK !== M) return;
    const yuvalar = [...$('#ak-cubuk').querySelectorAll('.ak-yuva')];
    yuvalar.forEach((e, i) => setTimeout(() => {
      if (AK !== M) return; const [cx, cy] = akMerkez(e);
      e.classList.add('pat'); akDamla(cx, cy, e.style.getPropertyValue('--r') || '#ffd45f', 6); Ses.nota(Math.min(11, i + 3), 0.35);
    }, i * 70));
    const son = yuvalar.length * 70;
    setTimeout(() => {
      if (AK !== M) return;
      const r = $('#ak-cubuk').getBoundingClientRect();
      akPuan(M, 50 + (temiz ? 25 : 0), r.left + r.width / 2, r.top, '#ffd45f');
      Ses.cal('patlama', { ses: 0.5 }); Ses.cal('yukselis', { ses: 0.5 }); Yerel.titret('orta');
      if (kayit.ayar.ses) Konus.soyle(s.en, { hiz: 0.9 });
      akYazi(temiz ? tt('KUSURSUZ!') : tt('GÜZEL!'), r.top - 6);
      M.g.forEach((x, i) => { if (x.el) { const el = x.el; setTimeout(() => el.classList.add('pat'), (x.c + (M.satir - x.r)) * 30); } });
    }, son + 60);
    setTimeout(() => { if (AK === M) akisSiradaki(); }, son + 1250);
  }, 280);
}
function akisBitti() {
  const M = AK; M.bitti = true;
  const yildiz = M.hata <= 1 ? 3 : M.hata <= 4 ? 2 : 1, sure = Math.round((Date.now() - M.t0) / 1000);
  Olay.yay('bolumBitti', { mod: 'akis', r: 'akis', lvl: M.lvl, kazandi: true, yildiz, skor: M.puan, istat: { yanlis: M.hata }, enKombo: M.enKombo, rekor: false });
  kaydet();
  Olcum.olay('akis_bitti', { lvl: M.lvl, yildiz, hata: M.hata, sure });
  const xp = kayit.xp - M.xp0, p = $('#ak-panel');
  p.innerHTML = `<div class="ak-sonuc"><h3>${tt(yildiz === 3 ? 'MÜKEMMEL!' : yildiz === 2 ? 'HARİKA!' : 'TAMAM!')}</h3>
      <div class="y-yildizlar buyuk">${[0, 1, 2].map(i => `<i class="${i < yildiz ? 'on' : ''}" style="animation-delay:${0.2 + i * 0.3}s">★</i>`).join('')}</div>
      <div class="ak-ozet"><span><b>${M.puan}</b>${tt('puan')}</span><span><b>${M.patlayan}</b>${tt('patlama')}</span><span><b>×${Math.max(1, M.enZincir)}</b>${tt('en uzun zincir')}</span><span><b>${M.kusursuz}/${M.liste.length}</b>${tt('kusursuz')}</span></div>
      ${xp > 0 ? `<div class="sonuc-alt">+${xp} XP</div>` : ''}
      ${balikDugmeHtml()}<button class="big" id="ak-yine">${tt('SONRAKİ ▶')}</button>
      <div class="row"><button class="sec" id="ak-menu">${tt('ANA MENÜ')}</button></div></div>`;
  p.classList.add('acik');
  Ses.cal('zafer', { ses: 0.8 }); Yerel.titret('basari');
  $('#ak-yine').onclick = () => { Ses.cal('tik', { ses: 0.5 }); akisBaslat(); };
  $('#ak-menu').onclick = () => { akisKapat(); acilisAc(); };
}
function akisCik() { akisKapat(); acilisAc(); }
function akisKapat() {
  if (AK && !AK.bitti) Olay.yay('bolumBitti', { mod: 'akis', r: 'akis', lvl: AK.lvl, kazandi: false, yildiz: 0, skor: AK.puan, istat: { yanlis: AK.hata }, enKombo: AK.enKombo, rekor: false });
  AK = null; Konus.sus();
  if (akEl) { akEl.remove(); akEl = null; }
  document.querySelectorAll('.ak-b.ucan, .ak-yazi, .ak-damla, .ak-arti').forEach(e => e.remove());
  document.body.classList.remove('akista');
}
