
## Akış modu — akvaryum (akis.js)
- Ana menüde en üstte 🐠 AKIŞ. Bölüm = 5 kısa cümle, Kariyer'deki seviyeden; sürükleme yok, kelimelere sırayla dokunulur.
- Tahta akvaryum: kelimeler tropik balık (4 renk). Doğru kelimeye dokununca ona değen aynı renk tuzak/dolgu balıklar patlar (hava kabarcığına döner), boşluğa yukarıdan yenileri gelir; 3+ aynı renk değerse zincirleme patlar (×2, ×3…). 3. halkadan sonra gelen balıklar güvenli renkte (sonsuz zincir yok).
- Cümlenin gereken kelimeleri ASLA patlamaz (test: akis). Her 5 kombo → süper kabarcık (gökkuşağı hava kabarcığı): tüm tuzakları ve en kalabalık rengin dolgularını patlatır.
- Puan: doğru kelime 10×kombo, patlayan balık 5×zincir, cümle 50 (+25 hatasız). Yanlışta yalnız titreme. Uzun kelimeli cümlede tahta 4 sütun; yazı balığa sığana dek küçülür.
- XP/rozet/günlük hedef/etkinlik sayılır; Kariyer yıldızı ve kilitleri değişmez. İleride "Su Altı Krallığı" hikâyesi bu temaya bağlanabilir.

## Su altı teması (deniz.js) — 29 Kasım 2026
- Kullanıcının örnek videosuna göre yalnız görünüm değişti; oynanış aynı.
- Oyun ekranı: denizZemin (turkuaz deniz, ışık huzmeleri, kum, mercan resifi, yosun) + denizCanli (yüzen çizgili balıklar, rastgele sayı tüketmez).
- Karolar mücevher blok (core.js karoSprite, köşe yarıçapı m×0,24; renkler KARO_RENK: kırmızı, altın, yeşil, turkuaz, mor). Jöle yayı korunur.
- Sıvı slime (slimegl.js) ve slime topağı/ipliği/damlaları kapalı (kod duruyor). Patlama: suSicrat (su damlası, parıltı, kabarcık).
- Menüler/paneller: extra.css sonundaki SU ALTI bloğu (--deniz arka planı, turkuaz cam kart, altın kenar). Akış da aynı mücevher blokları kullanır.
- Test: deniz (eski sivi testinin yerine).

## Videodaki su altı görünümü (deniz-gorsel.js, deniz.js) — 29 Kasım 2026
- Görseller kullanıcının örnek videosundan: gorsel/deniz/{zemin,kabuk,altpanel}.webp (araclar/deniz-zemin.py, deniz-varlik.py) → build.sh araclar/deniz-gorsel.py ile parcalar/deniz-gorsel.js.
- Dikey ekran: Türkçe kutusu inci istiridyenin içinde (kabukGeo; yazı alanı istiridyenin %70 × %45'i), iki yanda "İNGİLİZCEYİ KEŞFET!" / "HİKÂYELER SENİ BEKLİYOR!" baloncukları.
- Alt panel (#pow .pw-sahne) videodaki görsel; üstünde canlı öğeler: bomba (küre, x/2 sayacı, dolum halkası), YAVAŞ ve JOKER (sabit iki düğme, sayı rozeti), BÖLÜM İLERLEMESİ, güç kazanınca "YENİ YETENEK AÇILDI!".
- Sol gösterge: altın çerçeveli tüp (hata), üstte cam küre, altta sayı (kalan süre). Karolar dikeyde yassı (ch ≤ cw×0,74).

## Balık tut ve akvaryum (balik.js) — 29 Kasım 2026
- Kazanılan her bölüm (Kariyer, kelime, Günün Görevi, Akış, Bölüm Yolu, sınav) 1 🎣 hakkı (en çok 9). Sonuç ekranında "BALIK TUT!", menüde 🐠 Akvaryum.
- Tamamen şans: nadirlik Yaygın 60 / Nadir 28 / Çok Nadir 10 / Efsanevi 2, sonra tür. 30 tür; boy: küçük 12, orta 10, büyük 8.
- Her boyun akvaryumu: Küçük baştan; Orta / Büyük o boydan ilk balıkla açılır. Balıklar kendi akvaryumunda yüzer (en çok 24 görünür).
- Yem = Günün Görevi (kayit.gorev.son). Görev sonucu: "🐟 Balıklara yem verildi!". 1 gün yemsiz "acıktı", 2 gün "çok aç", 3. günden sonra yemsiz her gün 1 balık kaybı (akvAclikIsle, günde bir kez). Sayım ilk balığın günüyle başlar.
- Test: akvaryum.
