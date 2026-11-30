/* =====================================================================
   BALIK TUT ve AKVARYUM (29 Kasım 2026, kullanıcı isteği)
   · Kazanılan her bölümün sonunda (Kariyer, kelime paketi, Günün Görevi, Bölüm Yolu, seviye sınavı) bir 🎣 hakkı
     gelir (en çok 9 birikir). Sonuç ekranındaki "BALIK TUT!" düğmesi ya da ana menüdeki Akvaryum kısayolu ile kullanılır.
   · Tamamen şans: önce nadirlik (Yaygın 60 · Nadir 28 · Çok Nadir 10 · Efsanevi 2), sonra o nadirlikteki türlerden biri.
     Oyuncunun becerisi sonucu değiştirmez ("ÇEK!" yalnız heyecan için).
   · 30 tür, üç boy: küçük / orta / büyük. Her boyun kendi akvaryumu var: Küçük Akvaryum baştan, Orta ve Büyük Akvaryum
     o boydan ilk balık tutulunca açılır. Tutulan balıklar kendi akvaryumunda yüzer.
   · Yem = Günün Görevi (gorev.js kayit.gorev.son). Görev bitince sonuç ekranında "🐟 Balıklara yem verildi!".
     1 gün yemsiz: "acıktı", 2 gün: "çok aç", 3. günden sonra yemsiz geçen her gün bir balık hayatını kaybeder.
     Sayım ilk balığın tutulduğu günden başlar (yeni oyuncu cezalanmaz).
   Kayıt: kayit.akvaryum = { b: {tür: adet}, bekleyen, toplam, ilk: gün|null, kontrol: gün|null, kayip: son kayıp sayısı }.
   ===================================================================== */
const NADIRLIK = [
  { ad: 'Yaygın', agirlik: 60, renk: '#bfe9ff' },
  { ad: 'Nadir', agirlik: 28, renk: '#7dffb0' },
  { ad: 'Çok Nadir', agirlik: 10, renk: '#d6a8ff' },
  { ad: 'Efsanevi', agirlik: 2, renk: '#ffd23f' },
];
// e: emoji · h: renk tonu (hue-rotate, derece) · s: doygunluk · boy: k / o / b · n: nadirlik
const BALIKLAR = [
  { id: 'neon', ad: 'Neon Tetra', e: '🐟', h: 150, boy: 'k', n: 0 },
  { id: 'lepistes', ad: 'Lepistes', e: '🐟', h: 290, boy: 'k', n: 0 },
  { id: 'japon', ad: 'Japon Balığı', e: '🐟', h: 175, s: 1.6, boy: 'k', n: 0 },
  { id: 'palyaco', ad: 'Palyaço Balığı', e: '🐠', h: 0, boy: 'k', n: 0 },
  { id: 'zebra', ad: 'Zebra Balığı', e: '🐠', h: 190, boy: 'k', n: 0 },
  { id: 'karides', ad: 'Karides', e: '🦐', h: 0, boy: 'k', n: 0 },
  { id: 'yengec', ad: 'Yengeç', e: '🦀', h: 0, boy: 'k', n: 1 },
  { id: 'melek', ad: 'Melek Balığı', e: '🐠', h: 95, boy: 'k', n: 1 },
  { id: 'beta', ad: 'Beta Balığı', e: '🐟', h: 250, s: 1.4, boy: 'k', n: 1 },
  { id: 'denizanasi', ad: 'Denizanası', e: '🪼', h: 0, boy: 'k', n: 2 },
  { id: 'altintetra', ad: 'Altın Tetra', e: '🐟', h: 200, s: 2, boy: 'k', n: 2 },
  { id: 'kristal', ad: 'Kristal Karides', e: '🦐', h: 180, boy: 'k', n: 3 },
  { id: 'balon', ad: 'Balon Balığı', e: '🐡', h: 0, boy: 'o', n: 0 },
  { id: 'cerrah', ad: 'Cerrah Balığı', e: '🐠', h: 215, boy: 'o', n: 0 },
  { id: 'papagan', ad: 'Papağan Balığı', e: '🐠', h: 125, boy: 'o', n: 1 },
  { id: 'kalamar', ad: 'Kalamar', e: '🦑', h: 0, boy: 'o', n: 1 },
  { id: 'ahtapot', ad: 'Ahtapot', e: '🐙', h: 0, boy: 'o', n: 1 },
  { id: 'istakoz', ad: 'Istakoz', e: '🦞', h: 0, boy: 'o', n: 1 },
  { id: 'kaplumbaga', ad: 'Deniz Kaplumbağası', e: '🐢', h: 0, boy: 'o', n: 2 },
  { id: 'aslan', ad: 'Aslan Balığı', e: '🐡', h: 320, boy: 'o', n: 2 },
  { id: 'gokkusagi', ad: 'Gökkuşağı Ahtapotu', e: '🐙', h: 150, boy: 'o', n: 3 },
  { id: 'altinbalon', ad: 'Altın Balon Balığı', e: '🐡', h: 25, s: 2, boy: 'o', n: 3 },
  { id: 'yunus', ad: 'Yunus', e: '🐬', h: 0, boy: 'b', n: 1 },
  { id: 'kopek', ad: 'Köpek Balığı', e: '🦈', h: 0, boy: 'b', n: 1 },
  { id: 'fok', ad: 'Fok', e: '🦭', h: 0, boy: 'b', n: 2 },
  { id: 'balina', ad: 'Balina', e: '🐳', h: 0, boy: 'b', n: 2 },
  { id: 'mavibalina', ad: 'Mavi Balina', e: '🐋', h: 0, boy: 'b', n: 2 },
  { id: 'cekic', ad: 'Çekiç Balığı', e: '🦈', h: 35, boy: 'b', n: 2 },
  { id: 'pembeyunus', ad: 'Pembe Yunus', e: '🐬', h: 290, boy: 'b', n: 3 },
  { id: 'altinbalina', ad: 'Altın Balina', e: '🐳', h: 190, s: 1.8, boy: 'b', n: 3 },
];
const AKVARYUMLAR = [
  { boy: 'k', ad: 'Küçük Akvaryum', i: '🫙', sart: 'Hep açık' },
  { boy: 'o', ad: 'Orta Akvaryum', i: '🪣', sart: 'İlk orta boy balığını tutunca açılır' },
  { boy: 'b', ad: 'Büyük Akvaryum', i: '🌊', sart: 'İlk büyük balığını tutunca açılır' },
];
const BALIK_ODUL_MOD = ['bolum', 'kelime', 'gunluk', 'yol', 'test', 'ilk'], BALIK_BIRIKIM = 9, AKV_GOSTER = 24;
const balikBul = id => BALIKLAR.find(b => b.id === id);
const balikFiltre = b => `hue-rotate(${b.h || 0}deg)${b.s ? ` saturate(${b.s})` : ''}`;
function akv() {
  const a = kayit.akvaryum || (kayit.akvaryum = { b: {}, bekleyen: 0, toplam: 0, ilk: null, kontrol: null, kayip: 0 });
  return a;
}
const akvAdet = boy => BALIKLAR.filter(b => !boy || b.boy === boy).reduce((t, b) => t + (akv().b[b.id] || 0), 0);
const akvTurSay = () => BALIKLAR.filter(b => akv().b[b.id] > 0).length;
const akvAcik = boy => boy === 'k' || BALIKLAR.some(b => b.boy === boy && akv().b[b.id] > 0);

/* ---------------- bölüm sonu: balık hakkı ---------------- */
Olay.dinle('bolumBitti', v => {
  if (!v || !v.kazandi || BALIK_ODUL_MOD.indexOf(v.mod) < 0) return;
  const a = akv(); a.bekleyen = Math.min(BALIK_BIRIKIM, (a.bekleyen || 0) + 1);
});
function balikDugmeHtml() {
  const n = akv().bekleyen || 0; if (!n) return '';
  return `<button class="big balik-tut" data-balik>🎣 ${tt('BALIK TUT!')}${n > 1 ? ` <small>×${n}</small>` : ''}</button>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-balik]'); if (b) { e.preventDefault(); balikTutAc(); } });

/* ---------------- şans: nadirlik, sonra tür ---------------- */
function balikSec(rnd) {
  rnd = rnd || Math.random;
  const top = NADIRLIK.reduce((t, n) => t + n.agirlik, 0); let r = rnd() * top, n = 0;
  for (; n < NADIRLIK.length - 1; n++) { r -= NADIRLIK[n].agirlik; if (r < 0) break; }
  const aday = BALIKLAR.filter(b => b.n === n);
  return aday[Math.floor(rnd() * aday.length) % aday.length];
}

/* ---------------- balık tutma ekranı (sonuç ekranının üstünde) ---------------- */
let balikOv = null;
function balikTutAc() {
  const a = akv(); if (!a.bekleyen) return;
  sesAc(); balikKapat();
  balikOv = document.createElement('div'); balikOv.id = 'balik-ov';
  balikOv.innerHTML = `<div class="bt-sahne"><div class="bt-ip"></div><div class="bt-samandira" id="bt-sam">🎣</div>
      <div class="bt-yazi" id="bt-yazi">${tt('Oltan suda… bekle!')}</div>
      <button class="big bt-cek" id="bt-cek" disabled>${tt('ÇEK!')}</button></div>
    <div class="bt-kart" id="bt-kart"></div>`;
  document.body.appendChild(balikOv);
  Ses.cal('atilma', { ses: 0.5 });
  const sure = window.__balikHizli ? 0 : 1100 + Math.random() * 900;
  balikOv.__t = setTimeout(() => {
    if (!balikOv) return;
    balikOv.classList.add('vurdu'); $('#bt-yazi').textContent = tt('Vurdu! Hemen çek!');
    const c = $('#bt-cek'); c.disabled = false; Ses.cal('tik', { ses: 0.6, hiz: 1.4 }); Yerel.titret('orta');
  }, sure);
  $('#bt-cek').onclick = balikCek;
  $('#bt-sam').onclick = () => { if (!balikOv.classList.contains('vurdu')) { $('#bt-yazi').textContent = tt('Daha değil… şamandıra batınca çek!'); } else balikCek(); };
}
function balikCek() {
  const a = akv(); if (!balikOv || !a.bekleyen || balikOv.classList.contains('tuttu')) return;
  const b = balikSec(), yeni = !(a.b[b.id] > 0), boyYeni = !akvAcik(b.boy);
  a.bekleyen--; a.b[b.id] = (a.b[b.id] || 0) + 1; a.toplam = (a.toplam || 0) + 1;
  if (!a.ilk) a.ilk = bugunAnahtar();
  kaydet();
  Olcum.olay('balik_tutuldu', { id: b.id, n: b.n });
  balikOv.classList.add('tuttu');
  const N = NADIRLIK[b.n], A = AKVARYUMLAR.find(x => x.boy === b.boy);
  $('#bt-kart').innerHTML = `<div class="bt-isik" style="--n:${N.renk}"></div>
    <div class="bt-balik boy-${b.boy}" style="filter:${balikFiltre(b)}">${b.e}</div>
    ${yeni ? `<div class="bt-yeni">${tt('YENİ TÜR!')}</div>` : ''}
    <h3>${esc(tt(b.ad))}</h3>
    <div class="bt-etiket"><span style="--n:${N.renk}">${tt(N.ad)}</span><span>${tt(b.boy === 'k' ? 'Küçük' : b.boy === 'o' ? 'Orta boy' : 'Büyük')}</span></div>
    <p>${boyYeni ? `🎉 ${tt('{a} açıldı!', { a: tt(A.ad) })}` : tt('{a} içine eklendi.', { a: tt(A.ad) })}</p>
    <div class="row">${a.bekleyen ? `<button class="big" id="bt-yine">🎣 ${tt('BİR DAHA AT')} <small>×${a.bekleyen}</small></button>` : ''}
      <button class="sec" id="bt-akv">🐠 ${tt('AKVARYUMUM')}</button><button class="sec" id="bt-tamam">${tt('TAMAM')}</button></div>`;
  Ses.cal(b.n >= 2 ? 'zafer' : 'yukselis', { ses: 0.6 }); Yerel.titret('basari');
  const y = $('#bt-yine'); if (y) y.onclick = () => balikTutAc();
  $('#bt-akv').onclick = () => { balikKapat(); akvaryumAc(b.boy); };
  $('#bt-tamam').onclick = () => { balikKapat(); balikDugmeleriYenile(); };
}
function balikKapat() { if (balikOv) { clearTimeout(balikOv.__t); balikOv.remove(); balikOv = null; } }
// sonuç ekranında kalan düğme: hak bittiyse kalkar, sayı güncellenir
function balikDugmeleriYenile() {
  document.querySelectorAll('[data-balik]').forEach(b => { const h = balikDugmeHtml(); if (!h) b.remove(); else b.outerHTML = h; });
}

/* ---------------- yem (Günün Görevi) ve açlık ---------------- */
function akvYemGun() {   // son beslenme: Günün Görevi ya da ilk balık (yeni oyuncu cezalanmaz)
  const a = akv(), g = kayit.gorev && kayit.gorev.son;
  if (!a.ilk) return null;
  return !g || gunFarki(g, a.ilk) > 0 ? a.ilk : g;
}
function akvAclik() { const y = akvYemGun(); return y ? Math.max(0, gunFarki(y, bugunAnahtar())) : 0; }
// 3. günden sonra yemsiz geçen her gün bir balık hayatını kaybeder (bir kez işlenir; kontrol günü tutulur)
function akvAclikIsle() {
  const a = akv(), y = akvYemGun(); if (!y) return 0;
  const bugun = bugunAnahtar(), aclik = gunFarki(y, bugun);
  if (aclik < 3) { a.kontrol = bugun; return 0; }
  const bas = a.kontrol && gunFarki(y, a.kontrol) >= 3 ? a.kontrol : null;   // önceki kontrol açlık dönemindeyse oradan say
  let gun = bas ? gunFarki(bas, bugun) : aclik - 2;
  if (gun <= 0) return 0;
  let kayip = 0;
  while (gun-- > 0 && akvAdet() > 0) {
    const liste = []; BALIKLAR.forEach(b => { for (let i = 0; i < (a.b[b.id] || 0); i++) liste.push(b.id); });
    const id = liste[Math.floor(Math.random() * liste.length)]; a.b[id]--; if (!a.b[id]) delete a.b[id]; kayip++;
  }
  a.kontrol = bugun; if (kayip) { a.kayip = kayip; kaydet(); }
  return kayip;
}
Olay.dinle('kayitYuklendi', () => { try { if (kayit && kayit.akvaryum) akvAclikIsle(); } catch (e) { } });
function akvDurumHtml() {
  const a = akv(); if (!a.ilk || !akvAdet()) return '';
  const ac = akvAclik(), bugun = gorevBugunTamam();
  if (bugun) return `<div class="akv-durum tok">🍤 ${tt('Balıklara bugün yem verildi. Hepsi mutlu!')}</div>`;
  const metin = ac >= 2 ? tt('Balıkların çok aç! Yarın da yem verilmezse bir balık hayatını kaybedecek.') : ac >= 1 ? tt('Balıkların acıktı! Yem vermek için Günün Görevi’ni tamamla.') : tt('Bugünün yemi: Günün Görevi’ni tamamla.');
  return `<div class="akv-durum ${ac >= 2 ? 'cok-ac' : ac >= 1 ? 'ac' : ''}">${ac >= 1 ? '😟' : '🍤'} ${metin}<button class="sec" id="akv-gorev">📅 ${tt('Günün Görevi')}</button></div>`;
}

/* ---------------- akvaryum ekranı ---------------- */
let akvBoy = 'k';
function akvaryumAc(boy) {
  sesAc(); akvAclikIsle();
  if (boy) akvBoy = boy; if (!akvAcik(akvBoy)) akvBoy = 'k';
  const a = akv(), ac = akvAclik(), aclar = !gorevBugunTamam() && ac >= 1;
  const sekme = AKVARYUMLAR.map(A => `<button class="akv-sekme${A.boy === akvBoy ? ' secili' : ''}${akvAcik(A.boy) ? '' : ' kilitli'}" data-boy="${A.boy}">${akvAcik(A.boy) ? A.i : '🔒'} ${tt(A.ad)} <small>${akvAdet(A.boy)}</small></button>`).join('');
  const A = AKVARYUMLAR.find(x => x.boy === akvBoy), turler = BALIKLAR.filter(b => b.boy === akvBoy);
  const bireyler = []; turler.forEach(b => { for (let i = 0; i < (a.b[b.id] || 0) && bireyler.length < AKV_GOSTER; i++) bireyler.push(b); });
  let tohum = 7; const r = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;   // yerleşim her açılışta aynı (rastgele akışı tüketmez)
  const yuzen = bireyler.map((b, i) => `<span class="akv-balik boy-${b.boy}${aclar ? ' ac' : ''}" style="--y:${Math.round(8 + r() * 62)}%;--sure:${(9 + r() * 10).toFixed(1)}s;--gec:${(-r() * 18).toFixed(1)}s"><i style="filter:${balikFiltre(b)}">${b.e}</i></span>`).join('');
  const koleksiyon = turler.map(b => { const n = a.b[b.id] || 0, N = NADIRLIK[b.n];
    return `<div class="akv-tur${n ? '' : ' yok'}" style="--n:${N.renk}"><i style="${n ? `filter:${balikFiltre(b)}` : ''}">${n ? b.e : '❔'}</i><b>${n ? esc(tt(b.ad)) : '???'}</b><small>${tt(N.ad)}${n > 1 ? ' · ×' + n : ''}</small></div>`; }).join('');
  const kayipNot = a.kayip ? `<div class="akv-durum cok-ac">😢 ${tt('Aç kalan {n} balık hayatını kaybetti. Her gün Günün Görevi’ni tamamlayıp yem ver!', { n: a.kayip })}</div>` : '';
  goster(`<div class="akv">
    <h2>🐠 ${tt('AKVARYUMUM')}</h2>
    <div class="akv-ozet">${tt('{n} / {t} tür', { n: akvTurSay(), t: BALIKLAR.length })} · ${tt('{n} balık', { n: akvAdet() })}</div>
    ${kayipNot}${akvDurumHtml()}
    ${balikDugmeHtml()}
    <div class="akv-sekmeler">${sekme}</div>
    <div class="akv-tank boy-${akvBoy}${aclar ? ' bulanik' : ''}">
      <div class="akv-su"></div><i class="akv-bitki b1"></i><i class="akv-bitki b2"></i><i class="akv-bitki b3"></i><div class="akv-kum"></div>
      ${[12, 34, 58, 81].map((x, i) => `<i class="akv-kab" style="left:${x}%;animation-delay:${-i * 1.4}s"></i>`).join('')}
      ${yuzen || `<div class="akv-bos">${tt('{a} boş. Bölüm bitir, balık tut!', { a: tt(A.ad) })}</div>`}
    </div>
    <div class="akv-koleksiyon">${koleksiyon}</div>
    <div class="row"><button class="sec" id="akv-geri">${tt('ANA MENÜ')}</button></div>
  </div>`, 'genis', 'akvaryum');
  if (a.kayip) { a.kayip = 0; kaydet(); }
  document.querySelectorAll('.akv-sekme').forEach(b => b.onclick = () => {
    const boy = b.dataset.boy; if (!akvAcik(boy)) { not(tt(AKVARYUMLAR.find(x => x.boy === boy).sart)); Ses.cal('tik', { ses: 0.4, hiz: 0.7 }); return; }
    Ses.cal('tik', { ses: 0.4 }); akvaryumAc(boy);
  });
  const g = $('#akv-gorev'); if (g) g.onclick = () => { Ses.cal('tik', { ses: 0.5 }); gorevBaslat(); };
  $('#akv-geri').onclick = () => acilisAc();
}

/* ---------------- OYUNUN AMACI (30 Kasım 2026, kullanıcı isteği) ----------------
   Oyunun başında bir kez (bu telefonda ilk açılışta: karşılamadan önce; eski oyuncuda ana menüden önce) yazılı ve sesli anlatılır.
   Ana menüdeki "🎯 Amaç" düğmesiyle yeniden açılır. Görüldü bilgisi cihazda (te_amac). */
const AMAC_SATIR = [
  ['📝', 'İngilizce cümleleri ve kelimeleri kurarak bölümleri bitir.'],
  ['🎣', 'Her bölümü bitirince bir balık tutarsın. Hangi balığın çıkacağı şansına bağlı!'],
  ['🐠', 'Tuttuğun balıklar akvaryumunda yüzer. Küçük, orta ve büyük balıklar için ayrı akvaryumların var.'],
  ['🍤', 'Balıklarını her gün Günün Görevi’ni tamamlayarak beslemelisin.'],
  ['⚠️', '3 gün beslemezsen bir balığın hayatını kaybeder.'],
  ['🏆', 'Ne kadar çok bölüm bitirirsen akvaryumun o kadar dolar!'],
];
function amacAc(sonra) {
  if (G.state !== 'menu') demo();
  Ses.muzik('menu'); Konus.sus();
  goster(`<div class="amac">
    <div class="amac-bas">🎯 ${tt('OYUNUN AMACI')}</div>
    <div class="amac-liste">${AMAC_SATIR.map(([i, m], n) => `<div class="amac-satir${n === 4 ? ' uyari' : ''}" style="animation-delay:${0.15 + n * 0.35}s"><i>${i}</i><span>${tt(m)}</span></div>`).join('')}</div>
    <button class="big" id="amac-tamam">${tt('ANLADIM, BAŞLA ▶')}</button>
    <button class="sec amac-dinle" id="amac-dinle">🔊 ${tt('Tekrar dinle')}</button></div>`, '', 'amac');
  const oku = () => yonergeSoyle(AMAC_SATIR.map(([, m]) => tt(m)).join(' '), { ham: true });
  oku();
  $('#amac-dinle').onclick = () => { sesAc(); Konus.sus(); oku(); };
  $('#amac-tamam').onclick = () => { sesAc(); Konus.sus(); Ses.cal('tik', { ses: 0.5 }); amacGorulduYap(); (sonra || acilisAc)(); };
}
