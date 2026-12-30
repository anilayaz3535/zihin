import sys,os;sys.path.insert(0,'../omz')
from g import *;from collections import defaultdict
def halkalar(P,F,yv=5):
    u,inv=np.unique(np.round(P,yv),axis=0,return_inverse=True);f=inv.ravel()[F.astype(int)];f_=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,2]!=f[:,0])];y=defaultdict(int)
    for x in f_:
        for k in range(3):a,b=x[k],x[(k+1)%3];y[(a,b)]+=1
    nx=defaultdict(list)
    for (a,b),c in y.items():
        for _ in range(c-y.get((b,a),0)):nx[b].append(a) # deliğin kenarı ters yönde gezilir
    L=[]
    for s in list(nx):
        while nx[s]:
            yol=[s];x=s
            while nx[x]:
                x=nx[x].pop()
                if x in yol:i=yol.index(x);L.append(yol[i:]);yol=yol[:i+1]
                else:yol.append(x)
    return u,inv.ravel(),L
if __name__=='__main__':
    for n in sys.argv[2:]:
        g=G(f'{sys.argv[1]}/fighter{n}.glb');P=g.get(g.A['POSITION']).astype(float);F=g.get(g.p['indices']).reshape(-1,3);u,inv,L=halkalar(P,F);J=g.get(g.A['JOINTS_0']).astype(int);W=g.get(g.A['WEIGHTS_0']).astype(float);bn=np.zeros(len(u),int);bn[inv]=J[np.arange(len(J)),W.argmax(1)];o=[]
        for l in L:
            if len(l)<3:continue
            q=u[l];c=q.mean(0);a=np.linalg.norm(sum(np.cross(q[i]-c,q[(i+1)%len(q)]-c) for i in range(len(q))))/2*1e6;d=np.linalg.norm(q.max(0)-q.min(0))*1000
            if d>4 and a>15:o.append((round(a),len(l),round(d),c.round(2).tolist(),g.nm[np.bincount(bn[l]).argmax()].replace('CC_Base_','')))
        o.sort(reverse=True);print(n,'halka',len(L),'büyük',len(o),*[str(x) for x in o[:9]],sep='\n   ' if o else ' ')
