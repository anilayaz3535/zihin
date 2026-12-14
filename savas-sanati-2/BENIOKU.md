# Savaş Sanatı: Saldır • Savun • Tuzak

1v1, en fazla 5 turluk sıra tabanlı akıl ve strateji oyunu. Her tur Saldır, Savun ya da Tuzak seçilir; Özel Koz ve Hamle Yasaklama maçta birer kez kullanılır.

Aç: https://anilayaz3535.github.io/zihin/savas-sanati/

Savaş arenasında tam boy savaşçı sprite’ları, rün platformları, HUD can barları ve hamle koreografisi bulunur.

Oyun tek bir `index.html` dosyasıdır: görseller (base64) ve PeerJS kütüphanesi (MIT) dosyanın içine gömülüdür. Yazı tipleri (Cinzel, Oswald, Onest; SIL Open Font License) `fonts/` klasöründe; `sw.js` oyunu çevrimdışı da açar.

App Store / Google Play paketi ve mağaza metinleri: `magaza/MAGAZA.md`.

## Modlar
- **Yapay zekaya karşı:** Kolay / Normal / Zor. Rakip her turun denge stratejisini hesaplar ve oyuncunun alışkanlıklarını (bu cihazda) öğrenir.
- **Arkadaşınla oyna (2 cihaz):** Oda kur → 4 haneli kod. Arkadaş kodu girer ya da `?room=1234` bağlantısına dokunur. Oda ekranında WhatsApp ile davet ve bağlantı kopyalama var; maç sonunda Rövanş.
  - Cihazlar PeerJS'in ücretsiz genel eşleştirme sunucusuyla (0.peerjs.com) birbirini bulur, sonra WebRTC ile doğrudan konuşur. Hesap ya da anahtar gerekmez.
  - Her iki cihaz aynı kural motorunu çalıştırır; ağdan yalnızca seçimler (yasak, hamle, koz) gider.
  - Bu modda yasaklar tur başındaki "yasak evresinde" iki oyuncu da karar verince birlikte açılır.
  - Bazı kurumsal/okul ağları ve nadiren mobil operatörler doğrudan bağlantıyı engelleyebilir; o durumda başka bir ağla (ör. Wi-Fi yerine mobil veri) denenmeli.

- **Lig (botlarla):** Bronz, Gümüş, Altın, Platin, Elmas, Efsane. Her sezon 10 oyuncu (sen + 9 bot), her rakiple 1 maç. Galibiyet +3, beraberlik 0, mağlubiyet −3 puan, Perfect +1. İlk 3 yükselir, son 3 düşer. Bot gücü lige göre artar (yapay zeka zorluğu buna göre seçilir). Maçı yarıda bırakmak ya da uygulamayı kapatmak mağlubiyet sayılır.
- **Maç geçmişi:** Arkadaş, lig ve yapay zeka maçları tur tur hamleleriyle kaydedilir (son 200 maç). Arkadaşlara karşı galibiyet/mağlubiyet özeti.

## Profesyonel özellikler (8.0)
- **Hamle süresi:** Lig 10 sn, arkadaş 15 sn; yapay zeka maçlarında Ayarlar'dan Kapalı / 15 / 10 / 5 sn. Süre dolarsa hamle rastgele seçilir; geçmişte saat simgesiyle görünür.
- **Hamle geçmişi paneli:** Arenada iki tarafın önceki tur hamleleri, rakibin bu maçtaki dağılımı ve aynı rakibe karşı önceki maçlardaki en sık hamlesi.
- **PERFECT:** Maçın bütün turlarını kazanınca ekranda PERFECT animasyonu, maç sonu kartında rozet.
- **Ayarlar:** Oyuncu adı (lig tablosunda ve arkadaş maçında görünür), ses, titreşim, hamle süresi, gizlilik politikası, verileri sıfırlama.
- **Arka plan müziği:** Web Audio ile oyunun içinde üretilir (ses dosyası yok). Menüde sakin bir tema, arenada davullu savaş teması (melodi Hicaz makamında); can 30'un altına düşünce ya da süre bitmek üzereyken davullar hızlanır. Maç sonunda zafer/yenilgi sesi için kısılır. Ayarlar'dan müzik açma/kapama ve seviye; hoparlör simgesi hepsini susturur.
- **Uygulama kabuğu:** Android geri tuşu desteği, PNG simgeler, dikey yön, çevrimdışı önbellek.

## Kurallar
- Saldır → Savun'u kırar: 25 · Savun → Tuzak'ı bozar: 20 · Tuzak → Saldır'ı yakalar: 40
- Saldır/Saldır: ikisine 20 · Savun/Savun ve Tuzak/Tuzak: 0
- Kızıl Pençe: kırılan savunmaya +10 (35) · Demir Kabuk: tuzak bozunca +15 can · Gölge Tilki: başarılı tuzak rakibin sonraki tur Saldır'ını kilitler
- Özel Koz: kazanılan tura +15
- Özel güçler (her oyuncuda, maçta 1 kez): Kilitle — takipte saldırırken basılır, rakip kaçamaz, 10 hasar kesin. Tur Uzat — 5. tur sonunda canca gerideysen (nakavt değilse) "1 Tur Uzat" düğmesi çıkar, basarsan maç 1 tur uzar.
- Takip saldırısı: turu kazanan saldırır, kaybeden savunur; ikisi de 3 sn içinde Zıpla ya da Eğil seçer. Aynı hareket: saldıran 10 hasar verir. Farklı hareket: savunan kaçar, kimse hasar almaz. Saldıran hiç hasar almaz.

Not: Tuzak hasarı ilk pakette 50 (2x) idi; Tuzak baskın kaldığı için 40'a indirildi.

## Geliştirici notu
Yerel test için kendi PeerJS sunucusu `?peer=127.0.0.1:9000` parametresiyle verilebilir.
Yayın notu: her güncellemede `index.html` içindeki `<meta name="oyun-surum">` değerini değiştir; açık olan eski kopyalar menüdeyken kendini yeniler.


7.7: Başarılı her saldırıda görünür pençe, ısırık ve kabuk darbesi efektleri zorunlu hale getirildi.


7.7: Sistem reduced-motion ayarı açık olsa bile savaşçıların nefes, ağırlık değiştirme ve savaş duruşu animasyonları aktif kalır.
7.8: Karakter görselleri baş, gövde, saldırı uzvu/pençe, çene ve kabuk katmanlarına ayrılarak doğal bekleme ve saldırı koreografisine bağlandı; imza saldırıları eklem hareketleriyle senkronlandı.

8.0: Lig (botlarla), hamle süresi, maç içi hamle geçmişi paneli, PERFECT, maç geçmişi, ayarlar, gizlilik politikası, çevrimdışı çalışma ve App Store / Google Play paketi (`magaza/`).
8.1: Arka plan müziği (menü ve savaş temaları, gerilim modu, ayarlardan seviye).
8.2: Müzik dövüş oyunu tarzına çevrildi: menüde 132 bpm synth/rock, savaşta 150 bpm distorsiyonlu gitar riffi, rock davul, lead melodi; can azalınca çift pedal ve crash.
8.3: Müzik bağımlılık yapan hareketli "hype" tarzına çevrildi: 140 bpm EDM, sidechain pompası, yankılı akılda kalan hook (Am-F-C-G), drop → ara → yükseliş (trampet rulosu + riser) → drop döngüsü; menüde 122 bpm groove.
8.3.1: Eski iPhone (iOS 14 ve altı) için CSS yedekleri (inset, dvh/svh). Site köküne 404 yönlendirmesi: sonuna ** ya da ) karışmış linkler de oyunu açar.
8.4: Hafif yükleme: resimler img/ klasörüne ayrıldı (sayfa 1,4 MB → 0,29 MB), açılışta sayfayı ikinci kez indiren eski sürüm kontrolü kaldırıldı, servis çalışanına 6 sn zaman aşımı eklendi. Bağlantı testi: /zihin/t.html
8.5: Yeni arka plan müziği "Serbest Düşüş": kullanıcının örnek şarkısının tempo/ton/doku analizine göre özgün beste — 118 bpm glitch-hop savaş teması (Fa minör, wobble bas, kayan lead, piyano arası, düşüş efekti), 100 bpm melodik menü.
8.5.1: Maç başında karakterlerin üst üste görünüp kayması düzeltildi (yerleşip resimleri hazır olunca yerinde belirirler; resimler açılışta önceden yüklenir). Wobble bas distorsiyondan çıkarıldı, sentez bas yumuşatıldı, alt bas azaltıldı (cızırtı giderildi).
8.6: Maç 5 tura çıktı (simülasyonla seçildi: beceri farkı 41→51 puan, nakavtla biten maç %9→%45). Eşitlik bozucu: canlar eşitse çok tur kazanan, o da eşitse son turu kazanan galip (beraberlik %3→%0,3). Yapay zekanın Yasakla/Koz zamanlaması 5 tura uyarlandı. Hamle tablosu 5 sütuna sığdırıldı, tur göstergeleri küçültüldü. Küçük ekranlarda (iPhone SE) tur sonu panelinin "sonraki tur" butonunu ekran dışına itmesi düzeltildi. Maç biterken çıkan yanlış "Dayan!" uyarısı kaldırıldı.
8.7: Takip saldırısı eklendi (her karakter için aynı, 10 hasar). Yapay zeka oyuncunun zıpla/eğil alışkanlığını öğrenir. Hamle tablosunda takip hareketleri küçük ok olarak görünür. Online modda da çalışır.
8.7.1: Çevrimdışı önbellek (service worker) kaldırıldı. Bazı iPhone'larda Safari'de boş beyaz sayfa açılmasına yol açıyordu. Yeni sw.js eski kaydı ve önbelleği kendi kendine siler.
8.7.2: Görseller küçültüldü (830 KB → 320 KB) ve dövüşçü görselleri öncelikli yükleniyor. Yavaş bağlantıda maç başında karakterlerin görünmemesi düzeltildi.
8.8: Özel güçler eklendi: Kilitle ve Tur Uzat. Maç başında seçim yok, ikisi de herkeste hazır. Yapay zeka Kilitle'yi nakavt edebileceği anda, son turda ya da maç sonuna doğru kullanır.
8.8.1: Yasakla düğmesine dokununca hemen üstünde Saldır/Savun/Tuzak seçenekleri açılıyor, seçince kapanıyor. Tur Uzat artık ekranda büyük bir düğmeyle soruluyor; güç simgelerinin yanında yazıları da görünüyor.
8.8.2: Karakter ve arena görsellerinin küçük ön izlemeleri sayfaya gömüldü. Yavaş bağlantıda karakterler anında görünür, net görseller inince kendiliğinden yerine geçer.
8.9: Arkadaşla oyna modunda Yasakla, lig ve yapay zeka maçlarındaki gibi düğme ile açılan menüden kullanılıyor; yasak rakip hamlesini seçmeden önce ulaşırsa geçerli, geç kalırsa hak geri verilir. Lig puanları: galibiyet +3, beraberlik 0, mağlubiyet −3 (Perfect +1).
8.9.1: Altın/gece temalı arayüz; Kızıl Pençe pençesi, Demir Kabuk’un zıplayıp kabuğuna çekilerek çarpması ve Gölge Tilki’nin ısırması belirgin imza animasyonlarıyla işlendi. Mobil savaş ekranında HUD sıkıştırıldı, hamle geçmişi savaşçıların ayak çizgisinin altına alındı ve büyük dokunma hedefleri korundu.
8.9.2: 8.9.1 arayüzü 8.8.2 kodunun üstüne kurulduğu için 8.9 özellikleri geri gitmişti; geri getirildi: arkadaş maçında Yasakla menüsü (yasak ağ üzerinden gönderilir, geç kalırsa hak iade edilir) ve lig puanı +3/0/−3. Yeni altın/gece arayüzü ve imza animasyonları korundu.
8.9.3: Arena kamerası. 8.9.1 arayüzü savaş ekranındaki arena görselini kapatmıştı, geri getirildi. Dikey telefonda kamera uzaklaşır: arenanın tamamı ve iki rün kaidesi kadrajda, savaşçılar kaidelerin üstünde ve kaide boyunda, hamle tablosu arenanın hemen altında.
8.9.4: Net arena. Arena görseli orijinal çözünürlüğüne (1344×756) döndü ve hafif keskinleştirildi; telefonda arenanın üstüne binen koyu katmanlar ve kenar karartması azaltıldı.
8.9.5: Yeni HD arena görselleri: yatay 1920×1080 (bilgisayar/yatay ekran) ve dikey 1189×2576 (telefon, img/arena-dikey.jpg). Telefonda bulanık dolgu kalktı, arena tüm ekranı kaplar; savaşçılar rün kaidelerinin üstünde. Yatay ekranda da kamera uzaklaştı: karakterler üst panel ile kaide arasına sığacak boyda. Menü arka planı telefonda dikey arenayı kullanır.
8.9.6: Uzak kamera. Telefonda arena yaklaşık %20 daha uzaktan gösterilir: savaşçılar ve rün kaideleri küçüldü, çevredeki orman daha çok görünür. Arenanın kenarları aynı görselin bulanık hâline yumuşakça karışır (kamera yakınlığı index.html içinde ZOOM ile ayarlanır).
