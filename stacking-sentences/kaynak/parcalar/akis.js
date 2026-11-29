/* =====================================================================
   AKIŞ MODU (29 Kasım 2026, oyuncu geri bildirimi: "zor", "akış daha akıcı olmalı")
   Sürüklemek ve aramak yok: kelimelere SIRAYLA DOKUN, kelime uçarak cümle çubuğuna yerleşir.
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
  AK = { lvl, li: c.li, r: c.r, liste: c.liste, i: -1, puan: 0, kombo: 0, enKombo: 0, hata: 0, kusursuz: 0, xp0: kayit.xp, t0: Date.now(), bitti: false };
  ekranlariKapat();
  akEl = document.createElement('div'); akEl.id = 'akis'; document.body.appendChild(akEl); document.body.classList.add('akista');
  akEl.innerHTML = `<div class="ak-ust"><button class="ak-x" id="ak-x" aria-label="${tt('Çık')}">✕</button><b>⚡ ${tt('AKIŞ')} · ${lvl}</b>
      <span class="ak-noktalar" id="ak-noktalar">${'<i></i>'.repeat(AKIS_CUMLE)}</span><span class="ak-puan" id="ak-puan">0</span></div>
    <div class="ak-tr" id="ak-tr" role="button"></div>
    <div class="ak-cubuk" id="ak-cubuk"></div>
    <div class="ak-kelimeler" id="ak-kelimeler"></div>
    <div class="ak-alt"><span class="ak-kombo" id="ak-kombo"></span><button class="ak-ipucu" id="ak-ipucu">💡 ${tt('İpucu')}</button></div>
    <div class="ak-panel" id="ak-panel"></div>`;
  $('#ak-x').onclick = () => { Ses.cal('tik', { ses: 0.4 }); akisCik(); };
  $('#ak-ipucu').onclick = () => { sesAc(); akisIpucu(true); };
  $('#ak-tr').onclick = () => { sesAc(); const s = AK && AK.liste[AK.i]; if (s) Konus.tr(s.tr.replace(/;/g, ','), { zorla: true }); };
  Olay.yay('bolumBasladi', { mod: 'akis', r: 'akis:' + (c.r ? c.r.id : lvl), lvl, devam: false, goster: !!kayit.ayar.ingCumle });
  Olcum.olay('akis_basladi', { lvl });
  akisSiradaki();
}
function akisSiradaki() {
  const M = AK; if (!M) return;
  M.i++;
  if (M.i >= M.liste.length) { akisBitti(); return; }
  const s = M.liste[M.i], need = s.w.map(o => o[0]);
  const tuzak = []; s.w.forEach(o => [o[1], o[2]].forEach(x => { if (x && need.indexOf(x) < 0 && tuzak.indexOf(x) < 0) tuzak.push(x); }));
  M.s = s; M.need = need; M.k = 0; M.cHata = 0; M.yardim = false;
  const karolar = karistir(need.map((t, j) => ({ t, j })).concat(karistir(tuzak).slice(0, AKIS_TUZAK[M.li]).map(t => ({ t, j: -1 }))));
  const goster = !!kayit.ayar.ingCumle;
  $('#ak-tr').innerHTML = `<small>${tt('Bu cümleyi kur')} 🔊</small><b>“${esc(s.tr)}”</b>${goster ? `<em lang="en">${esc(s.en)}</em>` : ''}`;
  $('#ak-cubuk').innerHTML = need.map((t, j) => `<span class="ak-yuva${j === 0 ? ' sira' : ''}" data-j="${j}"></span>`).join('');
  const kk = $('#ak-kelimeler');
  kk.classList.remove('cikis'); kk.innerHTML = karolar.map((k, n) => `<button class="ak-k" data-n="${n}" style="--r:${KARO_RENK[(n * 3 + M.i) % KARO_RENK.length]};--g:${n * 35}ms" lang="en">${esc(k.t)}</button>`).join('');
  kk.querySelectorAll('.ak-k').forEach(b => b.onclick = () => akisDokun(b));
  $('#ak-noktalar').querySelectorAll('i').forEach((e, j) => { e.className = j < M.i ? 'tamam' : j === M.i ? 'simdi' : ''; });
  Konus.tr(s.tr.replace(/;/g, ','));   // beklemeden: okunurken dokunulabilir
}
const akNorm = t => String(t).toLocaleLowerCase('en');
function akisDokun(b) {
  const M = AK; if (!M || M.bitti || b.classList.contains('kullanildi') || M.k >= M.need.length) return;
  sesAc();
  if (akNorm(b.textContent) !== akNorm(M.need[M.k])) {   // yanlış: titrer, kombo biter; 2 yanlışta sıradaki parlar
    M.hata++; M.cHata++; if (M.kombo >= 3) Olay.yay('komboBitti', { n: M.kombo }); M.kombo = 0; akisKombo();
    b.classList.remove('yanlis'); void b.offsetWidth; b.classList.add('yanlis');
    Ses.cal('geri', { ses: 0.45 }); Yerel.titret('hafif');
    Olay.yay('hata', { tip: 'akis', kelime: b.textContent, mesaj: '', kural: '' });
    if (M.cHata >= 2) akisIpucu(false);
    return;
  }
  // doğru: kelime uçarak yuvasına
  const yuva = $('#ak-cubuk').querySelector(`.ak-yuva[data-j="${M.k}"]`), a = b.getBoundingClientRect(), y = yuva.getBoundingClientRect();
  const uc = b.cloneNode(true); uc.classList.add('ucan'); uc.onclick = null;
  Object.assign(uc.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
  document.body.appendChild(uc);
  requestAnimationFrame(() => { uc.style.transform = `translate(${y.left + y.width / 2 - (a.left + a.width / 2)}px, ${y.top + y.height / 2 - (a.top + a.height / 2)}px) scale(${Math.min(1, y.height / a.height)})`; });
  b.classList.add('kullanildi'); b.classList.remove('isik');
  const j = M.k; M.k++; M.kombo++; M.enKombo = Math.max(M.enKombo, M.kombo);
  M.puan += Math.round(10 * (1 + Math.min(M.kombo, 20) * 0.1)); $('#ak-puan').textContent = M.puan;
  Ses.nota(Math.min(9, j + 2), 0.4); Yerel.titret('hafif');
  Olay.yay('dogruHamle', { tip: 'akis', kelime: M.need[j] }); if (M.kombo >= 2) Olay.yay('kombo', { n: M.kombo });
  akisKombo();
  setTimeout(() => {
    uc.remove();
    yuva.textContent = M.need[j]; yuva.classList.add('dolu'); yuva.classList.remove('sira'); yuva.style.setProperty('--r', b.style.getPropertyValue('--r'));
    const sy = $('#ak-cubuk').querySelector(`.ak-yuva[data-j="${M.k}"]`); if (sy) sy.classList.add('sira');
  }, 260);
  if (M.k >= M.need.length) akisCumleBitti();
}
function akisIpucu(istendi) {
  const M = AK; if (!M || M.bitti || M.k >= M.need.length) return;
  if (istendi) M.yardim = true;
  const b = [...document.querySelectorAll('#ak-kelimeler .ak-k:not(.kullanildi)')].find(x => akNorm(x.textContent) === akNorm(M.need[M.k]));
  if (b) { b.classList.remove('isik'); void b.offsetWidth; b.classList.add('isik'); Ses.cal('tik', { ses: 0.4 }); }
}
function akisKombo() { const e = $('#ak-kombo'); if (e) { e.textContent = AK.kombo >= 3 ? tt('KOMBO x{n}', { n: AK.kombo }) : ''; e.classList.toggle('var', AK.kombo >= 3); } }
function akisCumleBitti() {
  const M = AK, s = M.s, temiz = M.cHata === 0 && !M.yardim;
  if (temiz) M.kusursuz++;
  M.puan += temiz ? 50 : 20; $('#ak-puan').textContent = M.puan;
  Olay.yay('cumleTamam', { kusursuz: temiz, en: s.en });
  kayit.akisSon = (kayit.akisSon || []).concat(s.en).slice(-40);
  setTimeout(() => {
    if (AK !== M) return;
    $('#ak-cubuk').classList.add('tamam'); Ses.cal('pop', { ses: 0.8 }); Ses.cal('yukselis', { ses: 0.5 }); Yerel.titret('orta');
    $('#ak-kelimeler').classList.add('cikis');
    if (kayit.ayar.ses) Konus.soyle(s.en, { hiz: 0.9 });
    akisKutla(temiz);
  }, 280);
  setTimeout(() => { if (AK === M) { $('#ak-cubuk').classList.remove('tamam'); akisSiradaki(); } }, 1500);
}
function akisKutla(temiz) {
  const c = $('#ak-cubuk'); if (!c) return; const r = c.getBoundingClientRect();
  const y = document.createElement('div'); y.className = 'ak-yazi'; y.textContent = temiz ? tt('KUSURSUZ!') : tt('GÜZEL!');
  y.style.left = (r.left + r.width / 2) + 'px'; y.style.top = (r.top - 8) + 'px'; document.body.appendChild(y); setTimeout(() => y.remove(), 1100);
  for (let i = 0; i < 14; i++) {
    const d = document.createElement('i'); d.className = 'ak-damla'; const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 90;
    d.style.left = (r.left + r.width * Math.random()) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
    d.style.setProperty('--dx', Math.cos(a) * v + 'px'); d.style.setProperty('--dy', Math.sin(a) * v - 40 + 'px'); d.style.background = KARO_RENK[i % KARO_RENK.length];
    document.body.appendChild(d); setTimeout(() => d.remove(), 900);
  }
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
      <div class="ak-ozet"><span><b>${M.puan}</b>${tt('puan')}</span><span><b>${M.kusursuz}/${M.liste.length}</b>${tt('kusursuz')}</span><span><b>${sure}</b>${tt('saniye')}</span></div>
      ${xp > 0 ? `<div class="sonuc-alt">+${xp} XP</div>` : ''}
      <button class="big" id="ak-yine">${tt('SONRAKİ ▶')}</button>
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
  document.querySelectorAll('.ak-k.ucan, .ak-yazi, .ak-damla').forEach(e => e.remove());
  document.body.classList.remove('akista');
}
