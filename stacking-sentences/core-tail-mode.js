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
  const TUR_PLANI = ['kur', 'kur', 'sira', 'bag', 'fazla', 'kur', 'eslesme', 'bag'];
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
  .card.ck2-kart{max-width:min(1180px,97vw);padding:12px 12px 14px}
  .ck2{text-align:left;color:#fff;font-family:Fredoka,Poppins,sans-serif;position:relative}
  .ck2 .ust{display:flex;align-items:center;gap:8px;margin-bottom:8px}
  .ck2 .ust .bas{flex:1;min-width:0}
  .ck2 .ust .bas b{display:block;font:800 15px/1.15 Fredoka,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ck2 .noktalar{display:flex;gap:4px;align-items:center;margin-top:4px}
  .ck2 .noktalar i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.25)}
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
  @media (prefers-reduced-motion:reduce){.ck2 .blk,.ck2 .kamera .yazi,.ck2 .cark-don,.ck2 .ayna .blk{transition:none!important;animation:none!important}}`;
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
  function oturumKur(lvl) {
    const hv = havuz(lvl); if (!hv.length) return null;
    // aynı kalıbın (aynı fiil + aynı kuyruk) bir oturumda tekrar etmemesi için imza
    const kalip = k => sade(k.oz[1].en) + '|' + sade(k.oz.filter(o => !o.cek).map(o => o.en).join(' '));
    const secilen = new Set(), kaliplar = new Set(), turlar = [];
    const al = f => karistir(hv.filter(k => !secilen.has(k.kimlik) && !kaliplar.has(kalip(k)) && f(k)))[0] || karistir(hv.filter(k => !secilen.has(k.kimlik) && f(k)))[0] || null;
    const bagsiz = x => !x.bag;
    TUR_PLANI.forEach(tur => {
      let k = null, ek = null;
      if (tur === 'bag') k = al(x => !!x.bag);
      else if (tur === 'sira') k = al(x => bagsiz(x) && x.cj === 3);
      else if (tur === 'fazla') { k = al(x => bagsiz(x) && x.cj === 3); if (k) { ek = fazlaBul(k, hv); if (!ek) k = null; } }
      else if (tur === 'eslesme') k = al(x => bagsiz(x) && x.oz.length >= 3 && new Set(x.oz.map(o => sade(o.tr))).size === x.oz.length);
      else k = al(bagsiz);
      if (!k) { tur = 'kur'; k = al(bagsiz); }
      if (!k) return;
      secilen.add(k.kimlik); kaliplar.add(kalip(k)); turlar.push({ tur, k, ek });
    });
    return turlar.length ? { lvl, turlar, i: 0, puan: 0, hatasiz: 0 } : null;
  }
  // savFazla: başka cümlenin TEK KELİMELİK kuyruk öbeği; Türkçesi bu cümlede geçmez, İngilizcesi bu cümlede yoktur
  function fazlaBul(k, hv) {
    const t = sade(k.tr), en = sade(k.en);
    return karistir(hv.filter(x => x !== k).flatMap(x => x.oz.filter(o => !o.cek && !/\s/.test(o.en.trim()) && !/^\(/.test(o.tr))))
      .find(o => !t.includes(sade(o.tr)) && !kelimeVar(en, sade(o.en))) || null;
  }

  function ac() {
    cssEkle(); try { sesAc(); } catch (e) { }
    if (G.state !== 'menu') demo();
    D = null; try { Konus.sus(); } catch (e) { }
    const say = {}; SEVIYELER.forEach(l => { say[l] = havuz(l).length; });
    goster(`<div class="ust-satir"><button class="geri" id="ck2-geri">${tt('← Geri')}</button></div>
      <div class="gs-bas">🧩 ${tt('ÇEKİRDEK & KUYRUK')}</div>
      <p class="gs-not">${tt('İngilizce düşünme sırası')}</p>
      <div class="ck2-ornek">${tt('İngilizce')}: <b class="c">She bought a book</b> → <b class="k">with her friend</b> → <b class="k">at the bookstore</b> → <b class="k">yesterday</b><br>
        ${tt('Türkçe')}: <b class="k">Dün</b> <b class="k">arkadaşıyla</b> <b class="k">kitapçıdan</b> <b class="c">bir kitap</b> <b class="c">aldı</b>.</div>
      <p class="aciklama">${tt('İngilizcede önce büyük resim söylenir: Kim + Ne yaptı + Neyi (çekirdek). Ayrıntılar arkaya eklenir: Nasıl → Kiminle → Nerede → Ne zaman (kuyruk). En sonda bağlaçla cümle uzar. Türkçede ise ayrıntılar önde, yüklem sonda.')}</p>
      <p class="gs-soru">${tt('Seviyeni seç')}</p>
      <div class="ck2-sec">${SEVIYELER.map(l => `<button data-l="${l}" ${say[l] ? '' : 'disabled'}>${l}<small>${tt('{n} cümle', { n: say[l] })}</small></button>`).join('')}</div>`, 'genis', 'cekirdek');
    $('#ck2-geri').onclick = geri;
    card.querySelectorAll('.ck2-sec button[data-l]').forEach(b => b.onclick = () => { tik(); OT = oturumKur(b.dataset.l); if (OT) turAc(); });
  }
  function geri() { try { Konus.sus(); } catch (e) { } ucanTemizle(); OT = null; if (typeof girisSecimAc === 'function') girisSecimAc('antrenman'); else acilisAc(); }

  // Ortak ekran: üst bilgi, Türkçe kartı, çark, kamera, orta içerik, havuz, ipucu çubuğu, düğmeler
  function sahne(k, gorev, orta, o) {
    o = o || {};
    goster(`<div class="ck2">
      <div class="ust"><button class="geri" id="ck2-geri" aria-label="${esc(tt('← Geri'))}">←</button>
        <div class="bas"><b>${tt('CÜMLE ÇARKI')} · ${esc(o.baslik || '')}</b>
          <div class="noktalar">${OT.turlar.map((t, i) => `<i class="${i < OT.i ? 'ok' : i === OT.i ? 'simdi' : ''}"></i>`).join('')}</div></div>
        <div class="puan">${tt('PUAN')}: <span id="ck2-puan">${OT.puan}</span></div></div>
      <div class="govde"><div class="ck2-cark"><b>${tt('DÜŞÜNCE ÇARKI')}</b>${carkSvg()}</div>
        <div class="sag">
          <div class="tr-kart"><small>${tt('TÜRKÇE')}:</small><div class="cumle">“${esc(trBuyuk(k.tr))}”</div><div class="gorev">${tt('Görev')}: ${esc(gorev)}</div></div>
          ${o.kamera ? `<div class="kamera"><span class="yazi" aria-live="polite"></span><small>${tt('🎬 Kamera: büyük resim bekleniyor…')}</small></div>` : ''}
          <div class="orta">${orta}</div>
        </div></div>
      ${o.havuz != null ? `<div class="havuz-bas">${tt('KELİME VE ÖBEK HAVUZU')}</div><div class="havuz-k">${o.havuz}</div>` : ''}
      <div class="alt"><div class="ipucu" role="status"><span>💡</span><span class="m">${esc(o.ipucu || '')}</span></div>
        <div class="dug">${o.kontrol ? `<button class="kontrol" id="ck2-kontrol">${tt('KONTROL ET')}</button>` : ''}<button class="ipal" id="ck2-ipal">${tt('İPUCU AL')}</button></div></div>
    </div>`, 'genis ck2-kart', 'cekirdek');
    $('#ck2-geri').onclick = geri;
  }
  function ipucu(m, tur) {
    const el = card.querySelector('.ck2 .ipucu'); if (!el) return;
    el.querySelector('.m').textContent = m ? tt(m) : '';
    el.classList.toggle('kotu', tur === 'kotu'); el.classList.toggle('iyi', tur === 'iyi');
  }
  function puanEkle(n) { OT.puan += n; const el = $('#ck2-puan'); if (el) el.textContent = OT.puan; }

  function turAc() {
    ucanTemizle();
    const t = OT.turlar[OT.i]; t.hata = 0; t.ipucu = 0;
    if (t.tur === 'kur' || t.tur === 'bag') kurAc(t);
    else if (t.tur === 'sira') siraAc(t);
    else if (t.tur === 'fazla') fazlaAc(t);
    else eslesmeAc(t);
  }
  function turBitti(t) {
    if (!t.hata && !t.ipucu) OT.hatasiz++;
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
      <div class="ck2-ornek">${tt('Hatırla')}: ${tt('İngilizce')} <b class="c">${tt('Kim + Ne yaptı + Neyi')}</b> → <b class="k">${tt('Nasıl → Kiminle → Nerede → Ne zaman')}</b> → <b class="b">${tt('bağlaç + ek öbek')}</b><br>${tt('Türkçe')}: <b class="k">${tt('ayrıntılar önde')}</b> → <b class="c">${tt('yüklem sonda')}</b></div>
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
    const k = t.k, bag = t.tur === 'bag' ? k.bag : null;
    // bloklar: ana cümle öbekleri + (bağlaç, ek öbek, çeldirici bağlaç)
    const bl = k.oz.map((o, i) => ({ i, rol: o.rol, en: o.en, asama: o.cek ? 'cek' : 'kuy', soru: o.soru }));
    if (bag) {
      bl.push({ i: bl.length, rol: 'baglac', en: bag.en, asama: 'bag', soru: 'BAĞLAÇ?' });
      bl.push({ i: bl.length, rol: 'yan', en: bag.yanCumle, asama: 'bag', soru: BAG_YUVA[bag.k] });
      const c = BAG_CELDIRICI[bag.k]; if (c && !kelimeVar(sade(k.en), c)) bl.push({ i: bl.length, rol: 'baglac', en: c, asama: 'bag', celdirici: true });
    }
    const yuvaBl = bl.filter(b => !b.celdirici);
    const asamaYuva = a => yuvaBl.filter(b => b.asama === a);
    const yuvaHtml = a => asamaYuva(a).map((b, j) => (j ? '<span class="arti">+</span>' : '') +
      `<div class="yuva-k"><div class="yuva" data-y="${b.i}"></div><div class="et">${esc(tt(soruYaz(b.soru)))}</div></div>`).join('');
    const varRol = new Set(k.oz.map(o => o.rol));
    const orta = `<div class="serit">
      <div class="asama cek aktif" data-a="cek"><div class="ab">1. ${tt('ÇEKİRDEK (CORE)')}<small>${tt('Kim + Ne Yaptı + Neyi')}</small></div><div class="kilit"></div><div class="yuvalar">${yuvaHtml('cek')}</div></div>
      ${asamaYuva('kuy').length ? `<span class="bagla">→</span><div class="asama kuy kapali" data-a="kuy"><div class="ab">2. ${tt('KUYRUK (TAIL)')}<small>${Object.keys(KUYRUK_SIRA).map(r => `<i class="${varRol.has(r) ? 'var' : ''}">${tt(trBuyuk(ROL_AD[r]))}</i>`).join(' → ')}</small></div><div class="kilit">🔒</div><div class="yuvalar">${yuvaHtml('kuy')}</div></div>` : ''}
      ${bag ? `<span class="bagla">→</span><div class="asama bag kapali" data-a="bag"><div class="ab">3. ${tt('BAĞLAÇ & EK UZANTI')}<small>${tt('Bağlaç')} + ${tt(soruYaz(BAG_YUVA[bag.k]))}</small></div><div class="kilit">🔒</div><div class="yuvalar">${yuvaHtml('bag')}</div></div>` : ''}
    </div>`;
    const havuzHtml = karistir(bl.slice()).map(b => `<button class="blk r-${b.rol}" data-b="${b.i}">${esc(b.en)}</button>`).join('');
    sahne(k, bag ? tt('Önce çekirdeği kilitle, sonra kuyruğu ve bağlacı tak!') : tt('Önce çekirdeği kilitle, sonra kuyruğu tak!'), orta,
      { baslik: bag ? tt('Bağlaçlı Uzun Cümle') : tt('Çekirdek & Kuyruk'), kamera: true, havuz: havuzHtml, kontrol: true, ipucu: 'İngilizcede önce büyük resmi söyle, sonra ayrıntıları ekle.' });
    const asamalar = ['cek', 'kuy', 'bag'].filter(a => asamaYuva(a).length);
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
      if (ai === 0 && !bitti) return;
      kamera.innerHTML = yuvaBl.filter(b => yuvaEl(b.i).firstChild)
        .map(b => `<span class="${b.asama === 'cek' ? 'c' : b.asama === 'kuy' ? 'k' : 'b'}${yeni && b.i === yeni.i ? ' yeni' : ''}">${esc(b.en)}</span>`).join(' ');
      const ayr = yuvaBl.filter(b => b.asama !== 'cek' && yuvaEl(b.i).firstChild).length;
      kamera.style.transform = `scale(${Math.max(0.58, 1 - ayr * 0.1).toFixed(2)})`;
      kamEt.textContent = yeni ? tt('🎬 Kamera geri çekiliyor: + {s}', { s: tt(soruYaz(yeni.soru)) }) : tt('🎬 Büyük resim');
      if (yeni) { carkGoster('kamera'); setTimeout(() => { if (!bitti) carkGoster(acikAsama() === 'bag' ? 'bag' : acikAsama()); }, 650); }
    }
    function yanlisIpucu(b, hedefB) {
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
      el.classList.remove('aktif'); el.querySelector('.kilit').textContent = '🔒 ' + tt('KİLİTLENDİ'); kilitSes(); puanEkle(20);
      ai++;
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
    sesYonerge(SES.kur, () => trOku(k.tr));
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
      'ÇEKİRDEK & KUYRUK': 'CORE & TAIL', 'İngilizce düşünme sırası': 'Think in English order', 'Seviyeni seç': 'Choose your level', '{n} cümle': '{n} sentences', 'Çekirdek ve kuyrukla İngilizce sırası': 'English order with core & tail',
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
      'bağlaç + ek öbek': 'connector + extra part', 'ayrıntılar önde': 'details first', 'yüklem sonda': 'verb last', 'YENİ OTURUM ▶': 'NEW SESSION ▶'
    });
  } catch (e) { }

  cssEkle();
  window.CekirdekKuyruk = { ac, geri, havuz, kayitKur, oturumKur, _ot: () => OT, _virgul: virgulGoster };
})();
