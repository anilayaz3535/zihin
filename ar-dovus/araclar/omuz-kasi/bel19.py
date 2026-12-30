# MMA 2'nin bel yanındaki içe katlanmış üçgenleri düzler (yalnız deri, yarıçap ~3,5 cm)
import sys;sys.path.insert(0,'../omz')
from g import *
g=G('yv/f19_ham.glb');iP,iN=g.A['POSITION'],g.A['NORMAL'];P=g.get(iP).astype(float);N=g.get(iN).astype(float);F=g.get(g.p['indices']).reshape(-1,3).astype(int)
u,inv=np.unique(np.round(P,5),axis=0,return_inverse=True);inv=inv.ravel();f=inv[F];E=np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0);E=E[E[:,0]!=E[:,1]];i=np.r_[E[:,0],E[:,1]];j=np.r_[E[:,1],E[:,0]];dg=np.bincount(i,minlength=len(u))[:,None]
sm=lambda x:(lambda y:y*y*(3-2*y))(np.clip(x,0,1));w=np.zeros(len(u))
for sg in(1,-1):w=np.maximum(w,sm((.036-np.linalg.norm((u-[sg*.0865,.603,-.003])*[1,1,.8],axis=1))/.012))
w*=sm((u[:,1]-.577)/.006);u0=u.copy();sil=lambda u:np.c_[np.hypot(u[:,0],u[:,2]+.02),np.arctan2(abs(u[:,0]),u[:,2]+.02),u[:,1]];SG=np.sign(u[:,0]);u=sil(u)
for n in range(60):
    s=np.zeros_like(u);np.add.at(s,i,u[j]);u=u+(s/dg-u)*(w*.7)[:,None]
u=np.where((w>0)[:,None],np.c_[u[:,0]*np.sin(u[:,1])*SG,u[:,2],u[:,0]*np.cos(u[:,1])-.02],u0);print('kayma',np.abs(u-u0).max(),(w>0).sum())
n=np.zeros_like(u);c=np.cross(u[f[:,1]]-u[f[:,0]],u[f[:,2]]-u[f[:,0]]);[np.add.at(n,f[:,k],c) for k in range(3)];n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=1),1e-12)
for _ in range(4):
    s=n.copy();np.add.at(s,i,n[j]);s/=np.maximum(np.linalg.norm(s,axis=1,keepdims=1),1e-12);n=n*(1-w[:,None])+s*w[:,None]
P=np.where(w[inv][:,None]>0,u[inv],P);b=w[inv][:,None];N=N*(1-b)+n[inv]*b;N/=np.linalg.norm(N,axis=1,keepdims=1);g.put(iP,P);g.put(iN,N);g.save('yv/fighter19.glb')
