# Deneme sayfasını tek dosya yapar: kaynak.html + veri/icerik-kucuk.js → index.html
import os
D = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(D, 'kaynak.html'), encoding='utf-8').read()
v = open(os.path.join(D, 'veri', 'icerik-kucuk.js'), encoding='utf-8').read().replace('</', '<\\/')
assert '/*VERI*/' in s
open(os.path.join(D, 'index.html'), 'w', encoding='utf-8').write(s.replace('/*VERI*/', v, 1))
print('index.html', os.path.getsize(os.path.join(D, 'index.html')))
