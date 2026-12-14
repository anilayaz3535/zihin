# Savaş Sanatı — App Store ve Google Play paketi

Bu klasör oyunu (bir üst klasördeki `index.html`) [Capacitor 9](https://capacitorjs.com) ile Android ve iOS uygulamasına çevirir. Android ve iOS projeleri hazır; yön dikeye sabit, simgeler ve açılış ekranları üretilmiş durumda.

| Ayar | Değer |
|---|---|
| Uygulama kimliği (bundle id / package) | `io.github.anilayaz3535.savassanati` (yayın öncesi App Store Connect ve Play Console kimlikleriyle eşleştir) |
| Uygulama adı | Savaş Sanatı |
| Sürüm | 8.9.6 |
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
4. Yeni kişisel hesaplar ve belirli uygulamalar için test koşulları değişebilir; güncel şartları Play Console’da yayın tarihine yakın doğrula.

## 4. App Store

1. Xcode'da `ios/App/App.xcodeproj`'u aç (Swift Package Manager bağımlılıkları kendiliğinden iner).
2. **Signing & Capabilities**'de ekibini (Team) seç; bundle id App Store Connect'te açtığın uygulamayla aynı olmalı.
3. **Product → Archive → Distribute App → App Store Connect** ile yükle; TestFlight'ta dene, sonra incelemeye gönder.
4. Dışa aktarma/şifreleme beyanını gerçek ağ özelliklerine göre tamamla. Arkadaş maçında PeerJS/WebRTC kullanıldığı için “şifreleme yok” seçeneğini doğrulamadan işaretleme; iPad desteğini ayrıca cihazda dene.

## 5. Mağaza metinleri

**Mağaza adı:** Savaş Sanatı (App Store/Play Store alan sınırlarını yayın günü tekrar doğrula).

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
> Hesap ve reklam yok. Lig ilerlemesi, istatistikler ve maç geçmişi cihazda saklanır. Arkadaş maçında oyuncu adı, seçilen karakter ve hamleler iki cihaz arasında aktarılır; bağlantı kurulumu için gereken teknik veriler (ör. IP/bağlantı kimliği) PeerJS sinyalleşme hizmetine görünür.

**Anahtar kelimeler (App Store, 100 karakter):** strateji,düello,taş kağıt makas,akıl oyunu,1v1,arkadaş,lig,savaş,taktik,çok oyunculu

**Kategori:** Oyunlar → Strateji (ikincil: Masa / Kart)

**Gizlilik politikası adresi:** https://anilayaz3535.github.io/zihin/savas-sanati/gizlilik.html

**Destek adresi:** https://github.com/anilayaz3535/zihin/issues

## 6. Formlar için hazır cevaplar

- **Yaş derecelendirmesi:** İçerik çizgi film tarzı, hafif fantastik çatışma içerir ve çevrimiçi arkadaş maçı sunar. Derecelendirmeyi her mağazanın güncel içerik anketini doğru doldurarak belirle; PEGI/Apple tahminlerini kesin sonuç gibi kullanma.
- **Veri güvenliği / gizlilik etiketleri:** Hesap, reklam ve analiz yok; oyun ilerlemesi cihazda kalır. Bununla birlikte PeerJS’in `0.peerjs.com` sinyalleşme sunucusu teknik bağlantı verisini (IP/bağlantı kimliği) görebilir; oyuncu adı, karakter ve hamleler eşler arasında aktarılır. Mağaza formlarındaki “veri toplanmıyor/paylaşılmıyor” seçeneklerini SDK/ağ davranışını ve mağazanın güncel tanımlarını incelemeden işaretleme.
- **Reklam içeriyor mu:** Hayır. **Uygulama içi satın alma:** Hayır.
- **Hedef kitle:** Her mağazanın güncel yaş derecelendirme ve hedef kitle anketini uygulamanın içeriği ve çevrimiçi arkadaş maçı özelliğine göre doğru doldur; bu yönerge sabit bir yaş derecesi belirlemez.

## 7. Ekran görüntüleri

Görsel boyutları ve desteklenen cihaz şablonları mağazaya göre değişebilir. Son arayüzden ekran görüntülerini yayın tarihinde App Store Connect ve Play Console’un güncel ölçülerine göre üret; bu klasördeki önizlemeler görsel onay içindir, doğrudan mağaza görseli sayılmaz.
Önerilen sahneler: ana menü, savaş anı (koreografi), PERFECT ekranı, lig tablosu, arkadaşla oyna oda ekranı, maç geçmişi.

## 8. İncelemeye göndermeden önce kontrol

- [ ] Bir lig sezonunu bitirip yükselme/düşme ekranını gör
- [ ] İki gerçek telefonla arkadaş maçı (Wi-Fi ve mobil veri)
- [ ] Android geri tuşu: menüde uygulamadan çıkar, maçta "çıkmak istiyor musun" sorar
- [ ] Uçak modunda yapay zeka ve lig maçı açılıyor
- [ ] Küçük ve büyük iPhone/Android cihazlarında güvenli alan, dikey yön, metin ve dokunma hedefleri gerçek kurulumla deneniyor
- [ ] Google Play veri güvenliği ve App Store gizlilik/şifreleme anketleri kullanılan PeerJS/WebRTC davranışıyla tutarlı dolduruluyor
- [ ] Karakter görselleri, ikon, yazı tipleri ve müzik için dağıtım/telif kayıtları saklanıyor
- [ ] Son `.aab` ve iOS arşivi imzalı üretim derlemesinde test ediliyor; bu ZIP mağazaya gönderilmiş bir uygulama değildir.
- [ ] Ayarlar → Gizlilik politikası açılıyor
- [ ] Apple'ın 4.2 "web sitesi sarmalayıcı" maddesine karşı: oyun tamamen çevrimdışı çalışıyor, yerel ilerleme ve lig sistemi var. İnceleme notuna bunu yaz.

Not: Arkadaşla oyna, PeerJS'in ücretsiz genel sunucusunu (0.peerjs.com) kullanıyor. Çok sayıda oyuncuya ulaşınca kendi PeerJS sunucunu kurman önerilir (oyun `?peer=host:port` ile test edilebilir, kodda `peerOpts()`).
