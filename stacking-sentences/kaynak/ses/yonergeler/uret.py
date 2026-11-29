"""Sesli yönergeleri Microsoft Edge sesiyle (tr-TR-AhmetNeural) .mp3 olarak üretir.
Kurulum ve kullanım (internete açık bir bilgisayarda; bu klasörden ya da depo kökünden):
    pip install edge-tts
    python3 stacking-sentences/kaynak/ses/yonergeler/uret.py          # yalnız eksik dosyalar
    python3 stacking-sentences/kaynak/ses/yonergeler/uret.py --hepsi  # hepsini yeniden üret
Liste: liste.json (araclar/yonerge-liste.py oyundan çıkarır). Üretilen .mp3'ler bu klasöre yazılır; oyun onları kendiliğinden kullanır."""
import asyncio, json, os, sys
import edge_tts

SES = os.environ.get('YONERGE_SESI', 'tr-TR-AhmetNeural')
KLASOR = os.path.dirname(os.path.abspath(__file__))

async def main():
    liste = json.load(open(os.path.join(KLASOR, 'liste.json'), encoding='utf-8'))
    hepsi = '--hepsi' in sys.argv
    n = 0
    for x in liste:
        yol = os.path.join(KLASOR, x['dosya'])
        if not hepsi and os.path.exists(yol) and os.path.getsize(yol) > 0:
            continue
        await edge_tts.Communicate(x.get('okunus', x['metin']), SES, rate='+0%').save(yol)   # okunus: "am" → "em" gibi düzeltilmiş okunuş
        n += 1
        print('✓', x['dosya'], '·', x['metin'][:60])
    print(f'{n} dosya üretildi ({len(liste)} yönerge, ses: {SES})')

asyncio.run(main())
