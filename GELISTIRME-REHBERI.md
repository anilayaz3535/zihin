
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
