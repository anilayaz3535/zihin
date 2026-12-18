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

- **Online Lig (10.0):** Rastgele gerçek bir oyuncuyla eşleşilir (sunucu yok: PeerJS üzerinde `sst-lig-v1-N` yuvaları; boş yuvayı alan bekler, dolu yuvada bekleyene bağlanılır). "Rakip aranıyor" ekranında iptal var; 6 sn içinde oyuncu çıkmazsa adında “Bot” yazan rakip gelir (10.9.1); bot maçı da aynı coin ve LP'yi verir, zorluğu ve silahı lige göre artar (`LIG_BOT`, `BOT_LIG`). Lig puanı (10.11): galibiyet +3, beraberlik +1, yenilgi −3. Bronz 0 · Gümüş 15 · Altın 36 · Platin 66 · Elmas 105 · Efsane 150. Eski bot ligindeki rütbe ve kariyer korunur, bot tablosu kaldırıldı.
  - **Coin:** başlangıç 150. Yalnızca online ligde: galibiyet +15, beraberlik 0, yenilgi −15 (0'ın altına inmez). Yapay zeka ve arkadaş maçlarında coin yok.
  - **Çıkan kaybeder:** maçtan çıkan (ya da sayfayı kapatıp yenileyen) −15, kalan +15. Bağlantı koparsa 30 sn yeniden bağlanma denenir (üstte geri sayım); dönmezse kopan taraf kaybeder (sunucu bağlantısı açık ve sayfası arka plana alınmamış taraf kazanır).
- **Mağaza (10.8):** On silah vardır; coinle alınır (10.11): Balta 30, Mızrak 45, Kılıç 75, Çift Uçlu Mızrak 90, Çekiç 120, Asa 150, Gürz 180, Zincirli Topuz, Ateş Topuzu ve Şimşek Çekici 225. Işıklı silahlar sade olanlardan güçlüdür. Sade: Balta +2, Mızrak +3. Işıklı: Kılıç +5, Çift Uçlu Mızrak +6, Savaş Çekici +7. En parlak: Kristal Asa +8, Kristal Gürz +9, Zincirli Topuz +10, Ateş Topuzu +10, Şimşek Çekici +10. Silah, kazandığın turda verdiğin hasarı artırır. Silahlar hesaba aittir, her karaktere ayrı kuşandırılır ve tüm modlarda geçerlidir. Yapay zeka zorluğa göre kuşanır (Normal: Balta +2, Zor: Çift Uçlu Mızrak +6). Arkadaş/online maçlarda donanım el sıkışmada değiş tokuş edilir; eski sürümle eşleşme reddedilir. 3B'de eşyalar `models/gear/` klasöründeki modellerden yüklenip karakterin kemiklerine takılır (silah sağ ele, miğfer başa, zırh göğse; pelerin dokusu kumaş simülasyonuyla sırttan sarkar). Her eşya ya kodla kurulan bir model (`models/gear/<id>.js`, ör. eski `balta.js`) ya da GLB dosyasıdır: `kilic.glb`, `balta.glb`, `cekic.glb`, `migfer.glb`, `zirh.glb`, `pelerin.png` (ya da `pelerin.glb`); eklenen her dosya `models/gear/liste.json` listesine yazılır. Model yoksa o eşya 3B'de gösterilmez; 2B'de karakterin altında rozet olarak görünür.
- **Maç geçmişi:** Arkadaş, lig ve yapay zeka maçları tur tur hamleleriyle kaydedilir (son 200 maç). Arkadaşlara karşı galibiyet/mağlubiyet özeti.

## Profesyonel özellikler (8.0)
- **Hamle süresi:** Lig 10 sn, arkadaş 15 sn; yapay zeka maçlarında Ayarlar'dan Kapalı / 15 / 10 / 5 sn. Süre dolarsa hamle rastgele seçilir; geçmişte saat simgesiyle görünür.
- **Hamle geçmişi paneli:** Arenada iki tarafın önceki tur hamleleri, rakibin bu maçtaki dağılımı ve aynı rakibe karşı önceki maçlardaki en sık hamlesi.
- **PERFECT:** Maçın bütün turlarını kazanınca ekranda PERFECT animasyonu, maç sonu kartında rozet.
- **Ayarlar:** Oyuncu adı (lig tablosunda ve arkadaş maçında görünür), ses, titreşim, hamle süresi, gizlilik politikası, verileri sıfırlama.
- **Arka plan müziği:** Web Audio ile oyunun içinde üretilir (ses dosyası yok). Menüde sakin bir tema, arenada davullu savaş teması (melodi Hicaz makamında); can 30'un altına düşünce ya da süre bitmek üzereyken davullar hızlanır. Maç sonunda zafer/yenilgi sesi için kısılır. Ayarlar'dan müzik açma/kapama ve seviye; hoparlör simgesi hepsini susturur.
- **Uygulama kabuğu:** Android geri tuşu desteği, PNG simgeler, dikey yön, çevrimdışı önbellek.

## Kurallar
- Saldır → Savun'u kırar: 25 · Savun → Tuzak'ı bozar: 20 · Tuzak → Saldır'ı yakalar: 25
- Beraberlik (Saldır/Saldır, Savun/Savun, Tuzak/Tuzak): kimse hasar almaz (9.9.1'den önce Saldır/Saldır ikisine 20'ydi)
- Kızıl Pençe: kırılan savunmaya +10 (35) · Demir Kabuk: tuzak bozunca +15 can · Gölge Tilki: başarılı tuzağa +10 (35)
- Özel saldırılar (9.7): Kızıl Pençe saldırıda kazanınca "Aslan Pençesi" (kükreme + 3 pençe kombosu + yere çakılma), Demir Kabuk savunmada kazanınca "Kabuk Fırtınası" (10x kombo: kabuk topu, rakibin içinde dönen kabuk matkabı, sekme darbesi, kabuk savuruşu, deprem çöküşü; ekranda HIT sayacı), Gölge Tilki tuzakta kazanınca "Gölge Isırığı" (3 ışınlanma kesiği + ısırık). Sadece görseldir; hasar kuralları değişmedi.
- Otomatik güncelleme (9.9.2): oyun açılınca ve uygulamaya dönülünce sitedeki sürümü kontrol eder; yeni sürüm varsa yalnız ana menüdeyken kendini yeniler (GitHub Pages sayfayı telefonda 10 dk önbellekte tutabildiği için).
- 3B görüntü kalitesi otomatik düşürülmez (9.7.1): yavaşlıkta kalite azaltılmaz, 3B kapatılmaz; WebGL bağlamı düşerse aynı kalitede yeniden kurulur.
- Kilitle gücü yalnız zıpla/eğil takibinde kullanılır; normal turda hamle kilitlenmez
- Özel Koz: kazanılan tura +15
- Özel güçler (her oyuncuda, maçta 1 kez): Kilitle — takipte saldırırken basılır, rakip kaçamaz, 10 hasar kesin. Tur Uzat — 5. tur sonunda canca gerideysen (nakavt değilse) "1 Tur Uzat" düğmesi çıkar, basarsan maç 1 tur uzar.
- Takip saldırısı: turu kazanan saldırır, kaybeden savunur; ikisi de 3 sn içinde Zıpla ya da Eğil seçer. Aynı hareket: saldıran 10 hasar verir. Farklı hareket: savunan kaçar, kimse hasar almaz. Saldıran hiç hasar almaz.

Not: Tuzak hasarı ilk pakette 50 (2x) idi; Tuzak baskın kaldığı için 40'a, 9.9'da karakter dengesi için 25'e indirildi. Artık üç uzman hamlesi de 35 fark açar: Kızıl Pençe Saldır 35 · Demir Kabuk Savun 20 + 15 can · Gölge Tilki Tuzak 35.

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


8.9.1: Altın/gece temalı arayüz; Kızıl Pençe pençesi, Demir Kabuk’un zıplayıp kabuğuna çekilerek çarpması ve Gölge Tilki’nin ısırması belirgin imza animasyonlarıyla işlendi. Mobil savaş ekranında HUD sıkıştırıldı, hamle geçmişi savaşçıların ayak çizgisinin altına alındı ve büyük dokunma hedefleri korundu. Oyun kuralları, yapay zekâ, lig ve çevrimiçi maç akışı değişmedi. 320×568 ve 390×844 mobil görünümler ile üç imza animasyonu tarayıcıda doğrulandı.

9.0: **Birleşik 3B arena.** İki ayrı port kanvası yerine `#stage` içinde tek, tam ekran, DPI duyarlı (`min(devicePixelRatio, 2)`) Three.js sahnesi (`savas-3d.js` 2.0).
- `img/arena-3d.jpg`, kamera ışınları üzerine kurulan derinlikli (2.5B) bir yüzeye projekte edilir: durağan kamerada CSS arka planıyla piksel piksel çakışır, kamera hareket edince orman derinliği paralaks verir. Kamera her yerleşim değişiminde sol (x = −1.15) ve sağ (x = +1.15) rün kaidelerini savaşçı noktalarına oturtacak şekilde yeniden çözülür.
- Yaklaşma, çarpışma, geri savrulma, ışınlanma, kabuk darbesi dünya koordinatlarında (X/Y/Z) yapılır; saldıran rakibin önüne (kameraya doğru) geçer. DOM portları yerinde kalır, CSS `translateX` yalnızca 2B yedekte kullanılır.
- Karaktere özel duruşlar (Kızıl Pençe: öne eğik, ritmik pençe; Demir Kabuk: içe dönük omuz, ağır nefes; Gölge Tilki: ayak ucunda sekme, yan eğik baş), kuyruk dalgası (modellerde kuyruk kemiği olmadığı için köşe gölgelendiricisinde), `guard`, `trapReady`, `stunned`, `victory`, `defeat`, anticipation (80–95 ms), gerçek hit-stop (3B saat donar), yaylı geri tepme.
- Kamera yönetmeni: nefes alan idle salınımı, aksiyon odağına dolly, darbe yönünde travma sarsıntısı.
- 3B VFX (havuzlu): GLSL pençe/hançer yayları ve el izleri, altıgen enerji kubbesi (dalga yayan), yükselen rün halkaları + ışık sütunu, gölge zincirleri, enerji küresi, şok halkaları, GPU kıvılcım/kor/duman, ateşböcekleri; Koz altın aurası, can azalınca kırmızı kontur nabzı.
- Seçici bloom (yalnızca VFX katmanı) + ACES Filmic. Kalite kendini ayarlar (DPR 2 → 1.5 → 1, bloom kapanır); çok yavaş cihazda, WebGL yoksa ya da bağlam kaybolursa `has-3d` kaldırılır ve 2B sprite görünümü aynen devam eder.
- `window.Savas3D.play(side, name, options)` geriye dönük uyumlu; yeni komutlar: `lunge`, `knockback`, `teleport`, `guard`, `stunned`, `victory`, `defeat`, `trapSnap`, `kozCharge`, `cameraFocus`, `vfx*`. Ek: `Savas3D.hitStop`, `shake`, `screenOf`, `burstPx`, `active`.
- Oyun kuralları, yapay zekâ, Lig, PeerJS çevrimiçi akış ve ses motoru değişmedi.

10.0.1: **Yeni kılıç.** Şövalye Kılıcı'nın 3B modeli kanatlı, rünlü kılıçla değişti (`models/gear/kilic.glb`).
- Orijinal model 1.980.866 üçgen / 67 MB'tı; oyun sürümü 9.000 üçgen / 0,85 MB. Oyma, çizik ve rün ayrıntıları kabartma dokusuna aktarıldı; rünler ve kristaller ışır.
- Kabza üç karakterin de avucuna oturur (`GEAR_FIT.kilic`: `len` boy, `grip` tutuş noktası, `hold` avuç içi kayması, `tilt` açı).
- Duruşlar kılıca göre ayarlandı: siperde bıçak yüzü kapatmaz, zaferde kılıç havaya kalkar, sersemleyince ucu düşer, hiçbir pozda zemine gömülmez.
- Vuruş izi boş elden değil bıçaktan çıkar; kılıç tutan yumruk vuruşta açılmaz.
- Kılıcın gücü (+2) ve oyun kuralları değişmedi. Eski kılıca dönmek için `models/gear/liste.json` içinde `kilic.glb` yerine `kilic.js` yaz.

10.0.2: **Gölge Tilki'nin kuyruğu düzeltildi.** Kuyruğun ucu modelde yanlışlıkla sol baldır kemiğine bağlıydı; bacak oynadıkça beyaz uç yere doğru uzuyordu. Artık kuyruğun tamamı bele bağlı, kökteki yumuşak geçiş korunuyor (`models/golge-tilki-animation-core-loopfix.glb`).
- `savas-3d.js` içindeki `ASSET_V` 2 oldu: telefonda kayıtlı eski modeller silinir, karakterler bir kez yeniden iner.

10.1: **Görselli mağaza, yeni balta ve çekiç.**
- Şövalye Baltası ve Şövalye Çekici'nin 3B modelleri eklendi (`models/gear/balta.glb`, `models/gear/cekic.glb`). Orijinalleri 64 MB'ın üzerindeydi; oyun sürümleri 10.000 ve 9.000 üçgen, ikisi de 1 MB'ın altında.
- Mağazada her silahın görseli var; silah seçilince karakter onu elinde tutarken görünür (`img/esya/`: `<silah>.webp` ve `<karakter>-<silah>.webp`).
- Mağazada yalnız kılıç, balta ve çekiç var. Pelerin, miğfer ve zırh kaldırıldı; eski kayıtlarda varsa yok sayılır, coin ve silahlar korunur.
- Mağaza ekranı artık aşağı kayar (önceden küçük ekranda alttaki eşyalara ulaşılamıyordu).
- `NET_V` 3 oldu: hasarlar iki tarafta aynı kalsın diye eski sürümle online eşleşme reddedilir.

10.2: **Şövalye Mızrağı** (+8) oyuna ve mağazaya eklendi (`models/gear/mizrak.glb`, 9.000 üçgen, 0,74 MB).
- Orijinal modelde bıçağın arkasında kalan katı kıvrım (ışık halkasının yanlış çevrilmiş hali) temizlendi.
- `NET_V` 4 oldu: mızrağı tanımayan eski sürümle online eşleşme reddedilir.
- Mağazada silahlar ikişerli dizilir; karakter ve silahlar aynı ekranda görünür.

10.3: **Çift Uçlu Mızrak** (+7) oyuna ve mağazaya eklendi (`models/gear/cift.glb`, 10.000 üçgen, 0,79 MB).
- Tam ortasından tutulur; vuruşta iki bıçaktan ayrı ayrı ışık izi çıkar (`GEAR_FIT.cift` içindeki `trail` ve `trail2`). Alt bıçak da zemine gömülmez (`butt`).
- Vuruş anında ara sıra görünen koyu kare düzeltildi: ışık izinin gölgelendiricisi kenarda tanımsız sayı üretiyordu.
- `NET_V` 5 oldu: çift uçlu mızrağı tanımayan eski sürümle online eşleşme reddedilir.

10.4: **Kristal Asa** (+9) oyuna ve mağazaya eklendi (`models/gear/asa.glb`, 10.000 üçgen, 0,71 MB).
- Kristal küre ve tahtadaki damarlar kendi ışığını verir (ışıma dokusu).
- Orijinal modelde kürenin önünden geçen katı mavi tel (ışık halkasının yanlış çevrilmiş hali) çıkarıldı.
- `NET_V` 6 oldu: asayı tanımayan eski sürümle online eşleşme reddedilir.

10.5: **Şimşek Çekici** (+10) oyuna ve mağazaya eklendi (`models/gear/simsek.glb`, 10.000 üçgen, 0,71 MB).
- Orijinal modelde tel gibi katı çıkan şimşekler çıkarıldı; yerine silahın üzerinde dolaşan canlı şimşekler geldi (`savas-3d.js` içinde `BOLTS` ve `boltStep`). Vuruşta ve zaferde güçlenir; cihazda "hareketi azalt" açıksa yavaşlar.
- Her iki çekicin sapı artık tam yumruğun ortasından geçer (`GEAR_FIT` içinde `axis`).
- `NET_V` 7 oldu: Şimşek Çekici'ni tanımayan eski sürümle online eşleşme reddedilir.

10.6: **Kristal Gürz** (+9) oyuna ve mağazaya eklendi (`models/gear/gurz.glb`, 10.000 üçgen, 0,76 MB); üzerinde mor enerji dolaşır (`BOLTS.gurz`).
- **Silah güçleri yeniden sıralandı:** ışıklılar sade olanlardan güçlü. Balta 4→2, Mızrak 8→3, Kılıç 2→5, Çift Uçlu Mızrak 7→6, Çekiç 6→7, Asa 9→8; Şimşek Çekici 10 kaldı.
- Yapay zekânın silah gücü değişmedi (Normal +2, Zor +6); yalnızca taşıdığı silah değişti.
- `NET_V` 8 oldu: eski sürümle online eşleşme reddedilir.

10.7: **Zincirli Topuz** (+10) oyuna ve mağazaya eklendi (`models/gear/topuz.glb`, 10.000 üçgen, 0,71 MB).
- Modelde iki parça vardır: `sap` ve `top`. Zincirin 6 halkası kodla kurulur (`flailLinkGeo`); zincir ve top her karede fizikle hesaplanır (`savas-3d.js` içinde `flailStep`).
- Top yerçekimiyle sallanır; zemine, iki karaktere ve rakibin topuna çarpar. Vuruşta geriden tepeye savrulup rakibin üstüne iner, zaferde başın üstünde döner. Beklerken geniş sallanır ve birkaç saniyede bir iki tur çevrilir; vuruştan sonra çabuk durulur.
- Ayarlar `FL` sabitinde: `n` halka sayısı, `p` halka aralığı, `R` top yarıçapı.
- `NET_V` 9 oldu: eski sürümle online eşleşme reddedilir.

10.8: **Ateş Topuzu** (+10) oyuna ve mağazaya eklendi (`models/gear/ates.glb`, 10.000 üçgen, 0,75 MB).
- Zincir ve top Zincirli Topuz ile aynı fiziği kullanır; görünüş farkı `FLAIL_STYLE` içindedir.
- Top yanar: alev ve kıvılcımlar `flailFire` ile üretilir, savruldukça arkada iz bırakır.
- **Eski hata düzeltildi:** `GPUParticles` kareleri kameraya ters çizildiği için vuruş kıvılcımları, korlar ve duman 10.0'dan beri görünmüyordu. Malzeme artık çift yüzlü (`side: THREE.DoubleSide`).
- `NET_V` 10 oldu: eski sürümle online eşleşme reddedilir.

10.9: **3B tapınak arenası, geniş dövüş mesafesi ve gövdeye inen darbeler.**
- Arena artık gerçek 3B model: `models/arena/arena.glb` (34.492 üçgen, 1,1 MB; orijinali 1,95 milyon üçgen). Karakterlere bağlı değildir, `W3.arenaGroup` içinde durur. Modelde zemin öne doğru 23,5° eğikti; `seatArenaPoint` açılışta bu eğimi alır ve zemini y = 0'a oturtur. Renk ve ışık (rün, ateş, fener) ayrı dokudadır.
- Kendi sürümünü koymak için: `gltf-transform optimize arena.glb models/arena/arena.glb --compress quantize --texture-compress webp --texture-size 2048 --simplify true`. `meshopt` ve `draco` kullanma (oyunda çözücüleri yok). Dosya değişince `savas-3d.js` içindeki `ASSET_V` değerini 1 artır.
- Model açılamazsa aynı arenanın düz görseli (`img/arena-tapinak.jpg`) kullanılır. Eski `img/arena-3d.jpg` artık kullanılmıyor.
- **Mesafe:** Karakterlerin ayakları kaidenin tam üstünde durur; telefonda ayak arası mesafe yaklaşık %35 açıldı. `CHAR_CONFIG` içindeki `front` / `back` payları ve `PAD` (vuruş ve çarpışma boşluğu) ayarlanabilir. Hamleler `nearDist` sınırından fazla yaklaşamaz.
- **Kamera:** Ayaklar ve silah uçları kadrajdan çıkacaksa kamera yakınlaşmayı azaltır ya da biraz geri çekilir (`frameLimit`).
- **Kontrast:** Uzak plan koyu ve hafif yumuşak; silah savrulurken sahne kısa süre kararır (`uDim`), savrulma izi ve siluetler öne çıkar.
- **Eski hata düzeltildi:** Vuruş anındaki kısa donmada poz açıları her karede üst üste biniyordu, karakterler ikiye katlanıyordu. Ayaklar da artık zemine gömülmez (`groundFeet`).
- Oyun kuralları, hasarlar ve `NET_V` (10) değişmedi: 10.8 ile online eşleşme sürer.
- **Gerçek temas (`Savas3D.strike`):** Saldıran geri yaylanıp öne hamle yapar; silah rakibin gövdesindeki noktaya nişan alır. Değdiği anda darbe efekti (`vfxContact`), uçan hasar sayısı, can barı (`hpHit`) ve savrulma birlikte başlar. Normal saldırı, tuzak, özel saldırılar ve zıpla/eğil takibi bu sistemi kullanır. Hamle mesafesi silahın boyuna göre hesaplanır.
- Saldır/Saldır beraberliğinde iki silah da zırha iner, hasar yoktur (kural aynı).

10.9.1: **Ligde hızlı rakip.** Arama en çok 6 sn (bir oyuncuya bağlanılıyorsa 9 sn) sürer, sonra bot rakiple maç başlar. Eşleşme sunucusuna ulaşılamasa da lig oynanır.

10.10: **Bot ligi, kaydet ve devam et, oyun içi ayarlar.**
- **Lig tablosu:** Online Lig açılınca ilk ekranda görünür. 6 ligin her birinde 9 bot var (`BOT_AD`, kayıt `sst-ligBot`); oyuncu kendi liginde 10. kişidir. Botlar oyuncu maç yaptıkça ve 45 dakikada bir maç yapar, LP'leri liglerinin sınırında kalır. Bot rakip tablodan, oyuncuya yakın sıralardan seçilir ve sonuç ona da işlenir. Tablo yalnızca bu cihazdadır.
- **Kayıt:** Yapay zeka ve bot lig maçları her tur başında ve tur sonunda kaydedilir (`sst-kayit-ai`, `sst-kayit-lig`), maç bitince silinir. Kayıtlı bot lig maçını bırakıp yeni rakip aramak mağlubiyet sayılır. Gerçek oyuncuyla oynanan maç kaydedilemez.
- **Oyun içi ayarlar:** Dişli düğmesi ses, müzik, titreşim ile Kaydet, Menüye dön ve Oyundan çık seçeneklerini açar. Tur oynanırken çıkılırsa tur bitince çıkılır. Tarayıcı sekmeyi kapatmaya izin vermezse kapanış ekranı gösterilir.

10.11: **Doğrudan 3B açılış, yeni lig puanı, coinle mağaza.**
- **Arena kapısı (`arenaGate`):** Maç, 3B sahne ekrana gelmeden başlamaz. O sırada yüzde gösteren yükleme ekranı durur, 2B figür görünmez ve hamle süresi işlemez. 8 sn'de gelmezse "Beklemeden 2B başla" çıkar; 2B başlayan maç sonuna kadar 2B kalır. 3B hiç açılamazsa 45 sn sonra (online maçta 20 sn) kendiliğinden 2B başlar.
- **Lig puanı ve coin ayrıldı:** Puan +3 / +1 / −3 yalnızca lig ve sıralama içindir. Coin +15 / 0 / −15 oyun parasıdır, mağazada harcanır. Eski lig puanları yeni ölçeğe çevrilir, oyuncunun ligi değişmez.
- Daha önce ücretsiz alınmış silahlar sahibinde kalır.

10.13: **Hücum / Savunma mağazası, Büyülü Göğüslük.** (10.12.x'e geri dönülmedi; bu sürüm 10.11 üzerine kuruldu.)
- Mağazada iki sekme var: **Hücum** (on silah, aynı anda tek silah) ve **Savunma** (zırh parçaları, hepsi birlikte giyilir). Savunma parçaları gönderildikçe `DEF_ORDER` ve `SLOTS` listelerine eklenir.
- **Büyülü Göğüslük** (−4, 120 coin): kaybettiğin turda aldığın hasarı azaltır, her vuruşta en az 5 hasar geçer. Yapay zeka Zor'da, lig botları üst liglerde giyer. `NET_V` 12.
- Model: `models/gear/zirh.glb` (orijinali 2.000.000 üçgen / 64 MB; oyun sürümü 17.761 üçgen / 1,6 MB, kaplama dikişleri korunarak sadeleştirildi; renk, kabartma ve rün ışığı dokuları 1024 px).
- **Giydirme (`armorFit`, `savas-3d.js`):** zırh kendi şeklini korur. Her karakterin bağlama pozundaki gövdesine ölçülür (omuz üstü, leğen hizası, omuz eklemleri arası genişlik, göğüs derinliği); gövdenin zırhı deldiği yerler yükseklik × açı dilimlerinde dışa itilir (zırhın kalınlığı korunur, en çok `maxPush`). Her köşe en yakın gövde köşelerinin yalnız gövde kemiklerine (kalça, bel, omurga, boyun, köprücük) giden ağırlıklarını alır: zırh omurgayla eğilir, kollar kol deliklerinden serbest çıkar. Demir Kabuk'ta sırt kabuktur: zırh omurganın önüne göre ölçülür, arka yarısı kabuğun içinde kalır (`GEAR_FIT.zirh.ch.dk.shell`).
- Ayarlar `GEAR_FIT.zirh`: `w` genişlik, `d` derinlik, `low` alt uç, `gap` gövde boşluğu, `glow` rün ışığı, `ch` karaktere özel.
- Geliştirici: `?geardbg` ile `W3.dbgCam = {side, az, el, dist, yf}` karakterin etrafında yörünge kamera açar (eşya oturtma kontrolü).

10.14: **Hızlı açılış, mağaza şimdilik ücretsiz.**
- Arena 3 Mbps telefon bağlantısında 20,5 sn yerine ~9,6 sn'de açılır; menüde birkaç saniye geçirildiyse ~2,4 sn (önceden 12,7 sn).
- Karakter modelleri yarı boyutta (1,46/1,16/1,26 MB → 0,70/0,54/0,63 MB): dokular WebP, köşe normalleri/UV/ağırlıklar nicemlendi (KHR_mesh_quantization), animasyonda enterpolasyonla aynı çıkan anahtarlar atıldı ve dönüşler 16 bit. Görünüm aynı.
- Arena 1,07 MB → 0,70 MB (34.492 → 18.999 üçgen; özgün köşeler, kaplama dikişleri ve sert kenarlar korunarak; doku WebP q72).
- Silah ve zırh modelleri WebP dokuyla ~%15–40 küçük; artık kalıcı önbellekte (ikinci açılıştan itibaren ağa gitmez). `GEAR_V`: models/gear içindeki bir dosya değişince artır. `ASSET_V` 3 (telefonlar yeni küçük modelleri bir kez indirir).
- Sürüm kontrolü sayfanın tamamını (464 KB) değil yalnız sürüm etiketine kadar olan ilk satırları indirir; açılışta 3B modellerle yarışmaz.
- 3B modülü 25 sn'de gelmezse yeniden denenir (önceden 8 sn: yavaş bağlantıda paralel indirmeler başlayıp açılışı uzatıyordu).
- Kuşanılan zırh ve Zor yapay zekanın zırhı menüdeyken önceden yüklenir.
- Mağaza: `MAGAZA_UCRETSIZ = true` iken tüm eşyalar ücretsiz, tek dokunuşla alınıp kuşanılır. Fiyatlar `GEAR` içinde saklı; bayrak `false` olunca coinle satış geri gelir.

10.15: **Zırhlı Kemer (savunma −2).**
- Plaka etekli, rünlü bel ve kalça zırhı. Model: `models/gear/bel.glb` (orijinali 1.968.285 üçgen / 61 MB → 13.999 üçgen / 770 KB; renk, kabartma, metal-pürüzlülük ve rün ışığı dokuları 1024 px WebP). Simge `img/esya/bel.webp`.
- Giydirme `armorFit` içinde `region: 'hips'`: üst kenar belin biraz üstünde (`up`), modelin en/boy oranı korunur (`aspect`), genişlik ve derinlik kalça + uyluk noktalarından ölçülür. Kemer kalça kemiklerine bağlıdır; etek ucu uyluk kemiklerinden `leg` (0,55) payı kadar ağırlık alır, kalanı leğene gider: bacak kalkınca etek açılır, uyluğa gömülmez, aşırı gerilmez. Kuyruk köşeleri ölçüme girmez (kuyruk eteğin altından çıkar).
- Mağaza Savunma sekmesinde Zırhlı Kemer ve Büyülü Göğüslük birlikte giyilir. Yapay zeka Zor'da ikisini de giyer; lig botları üst liglerde önce kemeri, sonra göğüslüğü giyer.

10.16: **Büyülü Çizme (savunma −2).** Savunma takımı tamam: çizme, kemer, göğüslük birlikte −8.
- Diz koruyuculu, yıldız amblemli, rünlü uzun çizme çifti. Model `models/gear/cizme.glb` (orijinali 1.973.688 üçgen / 62 MB → 16.000 üçgen / 817 KB; dokular 1024 px WebP). Simge `img/esya/cizme.webp`.
- Giydirme `bootGeometry` (`GEAR_FIT.cizme`, `region: 'legs'`): iki çizme ayrılır (glTF +X sol bacak), her biri kendi bacağına ölçülür: taban ayağın en altına, üst kenar dizin üstüne (`top`), genişlik baldıra (`w`), boy ayak uzunluğuna (`d`). Bacak, kendi ekseni etrafında dilim dilim dışa itilir; deri ağırlıkları yalnız o bacağın uyluk/baldır/ayak kemiklerinden: dizlik uyluğu, inik baldırı, ayakkabı ayağı izler.
- Demir Kabuk'un bacakları kısa: çizme kalçaya yakın uzar ve biraz incelir (`ch.dk: { top: 0.85, w: 1.15 }`), dizlik dize oturur.
- Zor yapay zeka üç zırhı da giyer; lig botları üst liglerde sırayla çizme, kemer, göğüslük giyer.

10.17: **Büyülü Omuzluk (savunma −2).** Savunma takımı: çizme, kemer, omuzluk, göğüslük birlikte −10.
- Yıldız amblemli, katmanlı plakalı, rünleri parlayan çift omuz zırhı. Model `models/gear/omuz.glb` (orijinali 1.987.245 üçgen / 62 MB → 14.000 üçgen / 912 KB). Simge `img/esya/omuz.webp` modelden çizildi (512 px, saydam).
- Giydirme `pauldronGeometry` (`GEAR_FIT.omuz`, `region: 'shoulders'`): iki omuzluk ayrılır (glTF +X sol omuz). Her biri kol aşağıdayken nasıl duracaksa öyle kurulur (kayış sütunu omuz ekleminin altında, eklem kubbenin `jy` yüksekliğinde, boyu iki üst kolun ortalama uzunluğunun `size` katı), sonra bağlama pozundaki kol yönüne döndürülür. Şekli bozulmasın diye bütün omuzluk sabit ağırlıkla bağlanır: `arm` (0,65) üst kol, kalanı köprücük. Kol/omuz köşeleri içeri girerse kol ekseni etrafında eşit oranda büyütülür (`maxK`).
- Zor yapay zeka tüm zırhları giyer; lig botları üst liglerde sırayla çizme, kemer, omuzluk, göğüslük giyer.

10.18: **Rünlü Pelerin (savunma −2).** Savunma takımı: çizme, kemer, omuzluk, pelerin, göğüslük birlikte −12.
- Pelerin mevcut kumaş simülasyonuyla giyilir (omuzlara iğneli, yürürken/rüzgârda dalgalanır, sırt kapsülüne çarpar, kaplumbağa yuvarlanınca toplanır). Öndeki zırhlar görünür kalır.
- Doku: gönderilen 63 MB'lık pelerin modelinin arka yüzü ışıksız ve saydam arka planla düz bir görüntüye çizildi (`models/gear/pelerin.webp`, 46 KB; başlık, rün şeritli omuz yakası ve etek deseni). Rün ışığı ayrı doku: `pelerin-isik.webp`. Saydam kenar `alphaTest` ile kesilir; pelerin kendi siluetiyle görünür. Simge `img/esya/pelerin.webp` modelden çizildi.
- `GEAR_FIT.pelerin.ch.dk`: Demir Kabuk'ta iğneler kabuğun tepesine taşınır (`up`, `bd`) ve kabuğun çevresine açılır (`rt`, `span`), sırt kapsülü kabuk genişliğinde (`rs`): pelerin kabuğun üstünden yere dökülür.
