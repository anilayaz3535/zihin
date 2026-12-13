# Savaş Sanatı — App Store ve Google Play paketi

Bu klasör oyunu (bir üst klasördeki `index.html`) [Capacitor 9](https://capacitorjs.com) ile Android ve iOS uygulamasına çevirir. Android ve iOS projeleri hazır; yön dikeye sabit, simgeler ve açılış ekranları üretilmiş durumda.

| Ayar | Değer |
|---|---|
| Uygulama kimliği (bundle id / package) | `io.github.anilayaz3535.savassanati` (istersen `capacitor.config.json`'da değiştir, sonra platformları yeniden ekle) |
| Uygulama adı | Savaş Sanatı |
| Sürüm | 8.0.0 |
| Yön | Yalnızca dikey |
| Simge kaynağı | `icon-1024.png`, `assets/` |

## 1. Hazırlık (bir kez)

Gerekenler: **Node.js 24+**, Android için **Android Studio**, iOS için **Mac + Xcode 26+** ve Apple Developer hesabı (yıllık 99 USD), Google Play Console hesabı (tek sefer 25 USD).

```bash
cd savas-sanati/magaza
npm install
```

## 2. Oyunu güncelledikten sonra

`index.html` her değiştiğinde:

```bash
npm run android   # dosyaları kopyalar, Android projesini eşitler, Android Studio'yu açar
npm run ios       # aynısı iOS / Xcode için (Mac'te)
```

Yalnızca kopyalamak için `npm run hazirla`, ardından `npx cap sync`. (`npx cap sync ios`, iOS projesinin `node_modules` içindeki Capacitor paketine bağlantısını da kurar; bu yüzden Xcode'u açmadan önce `npm install` ve `npm run ios` çalıştırılmalı.)

## 3. Google Play

1. Android Studio'da `android/` açılınca **Build → Generate Signed App Bundle** ile `.aab` üret. İmza anahtarını (keystore) güvenli bir yerde sakla; kaybedersen güncelleme yayınlayamazsın.
2. `android/app/build.gradle` içinde her yayında `versionCode`'u 1 artır, `versionName`'i güncelle.
3. Play Console → Uygulama oluştur → aşağıdaki metinleri ve görselleri gir → **Dahili test** ile başla, sonra **Üretim**.
4. Kişisel hesaplarda Google, üretime çıkmadan önce en az 12 test kullanıcısıyla 14 günlük kapalı test istiyor.

## 4. App Store

1. Xcode'da `ios/App/App.xcodeproj`'u aç (Swift Package Manager bağımlılıkları kendiliğinden iner).
2. **Signing & Capabilities**'de ekibini (Team) seç; bundle id App Store Connect'te açtığın uygulamayla aynı olmalı.
3. **Product → Archive → Distribute App → App Store Connect** ile yükle; TestFlight'ta dene, sonra incelemeye gönder.
4. `Info.plist`'e `ITSAppUsesNonExemptEncryption = false` (şifreleme beyanı) ve iPad için `UIRequiresFullScreen` eklendi.

## 5. Mağaza metinleri

**Ad:** Savaş Sanatı: Saldır Savun Tuzak  (30 karakter sınırı)

**Kısa açıklama (Play, 80 karakter):** Rakibini oku, doğru hamleyi seç! 1v1 akıl düellosu, ligler ve arkadaş maçları.

**Alt başlık (App Store, 30 karakter):** 1v1 akıl ve strateji düellosu

**Uzun açıklama:**

> Saldır Savun'u kırar, Savun Tuzak'ı bozar, Tuzak Saldır'ı yakalar. Ama rakibin ne seçecek?
>
> Savaş Sanatı, her turun bir akıl oyunu olduğu 1v1 strateji düellosu. Üç savaşçıdan birini seç, rakibinin hamlelerini analiz et ve doğru anda Özel Koz'unu ya da Hamle Yasaklama'yı kullan.
>
> • LİGLER: Bronzdan Efsane'ye 6 lig. Her sezon 9 maç; ilk 3 yükselir, son 3 düşer.
> • ARKADAŞINLA OYNA: 4 haneli oda kodu ya da WhatsApp davetiyle iki cihazda canlı düello. Bütün arkadaş maçların geçmişte saklanır.
> • HAMLE SÜRESİ: Her hamlede geri sayım. Düşünmek için az zamanın var!
> • RAKİP ANALİZİ: Maç boyunca iki tarafın tüm hamleleri ekranda; rakibin eğilimini oku.
> • PERFECT: Bütün turları kazan, hatasız zaferin tadını çıkar.
> • ÖĞRENEN YAPAY ZEKA: Rakip senin alışkanlıklarını öğrenir; aynı numara iki kez işlemez.
> • Üç karakter, üç oyun tarzı: Kızıl Pençe (Avcı), Demir Kabuk (Muhafız), Gölge Tilki (Kurnaz).
>
> Hesap gerekmez, reklam yok, veri toplanmaz.

**Anahtar kelimeler (App Store, 100 karakter):** strateji,düello,taş kağıt makas,akıl oyunu,1v1,arkadaş,lig,savaş,taktik,çok oyunculu

**Kategori:** Oyunlar → Strateji (ikincil: Masa / Kart)

**Gizlilik politikası adresi:** https://anilayaz3535.github.io/zihin/savas-sanati/gizlilik.html

**Destek adresi:** https://github.com/anilayaz3535/zihin/issues

## 6. Formlar için hazır cevaplar

- **Yaş derecelendirmesi:** Çizgi film / fantastik şiddet (hafif) → Play: PEGI 7 civarı; App Store: 9+.
- **Veri güvenliği (Play) / Gizlilik etiketleri (App Store):** Veri toplanmıyor, paylaşılmıyor. Takip yok. (Oyun verileri yalnızca cihazda; arkadaş maçında hamleler ve oyuncu adı doğrudan karşı cihaza gider, sunucuda saklanmaz.)
- **Reklam içeriyor mu:** Hayır. **Uygulama içi satın alma:** Hayır.
- **Hedef kitle:** 13+ öneririz (arkadaş maçı internet üzerinden bağlanıyor; çocuklara yönelik programlar ek şartlar getirir).

## 7. Ekran görüntüleri

Gerekli boyutlar: iPhone 6.9" (1320×2868), iPad 13" (2064×2752, iPad destekleniyorsa), Play için en az 2 telefon görüntüsü (1080×1920 önerilir) ve 1024×500 öne çıkan görsel.
Önerilen sahneler: ana menü, savaş anı (koreografi), PERFECT ekranı, lig tablosu, arkadaşla oyna oda ekranı, maç geçmişi.

## 8. İncelemeye göndermeden önce kontrol

- [ ] Bir lig sezonunu bitirip yükselme/düşme ekranını gör
- [ ] İki gerçek telefonla arkadaş maçı (Wi-Fi ve mobil veri)
- [ ] Android geri tuşu: menüde uygulamadan çıkar, maçta "çıkmak istiyor musun" sorar
- [ ] Uçak modunda yapay zeka ve lig maçı açılıyor
- [ ] Ayarlar → Gizlilik politikası açılıyor
- [ ] Apple'ın 4.2 "web sitesi sarmalayıcı" maddesine karşı: oyun tamamen çevrimdışı çalışıyor, yerel ilerleme ve lig sistemi var. İnceleme notuna bunu yaz.

Not: Arkadaşla oyna, PeerJS'in ücretsiz genel sunucusunu (0.peerjs.com) kullanıyor. Çok sayıda oyuncuya ulaşınca kendi PeerJS sunucunu kurman önerilir (oyun `?peer=host:port` ile test edilebilir, kodda `peerOpts()`).
