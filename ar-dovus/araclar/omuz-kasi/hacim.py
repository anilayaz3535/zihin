# hacim koruyan omuz: kolun ve omzun içi noktalarla doldurulur, poz ARAP ile çözülür
import sys,json;sys.path.insert(0,'/tmp/claude-0/s/078024904778/scratchpad/omz')
from g import *;import igl;from scipy.spatial import cKDTree;from scipy.sparse import coo_matrix,diags;from scipy.sparse.linalg import splu
sm=lambda x:(lambda y:y*y*(3-2*y))(np.clip(x,0,1))
def AD(z): # Mixamo adları → ortak adlar
    if not z.startswith('mixamorig:'):return z
    z=z[10:]
    for x,y in(('Left','L_'),('Right','R_')):
        if z.startswith(x):
            k=z[len(x):];return y+({'Arm':'Upperarm','ForeArm':'Forearm','Shoulder':'Clavicle'}.get(k,k.replace('HandIndex','Index').replace('HandMiddle','Middle').replace('HandRing','Ring').replace('HandPinky','Pinky').replace('HandThumb','Thumb')))
    return z
class Hacim:
    def __init__(s,f,sd,h=.0075,RT=.95,T1=.8,EK=.25,mod='omuz'):
        s.mod=mod
        s.g=g=G(f);P=g.get(g.A['POSITION']).astype(float);F=g.get(g.p['indices']).reshape(-1,3).astype(int);J=g.get(g.A['JOINTS_0']).astype(int);W=g.get(g.A['WEIGHTS_0']).astype(float);W/=W.sum(1,keepdims=1);nm=g.nm=[AD(z) for z in g.nm]
        s.P,s.F,s.J,s.W=P,F,J,W;u,ix,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();s.inv=inv;f=inv[F];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
        WD=np.zeros((len(P),len(nm)));np.add.at(WD,(np.repeat(np.arange(len(P)),4),J.ravel()),W.ravel());Wu=np.zeros((len(u),len(nm)));np.add.at(Wu,inv,WD);Wu/=Wu.sum(1,keepdims=1)
        a,e=g.at(sd+'_Upperarm'),g.at(sd+'_Forearm');v=e-a;l=np.linalg.norm(v);v/=l;s.a,s.l,s.v=a,l,v;sg=np.sign(a[0])
        arm=[i for i,z in enumerate(nm) if z.startswith(sd+'_') and any(k in z for k in('Upperarm','ShoulderShare','Forearm','Elbow','Hand','Thumb','Index','Middle','Ring','Pinky'))];wa=Wu[:,arm].sum(1)
        r=np.linalg.norm(u-a,axis=1)/l;t=(u-a)@v/l;bol=(u[:,0]*sg>0)&(r<2.0)
        serb=(u[:,0]*sg>.02)&(((wa>.5)&(t<T1))|((wa<=.5)&(r<RT)))&(r<1.6)
        h_=g.at(sd+'_Hand');s.e=e;s.v2=v2=h_-e;s.l2=l2=np.linalg.norm(v2);v2/=l2;tf=lambda X:(X-e)@v2/l2
        if mod=='dirsek':
            bol=(u[:,0]*sg>0)&(np.linalg.norm(u-e,axis=1)<.95*l);on=lambda X,w,t:(w>.6)&(t>.5)&(tf(X)<.5)&(np.linalg.norm(X-e,axis=1)<.75*l)&(X[:,0]*sg>.02);serb=on(u,wa,t)
        lo,hi=u[serb].min(0)-.05,u[serb].max(0)+.05;gx=np.stack(np.meshgrid(*[np.arange(a_,b_,h) for a_,b_ in zip(lo,hi)],indexing='ij'),-1).reshape(-1,3)
        ic=lambda X:np.abs(np.asarray(igl.fast_winding_number(u,f.astype(np.int64),X)))>.5
        X=gx[ic(gx)];tr=cKDTree(u);d,k=tr.query(X);X=X[(d>.45*h)&(u[k][:,0]*sg>0)];d,k=tr.query(X,k=6);w=1/(d+1e-4)**2;w/=w.sum(1,keepdims=1);WX=(Wu[k]*w[...,None]).sum(1)
        wx=WX[:,arm].sum(1);tx=(X-a)@v/l;rx=np.linalg.norm(X-a,axis=1)/l;dx=np.linalg.norm(X-a-np.outer(tx*l,v),axis=1)
        fx=(X[:,0]*sg>.02)&(((wx>.5)&(tx<T1))|((wx<=.5)&(rx<RT)))
        if mod=='omuz':kem=(dx<EK*.05)&(tx>.1)&(tx<1);WX[kem]=0;WX[kem,nm.index(sd+'_Upperarm')]=1;fx&=~kem
        else:
            fx=on(X,wx,tx);d2=np.linalg.norm(X-e-np.outer(tf(X)*l2,v2),axis=1);k1=(dx<.013)&(tx<.93);k2=(d2<.012)&(tf(X)>.1)
            for k_,b in((k1,'_Upperarm'),(k2,'_Forearm')):WX[k_]=0;WX[k_,nm.index(sd+b)]=1;fx&=~k_
        s.V=np.vstack([u,X]);s.WV=np.vstack([Wu,WX]);s.serb=np.r_[serb,fx];s.nu=len(u)
        # bağlar: yüzey kenarları + iç noktalar (yalnız gövdenin içinden geçen)
        E=[np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]])];tx_=cKDTree(X);pr=tx_.query_pairs(h*1.5,output_type='ndarray');E.append(pr+len(u))
        su=np.where(bol)[0];d,k=tx_.query(u[su],k=8);ok=d<2.2*h;q=np.c_[np.repeat(su,8)[ok.ravel()],k.ravel()[ok.ravel()]+len(u)];E.append(q)
        E1=np.vstack(E[1:]);m=np.vstack([s.V[E1[:,0]]*c+s.V[E1[:,1]]*(1-c) for c in(.35,.5,.65)]);o=ic(m).reshape(3,-1).all(0)|(np.arange(len(E1))>=len(pr))&ic(m).reshape(3,-1)[1:].any(0)*False;E1=E1[o]
        E=np.vstack([E[0],E1]);E=np.unique(np.sort(E,1),axis=0);E=E[s.serb[E].any(1)];s.E=E;print(sd,'yüzey',serb.sum(),'iç',len(X),'serbest',s.serb.sum(),'bağ',len(E),'en az',np.bincount(E.ravel(),minlength=len(s.V))[s.serb].min())
        from scipy.sparse.csgraph import connected_components
        for tur in range(3): # gövdeye bağı olmayan parça en yakın bağlı yüzeyle birlikte gider
            _,kb=connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(len(s.V),)*2),directed=False);tut=np.zeros(kb.max()+1,bool);tut[kb[~s.serb]]=True;bos=s.serb&~tut[kb]
            if not bos.any():break
            ok_=np.where(tut[kb]&(np.arange(len(s.V))<len(u))&s.serb)[0];b_=np.where(bos)[0];d,k=cKDTree(s.V[ok_]).query(s.V[b_],k=4);E=np.vstack([E,np.c_[np.repeat(b_,4),ok_[k.ravel()]]]);E=np.unique(np.sort(E,1),axis=0);print('bağsız',len(b_),'en uzak mm',round(d[:,0].max()*1e3,1))
        s.E=E
        N=len(s.V);i=np.r_[E[:,0],E[:,1]];j=np.r_[E[:,1],E[:,0]];s.i,s.j=i,j;s.w=np.ones(len(i));L=(diags(np.bincount(i,s.w,N))-coo_matrix((s.w,(i,j)),(N,N))).tocsr();fr=s.serb;s.Lb=L[fr][:,~fr];s.lu=splu(L[fr][:,fr].tocsc());s.u,s.f,s.Wu,s.wa,s.arm=u,f,Wu,wa,arm
    def lbs(s,M,W=None):
        W=s.WV if W is None else W;T=np.einsum('nk,kij->nij',W,M);return np.einsum('nij,nj->ni',T[:,:3,:3],s.V[:len(W)])+T[:,:3,3]
    def coz(s,M,it=60,yum=.25,Y0=None,R0=None):
        Y=s.lbs(M);R=R0
        if Y0 is not None:Y[s.serb]=Y0[s.serb]
        N=len(Y);V=s.V;i,j=s.i,s.j;D=V[i]-V[j];fr=s.serb;deg=np.maximum(np.bincount(i,minlength=N),1)[:,None,None]
        for n in range(it):
            d=Y[i]-Y[j];C=np.zeros((N,3,3));np.add.at(C,i,np.einsum('ni,nj->nij',D,d))
            if R is not None:  # komşu dönüşleriyle yumuşatma: şekil bölge bölge kırılmaz
                A=np.zeros((N,3,3));np.add.at(A,i,R[j]);C/=deg;s2=np.trace(np.einsum('nji,njk->nik',C,C),axis1=1,axis2=2)**.5;C=C+yum*s2[:,None,None]*np.transpose(A/deg,(0,2,1))
            U,_,Vt=np.linalg.svd(C);R=np.transpose(Vt,(0,2,1))@np.transpose(U,(0,2,1));b=np.linalg.det(R)<0;Vt[b,2]*=-1;R[b]=np.transpose(Vt[b],(0,2,1))@np.transpose(U[b],(0,2,1))
            e=.5*np.einsum('nij,nj->ni',R[i]+R[j],D);B=np.zeros((N,3));np.add.at(B,i,e);Z=s.lu.solve(B[fr]-s.Lb@Y[~fr]);h=np.abs(Z-Y[fr]).max();Y=Y.copy();Y[fr]=Z
        return Y,R
def matr(o):return np.array([o[b] for b in o['__sira']]).reshape(-1,4,4).transpose(0,2,1)
def ciz(ad,seri,F,yon=((0,1),),boy=620):
    # hızlı ön izleme: gölgeli yüzey
    from PIL import Image;L=[]
    for Y in seri:
        for a in(0,40,180):
            c,s_=np.cos(np.radians(a)),np.sin(np.radians(a));Q=Y@np.array([[c,0,s_],[0,1,0],[-s_,0,c]]);S=1500;x=(Q[:,0])*S+boy/2;y=boy*.62-(Q[:,1]-.70)*S;zb=np.full((boy,boy),-9.);im=np.full((boy,boy),40.);T=Q[F];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=1)+1e-12
            vn=np.zeros_like(Q);[np.add.at(vn,F[:,k],np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0])) for k in range(3)];vn/=np.linalg.norm(vn,axis=1,keepdims=1)+1e-12;li=np.array([-.4,.6,.7]);li/=np.linalg.norm(li);sh=60+175*np.clip(vn@li,0,1)
            for tr in F[n[:,2]>0]:
                xs,ys=x[tr],y[tr];x0,x1,y0,y1=max(int(xs.min()),0),min(int(xs.max())+2,boy),max(int(ys.min()),0),min(int(ys.max())+2,boy)
                if x0>=x1 or y0>=y1:continue
                X,Yy=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1));d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
                if abs(d)<1e-9:continue
                l0=((ys[1]-ys[2])*(X-xs[2])+(xs[2]-xs[1])*(Yy-ys[2]))/d;l1=((ys[2]-ys[0])*(X-xs[2])+(xs[0]-xs[2])*(Yy-ys[2]))/d;l2=1-l0-l1;z=l0*Q[tr[0],2]+l1*Q[tr[1],2]+l2*Q[tr[2],2];m=(l0>=0)&(l1>=0)&(l2>=0)&(z>zb[y0:y1,x0:x1]);zb[y0:y1,x0:x1][m]=z[m];im[y0:y1,x0:x1][m]=(l0*sh[tr[0]]+l1*sh[tr[1]]+l2*sh[tr[2]])[m]
            L.append(im)
    n=3;Image.fromarray(np.vstack([np.hstack(L[k:k+n]) for k in range(0,len(L),n)]).astype(np.uint8)).save(ad)
if __name__=='__main__':
    N=int(sys.argv[1]);poz=sys.argv[2];R=json.load(open(f'p{N-1}.json'));M=matr(R[f'{N-1}:{poz}']);f=f'/home/user/zihin/ar-dovus/fighter{N}.glb';Y=None
    for sd in'LR':
        h=Hacim(f,sd);y=h.lbs(M)[:h.nu];
        if Y is None:Y=y.copy();O=y.copy()
        q=h.serb[:h.nu];Y[q]=h.coz(M)[0][:h.nu][q]
    ciz(f'on_{N}.png',[h.u,O,Y],h.f);np.save(f'y_{N}.npy',Y)
