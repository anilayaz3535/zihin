# geniş kol kumaşı (samuray): kemik payları komşularla yumuşatılır. python3 kumas.py giriş çıkış N
import sys;sys.path.insert(0,'../omz')
from g import *;from hacim import AD;from scipy.spatial import cKDTree;from scipy.sparse import coo_matrix,diags
gi,ci,n=sys.argv[1:4];g=G(f'{gi}/fighter{n}.glb');P=g.get(g.A['POSITION']).astype(float);J=g.get(g.A['JOINTS_0']).astype(int);W=g.get(g.A['WEIGHTS_0']).astype(float);W/=W.sum(1,keepdims=1);F=g.get(g.p['indices']).reshape(-1,3).astype(int);nm=[AD(z) for z in g.nm]
u,ix,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();N=len(u);D=np.zeros((N,len(nm)));np.add.at(D,(inv[np.repeat(np.arange(len(P)),4)],J.ravel()),W.ravel());D/=D.sum(1,keepdims=1)
f=inv[F];E=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);uz=cKDTree(u).query_pairs(.009,output_type='ndarray');E=np.vstack([E,uz]);A=coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(N,N)).tocsr();A=((A+A.T)>0).astype(float);A=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
kf=np.array([any(k in z for k in('Hand','Thumb','Index','Mid','Ring','Pinky','ForearmTwist02')) for z in nm]);b=lambda x,a,c:np.clip((x-a)/(c-a),0,1)
bol=b(abs(u[:,0]),.075,.10)*b(u[:,1],.40,.44)*(1-b(u[:,1],.60,.66))*((D*kf).sum(1)<.3);D0=D.copy();
for _ in range(40):D=D*(1-.7*bol[:,None])+.7*bol[:,None]*(A@D)
D=D[inv];jj=np.argsort(-D,1)[:,:4];ww=np.take_along_axis(D,jj,1);ww/=ww.sum(1,keepdims=1);m=bol[inv]>0;print(n,'yumuşayan',m.sum(),'atılan pay en çok',round(1-np.take_along_axis(D,jj,1)[m].sum(1).min(),3))
J2=J.copy();W2=W.copy();J2[m]=jj[m];W2[m]=ww[m];g.put(g.A['JOINTS_0'],J2);g.put(g.A['WEIGHTS_0'],W2);g.save(f'{ci}/fighter{n}.glb')
