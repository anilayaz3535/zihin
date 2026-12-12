# Kör Nokta

Tek dokunuşla oynanan bir zamanlama oyunu. Top bir tur boyunca görünür, sonra kaybolur. Oyuncu içinden saymaya devam eder ve top yeşil kapıdan geçtiği anda dokunur. Dokununca top gerçek yerinde belirir ve sapma milisaniye olarak gösterilir ("3 ms geç").

Aç: https://anilayaz3535.github.io/zihin/kor-nokta/

## Oyuncuyu geri getiren şeyler
- **Milisaniye geri bildirimi:** "Bir daha denesem 0 ms yaparım" duygusu.
- **Kombo:** art arda 5 mükemmel vuruş 1 can geri verir.
- **Günlük meydan okuma:** herkes aynı 10 turu oynar, tek hak vardır. Sonuç Wordle gibi emoji karelerle paylaşılır (🟩🟨🟥) ve paylaşımda oyunun linki de gider. Bu, oyunun bedava yayılma yolu.
- **Toplar:** oyunda kazanılan altınla açılan top renkleri.

## Para kazanma
Kodda `Reklam` adında bir adaptör var. Üç reklam noktası hazır:
1. **Ödüllü reklam: devam et.** Oyun bitince reklam izleyen oyuncu 1 canla kaldığı yerden devam eder (her oyunda bir kez).
2. **Ödüllü reklam: altını 2 katına çıkar** ve mağazada **+40 altın**.
3. **Geçiş reklamı:** her 3 oyunda bir, "Tekrar"a basınca.

Sayfada reklam SDK'sı yoksa 3 saniyelik demo reklam ekranı gösterilir ve ödül verilir.

### Gelir yolları (kolaydan zora)
1. **CrazyGames / Poki:** oyunu bu sitelere gönder. Onlar reklamı satar, geliri seninle paylaşır. Kabul edilince `index.html` içine sitenin SDK satırını ekle; adaptör onu kendiliğinden tanır.
   - CrazyGames: `<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>`
   - Poki: `<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>`
2. **Mobil uygulama (Google Play / App Store):** Capacitor ile sarıp AdMob ödüllü reklamı bağla. Bir de "Reklamları kaldır" satın alımı ekle (uygulama içi satın alma).
3. **Kendi siten:** Google AdSense / AdSense for Games (H5 Games Ads).

Gelir garantisi yok. Gelir oyuncu sayısına bağlı, oyuncu sayısını da en çok günlük paylaşımlar büyütür.
