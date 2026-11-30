"""Sesli okunan SABİT yönergeleri oyunun kendisinden çıkarır (oyunun okuduğu metinle harfi harfine aynı olsun diye).
Yazar:  ses/yonergeler/liste.json        → [{ "dosya": "...mp3", "metin": "..." }]  (uret.py bunu okur)
        parcalar/yonerge-ses.js         → metin → dosya eşlemesi (oyun hazır .mp3'ü bununla bulur)
Kullanım (kaynak klasöründen):  python3 araclar/yonerge-liste.py
Yönerge metinleri değişince yeniden çalıştırılır; sonra ses/yonergeler/uret.py ile .mp3'ler yeniden üretilir.
Dinamik metinler ({kelime}, {ad} gibi) listeye girmez: onları oyun tarayıcının sesiyle (speechSynthesis) okur."""
import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(KOK)
os.system('sh build.sh > /dev/null')
class Sessiz(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Sessiz, directory=KOK))
threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = """(() => {
  const o = [], yakala = [], eski = yonergeSoyle;
  // 1) tur yönergeleri: turun başında okunan "Cümle kur. İngilizce kelimeleri sırayla yan yana diz."
  Object.keys(YONERGE).forEach(k => o.push(['yonerge-' + k, yonergeKisa({ yonerge: YONERGE[k] })]));
  yonergeSoyle = (m, op) => { yakala.push(op && op.ham ? m : tt(m)); return false; };
  try {
    // 2) İngilizceyi göster / gizle sorusu
    ingSor('cumle'); o.push(['ing-cumle', yakala.pop()]); document.getElementById('ing-pen').remove();
    ingSor('kelime'); o.push(['ing-kelime', yakala.pop()]); document.getElementById('ing-pen').remove();
    // 3) "Nasıl oynanır?" sayfaları (başlık + metin, ekranda okunduğu gibi)
    showTutorial(() => { });
    for (let i = 0; i < SLIDES.length; i++) { tutIdx = i; tutRender(); o.push(['nasil-' + (i + 1), yakala.pop()]); }
    // 4) strateji alıştırması (koç adımları)
    REHBER.forEach((a, i) => o.push(['rehber-' + (i + 1), tt(a.m)]));
  } finally { yonergeSoyle = eski; }
  return o.map(([ad, metin]) => Konus.telaffuz(metin) !== metin ? { dosya: ad + '.mp3', metin, okunus: Konus.telaffuz(metin) } : { dosya: ad + '.mp3', metin });   // okunus: seslendirilecek hâl ("am" → "em")
})()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    pg = b.new_page()
    pg.add_init_script("localStorage.setItem('te_dil', 'tr')")
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html')
    pg.wait_for_function('window.__acildi === true', timeout=30000)
    liste = pg.evaluate(JS)
    b.close()
srv.shutdown()
assert all(x['metin'] and '{' not in x['metin'] for x in liste), 'boş ya da dinamik metin listeye girdi'
os.makedirs('ses/yonergeler', exist_ok=True)
json.dump(liste, open('ses/yonergeler/liste.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
esle = {x['metin']: x['dosya'] for x in liste}
open('parcalar/yonerge-ses.js', 'w', encoding='utf-8').write(
    '/* OTOMATİK ÜRETİLDİ (araclar/yonerge-liste.py): sesli okunan sabit yönerge → hazır ses dosyası (ses/yonergeler/).\n'
    '   Konus (audio.js) bu metinlerden birini okurken önce .mp3\'ü çalar; dosya yoksa ya da çalınamazsa telefonun sesine döner. */\n'
    'window.YONERGE_SES = ' + json.dumps(esle, ensure_ascii=False, indent=1) + ';\n')
print(len(liste), 'sabit yönerge →', 'ses/yonergeler/liste.json ve parcalar/yonerge-ses.js')
