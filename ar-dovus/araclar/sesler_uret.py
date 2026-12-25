# Darbe seslerini gerçek kayıtlardan karıştırır → ../sesler.wav + ekrana başlangıç/uzunluk tablosu.
# Kaynaklar (hepsi CC0 1.0): Kenney "Impact Sounds", "RPG Audio", "Interface Sounds" (www.kenney.nl);
#   OpenGameArt "100 CC0 SFX" (ground_slam), "100 CC0 SFX 2" (thunder, whoosh-1/4), "Swishes Sound Pack" (whoosh-2/5); Freesound 198337 (firework-3).
#   Kullanım: python3 sesler_uret.py KAYIT_KLASORU
import sys, os, glob, json, subprocess, wave
import numpy as np
OK = {'ground_slam-1', 'ground_slam-2', 'ground_slam-3', 'ground_slam-4', 'ground_slam-5', 'thunder-1', 'whoosh-1', 'whoosh-2', 'whoosh-4', 'whoosh-5', 'firework-3'}
SR = 44100; OUT = 32000; src = {}
for f in glob.glob(sys.argv[1] + '/**/*.mp3', recursive=True):
    if any(d in f for d in ('/impact-sounds/', '/rpg-audio/', '/interface-sounds/')) or os.path.basename(f)[:-4] in OK: src[os.path.splitext(os.path.basename(f))[0]] = f
def load(n, rate=1.0, _c={}):
    k = (n, round(rate, 3))
    if k not in _c:
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src[n], '-af', f'asetrate={int(SR*rate)},aresample={SR}', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, '<f4').astype(float)
        p = abs(x).max(); on = int(np.argmax(abs(x) > .25 * p)); on = max(0, on - 60); x = x[on:].copy(); x[:40] *= np.linspace(0, 1, 40); _c[k] = x / p
    return _c[k]
def eq(x, lo=0, hi=0):  # yumuşak kesim (1. derece benzeri, sıfır faz)
    F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(q)
    if lo: g *= 1 / np.sqrt(1 + (lo / np.maximum(q, 1)) ** 4)
    if hi: g *= 1 / np.sqrt(1 + (q / hi) ** 4)
    return np.fft.irfft(F * g, len(x))
def mix(dur, *layers, drive=1.6, fade=.06, rise=0):
    N = int(SR * dur); o = np.zeros(N)
    for n, g, r, *a in layers:
        a = a[0] if a else {}; x = eq(load(n, r), a.get('lo', 0), a.get('hi', 0)); x = x / abs(x).max() if a else x; x = x[:int(a['len'] * SR)][::-1].copy() if a.get('rev') else x; i = int(a.get('at', 0) * SR); L = min(len(x), N - i, int(a.get('len', 9) * SR)); y = x[:L].copy(); t = min(L, int(.03 * SR)); y[L - t:] *= np.linspace(1, 0, t); o[i:i + L] += y * g
    o = eq(o, 70); p = abs(o).max(); o = np.tanh(o / p * drive) / np.tanh(drive); f = int(SR * fade)
    if rise: o *= np.minimum(1, np.arange(N) / (rise * SR)) ** 1.5
    o[-f:] *= np.linspace(1, 0, f) ** 2; return o / abs(o).max()
M = lambda i: f'impactPunch_medium_{i%5:03d}'; H = lambda i: f'impactPunch_heavy_{i%5:03d}'; B = lambda i: f'bookPlace{i%3+1}'; C = lambda i: f'cloth{i%4+1}'; F = lambda i: f'footstep_carpet_{(i%2)*3 if i%3 else 1:03d}'
PM = lambda i: f'impactPlate_medium_{i%5:03d}'; MM = lambda i: f'impactMetal_medium_{i%5:03d}'; SH = lambda i: f'impactSoft_heavy_{i%5:03d}'; HL = lambda i: ('handleSmallLeather', 'handleSmallLeather2')[i % 2]; K = lambda i: ('knifeSlice', 'knifeSlice2')[i % 2]
R = {
 'fist0': [mix(.24, (M(i), .75, 1.28 + .04 * i), (B(i), .6, 1.3), (HL(i), .22, 1.2)) for i in range(4)],
 'fist1': [mix(.32, (M(i), .9, 1.08 + .03 * (i % 3)), (B(i + 1), .75, 1.05), ('chop', .16, 1.1), (HL(i), .2, 1)) for i in range(5)],
 'fist2': [mix(.46, (H(i), .7, 1.12), (M(i + 1), .75, .98), (B(i), .85, .92), ('chop', .28, .95), (C(i), .18, 1, dict(at=.02))) for i in range(5)],
 'kick0': [mix(.28, (M(i + 2), .85, .98), (B(i), .5, .95, dict(hi=2600)), (C(i), .2, 1.1)) for i in range(4)],
 'kick1': [mix(.36, (H(i + 1), .65, 1.05), (M(i), .75, .88), (B(i + 1), .75, .84), (HL(i), .2, .85)) for i in range(5)],
 'kick2': [mix(.5, (H(i + 2), .85, .92), (M(i + 1), .7, .8), (B(i), .95, .76), ('chop', .3, .78), (SH(i), .25, 1), (C(i + 1), .25, .9, dict(at=.025))) for i in range(5)],
 'blade': [mix(.4, (K(i), .5, 1 + .1 * (i // 2), dict(len=.3)), ('chop', .5, 1.1 + .08 * i, dict(at=.012)), (M(i), .6, 1.15, dict(at=.012)), (HL(i + 1), .25, 1.1, dict(at=.02))) for i in range(4)],
 'metal': [mix(.42, (PM(i), .8, 1 + .05 * (i % 3), dict(lo=160)), (MM(i), .3, .9), (B(i), .5, 1)) for i in range(5)],
 'guard': [mix(.26, (M(i + 1), .75, 1.18), (B(i + 2), .55, 1.12, dict(hi=2200)), (F(i), .35, 1), (C(i), .15, 1.2)) for i in range(5)],
 'clang': [mix(.36, (MM(i), .75, 1 + .06 * (i % 3)), (PM(i + 1), .35, 1.25, dict(lo=250)), (B(i), .3, 1.2)) for i in range(5)],
 'body': [mix(.6, (SH(i), .4, .95), (H(i), .8, .84), (B(i + 1), .85, .7), (C(i), .4, .85, dict(at=.03)), (B(i + 2), .4, .8, dict(at=.095 + .012 * i)), (F(i), .4, .85, dict(at=.095 + .012 * i))) for i in range(3)],
 'step': [mix(.16, (F(i), .9, .92 + .07 * i), (HL(i), .12, 1)) for i in range(4)],
 'grab': [mix(.34, (HL(i), .8, .95), (C(i + 1), .7, 1.05), (F(i), .4, 1)) for i in range(3)],
}
SW = lambda i: ('whoosh-2', 'whoosh-5')[i % 2]; AIR = lambda i: ('whoosh-1', 'whoosh-4')[i % 2]; GS = lambda i: f'ground_slam-{(3, 4, 1)[i % 3]}'; BL = lambda i: f'impactBell_heavy_{i:03d}'
R.update({
 # sallama: gerçek savurma kaydı + kumaş + hafif hava
 'swing': [mix(.2, (SW(i), 1, 1.35 + .12 * i), (C(i), .3, 1.5, dict(len=.14, lo=250)), (AIR(i), .1, 1, dict(len=.13, hi=5000)), drive=1.1, rise=.02) for i in range(5)],
 'swingH': [mix(.28, (SW(i), 1, .95 + .1 * i), (C(i + 1), .4, 1.15, dict(len=.2, lo=180)), (AIR(i), .13, .8, dict(len=.2, hi=4200)), drive=1.1, rise=.03) for i in range(4)],
 'swish': [mix(.26, (SW(i), .8, 1.7 + .1 * i), (K(i), .45, 1.2 + .1 * (i // 2), dict(len=.2)), (AIR(i), .3, 1.25, dict(len=.18)), drive=1.1, rise=.025) for i in range(4)],
 # patlama: zemin çarpması + ağır darbe + havai fişek gövdesi + uzaklaşan gök gürültüsü
 'blast': [mix(1.35, (GS(i), .9, .8), (H(i), .8, .62), ('firework-3', .55, .85, dict(len=.5)), ('impactPlate_heavy_002', .18, .7, dict(lo=200)), ('thunder-1', .5, .95 + .1 * i, dict(at=.05, lo=110)), drive=2, fade=.6) for i in range(2)],
 # yüklenme: ters çevrilmiş rüzgâr, kumaş ve gök gürültüsü (enerji içe çekilir gibi yükselir)
 'charge': [mix(.56, (AIR(i), .5, .8 + .15 * i, dict(rev=1, len=.55, hi=6000)), ('thunder-1', .8, 1.3, dict(rev=1, len=.55, lo=160)), (SW(i), .5, .7, dict(at=.4)), drive=1.3, fade=.03, rise=.35) for i in range(2)],
 # gong: ağır çan kaydı üç hızda üst üste (alçak gövde + parıltı)
 'gong': [mix(2.5, (BL(1), 1, .62), (BL(0), .6, .5), (BL(1), .35, 1.02), (BL(0), .2, 1.31), ('impactSoft_heavy_000', .25, .8), drive=1.1, fade=1.3)],
 'cue': [mix(.5, (BL(0), 1, 2.1), (BL(1), .4, 3.35), drive=1, fade=.3)],
 'tap': [mix(.07, (f'impactGeneric_light_{i:03d}', 1, 1.5), drive=1, fade=.03) for i in range(3)],
})
out = [np.zeros(320)]; pos = 320; tab = {}
for k, L in R.items():
    tab[k] = []
    for x in L:
        y = np.interp(np.arange(0, len(x), SR / OUT), np.arange(len(x)), eq(x, 0, 13500)); tab[k].append([pos, len(y)]); out += [y * .97, np.zeros(160)]; pos += len(y) + 160
a = (np.clip(np.concatenate(out), -1, 1) * 32767).astype('<i2')
with wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sesler.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(OUT); w.writeframes(a.tobytes())
print(json.dumps(tab, separators=(',', ':')).replace('"', ''))
