# üst kol bağlarını yeni eksene göre üç kemiğe yeniden böler (toplam aynı): python3 bol.py dizin N...
import sys;sys.path.insert(0,'../omz')
from g import *;from hacim import AD
sm=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1))
for n in sys.argv[2:]:
    f=f'{sys.argv[1]}/fighter{n}.glb';g=G(f);nm=[AD(z) for z in g.nm];q=g.get(g.A['POSITION']).astype(float);J=g.get(g.A['JOINTS_0']).astype(int);W=g.get(g.A['WEIGHTS_0']).astype(float);R=np.zeros((len(q),len(nm)));np.add.at(R,(np.repeat(np.arange(len(q)),4),J.ravel()),W.ravel());R/=R.sum(1,keepdims=1)
    for s in'LR':
        ua,fa,t1,om=[nm.index(s+x) for x in('_Upperarm','_Forearm','_UpperarmTwist01','_ShoulderShareBone')];s0,e0=g.at(g.nm[ua]),g.at(g.nm[fa]);t=(q-s0)@(e0-s0)/((e0-s0)**2).sum();x=R[:,[ua,t1,om]].sum(1)
        fam=[ua,fa,t1,om]+[i for i,z in enumerate(nm) if z.startswith((s+'_ForearmT',s+'_Elbow',s+'_UpperarmTwist02'))];kol=sm(R[:,fam].sum(1)/.5);k1=np.clip((t-.05)/.37,0,1)*kol;k2=np.clip((t-.42)/.43,0,1)*kol;R[:,t1]=x*(1-k1);R[:,om]=x*(k1-k2);R[:,ua]=x*k2
    o=np.argsort(-R,1)[:,:4];w=np.take_along_axis(R,o,1);w/=w.sum(1,keepdims=1);o=np.where(w>1e-4,o,0);w=np.where(w>1e-4,w,0);w/=w.sum(1,keepdims=1);g.put(g.A['JOINTS_0'],o);g.put(g.A['WEIGHTS_0'],w);g.save(f)
