# Hazır yönerge sesleri

Oyunun sesli okuduğu **sabit** yönergeler burada .mp3 olarak durur (Edge sesi `tr-TR-AhmetNeural`). Oyun bunları kendiliğinden çalar. Dosya yoksa telefonun sesiyle okur. Değişen cümleler ({kelime}, {ad} içerenler) her zaman telefonun sesiyle okunur.

## Üretmek (internete açık bir bilgisayarda)
```
pip install edge-tts
python3 stacking-sentences/kaynak/ses/yonergeler/uret.py          # yalnız eksik dosyalar
python3 stacking-sentences/kaynak/ses/yonergeler/uret.py --hepsi  # hepsini yeniden
```
Başka bir ses için: `YONERGE_SESI=tr-TR-EmelNeural python3 .../uret.py --hepsi`

Sonra dosyaları depoya ekle (`git add stacking-sentences/kaynak/ses/yonergeler/*.mp3`) ve tek dosya sürümünü yeniden üret (`sh stacking-sentences/kaynak/build-tek.sh`).

## Metinler değişirse
`liste.json` oyundan otomatik çıkarılır: `python3 stacking-sentences/kaynak/araclar/yonerge-liste.py`. Ardından `uret.py --hepsi`.
