# ince yarıkları kapatır, üst üste binmiş çift/ters üçgenleri atar: python3 kapat.py giriş çıkış N...
import sys,json,struct;sys.path.insert(0,'../omz')
from g import *;from collections import defaultdict;from delik import halkalar
gi,ci=sys.argv[1:3]
def ucgenle(q): # en küçük alanlı bölme
    n=len(q);A=lambda i,k,j:np.linalg.norm(np.cross(q[k]-q[i],q[j]-q[i]))/2+1e-7*(np.linalg.norm(q[i]-q[j])+np.linalg.norm(q[i]-q[k])+np.linalg.norm(q[k]-q[j]));M={};K={}
    for i in range(n-1):M[i,i+1]=0
    for s in range(2,n):
        for i in range(n-s):
            j=i+s;M[i,j],K[i,j]=min((M[i,k]+M[k,j]+A(i,k,j),k) for k in range(i+1,j))
    R=[];st=[(0,n-1)]
    while st:
        i,j=st.pop()
        if j-i<2:continue
        k=K[i,j];R.append((i,k,j));st+=[(i,k),(k,j)]
    return R
def yakin(P,r=1.2e-4): # aynı nokta sayılacak kadar yakın köşeler tek konuma çekilir
    from scipy.spatial import cKDTree;from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    u,inv=np.unique(P,axis=0,return_inverse=True);inv=inv.ravel();e=cKDTree(u).query_pairs(r,output_type='ndarray');k,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(u),)*2),directed=False);c=np.zeros((k,3));np.add.at(c,l,u);c/=np.bincount(l)[:,None];y=c[l][inv];print('çekilen',len(u)-k,'en çok mm',round(np.linalg.norm(y-P,axis=1).max()*1e3,2),end=' ');return y
def temiz(W,J,nm): # gövdeye ait noktada dirsek/ön kol payı olmaz (kol yandayken bele değen yer kolla sürüklenmesin)
    g_=np.array([any(k in z for k in('Spine','Waist','Pelvis','Hips','Thigh','UpLeg')) for z in nm]);d_=np.array([any(k in z for k in('UpperarmTwist02','Elbow','Forearm','ForeArm','Hand')) for z in nm]);W=W/W.sum(1,keepdims=1);t=(W*g_[J]).sum(1);d=(W*d_[J]).sum(1);x=np.clip((t-.5)/.15,0,1);f=1-x*x*(3-2*x);print('kol payı silinen',int(((f<.5)&(d>.05)).sum()),end=' ');W=np.where(d_[J],W*f[:,None],W);return W/W.sum(1,keepdims=1)
def cift(P,N,F):
    u,inv=np.unique(np.round(P,5),axis=0,return_inverse=True);f=inv.ravel()[F];sil=(f[:,0]==f[:,1])|(f[:,1]==f[:,2])|(f[:,2]==f[:,0]);gr=defaultdict(list);ks=defaultdict(int)
    for t in np.where(~sil)[0]:
        x=f[t];gr[tuple(sorted(x))].append(t)
        for k in range(3):ks[tuple(sorted((x[k],x[(k+1)%3])))]+=1
    def don(t):x=f[t].tolist();i=x.index(min(x));return x[(i+1)%3]<x[(i+2)%3]
    c=lambda t:np.cross(P[F[t,1]]-P[F[t,0]],P[F[t,2]]-P[F[t,0]])@N[F[t]].sum(0)
    for k,l in gr.items():
        if len(l)<2:continue
        A=[t for t in l if don(t)];B=[t for t in l if not don(t)]
        for L in(A,B):
            while len(L)>1:sil[L.pop()]=True
        if A and B:
            e=[tuple(sorted(x)) for x in((k[0],k[1]),(k[1],k[2]),(k[0],k[2]))]
            alan=np.linalg.norm(np.cross(u[k[1]]-u[k[0]],u[k[2]]-u[k[0]]))/2*1e6
            if all(ks[x]-2!=1 for x in e) and (any(ks[x]>2 for x in e) or alan<60):sil[A[0]]=sil[B[0]]=True # alan<60 mm2: boşta duran yaprak
            else:sil[A[0] if c(A[0])<c(B[0]) else B[0]]=True
    return F[~sil],int(sil.sum())
for n in sys.argv[3:]:
    g=G(f'{gi}/fighter{n}.glb');A=g.A;x={k:g.get(A[k]).astype(float) for k in A};P,N,U,J,W=[x[k] for k in('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')];F=g.get(g.p['indices']).reshape(-1,3).astype(int);J=J.astype(int);P=yakin(P);W=temiz(W,J,g.nm) if n!="4" else W;F,s=cift(P,N,F);u,inv,L=halkalar(P,F);nm=g.nm;kf=np.array([any(k in z for k in('Head','Eye','Jaw','Teeth','Tongue','Thumb','Index','Mid','Ring','Pinky')) for z in nm]);by=defaultdict(list);[by[i].append(k) for k,i in enumerate(inv)];yP=[];yF=[];nv=len(P);kp=0
    from PIL import Image,ImageFilter;import io
    m_=g.j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index'];t_=g.j['textures'][m_];ix=t_.get('source',t_.get('extensions',{}).get('EXT_texture_webp',{}).get('source'));v_=g.j['bufferViews'][g.j['images'][ix]['bufferView']];T_=np.asarray(Image.open(io.BytesIO(bytes(g.b[v_.get('byteOffset',0):v_.get('byteOffset',0)+v_['byteLength']]))).convert('RGB').filter(ImageFilter.GaussianBlur(1))).astype(float)
    renk=lambda q:T_[int(np.clip(q[1]%1*T_.shape[0],0,T_.shape[0]-1)),int(np.clip(q[0]%1*T_.shape[1],0,T_.shape[1]-1))]
    for l in L:
        if not 3<=len(l)<=12:continue
        q=u[l]
        if np.linalg.norm(q.max(0)-q.min(0))>.075:continue
        if np.mean([(W[by[i][0]]*kf[J[by[i][0]]]).sum()/W[by[i][0]].sum()>.5 for i in l])>.5:continue
        kp+=1
        for t in ucgenle(q):
            iv=[l[k] for k in t];en=(9,None)
            for a in by[iv[0]]:
                b_=min(by[iv[1]],key=lambda k:np.abs(U[k]-U[a]).sum());c_=min(by[iv[2]],key=lambda k:np.abs(U[k]-U[a]).sum());m=max(np.abs(U[b_]-U[a]).sum(),np.abs(U[c_]-U[a]).sum())
                if m<en[0]:en=(m,(a,b_,c_))
            d=max(np.linalg.norm(u[iv[a]]-u[iv[b]]) for a,b in((0,1),(1,2),(0,2)))
            uy=False
            if en[0]<2.2*d+.004: # aradaki doku da ten/kumaş olmalı (ada dışındaki siyah boşluğa düşmesin)
                c3=[renk(U[z]) for z in en[1]];ic=[renk(np.dot(w,U[list(en[1])])) for w in((1/3,1/3,1/3),(.5,.5,0),(0,.5,.5),(.5,0,.5))];uy=max(np.abs(x-np.mean(c3,0)).max() for x in ic)<max(40,1.5*max(np.abs(x-np.mean(c3,0)).max() for x in c3))
            if uy:yF.append(en[1])
            else: # ayrı kaplama adaları: tek ten rengi
                ad=[z for i_ in l for z in by[i_]];C_=np.array([renk(U[z]) for z in ad]);se=ad[int(np.abs(C_-np.median(C_,0)).sum(1).argmin())];a=en[1];yF.append(tuple(nv+len(yP)+k for k in range(3)));yP+=[(a[k],se) for k in range(3)]
    if yP:
        k,r=np.array(yP).T;P=np.vstack([P,P[k]]);N=np.vstack([N,N[k]]);J=np.vstack([J,J[k]]);W=np.vstack([W,W[k]]);U=np.vstack([U,U[r]])
    nf=len(F);F=np.vstack([F,np.array(yF,int).reshape(-1,3)]);F=F.astype(int);F,s2=cift(P,N,F);print(n,'son ayıklama',s2,'atılan',s,'kapanan yarık',kp,'yeni üçgen',len(yF),'yeni köşe',len(yP),'kalan halka',len(halkalar(P,F)[2]),flush=True)
    j=g.j;yaz={A['POSITION']:(P.astype(np.float32),5126,'VEC3'),A['NORMAL']:(N.astype(np.float32),5126,'VEC3'),A['TEXCOORD_0']:(U.astype(np.float32),5126,'VEC2'),A['JOINTS_0']:(J.astype(np.uint8 if J.max()<256 else np.uint16),5121 if J.max()<256 else 5123,'VEC4'),A['WEIGHTS_0']:(W.astype(np.float32),5126,'VEC4'),g.p['indices']:(F.astype(np.uint16).ravel(),5123,'SCALAR')}
    bv=j['bufferViews'];ac=j['accessors'];kul=set()
    yb=bytearray();ybv=[];es={}
    def ek(by,**k):
        while len(yb)%4:yb.append(0)
        ybv.append(dict(buffer=0,byteOffset=len(yb),byteLength=len(by),**k));yb.extend(by);return len(ybv)-1
    for i,q in enumerate(ac):
        if i in yaz:
            v,ct,ty=yaz[i];ac[i]=q={'componentType':ct,'count':len(v),'type':ty,'bufferView':ek(v.tobytes(),target=34963 if ty=='SCALAR' else 34962)}
            if i==A['POSITION']:q['min']=v.min(0).tolist();q['max']=v.max(0).tolist()
        elif 'bufferView' in q:
            o=q['bufferView']
            if o not in es:es[o]=ek(bytes(g.b[bv[o].get('byteOffset',0):][:bv[o]['byteLength']]),**{k:bv[o][k] for k in('byteStride','target') if k in bv[o]})
            q['bufferView']=es[o]
    for im in j.get('images',[]):
        o=im['bufferView']
        if o not in es:es[o]=ek(bytes(g.b[bv[o].get('byteOffset',0):][:bv[o]['byteLength']]))
        im['bufferView']=es[o]
    j['bufferViews']=ybv
    while len(yb)%4:yb.append(0)
    j['buffers'][0]['byteLength']=len(yb);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);g.h=struct.pack('<III',0x46546C67,2,20+len(js)+8+len(yb))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(yb),0x004E4942);g.b=yb;g.save(f'{ci}/fighter{n}.glb')
