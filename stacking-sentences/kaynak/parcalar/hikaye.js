/* =====================================================================
   SU ALTI KRALLIĞI (30 Kasım 2026, kullanıcının fikri: "ilerde su altı krallığı hikâyesi")
   Kariyer'in genel seviyeleri bir deniz yolculuğudur:
     A1 Sığ Kıyı · A2 Mercan Resifi · B1 Batık Gemi · B2 Kelp Ormanı · C1 Derin Mağara · C2 Kraliyet Sarayı
   · Kariyer haritasında bölge kartı (ad, ikon, alt yazı, ilerleme, bölgeye özel süsler) ve bölge renginde yol (CSS).
   · Rehber "Bilge Ahtapot Pofi": her bölgeye İLK girişte 3–4 cümlelik hikâye (yazı + ses; ses ayarı kapalıysa okunmaz).
     Haritadaki Pofi'ye dokununca hikâye yeniden açılır. Görülen bölgeler: kayit.krallik.gor.
   · Bölge ödülü: seviyenin Seviye Sınavı ({L}-U) ilk kez kazanılınca "BÖLGE KURTARILDI!" (sonuç ekranında) ve o bölgenin
     krallık balığı akvaryuma girer. Verilen ödüller: kayit.krallik.odul. Krallık balıkları şansla tutulmaz (n: 3, krallik: true;
     balık tutmadaki filtre balik.js'de).
   · Eski oyuncu: bu sürümden önce geçilmiş seviye sınavlarının ödülü verilmiş sayılır (balık verilmez; aksi hâlde her eski
     oyuncu bir anda birçok "kurtarıldı" balığı alırdı). Hikâyeler ise görülmemiş sayılır: her bölgeye ilk girişte gösterilir.
   · Görseller: sanat.js varsa Pofi ve balıklar SVG (pofiSanat, balikSanat), yoksa emoji.
   ===================================================================== */
const KRALLIK = {
  A1: { ad: 'Sığ Kıyı', i: '🏖️', alt: 'Yolculuğun başladığı sakin sular', renk: '#2fb8cf', renk2: '#f6d38a', balik: 'kiyiprens',
    hikaye: ['Merhaba! Ben Bilge Ahtapot Pofi.', 'Su Altı Krallığı’na hoş geldin!', 'Kral Deniz’in sarayına ulaşmak için İngilizce öğrenerek ilerleyeceğiz.', 'Yolculuğumuz Sığ Kıyı’dan başlıyor!'] },
  A2: { ad: 'Mercan Resifi', i: '🪸', alt: 'Rengârenk mercanlar ve neşeli balıklar', renk: '#ff6f86', renk2: '#ffb36b', balik: 'resifkralice',
    hikaye: ['Harika gidiyorsun! Sığ Kıyı’yı geride bıraktık.', 'Şimdi rengârenk Mercan Resifi’ndeyiz.', 'Buradaki balıklar dünü ve yarını anlatmayı çok sever.', 'Hadi onlarla İngilizce konuşalım!'] },
  B1: { ad: 'Batık Gemi', i: '⚓', alt: 'Eski bir geminin sırları', renk: '#c58b4c', renk2: '#4f8fae', balik: 'gemikaptan',
    hikaye: ['Vay canına, eski bir batık gemi!', 'Kaptan Balık burada saklı bir harita koruyor.', 'Haritayı almak için onun İngilizce bilmecelerini çözmeliyiz.', 'Hazırsan güverteye çıkalım!'] },
  B2: { ad: 'Kelp Ormanı', i: '🌿', alt: 'Uzun yosunların arasında', renk: '#3cbf6c', renk2: '#1e7f6a', balik: 'kelpbilge',
    hikaye: ['Haritayı aldık ve uzun yosunların arasındaki Kelp Ormanı’na geldik.', 'Burada yolunu kaybetmemek için cümleleri dikkatle kurmalısın.', 'Kelp Bilgesi seni bekliyor.', 'Her doğru cümle bize yolu gösterecek!'] },
  C1: { ad: 'Derin Mağara', i: '🕯️', alt: 'Fenerlerin aydınlattığı derinlikler', renk: '#7d6bf0', renk2: '#2b2f7a', balik: 'magarafener',
    hikaye: ['Derin Mağara biraz karanlık ama korkma.', 'Fener Balığı ışığıyla yolumuzu aydınlatacak.', 'Burada zor cümleler var; sen artık bir usta sayılırsın!', 'Saraya çok az kaldı.'] },
  C2: { ad: 'Kraliyet Sarayı', i: '👑', alt: 'Kral Deniz’in sarayı', renk: '#f3c24a', renk2: '#c0498a', balik: 'saraykral',
    hikaye: ['İşte Kraliyet Sarayı! Kral Deniz seni bekliyor.', 'Bu yolculukta çok şey öğrendin.', 'Son sınavları da geçersen Su Altı Krallığı’nın İngilizce kahramanı olacaksın!'] },
};
// krallık balıkları (balik.js BALIKLAR'a eklenir; şansla tutulmaz)
[
  { id: 'kiyiprens', ad: 'Kıyı Prensi', en: 'Shore Prince', e: '🐠', h: 20, s: 1.3, boy: 'k' },
  { id: 'resifkralice', ad: 'Resif Kraliçesi', en: 'Reef Queen', e: '🐠', h: 300, s: 1.5, boy: 'o' },
  { id: 'gemikaptan', ad: 'Kaptan Balık', en: 'Captain Fish', e: '🐡', h: 200, s: 1.2, boy: 'o' },
  { id: 'kelpbilge', ad: 'Kelp Bilgesi', en: 'Kelp Sage', e: '🐢', h: 60, s: 1.3, boy: 'o' },
  { id: 'magarafener', ad: 'Mağara Fener Balığı', en: 'Cave Lanternfish', e: '🐟', h: 230, s: 1.6, boy: 'b' },
  { id: 'saraykral', ad: 'Deniz Kralı', en: 'Sea King', e: '🐋', h: 30, s: 1.6, boy: 'b' },
].forEach(b => { if (!BALIKLAR.some(x => x.id === b.id)) BALIKLAR.push(Object.assign(b, { n: 3, krallik: true })); });

const krallikMi = l => !!KRALLIK[l];
function krallik() { return kayit.krallik || (kayit.krallik = { gor: {}, odul: {} }); }
const pofiHtml = ifade => typeof pofiSanat === 'function' ? pofiSanat(ifade) : '<span class="pofi-emoji">🐙</span>';
const krallikBalikHtml = id => { const b = balikBul(id); if (!b) return ''; return typeof balikSanat === 'function' ? balikSanat(id, { w: 120 }) : `<span class="kb-emoji" style="filter:${balikFiltre(b)}">${b.e}</span>`; };

/* ---------------- bölgeye özel süsler (inline SVG, 360 × 80) ---------------- */
// tavandan sarkan süsler (kartın üst kenarı, 360 × 24): mağara sarkıtları, saray perdesi
const KRALLIK_UST = {
  C1: `<path d="M0 0 H360 V4 L344 4 L338 18 L332 4 L292 4 L284 22 L276 4 L214 4 L208 14 L202 4 L128 4 L120 24 L112 4 L58 4 L52 16 L46 4 L0 4Z" fill="#1c1d4f" opacity=".85"/>`,
  C2: `<path d="M0 0 H360 V3 Q345 16 330 3 Q315 16 300 3 Q285 16 270 3 Q255 16 240 3 Q225 16 210 3 Q195 16 180 3 Q165 16 150 3 Q135 16 120 3 Q105 16 90 3 Q75 16 60 3 Q45 16 30 3 Q15 16 0 3Z" fill="#c0498a" opacity=".7"/>`,
};
const KRALLIK_SUS = {
  A1: `<path d="M0 58 Q45 46 90 56 T180 54 T270 58 T360 52 V80 H0Z" fill="#f3d79b"/><path d="M0 66 Q60 58 120 66 T240 64 T360 66 V80 H0Z" fill="#e7c37d"/>
    <path d="M60 60 l7 -14 l7 14 l-14 -9 h14z" fill="#ff8a5c"/><ellipse cx="300" cy="62" rx="12" ry="7" fill="#fff2d6"/><path d="M290 62 q10 -14 20 0" fill="none" stroke="#e6b98a" stroke-width="2"/>
    <circle cx="200" cy="60" r="3" fill="#fff"/><circle cx="210" cy="64" r="2" fill="#fff"/>`,
  A2: `<path d="M20 80 V52 M20 62 Q8 52 10 40 M20 58 Q32 48 30 36 M20 52 Q18 40 24 30" stroke="#ff6f86" stroke-width="7" stroke-linecap="round" fill="none"/>
    <path d="M300 80 V48 M300 60 Q286 50 290 36 M300 56 Q314 46 312 32" stroke="#ffb36b" stroke-width="7" stroke-linecap="round" fill="none"/>
    <circle cx="150" cy="70" r="16" fill="#c86bff"/><circle cx="150" cy="70" r="16" fill="none" stroke="#9e48d8" stroke-width="2" stroke-dasharray="3 4"/>
    <path d="M220 80 q6 -26 0 -40 q12 14 4 40z" fill="#5fd4c8"/><path d="M0 74 Q90 66 180 74 T360 72 V80 H0Z" fill="#ffd0a8"/>`,
  B1: `<path d="M120 74 L150 54 L270 54 L292 74 Z" fill="#7a4f2c"/><path d="M150 54 L270 54 L265 60 L156 60Z" fill="#5f3c20"/>
    <path d="M206 54 V18 M206 22 L236 40 L206 44" stroke="#5f3c20" stroke-width="4" fill="none"/><path d="M208 24 L232 39 L208 42Z" fill="#e8dcc0" opacity=".85"/>
    <circle cx="180" cy="64" r="4" fill="#3a2410"/><circle cx="200" cy="64" r="4" fill="#3a2410"/><circle cx="220" cy="64" r="4" fill="#3a2410"/>
    <path d="M40 80 q8 -20 18 -6 q6 -18 14 0" fill="none" stroke="#2fb45c" stroke-width="4" stroke-linecap="round"/><path d="M0 76 Q90 70 180 76 T360 74 V80 H0Z" fill="#c9a571"/>`,
  B2: `<g class="kelp"><path d="M30 80 C20 60 42 46 30 24 C24 12 34 4 32 0" stroke="#2f9e5a" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M70 80 C80 62 58 48 72 30" stroke="#46c97f" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M300 80 C290 58 314 44 302 20" stroke="#2f9e5a" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M336 80 C346 64 326 52 338 36" stroke="#46c97f" stroke-width="6" fill="none" stroke-linecap="round"/></g>
    <path d="M0 76 Q90 68 180 76 T360 74 V80 H0Z" fill="#1d6b55"/>`,
  C1: `<g class="fener"><circle cx="150" cy="58" r="5" fill="#ffe27a"/><circle cx="150" cy="58" r="14" fill="#ffe27a" opacity=".25"/>
    <circle cx="240" cy="50" r="4" fill="#9ff6ff"/><circle cx="240" cy="50" r="11" fill="#9ff6ff" opacity=".25"/>
    <circle cx="60" cy="64" r="3" fill="#ffb3e6"/><circle cx="60" cy="64" r="9" fill="#ffb3e6" opacity=".25"/></g>
    <path d="M0 74 Q90 66 180 74 T360 72 V80 H0Z" fill="#23255e"/>`,
  C2: `<path d="M110 80 V44 H130 V34 H140 V44 H170 V26 L180 14 L190 26 V44 H220 V34 H230 V44 H250 V80Z" fill="#f3c24a"/>
    <path d="M140 80 V62 Q150 50 160 62 V80Z M200 80 V62 Q210 50 220 62 V80Z M172 80 V58 Q180 46 188 58 V80Z" fill="#a86a1c"/>
    <path d="M176 14 h8 l-4 -8z" fill="#ffefa8"/><circle cx="135" cy="40" r="2" fill="#fff6c8"/><circle cx="225" cy="40" r="2" fill="#fff6c8"/>
    <path d="M30 80 V58 Q40 46 50 58 V80Z M310 80 V58 Q320 46 330 58 V80Z" fill="#d8a43a" opacity=".8"/><path d="M0 78 H360 V80 H0Z" fill="#c0498a"/>`,
};

/* ---------------- harita: bölge kartı (screens.js listeCiz çağırır) ---------------- */
function krallikCiz(l) {
  const kutu = document.getElementById('krallik'), kar = document.querySelector('.kariyer'); if (!kutu) return;
  if (!krallikMi(l)) { kutu.innerHTML = ''; if (kar) delete kar.dataset.bolge; return; }
  const K = KRALLIK[l], no = SEVIYELER.indexOf(l) + 1, kelime = aktifYol === 'kelime';
  const liste = kelime ? seviyePaketleri(l) : seviyeRakipleri(l), biten = liste.filter(r => kayit.yildiz[r.id]).length;
  const kurtarildi = !!(krallik().odul[l] && kayit.yildiz[l + '-U']);
  if (kar) { kar.dataset.bolge = l; kar.style.setProperty('--bolge', K.renk); kar.style.setProperty('--bolge2', K.renk2); }
  kutu.innerHTML = `<div class="kr-kart${kurtarildi ? ' kurtarildi' : ''}" style="--bolge:${K.renk};--bolge2:${K.renk2}">
    <svg class="kr-sus" viewBox="0 0 360 80" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${KRALLIK_SUS[l]}</svg>
    ${KRALLIK_UST[l] ? `<svg class="kr-sus-ust" viewBox="0 0 360 24" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${KRALLIK_UST[l]}</svg>` : ''}
    <div class="kr-ust"><span class="kr-ikon">${K.i}</span>
      <div class="kr-yazi"><small>${tt('BÖLGE {n}', { n: no })} · ${l}${kurtarildi ? ' · ✓ ' + tt('KURTARILDI') : ''}</small><b>${tt(K.ad)}</b><span>${tt(K.alt)}</span></div>
      <button class="kr-pofi" id="kr-pofi" aria-label="${tt('Pofi’nin hikâyesi')}">${pofiHtml('mutlu')}<em>💬</em></button></div>
    <div class="kr-ilerle"><div class="pbar"><i style="width:${Math.round(biten / Math.max(1, liste.length) * 100)}%"></i></div>
      <span>${biten} / ${liste.length} ${tt(kelime ? 'paket' : 'bölüm')}</span></div></div>`;
  $('#kr-pofi').onclick = () => { sesAc(); Ses.cal('tik', { ses: 0.5 }); pofiAc(l); };
  if (!krallik().gor[l] && !window.__hikayeYok && !document.getElementById('pofi-ov')) setTimeout(() => { if (ekran === 'harita' && aktifLvlK === l) pofiAc(l); }, 250);
}

/* ---------------- Pofi'nin hikâyesi ---------------- */
function pofiAc(l) {
  const K = KRALLIK[l]; if (!K || !card) return;
  krallik().gor[l] = true; kaydet();
  const eski = document.getElementById('pofi-ov'); if (eski) eski.remove();
  const ov = document.createElement('div'); ov.id = 'pofi-ov';
  ov.innerHTML = `<div class="pofi-kutu" role="dialog" aria-modal="true" style="--bolge:${K.renk};--bolge2:${K.renk2}">
    <div class="pofi-resim">${pofiHtml('anlatiyor')}</div>
    <div class="pofi-balon"><small>${K.i} ${tt(K.ad)}</small>${K.hikaye.map(c => `<p>${esc(tt(c))}</p>`).join('')}</div>
    <div class="pofi-alt"><button class="sec" id="pofi-dinle">🔊 ${tt('Dinle')}</button><button class="big" id="pofi-devam">${tt('DEVAM ▶')}</button></div></div>`;
  card.appendChild(ov);   // ekran değişince (goster) kendiliğinden gider
  const oku = () => yonergeSoyle(K.hikaye.map(c => tt(c)).join(' '), { ham: true });
  oku();
  $('#pofi-dinle').onclick = () => { sesAc(); Konus.sus(); oku(); };
  $('#pofi-devam').onclick = () => { sesAc(); Konus.sus(); Ses.cal('tik', { ses: 0.5 }); ov.remove(); };
}

/* ---------------- bölge ödülü: seviye sınavı ilk kez kazanılınca ---------------- */
Olay.dinle('bolumBitti', v => {
  if (!v || v.mod !== 'bolum' || !v.kazandi || !krallikMi(v.lvl) || v.r !== v.lvl + '-U') return;
  const k = krallik(); if (k.odul[v.lvl]) return;
  const K = KRALLIK[v.lvl], a = akv();
  k.odul[v.lvl] = true;
  a.b[K.balik] = (a.b[K.balik] || 0) + 1; a.toplam = (a.toplam || 0) + 1; if (!a.ilk) a.ilk = bugunAnahtar();
  kaydet();
  if (D) D.krallikOdul = { lvl: v.lvl, balik: K.balik };
  Olcum.olay('bolge_kurtarildi', { lvl: v.lvl });
});
function krallikOdulHtml(d) {
  const o = d && d.krallikOdul; if (!o) return '';
  const K = KRALLIK[o.lvl], b = balikBul(o.balik); if (!K || !b) return '';
  setTimeout(() => { Ses.cal('zafer', { ses: 0.7 }); yonergeSoyle(tt('Bölge kurtarıldı! {b} akvaryumuna katıldı.', { b: tt(b.ad) }), { ham: true }); }, 900);
  return `<div class="kr-odul" style="--bolge:${K.renk};--bolge2:${K.renk2}">
    <div class="kr-odul-pofi">${pofiHtml('kutluyor')}</div>
    <div class="kr-odul-yazi"><b>${tt('BÖLGE KURTARILDI!')}</b><span>${K.i} ${tt(K.ad)}</span>
      <div class="kr-odul-balik">${krallikBalikHtml(o.balik)}</div><small>${tt('{b} akvaryumuna katıldı!', { b: tt(b.ad) })}</small></div></div>`;
}

// eski oyuncu: bu sürümden önce geçilmiş seviye sınavlarının ödülü verilmiş sayılır (balık verilmez)
function krallikGocu() {
  if (typeof kayit === 'undefined' || !kayit || !kayit.yildiz) return;
  const k = krallik(); SEVIYELER.forEach(l => { if (kayit.yildiz[l + '-U'] && !k.odul[l]) k.odul[l] = true; });
}
Olay.dinle('kayitYuklendi', krallikGocu);
krallikGocu();
