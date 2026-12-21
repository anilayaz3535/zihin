#!/usr/bin/env python3
"""GLB içindeki dokuları küçültür (telefon belleği ve açılış hızı için).

Kullanım: python3 doku-kucult.py giris.glb cikis.glb [boyut=1024]
Model, iskelet ve malzemeler aynen kalır; yalnız resimler yeniden boyutlanır
(JPEG -> JPEG kalite 90, PNG -> PNG).
"""
import io, json, struct, sys
from PIL import Image


def main(src, dst, size=1024):
    b = open(src, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    binlen = struct.unpack('<I', b[20 + n:24 + n])[0]
    bin0 = 28 + n
    data = b[bin0:bin0 + binlen]
    img_views = {im['bufferView']: im for im in j.get('images', []) if 'bufferView' in im}
    out = bytearray()
    for i, bv in enumerate(j['bufferViews']):
        off = bv.get('byteOffset', 0)
        chunk = data[off:off + bv['byteLength']]
        if i in img_views:
            im = Image.open(io.BytesIO(chunk))
            if max(im.size) > size:
                k = size / max(im.size)
                im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS)
                o = io.BytesIO()
                if img_views[i].get('mimeType') == 'image/png':
                    im.save(o, 'PNG', optimize=True)
                else:
                    im.convert('RGB').save(o, 'JPEG', quality=90)
                chunk = o.getvalue()
        while len(out) % 4:
            out.append(0)
        bv['byteOffset'] = len(out)
        bv['byteLength'] = len(chunk)
        out += chunk
    while len(out) % 4:
        out.append(0)
    j['buffers'][0]['byteLength'] = len(out)
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(out)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, total))
        f.write(struct.pack('<I4s', len(js), b'JSON') + js)
        f.write(struct.pack('<I4s', len(out), b'BIN\x00') + bytes(out))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1024)
