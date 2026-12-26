# AR Fighter — App Store ve Google Play yayın rehberi

Bu klasör, `ar-dovus/` içindeki oyunu **iOS (App Store)** ve **Android (Google Play)** uygulamasına çeviren Capacitor projesidir. Oyunun kendisi tek yerde durur (`ar-dovus/index.html`); web sürümü ve uygulamalar aynı kodu kullanır.

```
ar-dovus/            oyun (web sürümü de buradan yayınlanır)
ar-fighter-app/
  capacitor.config.json   uygulama kimliği, açılış ekranı, durum çubuğu
  scripts/sync-web.mjs    oyunu www/ klasörüne kopyalar
  scripts/check-web.mjs   mağaza denetimi: dışarıdan kod yüklenmiyor mu, her dosya pakette mi
  assets/                 simge ve açılış ekranı kaynakları + Play mağaza görselleri
  tools/make_art.py       simge / açılış ekranı / Play görsellerini yeniden üretir
  android/                Android Studio projesi
  ios/                    Xcode projesi (Swift Package Manager; CocoaPods gerekmez)
.github/workflows/app-android.yml   Android derleme (APK + imzalı AAB)
.github/workflows/app-ios.yml       iOS derleme (simülatör denemesi ya da TestFlight yüklemesi)
```

Uygulama kimliği (bundle ID / package name): **`io.github.anilayaz3535.arfighter`**
Değiştirmek istersen ilk yüklemeden ÖNCE değiştir (sonradan değiştirilemez): `capacitor.config.json` → `appId`, `android/app/build.gradle` → `namespace` + `applicationId`, Xcode projesinde `PRODUCT_BUNDLE_IDENTIFIER`.

Sürüm: **1.0.0** (oyunda `APP_VERSION`, Android `versionName`, iOS `MARKETING_VERSION`). Her mağaza yüklemesinde yapı numarası artmalı: iş akışları bunu otomatik olarak çalıştırma numarasından alır.

---

## 1. Hesaplar (bir kez)

| | Apple App Store | Google Play |
|---|---|---|
| Hesap | Apple Developer Program, yıllık 99 USD — developer.apple.com/programs | Google Play Console, tek sefer 25 USD — play.google.com/console |
| Kimlik | Bireysel hesapta kimlik doğrulaması | Kimlik doğrulaması + yeni kişisel hesaplarda **en az 12 test kullanıcısıyla 14 gün kapalı test** zorunlu |
| Gerekli | App Store Connect'te uygulama kaydı | Play Console'da uygulama kaydı |

## 2. Android: imza anahtarı ve derleme

1. İmza anahtarını oluştur (bilgisayarında Java yüklüyse; şifreleri sakla, anahtar kaybolursa güncelleme yapılamaz — Play App Signing açık olduğu için Google'dan yükleme anahtarı sıfırlaması istenebilir):
   ```
   keytool -genkeypair -v -keystore arfighter-upload.jks -alias arfighter -keyalg RSA -keysize 2048 -validity 10000
   ```
2. GitHub deposu → Settings → Secrets and variables → Actions → **New repository secret**:
   - `ANDROID_KEYSTORE_BASE64` = `base64 -w0 arfighter-upload.jks` çıktısı (Mac'te `base64 -i arfighter-upload.jks`)
   - `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (= arfighter), `ANDROID_KEY_PASSWORD`
3. Actions → **Uygulama · Android** → Run workflow. Bitince "ar-fighter-android" dosyası iner: içinde deneme için `app-debug.apk` ve mağaza için `app-release.aab`.
4. Play Console → uygulaman → Test → Kapalı test → yeni sürüm → `app-release.aab` yükle.

Telefonda hemen denemek için: `app-debug.apk` dosyasını Android telefona at, "bilinmeyen kaynaklardan yükleme"ye izin ver, kur.

## 3. iOS: TestFlight ve App Store

Mac gerekmez; derleme GitHub'ın Mac sunucusunda yapılır.

1. App Store Connect → Apps → **+** → New App: platform iOS, ad "AR Fighter", dil Türkçe, bundle ID `io.github.anilayaz3535.arfighter` (önce developer.apple.com → Identifiers'da bu kimliği oluştur), SKU: `arfighter`.
2. App Store Connect → Users and Access → Integrations → **App Store Connect API** → anahtar oluştur (rol **Admin**: bulutta imza sertifikası oluşturabilmesi için). `.p8` dosyasını indir (bir kez inebilir).
3. GitHub sırları:
   - `APPSTORE_KEY_ID` (anahtar kimliği), `APPSTORE_ISSUER_ID` (sayfanın üstündeki Issuer ID)
   - `APPSTORE_KEY_P8_BASE64` = `base64 -i AuthKey_XXXX.p8`
   - `APPLE_TEAM_ID` (developer.apple.com → Membership → Team ID)
4. Actions → **Uygulama · iOS** → Run workflow. Sırlar yoksa yalnız simülatör derlemesi yapar (derlenebilirlik denemesi); sırlar varsa arşivleyip TestFlight'a yükler.
5. TestFlight'tan kendi iPhone'una kur, dene; sonra App Store Connect'te sürümü incelemeye gönder.

---

## 4. Mağaza sayfası metinleri

### Türkçe
- **Ad (30):** AR Fighter
- **Alt başlık (iOS, 30):** Odanda 3D dövüş arenası
- **Kısa açıklama (Play, 80):** Arenayı kendi zeminine kur, 16 dövüşçüden birini seç ve gerçek dünyada dövüş!
- **Açıklama:**
  AR Fighter, dövüş arenasını telefonunun kamerasıyla kendi zeminine kuran artırılmış gerçeklik dövüş oyunudur. Masanın, halının ya da bahçenin ortasında iki dövüşçü kapışır; etrafında yürüyerek dövüşü her açıdan izlersin.

  • 16 dövüşçü, 16 dövüş tarzı: Krav Maga, taekwondo, ninja ve samuray kılıçları, gladyatör ve şövalye kalkanı, büyücü asası, Muay Thai, kapoeyra, kung fu, aikido, MMA, karate, boks…
  • Her dövüşçünün kendi imza hareketi ve kombosu
  • YUMRUK, TEKME, SAVUNMA ve ÖZEL tuşlarıyla kolay kontrol, derin oynanış: zincir vuruşlar, aparkatla havaya kaldırma, kontra, mükemmel savunma, savunma kırma
  • Yapay zekaya karşı oyna: her rakip kendi tarzında dövüşür
  • Online bölümü: bilgisayar rakiplere karşı puan topla, sıralamada yüksel
  • Arkadaşınla oyna: aynı odada aynı arenada ya da uzaktan, oda koduyla
  • Reklam yok, hesap yok, veri toplanmaz

  Kamera görüntüsü yalnız arenayı yerleştirmek için cihazında işlenir; kaydedilmez, gönderilmez.
- **Anahtar kelimeler (iOS, 100):** dövüş,ar,artırılmış gerçeklik,karate,boks,ninja,samuray,kung fu,mma,tekken,fighting,3d
  (Not: başka oyunların adlarını anahtar kelimede kullanmak Apple kurallarına aykırı sayılabilir; "tekken"i çıkarmak daha güvenli.)
- **Kategori:** Oyunlar → Aksiyon (ikincil: Dövüş / Arcade)

### English
- **Name:** AR Fighter
- **Subtitle:** 3D fighting arena in your room
- **Short description:** Place the arena on your own floor, pick one of 16 fighters and battle in the real world!
- **Description:** AR Fighter is an augmented-reality fighting game that places a fighting arena on your real floor through your phone's camera. Two fighters clash on your table, rug or backyard while you walk around and watch from any angle. 16 fighters and styles (Krav Maga, taekwondo, ninja and samurai blades, gladiator and knight shields, wizard staff, Muay Thai, capoeira, kung fu, aikido, MMA, karate, boxing), signature special moves, simple PUNCH / KICK / GUARD / SPECIAL controls with deep combos, counters and perfect guards. Play the AI, climb the league against computer opponents, or fight a friend in the same room or remotely with a room code. No ads, no accounts, no data collection.

### Gizlilik politikası adresi
`https://anilayaz3535.github.io/zihin/ar-dovus/gizlilik.html` (oyunun Ayarlar ekranından da açılır)

### Destek adresi (zorunlu)
Bir iletişim e-postası ya da web sayfası gerekir. Kişisel e-postanı yazmak istemezsen yalnız bu iş için yeni bir adres aç.

---

## 5. Formlar

### Apple — App Privacy ("Gizlilik etiketi")
**Data Not Collected** (Veri toplanmıyor). Gerekçe: hesap, reklam, analiz yok; kamera cihazda işlenir; kayıtlar cihazda; arkadaş maçı doğrudan cihazdan cihaza, kişisel veri içermez.

### Apple — Yaş derecelendirmesi
- Cartoon or Fantasy Violence: **Infrequent/Mild** (Seyrek/hafif) → büyük olasılıkla **9+**
- Realistic violence, kan, korku, cinsellik, kumar, alkol vb.: **None**
- Unrestricted web access: **No** · User generated content: **No** (oyuncu adı yalnız kendi cihazında görünür)

### Apple — Export compliance (şifreleme)
Info.plist'te `ITSAppUsesNonExemptEncryption = NO` ayarlı: yalnız standart HTTPS / WebRTC şifrelemesi kullanılır, ek belge gerekmez.

### Google — Data safety
- Veri topluyor mu: **Hayır**. Veri paylaşıyor mu: **Hayır**.
- (Arkadaş maçında IP adresi bağlantı kurmak için eşleştirme sunucusundan geçer; bu, Google'ın tanımında "geçici, yalnız işlevi sağlamak için aktarım" olduğundan toplama sayılmaz.)
- Kullanıcı verilerini silme talebi: hesap olmadığından gerekmez; oyun içinde **VERİLERİ SİL** düğmesi var.

### Google — İçerik derecelendirmesi (IARC anketi)
Kategori: Oyun. Şiddet: **Evet, gerçekçi olmayan / çizgi film tarzı karakterler, kan yok**. Diğer her şey Hayır. Beklenen sonuç: PEGI 7 / ESRB Everyone 10+.

### Google — Hedef kitle
13 yaş ve üstü seçmen önerilir (13 yaş altı seçilirse "Aileler" politikası ve ek denetimler gelir).

### Google — Uygulama erişimi
"Tüm işlevler özel erişim gerektirmeden kullanılabilir."

### İnceleme notu (Apple "App Review Information" ve Play "uygulama erişimi" notu)
> AR Fighter places the fighting arena on a real floor using the camera. Point the phone at the floor, aim the crosshair and tap "BURAYA KUR" (place here). If camera access is denied the game still works with a non-camera background. "LİG MAÇI" (league) is against computer opponents. "ARKADAŞINLA OYNA" (play with a friend) needs two devices: one taps "ODA KUR" (create room), the other enters the room code. No login is required.

---

## 6. Ekran görüntüleri

`magaza-gorselleri/` klasöründe hazır:
- iPhone 6.9" (1320×2868) — App Store'un istediği zorunlu boyut
- Android telefon (1080×1920)
- Play öne çıkan görsel (1024×500) ve Play simgesi (512×512) `assets/` klasöründe

Bu görüntüler deneme ortamında sahte bir zemin görüntüsüyle alındı. Mümkünse kendi telefonunda gerçek zeminde dövüş sırasında ekran görüntüsü alıp bunların yerine koy; AR oyunlarında gerçek ortam görüntüsü mağazada çok daha çekici durur.

---

## 7. Otomatik testler (her derlemede)

- **Android** (`Uygulama · Android`): APK + AAB derlenir; paket denetimi (izinler, oyun dosyaları içeride mi); ardından **Android emülatöründe duman testi**: uygulama kurulur, açılır, oyunun menüye kadar yüklendiği ve JavaScript hatası olmadığı doğrulanır.
- **iOS** (`Uygulama · iOS`): simülatör için derlenir; ardından **iPhone simülatöründe duman testi** (aynı denetim). Sırlar eklenince bu adımların yerine TestFlight yüklemesi yapılır.
- Her ikisinden önce `scripts/check-web.mjs`: oyun dışarıdan kod yüklüyor mu, eksik dosya var mı.
- GitHub'ın Mac sunucuları bazen dolu olur ve iş "queued" bekler: iOS iş akışını çalıştırırken "Mac sunucusu" kutusuna `macos-15-intel` yaz.

## 8. Değişiklik sonrası iş akışı

Oyunda (`ar-dovus/`) değişiklik yaptıktan sonra:
```
cd ar-fighter-app
npm ci
npm run sync        # oyunu kopyalar, denetler, Android/iOS projelerine aktarır
```
Sonra GitHub Actions'tan iki iş akışını çalıştır ya da `app-v1.0.1` gibi bir etiket gönder (ikisi birden çalışır). Sürüm numarasını yükseltmeyi unutma: `ar-dovus/index.html` → `APP_VERSION`, `android/app/build.gradle` → `versionName`, Xcode → `MARKETING_VERSION`.

Yerel derleme: Node 24, Java 21 ve Android Studio (Android) / Xcode 26 (iOS, yalnız Mac).

## 9. Mağaza uyumluluğu için oyunda yapılanlar

- three.js ve PeerJS oyunun içine gömüldü (`ar-dovus/lib/`): uygulama internetsiz açılır, dışarıdan kod indirilmez (Apple 2.5.2).
- "ONLINE OYNA" bilgisayar rakiplere karşıydı ama gerçek oyuncu gibi görünüyordu: **LİG MAÇI** olarak dürüstçe etiketlendi (Apple 2.3.1, Google yanıltıcı davranış politikası). 20261226e: düğmenin adı istek üzerine **ONLINE** oldu; ekranda ve rakip kartında "bilgisayar" yazısı duruyor. Mağazaya göndermeden önce bu ad yeniden değerlendirilmeli.
- Gizlilik politikası sayfası (`ar-dovus/gizlilik.html`), Ayarlar'da **GİZLİLİK** ve **VERİLERİ SİL** düğmeleri, sürüm numarası.
- İzin açıklamaları: kamera ve hareket sensörü (iOS), kamera zorunlu değil (Android, kamerasız cihazlarda da kurulabilir).
- Yalnız dikey ekran, tam ekran, durum çubuğu gizli, dövüş sırasında ekran kararmaz.
- Uygulamaya özel: yerel titreşim motoru, Android geri tuşu (menüde geri, dövüşte duraklat, ana ekranda uygulamayı küçült), arka plana alınınca maç duraklar, kayıt hem web deposuna hem yerel depoya yazılır (iOS depoyu silerse kaybolmaz), WhatsApp daveti doğrudan WhatsApp'ı açar, davet linkleri web adresini gösterir (uygulamasız arkadaş da tarayıcıdan katılabilir).
- Eski cihaz denetimi: tarayıcı import map ya da WebGL 2 desteklemiyorsa açık bir mesaj gösterilir. iOS en düşük sürüm 16.4.
- Hata dayanıklılığı: yükleme hatasında **TEKRAR DENE** düğmesi, beklenmeyen hatalar test paneline yazılır, grafik bağlamı kaybolursa oyun kendini toparlar.
