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
  const aday = BALIKLAR.filter(b => b.n === n && !b.krallik);   // krallık balıkları (hikaye.js) yalnız bölge sonunda verilir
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
    <div class="bt-balik boy-${b.boy}">${balikGorsel(b, 220)}</div>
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

/* =====================================================================
   AKVARYUM 2.0 (30 Kasım 2026, kullanıcı: "harika bir oyun, görseller en profesyonel")
   · Canlı tank: ışık huzmeleri, kabarcıklar, kum, zemin dekorları; balıklar farklı hız ve derinlikte yüzer (arkadakiler küçük ve soluk).
     Görseller sanat.js varsa SVG (balikSanat / dekorSanat), yoksa emoji.
   · Dekor dükkânı: 16 dekor jetonla alınır (ekonomi.js jetonHarca); her akvaryumda 6 zemin yuvası: SÜSLE → yuvaya dokun → dekor seç / kaldır.
   · Balığa dokun: zıplar ve balık kartı açılır (Türkçe / İngilizce ad, nadirlik, boy, adet, basit İngilizce cümle 🔊, ✏️ isim ver).
   · Yem: Günün Görevi bugün bittiyse akvaryumda bir kez "🍤 YEM VER" (yem taneleri düşer, balıklar koşar). Açlık kuralı aynı.
   · Akvaryum seviyesi 1–10: puan = tür × 3 + balık + dekor × 2. Seviye atlayınca kutlama; seviye arttıkça tankta daha çok ışık ve kabarcık.
   Kayıt (kayit.akvaryum): dekor { sahip: {id: adet}, yer: { k / o / b: [6 × id|null] } }, isim { tür: ad }, yemAnim: gün|null, sv: görülen seviye.
   ===================================================================== */
// her türün İngilizce adı ve kartta okunan basit cümle (A1–A2)
const BALIK_EK = {
  neon: ['Neon Tetra', 'The neon tetra has a bright blue stripe.', 'Neon tetranın parlak mavi bir şeridi var.'],
  lepistes: ['Guppy', 'Guppies have colorful tails.', 'Lepisteslerin rengârenk kuyrukları var.'],
  japon: ['Goldfish', 'My goldfish swims in a small bowl.', 'Japon balığım küçük bir kavanozda yüzer.'],
  palyaco: ['Clownfish', 'The clownfish lives in a sea anemone.', 'Palyaço balığı deniz şakayığında yaşar.'],
  zebra: ['Zebrafish', 'The zebrafish has black and white stripes.', 'Zebra balığının siyah beyaz çizgileri var.'],
  karides: ['Shrimp', 'The shrimp cleans the sand.', 'Karides kumu temizler.'],
  yengec: ['Crab', 'The crab walks sideways.', 'Yengeç yan yan yürür.'],
  melek: ['Angelfish', 'The angelfish has long fins.', 'Melek balığının uzun yüzgeçleri var.'],
  beta: ['Betta', 'The betta has a beautiful tail.', 'Beta balığının çok güzel bir kuyruğu var.'],
  denizanasi: ['Jellyfish', 'A jellyfish has no bones.', 'Denizanasının hiç kemiği yoktur.'],
  altintetra: ['Golden Tetra', 'The golden tetra shines like gold.', 'Altın tetra altın gibi parlar.'],
  kristal: ['Crystal Shrimp', 'This shrimp is very rare.', 'Bu karides çok nadirdir.'],
  balon: ['Pufferfish', 'The pufferfish can blow up like a ball.', 'Balon balığı top gibi şişebilir.'],
  cerrah: ['Surgeonfish', 'The surgeonfish eats plants.', 'Cerrah balığı bitki yer.'],
  papagan: ['Parrotfish', 'The parrotfish has a beak like a bird.', 'Papağan balığının kuş gibi bir gagası var.'],
  kalamar: ['Squid', 'The squid has ten arms.', 'Kalamarın on kolu var.'],
  ahtapot: ['Octopus', 'An octopus has eight arms.', 'Ahtapotun sekiz kolu var.'],
  istakoz: ['Lobster', 'The lobster has two big claws.', 'Istakozun iki büyük kıskacı var.'],
  kaplumbaga: ['Sea Turtle', 'Sea turtles can live for a long time.', 'Deniz kaplumbağaları çok uzun yaşayabilir.'],
  aslan: ['Lionfish', 'The lionfish has long, sharp spines.', 'Aslan balığının uzun, sivri dikenleri var.'],
  gokkusagi: ['Rainbow Octopus', 'This octopus can change its color.', 'Bu ahtapot rengini değiştirebilir.'],
  altinbalon: ['Golden Pufferfish', 'The golden pufferfish is very special.', 'Altın balon balığı çok özeldir.'],
  yunus: ['Dolphin', 'Dolphins are very clever.', 'Yunuslar çok zekidir.'],
  kopek: ['Shark', 'The shark swims very fast.', 'Köpek balığı çok hızlı yüzer.'],
  fok: ['Seal', 'The seal likes to play in the water.', 'Fok suda oynamayı sever.'],
  balina: ['Whale', 'The whale is a very big animal.', 'Balina çok büyük bir hayvandır.'],
  mavibalina: ['Blue Whale', 'The blue whale is the biggest animal in the world.', 'Mavi balina dünyanın en büyük hayvanıdır.'],
  cekic: ['Hammerhead Shark', 'This shark has a head like a hammer.', 'Bu köpek balığının çekiç gibi bir başı var.'],
  pembeyunus: ['Pink Dolphin', 'Pink dolphins live in rivers.', 'Pembe yunuslar nehirlerde yaşar.'],
  altinbalina: ['Golden Whale', 'The golden whale is a legend of the sea.', 'Altın balina denizin efsanesidir.'],
};
BALIKLAR.forEach(b => { const e = BALIK_EK[b.id]; if (e) { b.en = b.en || e[0]; b.cumle = b.cumle || [e[1], e[2]]; } });
// dekorlar: e emoji (sanat yoksa) · f fiyat (jeton) · y yükseklik (tankın %'si)
const DEKORLAR = [
  { id: 'yosun', ad: 'Yosun', e: '🌿', f: 20, y: 34 },
  { id: 'kabuk', ad: 'Deniz Kabuğu', e: '🐚', f: 25, y: 16 },
  { id: 'tas', ad: 'Renkli Taşlar', e: '🪨', f: 30, y: 16 },
  { id: 'yildiz', ad: 'Deniz Yıldızı', e: '⭐', f: 35, y: 16 },
  { id: 'yosun2', ad: 'Uzun Yosun', e: '🌱', f: 40, y: 46 },
  { id: 'mercan', ad: 'Pembe Mercan', e: '🪸', f: 50, y: 32 },
  { id: 'deniztakimi', ad: 'Deniz Şakayığı', e: '🌺', f: 60, y: 28 },
  { id: 'mercan2', ad: 'Turuncu Mercan', e: '🪸', f: 70, y: 36 },
  { id: 'istiridye', ad: 'İncili İstiridye', e: '🦪', f: 90, y: 20 },
  { id: 'sandik', ad: 'Hazine Sandığı', e: '💰', f: 110, y: 24 },
  { id: 'kopru', ad: 'Taş Kemer', e: '🌉', f: 130, y: 30 },
  { id: 'dalgic', ad: 'Dalgıç', e: '🤿', f: 150, y: 36 },
  { id: 'heykel', ad: 'Batık Heykel', e: '🗿', f: 180, y: 40 },
  { id: 'gemi', ad: 'Batık Gemi', e: '⛵', f: 220, y: 40 },
  { id: 'deniz_feneri', ad: 'Deniz Feneri', e: '🗼', f: 260, y: 50 },
  { id: 'kale', ad: 'Su Altı Kalesi', e: '🏰', f: 300, y: 46 },
];
const DEKOR_YUVA = 6, AKV_SEVIYE = [0, 5, 12, 22, 35, 50, 70, 95, 125, 160];
const dekorBul = id => DEKORLAR.find(d => d.id === id);
const sanatVar = () => typeof balikSanat === 'function' && typeof sanatResim === 'function';
// sanat.js SVG'si data URI olarak; tür başına bir kez üretilir (sanatResim bir <img> döndürür, src'si kullanılır)
const SANAT_URI = {};
function sanatUri(anahtar, f) { return SANAT_URI[anahtar] || (SANAT_URI[anahtar] = sanatResim(f()).src); }
function balikGorsel(b, w, ek) {   // akvaryum, kart, koleksiyon: SVG (sanat.js) ya da emoji
  if (sanatVar()) { try { return `<img class="bg-svg ${ek || ''}" alt="" draggable="false" src="${sanatUri('b:' + b.id, () => balikSanat(b.id, { w: 120 }))}">`; } catch (e) { } }
  return `<i class="bg-emo ${ek || ''}" style="filter:${balikFiltre(b)}">${b.e}</i>`;
}
function dekorGorsel(d) {
  if (typeof dekorSanat === 'function' && typeof sanatResim === 'function') { try { return `<img alt="" draggable="false" src="${sanatUri('d:' + d.id, () => dekorSanat(d.id))}">`; } catch (e) { } }
  return `<i>${d.e}</i>`;
}
function akvDekor() {
  const a = akv(), d = a.dekor || (a.dekor = { sahip: {}, yer: {} });
  if (!d.sahip) d.sahip = {}; if (!d.yer) d.yer = {};
  ['k', 'o', 'b'].forEach(b => { const y = Array.isArray(d.yer[b]) ? d.yer[b] : []; d.yer[b] = Array.from({ length: DEKOR_YUVA }, (_, i) => y[i] && dekorBul(y[i]) ? y[i] : null); });
  return d;
}
const dekorSahip = id => akvDekor().sahip[id] || 0;
const dekorYerde = id => ['k', 'o', 'b'].reduce((t, b) => t + akvDekor().yer[b].filter(x => x === id).length, 0);
const dekorBos = id => Math.max(0, dekorSahip(id) - dekorYerde(id));
const dekorToplam = () => DEKORLAR.reduce((t, d) => t + dekorSahip(d.id), 0);
function akvPuan() { return akvTurSay() * 3 + akvAdet() + dekorToplam() * 2; }
function akvSeviye(p) { p = p == null ? akvPuan() : p; let s = 1; AKV_SEVIYE.forEach((e, i) => { if (p >= e) s = i + 1; }); return s; }
function akvSeviyeOran() { const p = akvPuan(), s = akvSeviye(p); if (s >= AKV_SEVIYE.length) return 1; return (p - AKV_SEVIYE[s - 1]) / (AKV_SEVIYE[s] - AKV_SEVIYE[s - 1]); }

/* ---------------- akvaryum ekranı ---------------- */
let akvBoy = 'k', akvSusle = false;
function akvaryumAc(boy) {
  sesAc(); akvAclikIsle(); akvKartKapat();
  if (boy) akvBoy = boy; if (!akvAcik(akvBoy)) akvBoy = 'k';
  const a = akv(), ac = akvAclik(), aclar = !gorevBugunTamam() && ac >= 1, D2 = akvDekor();
  const sv = akvSeviye(), oran = akvSeviyeOran(), atladi = a.sv != null && sv > a.sv;
  if (a.sv !== sv) { a.sv = sv; kaydet(); }
  const sekme = AKVARYUMLAR.map(A => `<button class="akv-sekme${A.boy === akvBoy ? ' secili' : ''}${akvAcik(A.boy) ? '' : ' kilitli'}" data-boy="${A.boy}">${akvAcik(A.boy) ? A.i : '🔒'} ${tt(A.ad)} <small>${akvAdet(A.boy)}</small></button>`).join('');
  const A = AKVARYUMLAR.find(x => x.boy === akvBoy), turler = BALIKLAR.filter(b => b.boy === akvBoy);
  const bireyler = []; turler.forEach(b => { for (let i = 0; i < (a.b[b.id] || 0) && bireyler.length < AKV_GOSTER; i++) bireyler.push({ b, ilk: i === 0 }); });
  let tohum = 7; const r = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;   // yerleşim her açılışta aynı (rastgele akışı tüketmez)
  const svg = sanatVar();
  const yuzen = bireyler.map(({ b, ilk }) => {
    const z = r(), derin = z < 0.35 ? 'arka' : z > 0.75 ? 'on' : '', ad = ilk && a.isim && a.isim[b.id];
    return `<span class="akv-balik boy-${b.boy} ${derin}${aclar ? ' ac' : ''}${svg ? ' svg' : ''}" data-id="${b.id}" style="--y:${Math.round(6 + r() * 54)}%;--sure:${(10 + r() * 12).toFixed(1)}s;--gec:${(-r() * 20).toFixed(1)}s;--sal:${(1.6 + r() * 1.4).toFixed(1)}s"><b class="akv-yon">${balikGorsel(b, b.boy === "b" ? 160 : 110)}</b>${ad ? `<em class="akv-ad">${esc(ad)}</em>` : ''}</span>`;
  }).join('');
  const yuvalar = D2.yer[akvBoy].map((id, i) => { const d = id && dekorBul(id);
    return `<button class="akv-yuva${d ? ' dolu' : ''}" data-i="${i}" style="left:${((i + 0.5) * 100 / DEKOR_YUVA).toFixed(2)}%;--h:${d ? d.y : 20}%" aria-label="${tt('Dekor yeri {n}', { n: i + 1 })}">${d ? dekorGorsel(d) : '<b>+</b>'}</button>`; }).join('');
  const kabN = 4 + sv, kab = Array.from({ length: kabN }, (_, i) => `<i class="akv-kab" style="left:${Math.round(4 + (i * 83) % 92)}%;animation-delay:${(-i * 0.9).toFixed(1)}s;animation-duration:${(3.5 + (i % 4) * 0.8).toFixed(1)}s;--k:${6 + (i % 3) * 3}px"></i>`).join('');
  const isik = Array.from({ length: Math.min(5, 1 + Math.floor(sv / 2)) }, (_, i) => `<i class="akv-isik" style="left:${10 + i * 19}%;animation-delay:${-i * 1.7}s"></i>`).join('');
  const koleksiyon = turler.map(b => { const n = a.b[b.id] || 0, N = NADIRLIK[b.n] || NADIRLIK[0];
    return `<button class="akv-tur${n ? '' : ' yok'}" data-id="${b.id}" style="--n:${N.renk}">${n ? balikGorsel(b, 90) : '<i class="bg-emo">❔</i>'}<b>${n ? esc(tt(b.ad)) : '???'}</b><small>${tt(N.ad)}${n > 1 ? ' · ×' + n : ''}</small></button>`; }).join('');
  const kayipNot = a.kayip ? `<div class="akv-durum cok-ac">😢 ${tt('Aç kalan {n} balık hayatını kaybetti. Her gün Günün Görevi’ni tamamlayıp yem ver!', { n: a.kayip })}</div>` : '';
  const yemVar = gorevBugunTamam() && a.yemAnim !== bugunAnahtar() && akvAdet(akvBoy) > 0;
  goster(`<div class="akv">
    <div class="akv-bas"><h2>🐠 ${tt('AKVARYUMUM')}</h2><span class="akv-sv">${tt('Sv. {n}', { n: sv })} ⭐</span></div>
    <div class="akv-svcubuk" title="${tt('Akvaryum seviyesi')}"><u style="width:${Math.round(oran * 100)}%"></u></div>
    <div class="akv-ozet">${tt('{n} / {t} tür', { n: akvTurSay(), t: BALIKLAR.length })} · ${tt('{n} balık', { n: akvAdet() })} · ${tt('{n} dekor', { n: dekorToplam() })} · 🪙 ${kayit.jeton || 0}</div>
    ${kayipNot}${akvDurumHtml()}
    ${balikDugmeHtml()}
    <div class="akv-sekmeler">${sekme}</div>
    <div class="akv-tank boy-${akvBoy}${aclar ? ' bulanik' : ''}${akvSusle ? ' susle' : ''} sv${sv}" id="akv-tank">
      <div class="akv-arka"></div>${isik}<div class="akv-su"></div><div class="akv-kum"></div>
      ${kab}
      <div class="akv-yuvalar">${yuvalar}</div>
      ${yuzen || `<div class="akv-bos">${tt('{a} boş. Bölüm bitir, balık tut!', { a: tt(A.ad) })}</div>`}
      <div class="akv-cam"></div>
    </div>
    <div class="akv-arac">
      ${yemVar ? `<button class="big akv-yem" id="akv-yem">🍤 ${tt('YEM VER')}</button>` : ''}
      <button class="sec" id="akv-susle">${akvSusle ? '✔ ' + tt('BİTTİ') : '🎨 ' + tt('SÜSLE')}</button><button class="sec" id="akv-dukkan">🛒 ${tt('DÜKKÂN')}</button>
    </div>
    ${akvSusle ? `<p class="akv-ipucu">${tt('Kumun üstündeki bir yere dokun, dekor koy ya da kaldır.')}</p>` : ''}
    <div class="akv-koleksiyon">${koleksiyon}</div>
    <div class="row"><button class="sec" id="akv-geri">${tt('ANA MENÜ')}</button></div>
  </div>`, 'genis', 'akvaryum');
  if (a.kayip) { a.kayip = 0; kaydet(); }
  document.querySelectorAll('.akv-sekme').forEach(b => b.onclick = () => {
    const boy = b.dataset.boy; if (!akvAcik(boy)) { not(tt(AKVARYUMLAR.find(x => x.boy === boy).sart)); Ses.cal('tik', { ses: 0.4, hiz: 0.7 }); return; }
    Ses.cal('tik', { ses: 0.4 }); akvaryumAc(boy);
  });
  document.querySelectorAll('.akv-balik').forEach(e => e.onclick = ev => { ev.stopPropagation(); akvBalikDokun(e); });
  document.querySelectorAll('.akv-tur:not(.yok)').forEach(e => e.onclick = () => { Ses.cal('tik', { ses: 0.4 }); akvKartAc(e.dataset.id); });
  document.querySelectorAll('.akv-yuva').forEach(e => e.onclick = ev => { ev.stopPropagation(); if (!akvSusle) { akvSusle = true; akvaryumAc(); return; } akvYuvaSec(+e.dataset.i); });
  const g = $('#akv-gorev'); if (g) g.onclick = () => { Ses.cal('tik', { ses: 0.5 }); gorevBaslat(); };
  const y = $('#akv-yem'); if (y) y.onclick = () => { sesAc(); akvYemVer(); };
  $('#akv-susle').onclick = () => { Ses.cal('tik', { ses: 0.45 }); akvSusle = !akvSusle; akvaryumAc(); };
  $('#akv-dukkan').onclick = () => { Ses.cal('tik', { ses: 0.45 }); akvSusle = false; dekorDukkanAc(); };
  $('#akv-geri').onclick = () => { akvSusle = false; acilisAc(); };
  if (atladi) setTimeout(() => { if (ekran !== 'akvaryum') return; Ses.cal('zafer', { ses: 0.6 }); Yerel.titret('basari'); akvKutla(tt('AKVARYUM SEVİYE {n}!', { n: sv })); }, 350);
}
function akvKutla(metin) {
  const t = $('#akv-tank'); if (!t) { not(metin); return; }
  const e = document.createElement('div'); e.className = 'akv-kutla'; e.innerHTML = `<b>${esc(metin)}</b>`;
  for (let i = 0; i < 16; i++) { const k = document.createElement('i'); k.style.left = (5 + Math.random() * 90) + '%'; k.style.animationDelay = (Math.random() * 0.6).toFixed(2) + 's'; e.appendChild(k); }
  t.appendChild(e); setTimeout(() => e.remove(), 2600);
}

/* ---------------- balığa dokun: zıpla ve kart ---------------- */
function akvBalikDokun(e) {
  e.classList.remove('zipla'); void e.offsetWidth; e.classList.add('zipla');
  Ses.cal('kelime', { ses: 0.45, hiz: 1.2 + Math.random() * 0.3 }); Yerel.titret('hafif');
  setTimeout(() => { if (ekran === 'akvaryum') akvKartAc(e.dataset.id); }, window.__balikHizli ? 0 : 260);
}
let akvKartEl = null;
function akvKartKapat() { if (akvKartEl) { akvKartEl.remove(); akvKartEl = null; } }
function akvKartAc(id, isimModu) {
  const b = balikBul(id); if (!b) return;
  akvKartKapat();
  const a = akv(), n = a.b[id] || 0, N = NADIRLIK[b.n] || NADIRLIK[0], ad = a.isim && a.isim[id];
  akvKartEl = document.createElement('div'); akvKartEl.id = 'akv-kart';
  const tr = tt(b.ad), en = b.en || '';
  akvKartEl.innerHTML = `<div class="ak-kutu" role="dialog" aria-modal="true" style="--n:${N.renk}">
    <button class="ak-x" id="akk-x" aria-label="${tt('Kapat')}">✕</button>
    <div class="ak-isik"></div>
    <div class="ak-resim boy-${b.boy}">${balikGorsel(b, 220)}</div>
    ${ad ? `<div class="ak-isim">“${esc(ad)}”</div>` : ''}
    <h3>${esc(tr)}</h3>${en && en !== tr ? `<div class="ak-en" lang="en">${esc(en)}</div>` : ''}
    <div class="bt-etiket"><span style="--n:${N.renk}">${tt(N.ad)}</span><span>${tt(b.boy === 'k' ? 'Küçük' : b.boy === 'o' ? 'Orta boy' : 'Büyük')}</span><span>×${n}</span></div>
    ${b.cumle ? `<div class="ak-cumle"><b lang="en">${esc(b.cumle[0])}</b><small>${esc(b.cumle[1])}</small><button class="sec" id="akk-dinle">🔊 ${tt('Dinle')}</button></div>` : ''}
    ${isimModu ? `<div class="ak-isimver"><input id="akk-ad" class="giris" maxlength="12" placeholder="${tt('İsim (en çok 12 harf)')}" value="${esc(ad || '')}" autocomplete="off" enterkeyhint="done"><button class="big" id="akk-kaydet">${tt('KAYDET')}</button></div>`
      : n ? `<button class="sec" id="akk-isim">✏️ ${tt(ad ? 'İsmini değiştir' : 'İsim ver')}</button>` : ''}
  </div>`;
  document.body.appendChild(akvKartEl);
  akvKartEl.onclick = ev => { if (ev.target === akvKartEl) akvKartKapat(); };
  $('#akk-x').onclick = () => { Ses.cal('tik', { ses: 0.4 }); akvKartKapat(); };
  const dn = $('#akk-dinle'); if (dn) dn.onclick = () => { sesAc(); Konus.soyle(b.cumle[0], { zorla: true, hiz: 0.9 }); };
  const ib = $('#akk-isim'); if (ib) ib.onclick = () => { Ses.cal('tik', { ses: 0.4 }); akvKartAc(id, true); };
  const kb = $('#akk-kaydet');
  if (kb) {
    const inp = $('#akk-ad'); setTimeout(() => { try { inp.focus(); } catch (e) { } }, 50);
    const kaydetF = () => { const r = akvIsimUygun(inp.value); if (r.hata) { not(r.hata); return; } akvIsimVer(id, r.ad); Ses.cal('yukselis', { ses: 0.5 }); akvKartKapat(); if (ekran === 'akvaryum') akvaryumAc(); };
    kb.onclick = kaydetF; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); kaydetF(); } };
  }
}
// isim: harf, rakam, boşluk; en çok 12; uygunsuz kelime yok (çocuklar oynuyor)
const AKV_YASAK = ['salak', 'aptal', 'gerizekal', 'ahmak', 'mal', 'amk', 'aq', 'oç', 'piç', 'pic', 'sik', 'yarrak', 'göt', 'got', 'orospu', 'kahpe', 'şerefsiz', 'pezevenk', 'idiot', 'stupid', 'damn', 'fuck', 'shit', 'bitch', 'ass', 'sex', 'seks', 'dick', 'kill', 'öl', 'gebers'];
function akvIsimUygun(ham) {
  const ad = String(ham || '').replace(/\s+/g, ' ').trim();
  if (!ad) return { hata: tt('Bir isim yaz.') };
  if (ad.length > 12) return { hata: tt('İsim en çok 12 harf olabilir.') };
  if (!/^[\p{L}\p{N} ]+$/u.test(ad)) return { hata: tt('İsimde yalnız harf ve rakam olabilir.') };
  const kucuk = ad.toLocaleLowerCase('tr'), kelimeler = kucuk.split(' ');
  if (AKV_YASAK.some(y => kelimeler.indexOf(y) >= 0 || (y.length >= 4 && kucuk.replace(/ /g, '').indexOf(y) >= 0))) return { hata: tt('Bu isim olmaz. Başka bir isim seç.') };
  return { ad };
}
function akvIsimVer(id, ad) { const a = akv(); a.isim = a.isim || {}; a.isim[id] = ad; kaydet(); }

/* ---------------- dekor yuvası: seç / kaldır ---------------- */
function akvYuvaSec(i) {
  akvKartKapat();
  const D2 = akvDekor(), simdi = D2.yer[akvBoy][i], secenek = DEKORLAR.filter(d => dekorBos(d.id) > 0 && d.id !== simdi);
  akvKartEl = document.createElement('div'); akvKartEl.id = 'akv-kart';
  akvKartEl.innerHTML = `<div class="ak-kutu ak-secim" role="dialog" aria-modal="true">
    <button class="ak-x" id="akk-x" aria-label="${tt('Kapat')}">✕</button>
    <h3>${tt('Buraya ne koyalım?')}</h3>
    <div class="ak-dekorlar">${secenek.map(d => `<button class="ak-dekor" data-id="${d.id}">${dekorGorsel(d)}<b>${tt(d.ad)}</b><small>×${dekorBos(d.id)}</small></button>`).join('')
      || `<p class="ak-bos">${tt('Koyacak dekorun yok. Dükkândan dekor al!')}</p>`}</div>
    <div class="row">${simdi ? `<button class="sec" id="akk-kaldir">🗑 ${tt('Kaldır')}</button>` : ''}<button class="sec" id="akk-dukkan">🛒 ${tt('DÜKKÂN')}</button></div>
  </div>`;
  document.body.appendChild(akvKartEl);
  akvKartEl.onclick = ev => { if (ev.target === akvKartEl) akvKartKapat(); };
  $('#akk-x').onclick = () => akvKartKapat();
  akvKartEl.querySelectorAll('.ak-dekor').forEach(b => b.onclick = () => { D2.yer[akvBoy][i] = b.dataset.id; kaydet(); Ses.cal('al', { ses: 0.6 }); akvKartKapat(); akvaryumAc(); });
  const k = $('#akk-kaldir'); if (k) k.onclick = () => { D2.yer[akvBoy][i] = null; kaydet(); Ses.cal('geri', { ses: 0.45 }); akvKartKapat(); akvaryumAc(); };
  $('#akk-dukkan').onclick = () => { akvKartKapat(); akvSusle = false; dekorDukkanAc(); };
}

/* ---------------- dekor dükkânı ---------------- */
function dekorDukkanAc() {
  akvKartKapat();
  goster(`<div class="akv dukkan">
    <div class="akv-bas"><h2>🛒 ${tt('DEKOR DÜKKÂNI')}</h2><span class="akv-sv">🪙 ${kayit.jeton || 0}</span></div>
    <p class="akv-ozet">${tt('Jetonla dekor al, akvaryumuna yerleştir. Her dekor akvaryum seviyeni yükseltir.')}</p>
    <div class="ds-liste">${DEKORLAR.map(d => { const n = dekorSahip(d.id), yeter = (kayit.jeton || 0) >= d.f;
      return `<button class="ds-urun${yeter ? '' : ' pahali'}" data-id="${d.id}"><span class="ds-resim">${dekorGorsel(d)}</span><b>${tt(d.ad)}</b>${n ? `<em>${tt('Sende: {n}', { n })}</em>` : ''}<span class="ds-fiyat">🪙 ${d.f}</span></button>`; }).join('')}</div>
    <div class="row"><button class="sec" id="ds-geri">🐠 ${tt('AKVARYUMA DÖN')}</button></div>
  </div>`, 'genis', 'dekorDukkan');
  card.querySelectorAll('.ds-urun').forEach(b => b.onclick = () => dekorAl(b.dataset.id));
  $('#ds-geri').onclick = () => akvaryumAc();
}
function dekorAl(id) {
  const d = dekorBul(id); if (!d) return false;
  if (!jetonHarca(d.f, 'dekor_' + id)) return false;   // yetmezse ekonomi.js uyarır
  const D2 = akvDekor(); D2.sahip[id] = (D2.sahip[id] || 0) + 1;
  const bos = D2.yer[akvBoy].indexOf(null); if (bos >= 0) D2.yer[akvBoy][bos] = id;   // ilk boş yere hemen yerleşir
  kaydet(); Ses.cal('yukselis', { ses: 0.55 }); Yerel.titret('basari');
  not(tt('{d} alındı!', { d: tt(d.ad) }) + (bos >= 0 ? ' ' + tt('Akvaryumuna yerleşti.') : ''));
  if (ekran === 'dekorDukkan') dekorDukkanAc();
  return true;
}

/* ---------------- yem verme animasyonu (Günün Görevi tamamlanınca, günde bir) ---------------- */
function akvYemVer() {
  const a = akv(), t = $('#akv-tank'); if (!t || a.yemAnim === bugunAnahtar()) return;
  a.yemAnim = bugunAnahtar(); kaydet();
  const btn = $('#akv-yem'); if (btn) btn.remove();
  const tr = t.getBoundingClientRect(), hx = 30 + Math.random() * 40;
  for (let i = 0; i < 14; i++) {
    const y = document.createElement('i'); y.className = 'akv-yemtane';
    y.style.left = (hx + (Math.random() - 0.5) * 26).toFixed(1) + '%'; y.style.animationDelay = (i * 0.07).toFixed(2) + 's';
    t.appendChild(y); setTimeout(() => y.remove(), 3400);
  }
  Ses.cal('dus', { ses: 0.5 });
  t.querySelectorAll('.akv-balik').forEach((e, i) => {
    const r = e.getBoundingClientRect(), x = r.left - tr.left, sag = (hx / 100) * tr.width > x;
    e.style.left = x + 'px'; e.style.top = (r.top - tr.top) + 'px'; e.style.animation = 'none';
    e.classList.add('yemde'); e.classList.toggle('sag', sag);
    requestAnimationFrame(() => { e.style.left = `calc(${hx}% - ${r.width / 2}px + ${((i % 5) - 2) * 9}px)`; e.style.top = `calc(${55 + (i % 3) * 8}% - ${r.height / 2}px)`; });
  });
  setTimeout(() => { if (ekran === 'akvaryum') { Ses.cal('yukselis', { ses: 0.5 }); akvKutla(tt('Balıklar doydu!')); } }, 1900);
  setTimeout(() => { if (ekran === 'akvaryum' && !akvKartEl) akvaryumAc(); }, 4300);
}
// geri tuşu (screens.js panelGeri): açık kart önce kapanır; dekor dükkânından akvaryuma dönülür
setTimeout(() => {
  if (typeof panelGeri !== 'function') return;
  const eskiGeri = panelGeri;
  panelGeri = function () { if (akvKartEl) { akvKartKapat(); return; } if (ekran === 'dekorDukkan') { akvaryumAc(); return; } return eskiGeri.apply(this, arguments); };
}, 0);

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
