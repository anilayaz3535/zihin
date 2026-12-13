# Saldır • Savun • Tuzak

1v1, en fazla 3 turluk sıra tabanlı akıl ve strateji oyunu. Her tur Saldır, Savun ya da Tuzak seçilir; Özel Koz ve Hamle Yasaklama maçta birer kez kullanılır.

Aç: https://anilayaz3535.github.io/zihin/savas-sanati/

Savaş arenasında tam boy savaşçı sprite’ları, rün platformları, HUD can barları ve hamle koreografisi bulunur.

Oyun tek bir `index.html` dosyasıdır: görseller (base64) ve PeerJS kütüphanesi (MIT) dosyanın içine gömülüdür.

## Modlar
- **Yapay zekaya karşı:** Kolay / Normal / Zor. Rakip her turun denge stratejisini hesaplar ve oyuncunun alışkanlıklarını (bu cihazda) öğrenir.
- **Arkadaşınla oyna (2 cihaz):** Oda kur → 4 haneli kod. Arkadaş kodu girer ya da `?room=1234` bağlantısına dokunur. Oda ekranında WhatsApp ile davet ve bağlantı kopyalama var; maç sonunda Rövanş.
  - Cihazlar PeerJS'in ücretsiz genel eşleştirme sunucusuyla (0.peerjs.com) birbirini bulur, sonra WebRTC ile doğrudan konuşur. Hesap ya da anahtar gerekmez.
  - Her iki cihaz aynı kural motorunu çalıştırır; ağdan yalnızca seçimler (yasak, hamle, koz) gider.
  - Bu modda yasaklar tur başındaki "yasak evresinde" iki oyuncu da karar verince birlikte açılır.
  - Bazı kurumsal/okul ağları ve nadiren mobil operatörler doğrudan bağlantıyı engelleyebilir; o durumda başka bir ağla (ör. Wi-Fi yerine mobil veri) denenmeli.

## Kurallar
- Saldır → Savun'u kırar: 25 · Savun → Tuzak'ı bozar: 20 · Tuzak → Saldır'ı yakalar: 40
- Saldır/Saldır: ikisine 20 · Savun/Savun ve Tuzak/Tuzak: 0
- Kızıl Pençe: kırılan savunmaya +10 (35) · Demir Kabuk: tuzak bozunca +15 can · Gölge Tilki: başarılı tuzak rakibin sonraki tur Saldır'ını kilitler
- Özel Koz: kazanılan tura +15

Not: Tuzak hasarı ilk pakette 50 (2x) idi; Tuzak baskın kaldığı için 40'a indirildi.

## Geliştirici notu
Yerel test için kendi PeerJS sunucusu `?peer=127.0.0.1:9000` parametresiyle verilebilir.
Yayın notu: her güncellemede `index.html` içindeki `<meta name="oyun-surum">` değerini değiştir; açık olan eski kopyalar menüdeyken kendini yeniler.


7.7: Başarılı her saldırıda görünür pençe, ısırık ve kabuk darbesi efektleri zorunlu hale getirildi.


7.7: Sistem reduced-motion ayarı açık olsa bile savaşçıların nefes, ağırlık değiştirme ve savaş duruşu animasyonları aktif kalır.
7.8: Karakter görselleri baş, gövde, saldırı uzvu/pençe, çene ve kabuk katmanlarına ayrılarak doğal bekleme ve saldırı koreografisine bağlandı; imza saldırıları eklem hareketleriyle senkronlandı.
