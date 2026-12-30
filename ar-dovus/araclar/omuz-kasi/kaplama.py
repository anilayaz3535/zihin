# renk kaplamasını başka dosyadakiyle değiştirir: python3 kaplama.py model kaynak çıkış
import sys,io;sys.argv0=sys.argv[:];sys.path.insert(0,'../omz')
from parla import *
def rk(g):t=g.j['textures'][g.j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']];ix=t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source'));v=g.j['bufferViews'][g.j['images'][ix]['bufferView']];return ix,bytes(g.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]),g.j['images'][ix]
a=G(sys.argv0[1]);b=G(sys.argv0[2]);ia,da,ja=rk(a);ib,db,jb=rk(b);A=Image.open(io.BytesIO(da)).convert('RGB');B=Image.open(io.BytesIO(db)).convert('RGB');print(A.size,B.size,ja.get('mimeType'),jb.get('mimeType'));D=np.abs(np.asarray(A).astype(int)-np.asarray(B.resize(A.size))).sum(2);print('farklı %',round((D>40).mean()*100,2));A.save('kA.png');B.save('kB.png');paket(a,{ia:db});a.save(sys.argv0[3])
