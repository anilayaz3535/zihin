/* =====================================================================
   CÜMLE ÇARKI · ÇEKİRDEK & KUYRUK (Core & Tail): İngilizce düşünme sırası
   ---------------------------------------------------------------------
   Amaç: kural ezberletmeden İngilizce ile Türkçe arasındaki sıra farkını hissettirmek.
     İngilizce: önce ÇEKİRDEK (Kim + Ne yaptı + Neyi), sonra KUYRUK (Nasıl → Kiminle → Nerede → Ne zaman),
                en sonda BAĞLAÇ + ek öbek (because / when / if / so / to)
     Türkçe   : ayrıntılar önde, yüklem sonda

   EKRAN (tasarıma göre)
     · Üst: Türkçe hedef cümle ve görev.
     · Sol: DÜŞÜNCE ÇARKI. Dilimler: Çekirdek, Kuyruk, Bağlaçlı Uzun Cümle, Bağlaç, Kamera Odak, Hata Avcısı.
       Çark o anki aşamaya döner.
     · Orta: 3 aşamalı şerit: 1. ÇEKİRDEK · 2. KUYRUK · 3. BAĞLAÇ & EK UZANTI.
       Geniş ekranda yan yana, telefonda alt alta durur.
     · Alt: KELİME VE ÖBEK HAVUZU, tek satırlık İPUCU çubuğu, KONTROL ET (aşamayı kilitler) ve İPUCU AL.

   TUR TÜRLERİ (bir oturum 8 tur)
     kur      Çekirdek → KONTROL ET (kilit) → Kuyruk → kilit → [Bağlaç].
              · Blok sürüklenip bir yuvaya bırakılır ya da dokunulunca ilk boş yuvaya gider.
              · Yanlış yuvadaki blok yaylanıp havuza döner; altta tek satır ipucu çıkar.
              · Üstteki KAMERA, cümleyi çekirdekten başlatır ve her ayrıntıda geri çekilerek sahneyi genişletir.
              · Tur sonunda TÜRKÇE SIRA AYNASI.
     bag      Bağlaçlı uzun cümle: kur + 3. aşama. Sonunda virgül farkı gösterilir (Because …, … / … because …).
     sira     (savSira) Cümle Türkçe alışkanlığıyla kurulmuş: fiil nesneden sonra. İki öbeğin yeri değiştirilir.
     fazla    (savFazla) Türkçede karşılığı olmayan fazladan kuyruk kelimesine dokunulur.
     eslesme  (savEslesme) Yer değiştirmiş iki Türkçe anlam düzeltilir.

   VERİ (geriye dönük uyumlu; yeni elle veri gerekmez)
     Cümleler veri/icerik.js ve veri/dizilis.js'ten türetilir ([rol, İngilizce, Türkçe] öbekleri).
     Doğruluk için yalnız kalıba TAM uyanlar alınır (sıkı süzgeç: kayitKur):
       · Ana cümle: S V [O] + kuyruk. Fiil bir eylem olmalı (çarkın sorusu "NE YAP…?"); "is happy" gibi olma cümleleri alınmaz.
         Kuyruk rolleri nasil / kiminle / P / T; her rol en çok bir kez ve doğal sırada.
         kiminle: dizilişte 'nasil' olan, çarkın soru mantığında KİMİNLE? sorusunu cevaplayan öbek.
       · Bağlaçlı cümle: ana cümle + because / when / if / so + öznesi ve fiili olan tek yan cümle.
         if yalnız koşul anlamında (-sa/-se) alınır; "asked me if" alınmaz. so yalnız "bu yüzden" anlamında alınır.
         ("to" amacı dizilişte bağlaç olarak işaretli değil; yalnız elle kayıtla gelir.)
       · Öbeklerin İngilizcesi birleşince cümleyi verir.
       · Öbeklerin Türkçesi Türkçe cümlede birer kez geçer (düşen özne zamiri hariç).
       · Çarkın soru mantığı (dzSorular) her öbeğe tek soru verir.
     Elle kayıt (isteğe bağlı): window.NE_CEKIRDEK (veri/cekirdek.js; şema orada). Aynı denetimden geçer.

   SES
     ses/y/*.mp3 yalnız kayıttaki söz o ana uyuyorsa çalınır (yonergeSoyle; metin birebir eşleşmeli):
       yonerge-kur (kur turu başı), yonerge-savSira, yonerge-savFazla, yonerge-savEslesme.
     Öteki anlarda telefonun sesi kullanılır.
     yonerge-ters ("Türkçesini yaz. Harfleri…"), rehber-* ve nasil-* başka ekranları anlattığı için bağlanmadı.

   BAĞLANTI (cark1.html)
     · </body> öncesinde: <script src="veri/cekirdek.js"> ve <script src="core-tail-mode.js">.
     · Antrenman ekranında "ÇEKİRDEK & KUYRUK" düğmesi (girisSecimAc).
     · panelGeri'de 'cekirdek' ekranı.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------------- sabitler ---------------- */
  const KUYRUK_SIRA = { nasil: 1, kiminle: 2, P: 3, T: 4 };
  const CEKIRDEK = { S: 1, V: 1, O: 1 };
  const ROL_AD = { nasil: 'nasıl', kiminle: 'kiminle', P: 'nerede', T: 'ne zaman' };
  const ZAMIR = ['ben', 'sen', 'o', 'biz', 'siz', 'onlar'];
  const BAGLAC = ['because', 'when', 'if', 'so', 'to'];
  const BAG_ON = { because: 1, when: 1, if: 1, to: 1 };   // başa alınabilir (virgül farkı gösterilir); so başa alınmaz
  const BAG_CELDIRICI = { because: 'so', so: 'because', when: 'so', if: 'so', to: 'so' };   // anlamca açıkça uymayan
  const BAG_TANIM = { because: 'because = çünkü, -dığı için (neden)', so: 'so = bu yüzden (sonuç)', when: 'when = -dığında, -ince (zaman)', if: 'if = -sa, -se (koşul)', to: 'to = -mak için (amaç)' };
  const BAG_YUVA = { because: 'NEDEN?', so: 'SONUÇ NE?', when: 'NE ZAMAN?', if: 'HANGİ KOŞULDA?', to: 'NE İÇİN?' };
  const TUR_PLANI = ['kasa', 'kasa', 'kasa'];   // son tur: Çevir Bul Kasası (ödül: Macera Sandığı)
  // Kasa ödülü (12 Aralık 2026: olta yerine): seviyeye göre Macera Sandığı (cark1.html kahraman bölümü). Günde en çok OLTA_GUN_SINIR sandık.
  const OLTA_BOY = { A1: 'tahta', A2: 'tahta', B1: 'gumus', B2: 'gumus', C1: 'altin', C2: 'altin' };
  const OLTA_AD = { tahta: 'Tahta Sandık', gumus: 'Gümüş Sandık', altin: 'Altın Sandık' };
  const OLTA_GUN_SINIR = 3;
  const KILIT_AD = { cek: 'Çekirdek', kuy: 'Kuyruk', bag: 'Bağlaç' };
  const CARK = [   // Düşünce Çarkı dilimleri (tasarımdaki sıra ve renkler)
    { k: 'cek', ad: 'Çekirdek', alt: '(Core)', r: '#2f8fe0' },
    { k: 'kuy', ad: 'Kuyruk', alt: '(Tail)', r: '#8e4fd0' },
    { k: 'uzun', ad: 'Bağlaçlı', alt: 'Uzun Cümle', r: '#e2458f' },
    { k: 'bag', ad: 'Bağlaç', alt: '(Connector)', r: '#f08a2c' },
    { k: 'kamera', ad: 'Kamera', alt: 'Odak', r: '#4a4fb8' },
    { k: 'hata', ad: 'Hata', alt: 'Avcısı', r: '#2fa36b' }
  ];
  // Sesli yönergeler: metin ses/y/*.mp3 kaydıyla BİREBİR aynıysa hazır ses çalar (YONERGE_SES), değilse telefonun sesi
  const SES = {
    kur: 'Cümle kur. İngilizce kelimeleri sırayla yan yana diz.',                    // yonerge-kur.mp3
    sira: 'Hatayı bul. Yer değiştirecek iki kelimeyi birbirinin üstüne kaydır.',     // yonerge-savSira.mp3
    fazla: 'Hatayı bul. Fazla kelimeye dokun.',                                      // yonerge-savFazla.mp3
    eslesme: 'Hatayı bul. Doğru anlamı yanlış eşleşmenin üstüne kaydır.',            // yonerge-savEslesme.mp3
    bag: 'Şimdi bağlacı ve ek öbeği tak.'                                            // hazır kaydı yok: telefonun sesi
  };
  const IPUCU = {
    kuyrukErken: 'Önce çekirdek: Kim + Ne yaptı + Neyi. Ayrıntılar sonra.',
    bagErken: 'Bağlaç en sona gelir: önce çekirdek ve kuyruk.',
    ozneOnce: 'Çekirdek özneyle başlar: önce kim / ne?',
    fiilOzneden: 'Fiil özneden sonra gelir; Türkçedeki gibi sona kalmaz.',
    nesneFiilden: 'Nesne fiilin hemen arkasına gelir.',
    kilitle: 'Çekirdek tamam! KONTROL ET ile kilitle.',
    kuyKilitle: 'Kuyruk tamam! KONTROL ET ile kilitle.',
    bagBitir: 'Bağlaç tamam! KONTROL ET ile bitir.'
  };

  const kucuk = s => String(s || '').toLocaleLowerCase('tr-TR');
  const sade = s => kucuk(s).replace(/[.!?,;:"“”]/g, '').replace(/\s+/g, ' ').trim();
  const kacis = k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const kelimeVar = (metin, k) => new RegExp('(^| )' + kacis(k) + '( |$)').test(metin);
  // öbeği yalnız tam kelime sınırlarında arar ("ben", "beni" içinde bulunmaz); bulunduğu yer ya da -1
  function kelimeBul(metin, k, bas) {
    for (let a = metin.indexOf(k, bas); a >= 0; a = metin.indexOf(k, a + 1)) {
      const b = a + k.length;
      if ((a === 0 || metin[a - 1] === ' ') && (b === metin.length || metin[b] === ' ')) return a;
    }
    return -1;
  }
  const soruYaz = s => { const x = kucuk(s); return x.charAt(0).toLocaleUpperCase('tr-TR') + x.slice(1); };
  const trBuyuk = s => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
  const genelSoru = r => ({ S: 'KİM?', V: 'NE YAPTI?', O: 'NEYİ?', nasil: 'NASIL?', kiminle: 'KİMİNLE?', P: 'NEREDE?', T: 'NE ZAMAN?' }[r]);

  /* ---------------- veri ---------------- */
  // tr, en: cümle; gr: [[rol, İngilizce, Türkçe], ...] (dizilis.js biçimi; bağlaç rolü 'baglac'); elleBag: elle kayıttaki bağlaç.
  // Kalıba uymazsa null. Dönen kayıt:
  //   { kimlik, tr, en, oz: [{ rol, en, tr, soru, cek, trYok }], cj, trSira|null, bag|null }
  //   bag: { k, en, tr, yan: { en, tr }, ana, yanCumle, son, virgul }
  function kayitKur(tr, en, gr, kimlik, elleBag) {
    if (!gr || gr.length < 2) return null;
    const bi = gr.findIndex(g => g[0] === 'baglac');
    let bag = null, ana = gr;
    if (bi >= 0) {   // bağlaçlı: ana cümle + tek bağlaç + öznesi ve fiili olan yan cümle
      const k = kucuk(gr[bi][1]), yan = gr.slice(bi + 1);
      if (!BAGLAC.includes(k) || bi < 2 || yan.some(g => g[0] === 'baglac') || !yan.some(g => g[0] === 'S') || !yan.some(g => g[0] === 'V')) return null;
      bag = { k, en: gr[bi][1], tr: gr[bi][2], yan: { en: yan.map(g => g[1]).join(' '), tr: yan.map(g => g[2]).join(' ') } };
      ana = gr.slice(0, bi);
    } else if (elleBag) bag = Object.assign({}, elleBag);
    // bağlacın anlamı Türkçe karşılığından doğrulanır:
    //   if   yalnız koşul (-sa/-se…); "asked me if" (-ıp -madığını) koşul değildir, başa alınamaz
    //   so   yalnız sonuç (bu yüzden); "so it isn't too bright" (-acak şekilde) amaçtır
    if (bag && bag.k === 'if' && (!/s[ae]/.test(bag.tr) || /[ıiuü]p\b/.test(bag.tr))) return null;
    if (bag && bag.k === 'so' && !/(bu|o) (yüzden|nedenle)/.test(bag.tr)) return null;
    const rl = ana.map(g => g[0]);
    if (rl[0] !== 'S' || rl[1] !== 'V' || !rl.every(r => CEKIRDEK[r] || KUYRUK_SIRA[r])) return null;
    const cj = rl[2] === 'O' ? 3 : 2;
    if (rl.slice(cj).some(r => CEKIRDEK[r])) return null;
    if (!bag && rl.length === cj) return null;   // bağlaçsız turda en az bir kuyruk öbeği gerekir
    // İngilizce: öbekler birleşince cümleyi vermeli
    const tumEn = ana.map(g => g[1]).concat(bag ? [bag.en, bag.yan.en] : []).join(' ');
    if (sade(tumEn) !== sade(en)) return null;
    // soru etiketleri (çarkın denetlenmiş mantığı) ve kiminle ayrımı
    let sorular = null;
    try {
      if (typeof dzSorular === 'function') sorular = dzSorular(bi >= 0 ? gr : ana.map(g => [g[0] === 'kiminle' ? 'nasil' : g[0], g[1], g[2]]));
    } catch (e) { sorular = null; }
    const oz = [];
    for (let i = 0; i < ana.length; i++) {
      const g = ana[i]; let soru = null, rol = g[0];
      if (sorular) {
        const s = sorular.filter(x => Math.floor(x.gi) === i).map(x => x.soru);
        if (s.length && s.every(x => x === s[0])) soru = s[0];
        if (!soru || !/\?$/.test(soru) || soru === 'YARDIMCI FİİL') return null;
      } else soru = genelSoru(rol);
      // çekirdek "Ne yaptı?" mantığı: yalnız eylem fiilleri (is happy → NASIL?, is an adult → NEDİR? gibi olma cümleleri alınmaz)
      if (rol === 'V' && sorular && !/^NE YAP/.test(soru)) return null;
      if (rol === 'nasil' && /^KİMİNLE\b/.test(soru)) rol = 'kiminle';
      if (rol === 'kiminle' && sorular && !/^KİMİNLE\b/.test(soru)) return null;
      oz.push({ rol, en: g[1], tr: g[2], soru, cek: !!CEKIRDEK[rol], trYok: false });
    }
    const ku = oz.slice(cj).map(o => KUYRUK_SIRA[o.rol]);
    for (let i = 1; i < ku.length; i++) if (ku[i] <= ku[i - 1]) return null;
    // Türkçe sıra (ayna): ana cümle öbeklerinin Türkçesi cümlede birer kez geçer; özne zamiri düşmüş olabilir
    const t = sade(tr), poz = []; let trTamam = true;
    for (let i = 0; i < oz.length; i++) {
      const p = sade(oz[i].tr); if (!p || /^\(/.test(oz[i].tr)) { trTamam = false; break; }
      const a = kelimeBul(t, p, 0);
      if (a < 0) {
        if (oz[i].rol === 'S' && ZAMIR.includes(p) && !kelimeVar(t, p)) { oz[i].trYok = true; poz.push({ i, yok: true }); continue; }
        trTamam = false; break;
      }
      if (kelimeBul(t, p, a + 1) >= 0) { trTamam = false; break; }
      poz.push({ i, a, b: a + p.length });
    }
    let trSira = null;
    if (trTamam) {
      const v = poz.filter(x => !x.yok).sort((x, y) => x.a - y.a);
      if (v.every((x, k) => !k || x.a >= v[k - 1].b)) trSira = poz.filter(x => x.yok).map(x => x.i).concat(v.map(x => x.i));
    }
    if (!bag && !trSira) return null;   // bağlaçsız turun özü aynadır: Türkçe sıra kesin olmalı
    if (bag) {   // virgül farkı için cümleyi bağlaçtan böl (asıl noktalamayla)
      const m = String(en).trim().match(new RegExp('^(.*?)(,?) ' + kacis(bag.en) + ' (.*)([.])$', 'i'));
      if (!m || sade(m[3]) !== sade(bag.yan.en)) return null;
      bag.ana = m[1]; bag.yanCumle = m[3]; bag.son = m[4]; bag.virgul = !!m[2];
    }
    return { kimlik, tr, en, oz, cj, trSira, bag };
  }

  const ONB = {};
  function havuz(lvl) {
    if (ONB[lvl]) return ONB[lvl];
    const out = [], ekle = r => { if (r) { r.lvl = lvl; out.push(r); } };
    if (SEVIYELER.includes(lvl)) seviyeRakipleri(lvl).forEach(rk => cumleler(rk.id).forEach(s => {
      const dz = dizilisHazir(s); if (!dz) return;
      ekle(kayitKur(s.tr, s.en, dz.split('¦').map(q => q.split('§')), rk.id + ':' + s.i));
    }));
    (window.NE_CEKIRDEK || []).forEach(k => { if (k.lvl === lvl) ekle(elleKayit(k)); });
    return (ONB[lvl] = out);
  }
  // NE_CEKIRDEK kaydı (şema: veri/cekirdek.js) → aynı denetim
  const ROL_ESLE = { S: 'S', V: 'V', O: 'O', nasil: 'nasil', kiminle: 'kiminle', nerede: 'P', P: 'P', ne_zaman: 'T', T: 'T' };
  function elleKayit(k) {
    if (!k || !Array.isArray(k.core) || !Array.isArray(k.tail)) return null;
    const gr = k.core.concat(k.tail).map(p => [ROL_ESLE[p.role] || p.role, p.en, p.tr]);
    const c = (k.connectors || [])[0];
    const bag = c && c.clause ? { k: kucuk(c.word), en: c.word, tr: c.tr, yan: { en: c.clause.en, tr: c.clause.tr } } : null;
    if (bag && !BAGLAC.includes(bag.k)) { console.warn('NE_CEKIRDEK: bilinmeyen bağlaç', k.id, c.word); return null; }
    const r = kayitKur(k.tr, k.en, gr, k.id || ('elle:' + k.en), bag);
    if (!r) { console.warn('NE_CEKIRDEK kaydı süzgeçten geçmedi:', k.id || k.en); return null; }
    if (Array.isArray(k.trOrderMirror) && r.trSira && k.trOrderMirror.join() !== r.trSira.join()) console.warn('NE_CEKIRDEK trOrderMirror Türkçe cümleyle uyuşmuyor; cümleden çıkarılan sıra kullanılıyor:', k.id);
    return r;
  }

  /* ---------------- stil (ayrı blok: yalnız .ck2 altında) ---------------- */
  const CSS = `
  #ov.ck2-ust{z-index:35}
  .card.ck2-kart{max-width:min(1180px,97vw);padding:12px 12px 14px}
  .ck2{text-align:left;color:#fff;font-family:Fredoka,Poppins,sans-serif;position:relative}
  .ck2 .ust{display:flex;align-items:center;gap:8px;margin-bottom:8px}
  .ck2 .ust .bas{flex:1;min-width:0}
  .ck2 .ust .bas b{display:block;font:800 15px/1.15 Fredoka,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ck2 .noktalar{display:flex;gap:4px;align-items:center;margin-top:4px}
  .ck2 .noktalar i{flex:0 0 9px;width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.25)}
  .ck2 .noktalar i.ok{background:#4fa3ff}.ck2 .noktalar i.simdi{background:#ffd23d;box-shadow:0 0 0 2px rgba(255,210,61,.4)}
  .ck2 .puan{font:800 14px/1 Fredoka,sans-serif;background:rgba(255,255,255,.12);padding:7px 10px;border-radius:12px;white-space:nowrap}
  .ck2 .tr-kart{border-radius:16px;padding:10px 12px;margin:0 0 8px;text-align:center;background:rgba(255,255,255,.96);color:#1d2433;box-shadow:0 0 0 3px #f4a13a,0 6px 14px rgba(0,0,0,.2)}
  .ck2 .tr-kart small{display:block;font:800 12px/1 Fredoka,sans-serif;letter-spacing:.5px;color:#5b6478}
  .ck2 .tr-kart .cumle{font:800 19px/1.3 Fredoka,sans-serif;margin:4px 0}
  .ck2 .tr-kart .gorev{font:600 13px/1.3 Fredoka,sans-serif;color:#3a4356}
  .ck2 .govde{display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:start}
  .ck2 .sag{min-width:0}
  .ck2 .ck2-cark{text-align:center}
  .ck2 .ck2-cark b{display:block;font:800 12px/1 Fredoka,sans-serif;letter-spacing:.5px;margin-bottom:4px}
  .ck2 .cark-svg{width:100%;max-width:150px;display:block;margin:0 auto}
  .ck2 .cark-don{transition:transform .7s cubic-bezier(.3,1.3,.5,1);transform-origin:100px 100px}
  .ck2 .cark-don path{transition:opacity .4s}
  .ck2 .kamera{min-height:40px;margin:0 0 8px;padding:6px 8px;border-radius:12px;background:rgba(0,20,50,.45);border:1px dashed rgba(200,240,255,.35);text-align:center;overflow:hidden}
  .ck2 .kamera .yazi{font:800 22px/1.2 Fredoka,sans-serif;color:#fff6c8;display:inline-block;transition:transform .55s cubic-bezier(.2,.9,.3,1.1)}
  .ck2 .kamera .yazi .c{color:#9fd3ff}.ck2 .kamera .yazi .k{color:#e2bcff}.ck2 .kamera .yazi .b{color:#ffb3d4}
  .ck2 .kamera .yazi .yeni{animation:ck2gir .5s ease-out}
  .ck2 .kamera small{display:block;font:600 11px/1 Fredoka,sans-serif;color:#9fd6ff;margin-top:3px;min-height:11px}
  @keyframes ck2gir{from{opacity:0;filter:blur(3px)}to{opacity:1;filter:none}}
  .ck2 .serit{display:flex;gap:6px;align-items:stretch}
  .ck2 .asama{flex:1;min-width:0;border-radius:16px;background:rgba(255,255,255,.95);color:#1d2433;overflow:hidden;border:3px solid var(--ar);box-shadow:0 4px 12px rgba(0,0,0,.18);transition:opacity .3s,filter .3s}
  .ck2 .asama.cek{--ar:#2f9ad0}.ck2 .asama.kuy{--ar:#9a55d8;flex:1.6}.ck2 .asama.bag{--ar:#ec4f97;flex:1.1}
  .ck2 .asama.kapali{opacity:.45;filter:grayscale(.5)}
  .ck2 .asama.aktif{box-shadow:0 0 0 3px rgba(255,255,255,.7),0 0 18px var(--ar)}
  .ck2 .asama .ab{padding:6px 8px;text-align:center;color:#fff;font:800 13px/1.2 Fredoka,sans-serif}
  .ck2 .asama.cek .ab{background:linear-gradient(90deg,#2f8fe0,#28b08a)}
  .ck2 .asama.kuy .ab{background:linear-gradient(90deg,#8e4fd0,#b25bd8,#e8813a)}
  .ck2 .asama.bag .ab{background:linear-gradient(90deg,#a04fd0,#ec4f97)}
  .ck2 .asama .ab small{display:block;font:600 11px/1.2 Fredoka,sans-serif;opacity:.95}
  .ck2 .asama .ab small i{font-style:normal;opacity:.5}.ck2 .asama .ab small i.var{opacity:1;font-weight:800}
  .ck2 .asama .kilit{font:700 11px/1 Fredoka,sans-serif;color:#5b6478;text-align:center;margin-top:5px;min-height:11px}
  .ck2 .yuvalar{display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start;justify-content:center;padding:6px}
  .ck2 .yuva-k{display:flex;flex-direction:column;align-items:center;gap:3px}
  .ck2 .yuva{min-width:58px;min-height:40px;border-radius:12px;border:2px dashed #b9c1d1;display:flex;align-items:center;justify-content:center;padding:2px}
  .ck2 .yuva.dolu{border-color:transparent;padding:0}
  .ck2 .yuva.hedef{border-color:#ffb02e;background:rgba(255,176,46,.15)}
  .ck2 .yuva-k .et{font:700 10px/1.1 Fredoka,sans-serif;color:#4b5568;text-align:center;max-width:110px}
  .ck2 .arti{align-self:center;margin-top:-14px;color:#7b8496;font:800 15px/1 sans-serif}
  .ck2 .bagla{align-self:center;color:#7cc3ff;font:900 15px/1 sans-serif}
  .ck2 .blk,.ck2-ucan .blk{touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;border:none;border-radius:11px;padding:8px 11px;
    font:700 16px/1.15 Fredoka,Poppins,sans-serif;color:#fff;text-shadow:0 1px 0 rgba(0,0,0,.25);box-shadow:0 3px 0 rgba(0,0,0,.25);
    transition:transform .35s cubic-bezier(.2,1.6,.4,1),opacity .25s;max-width:260px}
  .ck2 .blk.r-S,.ck2-ucan .r-S{background:#2f8fe0}.ck2 .blk.r-V,.ck2-ucan .r-V{background:#2fa36b}.ck2 .blk.r-O,.ck2-ucan .r-O{background:#1f9aa8}
  .ck2 .blk.r-nasil,.ck2-ucan .r-nasil{background:#6b5be0}.ck2 .blk.r-kiminle,.ck2-ucan .r-kiminle{background:#a04fd0}
  .ck2 .blk.r-P,.ck2-ucan .r-P{background:#8a4fc8}.ck2 .blk.r-T,.ck2-ucan .r-T{background:#e8813a}
  .ck2 .blk.r-baglac,.ck2-ucan .r-baglac{background:#ec4f97}
  .ck2 .blk.r-yan,.ck2-ucan .r-yan{background:#fff;color:#1d2433;text-shadow:none;box-shadow:inset 0 0 0 2px #ec4f97,0 3px 0 rgba(0,0,0,.2)}
  .ck2 .blk.n{background:#5a4ad0}
  .ck2 .blk small{display:block;font:600 11px/1.1 Fredoka,sans-serif;opacity:.9;margin-top:2px}
  .ck2 .blk.sec{outline:3px solid #ffd23d;transform:translateY(-3px)}
  .ck2 .blk.parla{animation:ck2parla 1s ease-in-out 3}
  .ck2 .blk.geri{animation:ck2yay .45s cubic-bezier(.3,1.7,.5,1)}
  .ck2 .blk.ok{animation:ck2ok .4s ease-out}
  .ck2 .blk.sur{opacity:.3}
  .ck2-ucan{position:fixed;left:0;top:0;z-index:9999;pointer-events:none;transform:translate(-50%,-50%) scale(1.08)}
  @keyframes ck2parla{50%{box-shadow:0 0 0 4px #ffd23d,0 0 16px #ffd23d}}
  @keyframes ck2yay{0%{transform:translate(var(--dx,0),var(--dy,-30px)) scale(1.05)}60%{transform:translate(calc(var(--dx,0) * -.12),4px)}100%{transform:none}}
  @keyframes ck2ok{0%{transform:scale(1.15);filter:brightness(1.3)}100%{transform:none}}
  .ck2 .havuz-bas{display:flex;align-items:center;gap:8px;margin:12px 0 6px;font:800 13px/1 Fredoka,sans-serif;letter-spacing:.5px}
  .ck2 .havuz-bas:before,.ck2 .havuz-bas:after{content:'';flex:1;height:1px;background:rgba(255,255,255,.3)}
  .ck2 .havuz-k{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;min-height:44px}
  .ck2 .alt{display:flex;gap:8px;align-items:stretch;margin-top:10px;flex-wrap:wrap}
  .ck2 .ipucu{flex:1 1 260px;display:flex;gap:8px;align-items:center;min-height:42px;padding:8px 10px;border-radius:12px;background:#fff8e1;color:#3a2f12;border-left:5px solid #f2b51f;font:600 13px/1.3 Fredoka,sans-serif}
  .ck2 .ipucu.kotu{background:#ffecec;border-left-color:#e0475b;color:#5a1620}
  .ck2 .ipucu.iyi{background:#e9fbef;border-left-color:#2fa36b;color:#123d22}
  .ck2 .dug{display:flex;gap:8px;flex:0 0 auto;margin-left:auto}
  .ck2 .dug button{border:none;border-radius:12px;padding:10px 14px;font:800 15px/1 Fredoka,sans-serif;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.25)}
  .ck2 .dug .kontrol{background:#2fa35a;color:#fff}.ck2 .dug .kontrol.hazir{animation:ck2parla 1.1s ease-in-out infinite}
  .ck2 .dug .ipal{background:#f6c533;color:#3a2a00}
  .ck2 .dug button:disabled{opacity:.4;animation:none}
  .ck2 .ayna{margin:0 0 4px;padding:10px;border-radius:14px;background:rgba(255,255,255,.95);color:#1d2433}
  .ck2 .ayna .bas{font:800 13px/1.2 Fredoka,sans-serif;text-align:center;margin-bottom:6px}
  .ck2 .ayna .sira{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;align-items:center}
  .ck2 .ayna .blk{cursor:default;transition:transform .7s cubic-bezier(.5,0,.3,1)}
  .ck2 .ayna .yuklem{box-shadow:0 0 0 3px #ffd23d,0 3px 0 rgba(0,0,0,.25)}
  .ck2 .ayna .acik{font:600 13px/1.4 Fredoka,sans-serif;text-align:center;margin-top:6px}
  .ck2 .virgul{margin-top:8px;padding:8px;border-radius:12px;background:#f3f0ff;font:600 14px/1.5 Fredoka,sans-serif}
  .ck2 .virgul b.vg{color:#e0475b;font-size:20px}
  .ck2 .virgul .not{font-size:12px;color:#4b5568}
  .ck2 .devam{display:block;margin:10px auto 0}
  .ck2-sec{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}
  .ck2-sec button{padding:10px 4px;border-radius:12px;border:2px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;font:800 18px/1.1 Fredoka,Poppins,sans-serif}
  .ck2-sec button small{display:block;font:600 11px/1.2 Fredoka,Poppins,sans-serif;opacity:.8;margin-top:3px}
  .ck2-sec button:disabled{opacity:.35}
  .ck2-ornek{margin:8px 0;padding:10px;border-radius:14px;background:rgba(0,20,50,.4);font:600 14px/1.5 Fredoka,Poppins,sans-serif;color:#e8f6ff;text-align:left}
  .ck2-ornek b.c{color:#9fd3ff}.ck2-ornek b.k{color:#e2bcff}.ck2-ornek b.b{color:#ffb3d4}
  .gs-btn.cekirdek{background:linear-gradient(180deg,#2f8fe0,#a04fd0)}
  /* --- Çevir Bul Kasası: çelik + pirinç tema (yalnız .kasa-tema altında) --- */
  .ck2 .noktalar .ek{margin-left:6px;font:800 11px/1 Fredoka,sans-serif;color:#ffe08a;white-space:nowrap}
  #ov .card.kasa-kart{max-width:min(1240px,98vw);padding:0;border-radius:18px;border:3px solid #b8892e!important;
    background:radial-gradient(ellipse at 50% 35%,#2a3a49 0,#17222d 55%,#0e151c 100%)!important;box-shadow:0 0 0 2px #3b2a0c,0 0 34px rgba(242,193,78,.35),inset 0 0 40px rgba(0,0,0,.5)!important}
  .ck2.kasa-tema{--pir1:#f5d888;--pir2:#c9962c;--pir3:#6b4a12;color:#f1e6cc;padding:0 0 10px}
  .kasa-tema .ks-ust{display:flex;align-items:center;gap:12px;padding:8px 14px;background:linear-gradient(#2c3a47,#1c2732);border-bottom:3px solid var(--pir2);border-radius:15px 15px 0 0;box-shadow:inset 0 -1px 0 #f5d88855}
  .kasa-tema .ks-ust .geri{flex:0 0 auto}
  .kasa-tema .ks-marka{display:flex;align-items:center;gap:6px;padding-right:12px;border-right:2px solid #c9962c66}
  .kasa-tema .ks-marka .disli{width:40px;height:40px}
  .kasa-tema .ks-marka b{display:block;font:800 20px/1 Fredoka,sans-serif;letter-spacing:.5px;background:linear-gradient(#fff1bd,#e3b650 55%,#a7761c);-webkit-background-clip:text;background-clip:text;color:transparent}
  .kasa-tema .ks-marka small{font:600 9px/1.2 Fredoka,sans-serif;letter-spacing:.6px;color:#d7e2ec}
  .kasa-tema .ks-bolum{flex:1;min-width:0;text-align:center}
  .kasa-tema .ks-bolum b{font:700 15px/1.2 Fredoka,sans-serif;color:#fff}.kasa-tema .ks-bolum b span{color:var(--pir1)}.kasa-tema .ks-bolum b small{font-weight:600;color:#d9cfb5}
  .kasa-tema .ks-bar{display:flex;gap:4px;justify-content:center;margin-top:5px}
  .kasa-tema .ks-bar i{font-style:normal;width:44px;height:16px;border-radius:9px;background:#0d141a;border:1px solid #5d6771;font-size:10px;line-height:15px;color:#8b96a3}
  .kasa-tema .ks-bar i.ok{background:linear-gradient(#f5d888,#c9962c);color:#5c3f0e;border-color:#fff1bd;font-size:13px}
  .kasa-tema .ks-ist{padding:0 10px;border-left:2px solid #c9962c55;text-align:left}
  .kasa-tema .ks-ist small{display:block;font:700 10px/1 Fredoka,sans-serif;letter-spacing:.5px;color:#d7e2ec}
  .kasa-tema .ks-ist b{font:800 18px/1.2 Fredoka,sans-serif;color:var(--pir1);white-space:nowrap}
  .kasa-tema .ks-tr{margin:12px 16px 0;padding:10px 16px;text-align:center;font:700 19px/1.3 Fredoka,sans-serif;color:#fff;border-radius:8px;
    background:linear-gradient(#18222b,#0f171e);border:3px solid var(--pir2);box-shadow:0 0 0 3px #3b2a0c,0 0 0 5px #a7761c,0 6px 16px rgba(0,0,0,.5),inset 0 0 18px rgba(0,0,0,.6)}
  .kasa-tema .ks-tr b{color:var(--pir1)}
  .kasa-tema .ks-gorev{width:max-content;max-width:92%;margin:8px auto 0;padding:5px 16px;border-radius:0 0 12px 12px;font:600 14px/1.3 Fredoka,sans-serif;color:#fff;text-align:center;
    background:linear-gradient(#3a2c12,#251c0b);border:2px solid var(--pir2);border-top:none;box-shadow:0 4px 10px rgba(0,0,0,.4)}
  .kasa-tema .ks-gorev b{color:var(--pir1)}
  .kasa-tema .ks-govde{display:grid;grid-template-columns:minmax(330px,46%) 1fr;gap:14px;padding:12px 16px 0;align-items:stretch}
  .kasa-tema .orta{min-width:0}
  /* kasa gövdesi */
  .kasa-tema .ck2-kasa{position:relative;display:flex;flex-direction:column;border-radius:16px;padding:10px 12px 14px;color:#fff;
    background:linear-gradient(145deg,#9aa5b1 0,#6e7986 40%,#56606b 100%);border:3px solid #3c444e;
    box-shadow:inset 0 0 0 2px #b8c2cc,inset 0 0 24px rgba(0,0,0,.45),0 10px 22px rgba(0,0,0,.55)}
  .kasa-tema .ck2-kasa:before{content:'';position:absolute;inset:6px;border-radius:12px;pointer-events:none;
    background:radial-gradient(circle,#e6ebf0 0 2px,#4b545e 3px,transparent 4px) 0 0/100% 100% no-repeat;
    box-shadow:none;--r:radial-gradient(circle at center,#dfe5ea 0 2.5px,#454e58 3.5px,transparent 4.5px);
    background:var(--r) left 6px top 6px/12px 12px no-repeat,var(--r) right 6px top 6px/12px 12px no-repeat,var(--r) left 6px bottom 6px/12px 12px no-repeat,var(--r) right 6px bottom 6px/12px 12px no-repeat}
  .kasa-tema .ck2-kasa .ks-kb{width:max-content;margin:-10px auto 10px;padding:6px 26px 7px;font:800 18px/1 Fredoka,sans-serif;letter-spacing:.6px;color:#fff6dc;
    background:linear-gradient(#7d8894,#59636e);border:3px solid #3c444e;border-top:none;border-radius:0 0 14px 14px;text-shadow:0 2px 0 rgba(0,0,0,.5);clip-path:polygon(0 0,100% 0,92% 100%,8% 100%)}
  .kasa-tema .ck2-kasa .ks-kg{flex:1;display:grid;grid-template-columns:auto minmax(120px,1fr) auto;gap:10px;align-items:center}
  .kasa-tema .ck2-kasa .ks-kl{display:flex;flex-direction:column;gap:10px}
  .kasa-tema .ck2-kasa .ks-kk{border-radius:9px;padding:6px 10px;background:linear-gradient(#3e4752,#2b323a);border:2px solid #7b8692;text-align:center;min-width:92px;transition:all .45s;box-shadow:0 3px 6px rgba(0,0,0,.4)}
  .kasa-tema .ck2-kasa .ks-kk b{display:block;font:800 13px/1.1 Fredoka,sans-serif;color:#fff}
  .kasa-tema .ck2-kasa .ks-kk span{display:block;font:800 12px/1.25 Fredoka,sans-serif;color:#aeb8c2}
  .kasa-tema .ck2-kasa .ks-kk small{display:block;font:600 10px/1.1 Fredoka,sans-serif;color:#d7e2ec}
  .kasa-tema .ck2-kasa .ks-kk.aranan{border-color:#f2c14e;background:linear-gradient(#4a3a14,#2c230c);box-shadow:0 0 14px rgba(242,193,78,.65)}.kasa-tema .ck2-kasa .ks-kk.aranan span{color:#ffd76a}
  .kasa-tema .ck2-kasa .ks-kk.acik{border-color:#4fd27a;background:linear-gradient(#1f4d31,#143322);box-shadow:0 0 14px rgba(79,210,122,.6)}.kasa-tema .ck2-kasa .ks-kk.acik span{color:#7dffb0}
  .kasa-tema .ck2-kasa .ks-kc{display:flex;justify-content:center}
  .kasa-tema .ck2-kasa .kadran{width:100%;max-width:280px;display:block;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5))}
  .kasa-tema .ck2-kasa .kadran-don{transition:transform 1.1s cubic-bezier(.3,1.35,.5,1);transform-origin:100px 100px}
  .kasa-tema .ck2-kasa .ks-kp{position:relative;width:132px;height:196px;border-radius:12px;background:#0f151b;border:5px solid #59636e;
    box-shadow:inset 0 0 0 3px #2b323a,inset 0 0 26px #000,0 4px 10px rgba(0,0,0,.5);overflow:hidden;perspective:500px}
  .kasa-tema .ck2-kasa .ks-kp-ic{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
  .kasa-tema .ck2-kasa .olta-svg{width:92%;max-height:150px}
  .kasa-tema .ck2-kasa .olta-svg .isik{animation:ck2isik 2.2s ease-in-out infinite;transform-origin:64px 70px}
  @keyframes ck2isik{50%{opacity:.6;transform:scale(.9)}}
  .kasa-tema .ck2-kasa.acildi .ks-kp-ic span{opacity:1}
  .kasa-tema .ck2-kasa .ks-kp-ic span{opacity:0;transition:opacity .4s .8s;font:800 10px/1.1 Fredoka,sans-serif;color:#3a2a00;background:linear-gradient(#ffe9a6,#e3b650);border-radius:6px;padding:2px 6px}
  .kasa-tema .ck2-kasa .ks-kp-kapi{position:absolute;inset:0;transform-origin:left center;transition:transform 1.2s cubic-bezier(.55,0,.3,1);display:flex;align-items:flex-end;justify-content:center;padding:0 4px 12px;
    background:linear-gradient(transparent 0 18%,#59636e 18% 21%,transparent 21% 79%,#59636e 79% 82%,transparent 82%),repeating-linear-gradient(90deg,transparent 0 13px,#6f7a86 13px 17px,#3a424b 17px 19px)}
  .kasa-tema .ck2-kasa .ks-kp-kapi .ks-kol{position:absolute;right:4px;top:44%;width:12px;height:34px;border-radius:6px;background:linear-gradient(90deg,#9aa5b1,#4b545e);border:2px solid #2b323a}
  .kasa-tema .ck2-kasa .ks-kp-kapi span{font:800 11px/1.15 Fredoka,sans-serif;text-align:center;color:#fff;text-shadow:0 2px 3px #000}
  .kasa-tema .ck2-kasa.acildi .ks-kp-kapi{transform:rotateY(-108deg)}
  .kasa-tema .ck2-kasa.acildi{animation:ck2sars .5s ease-out}
  .kasa-tema .ck2-kasa.acildi .olta-svg{animation:ck2olta 1s ease-out .6s both}
  @keyframes ck2sars{30%{transform:translateX(-3px) rotate(-.5deg)}60%{transform:translateX(3px) rotate(.5deg)}}
  /* kilit satırları */
  .kasa-tema .ks-kilitler{display:flex;flex-direction:column;gap:10px;height:100%}
  .kasa-tema .asama{display:flex;align-items:center;gap:10px;flex:1;border-radius:14px;padding:8px 12px;color:#fff;overflow:visible;
    background:linear-gradient(#243241,#18222d);border:2px solid #5d6771;box-shadow:inset 0 0 18px rgba(0,0,0,.45),0 4px 10px rgba(0,0,0,.4)}
  .kasa-tema .asama.aktif{border:3px solid var(--pir1);background:linear-gradient(#7a5a18,#4d3810);box-shadow:0 0 0 2px #3b2a0c,0 0 22px rgba(242,193,78,.6)}
  .kasa-tema .asama.acildi{border-color:#3d9b5e;background:linear-gradient(#1d3a2b,#14261d)}
  .kasa-tema .asama.kapali{opacity:1;filter:none}
  .kasa-tema .asama.kapali .yuvalar{opacity:.55}
  .kasa-tema .ks-disli{flex:0 0 66px}.kasa-tema .ks-disli .disli{width:66px;height:66px;display:block;filter:drop-shadow(0 3px 4px rgba(0,0,0,.5))}
  .kasa-tema .asama.aktif .disli{animation:ck2don 6s linear infinite}
  @keyframes ck2don{to{transform:rotate(360deg)}}
  .kasa-tema .ks-ic{flex:1;min-width:0;position:relative}
  .kasa-tema .asama .ab{padding:0 0 4px;text-align:left;background:none!important;font:800 14px/1.2 Fredoka,sans-serif;color:#fff;letter-spacing:.2px}
  .kasa-tema .asama .ab small{display:inline;font-size:11px;opacity:.8}
  .kasa-tema .asama .dr{color:#ffd76a}.kasa-tema .asama.acildi .dr{color:#7dffb0}.kasa-tema .asama.kapali .dr{color:#aeb8c2}
  .kasa-tema .asama .kilit{display:none}
  .kasa-tema .asama .yuvalar{justify-content:flex-start;padding:2px 0;gap:6px}
  .kasa-tema .yuva{min-width:84px;min-height:42px;border-radius:9px;border:2px dashed #8f99a5;background:rgba(0,0,0,.35)}
  .kasa-tema .asama.aktif .yuva{border-color:#e3b650;background:rgba(20,14,2,.55)}
  .kasa-tema .yuva:empty:before{content:'?';font:800 22px/1 Fredoka,sans-serif;color:#e3b650;opacity:.85}
  .kasa-tema .yuva.dolu{border:none;background:none}
  .kasa-tema .yuva.hedef{border-color:#fff;background:rgba(255,215,106,.25)}
  .kasa-tema .yuva-k .et{color:#ffd76a;font:800 10px/1.15 Fredoka,sans-serif;text-transform:uppercase;max-width:130px}
  .kasa-tema .yuva-k .et em{display:block;font:600 12px/1.15 Fredoka,sans-serif;text-transform:none;color:#fff;margin-top:1px}
  .kasa-tema .arti{color:var(--pir1);font-size:20px;margin-top:-22px}
  .kasa-tema .bulundu{position:absolute;right:0;top:-2px;padding:4px 10px;border-radius:9px;font:800 12px/1.2 Fredoka,sans-serif;color:#b9ffd0;background:#143322;border:2px solid #3d9b5e;box-shadow:0 0 10px rgba(79,210,122,.4)}
  /* pirinç bloklar */
  .kasa-tema .blk,.ck2-ucan .kasa-blk{background:linear-gradient(#fbe7a6,#e2b552 55%,#c18e2a)!important;color:#2a1d05!important;text-shadow:0 1px 0 #fff3c8!important;
    border:2px solid #7d5a14!important;box-shadow:0 3px 0 #5c3f0e,inset 0 1px 0 #fff6d6!important;font-weight:800}
  .kasa-tema .yuva .blk{box-shadow:0 0 0 2px #fff1bd,0 0 12px rgba(242,193,78,.7)!important}
  .kasa-tema .asama.acildi .yuva .blk{box-shadow:0 0 0 2px #7dffb0,0 0 10px rgba(79,210,122,.6)!important}
  /* alt bant: seçenekler + düğmeler */
  .kasa-tema .ks-alt{display:flex;gap:12px;align-items:stretch;margin:14px 16px 0;padding-top:12px;border-top:2px solid #c9962c88}
  .kasa-tema .ks-havuz{flex:1;min-width:0;display:flex;gap:10px;align-items:center;padding:8px 12px;border-radius:12px;background:linear-gradient(#1b2631,#121b23);border:2px solid #5d6771;box-shadow:inset 0 0 14px rgba(0,0,0,.5)}
  .kasa-tema .ks-sifre .sifre{width:64px;height:70px;display:block}
  .kasa-tema .ks-hv{flex:1;min-width:0}
  .kasa-tema .havuz-bas{display:block;margin:0 0 6px;text-align:left;font:700 13px/1.2 Fredoka,sans-serif;color:#fff}.kasa-tema .havuz-bas:before,.kasa-tema .havuz-bas:after{display:none}
  .kasa-tema .havuz-bas small{font-weight:600;color:#c9d3dc}
  .kasa-tema .havuz-k{justify-content:flex-start}
  .kasa-tema .dug{flex-direction:column;justify-content:center;gap:10px;margin:0}
  .kasa-tema .dug button{min-width:230px;padding:13px 16px;font-size:16px;border-radius:12px}
  .kasa-tema .dug .kontrol{background:linear-gradient(#fbe08e,#d9a940 55%,#a7761c);color:#2a1d05;border:2px solid #fff1bd;box-shadow:0 0 0 2px #5c3f0e,0 4px 0 #3b2a0c,0 0 16px rgba(242,193,78,.5)}
  .kasa-tema .dug .ipal{background:linear-gradient(#3c5a78,#24384d);color:#fff;border:2px solid #8fb3d6;box-shadow:0 0 0 2px #142231,0 4px 0 #0c1520}
  .kasa-tema .ipucu{margin:10px 16px 0;min-height:0;padding:7px 12px;background:rgba(0,0,0,.3);color:#fff;border:none;border-left:4px solid #e3b650;border-radius:8px;font-size:14px}
  .kasa-tema .ipucu b{color:var(--pir1);white-space:nowrap}
  .kasa-tema .ipucu.kotu{background:rgba(120,20,30,.55);border-left-color:#ff6b7a;color:#fff}
  .kasa-tema .ipucu.iyi{background:rgba(20,80,45,.55);border-left-color:#4fd27a;color:#fff}
  /* ödül */
  .ck2 .ck2-odul{text-align:center;padding:12px;border-radius:16px;background:rgba(255,255,255,.96);color:#1d2433;box-shadow:0 0 0 3px #f2c14e,0 0 28px rgba(242,193,78,.6)}
  .kasa-tema .ck2-odul{height:100%;background:linear-gradient(#2a2412,#17130a);color:#fff;border:3px solid var(--pir1);box-shadow:0 0 0 2px #3b2a0c,0 0 30px rgba(242,193,78,.55)}
  .ck2 .ck2-odul .ol{width:120px;margin:0 auto;animation:ck2olta 1s ease-out}
  .ck2 .ck2-odul .ol .olta-svg{width:100%;display:block}
  .ck2 .ck2-odul .ol.boy-k{width:96px}.ck2 .ck2-odul .ol.boy-b{width:150px}
  .ck2 .ck2-odul h3{margin:2px 0;font:800 24px/1.2 Fredoka,sans-serif;color:#ffd76a}
  .ck2 .ck2-odul p{margin:2px 0 8px;font:600 14px/1.3 Fredoka,sans-serif}
  .ck2 .ck2-odul .cumle-en{font:800 17px/1.3 Fredoka,sans-serif;color:#9fd3ff}
  .ck2 .ck2-odul .cumle-tr{font:600 13px/1.3 Fredoka,sans-serif;opacity:.85}
  .ck2 .ck2-odul .virgul{background:rgba(255,255,255,.08);color:#fff}.ck2 .ck2-odul .virgul .not{color:#d7e2ec}
  .ck2 .ck2-odul .row{justify-content:center;gap:8px;margin-top:10px}
  @keyframes ck2olta{0%{transform:translateY(40px) scale(.3) rotate(-30deg);opacity:0}70%{transform:translateY(-6px) scale(1.1) rotate(6deg);opacity:1}100%{transform:none}}
  @media (max-width:900px){
    .kasa-tema .ks-govde{grid-template-columns:1fr}
    .kasa-tema .ck2-kasa .kadran{max-width:200px}
    .kasa-tema .ks-marka{display:none}
  }
  @media (max-width:720px){
    .kasa-tema .ks-ust{flex-wrap:wrap;gap:6px;padding:6px 8px}
    .kasa-tema .ks-bolum{order:5;flex:1 1 100%}.kasa-tema .ks-bolum b{font-size:13px}.kasa-tema .ks-bar i{width:34px}
    .kasa-tema .ks-ist{flex:1;padding:0 6px}.kasa-tema .ks-ist b{font-size:14px}.kasa-tema .ks-ist small{font-size:9px}
    .kasa-tema .ks-tr{margin:10px 8px 0;padding:8px;font-size:16px}
    .kasa-tema .ks-gorev{font-size:12px;padding:4px 10px}
    .kasa-tema .ks-govde{padding:10px 8px 0;gap:10px}
    .kasa-tema .ck2-kasa{padding:8px 8px 10px}.kasa-tema .ck2-kasa .ks-kb{font-size:13px;margin-bottom:6px}
    .kasa-tema .ck2-kasa .ks-kg{grid-template-columns:86px 1fr 84px;gap:6px}
    .kasa-tema .ck2-kasa .ks-kl{gap:5px}.kasa-tema .ck2-kasa .ks-kk{min-width:0;padding:3px 4px}
    .kasa-tema .ck2-kasa .ks-kk b{font-size:10px}.kasa-tema .ck2-kasa .ks-kk span{font-size:9px}.kasa-tema .ck2-kasa .ks-kk small{font-size:8px}
    .kasa-tema .ck2-kasa .kadran{max-width:140px}
    .kasa-tema .ck2-kasa .ks-kp{width:84px;height:128px;border-width:4px}.kasa-tema .ck2-kasa .ks-kp-kapi span{font-size:8px}
    .kasa-tema .asama{padding:7px 8px;gap:6px}.kasa-tema .ks-disli{flex-basis:40px}.kasa-tema .ks-disli .disli{width:40px;height:40px}
    .kasa-tema .asama .ab{font-size:12px}.kasa-tema .asama .ab small{display:none}
    .kasa-tema .asama.kapali .yuvalar{display:none}
    .kasa-tema .yuva{min-width:62px;min-height:38px}
    .kasa-tema .bulundu{position:static;display:inline-block;margin-top:4px;font-size:11px}
    .kasa-tema .ks-alt{flex-direction:column;margin:12px 8px 0}
    .kasa-tema .ks-sifre{display:none}
    .kasa-tema .dug{flex-direction:row}.kasa-tema .dug button{min-width:0;flex:1;font-size:14px;padding:12px 8px}
    .kasa-tema .ipucu{margin:8px 8px 0;font-size:13px}
  }
  .kasa-tema .dug .kisa{display:none}
  /* şifre çarkları */
  .kasa-tema.tamburlu .ks-havuz{display:none}
  .kasa-tema.tamburlu .dug{flex:1;flex-direction:row}.kasa-tema.tamburlu .dug button{flex:1}
  .kasa-tema .asama.aktif .yuvalar:has(.tambur){display:grid!important;grid-template-columns:repeat(var(--sutun,3),minmax(0,1fr));gap:6px 6px;width:100%}
  .kasa-tema .asama.aktif .yuvalar:has(.tambur) .arti{display:none}
  .kasa-tema .asama.aktif .yuva-k:has(.tambur){min-width:0;display:flex;flex-direction:column;align-items:stretch}
  .kasa-tema .asama .yuva.tambur-yuva,.kasa-tema .asama.aktif .yuva.tambur-yuva{border:none;background:none;min-width:0;min-height:0;display:block;padding:0}
  .tambur{position:relative;height:122px;border-radius:10px;overflow:hidden;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;
    background:linear-gradient(#0b0f13,#252d35 22%,#2f3943 50%,#252d35 78%,#0b0f13);border:2px solid #8a6a22;box-shadow:inset 0 0 12px #000}
  .tambur .liste{position:absolute;left:0;right:0;top:50%;will-change:transform}
  .tambur .s{height:34px;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 12px;box-sizing:border-box;
    font:700 15px/1.05 Fredoka,sans-serif;color:#8d99a6;transition:color .15s,font-size .15s}
  .tambur .s.yak{color:#c9d2db}
  .tambur .s.orta{color:#fff3c4;font-size:17px;font-weight:800}
  .tambur:before,.tambur:after{content:'';position:absolute;left:0;right:0;height:38px;z-index:2;pointer-events:none}
  .tambur:before{top:0;background:linear-gradient(#0b0f13,rgba(11,15,19,0))}
  .tambur:after{bottom:0;background:linear-gradient(rgba(11,15,19,0),#0b0f13)}
  .tambur .bant{position:absolute;left:3px;right:3px;top:50%;height:36px;margin-top:-18px;border-radius:7px;border:2px solid #f2c14e;background:rgba(242,193,78,.14);box-shadow:0 0 12px rgba(242,193,78,.55);z-index:1;pointer-events:none}
  .tambur .ok1,.tambur .ok2{position:absolute;top:50%;margin-top:-8px;z-index:3;color:#f2c14e;font-size:11px;pointer-events:none}.tambur .ok1{left:1px}.tambur .ok2{right:1px}
  .tambur.dogru{border-color:#4fd27a;box-shadow:0 0 14px rgba(79,210,122,.7);cursor:default}.tambur.dogru .bant{border-color:#4fd27a;background:rgba(79,210,122,.2)}.tambur.dogru .s.orta{color:#b9ffd0}
  .tambur.yanlis{animation:ck2tsars .45s}.tambur.yanlis .bant{border-color:#ff6b7a;background:rgba(255,80,100,.18)}
  @keyframes ck2tsars{0%,100%{transform:none}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}
  .kasa-tema.sik .tambur{height:104px}.kasa-tema.sik .tambur .s{height:30px;font-size:14px}.kasa-tema.sik .tambur .s.orta{font-size:15px}.kasa-tema.sik .tambur .bant{height:32px;margin-top:-16px}
  .kasa-tema.sik2 .tambur{height:92px}
  .ck2-oltabtn{margin:2px}
  @media (max-width:720px){
    .kasa-tema.sik .yuva-k .et{font-size:0}.kasa-tema.sik .yuva-k .et em{font-size:13px;margin:0}
    .kasa-tema.sik .yuva{min-height:28px}.kasa-tema.sik .havuz-bas{display:none}
    .kasa-tema.sik2 .ck2-kasa .ks-kc,.kasa-tema.sik2 .ck2-kasa .ks-kp{display:none}.kasa-tema.sik2 .ck2-kasa .ks-kg{grid-template-columns:1fr}
    .kasa-tema.sik2 .ks-ist small{display:none}.kasa-tema.sik2 .dug button{padding:6px}.kasa-tema.sik2 .ipucu{font-size:14px}
    .kasa-tema.sik3 .ck2-kasa{display:none}.kasa-tema.sik3 .ks-tr{font-size:15px}
    .kasa-tema.sik3 .blk{font-size:15px!important;padding:3px 7px!important}.kasa-tema.sik3 .asama .ab{font-size:13px}.kasa-tema.sik3 .ipucu{font-size:13px}.kasa-tema.sik3 .havuz-k{gap:3px}.kasa-tema.sik3 .dug button{padding:5px}.kasa-tema.sik .ck2-odul .ol{display:none}.kasa-tema.sik2 .ck2-odul .cumle-tr,.kasa-tema.sik2 .ck2-odul .virgul .not{display:none}
  }
  @media (max-width:720px){.kasa-tema .dug .kontrol .uzun{display:none}.kasa-tema .dug .kontrol .kisa{display:inline}}
  /* telefon: kasa tek ekrana sığar, aşağı kaydırmak gerekmez (11 Aralık 2026, kullanıcı isteği) */
  @media (max-width:720px){
    #ov:has(.kasa-kart){padding:6px}
    #ov .card.kasa-kart{max-height:calc(100dvh - 12px);border-width:2px!important}
    .ck2.kasa-tema{padding:0 0 6px}
    .kasa-tema .ks-ust{flex-wrap:nowrap;gap:4px;padding:4px 6px}
    .kasa-tema .ks-ust .geri{padding:4px 10px;min-height:0;font-size:21px}
    .kasa-tema .ks-bolum{display:none}
    .kasa-tema .ks-ist b{font-size:17px}.kasa-tema .ks-ist small{font-size:10px}
    .kasa-tema .ks-tr{margin:6px 6px 0;padding:5px 8px;font-size:18px;line-height:1.25}
    .kasa-tema .ks-gorev{display:none}
    .kasa-tema .ks-govde{padding:5px 6px 0;gap:5px}
    .kasa-tema .ck2-kasa{padding:4px 6px}.kasa-tema .ck2-kasa .ks-kb{display:none}
    .kasa-tema .ck2-kasa:before{inset:3px}
    .kasa-tema .ck2-kasa .ks-kg{grid-template-columns:1fr 46px 38px;gap:6px}
    .kasa-tema .ck2-kasa .ks-kl{flex-direction:row;gap:4px}.kasa-tema .ck2-kasa .ks-kk{flex:1;padding:2px 3px;border-width:1px}
    .kasa-tema .ck2-kasa .ks-kk small{display:none}.kasa-tema .ck2-kasa .ks-kk b{font-size:13px}.kasa-tema .ck2-kasa .ks-kk span{font-size:12px}
    .kasa-tema .ck2-kasa .kadran{max-width:46px}
    .kasa-tema .ck2-kasa .ks-kp{width:38px;height:46px;border-width:2px;border-radius:7px}.kasa-tema .ck2-kasa .ks-kp-kapi span,.kasa-tema .ck2-kasa .ks-kp-ic span{display:none}
    .kasa-tema .ck2-kasa .ks-kp-kapi .ks-kol{width:5px;height:14px;right:2px;border-width:1px}
    .kasa-tema .ks-kilitler{gap:5px}
    .kasa-tema .asama{padding:4px 6px}
    .kasa-tema .asama.kapali{flex:0 0 auto;padding:3px 8px}.kasa-tema .asama.kapali .ks-disli{display:none}.kasa-tema .asama.kapali .ab{padding:0;font-size:14px}
    .kasa-tema .ks-disli{flex-basis:30px}.kasa-tema .ks-disli .disli{width:30px;height:30px}
    .kasa-tema .asama .ab{font-size:14px;padding-bottom:2px}
    .kasa-tema .asama .yuvalar{gap:3px;row-gap:4px}
    .kasa-tema .yuva{min-width:54px;min-height:32px}
    .kasa-tema .yuva:empty:before{font-size:22px}
    .kasa-tema .yuva-k .et{font-size:12px}.kasa-tema .yuva-k .et em{font-size:14px}
    .kasa-tema .arti{font-size:20px;margin-top:-18px}
    .kasa-tema .ks-alt{margin:5px 6px 0;padding-top:5px;gap:5px}
    .kasa-tema .ks-havuz{padding:5px 6px}
    .kasa-tema .havuz-bas{margin:0 0 4px;font-size:14px}.kasa-tema .havuz-bas small{display:none}
    .kasa-tema .havuz-k{gap:5px}
    .kasa-tema .blk{font-size:17px!important;padding:5px 8px!important}
    .kasa-tema .dug{gap:6px}.kasa-tema .dug button{font-size:16px;padding:8px 6px}
    .kasa-tema .ipucu{margin:6px 6px 0;padding:4px 8px;font-size:16px;line-height:1.25}.kasa-tema .ipucu b{display:none}
    /* açılan kilit tek satıra iner: yalnız bulunan İngilizce öbekler */
    .kasa-tema .asama.acildi{flex:0 0 auto;padding:3px 8px}
    .kasa-tema .asama.acildi .ks-disli,.kasa-tema .asama.acildi .bulundu,.kasa-tema .asama.acildi .yuva-k .et{display:none}
    .kasa-tema .asama.acildi .ab{padding:0 0 2px}
    .kasa-tema .asama.acildi .yuva{min-width:0;min-height:0}
    .kasa-tema .asama.acildi .yuva .blk{font-size:14px!important;padding:2px 6px!important}
    .kasa-tema .asama.acildi .arti{margin-top:0;font-size:14px}
    /* ödül */
    .kasa-tema .ck2-odul{padding:8px}
    .kasa-tema:has(.ck2-odul) .ks-tr,.kasa-tema:has(.ck2-odul) .ipucu{display:none}   /* ödülde Türkçe zaten kartta */
    .ck2 .ck2-odul .ol,.ck2 .ck2-odul .ol.boy-k,.ck2 .ck2-odul .ol.boy-b{width:58px}
    .ck2 .ck2-odul h3{font-size:23px}.ck2 .ck2-odul p{font-size:16px;margin:0 0 4px}
    .ck2 .ck2-odul .cumle-en{font-size:18px}.kasa-tema .ck2-odul .cumle-tr{font-size:14px}
    .ck2 .ck2-odul .virgul{font-size:16px;padding:5px 8px;margin-top:5px}
    .ck2 .ck2-odul .row{margin-top:6px}.ck2 .ck2-odul .row button{padding:8px 16px;font-size:18px}
  }
  @media (max-width:720px) and (max-height:700px){
    .kasa-tema .ks-tr{font-size:17px;padding:4px 6px}
    .kasa-tema .blk{font-size:16px!important;padding:4px 7px!important}
    .kasa-tema .havuz-k{gap:4px}
    .kasa-tema .yuva-k .et em{font-size:13px}
  }
  @media (max-width:720px) and (max-height:600px){   /* küçük telefon: kasa şeridi yalnız kilit rozetleri */
    .kasa-tema .ck2-kasa .ks-kc,.kasa-tema .ck2-kasa .ks-kp{display:none}
    .kasa-tema .ck2-kasa .ks-kg{grid-template-columns:1fr}
    .kasa-tema .ck2-kasa{padding:3px 5px}
    .kasa-tema .havuz-bas{display:none}
    .kasa-tema .ks-ist small{display:none}
    .kasa-tema .yuva-k .et{font-size:0}.kasa-tema .yuva-k .et em{font-size:13px;margin:0}
    .kasa-tema .yuva{min-height:28px}
    .kasa-tema .dug button{padding:6px 6px}
    .kasa-tema .ck2-odul .cumle-tr{display:none}
  }
  @media (max-width:720px){
    .ck2 .govde{display:block}
    .ck2 .ck2-cark{position:absolute;right:0;top:0;width:46px}.ck2 .ck2-cark b{display:none}
    .ck2 .ust{padding-right:50px;min-height:48px}
    .ck2 .serit{flex-direction:column}
    .ck2 .serit .bagla{transform:rotate(90deg);height:12px;line-height:12px}
    .ck2 .tr-kart .cumle{font-size:17px}
    .ck2 .blk{font-size:15px;padding:7px 9px}
    .ck2 .dug{width:100%}.ck2 .dug button{flex:1}
  }
  /* tam boy kasa ve büyük yazılar (13 Aralık 2026, kullanıcı isteği: "kelimeleri büyük yap, ekrana tam boy yap") */
  #ov:has(.card.kasa-kart){padding:calc(4px + env(safe-area-inset-top,0px)) calc(4px + env(safe-area-inset-right,0px)) calc(4px + env(safe-area-inset-bottom,0px)) calc(4px + env(safe-area-inset-left,0px))}
  .card.ck2-kart.kasa-kart{width:100%;max-width:100%;height:100%;max-height:100%;padding:0;display:flex;flex-direction:column}
  .kasa-kart .ck2.kasa-tema{flex:1 0 auto;display:flex;flex-direction:column;min-height:100%;padding-bottom:8px}
  .kasa-kart .ck2.kasa-tema{justify-content:space-between}
  .kasa-kart .kasa-tema .ks-kilitler{justify-content:space-evenly}
  .kasa-kart .kasa-tema .ipucu{flex:0 0 auto}
  .kasa-tema .ks-tr{font-size:22px}
  .kasa-tema .blk{font-size:21px!important;padding:10px 14px!important;border-radius:12px}
  .kasa-tema .havuz-k{gap:8px}
  .kasa-tema .yuva{min-width:96px;min-height:52px}
  .kasa-tema .yuva:empty:before{font-size:26px}
  .kasa-tema .yuva-k .et{font-size:12px}.kasa-tema .yuva-k .et em{font-size:15px}
  .kasa-tema .asama .ab{font-size:16px}
  .kasa-tema .havuz-bas{font-size:16px}
  .kasa-tema .dug button{font-size:18px}
  .kasa-tema .ipucu{font-size:16px}
  @media (max-width:720px){
    .kasa-tema .ks-tr{font-size:23px;margin:8px 6px 0;padding:10px 8px}
    .kasa-tema .blk{font-size:23px!important;padding:11px 14px!important}
    .kasa-tema .havuz-k{gap:9px}
    .kasa-tema .yuva{min-width:84px;min-height:56px}
    .kasa-tema .yuva-k .et{font-size:12px}.kasa-tema .yuva-k .et em{font-size:17px}
    .kasa-tema .asama{padding:12px 8px}
    .kasa-tema .asama .ab{font-size:15px}
    .kasa-tema .ks-govde{padding:8px 6px 0}.kasa-tema .ks-alt{margin:10px 6px 0}.kasa-tema .ipucu{margin:8px 6px 0;font-size:16px}
    .kasa-tema .havuz-bas{font-size:16px}
    .kasa-tema .dug button{font-size:19px;padding:15px 8px}
    .kasa-tema .ks-ist b{font-size:17px}
  }
  @media (max-width:370px){.kasa-tema .yuva{min-width:66px}.kasa-tema .blk{font-size:20px!important;padding:9px 11px!important}.kasa-tema .ks-tr{font-size:20px}}
  @media (max-width:720px) and (max-height:700px){
    .kasa-tema .ks-tr{font-size:18px}
    .kasa-tema .blk{font-size:18px!important;padding:7px 10px!important}
    .kasa-tema .yuva{min-height:42px}
  }
  /* şifre çarkı (13 Aralık 2026) */
  .kasa-tema.carkli .havuz-k,.kasa-tema.carkli .ks-sifre,.kasa-tema.carkli .havuz-bas,.kasa-tema.carkli .dug .kontrol{display:none}
  .kasa-tema.carkli .ks-havuz{justify-content:center;padding:8px}
  .kasa-tema.carkli .ks-alt{flex-direction:column;align-items:stretch}
  .kasa-tema.carkli .dug{flex-direction:row}.kasa-tema.carkli .dug button{flex:1;min-width:0}
  .kc-cark{position:relative;width:min(100%,400px,48vh);aspect-ratio:1;margin:0 auto;border-radius:50%;touch-action:none;user-select:none;-webkit-user-select:none;
    background:radial-gradient(circle,#2c3a47 0 29%,#1a242d 30% 66%,#2c3a47 67% 69%,#141c23 70%);border:4px solid #c9962c;box-shadow:0 0 0 3px #3b2a0c,0 0 24px rgba(242,193,78,.35),inset 0 0 30px rgba(0,0,0,.6)}
  .kc-cark:before{content:'';position:absolute;inset:7%;border-radius:50%;border:2px dashed rgba(242,193,78,.35);pointer-events:none}
  .kc-cark.bos{display:none}
  .kasa-kart .ck2.kasa-tema:has(.ck2-odul){justify-content:flex-start}.kasa-kart .kasa-tema:has(.ck2-odul) .ks-govde{flex:1 0 auto;align-content:center}.kasa-tema.carkli:has(.ck2-odul) .ks-alt{display:none}
  .kc-iz{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:1}
  .kc-iz line{stroke:#f2c14e;stroke-width:9;stroke-linecap:round;opacity:0;filter:drop-shadow(0 0 6px #f2c14e)}
  .kc-cark.cekiyor .kc-iz line{opacity:.9}
  .kc-hub{position:absolute;left:50%;top:50%;width:31%;height:31%;transform:translate(-50%,-50%);border-radius:50%;z-index:2;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;padding:6px;
    background:radial-gradient(circle at 35% 30%,#fff4c2,#e3b650 45%,#a7761c);border:3px solid #5c3f0e;box-shadow:0 0 0 3px #f5d888,0 6px 14px rgba(0,0,0,.5);color:#2a1d05;animation:kcHub .35s ease-out}
  .kc-hub b{font:800 clamp(10px,4.4cqmin,16px)/1.05 Fredoka,sans-serif;letter-spacing:.3px}
  .kc-hub span{font:800 clamp(11px,5.4cqmin,21px)/1.1 Fredoka,sans-serif;color:#3a2600;overflow-wrap:normal;hyphens:none}
  .kc-hub.uzun span{font-size:clamp(10px,4.2cqmin,17px)}.kc-hub.cokuzun span{font-size:clamp(9px,3.5cqmin,15px)}.kc-hub.uzun b,.kc-hub.cokuzun b{font-size:clamp(9px,3.6cqmin,14px)}
  @keyframes kcHub{from{transform:translate(-50%,-50%) scale(.5) rotate(-30deg);opacity:0}}
  .kc-s{position:absolute;transform:translate(-50%,-50%);z-index:3;display:flex;justify-content:center;width:42%}
  .kc-cark.n2 .kc-s,.kc-cark.n3 .kc-s{width:44%}
  .kc-cark{container-type:size}
  .kasa-tema .kc-cark .kc-b{max-width:100%;white-space:normal;line-height:1.1;font-size:clamp(12px,6.2cqmin,22px)!important;padding:2.2cqmin 2.6cqmin!important;cursor:pointer;animation:kcGel .35s ease-out backwards}
  @keyframes kcGel{from{transform:scale(.3);opacity:0}}
  .kasa-tema .kc-cark .kc-b.yakin{transform:scale(1.1);box-shadow:0 0 0 3px #fff,0 0 18px #f2c14e!important}
  .kasa-tema .kc-cark .kc-b.kc-dogru{transform:scale(1.15);opacity:0;transition:all .35s;box-shadow:0 0 0 3px #7dffb0,0 0 20px #4fd27a!important}
  .kasa-tema .kc-cark .kc-b.kc-yanlis{animation:ck2tsars .45s;background:linear-gradient(#ffb3b3,#e05a5a)!important}
  .kasa-tema.carkli .ck2-kasa{display:none}
  .kasa-tema.carkli .ks-hv{flex:1;min-width:0;display:flex;justify-content:center}
  @media (min-width:901px){
    .kasa-tema.carkli .ks-govde{grid-template-columns:1fr minmax(320px,42%)}
    .kasa-tema.carkli .ks-govde .ks-alt{margin:0;padding:0;border:none}
    .kasa-tema.carkli:has(.ck2-odul) .ks-govde{grid-template-columns:minmax(0,640px);justify-content:center}
  }
  @media (max-width:900px){   /* çark kalan yüksekliğe sığar */
    .kasa-kart .ck2.kasa-tema.carkli{height:100%;min-height:0;flex:1 1 auto;justify-content:flex-start}
    .kasa-kart .kasa-tema.carkli .ks-alt{flex:1 1 0;min-height:220px;margin:6px 6px 0;padding-top:6px}
    .kasa-tema.carkli .ks-havuz{flex:1 1 0;min-height:0;padding:4px 2px;border:none;background:none;box-shadow:none;display:flex}
    .kasa-tema.carkli .ks-hv{container-type:size;height:100%;align-items:center}
    .kasa-tema.carkli .kc-cark{width:min(100cqw,100cqh);height:min(100cqw,100cqh);flex:none}
    .kasa-tema.carkli .dug button{padding:11px 8px}
    .kasa-tema.carkli .ipucu{flex:0 0 auto}
  }
  @media (max-width:900px){   /* kilitler sıkışık: yer çarka kalsın */
    .kasa-tema.carkli .ks-tr{font-size:17px;padding:6px 8px;margin:6px 6px 0}
    .kasa-tema.carkli .ks-govde{padding:6px 6px 0}
    .kasa-tema.carkli .ks-kilitler{gap:5px}
    .kasa-tema.carkli .asama{padding:6px 8px;gap:6px}
    .kasa-tema.carkli .ks-disli{display:none}
    .kasa-tema.carkli .asama .ab{font-size:13px;padding-bottom:3px}.kasa-tema.carkli .asama .ab .dr{display:none}
    .kasa-tema.carkli .asama .yuvalar{display:flex;flex-wrap:nowrap;align-items:flex-start;gap:3px}
    .kasa-tema.carkli .yuva-k{flex:1 1 0;min-width:0}
    .kasa-tema.carkli .asama .yuva{min-width:0;width:100%;min-height:36px}
    .kasa-tema.carkli .yuva:empty:before{font-size:18px}
    .kasa-tema.carkli .yuva-k .et{font-size:9.5px;max-width:none}.kasa-tema.carkli .yuva-k .et em{font-size:12.5px;line-height:1.1}
    .kasa-tema.carkli .arti{font-size:14px;margin-top:10px}
    .kasa-tema.carkli .yuva .blk{font-size:13px!important;padding:4px 5px!important;white-space:normal;line-height:1.05;max-width:100%}
    .kasa-tema.carkli .ipucu:not(.kotu){display:none}
    .kasa-tema.carkli .asama.kapali .yuvalar{display:none!important}
    .kasa-tema.carkli .ks-alt{position:relative;min-height:220px}
    .kasa-tema.carkli .dug{position:absolute;right:0;top:4px;z-index:5;margin:0}
    .kasa-tema.carkli .dug .ipal{flex:none;width:auto;padding:7px 11px!important;font-size:13px!important;border-radius:999px}
    .kasa-tema.carkli .asama.kapali,.kasa-tema.carkli .asama.acildi{flex:0 0 auto;padding:4px 8px}
    .kasa-tema.carkli .asama.kapali .ab{padding:0;font-size:12.5px}
    .kasa-tema.carkli .asama.acildi .yuva-k .et,.kasa-tema.carkli .asama.acildi .bulundu{display:none}
    .kasa-tema.carkli .asama.acildi .yuva{min-height:0}
    .kasa-tema.carkli .ks-tr{font-size:16px;line-height:1.25}
    .kasa-tema.carkli .ipucu{margin:4px 6px 0;font-size:14px;padding:5px 8px}
    .kasa-tema.carkli .dug button{padding:9px 8px;font-size:16px}
  }
  @media (max-width:900px) and (max-height:700px){
    .kasa-tema.carkli .ks-tr{font-size:18px;padding:6px 8px;margin-top:6px}
    .kasa-tema.carkli .asama{padding:6px 8px}
    .kasa-tema.carkli .ipucu{font-size:14px;padding:5px 8px;margin-top:6px}
    .kasa-tema.carkli .dug button{padding:9px 8px;font-size:16px}
  }
  @media (prefers-reduced-motion:reduce){.ck2 .ck2-kasa *,.ck2 .ck2-odul .ol,.ck2 .blk,.ck2 .kamera .yazi,.ck2 .cark-don,.ck2 .ayna .blk{transition:none!important;animation:none!important}}`;
  function cssEkle() { if (document.getElementById('ck2-css')) return; const s = document.createElement('style'); s.id = 'ck2-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------------- Düşünce Çarkı (SVG) ---------------- */
  function carkSvg() {
    const R = 92, c = 100;
    const dil = CARK.map((d, i) => {
      const r = a => (a * Math.PI) / 180, a0 = r(i * 60 - 120), a1 = r(i * 60 - 60), am = r(i * 60 - 90);
      const p = (a, q) => (c + q * Math.cos(a)).toFixed(1) + ',' + (c + q * Math.sin(a)).toFixed(1);
      const tx = (c + R * 0.6 * Math.cos(am)).toFixed(1), ty = (c + R * 0.6 * Math.sin(am)).toFixed(1);
      return `<path d="M${c},${c} L${p(a0, R)} A${R},${R} 0 0 1 ${p(a1, R)} Z" fill="${d.r}" data-d="${d.k}" stroke="#fff" stroke-width="2"/>` +
        `<text x="${tx}" y="${ty}" text-anchor="middle" fill="#fff" font-family="Fredoka,sans-serif" font-weight="800" font-size="11">` +
        `<tspan x="${tx}" dy="-2">${esc(tt(d.ad))}</tspan><tspan x="${tx}" dy="12" font-size="9" font-weight="600">${esc(tt(d.alt))}</tspan></text>`;
    }).join('');
    return `<svg class="cark-svg" viewBox="0 0 200 200" role="img" aria-label="${esc(tt('Düşünce Çarkı'))}">
      <circle cx="100" cy="100" r="99" fill="#e2a93a"/><g class="cark-don">${dil}</g>
      <circle cx="100" cy="100" r="17" fill="#f3c64d" stroke="#b8862a" stroke-width="3"/>
      <path d="M199,100 l-14,-9 v18 z" fill="#f3c64d" stroke="#b8862a" stroke-width="2"/></svg>`;
  }
  function carkGoster(k) {   // seçili dilim sağdaki işarete döner, ötekiler soluklaşır
    const g = card.querySelector('.ck2 .cark-don'); if (!g) return;
    const i = CARK.findIndex(d => d.k === k); if (i < 0) return;
    g.style.transform = `rotate(${90 - i * 60}deg)`;
    g.querySelectorAll('path').forEach(p => p.setAttribute('opacity', p.dataset.d === k ? '1' : '0.5'));
    g.dataset.secili = k;
  }

  /* ---------------- sesler ---------------- */
  function sesYonerge(metin, sonra) {
    let calindi = false;
    try { calindi = typeof yonergeSoyle === 'function' && yonergeSoyle(metin, { ham: true, bitti: sonra }); } catch (e) { calindi = false; }
    if (!calindi && sonra) sonra();
  }
  function trOku(m) { try { if (kayit.ayar.trSes !== false) Konus.tr(m); } catch (e) { } }
  function enOku(m) { try { Konus.soyle(m, { hiz: 0.9 }); } catch (e) { } }
  const tik = () => { try { Ses.cal('tik', { ses: 0.45 }); } catch (e) { } };
  const iyi = () => { try { Ses.cal('kelime', { ses: 0.5 }); Yerel.titret('hafif'); } catch (e) { } };
  const kotu = () => { try { Ses.cal('geri', { ses: 0.6 }); Yerel.titret('hata'); } catch (e) { } };
  const kilitSes = () => { try { Ses.cal('yukselis', { ses: 0.5 }); Yerel.titret('orta'); } catch (e) { } };

  /* ---------------- oturum ---------------- */
  let OT = null;   // { lvl, turlar: [{ tur, k, ek }], i, puan, hatasiz }
  function oturumKur(lvl, plan) {
    const hv = havuz(lvl); if (!hv.length) return null;
    // aynı kalıbın (aynı fiil + aynı kuyruk) bir oturumda tekrar etmemesi için imza
    const kalip = k => sade(k.oz[1].en) + '|' + sade(k.oz.filter(o => !o.cek).map(o => o.en).join(' '));
    const secilen = new Set(), kaliplar = new Set(), turlar = [];
    const al = f => karistir(hv.filter(k => !secilen.has(k.kimlik) && !kaliplar.has(kalip(k)) && f(k)))[0] || karistir(hv.filter(k => !secilen.has(k.kimlik) && f(k)))[0] || null;
    const bagsiz = x => !x.bag;
    (plan || TUR_PLANI).forEach(tur => {
      let k = null, ek = null;
      if (tur === 'kasa') {   // 3 kilit için bağlaçlı + kuyruklu cümle; yoksa bağlaçlı; yoksa kuyruklu (2 kilit)
        k = al(x => !!x.bag && x.oz.length > x.cj) || al(x => !!x.bag) || al(bagsiz);
        if (k) ek = kasaCeldiricileri(k, hv);
      } else if (tur === 'bag') k = al(x => !!x.bag);
      else if (tur === 'sira') k = al(x => bagsiz(x) && x.cj === 3);
      else if (tur === 'fazla') { k = al(x => bagsiz(x) && x.cj === 3); if (k) { ek = fazlaBul(k, hv); if (!ek) k = null; } }
      else if (tur === 'eslesme') k = al(x => bagsiz(x) && x.oz.length >= 3 && new Set(x.oz.map(o => sade(o.tr))).size === x.oz.length);
      else k = al(bagsiz);
      if (!k) { tur = 'kasa'; k = al(x => !!x.bag) || al(bagsiz); if (k) ek = kasaCeldiricileri(k, hv); }
      if (!k) return;
      secilen.add(k.kimlik); kaliplar.add(kalip(k)); turlar.push({ tur, k, ek });
    });
    return turlar.length ? { lvl, turlar, i: 0, puan: 0, hatasiz: 0, seri: 0 } : null;
  }
  // savFazla: başka cümlenin TEK KELİMELİK kuyruk öbeği; Türkçesi bu cümlede geçmez, İngilizcesi bu cümlede yoktur
  function fazlaBul(k, hv) {
    const t = sade(k.tr), en = sade(k.en);
    return karistir(hv.filter(x => x !== k).flatMap(x => x.oz.filter(o => !o.cek && !/\s/.test(o.en.trim()) && !/^\(/.test(o.tr))))
      .find(o => !t.includes(sade(o.tr)) && !kelimeVar(en, sade(o.en))) || null;
  }

  // ÇEVİR BUL çeldiricisi: aynı roldeki başka bir öbek. Doğruluk için:
  //   · Türkçesi bu Türkçe cümlede geçmez, İngilizcesi bu İngilizce cümlede geçmez
  //   · Türkçesi ve İngilizcesi doğru öbekle aynı kökten tek kelime paylaşmaz (eş anlamlı / doğru sayılabilecek olanlar elenir)
  //   · Mümkünse ilk kelimesi aynı olan seçilir (with him ↔ with her friend): göze benzer, anlamca yanlış
  const TR_DOLGU = new Set(['bir', 'bu', 'şu', 'o', 'çok', 'en', 'ile', 'için', 'gibi', 'daha', 'her', 've', 'de', 'da']);
  const EN_DOLGU = new Set(['a', 'an', 'the', 'with', 'at', 'in', 'on', 'to', 'for', 'of', 'by', 'from', 'my', 'your', 'his', 'her', 'our', 'their', 'its', 'some', 'every', 'last', 'next', 'this', 'that', 'very', 'all']);
  const kokler = (m, dolgu, n) => sade(m).split(' ').filter(w => w && !dolgu.has(w)).map(w => w.slice(0, n));
  function cevirCeldirici(k, slot, hv, kullanilan) {
    const t = sade(k.tr), en = sade(k.en), se = sade(slot.en), st = sade(slot.tr);
    const tk = new Set(kokler(slot.tr, TR_DOLGU, 3)), ek = new Set(kokler(slot.en, EN_DOLGU, 4));
    const aday = hv.filter(x => x !== k).flatMap(x => x.oz.filter(o => o.rol === slot.rol && !o.trYok && !/^\(/.test(o.tr) && !/[()]/.test(o.tr)))
      .filter(o => {
        const oe = sade(o.en), ot = sade(o.tr);
        if (!oe || !ot || oe === se || ot === st || kullanilan.has(oe) || oe.split(' ').length > 4) return false;
        if (kelimeVar(en, oe) || kelimeBul(t, ot, 0) >= 0) return false;
        if (kokler(o.tr, TR_DOLGU, 3).some(w => tk.has(w)) || kokler(o.en, EN_DOLGU, 4).some(w => ek.has(w))) return false;
        return true;
      });
    if (!aday.length) return null;
    const ilk = se.split(' ')[0], benzer = aday.filter(o => sade(o.en).split(' ')[0] === ilk);
    const o = karistir(benzer.length ? benzer : aday)[0];
    kullanilan.add(sade(o.en));
    return { rol: o.rol, en: o.en, tr: o.tr };
  }
  // her kilide bir çeldirici: çekirdekte fiil ya da nesne (özne zamirleri Türkçede tek "o" olduğu için seçilmez), kuyrukta bir ayrıntı
  function kasaCeldiricileri(k, hv) {
    const out = [], kul = new Set();
    const dene = (slotlar, asama) => { for (const i of slotlar) { const c = cevirCeldirici(k, k.oz[i], hv, kul); if (c) { c.asama = asama; c.hedef = i; out.push(c); return; } } };
    dene(karistir(k.oz.map((o, i) => i).filter(i => k.oz[i].rol === 'V' || k.oz[i].rol === 'O')), 'cek');
    const ku = k.oz.map((o, i) => i).filter(i => !k.oz[i].cek);
    dene(ku.filter(i => k.oz[i].rol === 'kiminle').concat(karistir(ku.filter(i => k.oz[i].rol !== 'kiminle'))), 'kuy');
    return out;
  }

  /* ---------------- Macera Sandığı (kasa ödülü; 12 Aralık 2026'ya kadar olta) ---------------- */
  function oltaSayisi(tur) { try { return (kh().b[tur]) || 0; } catch (e) { return 0; } }
  // dönen: 'verildi' | 'gunluk' (bugünkü sandık hakkı doldu) | 'dolu' (bu türden çok birikti) | 'yok'
  function oltaVer(tur) {
    try {
      if (typeof kh !== 'function') return 'yok';
      const x = kh(), g = bugunAnahtar();
      if (!x.gun || x.gun.g !== g) x.gun = { g, n: 0 };
      if (x.gun.n >= OLTA_GUN_SINIR) return 'gunluk';
      if (khSandikVer(tur) !== 'verildi') return 'dolu';
      x.gun.n++; kaydet(); return 'verildi';
    } catch (e) { return 'yok'; }
  }
  function oltaDugmeleri() {   // biriken sandıklar: dokununca sandık açma ekranı (cark1.html sandikAc)
    return ['altin', 'gumus', 'tahta'].filter(b => oltaSayisi(b) > 0).map(b => `<button class="sec ck2-oltabtn" data-olta="${b}">🎁 ${tt(OLTA_AD[b])} ×${oltaSayisi(b)}</button>`).join('');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-olta]'); if (!b || typeof sandikAc !== 'function') return;
    e.preventDefault(); tik(); sandikAc(b.dataset.olta);
  });
  document.addEventListener('oltaBitti', () => {   // sandık açılıp ekran kapanınca sayılar yenilenir
    document.querySelectorAll('[data-olta]').forEach(b => { const n = oltaSayisi(b.dataset.olta); if (!n) b.remove(); else b.innerHTML = `🎁 ${tt(OLTA_AD[b.dataset.olta])} ×${n}`; });
  });

  function ac() {
    cssEkle(); try { sesAc(); } catch (e) { }
    if (G.state !== 'menu') demo();
    D = null; try { Konus.sus(); } catch (e) { }
    const say = {}; SEVIYELER.forEach(l => { say[l] = havuz(l).length; });
    goster(`<div class="ust-satir"><button class="geri" id="ck2-geri">${tt('← Geri')}</button></div>
      <div class="gs-bas">🔐 ${tt('ŞİFRELİ KASA')}</div>
      <p class="gs-soru">${tt('Seviyeni seç')}</p>
      <div class="ck2-sec">${SEVIYELER.map(l => `<button data-l="${l}" ${say[l] ? '' : 'disabled'}>${l}<small>${tt('{n} cümle', { n: say[l] })}</small></button>`).join('')}</div>
      <div class="row">${oltaDugmeleri()}</div>`, 'genis', 'cekirdek');
    $('#ck2-geri').onclick = geri;
    card.querySelectorAll('.ck2-sec button[data-l]').forEach(b => b.onclick = () => { tik(); OT = oturumKur(b.dataset.l); if (OT) turAc(); });
  }
  /* ---------------- KARİYER: sandık açmadan önce son tur = Şifreli Kasa ----------------
     Açık ekran (kartın içi, olayları ile) kenara alınır; kasa açılınca geri konur ve Macera Sandığı açılır. */
  let BALIK = null;
  function balikOncesi(lvl, sonra) {
    if (BALIK) return;
    if (SEVIYELER.indexOf(lvl) < 0) lvl = 'A1';
    let ot = null;
    try { cssEkle(); ot = oturumKur(lvl, ['kasa']); } catch (e) { ot = null; }
    if (!ot) { sonra(); return; }
    const frag = document.createDocumentFragment(); while (card.firstChild) frag.appendChild(card.firstChild);
    BALIK = { frag, cls: card.className, ekran, tut: tutOpen, ovAcik: ov.classList.contains('show'), sonra, ot: OT, sc: card.scrollTop };
    try { sesAc(); } catch (e) { }
    ov.classList.add('ck2-ust'); OT = ot; OT.balik = true; turAc();
  }
  function balikDon() {
    const b = BALIK; if (!b) return null; BALIK = null;
    try { Konus.sus(); } catch (e) { } ucanTemizle(); OT = b.ot;
    card.innerHTML = ''; card.appendChild(b.frag); card.className = b.cls; card.scrollTop = b.sc;
    ov.classList.remove('ck2-ust'); ekran = b.ekran; tutOpen = b.tut; if (!b.ovAcik) ov.classList.remove('show');
    return b;
  }
  function geri() { if (BALIK) { balikDon(); return; } try { Konus.sus(); } catch (e) { } ucanTemizle(); OT = null; if (typeof girisSecimAc === 'function') girisSecimAc('antrenman'); else acilisAc(); }

  /* ---------------- ÇEVİR BUL KASASI (görünüm) ---------------- */
  /* ---------------- ÇEVİR BUL KASASI (görünüm: çelik + pirinç) ---------------- */
  let SVG_NO = 0;
  // büyük pirinç kasa çarkı: dış kollar, kadranlı yüz, iç tekerlek kolları, göbek. .kadran-don her kilitte döner
  function carkKasaSvg() {
    const id = 'ksc' + (++SVG_NO);
    const dis = [...Array(8)].map((_, i) => `<g transform="rotate(${i * 45 + 22.5} 100 100)"><rect x="94.5" y="0" width="11" height="40" rx="5" fill="url(#${id}p)" stroke="#5c3f0e" stroke-width="1.4"/><circle cx="100" cy="2" r="9.5" fill="url(#${id}d)" stroke="#5c3f0e" stroke-width="1.4"/></g>`).join('');
    const ic = [...Array(8)].map((_, i) => `<rect x="96" y="36" width="8" height="40" rx="3" fill="url(#${id}p)" stroke="#5c3f0e" stroke-width="1" transform="rotate(${i * 45} 100 100)"/>`).join('');
    const tik = [...Array(60)].map((_, i) => `<rect x="99.3" y="35" width="1.4" height="${i % 5 ? 5 : 9}" fill="#232a31" transform="rotate(${i * 6} 100 100)"/>`).join('');
    return `<svg class="kadran" viewBox="-12 -12 224 224" aria-hidden="true"><defs>
      <radialGradient id="${id}d" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff4c2"/><stop offset=".45" stop-color="#e3b650"/><stop offset="1" stop-color="#7d5a14"/></radialGradient>
      <linearGradient id="${id}p" x1="0" x2="1"><stop offset="0" stop-color="#8a6418"/><stop offset=".5" stop-color="#f5d888"/><stop offset="1" stop-color="#8a6418"/></linearGradient>
      <radialGradient id="${id}c" cx=".4" cy=".35" r=".85"><stop offset="0" stop-color="#d9dfe5"/><stop offset=".55" stop-color="#8c97a3"/><stop offset="1" stop-color="#4c5560"/></radialGradient>
      <radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset=".7" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
      <circle cx="100" cy="104" r="104" fill="url(#${id}g)"/>
      <g class="kadran-don">${dis}
        <circle cx="100" cy="100" r="76" fill="none" stroke="url(#${id}d)" stroke-width="18"/>
        <circle cx="100" cy="100" r="85" fill="none" stroke="#5c3f0e" stroke-width="1.6"/>
        <circle cx="100" cy="100" r="67" fill="url(#${id}c)" stroke="#5c3f0e" stroke-width="1.6"/>
        ${tik}
        <circle cx="100" cy="100" r="52" fill="none" stroke="#5d6771" stroke-width="2"/><circle cx="100" cy="100" r="46" fill="none" stroke="#a9b3bd" stroke-width="1"/>
        ${ic}
        <circle cx="100" cy="100" r="40" fill="none" stroke="url(#${id}d)" stroke-width="7"/></g>
      <circle cx="100" cy="100" r="24" fill="url(#${id}d)" stroke="#5c3f0e" stroke-width="2"/>
      <circle cx="100" cy="100" r="13" fill="url(#${id}c)" stroke="#5c3f0e" stroke-width="1.5"/>
      <ellipse cx="92" cy="92" rx="7" ry="4" fill="#fff" opacity=".45"/></svg>`;
  }
  // parlayan sandık (kasanın içindeki ödül; cark1.html sandikSvg)
  function oltaSvg(tur) {
    if (typeof sandikSvg === 'function') return sandikSvg(OLTA_AD[tur] ? tur : 'tahta', 'olta-svg');
    const id = 'kso' + (++SVG_NO);
    return `<svg class="olta-svg" viewBox="0 0 120 150" aria-hidden="true"><defs>
      <radialGradient id="${id}g"><stop offset="0" stop-color="#fff8d6"/><stop offset=".35" stop-color="#ffd76a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb800" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}r" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#6a4512"/><stop offset=".55" stop-color="#e7bd55"/><stop offset="1" stop-color="#fff1bd"/></linearGradient></defs>
      <circle class="isik" cx="64" cy="70" r="60" fill="url(#${id}g)"/>
      <path d="M18 140 Q 52 74 106 12" stroke="url(#${id}r)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M18 140 L 34 112" stroke="#3b2612" stroke-width="10" stroke-linecap="round"/>
      <path d="M21 134 L 31 117" stroke="#7a5228" stroke-width="3" stroke-linecap="round"/>
      ${[[52, 84], [70, 56], [88, 33]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="none" stroke="#e9eef3" stroke-width="1.6"/>`).join('')}
      <circle cx="40" cy="113" r="10" fill="#d7dde3" stroke="#59626c" stroke-width="2"/><circle cx="40" cy="113" r="3.5" fill="#59626c"/>
      <path d="M106 12 Q 114 52 101 92" stroke="#eef3f7" stroke-width="1.3" fill="none"/>
      <path d="M101 92 v9 a6 6 0 0 1 -12 0 v-3" stroke="#dfe5ea" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;
  }
  // kilit dişlisi: durum = 'acik' (yeşil ✓) | 'aranan' (büyüteç) | 'kilitli' (asma kilit)
  function disliSvg(durum) {
    const id = 'ksd' + (++SVG_NO), n = 10, pt = [];
    for (let i = 0; i < n; i++) { const a = i * 360 / n; [[-11, 22], [-6, 29], [6, 29], [11, 22]].forEach(([d, r]) => { const x = (a + d) * Math.PI / 180; pt.push((32 + r * Math.sin(x)).toFixed(1) + ',' + (32 - r * Math.cos(x)).toFixed(1)); }); }
    const ic = durum === 'acik' ? '<circle cx="32" cy="32" r="16" fill="#2fae5c" stroke="#b9f3c9" stroke-width="2"/><path d="M24 32 l6 6 l11 -12" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
      : durum === 'aranan' ? '<circle cx="32" cy="32" r="16" fill="#3b4652" stroke="#f3d37a" stroke-width="2"/><circle cx="29.5" cy="29.5" r="7.5" fill="#bfe3ff" fill-opacity=".55" stroke="#e9eef3" stroke-width="3"/><path d="M35 35 l7 7" stroke="#c9962c" stroke-width="5" stroke-linecap="round"/>'
      : '<circle cx="32" cy="32" r="16" fill="#3a424c" stroke="#8b96a3" stroke-width="2"/><path d="M26.5 30 v-4 a5.5 5.5 0 0 1 11 0 v4" stroke="#e3b650" stroke-width="3" fill="none"/><rect x="23.5" y="29" width="17" height="13" rx="2.5" fill="#e3b650" stroke="#7d5a14" stroke-width="1.2"/><circle cx="32" cy="35" r="2" fill="#5c3f0e"/>';
    return `<svg class="disli ${durum}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5d888"/><stop offset=".55" stop-color="#c9962c"/><stop offset="1" stop-color="#6b4a12"/></linearGradient></defs>
      <polygon points="${pt.join(' ')}" fill="url(#${id})" stroke="#5c3f0e" stroke-width="1.2"/>${ic}</svg>`;
  }
  // havuzun yanındaki şifre kadranı
  function sifreSvg() {
    const id = 'kss' + (++SVG_NO);
    return `<svg class="sifre" viewBox="0 0 80 86" aria-hidden="true"><defs><radialGradient id="${id}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff4c2"/><stop offset=".5" stop-color="#d9a940"/><stop offset="1" stop-color="#6b4a12"/></radialGradient></defs>
      <rect x="33" y="0" width="14" height="10" rx="3" fill="#c9962c" stroke="#5c3f0e"/><circle cx="40" cy="48" r="36" fill="url(#${id})" stroke="#5c3f0e" stroke-width="2"/>
      <circle cx="40" cy="48" r="26" fill="#e8eef3" stroke="#8a6418" stroke-width="2"/>${[...Array(40)].map((_, i) => `<rect x="39.5" y="23" width="1" height="${i % 5 ? 3 : 6}" fill="#3a3a3a" transform="rotate(${i * 9} 40 48)"/>`).join('')}
      <circle cx="40" cy="48" r="10" fill="url(#${id})" stroke="#5c3f0e"/><path d="M40 24 l-3 -5 h6 z" fill="#b8262e"/></svg>`;
  }
  const KILIT_DURUM = { acik: 'AÇILDI 🔓', aranan: 'ŞİMDİ: ÇEVİR & BUL! 🔍', kilitli: 'SONRAKİ 🔒' };
  const KILIT_BASLIK = { cek: ['ÇEKİRDEK KİLİDİ', 'CORE LOCK'], kuy: ['KUYRUK KİLİDİ', 'TAIL LOCK'], bag: ['BAĞLAÇ KİLİDİ', 'CONNECTOR LOCK'] };
  const KILIT_ALT = { cek: 'Kim + Ne yaptı + Neyi', kuy: 'Nasıl + Kiminle + Nerede + Ne zaman', bag: 'Bağlaç + Neden / Amaç' };
  // kilit satırları (sağ panel): her satırda dişli, başlık + durum, yuvalar (soru + Türkçesi)
  function kasaKilitHtml(kilitler, yuvaHtml) {
    return `<div class="ks-kilitler">${kilitler.map((a, i) => `<div class="asama ${a} ${i ? 'kapali' : 'aktif'}" data-a="${a}">
      <div class="ks-disli">${disliSvg(i ? 'kilitli' : 'aranan')}</div>
      <div class="ks-ic"><div class="ab">${i + 1}. ${tt(KILIT_BASLIK[a][0])} <small>(${KILIT_BASLIK[a][1]})</small> — <span class="dr">[${tt(KILIT_DURUM[i ? 'kilitli' : 'aranan'])}]</span></div>
        <div class="kilit"></div><div class="yuvalar">${yuvaHtml(a)}</div></div></div>`).join('')}</div>`;
  }
  // tam ekran kasa sahnesi (tasarım görseli): üst bant, Türkçe levha, görev, kasa + kilitler, seçenek havuzu, düğmeler, ipucu
  function kasaSahne(k, orta, o) {
    const n = o.kilitler.length;
    goster(`<div class="ck2 kasa-tema">
      <div class="ks-ust"><button class="geri" id="ck2-geri" aria-label="${esc(tt('← Geri'))}">←</button>
        <div class="ks-marka">${disliSvg('aranan')}<div><b>${tt('CÜMLE ÇARKI')}</b><small>${tt('İNGİLİZCE DÜŞÜNME AKADEMİSİ')}</small></div></div>
        <div class="ks-bolum"><b><span>${tt('BÖLÜM')} ${OT.i + 1}:</span> ${tt('Çevir Bul Kasa Şifresi')} <small>(${tt('Ödül')}: ${tt(OLTA_AD[o.boy])} 🎁)</small></b>
          <div class="ks-bar">${o.kilitler.map(() => '<i>🔒</i>').join('')}</div></div>
        <div class="ks-ist"><small>${tt('PUAN')}:</small><b id="ck2-puan">${OT.puan}</b></div>
        <div class="ks-ist"><small>${tt('KİLİTLER')}:</small><b><span id="ck2-kilitsay">0/${n}</span> ${tt('Açıldı')}</b></div>
        <div class="ks-ist"><small>🔥 ${tt('SERİ')}:</small><b>${OT.seri || 0}</b></div></div>
      <div class="ks-tr"><b>${tt('TÜRKÇE')}:</b> “${esc(trBuyuk(k.tr))}”</div>
      <div class="ks-gorev"><b>${tt('GÖREV')}:</b> ${tt('Türkçesini düşün, doğru İngilizce öbeği')} <b>${tt('ÇEVİR BUL')}</b> ${tt('ve kilide yerleştir!')}</div>
      <div class="ks-govde">
        <div class="ck2-kasa"><div class="ks-kb">${tt('ÇEVİR BUL KASASI')}</div>
          <div class="ks-kg"><div class="ks-kl">${o.kilitler.map((a, i) => `<div class="ks-kk${i ? '' : ' aranan'}" data-kk="${a}"><b>${tt('KİLİT')} ${i + 1}</b><span>${i ? '🔒 ' + tt('KİLİTLİ') : '🔍 ' + tt('ARANIYOR')}</span><small>${tt(KILIT_AD[a])}</small></div>`).join('')}</div>
            <div class="ks-kc">${carkKasaSvg()}</div>
            <div class="ks-kp"><div class="ks-kp-ic">${oltaSvg(o.boy)}<span>${tt(OLTA_AD[o.boy])}</span></div>
              <div class="ks-kp-kapi"><i class="ks-kol"></i><span>${tt('KİLİTLERİ AÇ, SANDIĞI AL!')}</span></div></div></div></div>
        <div class="orta">${orta}</div></div>
      <div class="ks-alt"><div class="ks-havuz"><div class="ks-sifre">${sifreSvg()}</div><div class="ks-hv">
          <div class="havuz-bas"><b>${tt('ÇEVİR & BUL SEÇENEKLERİ')}</b> <small>(${tt('Doğru öbeği seçip kilide yerleştir')})</small></div>
          <div class="havuz-k">${o.havuz}</div></div></div>
        <div class="dug"><button class="kontrol" id="ck2-kontrol">🔑 <span class="uzun">${tt('ŞİFREYİ KONTROL ET / ÇEVİR')}</span><span class="kisa">${tt('KONTROL ET')}</span></button><button class="ipal" id="ck2-ipal">${tt('İPUCU AL')}</button></div></div>
      <div class="ipucu" role="status"><span>💡</span><b>${tt('Kasa Şifresi İpucu')}:</b><span class="m">${esc(tt(o.ipucu || ''))}</span></div>
    </div>`, 'genis ck2-kart kasa-kart', 'cekirdek');
    $('#ck2-geri').onclick = geri;
    kasaSigdir(); setTimeout(kasaSigdir, 300);
  }
  function kasaDurum(kilitler, ai) {   // ai: açılan kilit sayısı
    const el = card.querySelector('.ck2 .ck2-kasa'); if (!el) return;
    kilitler.forEach((a, i) => {
      const d = i < ai ? 'acik' : i === ai ? 'aranan' : 'kilitli';
      const kk = el.querySelector(`[data-kk="${a}"]`);
      kk.classList.toggle('acik', d === 'acik'); kk.classList.toggle('aranan', d === 'aranan');
      kk.querySelector('span').textContent = d === 'acik' ? '🔓 ' + tt('AÇILDI') : d === 'aranan' ? '🔍 ' + tt('ARANIYOR') : '🔒 ' + tt('KİLİTLİ');
      const sat = card.querySelector(`.ck2 .ks-kilitler .asama[data-a="${a}"]`); if (!sat) return;
      sat.classList.toggle('acildi', d === 'acik');
      sat.querySelector('.ks-disli').innerHTML = disliSvg(d);
      sat.querySelector('.dr').textContent = '[' + tt(KILIT_DURUM[d]) + ']';
      if (d === 'acik' && !sat.querySelector('.bulundu')) {
        const b = document.createElement('div'); b.className = 'bulundu';
        b.innerHTML = `✔ ${tt(KILIT_AD[a] + ' bulundu!')}`; sat.querySelector('.ks-ic').appendChild(b);
      }
    });
    const dn = el.querySelector('.kadran-don'); if (dn) dn.style.transform = `rotate(${ai * 120}deg)`;
    card.querySelectorAll('.ck2 .ks-bar i').forEach((x, i) => { x.classList.toggle('ok', i < ai); x.textContent = i < ai ? '★' : '🔒'; });
    const n = $('#ck2-kilitsay'); if (n) n.textContent = ai + '/' + kilitler.length;
    kasaSigdir(); setTimeout(kasaSigdir, 500);
  }

  // Ortak ekran: üst bilgi, Türkçe kartı, çark, kamera, orta içerik, havuz, ipucu çubuğu, düğmeler
  function sahne(k, gorev, orta, o) {
    o = o || {};
    goster(`<div class="ck2">
      <div class="ust"><button class="geri" id="ck2-geri" aria-label="${esc(tt('← Geri'))}">←</button>
        <div class="bas"><b>${tt('CÜMLE ÇARKI')} · ${esc(o.baslik || '')}</b>
          <div class="noktalar">${OT.turlar.map((t, i) => `<i class="${i < OT.i ? 'ok' : i === OT.i ? 'simdi' : ''}"></i>`).join('')}
            ${o.kasa ? `<span class="ek">🔒 ${tt('KİLİTLER')} <span id="ck2-kilitsay">0/${o.kasa.kilitler.length}</span></span>` : ''}<span class="ek">🔥 ${OT.seri || 0}</span></div></div>
        <div class="puan">${tt('PUAN')}: <span id="ck2-puan">${OT.puan}</span></div></div>
      <div class="govde${o.kasa ? ' kasa-g' : ''}">${o.kasa ? kasaHtml(o.kasa) : `<div class="ck2-cark"><b>${tt('DÜŞÜNCE ÇARKI')}</b>${carkSvg()}</div>`}
        <div class="sag">
          <div class="tr-kart"><small>${tt('TÜRKÇE')}:</small><div class="cumle">“${esc(trBuyuk(k.tr))}”</div><div class="gorev">${tt('Görev')}: ${esc(gorev)}</div></div>
          ${o.kamera ? `<div class="kamera"><span class="yazi" aria-live="polite"></span><small>${tt('🎬 Kamera: büyük resim bekleniyor…')}</small></div>` : ''}
          <div class="orta">${orta}</div>
        </div></div>
      ${o.havuz != null ? `<div class="havuz-bas">${o.kasa ? tt('ÇEVİR & BUL SEÇENEKLERİ') : tt('KELİME VE ÖBEK HAVUZU')}</div><div class="havuz-k">${o.havuz}</div>` : ''}
      <div class="alt"><div class="ipucu" role="status"><span>💡</span><span class="m">${esc(o.ipucu || '')}</span></div>
        <div class="dug">${o.kontrol ? `<button class="kontrol" id="ck2-kontrol">${o.kasa ? '🔑 ' + tt('ŞİFREYİ KONTROL ET') : tt('KONTROL ET')}</button>` : ''}<button class="ipal" id="ck2-ipal">${tt('İPUCU AL')}</button></div></div>
    </div>`, 'genis ck2-kart', 'cekirdek');
    $('#ck2-geri').onclick = geri;
  }
  function ipucu(m, tur) {
    const el = card.querySelector('.ck2 .ipucu'); if (!el) return;
    el.querySelector('.m').textContent = m ? tt(m) : '';
    el.classList.toggle('kotu', tur === 'kotu'); el.classList.toggle('iyi', tur === 'iyi');
    kasaSigdir();
  }
  // telefonda kasa ekranı kaydırma istemesin: taşarsa adım adım sıkışır (sik → sik2)
  function kasaSigdir() {
    const k = card.querySelector('.ck2.kasa-tema'); if (!k) return;
    k.classList.remove('sik', 'sik2', 'sik3');
    if (window.innerWidth > 720) return;
    const tasar = () => card.scrollHeight > card.clientHeight;
    if (tasar()) k.classList.add('sik');
    if (tasar()) k.classList.add('sik2');
    if (tasar()) k.classList.add('sik3');
  }
  window.addEventListener('resize', () => kasaSigdir());
  document.addEventListener('pointerup', () => { setTimeout(kasaSigdir, 80); setTimeout(kasaSigdir, 650); });   // blok yuvaya girince yükseklik değişir
  function puanEkle(n) { OT.puan += n; const el = $('#ck2-puan'); if (el) el.textContent = OT.puan; }

  function turAc() {
    ucanTemizle();
    const t = OT.turlar[OT.i]; t.hata = 0; t.ipucu = 0;
    if (t.tur === 'kur' || t.tur === 'bag' || t.tur === 'kasa') kurAc(t);
    else if (t.tur === 'sira') siraAc(t);
    else if (t.tur === 'fazla') fazlaAc(t);
    else eslesmeAc(t);
  }
  function turBitti(t) {
    if (!t.hata && !t.ipucu) { OT.hatasiz++; OT.seri = (OT.seri || 0) + 1; } else OT.seri = 0;
    OT.i++;
    if (OT.i < OT.turlar.length) turAc(); else sonuc();
  }
  function sonuc() {
    const n = OT.turlar.length, y = OT.hatasiz, yildiz = y >= n - 1 ? 3 : y >= Math.ceil(n / 2) ? 2 : 1;
    try { Ses.cal(yildiz === 3 ? 'zafer' : 'yukselis', { ses: 0.7 }); Yerel.titret('basari'); } catch (e) { }
    try {
      const st = JSON.parse(localStorage.getItem('ne_cekirdek') || '{}');
      st[OT.lvl] = Math.max(st[OT.lvl] || 0, yildiz); st.oynanan = (st.oynanan || 0) + 1;
      localStorage.setItem('ne_cekirdek', JSON.stringify(st));
    } catch (e) { }
    const lvl = OT.lvl, puan = OT.puan;
    goster(`<div class="ck2" style="text-align:center"><div class="go zafer">${tt('OTURUM TAMAM!')}</div>
      <div style="font-size:34px;margin:4px 0">${'⭐'.repeat(yildiz)}${'☆'.repeat(3 - yildiz)}</div>
      <p class="aciklama ortali">${tt('{y}/{n} tur hatasız ve ipucusuz · {p} puan', { y, n, p: puan })}</p>
      <div class="row">${oltaDugmeleri()}</div>
      <button class="big" id="ck2-yine">${tt('YENİ OTURUM ▶')}</button>
      <div class="row"><button class="sec" id="ck2-son">${tt('← Geri')}</button></div></div>`, 'genis', 'cekirdek');
    $('#ck2-yine').onclick = () => { tik(); OT = oturumKur(lvl); if (OT) turAc(); };
    $('#ck2-son').onclick = geri;
  }

  /* ---------------- sürükle / dokun ---------------- */
  function ucanTemizle() { document.querySelectorAll('.ck2-ucan').forEach(e => e.remove()); }
  function surukle(el, o) {
    el.onpointerdown = e => {
      if (e.button > 0) return;
      const x0 = e.clientX, y0 = e.clientY; let kopya = null, sonHedef = null;
      try { el.setPointerCapture(e.pointerId); } catch (er) { }
      const hedefAl = (x, y) => (o.hedefler ? o.hedefler() : []).find(h => h !== el && (r => x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4)(h.getBoundingClientRect()));
      el.onpointermove = m => {
        if (!kopya && o.hedefler && Math.hypot(m.clientX - x0, m.clientY - y0) > 8) {
          kopya = document.createElement('div'); kopya.className = 'ck2-ucan';
          const c = el.cloneNode(true); c.classList.remove('sec', 'parla', 'geri', 'ok'); kopya.appendChild(c);
          document.body.appendChild(kopya); el.classList.add('sur');
        }
        if (kopya) {
          kopya.style.left = m.clientX + 'px'; kopya.style.top = m.clientY + 'px';
          const h = hedefAl(m.clientX, m.clientY);
          if (h !== sonHedef) { if (sonHedef) sonHedef.classList.remove('hedef'); if (h && h.classList.contains('yuva')) h.classList.add('hedef'); sonHedef = h; }
        }
      };
      el.onpointerup = el.onpointercancel = u => {
        el.onpointermove = el.onpointerup = el.onpointercancel = null;
        if (sonHedef) sonHedef.classList.remove('hedef');
        if (kopya) {
          kopya.remove(); el.classList.remove('sur');
          const h = u.type === 'pointerup' ? hedefAl(u.clientX, u.clientY) : null;
          if (h) o.birak(h); else if (o.bosaBirak) o.bosaBirak();
        } else if (u.type === 'pointerup') o.bas();
      };
    };
  }
  function geriYayla(el, kaynak) {   // blok, bırakıldığı yerden havuzdaki yerine yaylanarak döner
    if (!el) return;
    if (kaynak) { const a = el.getBoundingClientRect(), b = kaynak.getBoundingClientRect(); el.style.setProperty('--dx', (b.left - a.left) + 'px'); el.style.setProperty('--dy', (b.top - a.top) + 'px'); }
    else { el.style.removeProperty('--dx'); el.style.removeProperty('--dy'); }
    el.classList.remove('geri'); void el.offsetWidth; el.classList.add('geri');
  }
  function parlat(el) { if (!el) return; el.classList.remove('parla'); void el.offsetWidth; el.classList.add('parla'); }

  /* ---------------- KUR / BAĞLAÇLI UZUN CÜMLE ---------------- */
  function kurAc(t) {
    const kasa = t.tur === 'kasa', k = t.k, bag = (t.tur === 'bag' || kasa) ? k.bag : null;
    // bloklar: ana cümle öbekleri + (bağlaç, ek öbek, çeldirici bağlaç) + kasada ÇEVİR BUL çeldiricileri
    const bl = k.oz.map((o, i) => ({ i, rol: o.rol, en: o.en, asama: o.cek ? 'cek' : 'kuy', soru: o.soru, tr: o.trYok ? '(' + o.tr + ')' : o.tr }));
    if (bag) {
      bl.push({ i: bl.length, rol: 'baglac', en: bag.en, asama: 'bag', soru: 'BAĞLAÇ?', tr: bag.tr });
      bl.push({ i: bl.length, rol: 'yan', en: bag.yanCumle, asama: 'bag', soru: BAG_YUVA[bag.k], tr: bag.yan.tr });
      const c = BAG_CELDIRICI[bag.k]; if (c && !kelimeVar(sade(k.en), c)) bl.push({ i: bl.length, rol: 'baglac', en: c, asama: 'bag', celdirici: true });
    }
    if (kasa) (t.ek || []).forEach(c => bl.push({ i: bl.length, rol: c.rol, en: c.en, asama: c.asama, celdirici: true, cevir: c }));
    const yuvaBl = bl.filter(b => !b.celdirici);
    const asamaYuva = a => yuvaBl.filter(b => b.asama === a);
    // kasada yuvanın altında Türkçesi yazar: oyuncu anlamı okuyup İngilizcesini "çevirip bulur"
    const yuvaHtml = a => asamaYuva(a).map((b, j) => (j ? '<span class="arti">+</span>' : '') +
      `<div class="yuva-k"><div class="yuva" data-y="${b.i}"></div><div class="et">${esc(tt(soruYaz(b.soru)))}${kasa ? `<em>${esc(b.tr)}</em>` : ''}</div></div>`).join('');
    const varRol = new Set(k.oz.map(o => o.rol));
    const orta = `<div class="serit${kasa ? ' kasa-serit' : ''}">
      <div class="asama cek aktif" data-a="cek"><div class="ab">1. ${kasa ? tt('ÇEKİRDEK KİLİDİ') : tt('ÇEKİRDEK (CORE)')}<small>${tt('Kim + Ne Yaptı + Neyi')}</small></div><div class="kilit"></div><div class="yuvalar">${yuvaHtml('cek')}</div></div>
      ${asamaYuva('kuy').length ? `<span class="bagla">→</span><div class="asama kuy kapali" data-a="kuy"><div class="ab">2. ${kasa ? tt('KUYRUK KİLİDİ') : tt('KUYRUK (TAIL)')}<small>${Object.keys(KUYRUK_SIRA).map(r => `<i class="${varRol.has(r) ? 'var' : ''}">${tt(trBuyuk(ROL_AD[r]))}</i>`).join(' → ')}</small></div><div class="kilit">🔒</div><div class="yuvalar">${yuvaHtml('kuy')}</div></div>` : ''}
      ${bag ? `<span class="bagla">→</span><div class="asama bag kapali" data-a="bag"><div class="ab">${asamaYuva('kuy').length ? 3 : 2}. ${kasa ? tt('BAĞLAÇ KİLİDİ') : tt('BAĞLAÇ & EK UZANTI')}<small>${tt('Bağlaç')} + ${tt(soruYaz(BAG_YUVA[bag.k]))}</small></div><div class="kilit">🔒</div><div class="yuvalar">${yuvaHtml('bag')}</div></div>` : ''}
    </div>`;
    const havuzHtml = karistir(bl.slice()).map(b => `<button class="blk r-${b.rol}${kasa ? ' kasa-blk' : ''}" data-b="${b.i}">${esc(b.en)}</button>`).join('');
    const asamalar = ['cek', 'kuy', 'bag'].filter(a => asamaYuva(a).length);
    const oltaBoy = OLTA_BOY[OT.lvl] || 'tahta';
    if (kasa) kasaSahne(k, kasaKilitHtml(asamalar, yuvaHtml), { kilitler: asamalar, boy: oltaBoy, havuz: havuzHtml,
      ipucu: tt('Önce ana çekirdeği çevir bul ({c}) → Sonra ayrıntıları tak → En son bağlacı yerleştir!', { c: asamaYuva('cek').map(b => b.tr).join(' + ') }) });
    else sahne(k, kasa ? tt('Türkçesini düşün, doğru İngilizce öbeği ÇEVİR BUL ve kilide yerleştir!') : bag ? tt('Önce çekirdeği kilitle, sonra kuyruğu ve bağlacı tak!') : tt('Önce çekirdeği kilitle, sonra kuyruğu tak!'), orta,
      { baslik: kasa ? tt('Çevir Bul Kasa Şifresi') + ' (' + tt('Ödül') + ': ' + tt(OLTA_AD[oltaBoy]) + ')' : bag ? tt('Bağlaçlı Uzun Cümle') : tt('Çekirdek & Kuyruk'),
        kamera: !kasa, havuz: havuzHtml, kontrol: true, kasa: kasa ? { kilitler: asamalar, boy: oltaBoy } : null,
        ipucu: kasa ? 'Kasa şifresi: önce çekirdeği çevir bul, sonra ayrıntıları tak, en son bağlacı yerleştir.' : 'İngilizcede önce büyük resmi söyle, sonra ayrıntıları ekle.' });
    let ai = 0, bitti = false;
    const acikAsama = () => asamalar[ai];
    const kamera = card.querySelector('.ck2 .kamera .yazi'), kamEt = card.querySelector('.ck2 .kamera small');
    const blokEl = i => card.querySelector(`.ck2 .blk[data-b="${i}"]`);
    const yuvaEl = i => card.querySelector(`.ck2 .yuva[data-y="${i}"]`);
    const bosYuvalar = () => asamaYuva(acikAsama()).filter(b => !yuvaEl(b.i).firstChild);
    const kontrolBtn = $('#ck2-kontrol');
    const kontrolDurum = () => kontrolBtn.classList.toggle('hazir', !bitti && bosYuvalar().length === 0);
    carkGoster(bag ? 'uzun' : 'cek'); setTimeout(() => { if (!bitti && ai === 0) carkGoster('cek'); }, bag ? 900 : 0);

    function kameraYaz(yeni) {   // çekirdek kilitlenince sahne kurulur; her ayrıntıda kamera geri çekilir
      if (!kamera || (ai === 0 && !bitti)) return;
      kamera.innerHTML = yuvaBl.filter(b => yuvaEl(b.i).firstChild)
        .map(b => `<span class="${b.asama === 'cek' ? 'c' : b.asama === 'kuy' ? 'k' : 'b'}${yeni && b.i === yeni.i ? ' yeni' : ''}">${esc(b.en)}</span>`).join(' ');
      const ayr = yuvaBl.filter(b => b.asama !== 'cek' && yuvaEl(b.i).firstChild).length;
      kamera.style.transform = `scale(${Math.max(0.58, 1 - ayr * 0.1).toFixed(2)})`;
      kamEt.textContent = yeni ? tt('🎬 Kamera geri çekiliyor: + {s}', { s: tt(soruYaz(yeni.soru)) }) : tt('🎬 Büyük resim');
      if (yeni) { carkGoster('kamera'); setTimeout(() => { if (!bitti) carkGoster(acikAsama() === 'bag' ? 'bag' : acikAsama()); }, 650); }
    }
    function yanlisIpucu(b, hedefB) {
      if (b.cevir) {   // ÇEVİR BUL: seçilenin anlamı ve aranan Türkçe
        const yb = asamaYuva(b.asama).find(x => x.i === b.cevir.hedef) || hedefB;
        return tt('“{e}” = {t}. Aranan: “{a}”', { e: b.en, t: b.cevir.tr, a: yb.tr });
      }
      if (b.celdirici) return tt('“{c}” uymaz. {a} · {b}', { c: b.en, a: tt(BAG_TANIM[bag.k]), b: tt(BAG_TANIM[b.en] || '') });
      const a = acikAsama();
      if (b.asama !== a) return b.asama === 'bag' ? IPUCU.bagErken : IPUCU.kuyrukErken;
      if (a === 'cek') return hedefB.rol === 'S' ? IPUCU.ozneOnce : hedefB.rol === 'V' ? IPUCU.fiilOzneden : IPUCU.nesneFiilden;
      if (a === 'kuy') {
        const x = KUYRUK_SIRA[b.rol] < KUYRUK_SIRA[hedefB.rol] ? b : hedefB, y = x === b ? hedefB : b;
        return tt('İngilizcede genelde önce {a}, sonra {b} gelir.', { a: tt(ROL_AD[x.rol]), b: tt(ROL_AD[y.rol]) });
      }
      return b.rol === 'yan' ? tt('Önce bağlaç, sonra ek öbek: {b} …', { b: bag.en }) : 'Bağlaç, ek öbeğin başına gelir.';
    }
    function dene(b, hedefYuva) {   // hedefYuva: sürüklenip bırakılan yuva; yoksa (dokunma) ilk boş yuva
      if (bitti) return;
      const el = blokEl(b.i), yb = hedefYuva || bosYuvalar()[0] || asamaYuva(acikAsama())[0];
      const kaynak = hedefYuva ? yuvaEl(yb.i) : null;
      if (!b.celdirici && b.asama === acikAsama() && b.i === yb.i) {
        const y = yuvaEl(yb.i); y.classList.add('dolu');
        el.classList.remove('sec', 'parla', 'geri'); el.classList.add('ok'); el.onpointerdown = null;
        y.appendChild(el); iyi(); puanEkle(10); kameraYaz(b);
        const a = acikAsama();
        if (!bosYuvalar().length) ipucu(a === 'cek' ? IPUCU.kilitle : a === 'kuy' ? IPUCU.kuyKilitle : IPUCU.bagBitir, 'iyi'); else ipucu('');
        kontrolDurum(); return;
      }
      t.hata++; kotu(); geriYayla(el, kaynak); ipucu(yanlisIpucu(b, yb), 'kotu');
    }
    // (13 Aralık 2026, kullanıcı isteği) Şifreli Kasa eski oynanışına döndü: öbekleri sürükleyip kilide yerleştir. Şifre çarkları (kasaTamburlar) kapalı.
    // ŞİFRE ÇARKLARI (kasa): her kutu dikey dönen bir çark; her çarkta aynı seçenekler (oyundaki havuz),
    // oyuncu hangisini hangi kutuya koyacağını kendisi seçer; KONTROL ET ile doğrular kilitlenir.
    // (11 Aralık 2026, kullanıcı isteği: "kelimeleri kaydırıp doğru kelimede durarak ilerlemek, gerçek kasa şifresi hissi")
    function kasaTamburlar() {
      const kok = card.querySelector('.ck2.kasa-tema'); kok.classList.add('tamburlu');
      const kullanildi = new Set();   // doğru yerleşip kilitlenen bloklar sonraki çarklarda yer almaz
      const sira = karistir(bl.slice());   // seçeneklerin sırası her çarkta aynı
      let tamburlar = [];
      function asamaKur() {
        const a = acikAsama(), sl = asamaYuva(a);
        const liste = sira.filter(b => !kullanildi.has(b.i));
        const el = card.querySelector(`.ck2 .asama[data-a="${a}"] .yuvalar`);
        if (el) el.style.setProperty('--sutun', sl.length > 3 ? 2 : sl.length);
        tamburlar = sl.map((slot, j) => {
          let bas = Math.floor(Math.random() * liste.length);
          for (let d = 0; d < liste.length && sade(liste[bas].en) === sade(slot.en); d++) bas = (bas + 1) % liste.length;
          return { slot, tb: tamburKur(yuvaEl(slot.i), liste, bas), ok: false };
        });
        kontrolBtn.classList.add('hazir');
      }
      kontrolBtn.onclick = () => {
        if (bitti) return;
        let yanlis = null;
        tamburlar.forEach(x => {
          if (x.ok) return;
          const v = x.tb.deger();
          if (sade(v.en) === sade(x.slot.en)) { x.ok = true; x.tb.kilitle(); kullanildi.add(v.i); kullanildi.add(x.slot.i); puanEkle(10); }
          else { x.tb.sars(); if (!yanlis) yanlis = { v, x }; }
        });
        if (yanlis) {
          t.hata++; kotu(); ipucu(yanlisIpucu(yanlis.v, yanlis.x.slot), 'kotu');
          if (tamburlar.some(x => x.ok)) try { Ses.cal('kelime', { ses: 0.4 }); } catch (e) { }
          return;
        }
        // kilit açıldı: çarklar sabit öbeklere döner, sonraki kilit
        tamburlar.forEach(x => { const y = yuvaEl(x.slot.i); y.innerHTML = `<span class="blk ok kasa-blk r-${x.slot.rol}">${esc(x.slot.en)}</span>`; y.classList.remove('tambur-yuva'); y.classList.add('dolu'); });
        const a = acikAsama(), el = card.querySelector(`.ck2 .asama[data-a="${a}"]`);
        el.classList.remove('aktif');
        try { Ses.cal('damga', { ses: 0.6 }); Yerel.titret('orta'); } catch (e) { }
        puanEkle(20); ai++; kasaDurum(asamalar, ai);
        if (ai === 1) enOku(asamaYuva('cek').map(b => b.en).join(' '));
        if (ai < asamalar.length) {
          const s2 = asamalar[ai], n = card.querySelector(`.ck2 .asama[data-a="${s2}"]`);
          n.classList.remove('kapali'); n.classList.add('aktif');
          ipucu(s2 === 'kuy' ? 'Şimdi ayrıntıları ekle: nasıl → kiminle → nerede → ne zaman.' : SES.bag, 'iyi');
          if (s2 === 'bag') setTimeout(() => sesYonerge(SES.bag), 700);
          asamaKur(); kasaSigdir(); return;
        }
        bitti = true; kontrolBtn.disabled = true; $('#ck2-ipal').disabled = true; kontrolBtn.classList.remove('hazir');
        kasaAcildi(t, oltaBoy);
      };
      $('#ck2-ipal').onclick = () => {   // İPUCU AL: ilk yanlış çarkı doğru öbeğe çevirir (tur artık hatasız sayılmaz)
        if (bitti) return;
        const x = tamburlar.find(z => !z.ok && sade(z.tb.deger().en) !== sade(z.slot.en));
        if (!x) { ipucu(tt('Şifre hazır görünüyor: KONTROL ET!'), 'iyi'); parlat(kontrolBtn); return; }
        t.ipucu++; tik(); x.tb.git(x.tb.bul(x.slot.en), true);
        ipucu(tt('{s} çarkı çevrildi. Sen de diğerlerini bul!', { s: tt(soruYaz(x.slot.soru)) }));
      };
      asamaKur();
      ipucu(tt('Çarkları kaydır: Türkçesine uyan İngilizceyi ortadaki çizgiye getir. Hepsi ayarlanınca KONTROL ET!'));
      kasaSigdir(); setTimeout(kasaSigdir, 300);
      etapAnlat('kasa', () => trOku(k.tr));
    }
    bl.forEach(b => surukle(blokEl(b.i), {
      bas: () => dene(b),
      hedefler: () => [...card.querySelectorAll('.ck2 .asama .yuva:not(.dolu)')],
      birak: h => dene(b, yuvaBl.find(x => x.i === +h.dataset.y)),
      bosaBirak: () => geriYayla(blokEl(b.i))
    }));
    kontrolBtn.onclick = () => {   // KONTROL ET: aşama doluysa kilitler, sonraki aşamayı açar
      if (bitti) return;
      const bos = bosYuvalar();
      if (bos.length) { tik(); ipucu(tt('Boş yuva var: {s}', { s: tt(soruYaz(bos[0].soru)) }), 'kotu'); parlat(yuvaEl(bos[0].i)); return; }
      const a = acikAsama(), el = card.querySelector(`.ck2 .asama[data-a="${a}"]`);
      el.classList.remove('aktif'); el.querySelector('.kilit').textContent = kasa ? '🔓 ' + tt('AÇILDI') : '🔒 ' + tt('KİLİTLENDİ');
      if (kasa) { try { Ses.cal('damga', { ses: 0.6 }); Yerel.titret('orta'); } catch (e) { } } else kilitSes();
      puanEkle(20);
      ai++;
      if (kasa) kasaDurum(asamalar, ai);
      if (ai === 1) { kameraYaz(null); enOku(asamaYuva('cek').map(b => b.en).join(' ')); }
      if (ai < asamalar.length) {
        const s = asamalar[ai], n = card.querySelector(`.ck2 .asama[data-a="${s}"]`);
        n.classList.remove('kapali'); n.classList.add('aktif'); n.querySelector('.kilit').textContent = '';
        carkGoster(s);
        ipucu(s === 'kuy' ? 'Şimdi ayrıntıları ekle: nasıl → kiminle → nerede → ne zaman.' : SES.bag, 'iyi');
        if (s === 'bag') setTimeout(() => sesYonerge(SES.bag), 700);
        kontrolDurum(); return;
      }
      bitti = true; kontrolBtn.disabled = true; $('#ck2-ipal').disabled = true; kontrolBtn.classList.remove('hazir');
      if (kasa) { kasaAcildi(t, oltaBoy); return; }
      kamera.innerHTML = `<span class="c">${esc(k.en)}</span>`; kamera.style.transform = `scale(${bag ? 0.62 : 0.8})`; kamEt.textContent = tt('🎬 Bütün sahne');
      card.querySelectorAll('.ck2 .havuz-k .blk').forEach(e => { e.style.transition = 'opacity .3s'; e.style.opacity = '0'; });
      ipucu(t.hata || t.ipucu ? 'Tamam! Şimdi Türkçe ile karşılaştır.' : 'Hatasız! 🌟', 'iyi');
      setTimeout(() => aynaAc(t), 900);
    };
    $('#ck2-ipal').onclick = () => {   // İPUCU AL: sıradaki doğru bloğu parlatır (tur artık hatasız sayılmaz)
      if (bitti) return;
      const bos = bosYuvalar();
      if (!bos.length) { const a = acikAsama(); ipucu(a === 'cek' ? IPUCU.kilitle : a === 'kuy' ? IPUCU.kuyKilitle : IPUCU.bagBitir, 'iyi'); parlat(kontrolBtn); return; }
      t.ipucu++; tik(); parlat(blokEl(bos[0].i)); parlat(yuvaEl(bos[0].i));
      ipucu(tt('Sıradaki yuva: {s} (parlayan bloğu bul).', { s: tt(soruYaz(bos[0].soru)) }));
    };
    if (kasa) kasaCarkKur();
    // ŞİFRE ÇARKI (13 Aralık 2026, kullanıcı isteği: "kasa şifresini çark şeklinde yapalım", Final'deki çark gibi):
    // çarkın ortasında aranan kutunun sorusu ve Türkçesi, çevresinde İngilizce seçenekler; doğruya kaydır ya da dokun,
    // öbek kilitteki yerine kendisi oturur; kilit dolunca kendiliğinden açılır.
    function kasaCarkKur() {
      const kok = card.querySelector('.ck2.kasa-tema'); kok.classList.add('carkli');
      if (window.innerWidth > 900) card.querySelector('.ck2 .ks-govde').appendChild(card.querySelector('.ck2 .ks-alt'));   // geniş ekranda çark kilitlerin yanında
      const hv = card.querySelector('.ck2 .ks-hv');
      const kap = document.createElement('div'); kap.className = 'kc-cark'; hv.appendChild(kap);
      // İLK OYUN ÇARKI (12 Aralık 2026, kullanıcı isteği: "bütün etaplar ilk başlangıçta açılan oyun gibi"):
      // kilidin bütün öbekleri (ve birkaç çeldirici) çarkta durur; parmağını kaldırmadan sırayla kaydırırsın (dokunmak da olur).
      // Doğru öbek kilide oturur, yanlışta zincir durur. Bir kilidi tek kaydırışta bitirirsen TEK HAMLE!
      kap.classList.add('ilkcark');
      const yerde = b => { const e = blokEl(b.i); return !!(e && e.classList.contains('ok')); };
      let mesgul = false, elGoster = true, zincir = [], tek = true, sonDokunulan = null, aktif = false;
      let ciz = function () {
        const bos = bitti ? [] : bosYuvalar();
        if (!bos.length) { kap.innerHTML = ''; kap.classList.add('bos'); return; }
        kap.classList.remove('bos');
        const a = acikAsama(), cel = karistir(bl.filter(b => !yerde(b) && !bos.some(x => x.i === b.i) && (b.celdirici ? b.asama === a : true)))
          .sort((x, y) => (y.asama === a) - (x.asama === a));
        const nCel = bos.length >= 3 ? 1 : 2, sec = karistir(bos.concat(cel.slice(0, nCel))), n = sec.length, R = 34, bas = n === 4 || n === 2 ? -45 : -90;
        kap.className = 'kc-cark ilkcark n' + n;
        kap.innerHTML = `<svg class="kc-iz ic-iz"><polyline points=""/></svg>
          <div class="kc-hub ic-hub"><b></b><span></span></div>
          ${sec.map((b, i) => { const an = (bas + i * 360 / n) * Math.PI / 180;
            return `<div class="kc-s" style="left:${(50 + Math.cos(an) * R).toFixed(1)}%;top:${(50 + Math.sin(an) * R).toFixed(1)}%"><button class="blk kasa-blk kc-b ic-b" data-b="${b.i}" data-c="${i % 5}" style="animation-delay:${(i * 0.05).toFixed(2)}s">${esc(b.en)}</button></div>`; }).join('')}
          <div class="ic-yazi">${esc(tt('Parmağını kaldırmadan sırayla kaydır 👆'))}</div>`;
        zincir = []; tek = true; hubYaz();
      };
      function hubYaz() {
        const h = bosYuvalar()[0], hub = kap.querySelector('.kc-hub'); if (!hub) return;
        if (!h) { hub.innerHTML = '<span>✔</span>'; return; }
        hub.className = 'kc-hub ic-hub' + (h.tr.length > 22 ? ' cokuzun' : h.tr.length > 12 ? ' uzun' : '');
        hub.innerHTML = `<b>${esc(tt(soruYaz(h.soru)))}</b><span>${esc(h.tr)}</span>`;
        const el = kap.querySelector('.ic-el'); if (el) el.remove();
        if (elGoster) { const btn = kap.querySelector(`.kc-b[data-b="${h.i}"]`); if (btn) { const s2 = btn.parentElement; const e = document.createElement('div'); e.className = 'ic-el'; e.textContent = '👆'; e.style.left = s2.style.left; e.style.top = s2.style.top; kap.appendChild(e); } }
      }
      function sigdir() { if (window.carkSigdir && kap.isConnected) { carkSigdir(kap, '.kc-b'); requestAnimationFrame(() => carkSigdir(kap, '.kc-b')); setTimeout(() => carkSigdir(kap, '.kc-b'), 420); } }
      const ciz0 = ciz; ciz = function () { ciz0(); sigdir(); };
      const merkez = btn => { const c = kap.getBoundingClientRect(), r = btn.parentElement.getBoundingClientRect(); return [r.left + r.width / 2 - c.left, r.top + r.height / 2 - c.top]; };
      function izCiz(x, y) {
        const pl = kap.querySelector('.kc-iz polyline'); if (!pl) return;
        const c = kap.getBoundingClientRect(), pts = zincir.map(merkez);
        if (aktif && pts.length && x != null) pts.push([x - c.left, y - c.top]);
        pl.setAttribute('points', pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' '));
      }
      // true: doğru öbek yerleşti
      function dene2(btn) {
        if (mesgul || bitti || !btn || btn.classList.contains('ic-kul')) return false;
        const b = bl[+btn.dataset.b], h = bosYuvalar()[0]; if (!b || !h) return false;
        dene(b);
        if (yuvaEl(h.i).firstChild) {   // doğru: öbek kilide oturdu
          btn.classList.add('ic-kul'); zincir.push(btn); izCiz();
          try { Yerel.titret('hafif'); } catch (er) { }
          if (!bosYuvalar().length && !bitti) {   // kilit tamam
            mesgul = true; aktif = false; kap.classList.remove('cekiyor');
            if (tek && zincir.length > 1) { const t2 = document.createElement('div'); t2.className = 'ic-tek'; t2.textContent = tt('TEK HAMLE!'); kap.appendChild(t2); }
            setTimeout(() => { mesgul = false; kontrolBtn.onclick(); setTimeout(() => { ciz(); kasaSigdir(); }, 450); }, 600);
          } else hubYaz();
          return true;
        }
        btn.classList.remove('ic-yanlis'); void btn.offsetWidth; btn.classList.add('ic-yanlis');
        return false;
      }
      const altindaki = (x, y) => { const e = document.elementFromPoint(x, y), b = e && e.closest && e.closest('.kc-b'); return b && kap.contains(b) ? b : null; };
      kap.addEventListener('pointerdown', e => {
        if (bitti || mesgul) return; e.preventDefault();
        if (elGoster) { elGoster = false; const el = kap.querySelector('.ic-el'); if (el) el.remove(); }
        aktif = true; sonDokunulan = null; kap.classList.add('cekiyor');
        if (zincir.length) tek = false;   // kilidin ortasında yeniden başladı
        try { kap.setPointerCapture(e.pointerId); } catch (er) { }
        const b = altindaki(e.clientX, e.clientY);
        if (b) { sonDokunulan = b; if (!dene2(b)) { aktif = false; tek = false; } }
        izCiz(e.clientX, e.clientY);
      });
      kap.addEventListener('pointermove', e => {
        if (!aktif) return;
        const n = 6;   // hızlı kaydırmada aradaki noktaları da yokla
        const b = altindaki(e.clientX, e.clientY);
        if (b && b !== sonDokunulan && !b.classList.contains('ic-kul')) { sonDokunulan = b; if (!dene2(b)) { aktif = false; tek = false; kap.classList.remove('cekiyor'); } }
        izCiz(e.clientX, e.clientY);
      });
      const birak = () => { if (!aktif) return; aktif = false; kap.classList.remove('cekiyor'); izCiz(); };
      kap.addEventListener('pointerup', birak); kap.addEventListener('pointercancel', birak);
      const ipal = $('#ck2-ipal'), eskiIp = ipal.onclick;
      ipal.onclick = e => { eskiIp(e); const bos = bosYuvalar(); if (bos.length) parlat(kap.querySelector(`.kc-b[data-b="${bos[0].i}"]`)); };
      ciz();
      ipucu(tt('Çarkın ortasındaki Türkçenin İngilizcesinden başla: parmağını kaldırmadan sırayla kaydır!'));
      window.addEventListener('resize', sigdir);
      kasaSigdir(); setTimeout(kasaSigdir, 300);
    }
    if (kasa && typeof etapAnlat === 'function') etapAnlat('kasa', () => trOku(k.tr));   // kasa: ne yapılacağı bir kez anlatılır, sonra cümle okunur
    else sesYonerge(SES.kur, () => trOku(k.tr));
  }

  // dikey şifre çarkı: kaydır / fare tekerleği / üstteki-alttaki seçeneğe dokun; her geçişte tik
  function tamburKur(kap, liste, bas) {
    kap.classList.add('tambur-yuva'); kap.innerHTML = '';
    const el = document.createElement('div'); el.className = 'tambur';
    el.innerHTML = `<div class="bant"></div><span class="ok1">▶</span><span class="ok2">◀</span><div class="liste">${liste.map((b, j) => `<div class="s" data-j="${j}">${esc(b.en)}</div>`).join('')}</div>`;
    kap.appendChild(el);
    const ls = el.querySelector('.liste'), n = liste.length;
    let H = 34, idx = bas, kay = 0, kilitli = false;
    const olc = () => { const s0 = ls.firstChild; H = (s0 && s0.offsetHeight) || H; };
    const ciz = (anim) => {
      olc();
      ls.style.transition = anim ? 'transform .28s cubic-bezier(.2,.9,.3,1.2)' : 'none';
      ls.style.transform = `translateY(${-(idx * H + H / 2) - kay}px)`;
      const c = idx + Math.round(kay / H);
      ls.querySelectorAll('.s').forEach((d, j) => { d.classList.toggle('orta', j === c); d.classList.toggle('yak', Math.abs(j - c) === 1); });
    };
    let sonSes = idx;
    const tikle = c => { if (c !== sonSes) { sonSes = c; try { Ses.cal('tik', { ses: 0.3 }); Yerel.titret('hafif'); } catch (e) { } } };
    const git = (j, anim) => { idx = Math.max(0, Math.min(n - 1, j)); kay = 0; tikle(idx); ciz(anim !== false); };
    requestAnimationFrame(() => { olc(); ciz(false); });
    setTimeout(() => { olc(); ciz(false); }, 300);
    let y0 = null, k0 = 0, t0 = 0, sonY = 0, sonT = 0, hiz = 0, oynadi = false;
    el.addEventListener('pointerdown', e => {
      if (kilitli) return; e.preventDefault(); olc();
      y0 = e.clientY; k0 = 0; t0 = sonT = performance.now(); sonY = e.clientY; hiz = 0; oynadi = false;
      try { el.setPointerCapture(e.pointerId); } catch (er) { }
    });
    el.addEventListener('pointermove', e => {
      if (y0 === null) return;
      const dy = y0 - e.clientY; if (Math.abs(dy) > 4) oynadi = true;
      const now = performance.now(); hiz = (sonY - e.clientY) / Math.max(1, now - sonT); sonY = e.clientY; sonT = now;
      kay = Math.max(-idx * H - H * 0.4, Math.min((n - 1 - idx) * H + H * 0.4, dy));
      tikle(Math.max(0, Math.min(n - 1, idx + Math.round(kay / H)))); ciz(false);
    });
    const birak = e => {
      if (y0 === null) return; y0 = null;
      if (!oynadi) {   // dokunma: üst yarı bir yukarı, alt yarı bir aşağı
        const r = el.getBoundingClientRect(), orta = r.top + r.height / 2;
        if (Math.abs(e.clientY - orta) > H / 2) git(idx + (e.clientY > orta ? 1 : -1)); else ciz(true);
        return;
      }
      const atis = Math.max(-4, Math.min(4, Math.round(hiz * 6)));   // hızlı fiske: birkaç seçenek öteye
      git(idx + Math.round(kay / H) + atis);
    };
    el.addEventListener('pointerup', birak); el.addEventListener('pointercancel', birak);
    el.addEventListener('wheel', e => { if (kilitli) return; e.preventDefault(); git(idx + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
    const api = {
      deger: () => liste[idx],
      git, bul: en => liste.findIndex(b => sade(b.en) === sade(en)),
      kilitle: () => { kilitli = true; el.classList.add('dogru'); try { Ses.cal('kelime', { ses: 0.5 }); Yerel.titret('orta'); } catch (e) { } },
      sars: () => { el.classList.remove('yanlis'); void el.offsetWidth; el.classList.add('yanlis'); }
    };
    el.__tambur = api;
    return api;
  }

  // Şifre çözüldü: kadran döner, kapı açılır, sandık çıkar (seviyeye göre tür; günde en çok OLTA_GUN_SINIR)
  function kasaAcildi(t, boy) {
    const k = t.k, kasaEl = card.querySelector('.ck2 .ck2-kasa');
    if (kasaEl) kasaEl.classList.add('acildi');
    try { Ses.cal('kasa', { ses: 0.8 }); Ses.cal('zafer', { ses: 0.5, gecikme: 0.5 }); Yerel.titret('basari'); } catch (e) { }
    puanEkle(50);
    card.querySelectorAll('.ck2 .havuz-k .blk').forEach(e => { e.style.transition = 'opacity .3s'; e.style.opacity = '0'; });
    const durum = OT && OT.balik ? 'balik' : oltaVer(boy);
    ipucu(durum === 'verildi' ? tt('Kasa açıldı! {o} senin.', { o: tt(OLTA_AD[boy]) }) : 'Kasa açıldı!', 'iyi');
    setTimeout(() => {
      if (!OT || OT.turlar[OT.i] !== t) return;
      card.querySelectorAll('.ck2 .havuz-bas,.ck2 .havuz-k,.ck2 .ks-alt').forEach(e => e.remove());
      const orta = card.querySelector('.ck2 .orta'); if (!orta) return;
      const not = durum === 'verildi' ? tt('İçinden kavanoz ve şeker çıkar. Elindeki: ×{n}', { n: oltaSayisi(boy) })
        : durum === 'gunluk' ? tt('Bugünkü sandık hakkın doldu ({n}/{n}). Yarın yine kazanabilirsin!', { n: OLTA_GUN_SINIR })
        : durum === 'dolu' ? tt('Bu türden çok sandığın birikti; önce onları aç.') : '';
      orta.innerHTML = `<div class="ck2-odul"><div class="ol boy-${boy}">${oltaSvg(boy)}</div>
        <h3>${durum === 'verildi' ? tt('{o} kazandın!', { o: tt(OLTA_AD[boy]) }) : tt('KASA AÇILDI!')}</h3><p>${esc(not)}</p>
        <div class="cumle-en">“${esc(k.en)}”</div><div class="cumle-tr">“${esc(trBuyuk(k.tr))}”</div></div>`;
      const od = orta.querySelector('.ck2-odul');
      virgulGoster(od, k.bag);
      if (durum === 'balik') {   // kariyer: kasa açıldı, sıra sandıkta
        od.querySelector('h3').textContent = tt('KASA AÇILDI!'); od.querySelector('p').textContent = tt('Şimdi Macera Sandığı’nı açma zamanı!');
        const rb = document.createElement('div'); rb.className = 'row';
        rb.innerHTML = `<button class="big" id="ck2-balik">🎁 ${tt('SANDIĞI AÇ')}</button>`;
        od.appendChild(rb); kasaSigdir(); enOku(k.en);
        $('#ck2-balik').onclick = () => { tik(); const b = balikDon(); if (b) b.sonra(); };
        return;
      }
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = `${oltaSayisi(boy) ? `<button class="big" data-olta="${boy}">🎁 ${tt('SANDIĞI AÇ')}</button>` : ''}<button class="sec" id="ck2-devam">${tt('DEVAM ▶')}</button>`;
      od.appendChild(row);
      kasaSigdir();
      enOku(k.en);
      $('#ck2-devam').onclick = () => { tik(); try { Konus.sus(); } catch (e) { } turBitti(t); };
    }, 1400);
  }

  /* ---------------- TÜRKÇE SIRA AYNASI (+ virgül farkı) ---------------- */
  function aynaAc(t) {
    const k = t.k, bag = t.tur === 'bag' ? k.bag : null, orta = card.querySelector('.ck2 .orta');
    if (!orta || !OT || OT.turlar[OT.i] !== t) return;
    card.querySelectorAll('.ck2 .havuz-bas,.ck2 .havuz-k').forEach(e => e.remove());
    const ipal = $('#ck2-ipal'); if (ipal) ipal.disabled = true;
    carkGoster(bag ? 'uzun' : 'kamera');
    const kutu = document.createElement('div'); kutu.className = 'ayna';
    const vIdx = k.oz.findIndex(o => o.rol === 'V');
    kutu.innerHTML = `<div class="bas">🪞 ${tt('Türkçe Sıra Aynası')}</div>
      ${k.trSira ? `<div class="sira">${k.oz.map((o, i) => `<span class="blk r-${o.rol}" data-i="${i}">${esc(o.en)}<small>${esc(o.trYok ? '(' + o.tr + ')' : o.tr)}</small></span>`).join('')}</div>` : ''}
      <div class="acik" aria-live="polite">${tt('İngilizce: çekirdek önde, ayrıntılar kuyrukta →')}</div>`;
    orta.innerHTML = ''; orta.appendChild(kutu);
    const bloklar = [...kutu.querySelectorAll('.sira .blk')], acik = kutu.querySelector('.acik');
    const diz = sira => {   // FLIP: bloklar verilen sıraya kayarak geçer
      const kap = kutu.querySelector('.sira'); if (!kap) return;
      bloklar.forEach(b => { b.style.transition = 'none'; b.style.transform = ''; });
      const ilk = bloklar.map(b => b.getBoundingClientRect());
      sira.forEach(i => kap.appendChild(bloklar[i]));
      const son = bloklar.map(b => b.getBoundingClientRect());
      bloklar.forEach((b, i) => { b.style.transform = `translate(${ilk[i].left - son[i].left}px,${ilk[i].top - son[i].top}px)`; });
      void kutu.offsetWidth;
      bloklar.forEach(b => { b.style.transition = ''; b.style.transform = ''; });
    };
    const devam = () => {
      if (kutu.parentNode.querySelector('.devam')) return;
      const d = document.createElement('button'); d.className = 'big devam'; d.id = 'ck2-devam'; d.textContent = tt('DEVAM ▶');
      d.onclick = () => { tik(); try { Konus.sus(); } catch (e) { } turBitti(t); };
      kutu.after(d);
    };
    const hala = () => kutu.isConnected && OT && OT.turlar[OT.i] === t;
    if (!k.trSira) {   // Türkçe öbek sırası kesin değilse (yalnız bağlaçlı cümlede olur): iki cümle + virgül farkı
      acik.innerHTML = `${tt('Türkçe')}: <b>“${esc(trBuyuk(k.tr))}”</b><br>${tt('İngilizce')}: <b>“${esc(k.en)}”</b>`;
      trOku(k.tr); virgulGoster(kutu, bag);
      setTimeout(() => { if (hala()) { enOku(k.en); devam(); } }, 1800);
      return;
    }
    setTimeout(() => {
      if (!hala()) return;
      diz(k.trSira); if (bloklar[vIdx]) bloklar[vIdx].classList.add('yuklem');
      acik.innerHTML = tt('Türkçe: ayrıntılar önde → yüklem sonda ⤓') + `<br><b>“${esc(trBuyuk(k.tr))}”</b>`;
      trOku(k.tr);
    }, 900);
    setTimeout(() => {
      if (!hala()) return;
      diz(k.oz.map((o, i) => i)); if (bloklar[vIdx]) bloklar[vIdx].classList.remove('yuklem');
      acik.innerHTML = tt('İngilizce: önce büyük resim, sonra ayrıntılar →') + `<br><b>“${esc(k.en)}”</b>`;
      enOku(k.en);
      if (bag) virgulGoster(kutu, bag);
      devam();
    }, 4200);
  }
  // Bağlaçlı cümle: ek öbek sonda (virgülsüz) / başta (virgüllü). so başa alınmaz; önüne virgül gelir.
  function virgulGoster(kutu, bag) {
    if (!bag || bag.ana == null) return;
    const el = document.createElement('div'); el.className = 'virgul';
    const ana = BAG_ON[bag.k] && !bag.virgul ? anaKucuk(bag.ana) : null;
    if (ana) {
      const bas = bag.en.charAt(0).toUpperCase() + bag.en.slice(1);
      el.innerHTML = `<div>➡️ ${esc(bag.ana)} <b>${esc(bag.en)}</b> ${esc(bag.yanCumle)}${bag.son}</div>
        <div>🔁 <b>${esc(bas)}</b> ${esc(bag.yanCumle)}<b class="vg">,</b> ${esc(ana)}${bag.son}</div>
        <div class="not">${tt('Bağlaçlı öbek başa gelince arkasına virgül konur; sonda kalınca virgül gerekmez.')}</div>`;
    } else if (bag.k === 'so' && bag.virgul) {   // cümlede virgül zaten varsa kural gösterilir (veriye aykırı bir şey eklenmez)
      el.innerHTML = `<div>➡️ ${esc(bag.ana)}<b class="vg">,</b> <b>so</b> ${esc(bag.yanCumle)}${bag.son}</div>
        <div class="not">${tt('so başa alınmaz; önüne virgül konur.')}</div>`;
    } else return;
    kutu.appendChild(el);
  }
  // Ana cümle öne alınan öbekten sonra gelince ilk harf küçülür; I ve özel isimler (Zeynep, Mum…) büyük kalır.
  // Karar derlemden: kelime cümle ortasında daha çok küçük harfle geçiyorsa küçültülür, daha çok büyük harfle
  // geçiyorsa olduğu gibi kalır. Hiç geçmiyorsa ya da eşitse karar verilemez (null) ve başa alma satırı gösterilmez.
  let ORTA = null;
  function ortaKelimeler() {
    if (ORTA) return ORTA;
    ORTA = new Map();
    try {
      SEVIYELER.forEach(l => seviyeRakipleri(l).forEach(rk => cumleler(rk.id).forEach(s => {
        String(s.en).split(/\s+/).slice(1).forEach(w => {
          w = w.replace(/^[^A-Za-z]+|[^A-Za-z']+$/g, ''); if (!w) return;
          const k = w.toLowerCase(), c = ORTA.get(k) || { k: 0, b: 0 };
          if (/^[A-Z]/.test(w)) c.b++; else c.k++;
          ORTA.set(k, c);
        });
      })));
    } catch (e) { }
    return ORTA;
  }
  function anaKucuk(s) {
    const w = (s.match(/^[A-Za-z']+/) || [''])[0];
    if (!w) return null;
    if (w === 'I' || /^I'/.test(w)) return s;
    const c = ortaKelimeler().get(w.toLowerCase());
    if (!c || c.k === c.b) return null;
    return c.k > c.b ? w.charAt(0).toLowerCase() + s.slice(1) : s;
  }

  /* ---------------- SIRA (savSira): fiil nesneden sonra kurulmuş (Türkçe alışkanlığı) ---------------- */
  function siraAc(t) {
    const k = t.k, vI = k.oz.findIndex(o => o.rol === 'V'), oI = k.oz.findIndex(o => o.rol === 'O');
    const dizi = k.oz.map((o, i) => i); dizi[vI] = oI; dizi[oI] = vI;
    sahne(k, tt('Bu cümle Türkçe sırasıyla kurulmuş: yer değiştirecek iki öbeği birbirinin üstüne kaydır.'),
      `<div class="serit"><div class="asama cek aktif"><div class="ab">${tt('HATA AVCISI')}<small>${tt('İngilizce sıra →')}</small></div><div class="yuvalar" id="ck2-sira"></div></div></div>`,
      { baslik: tt('Hata Avcısı: Sıra'), ipucu: 'Türkçede yüklem sonda; İngilizcede?' });
    carkGoster('hata');
    const kap = $('#ck2-sira');
    let bitti = false, secili = null;
    const ciz = () => {
      kap.innerHTML = dizi.map((i, p) => (p ? '<span class="arti">→</span>' : '') + `<button class="blk r-${k.oz[i].rol}" data-i="${i}">${esc(k.oz[i].en)}</button>`).join('');
      secili = null;
      kap.querySelectorAll('.blk').forEach(b => surukle(b, {
        hedefler: () => [...kap.querySelectorAll('.blk')], birak: h => takas(b, h),
        bas: () => { if (bitti) return; if (!secili) { secili = b; b.classList.add('sec'); tik(); } else if (secili === b) { b.classList.remove('sec'); secili = null; } else { const a = secili; secili = null; a.classList.remove('sec'); takas(a, b); } }
      }));
    };
    const takas = (a, b) => {
      if (bitti) return;
      const ia = +a.dataset.i, ib = +b.dataset.i, pa = dizi.indexOf(ia), pb = dizi.indexOf(ib);
      dizi[pa] = ib; dizi[pb] = ia;
      if (dizi.every((v, p) => v === p)) {
        bitti = true; iyi(); puanEkle(20); ciz();
        kap.querySelectorAll('.blk').forEach(x => { x.classList.add('ok'); x.onpointerdown = null; });
        ipucu('Doğru! İngilizcede fiil özneden sonra gelir.', 'iyi'); kapanis(t); return;
      }
      t.hata++; kotu(); dizi[pa] = ia; dizi[pb] = ib; ciz(); geriYayla(kap.querySelector(`[data-i="${ia}"]`));
      ipucu(ia === vI || ib === vI ? IPUCU.fiilOzneden : 'Türkçede yüklem sonda; İngilizcede fiil özneden sonra gelir.', 'kotu');
    };
    ciz();
    $('#ck2-ipal').onclick = () => { if (bitti) return; t.ipucu++; tik(); parlat(kap.querySelector(`[data-i="${vI}"]`)); ipucu('Fiile bak: İngilizcede özneden hemen sonra gelmeli.'); };
    sesYonerge(SES.sira, () => trOku(k.tr));
  }

  /* ---------------- FAZLA (savFazla) ---------------- */
  function fazlaAc(t) {
    const k = t.k, ek = t.ek;
    let yer = k.oz.length;
    for (let i = k.cj; i < k.oz.length; i++) if (KUYRUK_SIRA[k.oz[i].rol] > KUYRUK_SIRA[ek.rol]) { yer = i; break; }
    const dizi = k.oz.map((o, i) => i); dizi.splice(yer, 0, -1);
    sahne(k, tt('Türkçede karşılığı olmayan fazla kelimeye dokun.'),
      `<div class="serit"><div class="asama kuy aktif"><div class="ab">${tt('HATA AVCISI')}<small>${tt('Fazla kelime hangisi?')}</small></div><div class="yuvalar" id="ck2-fazla">${dizi.map((i, p) => (p ? '<span class="arti">→</span>' : '') + (i < 0 ? `<button class="blk r-${ek.rol}" data-fazla="1">${esc(ek.en)}</button>` : `<button class="blk r-${k.oz[i].rol}" data-i="${i}">${esc(k.oz[i].en)}</button>`)).join('')}</div></div></div>`,
      { baslik: tt('Hata Avcısı: Fazla') });
    carkGoster('hata');
    let bitti = false;
    card.querySelectorAll('#ck2-fazla .blk').forEach(b => b.onclick = () => {
      if (bitti) return;
      if (b.dataset.fazla) {
        bitti = true; iyi(); puanEkle(20);
        b.style.transition = 'transform .4s,opacity .4s'; b.style.transform = 'translateY(-30px) scale(.6)'; b.style.opacity = '0';
        setTimeout(() => { const ok = b.previousElementSibling && b.previousElementSibling.classList.contains('arti') ? b.previousElementSibling : b.nextElementSibling; if (ok) ok.remove(); b.remove(); }, 420);
        ipucu(tt('“{e}” ({t}) Türkçe cümlede yok.', { e: ek.en, t: ek.tr }), 'iyi'); kapanis(t);
      } else {
        t.hata++; kotu(); geriYayla(b);
        const o = k.oz[+b.dataset.i]; ipucu(tt('“{e}” = {t}: Türkçe cümlede var.', { e: o.en, t: o.trYok ? '(' + o.tr + ')' : o.tr }), 'kotu');
      }
    });
    $('#ck2-ipal').onclick = () => { if (bitti) return; t.ipucu++; tik(); ipucu('Kuyruğa bak: Türkçe cümlede karşılığı olmayan ayrıntıyı bul.'); };
    sesYonerge(SES.fazla, () => trOku(k.tr));
  }

  /* ---------------- EŞLEŞME (savEslesme) ---------------- */
  function eslesmeAc(t) {
    const k = t.k, n = k.oz.length, a = Math.floor(Math.random() * n), b = (a + 1 + Math.floor(Math.random() * (n - 1))) % n;
    const anlam = k.oz.map(o => o.trYok ? '(' + o.tr + ')' : o.tr), yanlis = anlam.slice(); yanlis[a] = anlam[b]; yanlis[b] = anlam[a];
    sahne(k, tt('İki öbeğin Türkçesi yer değiştirmiş: doğru anlamı yanlış eşleşmenin üstüne kaydır.'),
      `<div class="serit"><div class="asama cek aktif"><div class="ab">${tt('HATA AVCISI')}<small>${tt('İngilizce öbek ↔ Türkçe anlam')}</small></div>
      <div class="yuvalar">${k.oz.map((o, i) => `<div class="yuva-k"><span class="blk r-${o.rol}" style="cursor:default">${esc(o.en)}</span><button class="blk n" data-i="${i}">${esc(yanlis[i])}</button></div>`).join('<span class="arti">→</span>')}</div></div></div>`,
      { baslik: tt('Hata Avcısı: Eşleşme') });
    carkGoster('hata');
    const anlamlar = () => [...card.querySelectorAll('.ck2 .blk.n')];
    let secili = null, bitti = false;
    const takas = (x, y) => {
      if (bitti) return;
      const i = +x.dataset.i, j = +y.dataset.i;
      if ((i === a && j === b) || (i === b && j === a)) {
        bitti = true; [x.textContent, y.textContent] = [y.textContent, x.textContent]; iyi(); puanEkle(20);
        anlamlar().forEach(e => { e.classList.add('ok'); e.onpointerdown = null; });
        ipucu('Doğru eşleşme! Her öbeğin anlamı yerinde.', 'iyi'); kapanis(t); return;
      }
      t.hata++; kotu(); geriYayla(x);
      const d = (i === a || i === b) ? j : i; ipucu(tt('“{e}” = {t} doğru eşleşmiş.', { e: k.oz[d].en, t: anlam[d] }), 'kotu');
    };
    anlamlar().forEach(e => surukle(e, {
      hedefler: anlamlar, birak: h => takas(e, h),
      bas: () => { if (bitti) return; if (!secili) { secili = e; e.classList.add('sec'); tik(); } else if (secili === e) { e.classList.remove('sec'); secili = null; } else { const s = secili; secili = null; s.classList.remove('sec'); takas(s, e); } }
    }));
    $('#ck2-ipal').onclick = () => { if (bitti) return; t.ipucu++; tik(); parlat(anlamlar()[a]); ipucu('Parlayan anlam yanlış yerde: doğru yerini bul.'); };
    sesYonerge(SES.eslesme, () => trOku(k.tr));
  }
  function kapanis(t) { setTimeout(() => aynaAc(t), 900); }

  /* ---------------- İngilizce arayüz ---------------- */
  try {
    Object.assign(DIL_SOZLUK.en || (DIL_SOZLUK.en = {}), {
      'ÇEKİRDEK & KUYRUK': 'CORE & TAIL', 'Şimdi balık tutma zamanı!': 'Now it is time to fish!', 'ŞİFRELİ KASA': 'CODE VAULT', 'Çevir bul, şifreyi çöz, oltayı kazan': 'Translate, crack the code, win a rod', 'İngilizce düşünme sırası': 'Think in English order', 'Seviyeni seç': 'Choose your level', '{n} cümle': '{n} sentences', 'Çekirdek ve kuyrukla İngilizce sırası': 'English order with core & tail',
      'İngilizce': 'English', 'Türkçe': 'Turkish',
      'İngilizcede önce büyük resim söylenir: Kim + Ne yaptı + Neyi (çekirdek). Ayrıntılar arkaya eklenir: Nasıl → Kiminle → Nerede → Ne zaman (kuyruk). En sonda bağlaçla cümle uzar. Türkçede ise ayrıntılar önde, yüklem sonda.': 'English says the big picture first: Who + Did what + What (core). Details follow: How → With whom → Where → When (tail). A connector makes the sentence longer at the end. Turkish puts the details first and the verb last.',
      'CÜMLE ÇARKI': 'SENTENCE WHEEL', 'PUAN': 'SCORE', 'DÜŞÜNCE ÇARKI': 'THINKING WHEEL', 'Düşünce Çarkı': 'Thinking Wheel', 'TÜRKÇE': 'TURKISH', 'Görev': 'Task', '🎬 Kamera: büyük resim bekleniyor…': '🎬 Camera: waiting for the big picture…',
      'KELİME VE ÖBEK HAVUZU': 'WORD & PHRASE POOL', 'KONTROL ET': 'CHECK', 'İPUCU AL': 'GET A HINT',
      'Çekirdek': 'Core', 'Kuyruk': 'Tail', 'Bağlaçlı': 'Long', 'Uzun Cümle': 'Sentence', 'Bağlaç': 'Connector', 'Kamera': 'Camera', 'Odak': 'Focus', 'Hata': 'Mistake', 'Avcısı': 'Hunter',
      'ÇEKİRDEK (CORE)': 'CORE', 'KUYRUK (TAIL)': 'TAIL', 'BAĞLAÇ & EK UZANTI': 'CONNECTOR & EXTENSION', 'Kim + Ne Yaptı + Neyi': 'Who + Did what + What',
      'Nasıl': 'How', 'Kiminle': 'With whom', 'Nerede': 'Where', 'Ne zaman': 'When', 'nasıl': 'how', 'kiminle': 'with whom', 'nerede': 'where', 'ne zaman': 'when',
      'Bağlaç?': 'Connector?', 'Neden?': 'Why?', 'Sonuç ne?': 'What is the result?', 'Hangi koşulda?': 'On what condition?', 'Ne için?': 'What for?', 'Ne zaman?': 'When?',
      'İngilizcede genelde önce {a}, sonra {b} gelir.': 'In English, {a} usually comes before {b}.',
      'Önce çekirdeği kilitle, sonra kuyruğu ve bağlacı tak!': 'Lock the core first, then attach the tail and the connector!', 'Önce çekirdeği kilitle, sonra kuyruğu tak!': 'Lock the core first, then attach the tail!',
      'Bağlaçlı Uzun Cümle': 'Long Sentence with a Connector', 'Çekirdek & Kuyruk': 'Core & Tail', 'İngilizcede önce büyük resmi söyle, sonra ayrıntıları ekle.': 'In English, say the big picture first, then add the details.',
      'Önce çekirdek: Kim + Ne yaptı + Neyi. Ayrıntılar sonra.': 'Core first: Who + Did what + What. Details later.', 'Bağlaç en sona gelir: önce çekirdek ve kuyruk.': 'The connector comes last: core and tail first.',
      'Çekirdek özneyle başlar: önce kim / ne?': 'The core starts with the subject: who / what first?', 'Fiil özneden sonra gelir; Türkçedeki gibi sona kalmaz.': 'The verb comes after the subject, not at the end as in Turkish.', 'Nesne fiilin hemen arkasına gelir.': 'The object comes right after the verb.',
      'Çekirdek tamam! KONTROL ET ile kilitle.': 'Core done! Lock it with CHECK.', 'Kuyruk tamam! KONTROL ET ile kilitle.': 'Tail done! Lock it with CHECK.', 'Bağlaç tamam! KONTROL ET ile bitir.': 'Connector done! Finish with CHECK.',
      'Boş yuva var: {s}': 'Empty slot: {s}', 'KİLİTLENDİ': 'LOCKED', 'Şimdi ayrıntıları ekle: nasıl → kiminle → nerede → ne zaman.': 'Now add the details: how → with whom → where → when.', 'Şimdi bağlacı ve ek öbeği tak.': 'Now attach the connector and the extra part.',
      '🎬 Kamera geri çekiliyor: + {s}': '🎬 Camera zooms out: + {s}', '🎬 Büyük resim': '🎬 The big picture', '🎬 Bütün sahne': '🎬 The whole scene', 'Tamam! Şimdi Türkçe ile karşılaştır.': 'Done! Now compare with Turkish.', 'Hatasız! 🌟': 'No mistakes! 🌟',
      'Sıradaki yuva: {s} (parlayan bloğu bul).': 'Next slot: {s} (find the glowing block).', '“{c}” uymaz. {a} · {b}': '“{c}” does not fit. {a} · {b}',
      'because = çünkü, -dığı için (neden)': 'because = reason', 'so = bu yüzden (sonuç)': 'so = result', 'when = -dığında, -ince (zaman)': 'when = time', 'if = -sa, -se (koşul)': 'if = condition', 'to = -mak için (amaç)': 'to = purpose',
      'Önce bağlaç, sonra ek öbek: {b} …': 'Connector first, then the extra part: {b} …', 'Bağlaç, ek öbeğin başına gelir.': 'The connector goes before the extra part.',
      'Türkçe Sıra Aynası': 'Turkish Order Mirror', 'İngilizce: çekirdek önde, ayrıntılar kuyrukta →': 'English: core first, details in the tail →', 'Türkçe: ayrıntılar önde → yüklem sonda ⤓': 'Turkish: details first → verb last ⤓', 'İngilizce: önce büyük resim, sonra ayrıntılar →': 'English: big picture first, then details →',
      'Bağlaçlı öbek başa gelince arkasına virgül konur; sonda kalınca virgül gerekmez.': 'When the connector part comes first, a comma follows it; at the end, no comma is needed.', 'so başa alınmaz; önüne virgül konur.': 'so cannot come first; a comma goes before it.',
      'DEVAM ▶': 'CONTINUE ▶', 'HATA AVCISI': 'MISTAKE HUNTER', 'İngilizce sıra →': 'English order →', 'Hata Avcısı: Sıra': 'Mistake Hunter: Order', 'Türkçede yüklem sonda; İngilizcede?': 'Turkish puts the verb last; and English?',
      'Bu cümle Türkçe sırasıyla kurulmuş: yer değiştirecek iki öbeği birbirinin üstüne kaydır.': 'This sentence uses Turkish order: drag the two parts that must swap onto each other.',
      'Doğru! İngilizcede fiil özneden sonra gelir.': 'Right! In English the verb comes after the subject.', 'Türkçede yüklem sonda; İngilizcede fiil özneden sonra gelir.': 'Turkish puts the verb last; English puts it after the subject.', 'Fiile bak: İngilizcede özneden hemen sonra gelmeli.': 'Look at the verb: in English it should come right after the subject.',
      'Türkçede karşılığı olmayan fazla kelimeye dokun.': 'Tap the extra word that is not in the Turkish.', 'Fazla kelime hangisi?': 'Which word is extra?', 'Hata Avcısı: Fazla': 'Mistake Hunter: Extra',
      '“{e}” ({t}) Türkçe cümlede yok.': '“{e}” ({t}) is not in the Turkish sentence.', '“{e}” = {t}: Türkçe cümlede var.': '“{e}” = {t}: it is in the Turkish sentence.', 'Kuyruğa bak: Türkçe cümlede karşılığı olmayan ayrıntıyı bul.': 'Look at the tail: find the detail that is not in the Turkish sentence.',
      'İki öbeğin Türkçesi yer değiştirmiş: doğru anlamı yanlış eşleşmenin üstüne kaydır.': 'Two meanings have swapped: drag the right meaning onto the wrong match.', 'İngilizce öbek ↔ Türkçe anlam': 'English part ↔ Turkish meaning', 'Hata Avcısı: Eşleşme': 'Mistake Hunter: Match',
      'Doğru eşleşme! Her öbeğin anlamı yerinde.': 'Correct match! Every part has its meaning.', '“{e}” = {t} doğru eşleşmiş.': '“{e}” = {t} is already correct.', 'Parlayan anlam yanlış yerde: doğru yerini bul.': 'The glowing meaning is in the wrong place: find where it belongs.',
      'OTURUM TAMAM!': 'SESSION DONE!', '{y}/{n} tur hatasız ve ipucusuz · {p} puan': '{y}/{n} rounds without mistakes or hints · {p} points', 'Hatırla': 'Remember', 'Kim + Ne yaptı + Neyi': 'Who + Did what + What', 'Nasıl → Kiminle → Nerede → Ne zaman': 'How → With whom → Where → When',
      'bağlaç + ek öbek': 'connector + extra part',
      'Çevir Bul Kasa Şifresi': 'Translate & Find Safe Code',
      'İNGİLİZCE DÜŞÜNME AKADEMİSİ': 'ENGLISH THINKING ACADEMY', 'BÖLÜM': 'STAGE', 'SERİ': 'STREAK', 'Açıldı': 'Open', 'GÖREV': 'TASK',
      'Türkçesini düşün, doğru İngilizce öbeği': 'Think of the Turkish, find the right English phrase', 'ÇEVİR BUL': '(TRANSLATE & FIND)', 've kilide yerleştir!': 'and put it in the lock!',
      'Doğru öbeği seçip kilide yerleştir': 'Pick the right phrase and put it in the lock', 'ŞİFREYİ KONTROL ET / ÇEVİR': 'CHECK / TURN THE CODE', 'Kasa Şifresi İpucu': 'Safe Code Hint',
      'ŞİMDİ: ÇEVİR & BUL! 🔍': 'NOW: TRANSLATE & FIND! 🔍', 'AÇILDI 🔓': 'OPEN 🔓', 'SONRAKİ 🔒': 'NEXT 🔒',
      'Çekirdek bulundu!': 'Core found!', 'Kuyruk bulundu!': 'Tail found!', 'Bağlaç bulundu!': 'Connector found!',
      'Önce ana çekirdeği çevir bul ({c}) → Sonra ayrıntıları tak → En son bağlacı yerleştir!': 'Find the core first ({c}) → then attach the details → put the connector last!', 'Ödül': 'Reward', 'Küçük Olta': 'Small Rod', 'Orta Boy Olta': 'Medium Rod', 'Büyük Olta': 'Big Rod',
      'Küçük Akvaryum': 'Small Aquarium', 'Orta Akvaryum': 'Medium Aquarium', 'Büyük Akvaryum': 'Big Aquarium',
      'ÇEVİR BUL KASASI': 'TRANSLATE & FIND SAFE', 'KİLİT': 'LOCK', 'KİLİTLER': 'LOCKS', 'KİLİTLİ': 'LOCKED', 'ARANIYOR': 'SEARCHING', 'AÇILDI': 'OPEN', 'Bağlaç': 'Connector',
      'KİLİTLERİ AÇ, OLTAYI AL!': 'OPEN THE LOCKS, GET THE ROD!', 'Çarkları kaydır: Türkçesine uyan İngilizceyi ortadaki çizgiye getir. Hepsi ayarlanınca KONTROL ET!': 'Spin the wheels: bring the English that matches the Turkish to the middle line. When all are set, CHECK!', 'Şifre hazır görünüyor: KONTROL ET!': 'The code looks ready: CHECK!', 'Çarkın ortasındaki kutunun İngilizcesini bul: parmağını kaydır ya da dokun!': 'Find the English for the box in the middle of the wheel: slide your finger or tap!', 'Çarkın ortasındaki Türkçenin İngilizcesinden başla: parmağını kaldırmadan sırayla kaydır!': 'Start with the English for the Turkish in the middle: slide in order without lifting your finger!', 'Parmağını kaldırmadan sırayla kaydır 👆': 'Slide in order without lifting your finger 👆', 'TEK HAMLE!': 'ONE STROKE!', '{s} çarkı çevrildi. Sen de diğerlerini bul!': 'The {s} wheel was turned. Find the others!', 'KİLİTLERİ AÇ, BALIK TUT!': 'OPEN THE LOCKS, GO FISHING!', 'Balık tutma hakkı': 'A fishing turn', 'ÇEKİRDEK KİLİDİ': 'CORE LOCK', 'KUYRUK KİLİDİ': 'TAIL LOCK', 'BAĞLAÇ KİLİDİ': 'CONNECTOR LOCK',
      'ŞİFREYİ KONTROL ET': 'CHECK THE CODE', 'ÇEVİR & BUL SEÇENEKLERİ': 'TRANSLATE & FIND OPTIONS',
      'Türkçesini düşün, doğru İngilizce öbeği ÇEVİR BUL ve kilide yerleştir!': 'Think of the Turkish, find the right English phrase and put it in the lock!',
      'Kasa şifresi: önce çekirdeği çevir bul, sonra ayrıntıları tak, en son bağlacı yerleştir.': 'Safe code: find the core first, then attach the details, and the connector last.',
      '“{e}” = {t}. Aranan: “{a}”': '“{e}” = {t}. Looking for: “{a}”', 'Kasa açıldı! {o} senin.': 'The safe is open! The {o} is yours.', 'Kasa açıldı!': 'The safe is open!',
      '{a} balıkları için. Elindeki: ×{n}': 'For {a} fish. You have: ×{n}', 'Bugünkü olta hakkın doldu ({n}/{n}). Yarın yine kazanabilirsin!': 'You have reached today\'s rod limit ({n}/{n}). Win more tomorrow!',
      'Bu boydan çok oltan birikti; önce onları kullan.': 'You have many rods of this size; use them first.', '{o} kazandın!': 'You won the {o}!', 'KASA AÇILDI!': 'SAFE OPENED!', 'OLTAYI AT': 'CAST THE ROD',
      'Her oturumun sonunda Çevir Bul Kasası var: şifreyi çöz, oltayı kazan! (A1–A2 küçük, B1–B2 orta, C1–C2 büyük akvaryum balığı)': 'Each session ends with the Translate & Find Safe: crack the code, win a rod! (A1–A2 small, B1–B2 medium, C1–C2 big aquarium fish)', 'ayrıntılar önde': 'details first', 'yüklem sonda': 'verb last', 'YENİ OTURUM ▶': 'NEW SESSION ▶'
    });
  } catch (e) { }

  cssEkle();
  window.CekirdekKuyruk = { ac, geri, balikOncesi, havuz, kayitKur, oturumKur, _ot: () => OT, _virgul: virgulGoster, _turAc: turAc, _celdirici: kasaCeldiricileri };
})();
