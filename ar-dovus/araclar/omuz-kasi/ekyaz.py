# omuz ve dirsek eklemlerini kolun gerçek ortasına taşır (yüzey aynı kalır): python3 ekyaz.py giriş çıkış N...
import sys,json,struct;sys.path.insert(0,'../omz')
from g import *;from hacim import AD;from eklem import isin
O=json.load(open('eklem.json'));E=json.load(open('dirsek.json'))
def dun(ns): # düğüm dünya matrisleri
    par={c:i for i,n in enumerate(ns) for c in n.get('children',[])};W={}
    def loc(n):
        M=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);M[:3,:3]=R*np.array(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M if 'matrix' not in n else np.array(n['matrix']).reshape(4,4).T
    def w(i):
        if i not in W:W[i]=(w(par[i]) if i in par else np.eye(4))@loc(ns[i])
        return W[i]
    return [w(i) for i in range(len(ns))],par
for n in sys.argv[3:]:
    g=G(f'{sys.argv[1]}/fighter{n}.glb');ns=g.j['nodes'];nm=[AD(z) for z in g.nm];ad={AD(x.get('name','')):i for i,x in enumerate(ns)};P=g.get(g.A['POSITION']).astype(float);F=g.get(g.p['indices']).reshape(-1,3).astype(int);ray=isin(P,F);W0,par=dun(ns)
    jn=g.j['skins'][0]['joints'];I=g.I.copy();k=[np.linalg.inv(I[q].T) for q in range(len(jn))];print(n,end=' ')
    # deri uzayı → düğüm uzayı (sabit kök dönüşümü)
    q0=nm.index('L_Upperarm');K=W0[jn[q0]]@I[q0].T
    def orta(p,sn):
        p=p.copy()
        for _ in range(4):
            a,b=ray(p,np.array([0,0,1.])),ray(p,np.array([0,0,-1.]))
            if np.isnan(a) or np.isnan(b):break
            p[2]+=np.clip((a-b)/2,-.01,.01)
        return p
    yeni={}
    for s,sg in(('L',1),('R',-1)):
        a,e=k[nm.index(s+'_Upperarm')][:3,3],k[nm.index(s+'_Forearm')][:3,3];a2=a.copy();e2=e.copy()
        if n in O:a2[:2]=O[n][0]*sg,O[n][1];z=orta(a2,0);a2[2]=a[2]+np.clip(z[2]-a[2],-.012,.012)
        if n in E:e2[0]=E[n]*sg;z=orta(e2,0);e2[2]=e[2]+np.clip(z[2]-e[2],-.015,.015)
        print(s,a.round(3),'→',a2.round(3),e.round(3),'→',e2.round(3),end=' ')
        for b in('_Upperarm','_UpperarmTwist01','_ShoulderShareBone'):yeni[s+b]=a2
        for b in('_Forearm','_ForearmTwist01','_ForearmTwist02','_UpperarmTwist02','_ElbowShareBone'):yeni[s+b]=e2
    print()
    WT={}
    for i in range(len(ns)):WT[i]=W0[i].copy()
    for b,p in yeni.items():
        i=ad[b];assert abs(W0[i][:3,3]-(K@np.r_[k[nm.index(b)][:3,3],1])[:3]).max()<1e-3 if b in nm else True,(b,);WT[i][:3,3]=(K@np.r_[p,1])[:3]
        if b in nm:q=nm.index(b);M=k[q].copy();M[:3,3]=p;I[q]=np.linalg.inv(M).T
    for i in set(ad[b] for b in yeni)|{c for b in yeni for c in ns[ad[b]].get('children',[])}:
        L=np.linalg.inv(WT[par[i]])@WT[i];ns[i]['translation']=[float(x) for x in L[:3,3]]
    g.put(g.j['skins'][0]['inverseBindMatrices'],I.reshape(-1,16));js=json.dumps(g.j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);g.h=struct.pack('<III',0x46546C67,2,20+len(js)+8+len(g.b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(g.b),0x004E4942);g.save(f'{sys.argv[2]}/fighter{n}.glb')
    h=G(f'{sys.argv[2]}/fighter{n}.glb');W1,_=dun(h.j['nodes']);er=max(np.abs(W1[jn[q]]@h.I[q].T-W0[jn[q]]@g.get(g.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4)[q].T).max() for q in range(len(jn)));er2=max(np.abs(W1[jn[q]]@h.I[q].T-K).max() for q in range(len(jn)));print('   duruş hatası',round(er2,5))
