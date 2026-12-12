# Bulut Fabrikası

Birleştirme ve boşta kazanma (merge + idle) oyunu. Bulutların üstünde sevimli hayvanlar yaşar. Aynı iki hayvanı sürükleyip üst üste bırakınca yeni bir hayvan çıkar (Civciv → Fare → Hamster → … → Ejderha, 20 hayvan). Hayvanlar saniyede altın yağdırır, altınla yeni hayvan alınır, her yeni hayvan kasabayı büyütür. Oyun kapalıyken de kazanç birikir (en çok 3 saat).

Aç: https://anilayaz3535.github.io/zihin/bulut-fabrikasi/

## Neden Kör Nokta'dan daha çok kazandırır
Gelir, oyuncunun **kendi isteğiyle** izlediği ödüllü reklamdan gelir ve bu oyunda her oturumda bunun birkaç fırsatı var:
- **2x kazanç · 3 dk:** üst üste izlenebilir, 30 dakikaya kadar birikir.
- **Çevrimdışı kazancı 3 katına çıkar:** oyuncu her dönüşünde sorulur.
- **Hediye kutusu, 3 tane al:** her 3 dakikada bir.

Ayrıca oyuncu kazanç birikmiş mi diye gün içinde defalarca geri gelir. Bu türün gelir modeli budur.

## Reklam bağlantısı
`index.html` içindeki `Reklam` adaptörü Poki ya da CrazyGames SDK'sı sayfada varsa onu kullanır. Yoksa 3 saniyelik demo ekranı gösterir.
- CrazyGames: `<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>`
- Poki: `<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>`

Mobil uygulama için: Capacitor ile sar, AdMob ödüllü reklamı bağla. "Reklamsız + kalıcı 2x" diye tek seferlik bir satın alım ekle.
