# Dövüş seslerini gerçek kayıtların ASLINDAN hazırlar → ../sesler.wav + ekrana başlangıç/uzunluk tablosu.
# Kayıtlar kendi perdesindedir; bozma, yankı, ters çevirme yoktur. Yalnız kırpma, seviye eşitleme ve gerekirse iki kaydı üst üste koyma yapılır.
# Kaynaklar ve lisanslar: ../sesler-kaynak.txt
#   Kullanım: python3 sesler_uret.py OPENGAMEART_KLASORU KENNEY_KLASORU
import sys, os, json, subprocess, wave
import numpy as np
SR = 44100; src = {}
for root in sys.argv[1:3]:
    for d, _, fs in os.walk(root):
        for f in fs:
            n, e = os.path.splitext(f)
            if e.lower() in ('.wav', '.flac', '.ogg', '.mp3'): src.setdefault(n.replace('.mp3', ''), os.path.join(d, f))
def load(n, _c={}):
    if n not in _c: _c[n] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src[n], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
    return _c[n]
def low(x):  # yalnız 55 Hz altı: duyulmaz, küçük hoparlörü zorlar
    F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (55 / np.maximum(q, 1)) ** 4), len(x))
def hit(n, a=None, b=None, th=.3, pre=.002):  # vuruş anına hizalı kesit; a,b: uzun kayıtta aranacak saniye aralığı
    x = load(n); x = x[int((a or 0) * SR):int(b * SR) if b else None]; i = max(0, int(np.argmax(abs(x) > th * abs(x).max())) - int(pre * SR)); x = x[i:].copy(); m = int(pre * SR); x[:m] *= np.linspace(0, 1, m); return x / abs(x).max()
def cut(n, a, b):  # kaydın bir bölümü, olduğu gibi
    x = load(n)[int(a * SR):int(b * SR)]; return x / abs(x).max()
def clip(dur, *L, fade=.08, inn=0, loud=.26):
    N = int(SR * dur); o = np.zeros(N)
    for x, g in L: k = min(N, len(x)); y = x[:k].copy(); t = min(k, int(.02 * SR)); y[k - t:] *= np.linspace(1, 0, t); o[:k] += y * g
    o = low(o); f = int(SR * fade); o[-f:] *= np.linspace(1, 0, f) ** 2; o[:40] *= np.linspace(0, 1, 40)
    if inn: m = int(inn * SR); o[:m] *= np.linspace(0, 1, m)
    r = np.sqrt(np.convolve(o ** 2, np.ones(2205) / 2205, 'same').max()); o *= loud / r; a = abs(o)  # aynı türün çeşitleri eşit yükseklikte; yalnız sivri uçlar yumuşatılır
    return np.where(a < .7, o, np.sign(o) * (.7 + .27 * np.tanh((a - .7) / .27)))
T = lambda i: hit(f'wet_towel_on_body-{i:02d}'); Z = lambda i: hit(f'wet_towel_on_floor-{i:02d}'); H = lambda i: hit(f'hit{i:02d}', th=.5)
S = lambda i: cut(f'swosh-{i:02d}', 0, .3); AK = lambda a: hit('Axe Katana Blade on Blade', a - .06, a + .5); AN = lambda a: hit('Axe Norse Sword Blade on Blade', a - .06, a + .45); I = lambda i: hit(f'impact.{i}'); MT = lambda i: hit(f'metal_{i:02d}')
F = lambda i: hit(f'footstep_carpet_{i:03d}'); C = lambda i: hit(f'cloth{i}'); K = lambda i: hit(('knifeSlice', 'knifeSlice2')[i % 2])
def vo(n):  # insan sesi: baştaki ve sondaki sessizlik atılır, gerisi olduğu gibi
    x = load(n); a = abs(x); k = np.where(a > .06 * a.max())[0]; i = max(0, k[0] - 200); j = min(len(x), k[-1] + 1800); return clip((j - i) / SR, (x[i:j], 1 / a.max()), fade=.05, loud=.24)
R = {
 'fist0': [clip(.2, (T(i), 1)) for i in (29, 13, 37, 33, 19)],
 'fist1': [clip(.3, (H(h), .8), (T(t), .75), loud=.3) for h, t in ((12, 27), (17, 32), (13, 1), (18, 26), (16, 35))],
 'fist2': [clip(.42, (H(h), .9), (T(t), .9), loud=.36) for h, t in ((14, 34), (30, 12), (23, 38), (3, 39), (31, 40))],
 'kick0': [clip(.24, (T(i), 1)) for i in (25, 6, 2, 26, 5)],
 'kick1': [clip(.34, (H(h), .8), (T(t), .8), loud=.31) for h, t in ((16, 6), (4, 25), (6, 34), (32, 12), (15, 2))],
 'kick2': [clip(.46, (H(h), .75), (T(t), 1), loud=.38) for h, t in ((37, 39), (9, 34), (26, 38), (25, 12), (8, 36))],
 'blade': [clip(.32, (K(i), .8), (T(t), .6)) for i, t in enumerate((23, 17, 15, 8))],
 'metal': [clip(.4, (MT(i), 1)) for i in (1, 3, 4, 5, 7)],
 'guard': [clip(.24, (Z(i), 1), loud=.3) for i in (5, 8, 7, 4, 10)],
 'clang': [clip(.4, (x, 1), (I(i), .5)) for x, i in ((AK(.2), 4), (AK(1.17), 9), (AK(5.95), 6), (AN(.12), 5), (AN(2.09), 1))],
 'body': [clip(.5, (Z(z), 1), (H(h), .5), loud=.34) for z, h in ((1, 27), (6, 28), (2, 29))],
 'step': [clip(.18, (F(i), 1)) for i in range(5)],
 'grab': [clip(.34, (C(c), 1), (T(t), .35)) for c, t in ((1, 5), (2, 6), (3, 25))],
 'swing': [clip(.22, (S(i), 1), fade=.04) for i in (8, 12, 17, 20, 22)],
 'swingH': [clip(.28, (S(i), 1), fade=.05) for i in (15, 16, 43, 14, 11)],
 'swish': [clip(.24, (S(s), .8), (cut('sfx100v2_air_03', 0, .24), .5), (K(i), .25), fade=.05) for i, s in enumerate((17, 26, 25, 36))],
 'blast': [clip(1.6, (hit('explosion', th=.4), 1), (hit(w, th=.4), .6), (cut('sfx100v2_thunder_01', .95, 2.6), .55), fade=.7, loud=.32) for w in ('slam_07', 'slam_03')],
 'charge': [clip(.56, (cut('sfx100v2_thunder_01', .45, 1.02), 1), (cut(a, 0, .56), .6), fade=.03, inn=.3) for a in ('sfx100v2_air_01', 'sfx100v2_air_02')],
 'gong': [clip(1.42, (hit('gong_01'), 1), fade=.5)],
 'cue': [clip(.6, (hit('gong_02'), 1), fade=.3)],
 'tap': [clip(.07, (hit(f'impactGeneric_light_{i:03d}'), 1), fade=.03) for i in range(3)],
}
# dövüşçü sesi m1 (boksör): bağırış yok. Homurtular aynı kişiden (attack*, hurt5-9); nefesler sessiz hava olduğundan başka kayıttan gelebilir
# ef0 yumrukta kısa nefes · ef1 ağır yumrukta nefes + alçak homurtu · ac0 havası kesilme · ac1 ağır darbe · ko yıkılma ve boşalan nefes
def seg(n, th=.1, top=9):  # sessizlikleri atılmış kesit
    x = load(n); a = np.sqrt(np.convolve(x ** 2, np.ones(441) / 441, 'same')); k = np.where(a > th * a.max())[0]; i = max(0, k[0] - 220); j = min(len(x), k[-1] + 1300, i + int(top * SR)); y = x[i:j].copy(); f = min(len(y), 1300); y[-f:] *= np.linspace(1, 0, f) ** 2; return y / abs(y).max()
def at(x, t): return np.concatenate([np.zeros(int(t * SR)), x])
def man(*L, loud=.24): return clip(max(len(x) for x, g in L) / SR + .01, *L, fade=.03, loud=loud)
R.update({
 'm1ef0': [man((seg(n), 1)) for n in ('breath', 'breath_02', 'hurt_01_0', 'hurt8')],
 'm1ef1': [man((seg(n), 1), (seg(b), g)) for n, b, g in (('attackbig4', 'breath', .3), ('attack5', 'hurt_05', .5), ('attack1', 'hurt_01_0', .6), ('attackbig3', 'breath_02', .4), ('hurt_05', 'hurt7', .6))],
 'm1ac0': [man((seg(n), 1), (seg(b), g)) for n, b, g in (('hurt7', 'breath_02', .5), ('hurt8', 'breath', .4), ('hurt5', 'breath', .3))],
 'm1ac1': [man((seg(n), 1), (at(seg(b), t), g)) for n, b, t, g in (('hurt9', 'breath', .22, .35), ('hurt5', 'hurt_05', .12, .55), ('attackbig1', 'hurt_05', .1, .5), ('attack5', 'breath_02', .14, .5))],
 'm1ko': [man((seg(n), 1), (at(seg('hurt_05'), t), .6), (at(seg('breath'), t + .42), .3)) for n, t in (('attackbig0', .4), ('hurt9', .32))],
})
out = [np.zeros(441)]; pos = 441; tab = {}
for k, L in R.items():
    tab[k] = []
    for x in L: tab[k].append([pos, len(x)]); out += [x, np.zeros(220)]; pos += len(x) + 220
a = (np.clip(np.concatenate(out), -1, 1) * 32767).astype('<i2')
with wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sesler.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(a.tobytes())
print(json.dumps(tab, separators=(',', ':')).replace('"', ''))
