# Kullanıcının örnek videosundan (ffmpeg -ss 9.5 ile alınan kare: v2/f9.5.png) su altı teması görselleri çıkarır.
# Çıktılar gorsel/deniz/ klasörüne kopyalanır; sonra araclar/deniz-gorsel.py.
import cv2, numpy as np
f=cv2.imread('v2/f9.5.png')
# ---- istiridye ----
s=f[110:400,180:530].copy()
B,G,R=[s[...,i].astype(int) for i in range(3)]
m=(((B-R)<45)&(R>105)).astype(np.uint8)*255
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((11,11),np.uint8))
m[:16,:140]=0; m[:16,212:]=0; m[:12,:]=0
# dışarıdan dolgu: kenara bağlı olmayan delikleri doldur
ff=m.copy(); h,w=m.shape; msk=np.zeros((h+2,w+2),np.uint8); cv2.floodFill(ff,msk,(0,0),128)
m[ff==0]=255
# en büyük bileşen
n,lab,st,_=cv2.connectedComponentsWithStats(m); k=1+np.argmax(st[1:,cv2.CC_STAT_AREA]); m=np.where(lab==k,255,0).astype(np.uint8)
m=cv2.erode(m,np.ones((3,3),np.uint8)); a=cv2.GaussianBlur(m,(0,0),1.2)
# yazıyı sil
lum=(0.3*R+0.59*G+0.11*B)
tm=np.zeros_like(m); ys,xs=slice(68,180),slice(58,290)
sub=((lum<165)&(R<190)).astype(np.uint8)[ys,xs]*255; tm[ys,xs]=sub
tm=cv2.dilate(tm,np.ones((5,5),np.uint8))
s2=cv2.inpaint(s,tm,6,cv2.INPAINT_TELEA)
# iç bölgeyi biraz yumuşat (yazı izleri kalmasın)
ic=np.zeros_like(m); cv2.ellipse(ic,(175,122),(118,58),0,0,360,255,-1); icf=cv2.GaussianBlur(ic.astype(np.float32)/255,(0,0),6)[...,None]
s2=(s2*(1-icf*0.7)+cv2.GaussianBlur(s2,(0,0),3)*icf*0.7).astype(np.uint8)
# sınır kutusu
ys_,xs_=np.where(m>0); y0,y1,x0,x1=ys_.min(),ys_.max()+1,xs_.min(),xs_.max()+1
out=np.dstack([s2,a])[y0:y1,x0:x1]
out=cv2.resize(out,None,fx=1.5,fy=1.5,interpolation=cv2.INTER_CUBIC)
cv2.imwrite('kabuk.webp',out,[cv2.IMWRITE_WEBP_QUALITY,90]); cv2.imwrite('kabuk.png',out)
print('kabuk',out.shape,(x0,y0,x1,y1))
# önizleme koyu zeminde
pv=np.full((out.shape[0],out.shape[1],3),(60,20,20),np.uint8); al=out[...,3:]/255.0; pv=(out[...,:3]*al+pv*(1-al)).astype(np.uint8); cv2.imwrite('kabuk-pv.png',pv)
# ---- alt panel ----
a2=f[900:1190,90:620].copy()
alpha=np.full(a2.shape[:2],255,np.uint8)
for y in range(24): alpha[y,:]=int(255*y/24)
out2=np.dstack([a2,alpha]); out2=cv2.resize(out2,None,fx=1.5,fy=1.5,interpolation=cv2.INTER_CUBIC)
cv2.imwrite('altpanel.webp',out2,[cv2.IMWRITE_WEBP_QUALITY,86]); print('alt',out2.shape)
# ---- arka plan ----
bg=cv2.imread('bg-temiz.png'); cv2.imwrite('zemin.webp',bg,[cv2.IMWRITE_WEBP_QUALITY,82])
import os; [print(x, os.path.getsize(x)) for x in ['kabuk.webp','altpanel.webp','zemin.webp']]
