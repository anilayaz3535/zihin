# kolun dönme noktası: üst kolun orta çizgisi omuza uzatılır, yüzeyin altına humerus başı kadar girilir
import sys;sys.path.insert(0,'../omz')
from g import *;from hacim import AD
def isin(P,F):
    v0,v1,v2=P[F[:,0]],P[F[:,1]],P[F[:,2]];e1,e2=v1-v0,v2-v0
    def ray(s,d,son=False):
        h=np.cross(d,e2);A=(e1*h).sum(1);A=np.where(abs(A)<1e-14,1e-14,A);q=s-v0;u=(q*h).sum(1)/A;w=np.cross(q,e1);v=w@d/A;t=(e2*w).sum(1)/A;m=(u>=0)&(v>=0)&(u+v<=1)&(t>1e-4);return (t[m].max() if son else t[m].min()) if m.any() else np.nan
    return ray
def bul(g):
    P=g.get(g.A['POSITION']).astype(float);F=g.get(g.p['indices']).reshape(-1,3).astype(int);nm=[AD(z) for z in g.nm];at=lambda b:np.linalg.inv(g.I[nm.index(b)].T)[:3,3];ray=isin(P,F);o={}
    for sd in'LR':
        a,e=at(sd+'_Upperarm'),at(sd+'_Forearm');c0,ax=e.copy(),(a-e)/np.linalg.norm(a-e);
        for it in range(6):
            C=[];R=[]
            for t in np.linspace(.015,.075,6): # dirsekten omuza doğru
                c=c0+ax*t;b1=np.cross(ax,[0,0,1.]);b1/=np.linalg.norm(b1);b2=np.cross(ax,b1);
                for _ in range(3):
                    rs=[(r_:=ray(c,x),x) for q in np.arange(0,2*np.pi,np.pi/6) for x in[np.cos(q)*b1+np.sin(q)*b2]];rr=np.array([r for r,_ in rs]);ok=rr<.055
                    if ok.sum()<8:break
                    md=np.median(rr[ok]);rr=np.where(ok,rr,md);c=c+sum(r*x for r,(_,x) in zip(rr,rs))/len(rs)*1.0
                C.append(c);R.append(np.nanmedian(rr))
            C=np.array(C);m=C.mean(0);_,_,V=np.linalg.svd(C-m);y=V[0]*np.sign(V[0]@ax);ax=.5*ax+.5*y;ax/=np.linalg.norm(ax)
        r=np.median(R);X=C[-1];D=ray(X,ax,son=False);o[sd]=dict(a=a,e=e,ax=ax,X=X,r=r,ust=X+ax*D)
    return P,F,o
if __name__=='__main__':
    from PIL import Image,ImageDraw
    I=Image.new('RGB',(7*300,3*300));d=ImageDraw.Draw(I)
    for n in range(1,22):
        g=G(f'yv/fighter{n}.glb');P,F,o=bul(g);ox,oy=(n-1)%7*300,(n-1)//7*300;f=lambda p:(ox+150+p[0]*620,oy+280-(p[1]-.52)*750)
        pts=[f(p) for p in P[(P[:,1]>.52)&(P[:,1]<.9)&(abs(P[:,0])<.24)]];d.point(pts,fill=(90,90,110))
        for sd in'LR':
            q=o[sd];Dp=min(max(1.15*q['r'],.027),.036);y=q['ust']-q['ax']*Dp;q['y']=y
            for p,c in((q['a'],'red'),(y,'lime'),(q['e'],'yellow'),(q['ust'],'cyan')):x_,y_=f(p);d.ellipse((x_-4,y_-4,x_+4,y_+4),fill=c)
        d.text((ox+5,oy+5),str(n));print(n,'eski',o['L']['a'].round(3),'yeni L',o['L']['y'].round(3),'R',o['R']['y'].round(3),'r',round(o['L']['r'],3),round(o['R']['r'],3),'fark mm',round(np.linalg.norm(o['L']['y']-o['L']['a'])*1000),round(np.linalg.norm(o['R']['y']-o['R']['a'])*1000))
    I.save('../ref/zz.jpg',quality=92)
