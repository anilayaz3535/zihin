#!/usr/bin/env python3
"""
İskelet uydurma aracı (AR Dövüş).

İskeletsiz bir Tripo karakterine, iskeletli başka bir Tripo karakterinin iskeletini
uydurur. Hedefin görünüşü (noktalar, doku, malzeme) hiç değişmez; değişen iskelettir:
  1. Kaynak beden, kol açıklığına göre hedefin boyuna ölçeklenir.
  2. Her eklem, o kemiğe bağlı kaynak noktaların hedef bedendeki en yakın karşılıklarına
     göre kaydırılır (eklem hedefin bedenine oturur). Kemik yönleri korunur.
  3. Hedefin her noktası, kaynakta en yakın noktaların kemik ağırlıklarını alır.

Kullanım:
    python3 iskelet-uydur.py HEDEF_iskeletsiz.glb KAYNAK_iskeletli.glb CIKTI.glb
Gerekli: numpy, scipy
"""
import json, struct, sys
import numpy as np
from scipy.spatial import cKDTree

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


def q2m(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def m2q(m):
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2
        q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = np.sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2
        q = [s / 4, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
    elif m[1, 1] > m[2, 2]:
        s = np.sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2
        q = [(m[0, 1] + m[1, 0]) / s, s / 4, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
    else:
        s = np.sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2
        q = [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, s / 4, (m[1, 0] - m[0, 1]) / s]
    q = np.array(q)
    return q / np.linalg.norm(q)


def local_mat(n):
    if 'matrix' in n:
        return np.array(n['matrix'], float).reshape(4, 4).T
    M = np.eye(4)
    S = np.diag(n.get('scale', [1, 1, 1]))
    M[:3, :3] = q2m(n.get('rotation', [0, 0, 0, 1])) @ S
    M[:3, 3] = n.get('translation', [0, 0, 0])
    return M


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
    skin = sj['skins'][0]
    joints = skin['joints']
    nodes = [dict(n) for n in sj['nodes']]

    # dünya (mesh) uzayında düğüm matrisleri
    parent = {}
    for i, n in enumerate(nodes):
        for c in n.get('children', []):
            parent[c] = i
    G = {}

    def glob(i):
        if i not in G:
            L = local_mat(nodes[i])
            G[i] = glob(parent[i]) @ L if i in parent else L
        return G[i]
    for i in range(len(nodes)):
        glob(i)
    # mesh düğümünün dünya matrisi (genelde birim)
    mesh_node = next(i for i, n in enumerate(nodes) if 'mesh' in n)
    Gm = G[mesh_node]
    Gm_inv = np.linalg.inv(Gm)

    # 1) ölçek: kol açıklığı
    kx = np.ptp(TP[:, 0]) / np.ptp(SP[:, 0])
    Sc = np.array([kx, 1.0, 1.0])
    SPs = SP * Sc
    print('kol açıklığı ölçeği:', round(kx, 4))

    # 2) eklemleri hedef bedene oturt (mesh uzayında)
    tree_t = cKDTree(TP)
    nj = len(joints)
    Wj = np.zeros((len(SP), nj))
    for k in range(4):
        np.add.at(Wj, (np.arange(len(SP)), SJ[:, k]), SW[:, k])
    jpos = np.array([(Gm_inv @ G[joints[k]])[:3, 3] for k in range(nj)]) * Sc
    disp = np.full((nj, 3), np.nan)
    for k in range(nj):
        m = Wj[:, k] > 0.45
        if m.sum() >= 8:
            d, ix = tree_t.query(SPs[m])
            ok = d < np.percentile(d, 80) + 1e-9
            disp[k] = (TP[ix[ok]] - SPs[m][ok]).mean(0)
    jidx = {j: k for k, j in enumerate(joints)}
    for k in range(nj):  # ağırlığı az kemik: ebeveyninin kaymasını alır
        if np.isnan(disp[k]).any():
            p = parent.get(joints[k])
            while p is not None and (p not in jidx or np.isnan(disp[jidx[p]]).any()):
                p = parent.get(p)
            disp[k] = disp[jidx[p]] if p is not None else 0
    disp = np.clip(disp, -0.06, 0.06)
    # el/ayak parmakları ve ikiz kemikler bağlı oldukları ana kemikle aynı kaysın (biçim bozulmasın)
    newpos = jpos + disp
    print('ortalama eklem kayması: %.4f, en büyük: %.4f' % (np.linalg.norm(disp, axis=1).mean(), np.linalg.norm(disp, axis=1).max()))

    # yeni dünya matrisleri: dönüş aynı, konum yeni
    NG = dict(G)
    for k in range(nj):
        M = Gm_inv @ G[joints[k]]
        R = M[:3, :3] / np.linalg.norm(M[:3, :3], axis=0)
        N = np.eye(4); N[:3, :3] = R; N[:3, 3] = newpos[k]
        NG[joints[k]] = Gm @ N

    # yerel dönüşümleri yeniden yaz (ebeveyn önce)
    def depth(i):
        dpt = 0
        while i in parent:
            i = parent[i]; dpt += 1
        return dpt
    for i in sorted(joints, key=depth):
        P = NG[parent[i]] if i in parent else np.eye(4)
        L = np.linalg.inv(P) @ NG[i]
        n = nodes[i]
        n.pop('matrix', None); n.pop('scale', None)
        n['translation'] = L[:3, 3].tolist()
        n['rotation'] = m2q(L[:3, :3]).tolist()
    IBM = np.array([np.linalg.inv(Gm_inv @ NG[j]).T.reshape(-1) for j in joints], np.float32)

    # 3) ağırlıklar: kaynakta en yakın noktalar
    tree_s = cKDTree(SPs)
    dd, idx = tree_s.query(TP, k=6)
    J = np.zeros((len(TP), 4), np.uint16)
    W = np.zeros((len(TP), 4), np.float32)
    for r in range(len(TP)):
        near = dd[r, 0]
        accw = np.zeros(nj)
        for kk in range(6):
            if dd[r, kk] > near * 1.6 + 1e-4:
                continue
            f = 1.0 / (dd[r, kk] + 1e-4)
            si = idx[r, kk]
            np.add.at(accw, SJ[si], SW[si] * f)
        top = np.argsort(-accw)[:4]
        w = accw[top]
        J[r] = top
        W[r] = w / max(w.sum(), 1e-9)
    print('nokta sayısı:', len(TP), 'kemik sayısı:', nj)

    tri_keep = None
    # 4) kol temizliği: eller bedene/eteğe değiyorsa, oradaki noktalar da kol ağırlığı alır ve kol
    #    kalkınca o parça kola yapışıp uzar. Kol ağırlığı yalnız kolun kendisine (ona bağlı yüzeye) kalsın.
    if 'indices' in tprim:
        names = [nodes[j].get('name', '') for j in joints]
        armk = {side: np.array([k for k, nm in enumerate(names) if nm.startswith(side + '_') and
                                any(t in nm for t in ('Upperarm', 'Forearm', 'Elbow', 'Hand', 'Pinky', 'Ring', 'Mid', 'Index', 'Thumb'))])
                for side in ('L', 'R')}
        # aynı konumdaki noktaları birleştir (doku dikişleri)
        key = np.round(TP / 1e-5).astype(np.int64)
        _, wid = np.unique(key, axis=0, return_inverse=True)
        wid = wid.reshape(-1)
        nwv = wid.max() + 1
        tri = acc(tj, tb, tprim['indices']).reshape(-1, 3).astype(np.int64)
        tw = wid[tri]
        from scipy.sparse import coo_matrix
        e = np.concatenate([tw[:, [0, 1]], tw[:, [1, 2]], tw[:, [2, 0]]])
        A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(nwv, nwv)).tocsr()
        from scipy.sparse.csgraph import connected_components, breadth_first_order
        from scipy.sparse.csgraph import shortest_path
        cleaned = 0
        for side, ks in armk.items():
            if not len(ks):
                continue
            aw = np.zeros(len(TP))
            for c in range(4):
                aw += np.where(np.isin(J[:, c], ks), W[:, c], 0)
            awv = np.zeros(nwv); np.maximum.at(awv, wid, aw)
            core = awv > 0.5
            sub = A[core][:, core]
            nc, lab = connected_components(sub, directed=False)
            if nc == 0:
                continue
            big = np.argmax(np.bincount(lab))
            arm_v = np.where(core)[0][lab == big]
            # kolun kendisinden 4 adım uzağa kadar olan noktalar (omuz/bilek geçişi) kol ağırlığını korur
            keep = np.zeros(nwv, bool); keep[arm_v] = True
            front = keep.copy()
            for _ in range(4):
                front = (A @ front.astype(np.float64)) > 0
                keep |= front
            # kol bölgesi: ana koldan, kol ağırlığı olan komşulara yayılarak (el ve bilek dahil)
            reg = np.zeros(nwv, bool); reg[arm_v] = True
            hasaw = awv > 0.02
            while True:
                nxt = reg | (((A @ reg.astype(np.float64)) > 0) & hasaw)
                if nxt.sum() == reg.sum():
                    break
                reg = nxt
            # kol bölgesinde bacak/kalça ağırlığı olmasın (el bacağa değiyorsa kol kalkınca bacağa doğru uzar)
            legk = np.array([k for k, nm in enumerate(names) if any(t in nm for t in ('Thigh', 'Calf', 'Foot', 'Toe', 'Knee', 'Pelvis', 'Hip', 'BoneRoot', 'Waist'))])
            for r in np.where(reg[wid] & (aw > 0.5))[0]:  # yalnız gerçekten kola ait noktalar
                m = np.isin(J[r], legk) & (W[r] > 0)
                if not m.any():
                    continue
                W[r][m] = 0
                if W[r].sum() < 1e-6:
                    d2, i2 = tree_s.query(TP[r], k=40)
                    accw = np.zeros(nj)
                    for dk, si in zip(d2, i2):
                        np.add.at(accw, SJ[si], SW[si] / (dk + 1e-4))
                    accw[legk] = 0
                    top = np.argsort(-accw)[:4]
                    J[r] = top; W[r] = accw[top]
                W[r] /= max(W[r].sum(), 1e-9)
                cleaned += 1
            bad = (~keep[wid]) & (aw > 0)
            for r in np.where(bad)[0]:
                m = np.isin(J[r], ks)
                W[r][m] = 0
                if W[r].sum() < 1e-6:  # yalnız kol ağırlığı vardı: koldan olmayan en yakın kaynak noktalar
                    d2, i2 = tree_s.query(TP[r], k=40)
                    accw = np.zeros(nj)
                    for dk, si in zip(d2, i2):
                        np.add.at(accw, SJ[si], SW[si] / (dk + 1e-4))
                    accw[ks] = 0
                    top = np.argsort(-accw)[:4]
                    J[r] = top; W[r] = accw[top]
                W[r] /= max(W[r].sum(), 1e-9)
                cleaned += 1
        print('kol temizliği: kola yapışan', cleaned, 'nokta ayrıldı')
        # el bedene kaynaşmışsa (model elleri bedene/eteğe değerek yapılmış): el çevresinde kol/beden
        # ayrımını keskinleştir ve iki tarafı birleştiren üçgenleri kes; el kalkınca şerit gibi uzamasın.
        hgt = np.ptp(TP[:, 1])
        cut = np.zeros(len(tri), bool)
        for side, ks in armk.items():
            hk = [k for k, nm in enumerate(names) if nm == side + '_Hand']
            if not hk or not len(ks):
                continue
            hp_ = newpos[hk[0]]
            zone = np.linalg.norm(TP - hp_, axis=1) < 0.12 * hgt
            aw = np.zeros(len(TP))
            for c in range(4):
                aw += np.where(np.isin(J[:, c], ks), W[:, c], 0)
            isa = aw > 0.5
            for r in np.where(zone)[0]:
                m = np.isin(J[r], ks)
                if isa[r]:
                    W[r][~m] = 0
                else:
                    W[r][m] = 0
                    if W[r].sum() < 1e-6:
                        d2, i2 = tree_s.query(TP[r], k=40)
                        accw = np.zeros(nj)
                        for dk, si in zip(d2, i2):
                            np.add.at(accw, SJ[si], SW[si] / (dk + 1e-4))
                        accw[ks] = 0
                        top = np.argsort(-accw)[:4]
                        J[r] = top; W[r] = accw[top]
                W[r] /= max(W[r].sum(), 1e-9)
            tz = zone[tri].any(1)
            ta = isa[tri]
            cut |= tz & ta.any(1) & ~ta.all(1)
        tri_keep = ~cut
        print('el-beden kaynağı: kesilen üçgen', int(cut.sum()))

    # ---- yaz ----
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
        a = {'bufferView': add_bv(arr.tobytes(), target), 'componentType': ctype, 'count': int(arr.shape[0]), 'type': typ}
        if minmax:
            a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a)
        return len(accs) - 1

    attrs = {'POSITION': add_acc(TP.astype(np.float32), 5126, 'VEC3', 34962, True)}
    for name in ('NORMAL', 'TEXCOORD_0', 'TANGENT'):
        if name in tprim['attributes']:
            arr = acc(tj, tb, tprim['attributes'][name]).astype(np.float32)
            attrs[name] = add_acc(arr, 5126, {2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[arr.shape[1]], 34962)
    attrs['JOINTS_0'] = add_acc(J, 5123, 'VEC4', 34962)
    attrs['WEIGHTS_0'] = add_acc(W, 5126, 'VEC4', 34962)
    prim = {'attributes': attrs, 'material': 0, 'mode': tprim.get('mode', 4)}
    if 'indices' in tprim:
        ia = acc(tj, tb, tprim['indices']).reshape(-1).astype(np.uint32)
        if tri_keep is not None:
            ia = ia.reshape(-1, 3)[tri_keep].reshape(-1)
        prim['indices'] = add_acc(ia.reshape(-1, 1), 5125, 'SCALAR', 34963)
    images = []
    for im in tj.get('images', []):
        n = dict(im)
        if 'bufferView' in im:
            n['bufferView'] = add_bv(bv_bytes(tj, tb, im['bufferView']))
        images.append(n)
    sk = dict(skin)
    sk['inverseBindMatrices'] = add_acc(IBM, 5126, 'MAT4')
    for n in nodes:
        if 'mesh' in n:
            n['mesh'] = 0; n['skin'] = 0
    mi = tprim.get('material', 0)
    out = {
        'asset': {'version': '2.0', 'generator': 'AR Dovus iskelet-uydur'},
        'scene': sj.get('scene', 0), 'scenes': sj['scenes'], 'nodes': nodes, 'skins': [sk],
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
        f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
        f.write(struct.pack('<I4s', len(blob), b'BIN\x00')); f.write(blob)
    print('yazıldı:', out_p, f'{total / 1e6:.1f} MB')


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
