# python3 uret.py giriş_dizin çıkış_dizin N... : omuz kası şekillerini (morph) modele gömer
import sys;from hacim import *
gi,ci=sys.argv[1:3];K=[np.array(k)/np.linalg.norm(k) for k in json.load(open(__import__('os').path.join(sys.path[0],'anahtar.json')))]
def don(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def eks(v,a):return don(np.r_[np.sin(a/2)*v,np.cos(a/2)])
def burul(q,v):
    d=q[:3]@v;w=q[3]
    if w<0:d,w=-d,-w
    return 2*np.arctan2(d,w)*sm((np.hypot(d,w)-.12)/.35)
def pozM(h,q,sd):
    nm=h.g.nm;M=np.tile(np.eye(4),(len(nm),1,1));A=lambda R:np.block([[R,(h.a-R@h.a)[:,None]],[np.zeros((1,3)),np.ones((1,1))]]);R=don(q);psi=burul(q,h.v)
    for i in h.arm:
        z=nm[i];M[i]=A(R@eks(h.v,-.8*psi)) if 'UpperarmTwist01' in z else A(R@eks(h.v,-.4*psi)) if 'ShoulderShare' in z else A(R)
    return M
def norm(Y,f):
    n=np.zeros_like(Y);c=np.cross(Y[f[:,1]]-Y[f[:,0]],Y[f[:,2]]-Y[f[:,0]]);[np.add.at(n,f[:,k],c) for k in range(3)];return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=1),1e-12)
def yarim(q,t):
    a=2*np.arccos(np.clip(q[3],-1,1));v=q[:3]/max(np.linalg.norm(q[:3]),1e-9);return np.r_[v*np.sin(a*t/2),np.cos(a*t/2)]
if __name__=='__main__':
  for n in map(int,sys.argv[3:]):
    f=f'{gi}/fighter{n}.glb';hedef=[];g=G(f);N0=g.get(g.A['NORMAL']).astype(float);N0/=np.maximum(np.linalg.norm(N0,axis=1,keepdims=1),1e-9)
    for sd in'LR':
        h=Hacim(f,sd);nu=h.nu;g0=norm(h.u,h.f);q_=h.serb[:nu]
        for q in K[1:]:
            q=q*([1,-1,-1,1] if sd=='R' else [1,1,1,1]);Y=None;R=None;ad=max(1,int(np.ceil(2*np.degrees(np.arccos(q[3]))/45)))
            for t in np.arange(1,ad+1)/ad:Y,R=h.coz(pozM(h,yarim(q,t),sd),Y0=Y,R0=R,it=25 if t<1 else 60)
            M=pozM(h,q,sd);T=np.einsum('nk,kij->nij',h.Wu,M)[:,:3,:3];L=h.lbs(M,h.Wu);d=np.where(q_[:,None],Y[:nu]-L,0)
            U,s,Vt=np.linalg.svd(T);s=np.maximum(s,.35);Ti=np.einsum('nji,nj,nkj->nik',Vt,1/s,U);dp=np.einsum('nij,nj->ni',Ti,d)
            Y2=np.where(q_[:,None],Y[:nu],L);g1=norm(Y2,h.f);yak=np.zeros(nu,bool);yak[np.unique(h.f[q_[h.f].any(1)])]=True
            # normal: bağlama yönünden yeni yöne en kısa dönüş, asıl normale uygulanır
            a,b=g0[h.inv],g1[h.inv];c=(a*b).sum(1,keepdims=1);cr=np.cross(a,b);n1=N0*c+np.cross(cr,N0)+cr*((cr*N0).sum(1,keepdims=1)/np.maximum(1+c,.05));n1/=np.maximum(np.linalg.norm(n1,axis=1,keepdims=1),1e-9)
            dn=np.einsum('nij,nj->ni',Ti[h.inv],n1)-N0;dn[~yak[h.inv]]=0;hedef.append((dp[h.inv],np.clip(dn,-2,2)));print(n,sd,'en çok kayma',np.abs(dp).max().round(3),flush=True)
    # morph'ları seyrek yaz
    nv=len(N0);bv=g.j['bufferViews'];ac=g.j['accessors'];p=g.p;tg=[]
    def ekle(b):
        while len(g.b)%4:g.b.append(0)
        o=len(g.b);g.b.extend(b);bv.append({'buffer':0,'byteOffset':o,'byteLength':len(b)});return len(bv)-1
    for dp,dn in hedef:
        t={}
        for ad,x,e in(('POSITION',dp,2e-5),('NORMAL',dn,.01)):
            i=np.where(np.abs(x).max(1)>e)[0]
            if not len(i):i=np.array([0])
            z=x[i].astype(np.float32);a={'componentType':5126,'count':nv,'type':'VEC3','sparse':{'count':len(i),'indices':{'bufferView':ekle(i.astype(np.uint16).tobytes()),'componentType':5123},'values':{'bufferView':ekle(z.tobytes())}}};full=np.zeros((nv,3),np.float32);full[i]=z;a['min']=full.min(0).tolist();a['max']=full.max(0).tolist();ac.append(a);t[ad]=len(ac)-1
        tg.append(t)
    p['targets']=tg;g.j['meshes'][0]['weights']=[0]*len(tg);g.j['meshes'][0].setdefault('extras',{})['kas']=[k.tolist() for k in K[1:]]
    while len(g.b)%4:g.b.append(0)
    g.j['buffers'][0]['byteLength']=len(g.b);js=json.dumps(g.j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);g.h=struct.pack('<III',0x46546C67,2,20+len(js)+8+len(g.b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(g.b),0x004E4942);g.save(f'{ci}/fighter{n}.glb');print(n,'boy',len(g.b))
