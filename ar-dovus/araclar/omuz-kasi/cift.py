# üst üste binmiş çift üçgenleri ve sıfır alanlıları bulur (YAZ=dizin verilirse ayıklar): python3 cift.py dizin N...
import sys,os;sys.path.insert(0,'../omz')
from g import *;from collections import defaultdict
for n in sys.argv[2:]:
    g=G(f'{sys.argv[1]}/fighter{n}.glb');P=g.get(g.A['POSITION']).astype(float);ac=g.j['accessors'][g.p['indices']];F=g.get(g.p['indices']).reshape(-1,3);u,inv=np.unique(np.round(P,5),axis=0,return_inverse=True);f=inv.ravel()[F.astype(int)]
    bos=(f[:,0]==f[:,1])|(f[:,1]==f[:,2])|(f[:,2]==f[:,0]);sil=bos.copy();gr=defaultdict(list);ks=defaultdict(int)
    for t in np.where(~bos)[0]:
        x=f[t];gr[tuple(sorted(x))].append(t)
        for k in range(3):ks[tuple(sorted((x[k],x[(k+1)%3])))]+=1
    par=lambda t:(lambda x:(x.index(min(x)),x))(f[t].tolist())
    don=lambda t:(lambda i,x:x[(i+1)%3]<x[(i+2)%3])(*par(t))
    ters=ayni=tek=0;N=g.get(g.A['NORMAL']).astype(float);ar=0
    for k,l in gr.items():
        if len(l)<2:continue
        A=[t for t in l if don(t)];B=[t for t in l if not don(t)]
        for L in(A,B): # aynı yöne bakan kopya: biri kalsın
            while len(L)>1:sil[L.pop()]=True;ayni+=1
        if A and B:
            e=[tuple(sorted(x)) for x in((k[0],k[1]),(k[1],k[2]),(k[0],k[2]))];ar+=np.linalg.norm(np.cross(u[k[1]]-u[k[0]],u[k[2]]-u[k[0]]))/2*1e6
            if all(ks[x]-2!=1 for x in e) and any(ks[x]>2 for x in e):sil[A[0]]=sil[B[0]]=True;ters+=1
            else:
                c=lambda t:np.cross(P[F[t,1]]-P[F[t,0]],P[F[t,2]]-P[F[t,0]])@N[F[t]].sum(0)
                sil[A[0] if c(A[0])<c(B[0]) else B[0]]=True;tek+=1
    print(n,'üçgen',len(F),'sıfır alan',bos.sum(),'aynı yön kopya',ayni,'ters çift (ikisi)',ters,'ters çift (biri)',tek,'alan mm2',round(ar))
    if os.environ.get('YAZ'):
        F2=F[~sil];v=g.j['bufferViews'][ac['bufferView']];o=v.get('byteOffset',0)+ac.get('byteOffset',0);r=F2.astype(F.dtype).tobytes();g.b[o:o+len(r)]=r;ac['count']=int(F2.size);ac.pop('min',0);ac.pop('max',0);g.save(f"{os.environ['YAZ']}/fighter{n}.glb")
