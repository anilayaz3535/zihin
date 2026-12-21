# AR Dövüş · DENİZ vs BATU

Arka kamerayla oynanan AR 1v1 dövüş oyunu (iPhone Safari). Tek dosya: `index.html` (Three.js r180, CDN).

## Nasıl oynanır
1. Sayfayı HTTPS üzerinden aç, arka kamera iznini ver.
2. Ekrana bir kez dokun (iPhone'da eğim sensörü + ses izni bu dokunuşla açılır).
3. Telefonu düz bir zemine (parke, halı, mermer, beton, kaldırım, masa) eğik tut ve ~1 sn sabit bekle.
4. Zemin uygunsa ışık çemberi ve karakterler gelir; uygun değilse ekranda nedeni yazar.

Zemin kararı: telefon eğimi (zemine bakıyor mu), görüntünün alt-orta bölgesinin tek parça yüzey olması, ışık ve sabitlik.
(iPhone Safari, ARKit düzlem algılamasını web'e açmadığı için bu ölçümlerle karar verilir.)

## Karakterler
- `fighter1.glb` = DENİZ (asker modeli, kendi iskeleti)
- `fighter2.glb` = BATU (kırmızı dövüşçü, Mixamo iskeleti)
Oyun `scene.traverse()` ile Bone/Skeleton/SkinnedMesh bulur ve modelin kendi iskeletini kullanır;
GLB içinde klip varsa onları, yoksa aynı kemikler üzerinde prosedürel klipleri oynatır.
Debug paneli (dişli): kemik eşleştirmesi, klip etiketleri [GLB]/[PROSEDÜREL], önizleme, AI, hizala/ölçek.

## Yeni karaktere iskelet giydirme
Görünüşü korunacak iskeletsiz Tripo modeline, iskeletli bir GLB'nin iskeletini aktarır:

    python3 araclar/iskelet-aktar.py iskeletsiz.glb iskeletli.glb fighterX.glb
