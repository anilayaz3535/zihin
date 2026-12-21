#!/usr/bin/env python3
"""
İskelet aktarma aracı (AR Dövüş).

İskeletsiz bir Tripo karakterine (görünüşü korunur), iskeletli başka bir GLB'nin
iskeletini ve deri ağırlıklarını giydirir. Sonuç: karakterin İLK hali + kaynak iskelet.

Kullanım:
    python3 iskelet-aktar.py HEDEF_iskeletsiz.glb KAYNAK_iskeletli.glb CIKTI.glb

- HEDEF  : görünüşü korunacak karakter (mesh, doku, malzeme buradan alınır)
- KAYNAK : iskeleti alınacak dosya (kemikler, skin, inverseBindMatrices buradan alınır)
- Hedefin her noktası, kaynak meshteki en yakın noktaların kemik ağırlıklarını alır.
  İki model aynı A-duruşunda ve benzer oranda olmalı (Tripo çıktıları böyledir).
Gerekli: numpy
"""
import json, struct, sys
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read_glb(path):
    d = open(path, 'rb').read()
    assert d[:4] == b'glTF', path + ' bir GLB değil'
    jl = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + jl])
    o = 20 + jl
    bl = struct.unpack('<I', d[o:o + 4])[0]
    return j, d[o + 8:o + 8 + bl]


def acc(j, b, i):
    a = j['accessors'][i]
    bv = j['bufferViews'][a['bufferView']]
    n, dt = NC[a['type']], CT[a['componentType']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0)
    isz = np.dtype(dt).itemsize * n
    if stride and stride != isz:
        raw = np.frombuffer(b, np.uint8, a['count'] * stride, off).reshape(a['count'], stride)[:, :isz]
        arr = np.ascontiguousarray(raw).view(dt).reshape(a['count'], n)
    else:
        arr = np.frombuffer(b, dt, a['count'] * n, off).reshape(a['count'], n)
    if a.get('normalized') and dt != np.float32:
        arr = arr.astype(np.float32) / np.iinfo(dt).max
    return arr


def bv_bytes(j, b, i):
    bv = j['bufferViews'][i]
    o = bv.get('byteOffset', 0)
    return b[o:o + bv['byteLength']]


def main(tgt_p, src_p, out_p):
    tj, tb = read_glb(tgt_p)
    sj, sb = read_glb(src_p)
    if not sj.get('skins'):
        sys.exit('KAYNAK dosyada iskelet (skin) yok: ' + src_p)
    tprim = tj['meshes'][0]['primitives'][0]
    sprim = sj['meshes'][0]['primitives'][0]
    TP = acc(tj, tb, tprim['attributes']['POSITION']).astype(np.float64)
    SP = acc(sj, sb, sprim['attributes']['POSITION']).astype(np.float64)
    SJ = acc(sj, sb, sprim['attributes']['JOINTS_0']).astype(np.int64)
    SW = acc(sj, sb, sprim['attributes']['WEIGHTS_0']).astype(np.float64)

    # Hedefi kaynağın bağlama uzayına oturt (eksen başına kutu eşleme, fark genelde < %3)
    tmin, tmax = TP.min(0), TP.max(0)
    smin, smax = SP.min(0), SP.max(0)
    k = (smax - smin) / np.maximum(tmax - tmin, 1e-9)
    NP = (TP - tmin) * k + smin
    print('eksen ölçekleri (x,y,z):', np.round(k, 4))

    nj = len(sj['skins'][0]['joints'])
    J = np.zeros((len(NP), 4), np.uint16)
    W = np.zeros((len(NP), 4), np.float32)
    s2 = (SP ** 2).sum(1)
    K = 4
    for c in range(0, len(NP), 1024):
        P = NP[c:c + 1024]
        d2 = (P ** 2).sum(1)[:, None] + s2[None, :] - 2 * P @ SP.T
        idx = np.argpartition(d2, K, axis=1)[:, :K]
        dd = np.sqrt(np.maximum(np.take_along_axis(d2, idx, 1), 0))
        for r in range(len(P)):
            dn = dd[r]
            near = dn.min()
            acc_w = np.zeros(nj)
            for kk in range(K):
                if dn[kk] > near * 1.6 + 1e-4:
                    continue
                f = 1.0 / (dn[kk] + 1e-4)
                si = idx[r, kk]
                np.add.at(acc_w, SJ[si], SW[si] * f)
            top = np.argsort(-acc_w)[:4]
            w = acc_w[top]
            w = w / max(w.sum(), 1e-9)
            J[c + r] = top
            W[c + r] = w
    print('nokta sayısı:', len(NP), 'kemik sayısı:', nj)

    # ---- Yeni GLB'yi kur: iskelet = kaynak, görünüş = hedef ----
    blob = bytearray()
    bvs, accs = [], []

    def add_bv(data, target=None):
        while len(blob) % 4:
            blob.append(0)
        v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}
        if target:
            v['target'] = target
        blob.extend(data)
        bvs.append(v)
        return len(bvs) - 1

    def add_acc(arr, ctype, typ, target=None, minmax=False):
        arr = np.ascontiguousarray(arr)
        a = {'bufferView': add_bv(arr.tobytes(), target), 'componentType': ctype,
             'count': int(arr.shape[0]), 'type': typ}
        if minmax:
            a['min'] = arr.min(0).tolist()
            a['max'] = arr.max(0).tolist()
        accs.append(a)
        return len(accs) - 1

    attrs = {'POSITION': add_acc(NP.astype(np.float32), 5126, 'VEC3', 34962, True)}
    for name in ('NORMAL', 'TEXCOORD_0', 'TANGENT'):
        if name in tprim['attributes']:
            arr = acc(tj, tb, tprim['attributes'][name]).astype(np.float32)
            attrs[name] = add_acc(arr, 5126, {2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[arr.shape[1]], 34962)
    attrs['JOINTS_0'] = add_acc(J, 5123, 'VEC4', 34962)
    attrs['WEIGHTS_0'] = add_acc(W, 5126, 'VEC4', 34962)
    prim = {'attributes': attrs, 'material': 0}
    if 'indices' in tprim:
        ia = acc(tj, tb, tprim['indices']).reshape(-1).astype(np.uint32)
        prim['indices'] = add_acc(ia.reshape(-1, 1), 5125, 'SCALAR', 34963)
    prim['mode'] = tprim.get('mode', 4)

    # Görseller (hedeften)
    images = []
    for im in tj.get('images', []):
        n = dict(im)
        if 'bufferView' in im:
            n['bufferView'] = add_bv(bv_bytes(tj, tb, im['bufferView']))
        images.append(n)
    # İskelet matrisleri (kaynaktan)
    skins = []
    for s in sj['skins']:
        n = dict(s)
        if 'inverseBindMatrices' in s:
            ibm = acc(sj, sb, s['inverseBindMatrices']).astype(np.float32)
            n['inverseBindMatrices'] = add_acc(ibm, 5126, 'MAT4')
        skins.append(n)

    mi = tprim.get('material', 0)
    out = {
        'asset': {'version': '2.0', 'generator': 'AR Dovus iskelet-aktar'},
        'scene': sj.get('scene', 0), 'scenes': sj['scenes'], 'nodes': sj['nodes'], 'skins': skins,
        'meshes': [{'name': tj['meshes'][0].get('name', 'karakter'), 'primitives': [prim]}],
        'materials': [tj['materials'][mi]] if tj.get('materials') else [],
        'textures': tj.get('textures', []), 'images': images, 'samplers': tj.get('samplers', []),
        'accessors': accs, 'bufferViews': bvs, 'buffers': [{'byteLength': 0}],
    }
    if not out['materials']:
        del prim['material']
    for k2 in ('textures', 'images', 'samplers'):
        if not out[k2]:
            del out[k2]
    while len(blob) % 4:
        blob.append(0)
    out['buffers'][0]['byteLength'] = len(blob)
    js = json.dumps(out, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(blob)
    with open(out_p, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, total))
        f.write(struct.pack('<I4s', len(js), b'JSON'))
        f.write(js)
        f.write(struct.pack('<I4s', len(blob), b'BIN\x00'))
        f.write(blob)
    print('yazıldı:', out_p, f'{total / 1e6:.1f} MB')


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
