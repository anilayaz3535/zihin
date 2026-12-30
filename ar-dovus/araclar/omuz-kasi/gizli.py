# kol gövdeye değerken gizli kalan yüzey: kabartma düzlenir (hepsi), renk çevre tenle kaynaşır (RENK=1). python3 gizli.py giriş çıkış N...
import sys,os;sys.argv0=sys.argv[:];sys.path.insert(0,'../omz')
from parla import *;from scipy.sparse import coo_matrix,diags;from scipy.sparse.linalg import spsolve;import igl
from hacim import AD
sm=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1));RENK=set(os.environ.get('RENK','').split(','))
def tex(g,ad):
    m=g.j['materials'][0];k=(m['normalTexture'] if ad=='n' else m['pbrMetallicRoughness']['baseColorTexture'])['index'];t=g.j['textures'][k];ix=t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source'));v=g.j['bufferViews'][g.j['images'][ix]['bufferView']];return ix,Image.open(io.BytesIO(bytes(g.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))).convert('RGB')
def yaz(A,U,F,al,fn): # üçgen başına köşe ağırlıklı doku yazımı
    H,Wd=A.shape[:2];O=A.copy();W=np.zeros((H,Wd))
    for f in F[(al[F]>0).any(1)]:
        p=U[f]*[Wd,H];x0,y0=np.floor(p.min(0)).astype(int)-1;x1,y1=np.ceil(p.max(0)).astype(int)+2
        if x1-x0>400 or y1-y0>400:continue
        X,Y=np.meshgrid(np.arange(max(x0,0),min(x1,Wd)),np.arange(max(y0,0),min(y1,H)));T=np.array([p[1]-p[0],p[2]-p[0]]).T;D=np.linalg.det(T)
        if abs(D)<1e-6 or not X.size:continue
        w=np.linalg.inv(T)@np.stack([X.ravel()+.5-p[0,0],Y.ravel()+.5-p[0,1]]);w0=np.stack([1-w.sum(0),w[0],w[1]],1);en=np.array([np.linalg.norm(p[2]-p[1]),np.linalg.norm(p[2]-p[0]),np.linalg.norm(p[1]-p[0])]);tol=1.3*en/abs(D);ic=(w0>-1e-6).all(1);m=(w0>-tol).all(1);yy,xx=Y.ravel()[m],X.ravel()[m];ic=ic[m];w1=np.clip(w0[m],0,1);w1/=w1.sum(1,keepdims=1)
        yz=ic|(W[yy,xx]==0);yy,xx,w1,ic=yy[yz],xx[yz],w1[yz],ic[yz];a=(w1@al[f])[:,None];O[yy,xx]=A[yy,xx]*(1-a)+fn(f,w1)*a;W[yy[ic],xx[ic]]=1
    return O
for n in sys.argv0[3:]:
    g=G(f'{sys.argv0[1]}/fighter{n}.glb');nm=[AD(z) for z in g.nm];P=g.get(g.A['POSITION']).astype(float);U=g.get(g.A['TEXCOORD_0']).astype(float)%1;F=g.get(g.p['indices']).reshape(-1,3).astype(int);u,inv=np.unique(np.round(P,5),axis=0,return_inverse=True);inv=inv.ravel();f=inv[F];N=len(u);nr=np.zeros((N,3));c=np.cross(u[f[:,1]]-u[f[:,0]],u[f[:,2]]-u[f[:,0]]);[np.add.at(nr,f[:,k],c) for k in range(3)];nr/=np.maximum(np.linalg.norm(nr,axis=1,keepdims=1),1e-12)
    E=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);E=E[E[:,0]!=E[:,1]];Ad=coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(N,N)).tocsr();Ad=((Ad+Ad.T)>0).astype(float);dg=np.asarray(Ad.sum(1)).ravel()+1e-9;ort=lambda x:(Ad@x)/(dg if x.ndim==1 else dg[:,None])
    J=g.get(g.A['JOINTS_0']).astype(int);W=g.get(g.A['WEIGHTS_0']).astype(float);ki=np.array([any(k in z for k in('Upperarm','ShoulderShare','Forearm','Elbow')) for z in nm]);kw=np.zeros(N);kw[inv]=(W*ki[J]).sum(1)/W.sum(1);w=np.zeros(N)
    for sd in'LR':
        a,e=[g.at(g.nm[nm.index(sd+x)]) for x in('_Upperarm','_Forearm')];v=e-a;l=np.linalg.norm(v);sg=np.sign(a[0]);t=(u-a)@v/l/l;ce=a+v*np.clip(t,0,1)[:,None];ic=(u[:,0]-ce[:,0])*sg/l;yk=np.where((u[:,0]*sg>.03)&(np.linalg.norm(u-a,axis=1)<1.15*l)&(t>.0)&(ic<.12))[0]
        # gizlilik: normal yönündeki yarım küreden kısa ışınlar
        rng=np.random.RandomState(3);D=rng.normal(size=(24,3));D/=np.linalg.norm(D,axis=1,keepdims=1);h=np.zeros(len(yk));v0,e1,e2=u[f[:,0]],u[f[:,1]]-u[f[:,0]],u[f[:,2]]-u[f[:,0]]
        for d in D:
            s=np.sign(nr[yk]@d)[:,None];dd=d*s;o=u[yk]+nr[yk]*.0015;r=igl.ray_mesh_intersect if False else None
            hh=np.zeros(len(yk),bool)
            for s_ in(1,-1):
                m=s[:,0]==s_;q=o[m];dv=d*s_;hc=np.cross(dv,e2);A_=(e1*hc).sum(1);ok=abs(A_)>1e-12;V,H_,A2,B1,B2=v0[ok],hc[ok],A_[ok],e1[ok],e2[ok]
                for k0 in range(0,len(q),200):
                    q0=q[k0:k0+200,None]-V[None];uu=(q0*H_).sum(2)/A2;m1=(uu>=0)&(uu<=1);qq=np.cross(q0,B1[None]);vv=(qq@dv)/A2;tt=(qq*B2[None]).sum(2)/A2;hh[np.where(m)[0][k0:k0+200]]=(m1&(vv>=0)&(uu+vv<=1)&(tt>1e-5)&(tt<.045)).any(1)
            h+=hh
        w[yk]=np.maximum(w[yk],h/len(D))
    g0=w.copy();w=sm((w-.38)/.25)
    for _ in range(3):w=np.maximum(w,ort(w)*.98)
    for _ in range(3):w=.5*w+.5*ort(w)
    al=w[inv];ix,im=tex(g,'n');A=np.asarray(im).astype(float);A=yaz(A,U,F,np.clip(al*1.0,0,1),lambda f_,w1:np.array([128,128,255.]));b=io.BytesIO();Image.fromarray(A.round().astype(np.uint8)).save(b,'WEBP',quality=95,method=6);yeni={ix:b.getvalue()};ek=''
    if n in RENK:
        ib,ima=tex(g,'b');A=np.asarray(ima).astype(float);H,Wd=A.shape[:2];B=np.asarray(ima.filter(ImageFilter.GaussianBlur(2)))[np.clip((U[:,1]*H).astype(int),0,H-1),np.clip((U[:,0]*Wd).astype(int),0,Wd-1)].astype(float);C=np.zeros((N,3));cn=np.bincount(inv,minlength=N);[np.add.at(C[:,j],inv,B[:,j]) for j in range(3)];C/=cn[:,None]
        # tam gizli yer + kol altındaki lekeler: çevreden yayılarak doldurulur
        k=w>.35
        if os.environ.get('KOYU'):k=(kw+(w>.2)>.3)&(C.sum(1)<float(os.environ['KOYU']));k&=(np.abs(u[:,0])>.07)&(u[:,1]>.66);print('simsiyah',k.sum(),end=' ') # dövmeye dokunma: yalnız boyasız (siyah) yer
        if os.environ.get('LEKE'):
            for sd in'LR':
                a,e=[g.at(g.nm[nm.index(sd+x)]) for x in('_Upperarm','_Forearm')];v=e-a;l=np.linalg.norm(v);sg=np.sign(a[0]);t=(u-a)@v/l/l;ce=a+v*np.clip(t,0,1)[:,None];ic=(u[:,0]-ce[:,0])*sg/l;bl=(u[:,0]*sg>0)&(kw>.4)&(t>.05)&(t<float(os.environ.get('TM','.7')))&(ic<.12);re=np.median(C[(u[:,0]*sg>0)&(kw>.6)&(t>.1)&(t<.6)&(ic>.05)],0);k|=bl&(C.sum(1)<.85*re.sum())&(C.sum(1)>.3*re.sum());
            for _ in range(2):k|=(Ad@k.astype(float)>0)&(kw>.2)&(C.sum(1)>.45*re.sum())
        if os.environ.get('DIK'): # tek başına kalmış, komşusuna benzemeyen üçgenler
            sap=np.abs(B-C[inv]).sum(1)/np.maximum(C[inv].sum(1),1);kk=np.zeros(N,bool);kk[inv[(sap>.22)&(kw[inv]>.3)]]=True;k|=kk;print('dikiş',kk.sum(),end=' ')
        ped=(not os.environ.get('KOYU'))&~k&(C.sum(1)<.45*np.median(C[(kw>.4)].sum(1)));k&=~ped;Ag=diags((~ped).astype(float))@Ad@diags((~ped).astype(float));L=diags(np.asarray(Ag.sum(1)).ravel()+1e-6)-Ag;C2=C.copy();C2[k]=spsolve(L[k][:,k].tocsc(),Ag[k][:,~k]@C[~k]);a2=k.astype(float);a2=a2 if os.environ.get('KOYU') else np.maximum(a2,ort(a2)*.5)
        for _ in range(0 if os.environ.get('KOYU') else 4):C2=np.where((k|ped)[:,None],C2,C2*.5+.5*ort(C2)) # sınırda renk geçişi
        A=yaz(A,U,F,a2[inv],lambda f_,w1:w1@C2[inv[f_]]);b=io.BytesIO();Image.fromarray(A.clip(0,255).round().astype(np.uint8)).save(b,'WEBP',quality=95,method=6);yeni[ib]=b.getvalue();ek=f'renk {k.sum()}'
    e=len(g.b);paket(g,yeni);g.save(f'{sys.argv0[2]}/fighter{n}.glb');print(n,'gizli',(g0>.45).sum(),'düz',(w>.5).sum(),ek,'boy',e>>10,len(g.b)>>10,im.size,flush=True)
