# python3 uret.py giriş_dizin çıkış_dizin N... : omuz kası şekillerini (morph) modele gömer
import sys;from hacim import *
gi,ci=sys.argv[1:3];K0=[np.array(k)/np.linalg.norm(k) for k in json.load(open('/tmp/claude-0/s/078024904778/scratchpad/kas/anahtar.json'))]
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
def dirM(h,q,sd): # dirsek: üst kol yerinde, ön kol q kadar bükük (oyundaki LimbSkin'in aynısı)
    nm=h.g.nm;M=np.tile(np.eye(4),(len(nm),1,1));A=lambda R,c=None,o=0:np.block([[R,((h.e if c is None else c)-R@(h.e if c is None else c)+o)[:,None]],[np.zeros((1,3)),np.ones((1,1))]]);R=don(q);phi=burul(q,h.v2);sw=R@eks(h.v2,-phi)
    r=next((x.get('extras',{}).get('r',0) for x in h.g.j['nodes'] if x.get('name')==sd+'_ElbowShareBone'),0)
    d=sw@h.v;c=np.clip(d@h.v,-1,1);n=h.v-d;m=np.linalg.norm(n);o=n/m*r*1.1*(1-np.sqrt((1+c)/2)) if m>1e-4 else 0
    tr=np.trace(sw);w=np.sqrt(max(1+tr,1e-9))/2;hq=np.r_[np.array([sw[2,1]-sw[1,2],sw[0,2]-sw[2,0],sw[1,0]-sw[0,1]])/(4*w),w];hs=don((hq+np.r_[0,0,0,1])/np.linalg.norm(hq+np.r_[0,0,0,1]))
    for i in h.arm:
        z=nm[i]
        if 'Upperarm' in z and 'Twist02' not in z or 'ShoulderShare' in z:continue
        M[i]=A(hs,o=o) if 'ElbowShare' in z else A(sw) if 'UpperarmTwist02' in z else A(R@eks(h.v2,-phi/2)) if 'ForearmTwist01' in z else A(R)
    return M,2*np.arccos(np.clip(hq[3],-1,1))
def norm(Y,f):
    n=np.zeros_like(Y);c=np.cross(Y[f[:,1]]-Y[f[:,0]],Y[f[:,2]]-Y[f[:,0]]);[np.add.at(n,f[:,k],c) for k in range(3)];return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=1),1e-12)
def duz(h,y,q_): # koltuk altı kırıkları: yüzey komşularıyla yumuşatılır, hacim korunur (Taubin); yalnız eklem çevresinde ve en çok bükülen yerde
    f=h.f;E=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);E=np.unique(np.sort(E,1),axis=0);i=np.r_[E[:,0],E[:,1]];j=np.r_[E[:,1],E[:,0]];nu=len(y);deg=np.maximum(np.bincount(i,minlength=nu),1)[:,None]
    ort=lambda x:(lambda s:(np.add.at(s,i,x[j]),s/deg)[1])(np.zeros_like(x))
    r=np.linalg.norm(h.u-h.a,axis=1)/h.l;n0,n1=norm(h.u,f),norm(y,f)
    kir=np.linalg.norm(ort(y)-y-0*y,axis=1)-np.linalg.norm(ort(h.u)-h.u,axis=1);a0=np.maximum(np.linalg.norm(n1[i]-n1[j],axis=1)-np.linalg.norm(n0[i]-n0[j],axis=1),0);k=np.zeros(nu);np.maximum.at(k,i,a0) # bağlamaya göre yeni kırıklık
    w=sm((k-.15)/.35)
    for _ in range(3):w=np.maximum(w,ort(w[:,None])[:,0])
    w=np.maximum(w,.45*sm((.95-r)/.3)) # omuz başı: hafif
    q_=q_&(np.bincount(i,minlength=nu)>0) # hiçbir üçgene bağlı olmayan nokta yerinde kalır
    w=(w*sm((1.05-r)/.3)*q_)[:,None]
    for _ in range(12):y=y+.55*w*(ort(y)-y);y=y-.5*w*(ort(y)-y)
    for tur in range(6): # ters dönmüş (içi dışına çıkmış) üçgenler: çevresi düzleşene dek yumuşat
        c=np.cross(y[f[:,1]]-y[f[:,0]],y[f[:,2]]-y[f[:,0]]);al=np.linalg.norm(c,axis=1);n=norm(y,f)
        for _ in range(6):n=ort(n)*.6+n*.4
        t=((c*n[f].mean(1)).sum(1)<.1*al*np.linalg.norm(n[f].mean(1),axis=1))&q_[f].any(1);z=np.zeros(nu);z[np.unique(f[t])]=1;z*=q_&(r<1.1)
        if tur==0:print('ters',int(t.sum()),end=' → ');iyi=(t.sum(),y)
        elif t.sum()<iyi[0]:iyi=(t.sum(),y)
        else:break
        if not z.any():break
        for _ in range(2):z=np.maximum(z,ort(z[:,None])[:,0]*.9)
        z=(z*q_)[:,None]
        for _ in range(12):y=y+.6*z*(ort(y)-y)
    print(int(iyi[0]),end=' ')
    return iyi[1]
def yarim(q,t):
    a=2*np.arccos(np.clip(q[3],-1,1));v=q[:3]/max(np.linalg.norm(q[:3]),1e-9);return np.r_[v*np.sin(a*t/2),np.cos(a*t/2)]
if __name__=='__main__':
  for n in map(int,sys.argv[3:]):
    f=f'{gi}/fighter{n}.glb';hedef=[];g=G(f);N0=g.get(g.A['NORMAL']).astype(float);N0/=np.maximum(np.linalg.norm(N0,axis=1,keepdims=1),1e-9)
    KS=json.load(open('/tmp/claude-0/s/078024904778/scratchpad/kas/kisi.json'))[str(n-1)];m_=np.array([1,-1,-1,1]);kl,kr=np.array(KS['ko']['L'][0]),np.array(KS['ko']['R'][0])*m_
    K=[K0[0],np.array(KS['s']['L'][0]),kl if kl[3]<kr[3] else kr]+K0[2:];K+=[np.array(KS['z'])] if 'z' in KS else [];ek=[]
    for sd,m2 in(('L',np.ones(4)),('R',m_)):
        for p_ in('s','ko','gard'):
            q=np.array(KS[p_][sd][1])*m2
            if q[3]<.9:ek.append(q[:3]/np.linalg.norm(q[:3]))
    ek=np.mean(ek,0);ek/=np.linalg.norm(ek);DK=[np.r_[ek*np.sin(np.radians(a_)/2),np.cos(np.radians(a_)/2)] for a_ in(70,125)];ACI=[]
    for sd,mod in(('L','omuz'),('R','omuz'),('L','dirsek'),('R','dirsek')):
        h=Hacim(f,sd,mod=mod,h=.0075 if mod=='omuz' else .006);nu=h.nu;g0=norm(h.u,h.f);q_=h.serb[:nu];POZ=(lambda q:pozM(h,q,sd)) if mod=='omuz' else (lambda q:dirM(h,q,sd)[0])
        for q in(K[1:] if mod=='omuz' else DK):
            q=q*([1,-1,-1,1] if sd=='R' else [1,1,1,1]);
            if mod=='dirsek' and sd=='L':ACI.append(float(dirM(h,q,sd)[1]))
            Y=None;R=None;ad=max(1,int(np.ceil(2*np.degrees(np.arccos(q[3]))/45)))
            for t in np.arange(1,ad+1)/ad:Y,R=h.coz(POZ(yarim(q,t)),Y0=Y,R0=R,it=25 if t<1 else 60)
            M=POZ(q);T=np.einsum('nk,kij->nij',h.Wu,M)[:,:3,:3];L=h.lbs(M,h.Wu);Y=Y.copy();y=np.where(q_[:,None],Y[:nu],L)
            if mod=='omuz':y=duz(h,y,q_)
            Y[:nu]=y;d=np.where(q_[:,None],Y[:nu]-L,0)
            U,s,Vt=np.linalg.svd(T);s=np.maximum(s,.35);Ti=np.einsum('nji,nj,nkj->nik',Vt,1/s,U);dp=np.einsum('nij,nj->ni',Ti,d)
            Y2=np.where(q_[:,None],Y[:nu],L);g1=norm(Y2,h.f);yak=np.zeros(nu,bool);yak[np.unique(h.f[q_[h.f].any(1)])]=True
            # normal: bağlama yönünden yeni yöne en kısa dönüş, asıl normale uygulanır
            a,b=g0[h.inv],g1[h.inv];c=(a*b).sum(1,keepdims=1);cr=np.cross(a,b);n1=N0*c+np.cross(cr,N0)+cr*((cr*N0).sum(1,keepdims=1)/np.maximum(1+c,.05));n1/=np.maximum(np.linalg.norm(n1,axis=1,keepdims=1),1e-9)
            ters=np.maximum(sm((.2-c)/.6),sm((.4-(N0*a).sum(1,keepdims=1))/.4));ters=ters*(n not in(4,));n1=n1*(1-ters)+b*ters;n1/=np.maximum(np.linalg.norm(n1,axis=1,keepdims=1),1e-9) # katlanmış yerde asıl yön güvenilmez: yeni yüzeyin yönü
            dn=np.einsum('nij,nj->ni',Ti[h.inv],n1)-N0;dn[~yak[h.inv]]=0;hedef.append((dp[h.inv],np.clip(dn,-2,2)));print(n,sd,mod,'en çok kayma',np.abs(dp).max().round(3),flush=True)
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
    p['targets']=tg;g.j['meshes'][0]['weights']=[0]*len(tg);g.j['meshes'][0].setdefault('extras',{})['kas']=[k.tolist() for k in K[1:]];g.j['meshes'][0]['extras']['dir']=ACI
    while len(g.b)%4:g.b.append(0)
    g.j['buffers'][0]['byteLength']=len(g.b);js=json.dumps(g.j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);g.h=struct.pack('<III',0x46546C67,2,20+len(js)+8+len(g.b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(g.b),0x004E4942);g.save(f'{ci}/fighter{n}.glb');print(n,'boy',len(g.b))
