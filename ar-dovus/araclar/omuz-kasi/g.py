import json,struct,numpy as np
T={5126:np.float32,5123:np.uint16,5121:np.uint8,5125:np.uint32,5120:np.int8,5122:np.int16}
class G:
    def __init__(s,f):
        d=open(f,'rb').read();l=struct.unpack('<I',d[12:16])[0];s.j=json.loads(d[20:20+l]);s.h=d[:28+l];s.b=bytearray(d[28+l:])
        s.nm=[s.j['nodes'][k]['name'] for k in s.j['skins'][0]['joints']];p=s.j['meshes'][0]['primitives'][0];s.p=p;s.A=p['attributes']
        s.I=s.get(s.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4)
    def info(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=T[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];sz=c*np.dtype(t).itemsize
        return a,t,c,sz,v.get('byteOffset',0)+a.get('byteOffset',0),v.get('byteStride',0) or sz
    def get(s,i):
        a,t,c,sz,o,st=s.info(i);r=np.frombuffer(bytes(s.b[o:o+st*(a['count']-1)+sz]),np.uint8);r=np.lib.stride_tricks.as_strided(r,(a['count'],sz),(st,1)).copy().view(t)
        return r.astype(float)/np.iinfo(t).max if a.get('normalized') else r
    def put(s,i,x):
        a,t,c,sz,o,st=s.info(i)
        if a.get('normalized'):x=np.round(x*np.iinfo(t).max)
        x=np.ascontiguousarray(x.astype(t))
        for k in range(a['count']):s.b[o+k*st:o+k*st+sz]=x[k].tobytes()
    def save(s,f):open(f,'wb').write(s.h+bytes(s.b))
    def at(s,b):return np.linalg.inv(s.I[s.nm.index(b)].T)[:3,3]
