# AR Fighter · AR dövüş oyunu

Arka kamerayla oynanan AR 1v1 dövüş oyunu (iPhone Safari). Tek dosya: `index.html` (Three.js r180, CDN).

## Nasıl oynanır
1. Sayfayı HTTPS üzerinden aç, arka kamera iznini ver.
2. Ekrana bir kez dokun (iPhone'da eğim sensörü + ses izni bu dokunuşla açılır).
3. Telefonu düz bir zemine (parke, halı, mermer, beton, kaldırım, masa) eğik tut ve ~1 sn sabit bekle.
4. Zemin uygunsa ışık çemberi ve karakterler gelir; uygun değilse ekranda nedeni yazar.

Zemin kararı: telefon eğimi (zemine bakıyor mu), görüntünün alt-orta bölgesinin tek parça yüzey olması, ışık ve sabitlik.
(iPhone Safari, ARKit düzlem algılamasını web'e açmadığı için bu ölçümlerle karar verilir.)

## AR: arena gerçek yerinde sabit
Arena, ekranın ortasının biraz altındaki zemin noktasına çapalanır. Telefonu çevirdiğinde ya da yürüdüğünde gerçek yerinde kalır:
uzaklaşınca küçülür, yaklaşınca büyür, etrafında 360° dönünce arka tarafı görünür.
Telefonun yönü jiroskoptan, yeri ise zemindeki doku noktalarının optik akışından hesaplanır (Lucas-Kanade).
Arena kurulduğu yerden **asla başka bir yere taşınmaz**. Başka odaya yürürken ya da kamera zemini göremezken telefonun yeri ölçülemezse arena gizlenir, maç bekler ve ekranda "Arena kurduğun yerde duruyor · oraya dön ve zemine bak" yazar. Kurulduğu yere dönüp zemine baktığında arena, o çevreden kaydedilen görüntülerle eşleştirilerek kendi yerinde geri gelir. 7 metreden fazla uzaklaşınca da gizlenir.

Zemin sabitleme: telefonu yere doğru eğmen yeter, arena yaklaşık yarım saniyede kurulur ve maç başlar. Beklemek istemezsen ekrana dokun, hemen kurulur.
Kaydıysa ⚙ → **ARENAYI YENİDEN YERLEŞTİR** ile zemini yeniden tarayıp arenayı tekrar koyabilirsin.

## Menü
Oyun açılınca ana menü gelir:
- **Açılış:** oyun açılınca ilk ekran **KARAKTER SEÇ**'tir; karakterini seçip **SEÇ VE DEVAM ET**'e basınca ana menü gelir. Ana menüde de KARAKTER SEÇ en üsttedir.
- **YAPAY ZEKAYA KARŞI**: arkadaşla oynamadaki gibi yeşil nişangahı arenayı kurmak istediğin noktaya getirip **BURAYA KUR**'a bas; arena oraya kurulur ve maç başlar. Zemin hiçbir modda otomatik seçilmez, her oyun başında sen seçersin. Arenanın merkezi tam nişangahın ortasındaki noktaya kurulur (9 m'ye kadar uzaktaki bir nokta seçilebilir; nişangah zemine bakmıyorsa BURAYA KUR görünmez).
- **ARKADAŞINLA OYNA**: herkes arenayı kendi seçtiği zemine kurar ve dövüşü kendi zemininde görür (arkadaşın yanında da olabilir, uzakta da). Menüde yalnız **ODA KUR** vardır: basınca önce karakterini seçersin, sonra oda kurulur ve **WHATSAPP DAVET** / **LİNK PAYLAŞ** seçenekleri çıkar (kod yazma + KATIL satırı odayı kurunca kalkar). Odayı kuran zeminini seçince **HAZIR** yazar. Davet linkine tıklayan önce **ODAYA KATIL** ekranını görür (kod hazır yazılı gelir), **KATIL**'a basınca karakter seçimi açılır, **SEÇ VE ODAYA GİR** ile odaya girer, zeminini seçer, maç başlar. Oda henüz açılmadıysa (kuran WhatsApp'taysa) katılan ~40 sn boyunca kendiliğinden tekrar dener. WhatsApp'a geçip dönünce oda kendiliğinden yeniden dinlenir.
  - **KAÇ KİŞİ?** 2 KİŞİ (klasik 1'e 1, 3 raunt), **3 KİŞİ** (herkes herkese) ya da **4 KİŞİ · 2'YE 2** (MAVİ TAKIM – KIRMIZI TAKIM). Arena kişi sayısına göre kendiliğinden büyür (yarıçap 2,6 → 3,2 → 3,7; dövüşçüler aynı boyda kalır), 4 kişi rahat sığar.
  - **Karakter seçimi zorunlu:** odayı kuran ODA KUR'a basınca, katılan KATIL'a basınca karakter ekranı açılır; kart seçili gelmez, seçmeden devam edilemez (rastgele karakter yok). 4 kişide karakterden sonra takım seçilir; dolu takım (2/2) seçilemez.
  - Herkesin seçtiği karakter lobide önceden yüklenir, maç başında yükleme beklenmez (iki kişi aynı karakteri seçerse ikinci kopya da önceden yüklenir). Bağlantı yavaşsa eski kareler birikmez (gecikme büyümez). Uygulamayı kapatan oyuncu odadan düşer (en geç 20 sn).
  - Herkes zeminini seçince maç kendiliğinden başlar. Her dövüşçü en yakın rakibine döner; takım arkadaşına vurulmaz. Ayağının altındaki renkli halka takımını gösterir (seninki yanıp söner). Üstte solda sen, sağda karşındaki rakip; altında odadaki herkesin can çubuğu ve skor.
  - **Elenen yerde kalır** ve maçı izler (ekranda "ELENDİN · KİM KAZANACAK, İZLE"). Tek takım / tek kişi kalınca kazanan ilan edilir, ardından **PUAN TABLOSU** açılır. Süre biterse ayakta kalanların toplam canı fazla olan kazanır. Biri odadan çıkarsa kalanlar devam eder; tek taraf kalırsa ana menüye dönülür.
  - **Bağlantı kopması:** kimse hemen atılmaz. Kopan oyuncunun telefonu 45 sn boyunca odaya kendiliğinden yeniden bağlanmayı dener ("BAĞLANTI KOPTU · Yeniden bağlanılıyor…"); bu sırada maç durur ve herkes "BAĞLANTI BEKLENİYOR · AD" görür, oyuncu dönünce "DEVAM!" ile kaldığı yerden sürer. 45 sn içinde dönmezse odadan çıkmış sayılır, kalanlar devam eder. Her saniye nabız mesajı gider (ekran kararsa da); oda sahibinden 8 sn ses gelmezse konuk kendisi yeniden bağlanır. Tuşlar saniyede ~30 kez gönderilir, kanal doluysa atlanır (basışlar kaybolmaz).
  - **İsim:** ARKADAŞINLA OYNA ekranında (ODA KUR / KATIL) ve linkle gelen ODAYA KATIL ekranında herkes adını yazar (en çok 12 harf, zorunlu; bir sonraki sefer için hatırlanır). İsimler dövüşte karakterlerin tepesinde (takım rengi çerçeveli), oda listesinde, "X KAZANDI / ELENDİ / AYRILDI" duyurularında ve puan tablosunda (altında karakter adı) yazar.
  - **Puan tablosu (2, 3 ve 4 kişilik arkadaş maçlarında):** maç bitince ekrana gelir. Sütunlar: GALİBİYET, MAĞLUBİYET, BERABERLİK (süre bitip eşit kalınırsa) ve PUAN (galibiyet 3, beraberlik 1, mağlubiyet 0). Sonuçlar oda boyunca birikir, en çok puanı olan en üstte. 4 kişilikte üstte takım skoru (MAVİ – KIRMIZI). Altında rekabet satırı çıkar ("LİDERE 3 PUAN UZAKTASIN", "LİDERLE EŞİTSİN · FARKI AÇ", "ZİRVEDESİN · YERİNİ KORU"). En altta **RÖVANŞ İSTE** düğmesi: basanların yanında HAZIR yazar, "RÖVANŞ: 2/3 HAZIR" sayacı görünür; odadaki herkes isteyince yeni maç başlar. Biri isteyince diğer herkesin ekranında "X RÖVANŞ İSTİYOR!" yazar ve RÖVANŞ İSTE düğmesi yanıp söner. Mesaj kaybolmasın diye tablo her saniye yeniden gönderilir, konuğun isteği ev sahibine ulaşana kadar tekrarlanır. Odadan çıkan sayılmaz.
- **ONLINE** (eski adı LİG MAÇI): bilgisayar rakiplere karşı sıralama ligi; ekranda bunu açıkça yazar. Oyuncu adını yaz, **ONLINE MAÇA BAŞLA**'ya bas: puanı sana yakın bir bilgisayar rakip seçilir (adı, karakteri, puanı görünür). Zemini kendin seçersin (nişangah + **BURAYA KUR**). Rakiplerin zorluğu puanlarına göre değişir. Kazanınca puan alırsın, kaybedince düşer (güçlü rakibi yenmek daha çok puan getirir). **PUAN TABLOSU** bilgisayar rakipler ve senin sıranla birlikte gösterilir (telefonda saklanır).
- **KARAKTER SEÇ**: IRON SOLDIER, RED, NİNJA, SAMURAY, GLADYATÖR, BÜYÜCÜ, ŞÖVALYE, MUAY THAI, KAPOEYRA, KUNG FU, AİKİDO, MMA, KARATE, GİNGA, NAK MUAY, BOKSÖR, SUMO, GÜREŞÇİ, MMA 2, AMERİKAN GÜREŞÇİ ya da KICKBOKSÖR; seçtiğini sen yönetirsin. Karakterler köşeye ya da renge bağlı değildir: **herkes 21 karakterin hepsini seçebilir**, arkadaş maçında iki oyuncu aynı karakteri de alabilir (ikinci model o zaman yüklenir). Sen / odayı kuran solda (mavi can barı), rakip / katılan sağda (kırmızı can barı) durur. Yapay zeka modunda rakip RED ya da IRON SOLDIER'dır; ligde rastgeledir. NİNJA sırtındaki iki katanayı çekip iki eliyle kullanır (kınlar sırtta kalır); tekme, kombo ve darbe alma hareketleri diğer karakterlerle aynıdır. YUMRUK zincirinde jab yerine **yatay kesme** (soldan sağa göğüs hizası), gövde yumruğu yerine **yukarıdan inen kesme** (iki kılıç baş üstünden, ağır) gelir; savunmadan karşı saldırı da hızlı yatay kesmedir. Kılıç yumruktan biraz uzun menzillidir. SAMURAY da belindeki iki kılıcı eline alır ve aynı kılıç hareketlerini kullanır (kınlar belde kalır). GLADYATÖR kalkanı sol kolunda taşır (savunmada kolla birlikte kalkar); YUMRUK zincirinde jab yerine **kılıçla hızlı saplama**, gövde yumruğu yerine **yukarıdan inen kesme** gelir. BÜYÜCÜ sırtındaki asayı sağ eline alır; jab yerine **yatay asa savuruşu**, gövde yumruğu yerine **yukarıdan asa darbesi** yapar. ÖZEL hareketi **mor ışındır**: asasını kaldırır, kristalden rakibe mor bir ışın uzanır (enerji topu gibi savunmayla karşılanabilir). ŞÖVALYE belindeki uzun kılıcı sağ eline, sırtındaki armalı kalkanı sol koluna alır; yumruk yerine geniş yatay ve yukarıdan inen kılıç savuruşları yapar. MUAY THAI Tay boksu hareketleriyle dövüşür: gövde yumruğu yerine **dirsek**, aparkat yerine rakibi havaya kaldıran **diz**, KOMBO'su (YUMRUK + TEKME) ise **klinç** (ensesinden tutup) **iki diz + dirsek**; ÖZEL hareketi **uçan diz**dir (sıçrayıp kollarını yukarıdan çekerek dizini rakibin göğsüne indirir). KAPOEYRA beklerken **ginga** ile sağa sola salınır; jab yerine **yarım ay** (meia lua, baş hizasında yay çizen tekme), gövde yumruğu yerine **armada** (dönerek tekme), aparkat yerine **pergel** (meia lua de compasso: eli yere koyup dönerek ters tekme) yapar; KOMBO'su yarım ay + pergeldir; ÖZEL hareketi **au**dur: yan perendeyle rakibe atılır (takla sırasında vurulamaz), inişte yarım ay tekmesi atar. KUNG FU silahsızdır; jab yerine **zincir yumruk** (merkez hattan art arda üç düz yumruk), gövde yumruğu yerine rakibi geri iten **avuç içi darbesi**, aparkat yerine **havada çift tekme** yapar. AİKİDO rakibin gücünü kullanır: KAPMA yerine **kote gaeshi** (bileği tutup çevirerek rakibi taklayla yere atar), KOMBO yerine **irimi nage** (rakibin yanına girip boynundan devirir; tutamazsa açıkta kalır), savunmadan karşı saldırı yerine **karşılama** (gelen vuruşu yakalayıp yere savurur). MMA'da gövde yumruğu yerine **superman yumruğu** (arka bacağı geri savurup sıçrayarak atılan uzun yumruk) gelir; KAPMA yerine **yere indirme** yapar: belden dalıp rakibi yere serer, üstüne çıkıp **yerde üç yumruk** atar. KARATE'de gövde yumruğu yerine **gyaku zuki** (kalçadan dönen ters yumruk), yan tekme yerine **mawashi geri** (yüksek dönen tekme), aparkat yerine **kiai'li bitirici** ("KİAİ!" bağırışıyla öne atılan güçlü yumruk, rakibi havaya kaldırır), TEKME yerine **mae geri** (ön tekme) gelir. Karakter seçiminde GERİ butonu en üsttedir ve kaydırırken hep görünür; liste ekrana sığmazsa parmakla kaydırılır. IRON SOLDIER Krav Maga ile dövüşür: gövde yumruğu yerine **çekiç yumruk** (yukarıdan inen), TEKME yerine **alçak ön tekme**, aparkat yerine **kafa atma**, KOMBO'su yumruk-yumruk-dirsek-diz serisidir. RED taekwondocudur: jab yerine ön bacakla hızlı **dollyo chagi**, gövde yumruğu yerine **yop chagi** (yan tekme), yan tekme yerine **balta tekmesi**, aparkat yerine **havada dönen tekme**, KOMBO'su art arda üç dönen tekmedir. GİNGA (kız) beklerken dans gibi **ginga** yapar; jab yerine **bênção** (itme tekmesi), gövde yumruğu yerine **martelo**, aparkat yerine **rasteira** (yerden süpürme), KOMBO'su bênção + martelo + rasteira. NAK MUAY (kız Muay Thai dövüşçüsü) MUAY THAI ile aynı tarzda dövüşür: dirsek, diz, klinç kombosu ve yüksek gardlı ritimli duruş. BOKSÖR'ün YUMRUK zinciri jab → düz sağ (cross) → aparkattır; TEKME tuşu tekme atar; KOMBO jab-jab-sağ-kroşe-aparkat; beklerken yüksek gardla parmak ucunda yaylanır. AİKİDO'nun YUMRUK zincirinde bıçak el darbeleri vardır (**shomen uchi** yukarıdan, **yokomen uchi** yandan); TEKME tuşu tekme atar. **ÖZEL butonu (50 enerji) her karakterde kendi tarzının imza hareketidir:** IRON SOLDIER **Retzev** (savuşturup avuç → alçak tekme → dirsek → diz), RED **uçan yan tekme** (twimyo yop chagi), NİNJA **gölge kesiği** (çömelip ileri fırlar, iki kılıçla X keser; atılırken vurulamaz), SAMURAY **iai** (alçak duruştan tek hamlede ileri atılıp kesik; atılırken vurulamaz), GLADYATÖR **kalkan hücumu** (kalkanla çarpıp kılıçla saplar), BÜYÜCÜ **mor ışın**, ŞÖVALYE **tepeden darbe** (sıçrayıp kılıcı yukarıdan indirir), MUAY THAI **uçan diz**, KAPOEYRA **au**, KUNG FU **bir inç yumruğu** (durup güç toplar, rakibi uzağa fırlatır), AİKİDO **kokyu nage** (kollarını daireyle kaldırıp rakibi havaya savurur), MMA **slam** (belden kaldırıp yere çarpar), KARATE **shuto uchi** (bıçak el), GİNGA **parafuso** (havada burgu tekmesi), NAK MUAY **uçan dirsek**, BOKSÖR **Dempsey roll** (sağa sola dalgalanarak kaçar — bu sırada vurulamaz — ardından art arda kroşeler). Hareketin adı ekranda yazar. Her karakterin bekleme duruşu kendi tarzındadır (taekwondo yaylanır, Muay Thai yüksek gard, kung fu açık avuç, aikido rahat hanmi, MMA alçak gard, karate kamae, kapoeyra ginga, boksör yüksek gard).
- **AYARLAR**: ses, titreşim, yapay zeka zorluğu, raunt süresi, arena boyutu, AR kamera açısı.
- **KAYDET**: karakter, ayarlar ve galibiyet/mağlubiyet sayıları telefonda saklanır (otomatik de kaydedilir).
- Maç içinde sağ üstteki dişli: **DEVAM ET**, **MAÇI YENİDEN BAŞLAT**, **ARENAYI YENİDEN YERLEŞTİR**, **İNCE AYAR** (arenayı döndür, ileri/geri, sağa/sola kaydır), **KAYDET**, **AYARLAR**, **OYUNDAN ÇIK** (ana menüye döner; arena bırakılır, oyuna tekrar girince zemin yeniden seçilir).

Çevrimiçi notlar: bağlantı WebRTC ile doğrudan telefondan telefona kurulur (eşleştirme için ücretsiz PeerJS sunucusu kullanılır). Bazı mobil operatör ağlarında doğrudan bağlantı kurulamayabilir; o durumda iki telefonu da Wi-Fi'ye bağlayın. iPhone'da titreşim iOS 18 ve sonrasında çalışır.

## Kontroller (Tekken tarzı)
| Tuş | Hareket |
|---|---|
| Yön kolu (her yön) | Ekranda o yöne yürü; kolu sonuna kadar itince **koş**. Ok işareti yoktur: ortadaki **topu parmağınla sürükle**; top parmağının altında gider, topun merkezden uzaklığı hızdır; kol hassastır: topu birkaç milimetre kaydırmak tam hızla yürütür, kenara yakın çekince koşar. Parmak halkanın dışına taşsa da kol çalışmaya devam eder. Vuruş bittikten sonra toparlanma beklenmez: kolu itince hemen yürür. Karakterler hep birbirine döner: rakibe doğru ileri, ters yön geri, yana basınca rakibin etrafında yay çizer |
| ZIPLA (yön kolunun altında, soldaki yeşil tuş) | Zıpla (yön koluyla birlikte o yöne zıplar; basılı tutunca art arda) |
| EĞİL (yön kolunun altında, sağdaki gri tuş) | Basılı tuttukça çömel (EĞİL + YUMRUK eğik vuruş, EĞİL + TEKME süpürme, EĞİL + SAVUNMA çömelerek savunma) |
| Aynı yöne çift dokunuş | Atılma: ileri dash, geri backdash, yana basınca yana adım (doğrusal vuruşlardan kaçar) |
| YUMRUK art arda (kırmızı tuş, eski YUMRUK) | 1-2-3 yumruk zinciri: jab → gövde yumruğu → aparkat (havaya kaldırır) |
| İleri + YUMRUK | Aparkat (havaya kaldırır, havadayken vurmaya devam edilebilir) |
| TEKME art arda (eski KOMBO tuşu) | 1-2-3 tekme zinciri: ön tekme → yüksek yan tekme → döner tekme |
| Geri + TEKME | Döner geri tekme (yere serer) |
| YUMRUK + TEKME birlikte | KOMBO (karakterin kombo serisi). İkisine aynı anda ya da çok kısa arayla basmak yeterli |
| EĞİL + YUMRUK / EĞİL + TEKME | Eğik vuruş / süpürme (alçak, yere düşürür) |
| Havada YUMRUK / TEKME / ikisi | Havada vuruş / uçan tekme / hava kombosu |
| SAVUNMA basılı | Blok: savunmadayken hiç can kaybedilmez (yumruk, tekme, alçak vuruş, özel hareket ve enerji topu dahil); mavi kıvılcım ve geri kayma olur. Savunmayı aşanlar: kapma/fırlatma hareketleri; **ayakta** savunma yapana **eğilip vurmak** (EĞİL + vuruş); **eğilerek** savunma yapana **zıplayıp vurmak** (ZIPLA + vuruş). Savunma kırılınca ekranda **SAVUNMA KIRILDI!** yazar |
| Vuruştan hemen önce SAVUNMA | **MÜKEMMEL SAVUNMA**: rakip daha çok geri savrulur, +10 enerji, hemen ardından gelen karşı yumruk daha çabuk çıkar |
| SAVUNMA + YUMRUK | Anında karşı yumruk (rakip boşa salladıysa KONTRA) |
| SAVUNMA + TEKME (yakında) | Kapıp havaya kaldırma ve yere çakma |
| ÖZEL | %50 enerjiyle enerji topu |
| KARAKTER DEĞİŞTİR (sağ üstte, hoparlör tuşunun altında) | Maç sürerken basılırsa onay sorulur: maçı bırakıp karakter değiştiren **maçı kaybeder** (yapay zekaya karşı mağlubiyet, online'da puan kaybı; arkadaş maçında rakibe "KAZANDIN" yazar). Maç bittiyse kayıpsız değiştirilir. Yapay zekaya karşı yeni karakterle yeni maç başlar (zemini yeniden seçersin); online'da yeni rakip aranır |

Vuruş hissiyatı:
- **Tuş tamponu:** hamle bitmeden basılan komut kaybolmaz.
- **Vuruş anları:** her hamlenin hazırlık, darbe ve toparlanma süresi vardır.
- **Hit-stop:** isabette yalnız iki dövüşçü 35–80 ms donar.
- **Sarsıntı ve geri itme:** ağır darbede ekran sarsılır ve rakip geri itilir.
- **Kontra:** rakip hazırlık ya da toparlanma anındayken vurursan ekstra hasar verirsin.
- **Takla (juggle):** havaya kalkan rakibe vurmaya devam edebilirsin.
- **Titreşim:** Android'de vuruşta titreşir; iPhone'da (iOS 18 ve sonrası) sistemin dokunsal geri bildirimi kullanılır: tuşa basınca hafif tık, ağır vuruşta ve K.O.'da daha güçlü. Eski iOS sürümlerinde titreşim yoktur.
- **Kombo sayacı:** art arda isabetlerde "N VURUŞ" ve toplam hasar yazar; seri uzadıkça yazı büyür ve turuncuya döner.
- **Nişan yardımı:** menzildeki rakibe vururken karakter hamlenin başında rakibe doğru döner (yana adım yine işe yarar).
- **Akıcılık önce:** vuruşta ekran sarsılmaz, yakınlaşmaz; hafif vuruş hiç durdurmaz, orta 1 kare, ağır bitiriş en çok 0,045 sn duraklar. Yalnız K.O.'da 0,45 sn'lik kısa ağır çekim vardır.
- **Yapay zeka tarzları:** her rakip kendi tarzıyla dövüşür (boksör baskı kurar, aikido bekleyip karşılar, şövalye ve gladyatör savunmacıdır, büyücü mesafe korur, Muay Thai/taekwondo/kapoeyra tekmeyi sever, MMA kapmayı sever). Maç tek taraflı giderse yapay zeka hafifçe uyum sağlar: gerideyken keskinleşir, çok öndeyken gevşer.

Görüntü:
- **Kenar ışığı:** kameranın karşısından gelen soğuk ışık karakterlerin hatlarını parlatır.
- **Temas gölgesi:** ayakların altında yumuşak gölge; zıplayınca küçülüp açılır.
- **Dinamik çözünürlük:** telefon rahat çalışıyorsa görüntü keskinleşir, kasarsa çözünürlük düşüp akıcılık korunur.
- **Karakter canlılığı:** raunt başında hazırlık hareketi, kazanan zafer duruşu (yumruk havada), süre bitiminde kaybeden yenilgi duruşu.

## Karakterler
- `fighter1.glb` = IRON SOLDIER (eski adı DENİZ; asker modeli, kendi iskeleti)
- `fighter2.glb` = RED (eski adı BATU; kırmızı dövüşçü, Mixamo iskeleti)
- `fighter15.glb` = NAK MUAY (gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti oturtuldu, görünüşü değişmedi)
- `fighter16.glb` = BOKSÖR (gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti oturtuldu, görünüşü değişmedi)
- `fighter17.glb` = SUMO (gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti oturtuldu, görünüşü değişmedi). Hareketleri: tsuppari (açık el), harite, oshi (iki elle itme), tsuppari serisi (KOMBO), uwatenage (KAPMA: kaldırıp atma), ÖZEL: TACHİAİ (shiko + göğüsle hücum); TEKME'de tekme atar
- `fighter18.glb` = GÜREŞÇİ (gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti oturtuldu, görünüşü değişmedi). Hareketleri: el ense, omuz, kafa kol (YUMRUK serisi), çelme → tekme → çelme (TEKME), KOMBO, KAPMA: DALIŞ (bacağa dalıp yere indirme), ÖZEL: SUPLEX (kaldırıp başın üstünden arkaya atma)
- `fighter19.glb` = MMA 2 (erkek MMA dövüşçüsü; gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti oturtuldu, görünüşü değişmedi). Hareketleri: jab → dirsek → aparkat (YUMRUK serisi), kalf tekmesi → tekme → UÇAN DİZ (TEKME serisi), EĞİL + TEKME: SÜPÜRME, KOMBO (jab, düz, dirsek, diz), KAPMA: yere indirme, ÖZEL: GROUND AND POUND (yere indirip 5 yumruk)
- `fighter20.glb` = AMERİKAN GÜREŞÇİ (pro wrestling; gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti oturtuldu, görünüşü değişmedi). Kendi duruşu var (dik gövde, kollar önde). Hareketleri: el ense → omuz → CLOTHESLINE (YUMRUK serisi, ileri + YUMRUK; koşarak kolla boyna çarpar, rakip yere düşer), tekme → tekme → DROPKICK (TEKME serisi, geri + TEKME; sıçrayıp iki ayakla göğse vurur, kendisi de sırtüstü düşüp kalkar: kaçırırsa savunmasız kalır), KOMBO, KAPMA: BODY SLAM (kaldırıp yere vurma), ÖZEL: BODY SLAM + ELBOW DROP (yere vurduktan sonra kalabalığa kolunu kaldırır, sıçrayıp dirseğiyle rakibin üstüne düşer). Hasar: clothesline 14, dropkick 16, body slam 18, özel 26.
- `fighter21.glb` = KICKBOKSÖR (iskelet IRON SOLDIER'dan oturtuldu, görünüşü değişmedi). Hareketleri: jab → düz → kroşe (YUMRUK serisi), low kick → gövdeye yan tekme → HEAD KICK (TEKME serisi, geri + TEKME; rakibi yere serer), KOMBO: jab-düz-kroşe-low kick, ÖZEL: KICKBOKS KOMBOSU (jab-düz-low kick-head kick, 33 hasar).
- `fighter14.glb` = GİNGA (gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti oturtuldu, görünüşü değişmedi)
- `fighter3.glb` = NİNJA (kendi iskeleti, sırtta iki katana)
- `fighter4.glb` = SAMURAY (kendi iskeleti, belde iki kılıç)
- `fighter13.glb` = KARATE (gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti oturtuldu, görünüşü değişmedi)
- `fighter12.glb` = MMA (gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti oturtuldu, görünüşü değişmedi)
- `fighter11.glb` = AİKİDO (gelen modelde iskelet yoktu: kolları aşağıda olduğu için aynı duruştaki NİNJA'nın iskeleti oturtuldu; elleri hakamaya değdiği için araç el çevresindeki kaynaşık yüzeyi ayırır, kol kalkınca etek uzamaz)
- `fighter10.glb` = KUNG FU (gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti `araclar/iskelet-uydur.py` ile oturtuldu, görünüşü değişmedi)
- `fighter9.glb` = KAPOEYRA (kendi iskeleti; silahsız, kapoeyra hareketleriyle dövüşür)
- `fighter8.glb` = MUAY THAI (gelen modelde iskelet yoktu: IRON SOLDIER'ın iskeleti `araclar/iskelet-uydur.py` ile oturtuldu; silahsız, dirsek/diz/klinç ile dövüşür)
- `fighter7.glb` = ŞÖVALYE (gelen modelde iskelet yoktu: GLADYATÖR'ün iskeleti `araclar/iskelet-uydur.py` ile şövalyenin bedenine oturtuldu, görünüşü değişmedi)
- `fighter6.glb` = BÜYÜCÜ (kendi iskeleti; sırttaki asa sağ ele alınır)
- `fighter5.glb` = GLADYATÖR (antik savaşçı, kendi iskeleti; sırttaki kalkan sol kola, belindeki kısa kılıç sağ ele alınır)
Oyun `scene.traverse()` ile Bone/Skeleton/SkinnedMesh bulur ve modelin kendi iskeletini kullanır;
GLB içinde klip varsa onları, yoksa aynı kemikler üzerinde prosedürel klipleri oynatır.
Debug paneli (dişli): kemik eşleştirmesi, klip etiketleri [GLB]/[PROSEDÜREL], önizleme, AI, hizala/ölçek.

## Yeni karaktere iskelet giydirme
Görünüşü korunacak iskeletsiz Tripo modeline, iskeletli bir GLB'nin iskeletini aktarır:

    python3 araclar/iskelet-aktar.py iskeletsiz.glb iskeletli.glb fighterX.glb

## Açılış hızı
- Açılışta yalnız dövüşecek iki karakter yüklenir; diğerleri kartı seçilince yüklenir.
- Karakter kartlarının resimleri `kartlar/` klasöründe hazır durur (açılışta model çizilmez).
- Ana renk dokusu 2048 px WebP, normal/pürüz 1024 px WebP'dir (asıl modellerden; dosyalar eskisinden küçük). Maçta olmayan karakterin dokusu ekran kartı belleğinden atılır (`trimTex`), sahaya çıkınca geri yüklenir. Işık `NeutralToneMapping` ile çizilir: cilt ve beyaz kumaş patlamaz.
- Kemik ağırlıkları gerçek oyun pozlarına göre onarılmıştır (gerilen kumaş/el ağı); yumruktaki parmak kıvrılması model başına `CURL` ile ayarlanır (eldiven kıvrılmaz).
- **Pil:** menü 4, duraklatma 10 kare/sn çizilir; 120 Hz ekranda oyun 60 karede kalır; telefon kıpırdamıyorken kamera görüntüsü saniyede ~10 kez işlenir; gölge haritası dövüşçülerin çevresine sıkıştırılmıştır (`fitShadow`). Çözünürlük maç ortasında yükselmez (`DynRes`).

## Müzik
- `muzik.m4a`: oyun müziği "Arena of the Unyielding" (gönderilen videonun sesi, 2 dk 53 sn, 136 vuruş/dk; sondaki sönme son ölçünün başından kesildi ki döngü ritmi bozmasın, yeniden sıkıştırılmadı). İlk dokunuşta başlar, döngüde çalar; sağ üstteki ses tuşu kapatınca müzik de susar.

## Karakter iskelet kontrolü
Her karede iskelet önce saf klip pozuna döndürülür, sonra ayak sabitleme (IK), kafa takibi ve gövde esnemesi uygulanır; böylece düzeltmeler üst üste binip bacak/ayak/kafa burkulmaz. Diz yalnız kendi menteşe ekseninde öne bükülür. Ayak sabitleme yalnız duruş, savunma, çömelme ve yürüyüşte çalışır; saldırı/darbe kliplerinde ayakları klip yönetir. Kafa rakibe en fazla 40° döner, rakip arkada kalınca (dönen tekmeler) zorla çevrilmez.

## Mobil uygulama (App Store / Google Play)
Oyunun iOS ve Android uygulaması `../ar-fighter-app/` klasöründedir (Capacitor). Yayın adımları, mağaza metinleri, gizlilik formları ve imza anahtarı kurulumu için: `ar-fighter-app/MAGAZA.md`.
- three.js ve PeerJS artık `lib/` klasöründen yüklenir (internetsiz açılış; mağazalar dışarıdan kod indirilmesine izin vermez).
- Gizlilik politikası: `gizlilik.html` (Ayarlar → GİZLİLİK). Ayarlar → VERİLERİ SİL tüm kayıtları siler.
- "ONLINE OYNA" bilgisayar rakiplere karşı olduğu için adı **LİG MAÇI** oldu; gerçek oyuncuyla oynamak ARKADAŞINLA OYNA'dadır.
- Uygulama içinde: yerel titreşim, Android geri tuşu, arka plana alınınca duraklatma, ekranın kararmaması, kalıcı kayıt.

## Tablet ve yan çevrilmiş ekran (ekran yönü)

Sanal kameranın yönü jiroskop ile ekranın dönüklüğünden hesaplanır. Tarayıcının bildirdiği ekran açısı bazı cihazlarda sensörle uyuşmuyordu (iPad, doğal yönü yatay Android tabletler, yön kilitli uygulama görünümü): arena 90° yana yatık görünüyor ya da tarama "Telefonu zemine doğru eğ" ekranında takılıyordu. Artık açı yerçekiminden doğrulanır (`ScreenRot`): ekranın üst kenarını gerçekten yukarı gösteren açı seçilir. Tarayıcı yanlış bildirse de, oyun sırasında ekran dönse de kendini düzeltir. "Zemine eğ" kontrolü de ekran yönünden bağımsızdır (`camTilt`). Yatay tablette ilk yakınlaştırma ekranın kısa kenarına göre yapılır.

Denenen durumlar (sensör taklidiyle, bilgisayarda): telefon dikey / iki yöne yatay, iPad dikey / ters / yatay, doğal yönü yatay Android tablet dikey / ters / yatay, tarayıcının yanlış açı bildirdiği 6 durum, farklı eğimler, oyun sırasında döndürme.

## 52 hareket

Her karakterin **52 farklı hareketi** vardır; aynı karakterde iki hareket aynı animasyonu kullanmaz. Oyunda **⚙ → HAREKETLER** o anki karakterin listesini tuşlarıyla gösterir. Tuş sayısı değişmedi: hareket, tuş + yön + duruma göre seçilir.

- **Seriler:** YUMRUK ×4, TEKME ×4, Y-T, Y-Y-T, T-Y, T-T-Y
- **Basılı tut:** YUMRUK ya da TEKME basılı tutulunca (0,33 sn) karakterin o tuşa özel hareketi gelir. Kısa dokunuş her zamanki gibi hemen çıkar; ikisine birden basmak kombodur. Enerji harcamaz, savunulabilir. Kodda `HOLDS` tablosu ve `takeHold()`.
- **Yön + tuş:** ileri / geri / yan + YUMRUK ya da TEKME; ileri / geri / EĞİL + ikisi birden
- **Duruma göre:** eğikken, eğilmeden kalkarken, havada (düz ya da ileri zıplarken), ileri / geri atılırken, yana adımda, koşarken, rakip yerdeyken, yerden kalkarken
- **Tutuşlar:** önden, eğik rakibe, arkadan · **Karşı saldırı:** savunduktan sonra GERİ + YUMRUK ya da TEKME
- **ÖZEL:** düz, ileri, geri, EĞİL (hepsi yarım enerji, savunmayı kırar)

**Karaktere özel hareketler:** her karakterin 17-23 hareketi yalnız kendisindedir (eğik, havada, atılarak, yerden kalkarken, yerdeki rakibe, karşı saldırı ve kombolar). Bunları `styleMoves(...)` karakterin kendi vuruş listesinden kurar (`s_` ile başlayan adlar). Tutuşlar ve temel vuruşların çoğu ortaktır.

Kodda: `SLOT_TR` tuşları, `POOL_*` ortak havuzu, `fillMoves(...)` karakterin kendi tarzını, `MOVE_TR` adları tutar. `m_` ile başlayan hareketler aynı vuruşun ters el / ters ayakla yapılanıdır. Yerdeki rakibe her düşüşte yalnız bir kez vurulabilir.

## Gerçek insan hareketi kayıtları

21 karakterin her birinde 7 animasyon gerçek insan hareketi kaydından gelir (`MC` ve `MCP`; duruş salınımı, yumruklar, tekmeler, yere düşme, yerden kalkma). Üç ayrı kalkış kaydı sağlı sollu dağıtılmıştır; havada savrulma elle yapılmıştır: `buildAir` vuruşun türüne göre 6 ayrı düşüş üretir (aparkat, güçlü tekme, orta tekme/dirsek, gövde, süpürme, havada yeniden vurulma), klip uçuş süresine yayılır. Ayakta darbe yeme (7 tepki) da elle yapılmıştır: `buildHits` açılışta her karakterin kendi duruşundan hesaplar, ağır karakterler daha az savrulur; süreler ve hasar değişmez. Bütün atışlar eşlidir ve her karakterin KAPMA'sı kendi tarzındadır (asker biçme, taekwondo topukla indirme, ninja süpürme, büyücü asayla kaldırma…): `buildPairs` atan ve atılan için aynı çizelgeden iki klip üretir, eller rakibi gerçekten kavrar (Motion 4c, `gripAt`), rakip atanın hareketine bağlı gider (`pairOf`, konukta `pairFollow`); tutma penceresi, çarpma anı, düşüş yeri ve hasar eski atışla aynıdır. Vuruş ağırlığı üç kademedir (0 hafif, 1 orta, 2 ağır; `tryHit` içinde `wt`): ses (`SFX.hit`), telefon titreşimi ve kısacık duraklama aynı kademeden gelir; ekran sarsılmaz. Ayakların zemine basması `ground()` ile sağlanır (gerçek taban noktaları `soleOf`). Ginga duran iki karakterin duruşu elle yapılmıştır. Vuruş zamanı, menzil ve hasar kayıttan etkilenmez: kayıt, hareketin eski süresine ve isabet anına oturtulur. Arşivde sumo, güreş, capoeira tutuşları ve kılıç vuruşu için uygun kayıt bulunmadığından bunlar elle yapılmış hâlleriyle durur.

Kaynak: Carnegie Mellon University hareket arşivi, ticari kullanım serbesttir. *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.*

## Karakter dengesi

Amaç: maçı karakter değil oyuncunun becerisi kazansın. Karakterlerin görünüşü ve hareket şekli aynı kaldı; yalnızca bazı hareketlerin hızı, hasarı ve menzili (`BUFF`) ve karakterin verdiği toplam hasar (`POW` çarpanı) ayarlandı; ikisi de `CHARS` listesinin hemen üstünde. Ayar, bilgisayara karşı bilgisayar 420 maçlık testle (her eşleşme iki köşeden) kontrol edildi: 50 hareketten sonra karakterlerin raunt kazanma oranı yaklaşık %46-57 aralığında.

Karaktere özel hareketlerden sonra `POW` yeniden ayarlandı: 840 maçta raunt kazanma oranı %42-56 (fark 14 puan; ayardan önce %38-61).

**Eğilip sürekli tekme açığı kapatıldı:** süpürmeler arasında kısa bekleme var ve bu sırada karakter yüksek vuruşa açık; arka arkaya süpürme rakibi yere sermez, daha az vurur ve daha yavaştır; bilgisayar eğik rakibe orta vuruş (aparkat, ön tekme) ve alçak savunmayla karşılık verir. Testte bu taktikle oynayan bot rauntların yalnızca %16'sını kazandı.

## Beceri hareketleri

- **CEZA:** Ağır bir vuruş savunulursa saldıran kısa süre açıkta kalır, yeni saldırı başlatamaz ve az geri sekar. Bu anda vuran fazla hasar verir (ekranda CEZA!).
- **KAPMADAN KURTULMA:** Kapıldığın anda (yaklaşık 0,4 saniye içinde) YUMRUK'a basarsan kurtulursun (KURTULDU!).
- **YANA KAÇIŞ:** Yön kolunu yana hızlıca iki kez itince yana adım atılır; ilk anlarında düz vuruşlar boşa gider (KAÇTI!). Döner tekme gibi geniş vuruşlar yine yakalar.

Bilgisayar rakip de bunları seviyesine göre kullanır.

## Aynı komboya basıp durma açığı kapatıldı (20261225z)
- Aynı seri komboyu 4,5 saniye içinde tekrarlayan oyuncunun hasarı her seferinde düşer (%70, %40).
- Bilgisayar tekrarlanan hamleyi okur ve seri komboyu son vuruşa kadar savunur (seviyeye göre). Testte en zor seviyeye karşı bu taktiğin galibiyeti %80'den %9'a indi.
- Yerdeki rakibe vuran dövüşçü göğsünün yanına geçer, gövdesinin içine girmez; yerdeki vuruşun menzili 1,9 K.

## Dörtlü tekme serisi (20261227f)

- TEKME serisinde (T T T T) 1.-3. tekme rakibi ayakta sersemletir, 4. tekme yere serer (`kSeri`). 21 karakterin hepsinde geçerli.
- Aynı hareketler tek başına (ör. GERİ + TEKME) eskisi gibi yere serer. Güreşçi'nin ilk TEKME'si (çelme) artık tek başına düşürmez; böylece T T Y ve T T T T tamamlanır.
- 3. tekmenin hasarı serideyken %25 azaltıldı; serinin toplam hasarı eski aralıkta kalır.
- Antrenmanda "T T T T" artık yakın mesafede çalışılır.
- Basılı tutma: oyun bir an takılırsa kısa dokunuş artık yüklenmiş harekete dönüşmez (`holdAcc`).

## Karakter özellikleri, kalan 14 karakter (20261227e)

- `TRAIT` artık 21 karakterin hepsinde var; etkisi görülünce ekranda kısa yazı çıkar (ör. KESTİ!, UZANDI!, SAĞLAM!, YAVAŞLATTI!).
- Kickboksör yumruktan tekmeye hızlı geçer · Muay Thai dirsek ve dizle savunmayı ezer · Nak Muay alçak tekmeyle yavaşlatır · Karate bekleyip sert vurur · Red tekmesi uzanır · Kung Fu zincir yumrukta hızlanır · Ginga uzun yana kaçar · MMA yerde sert vurur · MMA 2 üst üste vurdukça enerji toplar · Güreşçi'nin tutuşundan zor kurtulunur · Amerikan Güreşçi sert atar · Iron Soldier hamleyi keser · Samuray ıskayı cezalandırır · Şövalye'nin savunması geç kırılır.
- 14 imza hareket ÖZEL tuşunda (yön kolu boşta). Hepsi 1-2,2 m arasından yetişir.
- Nak Muay'ın ilk TEKME'si baldıra; Amerikan Güreşçi'de dropkick serinin 4. vuruşu oldu (eskiden 3. idi, 4. hiç çıkmıyordu). Diğer karakterlerin çoğunda 3. tekme değerse rakip düşer ve 4. basış yer tekmesi olur; 4. tekme 3. boşa gidince çıkar.
- Denge: hızlandırılmış maçlarla ölçüldü, 21 karakterin raunt kazanma oranı %46-57; son küçük ayar bundan sonra yapıldı.

## Karakter sesleri daha kısık (20261227d)

- Dövüşçü sesleri (nefes, inleme, bağırış, nakavt) yaklaşık %40 yüksekliğe indi. Seslerin kendisi, sıklığı ve darbe sesleri aynı (`SFX.voice`).

## Karakter özellikleri, ilk 7 karakter (20261227c)

- `TRAIT`: her zaman açık, küçük etkili tarz farkı. ⚙ → HAREKETLER ekranında yazar.
  Boksör geri çekilince ilk yumruğu sert · Sumo hafif vuruşta geri itilmez, yavaştır · Aikido karşı saldırısına rakibin gücünü ekler · Kapoeyra başı aşağıdayken yüksek vuruştan kaçar · Ninja hızlı atılır, biraz fazla hasar alır · Gladyatör yürürken kalkanı hafif vuruşu karşılar · Büyücü uzaktayken enerjisi yarıya kadar dolar.
- İmza hareketler (`signatures`): Dempsey roll daha uzun sıyrılır; tachiai ve kalkan hücumunu hafif vuruş durduramaz (`armor`); au yükseğe kaldırır; gölge kesiği rakibin arkasına geçer (`behind`). Boksör, Sumo, Aikido, Kapoeyra, Ninja ve Büyücü'nün kendilerine uymayan bazı hareketleri değişti.
- 20261227c: özellikler gerçek tuşlarla (kol sonuna kadar itili = koşu) denenip düzeltildi. Boksör geri yürüyünce de kurulur ve ilk yumruğu öne adım atar; Gladyatör koşarken ve ağır vuruşta da karşılar; Aikido savunduktan sonraki YUMRUK her zaman yetişen karşılamadır; Kapoeyra eğilen tekmelerin tamamında yüksek vuruştan kaçar (`ESQUIVA`); Büyücü 2 m'den uzakta dolar ve parlar; Ninja düşük kare hızında da doğru yöne keser; tachiai daha uzağa yetişir.
- Online: Ninja arkaya geçince konuk ekranında ayakları da onunla gelir.
- Denge: hızlandırılmış maçla ölçüldü; raunt kazanma oranları iki seviyenin ortalamasında yaklaşık %47-54.

## ONLINE adı (20261226e)

LİG MAÇI düğmesi ve ekranının adı ONLINE oldu. Çalışması aynı: rakipler bilgisayardır, ekranda bu yazar.

## Turnuva ve kariyer (20261226d)

- Ana menüde iki düğme: **TURNUVA** ve **KARİYER**. İkisi de bilgisayara karşıdır; arena, HUD ve dövüş tuşları aynıdır. Kod: `Chain`.
- **Turnuva (20261229q):** 21 karakterin hepsi. 7 kişilik 3 grup, oyuncuya 6 grup maçı; her grubun ilk ikisi ve en iyi iki üçüncü çeyrek finale çıkar, sonra yarı final ve final (en çok 9 maç). Sıra: galibiyet, raunt farkı, alınan raunt. Berabere biten maç tekrarlanır. Zorluk Ayarlar'daki seviyeden başlar, artar (`CUP_GRP`, `CUP_POW`). Diğer maçlar kurayla sonuçlanır. Eski sürümde başlamış 8 kişilik turnuva kaldığı yerden biter.
- **Kariyer:** her karakterin kendi kariyeri vardır; diğer 20 dövüşçü sırayla yenilir (`KAR_ORDER`), her 5 maçta bir güçlü rakip gelir (`KAR_BASE`, `KAR_BOSS`). Kaybeden aynı rakiple tekrar dener.
- İlerleme telefonda saklanır (`cup`, `cups`, `kar`); bozuk kayıt yok sayılır. Yarıda bırakılan maç baştan oynanır.

## Cila sürümü (20261226c)

- **Yapay zekâ:** seviye ayarları tek tabloda (`AI_P`). Sürekli savunan oyuncuyu kapma, süpürme ve özel vuruşla açar; özel vuruşu okuyup kaçar ya da hazırlığında bozar; savunulan seriyi keser; zıplayanı karşılar; arkası kapanınca yana çıkar; son saniyelerde cana göre bastırır ya da korunur. Hasar çarpanları değişmedi.
- **Efekt:** mükemmel savunma altın, kırılan savunma buz mavisi, kontra ve ceza kırmızı halka; ağır darbede darbe yönünde kıvılcım; K.O. için ayrı patlama. Ekran sarsıntısı ve ek donma bilerek yok.
- **Ses:** savunma kırılması ile kazanma ve kaybetme ayrı duyulur.
- **Menü:** yan tutulan telefonda iki sütun; düğmeler en az 38-42 piksel.
- **Sağlamlık:** kısa vuruş pencereleri düşük kare hızında atlanmaz; süreyle biten maçta "K.O.!" yerine "SÜRE DOLDU" yazar; halka ve parlamalar yeniden kullanılır.

## Daha çok gerçek hareket (20261226b)

En çok kullanılan yumruk ve tekmeler artık gerçek insan kaydından gelir: 332 yeni hareket klibi, 21 karakterin tamamında (karaktere göre 4 ile 35 arası). Düz, kroşe, aparkat, gövde yumruğu, overhand; ön, yan, savurma, alçak ve baldır tekmeleri ile bunlardan kurulan kombolar.

- Vuruşun değme anı, süresi, menzili ve hasarı aynı kaldı; yalnız görünüş değişti.
- Kayıtlar tekniğe göre ayrıldı; aynı teknik farklı karakterlerde farklı kayıtlardan gelir. Kılıçlı, kalkanlı ve asalı karakterler tekmede kendi gardını korur.
- Atışlar, dirsek, diz, kafa, kılıç ve kapoeyra dönüşleri için bu arşivde temiz kayıt yok; onlar eski hâliyle durur.
- Kareler yalnız karakter yüklenirken açılır; açılış süresi ve açılış belleği aynı kaldı, yüklenen her karakter yaklaşık 2 MB fazla bellek kullanır. Sayfa yaklaşık 0,65 MB büyüdü.
- Kaynak: Carnegie Mellon University hareket arşivi, ticari kullanım serbest (aşağıdaki kaynak satırı geçerlidir).

## Ayak, diz ve bilek düzeltmesi (20261226a)
- Tekme atan bacak artık kendi ekseninde yarım tur dönmez (`legTo` diz yönü); kıvrık bileğin ve geriye kırılmış görünen dizin nedeni buydu.
- Bilek insan sınırında kalır (`ankles`): basan ayakta topuk kalkar ya da topuğa basılır, havadaki ayak düzelir. Savurma tekmeleri (`SAVURMA`) ayağın üstüyle vurur.
- Süpürme ve çelme rakibin ayağına uzanır; tekme havadayken basan ayak yerinde kalır.
- Yere çöken diz ve yere vuran el zemine girmez (`kneel`).

## ZEMİN DEĞİŞTİR

Dövüş ekranının alt ortasında (eski enerji göstergesinin yeri) **ZEMİN DEĞİŞTİR** düğmesi var. Yanlış zemin seçildiyse oyundan çıkmadan zemin yeniden seçilir: nişan al → BURAYA KUR. Maç sıfırlanmaz, süre ve canlar kaldığı yerden sürer. Seçerken üstteki **VAZGEÇ** ile eski yere dönülür. Bilgisayara karşı oynarken bu sırada maç durur; arkadaşla oyunda maç herkes için bekler ve ekranda "ZEMİN SEÇİLİYOR · AD" yazar, bitince "DEVAM!".

## YUMRUK = el, TEKME = ayak
Her karakterde YUMRUK serisi (ve ileri + YUMRUK) yalnız el / dirsek vuruşudur; TEKME serisi (geri + TEKME, EĞİL + TEKME, havada TEKME dahil) yalnız ayak / diz vuruşudur. Karaktere özel tekmeler TEKME serisindedir: RED dollyo → balta tekmesi → dönen tekme; KAPOEYRA yarım ay → armada → pergel; GİNGA bênção → martelo → rasteira; KUNG FU 3. tekme çift tekme; MUAY THAI / NAK MUAY 3. tekme diz; MMA 2 kalf tekmesi → tekme → uçan diz. AİKİDO'nun el darbeleri (yokomen, shomen) YUMRUK serisindedir. BOKSÖR ve SUMO TEKME'ye basınca tekme atar.

## Hile / açık önlemleri
- SAVUNMA + YUMRUK karşı saldırısı yalnız bir darbeyi savunduktan hemen sonra (0,7 sn) çıkar; savunmayı basılı tutup YUMRUK'a art arda basmak artık bedava karşı saldırı vermez.
- Savunulan darbede kısa sarsıntı var: bu sürede saldırılamaz. Savunulan ya da boşa giden vuruş tam toparlanır (yalnız isabet eden vuruştan sonra hemen uzaklaşılabilir).
- Savunma dayanıklılığı: sürekli savunma aşınır, tükenince SAVUNMA KIRILDI olur; savunma bırakılınca dolar.
- Savunmaya art arda girip çıkmak MÜKEMMEL SAVUNMA vermez.
- Ardışık darbelerde sersemleme ve hasar azalır, 6. hamlede rakip yere düşer: tuşa art arda basarak sonsuz kilit kurulamaz. Yapay zekâ darbeden çıkınca saldırı sürüyorsa savunmaya geçer.

## Kamerasız oyna
Zemin seçme ekranında (ve kamera izni verilmediğinde çıkan uyarıda) **KAMERASIZ OYNA** düğmesi var.
Basınca kamera kapanır, arena koyu bir stüdyo zemininde ekranda kurulur; karakterler, tuşlar, puanlar aynıdır.
Yatarken, yolda, karanlıkta ya da kamera izni vermeden oynamak içindir. Varsayılan yine kameralı (AR) oyundur:
ana menüye dönünce ya da arena yeniden yerleştirilince kamera geri gelir. Çok oyunculu odalarda her oyuncu
kendisi seçebilir (aynı arenada ev sahibi kamerasızsa konuk arenayı kendi seçtiği yere kurar).

## Kötü zemin uyarısı
Arena, oyuncunun rahat oynayamayacağı bir yere kurulmaz. Ölçüt arenayı yere sabitleyen takip sisteminin kendisidir:
- zeminde tutunacak nokta azsa (düz, parlak, soluk ya da çok loş zemin) → "KÖTÜ ZEMİN: burası çok düz ya da parlak, arena kayar"
  ve desenli bir zemine (halı, parke, karo) nişan alma / ışığı açma önerisi;
- nişan alınan yer 3,3 m'den uzaksa → "KÖTÜ ZEMİN: seçtiğin yer çok uzak" ve yakına indirme önerisi.
Uyarı sürerken BURAYA KUR çıkmaz, ekrana dokunmak da kurmaz; iyi bir yere çevrilince uyarı kalkar.
Takılıp kalınmasın diye uyarı 7 saniye sürerse küçük bir **YİNE DE BURAYA KUR** düğmesi çıkar; KAMERASIZ OYNA da her zaman seçilebilir.

## Kontrol yerleşimi (dikey ekranda başparmak rahatlığı)
- **Sol alt:** ayrı karolardan dört yön tuşu (▲ ▼ ◀ ▶; basılan karo küçülüp parlar, iki karonun arasına basınca çapraz gider).
- **Alt orta:** üst üste iki hap buton, üstte ZIPLA, altta EĞİL.
- **Sağ alt, yay düzeni (3 buton):** üstte YUMRUK, solda TEKME, altta ÖZEL. Ayrı SAVUNMA butonu yok (aşağıya bak).
- **Sağ üst:** ayarlar, ses ve **ZEMİN VEYA KARAKTER DEĞİŞTİR**. Basınca ayrı bir pencere açılır:
  ZEMİN DEĞİŞTİR / KARAKTER DEĞİŞTİR / VAZGEÇ. Karakter değiştirirken maç sürüyorsa "maçı kaybetmiş sayılırsın" uyarısı çıkar.
  Kamerasız oyunda pencerede yalnız KARAKTER DEĞİŞTİR görünür.
- **Yatay ekran:** tuşların ölçüsü ekranın kısa kenarına göre ayarlanır, yan çevrilince küçülmez. Yatayda sağ üst butonlar köşeye çıkar.

## Geri tuşuyla savunma
- Rakibin ters yönündeki yön karosu mavi **SAVUNMA / GERİ** karosu olur (kalkan simgeli). Oyuncu rakibin sağına geçince
  bu karo kendiliğinden sağa taşınır; üst üste dizildiklerinde yukarı / aşağı karo olur.
- Basılı tutunca karakter geri yürür. Rakip saldırırsa (vuruş, atılma, enerji topu) kendiliğinden gard alır, saldırı bitince geri yürümeye devam eder.
- **GERİ + EĞİL:** alçak savunma (süpürmelere karşı).
- **GERİ + TEKME (yakında):** kapma (eskiden SAVUNMA + TEKME). Uzaktayken GERİ + TEKME eskisi gibi dönen tekme.
- **Gard aldıktan hemen sonra GERİ + YUMRUK:** karşı saldırı (eskiden SAVUNMA + YUMRUK).
- Kendiliğinden gard "MÜKEMMEL SAVUNMA" sayılmaz (her saldırıda otomatik mükemmel savunma hile olurdu).
- Arkadaşla oynarken gard kararı maçı yöneten cihazda verilir; konuk da gecikmesiz gard alır.

## Lig maçı sonu
Lig maçı bitince TEKRAR OYNA'nın (aynı rakiple rövanş) altında **FARKLI RAKİP ARA** çıkar: arena yerinde kalır,
puanı sana yakın yeni bir lig rakibi aranır ve maç zemin yeniden seçilmeden başlar. Yapay zekaya karşı modda bu düğme görünmez.

## Savunma (Tekken tarzı)
GERİ ile savunma aşınmaz ve kırılmaz; savunmanın eskiden beri olan normal dayanıklılığı aynen durur.
Tekken 8'deki gibi yalnızca **ağır vuruşlar** savunulunca hasarlarının beşte biri geçer (çizik hasarı); bu hasar son canı almaz,
yani savunurken nakavt olunmaz. Hafif vuruşlar savunulunca can gitmez.
Lig: ligin üst yarısındaki (1400+ puan) rakipler en zor seviyede dövüşür.
- **ÖZEL vuruş savunmayı kırar:** yakın ÖZEL hareketler ve enerji topu savunulamaz (SAVUNMA KIRILDI! çıkar). ÖZEL 50 enerji
  ister, yani arka arkaya atılamaz; ondan kaçmak için yana kay, zıpla ya da geri atıl. Bilgisayar da ÖZEL vuruşu savunmak yerine kaçmaya çalışır.
- **Savunulan vuruştan sonra sıra savunana geçer:** savunulan her vuruştan sonra saldıran kısa süre (0,2 sn; mükemmel savunmada 0,4 sn)
  yeni vuruşa başlayamaz. YUMRUK'a art arda basarak rakibi sürekli savunmada tutmak (rakibin hiç karşılık verememesi) böylece biter.
  Bilgisayar bu anda karşı saldırı yapar (en zor seviyede daha sık).
- **En zor seviye:** bilgisayarın vuruşları %60 güçlüdür ve tepkisi daha hızlıdır (ligin üst yarısı da en zor seviyededir). Arkadaşla oyunda etkisi yoktur.

## Sürüm kontrolü (eski sürüm açılmasın)
Oyun açılırken `version.json` dosyasını önbelleksiz okur. Oradaki sürüm, sayfadaki `APP_VER`'den farklıysa
sayfayı bir kez `?v=YENİSÜRÜM` ile yeniden açar (aynı sürüm için tek deneme, sonsuz yenileme olmaz; oda linki gibi diğer parametreler korunur).
Oyuna geri dönüldüğünde de yalnızca ana menüdeyken kontrol eder; maç ya da oda bozulmaz. Uygulama (Capacitor) paketinde çalışmaz.
Ana menünün altında küçük harflerle "sürüm ..." yazar. **Her yayında** `index.html` içindeki `var V = '...'` ile `version.json` birlikte değiştirilmeli.

## Karakter dengesi (sıra savunana geçme ve ÖZEL kuralından sonra yeniden kuruldu)
Yalnızca karakterlerin hasar çarpanı (POW) değişti; hareketler, görünüş ve animasyonlar aynı.
Yöntem: bilgisayara karşı bilgisayar, aynı seviye, 21 karakter her ikili 8 maç (1680 maç), 6 tur ölçüm ve ayar.
Sonuç: raunt kazanma oranı en güçlü %55, en zayıf %44 (fark 11 puan; ilk ölçümde %37-67, fark 30 puandı).

## Akıcı animasyon (hareket kalitesi güncellemesi)
Vuruş zamanları, hasar ve kurallar değişmedi; yalnızca görüntü.
- **Ara pozlar akar:** `samplePose` pozlar arasında durmaz (hız sürekli eğri). Kalça önden gider; gövde, omuz, dirsek, bilek arkadan gelir (`LAG`). Vuruş anında gecikme sıfırdır.
- **Vuruşa gövdeyi katma (`bodyDrive`):** yumrukta omuz ve gövde hedefe döner, ağır vuruştan önce ters yöne kurulur, tekmede aynı taraftaki kol dengelenir.
- **Darbe tepkileri:** yön ve yüksekliğe göre `hit_head_l/r`, `hit_side_l/r`, `hit_low`, `hit_body`, `hit_reaction`; güçlü savrulmada `launch_tw` (dönerek uçma). 
- **Ayaklar:** `ground()` her karede gerçek taban noktalarını ölçer (`soleOf`), basan ayağı tam zemine oturtur, tabanı düzler, yetişmeyen arka ayağı parmak ucunda tutar ve ucu yere kilitler (kaymaz); bilerek kalkan tekme ayağına dokunmaz, yalnız zemine batmasını önler.
- **Tekme hedefleme:** yüksek tekme kafaya, orta tekme gövdeye yönelir (yumruklardaki gibi; isabet kuralı değişmez).
- **Karaktere özel:** herkes kendi duruşuyla yürür (`walk_*_<duruş>`) ve kendi zafer hareketini yapar (`vic_*`).

## Antrenman (YAPAY ZEKAYA KARŞI → ANTRENMAN)
- Süre, raunt ve K.O. yok; can, enerji ve savunma darbe serisi bitince dolar. Hiçbir istatistik yazılmaz.
- Üstteki kutu sıradaki hareketi ve tuşunu gösterir; yapılınca "TAMAM ✓" olur ve sonrakine geçer. ◀ ▶ gezinir, ✕ kutuyu kapatır.
- ⚙ → HAREKETLER listesinde bir harekete dokununca o hareket çalışılır. ⚙ → RAKİP NE YAPSIN: DURSUN / SAVUNSUN.
- Özel durum isteyen hareketlerde (karşı saldırı, yerden kalkış, eğik rakibe / arkadan tutuş, 4. tekme) rakip o durumu kendisi hazırlar.
- Tamamlanan hareketler karakter başına telefonda saklanır (`Save.data.train`); tekrar girince ilk tamamlanmamış hareketten sürer.
- Kod: `Train` (`game.mode === 'train'`), ipuçları `TRAIN_TIP`.

## Adım sistemi (kayma yok)
- `Motion.steps()`: yere basan ayak dünyaya kilitlidir (`ft.tip`), yalnız kaldırılıp adım atılarak yer değiştirir. Yürürken adım sıklığı ve boyu gövde hızından gelir; duruş, vuruş ve darbede ayak klipten uzaklaşınca küçük adımla yetişir.
- `Motion.rise()`: savrulma, zıplama, düşme ve kalkmada gövdenin gerçek deri noktaları ölçülür, zemine girmez.
- Zemin takibi sürerken (AR) menü ve duraklatmada çizim saniyede 30'un altına inmez.
- `WALK` tablosu: 21 karakterin her birine özel yürüyüş (adım sıklığı, ayak kalkışı, açıklık, ağırlık aktarma, kalça dönüşü, eğim, çömelme, parmak ucu, duruşta sekme). Yalnız görünüş; hareket hızı, menzil ve hasar ortaktır, değişmez.

## Açılış
- Karakter seçimi hazır kart resimleriyle hemen açılır; ilk iki dövüşçü arkada iner (`Opening`). Erken geçilirse yükleme ekranı bekletir. Davet linkinde dövüşçüler beklenir.
- `breathe()`: karakter kurulumu ~8 ms'lik dilimlere bölünür, ekran kilitlenmez. Müzik dövüşçülerden sonra iner.
- Davet linkinde KATIL ekranı da hemen açılır; bağlantı dövüşçüler hazır olunca kurulur (`joinRoom`).

## Vuruş hissi
- `sesler-insan.wav`: dövüşçü sesleri; darbe seslerinden sonra yüklenir. Hangi dövüşçünün hangi sesi kullandığı `index.html` içindeki `VOICE` tablosundadır (ses kümesi, perde, miğfer, sıklık). Ayarlar → Dövüşçü sesi ile kapanır.
- `diyar/`: AÇIK DÜNYALAR bölümü. `motor.js` dünyayı kurar ve kapatır, `diyarlar.js` diyarların içeriğidir (yeni diyar buraya eklenir, `index.html` içindeki `AD.ACIK` listesine numarası yazılır), `varlik.bin` ağaç/ot/taş varlıklarıdır (bir kısmı ez-tree, MIT: `diyar/LICENSE`). Yalnız diyara girilince iner; mühürler `Save.data.ad.m` içindedir.
- `sesler.wav`: gerçek kayıtların asıllarından kesilmiş dövüş sesleri (kaynak ve lisanslar: `sesler-kaynak.txt`). Kayıtlar kendi perdesindedir, efekt yoktur (oyun çalarken hafif oda yansıması ekler); en çok üç kayıt üst üste gelir. Üretici: `araclar/sesler_uret.py`; yazdırdığı tablo `SfxBank.TAB`'a konur. Dosya inmezse sesler cihazda hesaplanır (`SfxBank.make`).
- `hitMat()` malzemeyi seçer: yumruk, tekme (k), bıçak (b), zırh/kalkan (z), yere çakma (y).
- `Motion.tw`: isabette gövde ve kafa, darbenin geldiği yana göre burulur (yalnız görünüş).

## Yüz ifadeleri
- `FACE`: 16 karakterin yüz haritası (göz, kaş, ağız, çene yerleri). `Face` bunları ekran kartında oynatır; ağız içi ve dişler hesapla çizilir. `dense`: göz çevresinde ağı seyrek olan modelde o bölge yüklemede sıklaştırılır.
- Yüzü örtülü olanlarda yok: Iron Soldier, Ninja, Samuray, Gladyatör, Şövalye.

## Omuz kası (20261229u)
Modellerde kolun yönüne göre harmanlanan omuz şekilleri vardır (her yan için 6 morph; `mesh.extras.kas` ana kol dönüşleri). `LimbSkin.kasla` ağırlıkları her karede yazar. Kol kalkınca omuz ve koltuk altı hacmini korur. Üretim: `araclar/omuz-kasi/` (hacim.py çözer, uret.py modele gömer, sik.py 16 bite indirir).
