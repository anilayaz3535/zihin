# Kullanıcının örnek videosundan (ffmpeg -ss 9.5 ile alınan kare: v2/f9.5.png) temiz arka plan çıkarır → bg-temiz.png (sonra deniz-varlik.py → zemin.webp)
import cv2, numpy as np
f = cv2.imread('v2/f9.5.png').astype(np.float32)
x0,x1 = 72,618
TOP, CUT, END = 112, 898, 1176
c = f[TOP:CUT, x0:x1].copy(); Hc, Wc = c.shape[:2]
# istiridye + tahta + gösterge: tek maske, küçük ölçekte birlikte doldurulur (çevredeki su, ışık ve balıklardan)
m = np.zeros((Hc,Wc), np.uint8)
cv2.rectangle(m,(180-x0,0),(525-x0,392-TOP),255,-1); cv2.rectangle(m,(72-x0,412-TOP),(132-x0,830-TOP),255,-1); cv2.rectangle(m,(120-x0,390-TOP),(590-x0,842-TOP),255,-1)
m = cv2.dilate(m, np.ones((21,21),np.uint8))
k=8; cs = cv2.resize(c.astype(np.uint8), None, fx=1/k, fy=1/k, interpolation=cv2.INTER_AREA); ms = cv2.resize(m,(cs.shape[1],cs.shape[0]),interpolation=cv2.INTER_NEAREST)
fb = cv2.GaussianBlur(cv2.resize(cv2.inpaint(cs, ms, 12, cv2.INPAINT_TELEA),(Wc,Hc),interpolation=cv2.INTER_CUBIC).astype(np.float32),(0,0),14)
mf = cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),10)[...,None]; c = c*(1-mf)+fb*mf
# alt: videonun alt bölümü; düğmeler/küre/çubuk silinip yerine ortadaki temiz kum-ışık dokusu (aynalı döşeme)
a = f[842:1176, x0:x1].astype(np.uint8).copy(); mm = np.zeros(a.shape[:2], np.uint8)
def R2(p0,q0,p1,q1): cv2.rectangle(mm,(p0-x0,q0-842),(p1-x0,q1-842),255,-1)
R2(150,900,270,958); cv2.circle(mm,(205-x0,1015-842),82,255,-1); R2(160,1055,250,1095); R2(380,935,475,1070); R2(495,935,598,1070); R2(115,1112,580,1176)
mm = cv2.dilate(mm, np.ones((31,31),np.uint8))
o = cv2.inpaint(a, mm, 9, cv2.INPAINT_NS).astype(np.float32)
d = f[965:1100,285:370]; d2 = np.hstack([d, d[:, ::-1]]); d4 = np.vstack([d2, d2[::-1]])
til = np.tile(d4, (3, 5, 1))[:a.shape[0], :a.shape[1]]; til = cv2.GaussianBlur(til, (0,0), 1.5)
mf2 = cv2.GaussianBlur(mm.astype(np.float32)/255, (0,0), 14)[...,None]
o = a*(1-mf2) + (cv2.GaussianBlur(o,(0,0),6)*0.35 + til*0.65)*mf2
b = o[CUT-842:]
out = np.vstack([c, b])
out[Hc-12:Hc+12] = cv2.GaussianBlur(out[Hc-24:Hc+24],(0,0),5)[12:36]
out = np.clip(out,0,255).astype(np.uint8)
cv2.imwrite('bg-temiz.png', out); cv2.imwrite('bg-temiz.jpg', out, [cv2.IMWRITE_JPEG_QUALITY, 84]); print(out.shape)
