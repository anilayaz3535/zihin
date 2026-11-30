/* =====================================================================
   DOKUN-DİZ ve HAZIRIM (29 Kasım 2026, kullanıcı isteği) — cümle kurma (kur), kelime (test) ve tanışma (tanis) turları
   · Tahtanın altında kutucuklar: cümlede her kelimeye, kelimede her harfe bir kutucuk. Sürükleme yok.
   · Cümlenin / kelimenin bir parçasına dokununca karo sıradaki boş kutucuğa uçar (oyuncunun dokunduğu sırayla).
     Cümlede olmayan karo (tuzak, dolgu) uçmaz: sallanır ve hata göstergesine bir dilim ekler.
     Dolu kutucuğa dokununca karo tahtaya geri döner (yanlış sırayı düzeltmek için).
   · Kutucuklar dolunca HAZIRIM: doğruysa +5 🪙, yanlışsa −3 🪙 (0'ın altına inmez), hata göstergesi 2 dilim, doğrusu gösterilir,
     o tur biter (patlatma yok).
   · Doğruysa PATLATMA BONUSU: kutucuklardaki renkli bloklar sırayla tahtaya konur (dokunulan karonun yerine). Birbirine değen
     3+ aynı renk patlar; her patlayan karo +1 🪙 × zincir. Bloklar bitince (ya da BİTİR) tur biter.
   · Rehberli ilk cümle, tanışma ve seviye testi: jeton yok; tanışma ve rehberde yanlış sıra cezasız düzeltilir, bonus yok.
   · Hatayı bul (sav) turları eskisi gibi (sürükle-bırak).
   Kancalar: game.js (dokun, hamle, eksikGerekenler, sureDoldu, ipucuHamle, yanlisHamle, renkPatlat, turBaslat),
   engine.js (tahtaAlani, birak, suruklenebilir, draw, update), ilk.js (koç yazıları). Bot (testler/bot.js) aynı yoldan oynar.
   ===================================================================== */
const DIZ_JETON = { dogru: 5, yanlis: 3 }, DIZ_BONUS_SN = 25;
const dizTurMu = R => !!R && (R.tip === 'kur' || R.tip === 'test' || R.tip === 'tanis') && !!R.hedef;
function dizKur(R) { if (dizTurMu(R)) R.diz = { yuva: hedefDizi(R).map(() => null), faz: 'diz', toplanan: [], bonus: [], bonusT: 0 }; }
const dizDolu = R => R && R.diz ? R.diz.yuva.filter(Boolean).length : 0;
const dizTamamMi = R => !!(R && R.diz && R.diz.faz === 'diz' && R.diz.yuva.length && R.diz.yuva.every(Boolean));
function dizSiradakiIndeks(R) { return R.diz.yuva.findIndex(x => !x); }
// sıradaki doğru parça (ipucu, süre): ilk boş kutucuğa gelmesi gereken
function dizSiradaki(R) { const i = dizSiradakiIndeks(R); return i >= 0 ? hedefDizi(R)[i] : null; }
// tahtada daha gerekecek parçalar (kutucuktakiler düşülür)
function dizKalan(R) {
  const say = {}; hedefDizi(R).forEach(x => { say[x] = (say[x] || 0) + 1; });
  R.diz.yuva.forEach(K => { if (K && say[K.txt]) say[K.txt]--; });
  const o = []; for (const x in say) for (let i = 0; i < say[x]; i++) o.push(x);
  return o;
}
const dizJetonVar = () => !!D && !D.ilkCumle && !D.st && !(G.R && G.R.nazik);
function dizJeton(n, x, y) {
  if (!dizJetonVar() || !n) return;
  const once = kayit.jeton || 0; jetonEkle(n); const fark = (kayit.jeton || 0) - once;
  if (fark || n < 0) popup((n > 0 ? '+' : '−') + Math.abs(n > 0 ? fark : n) + ' 🪙', x, y, n > 0 ? '#ffe066' : '#ff8a8a', Math.round(L.bh * 0.8), 1.5, -36);
  if (n > 0) Ses.cal('kelime', { ses: 0.4, hiz: 1.5 });
}

/* ---------------- kutucukların yeri: tahtanın hemen altı ---------------- */
function dizSatirSayisi(n, gen) { return n > 1 && gen / n < 40 ? 2 : 1; }
const dizKutuH = sat => L.land && sat > 1 ? Math.round(clamp(L.stripH * 0.85, 22, 32)) : Math.round(clamp(L.stripH * (sat > 1 ? 1 : 1.2), sat > 1 ? 28 : 32, sat > 1 ? 38 : 46));   // yatayda iki sıra kutucuk daha da alçak: uzun cümlede karolara yer kalır   // iki sıra kutucuk biraz daha alçak
function dizRezerv(R) {   // engine.js tahtaAlani: kutucuklara ayrılan yükseklik
  if (!dizTurMu(R)) return 0;
  const I = L.in, n = Math.max(...R.hedef.parcalar.map(p => p.dizi.length)), sat = dizSatirSayisi(n, I.w - 8), h = dizKutuH(sat);
  return sat * (h + 6) + 8;
}
function dizGeo(R) {
  const T = G.T; if (!T || !R || !R.diz) return null;
  const n = R.diz.faz === 'bonus' ? R.diz.bonus.length + R.diz.bonusGitti : R.diz.yuva.length;
  const x0 = T.x, gen = T.cols * T.cw, sat = dizSatirSayisi(n, gen), h = dizKutuH(sat), ss = Math.ceil(n / sat);
  const bos = 5, w = Math.min(h * 3.2, (gen - bos * (ss - 1)) / Math.max(1, ss)), y0 = T.y + T.rows * T.ch + 10;
  const kutu = [];
  for (let i = 0; i < n; i++) {
    const s = Math.floor(i / ss), c = i % ss, satN = s === sat - 1 ? n - s * ss : ss, bas = x0 + (gen - (satN * w + (satN - 1) * bos)) / 2;
    kutu.push({ x: bas + c * (w + bos), y: y0 + s * (h + 6), w, h });
  }
  return { kutu, alt: y0 + sat * (h + 6) };
}

/* ---------------- dokunma ---------------- */
// game.js dokun(): R.diz varken her dokunuş buraya gelir
function dizDokun(R, h) {
  const T = G.T, K = T.h[h.r][h.c]; if (!K || K.kilit) return;
  if (R.diz.faz === 'bonus') { dizBonusKoy(R, K); return; }
  if (R.diz.faz !== 'diz' || dizTamamMi(R)) { if (dizTamamMi(R)) dizHazirSalla(); return; }
  if (dizKalan(R).indexOf(K.txt) < 0) {   // cümlede (kelimede) olmayan karo: uçmaz
    K.err = 0.9; Ses.cal('geri', { ses: 0.6 });
    const p = karoMerkez(K);
    if (D.ilkCumle || R.nazik) { if (D.ilkCumle) ilkUyar(tt('Bu kelime cümlede yok. Parlayan kelimeye dokun.')); else popup(tt('Bu harf kelimede yok'), p.x, p.y - T.ch * 0.7, '#ffcf8a', Math.round(L.bh * 0.55), 1.1); return; }
    rehberT = 0; rehberBos = 0; rehberGoster('tuzak');
    hataYap({ x: p.x, y: p.y, txt: K.txt }, tt(R.hedef.tur === 'harf' ? 'BU HARF YOK!' : 'BU KELİME YOK!'), R.tip === 'kur' ? tt('"{k}" bu cümleye girmez.', { k: K.txt }) : '');
    if (R.tip === 'kur') cumleHataKaydi(R, K.txt, dizSiradaki(R) || '', tt('"{k}" bu cümleye girmez.', { k: K.txt }));
    else testHatasi(K.txt);
    return;
  }
  const i = dizSiradakiIndeks(R), p = karoMerkez(K);
  T.h[K.r][K.c] = null; K.zincir = 0; K.dus = false;
  K.ucus = { x0: p.x, y0: p.y, t: 0 }; K.yanlis = false;
  R.diz.yuva[i] = K; R.bosT = 0; G.ipucu = null;
  Ses.cal('kay', { ses: 0.6 }); Ses.nota(i, 0.35);
  if (D.ilkCumle && ilkDurum) ilkDurum.adim = dizDolu(R);
  kaskadBaslat();   // boşalan yer yukarıdan dolar
  if (dizTamamMi(R)) { Ses.cal('yukle', { ses: 0.5 }); if (D.ilkCumle) ilkUyar(tt('Cümlen hazır! HAZIRIM düğmesine bas.')); }
}
// dolu kutucuğa dokunma: karo tahtaya geri döner (en üst satırdaki gereksiz bir karonun yerine)
function dizYuvaGeri(R, i) {
  const T = G.T, K = R.diz.yuva[i]; if (!K || R.diz.faz !== 'diz') return;
  const gerek = dizKalan(R).concat(K.txt);
  const aday = karolar(T, k => !k.kilit && !k.dus && gerek.indexOf(k.txt) < 0);
  if (!aday.length) return;
  const ust = Math.min(...aday.map(k => k.r)), eski = pick(aday.filter(k => k.r === ust));
  karoPatlat(eski, 0, 'kucuk');
  R.diz.yuva[i] = null; K.ucus = null; K.yanlis = false;
  hucreKoy(T, K, eski.r, eski.c); const p = karoMerkez(K); K.x = p.x; K.y = T.y - T.ch * 1.2; K.dus = true;
  Ses.cal('geri', { ses: 0.45 }); kaskadBaslat();
}
// kutucuk alanına dokunma (engine.js birak): true dönerse dokunuş işlendi
function dizNoktaDokun(x, y) {
  const R = G.R; if (!R || !R.diz || G.state !== 'playing' || R.bitti) return false;
  const g = dizGeo(R); if (!g) return false;
  const i = g.kutu.findIndex(k => x >= k.x - 2 && x <= k.x + k.w + 2 && y >= k.y - 3 && y <= k.y + k.h + 3);
  if (i < 0) return false;
  if (R.diz.faz === 'diz' && R.diz.yuva[i]) { if (tahtaMesgul()) return true; dizYuvaGeri(R, i); }
  return true;
}

/* ---------------- HAZIRIM ---------------- */
function dizHazir() {
  const R = G.R; if (!R || !R.diz || !dizTamamMi(R) || G.state !== 'playing' || R.bitti) return;
  if (tahtaMesgul()) { R.diz.hazirBekle = true; return; }   // tahta dururken uygulanır (dizTik)
  R.diz.hazirBekle = false;
  const need = hedefDizi(R), yazi = R.diz.yuva.map(K => K.txt), dogru = yazi.every((t, i) => t === need[i]);
  const g = dizGeo(R), orta = g ? { x: (g.kutu[0].x + g.kutu[g.kutu.length - 1].x + g.kutu[0].w) / 2, y: g.kutu[0].y } : { x: W / 2, y: H / 2 };
  if (dogru) { dizDogru(R, orta); return; }
  R.diz.yuva.forEach((K, i) => { K.yanlis = K.txt !== need[i]; });
  if (D.ilkCumle || R.nazik) {   // rehber ve tanışma: cezasız, yanlış yerdekiler geri döner
    if (D.ilkCumle) ilkUyar(tt('Sıra yanlış. Kırmızı kelimelere dokun, geri gelsinler.')); else popup(tt('Sıra yanlış: kırmızılara dokun'), orta.x, orta.y - 20, '#ffcf8a', Math.round(L.bh * 0.55), 1.4);
    Ses.cal('geri', { ses: 0.6 }); return;
  }
  dizYanlis(R, orta, yazi, need);
}
function dizDogru(R, orta) {
  const h = R.hedef, need = hedefDizi(R);
  R.diz.yuva.forEach((K, i) => { K.ucus = null; D.istat.dogru++; Olay.yay('dogruHamle', { tip: R.tip, kelime: need[i] }); });
  addCombo();
  const m = mult(), pts = addScore(Math.round((h.tur === 'harf' ? 20 : 50) * (D.li + 1) * m * need.length), orta.x, orta.y - 10);
  popup('+' + pts + (m > 1 ? '  x' + m : ''), orta.x, orta.y - L.bh * 1.6, '#ffe066', Math.round(L.bh * 0.66));
  sparkBurst(orta.x, orta.y, '#3dff7a', 30, 320, 0.7); ring(orta.x, orta.y, '#3dff7a', 8, 120, 0.5, 4);
  Ses.cal('kes', { ses: 0.75 }); Ses.nota(G.combo, 0.5);
  R.diz.toplanan.push(...R.diz.yuva);
  if (h.pi < h.parcalar.length - 1) {   // öbeğin sıradaki kelimesi
    popup(h.parcalar[h.pi].yazi + ' ✔', orta.x, orta.y - L.bh, '#3dff7a', Math.round(L.bh * 0.75), 1.3);
    h.pi++; R.diz.yuva = hedefDizi(R).map(() => null);
    kaskadBaslat(); return;
  }
  dizJeton(DIZ_JETON.dogru, orta.x, orta.y - L.bh * 0.6);
  const bonusVar = !D.ilkCumle && !D.st && !R.nazik && R.diz.toplanan.length;
  const bitir = () => {
    R.diz.faz = 'bitti';
    if (R.tip === 'kur') dizCumleBitti(R); else if (R.tip === 'tanis') tanisYerlestir(); else testDogru(orta.x, orta.y);
  };
  if (!bonusVar) { R.diz.faz = 'bitti'; bitir(); return; }
  if (R.tip === 'kur') dizCumleSkor(R, orta);
  R.diz.faz = 'bonus'; R.diz.bonus = R.diz.toplanan.slice(); R.diz.bonusGitti = 0; R.diz.bonusT = 0; R.diz.bitir = bitir; R.bekleyen = [];
  R.prompt = Object.assign({}, R.prompt, { ust: tt('✔ DOĞRU! PATLATMA BONUSU'), ana: tt('Blokları tahtaya koy: aynı renkten 3 tanesi değince patlar, her patlama jeton!'), alt: '', tr: false, dinle: false, sonuc: 'ok', ilerleme: false });
  banner(tt('PATLATMA BONUSU!'), tt('Bloğu koymak istediğin karoya dokun'), '#ffd23d', 1.8);
}
function dizYanlis(R, orta, yazi, need) {
  R.bitti = true; R.diz.faz = 'bitti'; rehberT = 0; rehberBos = 0; rehberGoster('yanlis');
  const metin = R.tip === 'kur' ? yazi.join(' ') : yazi.join(''), dogruMetin = R.tip === 'kur' ? need.join(' ') : need.join('');
  hataYap({ x: orta.x, y: orta.y, txt: metin }, tt(R.tip === 'kur' ? 'CÜMLE YANLIŞ!' : 'KELİME YANLIŞ!'), '');
  gostergeEkle(1);   // yanlış cümle: toplam 2 dilim
  dizJeton(-DIZ_JETON.yanlis, orta.x, orta.y - L.bh * 0.6);
  duzeltme('✔ ' + (R.tip === 'kur' ? R.s.en : R.hedef.metin || dogruMetin), true, 3.5);
  if (R.tip === 'kur') {
    cumleHataKaydi(R, metin, dogruMetin, tt('Doğrusu: {c}', { c: R.s.en }));
    if (G.state !== 'playing') return;   // gösterge doldu
    if (D.online) sonra(2.4, () => { if (D && D.online && D.online.i >= D.online.liste.length) onlineBitir('tamam'); else sonrakiTur(); });
    else sonra(2.8, sonrakiTur);
  } else {
    testHatasi(metin);
    if (G.state !== 'playing') return;
    R.bitti = false; testBitir(false);
  }
}
// cümle doğru: puan, olaylar, tekrar kuyruğu (bonus başlamadan; tur bonus bitince kapanır)
function dizCumleSkor(R, orta) {
  if (R.skorlandi) return; R.skorlandi = true;
  const s = R.s, temiz = R.hata === 0;
  D.istat.cumle++; if (temiz) D.istat.kusursuz++;
  Olay.yay('cumleTamam', { kusursuz: temiz, en: s.en });
  if (R.tekrar && temiz) { srsDogru(R.tekrar); if (D.antrenman) D.antrenman.hatirlanan++; }
  kaydet();
  addScore(1000 + (temiz ? 500 : 0), orta.x, orta.y);
  banner(tt(temiz ? 'KUSURSUZ CÜMLE!' : 'CÜMLE TAMAM!'), s.en, '#ffd23d', 2.2);
  starFan(orta.x, orta.y);
  G.bombaDolum += 0.2 + (temiz ? 0.1 : 0);
  if (G.hata > 0) gostergeEkle(temiz ? -2 : -1);
  Ses.cal('damga', { ses: 0.8 }); Ses.cal('bitirici', { ses: 0.6, gecikme: 0.2 }); Ses.spiker(2, { oncelik: true });
}
// cümle turu kapanışı (cumleBitti'nin devamı): online, diziliş kartı, sıradaki tur
function dizCumleBitti(R) {
  const T = G.T, g = dizGeo(R), orta = g && g.kutu.length ? { x: g.kutu[0].x, y: g.kutu[0].y } : { x: W / 2, y: H / 2 };
  dizCumleSkor(R, orta);
  R.bitti = true;
  if (D.online) { if (D.online.i >= D.online.liste.length) onlineBitir('tamam'); else sonra(1.2, sonrakiTur); }
  else if (dizilisAcikMi() && !D.st) { const devam = birKez(() => sonra(0.3, sonrakiTur)); sonra(0.6, () => dizilisGoster(R.s, devam)); }
  else sonra(1.2, sonrakiTur);
  if (T) kaskadBaslat();
}

/* ---------------- patlatma bonusu ---------------- */
function dizBonusKoy(R, K) {
  const T = G.T, B = R.diz.bonus.shift(); if (!B) return;
  R.diz.bonusGitti++;
  const g = dizGeo(R), kaynak = g && g.kutu[R.diz.bonusGitti - 1];
  karoPatlat(K, 0, 'kucuk');
  B.ucus = null; B.yanlis = false; B.zincir = 0; B.kilit = false;
  hucreKoy(T, B, K.r, K.c); const p = karoMerkez(B);
  B.x = kaynak ? kaynak.x + kaynak.w / 2 : p.x; B.y = kaynak ? kaynak.y + kaynak.h / 2 : p.y; B.dus = true; B.parla = 1;
  Ses.cal('kay', { ses: 0.6 });
  kaskadBaslat();
}
// renkPatlat'tan: bonus sırasında her patlayan karo +1 🪙 × zincir
function dizBonusPatladi(n, dalga, x, y) { const R = G.R; if (!R || !R.diz || R.diz.faz !== 'bonus') return; R.diz.kazanc = (R.diz.kazanc || 0) + n * dalga; dizJeton(n * Math.max(1, dalga), x, y + L.bh); }
function dizBonusBitir(R) {
  if (!R || !R.diz || R.diz.faz !== 'bonus') return;
  const f = R.diz.bitir; R.diz.faz = 'bitti'; R.diz.bonus = [];
  if (R.diz.kazanc) banner(tt('BONUS: +{n} 🪙', { n: R.diz.kazanc }), '', '#ffe066', 1.4);
  if (f) f();
}
// her kare (engine.js update)
function dizTik(dt) {
  const R = G.R; if (!R || !R.diz || G.state !== 'playing') return;
  [].concat(R.diz.yuva, R.diz.bonus || []).forEach(K => { if (K && K.ucus) K.ucus.t += dt; });
  if (R.diz.hazirBekle && !tahtaMesgul()) dizHazir();
  // güvenlik: gereken bir parça tahtada kalmadıysa (renk patlaması vb.) yukarıdan getirilir
  if (R.diz.faz === 'diz' && R.tahtaHazir && !R.bitti) {
    R.diz.eksikT = (R.diz.eksikT || 0) + dt;
    if (R.diz.eksikT > 1.2 && !tahtaMesgul() && G.T && !G.T.kaskad) { R.diz.eksikT = 0; const e = eksikGerekenler(R); if (e.length && eksikleriGetir(R, e)) kaskadBaslat(); }
  }
  if (R.diz.faz === 'bonus') {
    R.diz.bonusT += dt;
    if ((!R.diz.bonus.length && !tahtaMesgul() && !(G.T && G.T.kaskad)) || R.diz.bonusT > DIZ_BONUS_SN) dizBonusBitir(R);
  }
}
function dizHazirSalla() { const b = document.getElementById('diz-hazir'); if (b) { b.classList.remove('salla'); void b.offsetWidth; b.classList.add('salla'); } }

/* ---------------- ipucu ve bot ---------------- */
function dizIpucu(R) {
  const T = G.T;
  if (R.diz.faz === 'bonus') {   // bonus: blokla 3'lü oluşturan bir yer, yoksa herhangi bir karo
    const B = R.diz.bonus[0]; if (!B) return null;
    let en = null;
    for (let r = 0; r < T.rows; r++) for (let c = 0; c < T.cols; c++) { const k = T.h[r][c]; if (!k || k.kilit || k.dus) continue; const n = renkGrupBoyu(T, r, c, B.ci); if (!en || n > en.n) en = { n, r, c }; }
    return en ? { bonus: { r: en.r, c: en.c }, dokun: { r: en.r, c: en.c } } : null;
  }
  if (R.diz.faz !== 'diz') return null;
  if (dizTamamMi(R)) { const need = hedefDizi(R), j = R.diz.yuva.findIndex((K, i) => K.txt !== need[i]); return j < 0 ? { hazir: true } : { yuvaGeri: j }; }
  const txt = dizSiradaki(R), A = karolar(T, k => !k.kilit && !k.dus && k.txt === txt)[0];
  return A ? { dokun: konum(A) } : null;
}
function dizYanlisHamle(R) {   // test botu: cümlede olmayan bir karo
  const T = G.T, kalan = dizKalan(R); if (R.diz.faz !== 'diz' || dizTamamMi(R)) return null;
  const A = pick(karolar(T, k => !k.kilit && !k.dus && kalan.indexOf(k.txt) < 0)); return A ? { dokun: konum(A) } : null;
}

/* ---------------- çizim: kutucuklar, uçan karolar, HAZIRIM / BİTİR düğmeleri ---------------- */
function drawDiz(t) {
  const R = G.R, hb = dizDugme('diz-hazir', tt('HAZIRIM ✔'), dizHazir), bb = dizDugme('diz-bitir', tt('BİTİR ▶'), () => dizBonusBitir(G.R));
  const g = R && R.diz && G.state !== 'menu' ? dizGeo(R) : null;
  const goster = (b, v, y) => { b.style.display = v ? '' : 'none'; if (v) { b.style.top = Math.round(y) + 'px'; } };
  if (!g) { goster(hb, false); goster(bb, false); return; }
  const yuvalar = R.diz.faz === 'bonus' ? R.diz.toplanan.map((K, i) => i < R.diz.bonusGitti ? null : K) : R.diz.yuva;
  const sira = R.diz.faz === 'diz' ? dizSiradakiIndeks(R) : R.diz.faz === 'bonus' ? R.diz.bonusGitti : -1;
  ctx.save();
  g.kutu.forEach((k, i) => {
    rr(ctx, k.x, k.y, k.w, k.h, Math.min(k.w, k.h) * 0.25); ctx.fillStyle = 'rgba(3,38,66,.55)'; ctx.fill();
    ctx.lineWidth = i === sira ? 2.5 : 1.5; ctx.strokeStyle = i === sira ? `rgba(255,210,63,${0.6 + 0.4 * Math.sin(t * 6)})` : 'rgba(200,246,255,.45)'; ctx.stroke();
    const K = yuvalar[i]; if (!K) return;
    let x = k.x + k.w / 2, y = k.y + k.h / 2;
    if (K.ucus) { const u = clamp(K.ucus.t / 0.24, 0, 1), e = u * (2 - u); x = lerp(K.ucus.x0, x, e); y = lerp(K.ucus.y0, y, e) - Math.sin(u * Math.PI) * 24; if (u >= 1) K.ucus = null; }
    mucevherCiz(K, x, y, k.w - 4, k.h - 4, 1, 1, null, 0);
    if (K.yanlis) { rr(ctx, k.x - 1, k.y - 1, k.w + 2, k.h + 2, Math.min(k.w, k.h) * 0.25); ctx.lineWidth = 3; ctx.strokeStyle = '#ff3048'; ctx.shadowColor = '#ff3048'; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0; }
  });
  ctx.restore();
  const playing = G.state === 'playing' && !R.bitti && !(typeof dzAcik !== 'undefined' && dzAcik);
  goster(hb, playing && dizTamamMi(R), g.kutu[0].y - 50);
  goster(bb, playing && R.diz.faz === 'bonus', g.alt + 2);
}
function dizDugme(id, yazi, f) {
  let b = document.getElementById(id);
  if (!b) { b = document.createElement('button'); b.id = id; b.className = 'diz-btn'; b.style.display = 'none'; b.onclick = () => { sesAc(); f(); }; document.body.appendChild(b); }
  if (b.textContent !== yazi) b.textContent = yazi;
  return b;
}

/* =====================================================================
   İLK KEZ ANLATIM ve SADE BAŞLANGIÇ (29 Kasım 2026, kullanıcı: "oynatanlar oyunu anlamıyor, çok karmaşık")
   · Her yeni şey ilk karşılaşıldığı anda tek cümleyle, bir kez anlatılır (tahtanın altında krem baloncuk, dokununca kapanır).
     Görülenler kayit.ipucuGor'da tutulur. Rehberli ilk cümlede (ilk.js kendi koçu var) gösterilmez.
   · SADE BAŞLANGIÇ: A1'in ilk 3 bölümünde süre, hata tüpü ve alt panel (bomba, yavaş, joker) yok; yalnız "dokun ve HAZIRIM".
     4. bölümde hepsi gelir ve kısaca anlatılır.
   ===================================================================== */
const sadeMi = () => !!(D && D.r && D.r.kolay && D.r.lvl === 'A1' && D.r.adim < 0.06 && !D.online && !D.st && !D.ilkCumle && !D.kelime && !D.gunluk);
const ILKKEZ = {
  kur: 'Türkçe cümlenin İngilizcesini kur: kelimelere sırayla dokun, alttaki kutucuklara uçarlar.',
  hazirim: 'Kutucuklar doldu. Sıra doğru mu? HAZIRIM’a bas.',
  geri: 'Yanlış kelime koyduysan kutucuktaki kelimeye dokun, tahtaya geri döner.',
  tuzak: 'Bu kelime cümlede yok. Sadece cümlenin kelimelerine dokun.',
  yanlis: 'Sıra yanlıştı. Doğrusu yukarıda yazıyor; bir sonrakinde dikkat!',
  bonus: 'Aferin! Renkli bloğu bir karoya koy. Aynı renkten 3 tane yan yana gelirse patlar, jeton kazanırsın.',
  sav: 'Alttaki cümlede bir hata var. Yanlış kelimeye dokun, sonra tahtadan doğrusuna dokun. Fazla kelimeyse sadece ona dokun.',
  harf: 'Kelimenin harflerine sırayla dokun, sonra HAZIRIM’a bas.',
  tanis: 'Yeni kelime! Kartı oku, sonra harflerine sırayla dokun.',
  gosterge: 'Soldaki tüp hata göstergesi: yanlış yaptıkça dolar, tamamen dolarsa bölüm biter. Altındaki sayı kalan süre.',
  guc: 'Alttaki YAVAŞ süreyi yavaşlatır, JOKER bir kelimenin Türkçesini gösterir. Kullanmak için dokun.',
  bomba: 'CÜMLE BOMBASI hazır! Dokun: işe yaramayan karolar patlar.',
};
let rehberEl = null, rehberT = 0, rehberBos = 0;
function rehberGoster(id) {
  if (!kayit || !D || D.ilkCumle) return false;
  const g = kayit.ipucuGor || (kayit.ipucuGor = {});
  if (g[id] || rehberT > 0 || rehberBos > 0) return false;
  g[id] = 1; kaydet();
  if (!rehberEl) { rehberEl = document.createElement('div'); rehberEl.id = 'rehber-balon'; rehberEl.setAttribute('role', 'status'); rehberEl.onclick = () => { rehberT = 0; rehberEl.classList.remove('show'); }; document.body.appendChild(rehberEl); }
  rehberEl.innerHTML = `<i>💡</i><span>${esc(tt(ILKKEZ[id]))}</span>`;
  rehberEl.classList.add('show'); rehberT = 5.5 + ILKKEZ[id].length * 0.02; Ses.cal('tik', { ses: 0.4, hiz: 1.3 });
  return true;
}
// her kare (engine.js update): sıradaki ilk-kez anlatımı ve baloncuğun yeri; sade başlangıç
function rehberTik(dt) {
  const sade = G.state !== 'menu' && sadeMi();
  if (document.body.classList.contains('sade') !== sade) { document.body.classList.toggle('sade', sade); layout(); }
  if (rehberT > 0) { rehberT -= dt; if (rehberT <= 0 && rehberEl) { rehberEl.classList.remove('show'); rehberBos = 1; } }
  else if (rehberBos > 0) rehberBos -= dt;
  if (rehberEl && rehberT > 0) {
    const R = G.R, g = R && R.diz ? dizGeo(R) : null, T = G.T, alt = g ? g.alt + 6 : T ? T.y + T.rows * T.ch + 8 : H * 0.6;
    if (L.land && L.sev) {   // yatay: sol sütunda, skorun altında (tahtanın ve düğmelerin üstüne binmez)
      Object.assign(rehberEl.style, { left: L.skor.x + 'px', top: Math.round(L.sev.y + L.sev.h + 12) + 'px', maxWidth: Math.round(L.skor.w) + 'px', transform: 'none' });
    } else {   // dikey: kutucukların altında; yer yoksa Türkçe kutusunun üstünde
      Object.assign(rehberEl.style, { left: '', transform: '', top: Math.round(alt + 70 > H ? L.in.y + 4 : alt) + 'px', maxWidth: Math.round(Math.min(W - 16, 460)) + 'px' });
    }
  }
  const R = G.R; if (G.state !== 'playing' || !R || !D || D.ilkCumle || !R.tahtaHazir || R.bitti || (typeof dzAcik !== 'undefined' && dzAcik) || tahtaMesgul()) return;
  if (R.diz && R.diz.faz === 'bonus') { rehberGoster('bonus'); return; }
  if (R.diz && dizTamamMi(R)) { rehberGoster('hazirim'); return; }
  if (R.tip === 'sav') { rehberGoster('sav'); return; }
  if (R.tip === 'tanis') { rehberGoster('tanis'); return; }
  if (R.tip === 'test') { rehberGoster('harf'); return; }
  if (R.tip === 'kur' && rehberGoster('kur')) return;
  if (R.diz && dizDolu(R) >= 2 && rehberGoster('geri')) return;
  if (sade) return;
  if (rehberGoster('gosterge')) return;
  if (G.bombs > 0 && rehberGoster('bomba')) return;
  if (G.jokers + G.slows > 0) rehberGoster('guc');
}
