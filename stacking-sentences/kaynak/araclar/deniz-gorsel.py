#!/usr/bin/env python3
"""gorsel/deniz/*.webp → parcalar/deniz-gorsel.js (DENIZ_IMG: data URI). build.sh çağırır.
Görseller kullanıcının örnek videosundan (araclar/deniz-zemin.py, araclar/deniz-varlik.py ile) çıkarıldı."""
import base64, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
o = ['/* otomatik: araclar/deniz-gorsel.py — elle düzenleme */', 'const DENIZ_IMG = {']
for ad in ('zemin', 'kabuk', 'altpanel'):
    b = base64.b64encode(open(os.path.join(D, 'gorsel', 'deniz', ad + '.webp'), 'rb').read()).decode()
    o.append(f"  {ad}: 'data:image/webp;base64,{b}',")
o.append('};')
open(os.path.join(D, 'parcalar', 'deniz-gorsel.js'), 'w').write('\n'.join(o) + '\n')
