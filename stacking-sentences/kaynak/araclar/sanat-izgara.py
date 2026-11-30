#!/usr/bin/env python3
"""sanat.js önizleme: bütün balıklar (normal + aç örnekleri) ve dekorlar + Pofi ızgara halinde çizilir, 2x ekran görüntüsü.
Kullanım (kaynak klasöründen): CHROME=... python3 araclar/sanat-izgara.py  → testler/cikti/sanat_balik.png, sanat_dekor.png"""
import os
from playwright.sync_api import sync_playwright
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(K, 'testler', 'cikti'); os.makedirs(OUT, exist_ok=True)
js = open(os.path.join(K, 'parcalar', 'sanat.js'), encoding='utf-8').read()
HTML = """<!doctype html><html><body style="margin:0;background:linear-gradient(#5fcfe8,#1a7ab0);font:12px sans-serif;color:#fff">
<div id="g" style="display:grid;grid-template-columns:repeat(6,190px);gap:6px;padding:8px"></div><script>""" + js + """
const g = document.getElementById('g');
function kut(svg, ad) { const d = document.createElement('div'); d.style.cssText = 'background:rgba(255,255,255,.12);border-radius:10px;padding:4px;text-align:center';
  d.innerHTML = svg + '<div>' + ad + '</div>'; const s = d.querySelector('svg'); s.setAttribute('width', '180'); s.removeAttribute('height'); g.appendChild(d); }
window.ciz = mod => { g.innerHTML = '';
  if (mod === 'balik') { SANAT_BALIK_IDLER.forEach(i => kut(balikSanat(i), i)); kut(balikSanat('bilinmez'), 'fallback'); kut(balikSanat('palyaco', { ac: true }), 'palyaco ac'); kut(balikSanat('balina', { ac: true }), 'balina ac'); kut(balikSanat('yengec', { ac: true }), 'yengec ac'); }
  else { SANAT_DEKOR_IDLER.forEach(i => kut(dekorSanat(i), i)); kut(dekorSanat('xx'), 'fallback'); ['mutlu', 'anlatiyor', 'sasirdi', 'kutluyor'].forEach(i => kut(pofiSanat(i), 'pofi ' + i)); } };
</script></body></html>"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    pg = b.new_page(viewport={'width': 1180, 'height': 900}, device_scale_factor=2)
    pg.set_content(HTML)
    for mod in ('balik', 'dekor'):
        pg.evaluate(f"ciz('{mod}')"); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, f'sanat_{mod}.png'), full_page=True)
    b.close()
print('tamam')
