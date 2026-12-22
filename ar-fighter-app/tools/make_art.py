# Uygulama simgesi ve açılış ekranı: oyunun kendi karakter görsellerinden (IRON SOLDIER mavi, RED turuncu) + holografik halka
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
K = '/home/user/zihin/ar-dovus/kartlar/'; OUT = '/home/user/zihin/ar-fighter-app/assets/'
BG = (20, 14, 10); BLUE = (53, 185, 255); ORANGE = (255, 106, 31)
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
try: ImageFont.truetype(FONT, 10)
except Exception: FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'

def ring(size, cx, cy, rx, ry, w):
    lay = Image.new('RGBA', size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    box = [cx - rx, cy - ry, cx + rx, cy + ry]
    d.arc(box, 90, 270, fill=BLUE + (255,), width=w); d.arc(box, 270, 90, fill=ORANGE + (255,), width=w)
    glow = lay.filter(ImageFilter.GaussianBlur(w * 1.6))
    return Image.alpha_composite(glow, lay)

def fighters(h):
    a = Image.open(K + 'k1.png').convert('RGBA'); b = Image.open(K + 'k2.png').convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT)
    s = h / a.height; a = a.resize((int(a.width * s), h), Image.LANCZOS); b = b.resize((int(b.width * s), h), Image.LANCZOS)
    return a, b

def glowbg(W, H, cy):
    im = Image.new('RGBA', (W, H), BG + (255,)); g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    d.ellipse([W * 0.02, cy - H * 0.30, W * 0.55, cy + H * 0.25], fill=BLUE + (70,)); d.ellipse([W * 0.45, cy - H * 0.30, W * 0.98, cy + H * 0.25], fill=ORANGE + (70,))
    return Image.alpha_composite(im, g.filter(ImageFilter.GaussianBlur(W * 0.09)))

def text(im, txt_a, txt_b, cx, y, px):
    d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, px)
    wa = d.textlength(txt_a + ' ', font=f); wb = d.textlength(txt_b, font=f); x = cx - (wa + wb) / 2
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    ds.text((x, y + px * 0.06), txt_a + ' ' + txt_b, font=f, fill=(0, 0, 0, 200)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(px * 0.05)))
    d.text((x, y), txt_a, font=f, fill=BLUE + (255,)); d.text((x + wa, y), txt_b, font=f, fill=ORANGE + (255,))

def icon(W=1024, transparent=False):
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0)) if transparent else glowbg(W, W, W * 0.5)
    im.alpha_composite(ring((W, W), W // 2, int(W * 0.80), int(W * 0.40), int(W * 0.10), max(6, W // 60)))
    a, b = fighters(int(W * 0.80)); y = int(W * 0.86) - a.height
    im.alpha_composite(a, (int(W * 0.50 - a.width * 0.86), y)); im.alpha_composite(b, (int(W * 0.50 - b.width * 0.14), y))
    return im

ic = icon(); ic.convert('RGB').save(OUT + 'icon-only.png')            # iOS: alfa kanalı olmamalı
fgi = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); sm = icon(1024, True).resize((660, 660), Image.LANCZOS); fgi.alpha_composite(sm, (182, 182)); fgi.save(OUT + 'icon-foreground.png')  # Android uyarlanabilir simge: güvenli alanın (orta %66) içinde
Image.new('RGB', (1024, 1024), BG).save(OUT + 'icon-background.png')
for name in ['splash.png', 'splash-dark.png']:
    W = H = 2732; sp = glowbg(W, H, H * 0.5)
    sp.alpha_composite(ring((W, H), W // 2, int(H * 0.60), int(W * 0.24), int(W * 0.06), 18))
    a, b = fighters(int(H * 0.30)); y = int(H * 0.635) - a.height
    sp.alpha_composite(a, (int(W * 0.50 - a.width * 0.86), y)); sp.alpha_composite(b, (int(W * 0.50 - b.width * 0.14), y))
    text(sp, 'AR', 'FIGHTER', W / 2, int(H * 0.19), 230)
    sp.convert('RGB').save(OUT + name)
# mağaza: Google Play simgesi 512 ve öne çıkan görsel 1024x500
ic.convert('RGB').resize((512, 512), Image.LANCZOS).save(OUT + 'store-play-icon-512.png')
fg = glowbg(1024, 500, 250); a, b = fighters(440)
fg.alpha_composite(ring((1024, 500), 790, 440, 190, 46, 8)); fg.alpha_composite(a, (790 - int(a.width * 0.86), 470 - a.height)); fg.alpha_composite(b, (790 - int(b.width * 0.14), 470 - b.height))
text(fg, 'AR', 'FIGHTER', 300, 170, 96)
d = ImageDraw.Draw(fg); f = ImageFont.truetype(FONT, 34); t = 'Arena senin zeminine kurulur'; d.text((300 - d.textlength(t, font=f) / 2, 300), t, font=f, fill=(239, 230, 220, 255))
fg.convert('RGB').save(OUT + 'store-play-feature-1024x500.png')
print('ok')
