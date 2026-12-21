# AR Dövüş · DENİZ vs BATU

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
Kaydıysa ⚙ panelindeki **Yeniden Hizala** ile arenayı sürükleyebilirsin.

## Kontroller (Tekken tarzı)
| Tuş | Hareket |
|---|---|
| Yön kolu sağ/sol/çapraz | Ekranda o yöne yürü. Karakterler hep birbirine döner: rakibe doğru ileri, ters yön geri, yana basınca rakibin etrafında yay çizer |
| Yön kolu tam yukarı / tam aşağı | Zıpla / çömel |
| Aynı yöne çift dokunuş | Atılma: ileri dash, geri backdash, yana basınca yana adım (doğrusal vuruşlardan kaçar) |
| SALDIRI art arda | 1-2-3-4 zinciri: jab → gövde yumruğu → yüksek yan tekme → aparkat (havaya kaldırır) |
| İleri + SALDIRI | Aparkat (havaya kaldırır, havadayken vurmaya devam edilebilir) |
| Geri + SALDIRI | Döner geri tekme (yere serer) |
| Yan + SALDIRI | Ön tekme |
| Çömel + SALDIRI | Süpürme (alçak, yere düşürür) |
| Havada SALDIRI | Uçan tekme |
| SAVUNMA basılı | Blok: hasarın çoğu engellenir; mavi kıvılcım ve geri kayma olur |
| Blokta SALDIRI | Anında karşı yumruk (rakip boşa salladıysa KONTRA) |
| SAVUNMA + KOMBO (yakında) | Kapıp havaya kaldırma ve yere çakma |
| KOMBO | 4 vuruşluk seri: jab, kroşe, kanca, yüksek tekme |
| ÖZEL | %50 enerjiyle enerji topu |

Vuruş hissiyatı:
- **Tuş tamponu:** hamle bitmeden basılan komut kaybolmaz.
- **Vuruş anları:** her hamlenin hazırlık, darbe ve toparlanma süresi vardır.
- **Hit-stop:** isabette yalnız iki dövüşçü 35–80 ms donar.
- **Sarsıntı ve geri itme:** ağır darbede ekran sarsılır ve rakip geri itilir.
- **Kontra:** rakip hazırlık ya da toparlanma anındayken vurursan ekstra hasar verirsin.
- **Takla (juggle):** havaya kalkan rakibe vurmaya devam edebilirsin.
- **Titreşim:** destekleyen cihazlarda vuruşta titreşir. iPhone Safari bu özelliği desteklemez.

## Karakterler
- `fighter1.glb` = DENİZ (asker modeli, kendi iskeleti)
- `fighter2.glb` = BATU (kırmızı dövüşçü, Mixamo iskeleti)
Oyun `scene.traverse()` ile Bone/Skeleton/SkinnedMesh bulur ve modelin kendi iskeletini kullanır;
GLB içinde klip varsa onları, yoksa aynı kemikler üzerinde prosedürel klipleri oynatır.
Debug paneli (dişli): kemik eşleştirmesi, klip etiketleri [GLB]/[PROSEDÜREL], önizleme, AI, hizala/ölçek.

## Yeni karaktere iskelet giydirme
Görünüşü korunacak iskeletsiz Tripo modeline, iskeletli bir GLB'nin iskeletini aktarır:

    python3 araclar/iskelet-aktar.py iskeletsiz.glb iskeletli.glb fighterX.glb
