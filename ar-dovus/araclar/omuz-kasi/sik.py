# morph verisini 16 bite indirir, tamponu yeniden dizer: python3 sik.py giriş çıkış
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)));from g import *
g=G(sys.argv[1]);j=g.j;bv=j['bufferViews'];D=[bytes(g.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]) for v in bv];fz=0;mh=0
N0=g.get(g.A['NORMAL']).astype(float);N0/=np.maximum(np.linalg.norm(N0,axis=1,keepdims=1),1e-9)
for t in g.p['targets']:
    for ad,k in t.items():
        a=j['accessors'][k];s=a['sparse'];i=np.frombuffer(D[s['indices']['bufferView']],np.uint16);x=np.frombuffer(D[s['values']['bufferView']],np.float32).reshape(-1,3);m=np.abs(x).max(1)>(8e-5 if ad=='POSITION' else .02);m[0]|=not m.any();i,x=i[m],x[m].astype(float)
        if ad=='NORMAL': # taşan yönler: aynı yön, daha kısa boy (aralığa sığar, yön değişmez)
            n1=N0[i]+x;b=np.abs(x).max(1)>1;lam=np.ones(len(i))
            for q in np.arange(.95,0,-.05):
                z=b&(np.abs(n1*lam[:,None]-N0[i]).max(1)>1);lam[z]=q
            x=n1*lam[:,None]-N0[i]
        fz=max(fz,(np.abs(x)>1).any(1).mean());y=np.round(np.clip(x,-1,1)*32767).astype(np.int16)
        D[s['indices']['bufferView']]=i.tobytes();D[s['values']['bufferView']]=y.tobytes();s['count']=len(i);a['componentType']=5122;a['normalized']=True;a['min']=np.minimum(y.min(0),0).tolist();a['max']=np.maximum(y.max(0),0).tolist();mh=max(mh,np.abs(y/32767-x)[np.abs(x).max(1)<=1].max())
out=bytearray()
for v,d in zip(bv,D):
    while len(out)%4:out.append(0)
    v['byteOffset']=len(out);v['byteLength']=len(d);out+=d
while len(out)%4:out.append(0)
eu=j.setdefault('extensionsUsed',[]);er=j.setdefault('extensionsRequired',[])
for e in(eu,er):
    if 'KHR_mesh_quantization' not in e:e.append('KHR_mesh_quantization')
j['buffers'][0]['byteLength']=len(out);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);g.b=out;g.h=struct.pack('<III',0x46546C67,2,20+len(js)+8+len(out))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(out),0x004E4942);g.save(sys.argv[2]);print(sys.argv[2][-14:],len(out),'taşan normal',round(fz,4),'hata',mh)
