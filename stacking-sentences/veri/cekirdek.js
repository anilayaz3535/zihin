/* ÇEKİRDEK & KUYRUK: elle hazırlanmış zengin örnek kayıtlar (isteğe bağlı).
   Mod, cümlelerini zaten veri/icerik.js + veri/dizilis.js'ten kendisi türetir. Buradaki kayıtlar bunlara EK olarak
   havuza katılır ve core-tail-mode.js'teki aynı sıkı denetimden geçer. Geçmeyen kayıt konsola uyarı yazılarak atlanır.

   ŞEMA (geriye dönük uyumlu: eski P/T rol adları ve bağlaçsız kayıtlar da kabul edilir)
   {
     id:   'ck-…',                      benzersiz kimlik
     lvl:  'A1'…'C2',                   hangi seviyenin havuzuna girer
     tr:   'Türkçe cümle',              ekranın üstündeki hedef cümle
     en:   'English sentence.',         öbeklerin birleşimi (bağlaç + ek öbek dahil) bu cümleyi vermelidir
     core: [ { role:'S'|'V'|'O', en, tr } ],                              ÇEKİRDEK: S, V, isteğe bağlı O
     tail: [ { role:'nasil'|'kiminle'|'nerede'|'ne_zaman', en, tr } ],    KUYRUK: doğal sırada, her rol en çok bir kez
     connectors: [ { word:'because'|'when'|'if'|'so'|'to', tr, clause:{ en, tr } } ],   isteğe bağlı; yalnız ilki kullanılır
     trOrderMirror: [ … ]   core.concat(tail) dizinlerinin Türkçe cümledeki sırası (Türkçe Sıra Aynası).
                            Modül sırayı Türkçe cümleden kendisi de çıkarır; ikisi uyuşmazsa uyarı yazar ve cümleninkini kullanır.
                            Düşen özne zamiri (o, biz…) en başta yer alır ve ekranda parantezle gösterilir.
   }
   Türkçe öbekler Türkçe cümlede AYNEN ve birer kez geçmelidir (düşen özne zamiri hariç). */
window.NE_CEKIRDEK = [
  {
    id: 'ck-because', lvl: 'B1',
    tr: 'Dün arkadaşıyla kitapçıdan bir kitap aldı, çünkü yarın sınavı var.',
    en: 'She bought a book with her friend at the bookstore yesterday because she has an exam tomorrow.',
    core: [
      { role: 'S', en: 'She', tr: 'o' },
      { role: 'V', en: 'bought', tr: 'aldı' },
      { role: 'O', en: 'a book', tr: 'bir kitap' }
    ],
    tail: [
      { role: 'kiminle', en: 'with her friend', tr: 'arkadaşıyla' },
      { role: 'nerede', en: 'at the bookstore', tr: 'kitapçıdan' },
      { role: 'ne_zaman', en: 'yesterday', tr: 'dün' }
    ],
    connectors: [{ word: 'because', tr: 'çünkü', clause: { en: 'she has an exam tomorrow', tr: 'yarın sınavı var' } }],
    trOrderMirror: [0, 5, 3, 4, 2, 1]   // (o) dün arkadaşıyla kitapçıdan bir kitap aldı
  },
  {
    id: 'ck-to', lvl: 'B1',
    tr: 'Erkek kardeşim turnuvaya hazırlanmak için geçen pazar bahçede dedemizle dikkatlice satranç oynadı.',
    en: 'My brother played chess carefully with our grandfather in the garden last Sunday to prepare for the tournament.',
    core: [
      { role: 'S', en: 'My brother', tr: 'erkek kardeşim' },
      { role: 'V', en: 'played', tr: 'oynadı' },
      { role: 'O', en: 'chess', tr: 'satranç' }
    ],
    tail: [
      { role: 'nasil', en: 'carefully', tr: 'dikkatlice' },
      { role: 'kiminle', en: 'with our grandfather', tr: 'dedemizle' },
      { role: 'nerede', en: 'in the garden', tr: 'bahçede' },
      { role: 'ne_zaman', en: 'last Sunday', tr: 'geçen pazar' }
    ],
    connectors: [{ word: 'to', tr: '-mak için', clause: { en: 'prepare for the tournament', tr: 'turnuvaya hazırlanmak için' } }],
    trOrderMirror: [0, 6, 5, 4, 3, 2, 1]   // erkek kardeşim geçen pazar bahçede dedemizle dikkatlice satranç oynadı
  },
  {
    id: 'ck-so', lvl: 'B1',
    tr: 'Ayşe bütün hafta sonu kütüphanede çok çalıştı, bu yüzden sınavı geçti.',
    en: 'Ayşe studied hard in the library all weekend, so she passed the exam.',
    core: [
      { role: 'S', en: 'Ayşe', tr: 'Ayşe' },
      { role: 'V', en: 'studied', tr: 'çalıştı' }
    ],
    tail: [
      { role: 'nasil', en: 'hard', tr: 'çok' },
      { role: 'nerede', en: 'in the library', tr: 'kütüphanede' },
      { role: 'ne_zaman', en: 'all weekend', tr: 'bütün hafta sonu' }
    ],
    connectors: [{ word: 'so', tr: 'bu yüzden', clause: { en: 'she passed the exam', tr: 'sınavı geçti' } }],
    trOrderMirror: [0, 4, 3, 2, 1]   // Ayşe bütün hafta sonu kütüphanede çok çalıştı
  }
];
