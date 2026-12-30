# python3 yuvar.py giriş çıkış N... : eğri yüzeyde seyrek kalan kenarları böler (PN eğrisi); kenar çizgisi köşeli görünmez. Köşeler yerinde kalır, doku aynı.
import sys,json,struct;sys.path.insert(0,'/tmp/claude-0/s/078024904778/scratchpad/omz')
from g import *
gi,ci=sys.argv[1:3];ES=float(__import__('os').environ.get('ES','.0006'))
def tur(P,N,U,J,W,F,C):
    u,inv=np.unique(np.round(P,5),axis=0,return_inverse=True);inv=inv.ravel();n=np.zeros_like(u);np.add.at(n,inv,N);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=1),1e-9)
    E=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);G=np.sort(inv[E],1);ge,gi_=np.unique(G,axis=0,return_inverse=True);gi_=gi_.ravel();cnt=np.bincount(gi_)
    a,b=ge.T;d=u[b]-u[a];na,nb=n[a],n[b];o=((d*nb).sum(1,keepdims=1)*nb-(d*na).sum(1,keepdims=1)*na)/8;h=np.linalg.norm(o,axis=1);l=np.linalg.norm(d,axis=1)
    c=np.ones(len(u),bool);c[inv]=C;bol=(cnt==2)&(h>ES)&((na*nb).sum(1)>.5)&c[a]&c[b]&(l>.006);o*=np.minimum(1,.12*l/np.maximum(h,1e-9))[:,None]
    e,ei=np.unique(E,axis=0,return_inverse=True);ei=ei.ravel();ek=np.zeros(len(e),int);ek[ei]=gi_;s=bol[ek];yeni=np.full(len(e),-1);yeni[s]=len(P)+np.arange(s.sum());i,j=e[s].T;k=ek[s]
    pm=(u[ge[k,0]]+u[ge[k,1]])/2+o[k];nm=N[i]+N[j];nm/=np.maximum(np.linalg.norm(nm,axis=1,keepdims=1),1e-9)
    JJ=np.hstack([J[i],J[j]]);WW=np.hstack([W[i],W[j]])/2
    for q in range(8): # aynı kemik iki kez: birleştir
        for r in range(q):m=(JJ[:,q]==JJ[:,r])&(WW[:,q]>0);WW[m,r]+=WW[m,q];WW[m,q]=0
    t=np.argsort(-WW,axis=1)[:,:4];wj=np.take_along_axis(JJ,t,1);ww=np.take_along_axis(WW,t,1);ww/=ww.sum(1,keepdims=1)
    P2=np.vstack([P,pm]);N2=np.vstack([N,nm]);U2=np.vstack([U,(U[i]+U[j])/2]);J2=np.vstack([J,wj]);W2=np.vstack([W,ww]);C2=np.r_[C,np.ones(len(pm),bool)]
    m=yeni[ei].reshape(3,-1).T;R=[]
    for (a,b,c_),(x,y,z) in zip(F,m):
        v=[a,b,c_];q=[x,y,z];ns=sum(t>=0 for t in q)
        if ns==0:R.append(v)
        elif ns==3:R+=[[a,x,z],[x,b,y],[z,y,c_],[x,y,z]]
        else:
            if ns==1:r=next(t for t in range(3) if q[t]>=0)
            else:r=next(t for t in range(3) if q[(t+2)%3]<0)
            v=v[r:]+v[:r];q=q[r:]+q[:r]
            if ns==1:R+=[[v[0],q[0],v[2]],[q[0],v[1],v[2]]]
            else: # q0,q1 bölünür; kısa köşegen
                R.append([q[0],v[1],q[1]])
                if np.linalg.norm(P2[v[0]]-P2[q[1]])<np.linalg.norm(P2[q[0]]-P2[v[2]]):R+=[[v[0],q[0],q[1]],[v[0],q[1],v[2]]]
                else:R+=[[v[0],q[0],v[2]],[q[0],q[1],v[2]]]
    return P2,N2,U2,J2,W2,np.array(R),C2,s.sum()
if __name__=='__main__':
  for n in sys.argv[3:]:
    g=G(f'{gi}/fighter{n}.glb');A=g.A;assert set(A)<={'POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0'},A
    x={k:g.get(A[k]).astype(float) for k in A};P,N,U,J,W=[x[k] for k in('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')];W=W/W.sum(1,keepdims=1);F=g.get(g.p['indices']).reshape(-1,3).astype(int);J=J.astype(int)
    nm=g.nm;kol=np.array([any(k in z.replace(':','') for k in('arm','Arm','Shoulder','Elbow','Clavicle')) for z in nm]);el=np.array([any(k in z for k in('Head','Thumb','Index','Middle','Ring','Pinky','Eye','Jaw','Foot','Toe')) for z in nm]);C=(W*kol[J]).sum(1)>.2;C&=(W*el[J]).sum(1)<.3
    nv,nf=len(P),len(F);P,N,U,J,W,F,C,a=tur(P,N,U,J,W,F,C);P,N,U,J,W,F,C,b=tur(P,N,U,J,W,F,C);assert len(P)<65535
    # eski görünümlerin yerine yenilerini yaz (kullanılmayan baytlar atılır)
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
    j['buffers'][0]['byteLength']=len(yb);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);g.h=struct.pack('<III',0x46546C67,2,20+len(js)+8+len(yb))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(yb),0x004E4942);g.b=yb;g.save(f'{ci}/fighter{n}.glb');print(n,nv,'→',len(P),'üçgen',nf,'→',len(F),a,b,len(yb)>>10,'KB')
