# STEP->GLB(OCC) -> formato compacto da célula: posições int16, índices, arestas pré-calculadas, gzip.
import json, struct, sys, re, gzip
import numpy as np, trimesh, fast_simplification
src, out = sys.argv[1], sys.argv[2]
f=open(src,'rb').read()
L=struct.unpack('<I',f[12:16])[0]; J=json.loads(f[20:20+L]); BIN=f[20+L+8:]
nodes=J['nodes']; meshes=J['meshes']; acc=J['accessors']; bv=J['bufferViews']
CT={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}; NC={'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}
def read(i):
    a=acc[i]; v=bv[a['bufferView']]; off=v.get('byteOffset',0)+a.get('byteOffset',0)
    n=NC[a['type']]; arr=np.frombuffer(BIN,dtype=CT[a['componentType']],count=a['count']*n,offset=off)
    return arr.reshape(-1,n) if n>1 else arr
def mat(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    M=np.eye(4); t=n.get('translation',[0,0,0]); x,y,z,w=n.get('rotation',[0,0,0,1]); s=n.get('scale',[1,1,1])
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M[:3,:3]=R*np.array(s); M[:3,3]=t; return M
def srgb(c): return max(0,min(255,round(255*(12.92*c if c<=0.0031308 else 1.055*c**(1/2.4)-0.055))))
HW=re.compile(r'(^|/ )(ISO ?\d|ISO4|ISO7|ISO 8734|DIN ?\d|MCMASTER|PRQ78250|PSB-|SKF-|RMF\d)')
FIXED=re.compile(r'TRILHO TSNW50|BATENTE 01|PEDESTAL INDEX|_24_000_000_BATENTE|_22_000_000_SUPORTE INDEX')
ROBO={'NAUO34':'robo_base','NAUO33':'robo_j1','NAUO35':'robo_j1','NAUO32':'robo_l','NAUO31':'robo_u','NAUO27':'robo_u','NAUO30':'robo_r','NAUO29':'robo_b','NAUO26':'robo_t','NAUO28':'robo_t'}
def classify(path):
    p=' / '.join(path)
    if HW.search(p): return None
    if 'iMike.1' in p: return 'operador1'
    if 'iMike.2' in p: return 'operador2'
    if 'SK12-2010' in p:
        for k,v in ROBO.items():
            if k+'.' in p: return v
        return 'robo_j1'
    if 'PORTICO' in p: return 'portico'
    if 'DIPOSITIVO_DE_SOLDA.3' in p: return None
    if 'DIPOSITIVO_DE_SOLDA.1' in p:
        if FIXED.search(p): return 'fixo_indexacao' if ('PEDESTAL' in p or 'SUPORTE INDEX' in p) else None
        if 'PRODUTOS' in p: return 'peca'
        if 'GRAMPO' in p: return 'grampo'
        if 'RODIZIO' in p or 'SBR20R' in p or 'REGUA' in p or 'CALCO' in p or 'BATENTE' in p or 'SUPORTE' in p or 'GUIA.' in p: return 'gabarito_det'
        return 'gabarito'
    if 'TRILHO' in p: return 'trilho'
    if 'BATENTE' in p: return 'batente'
    return None
G={}
def walk(i,P,path):
    n=nodes[i]; W=P@mat(n); path=path+[n.get('name','')]
    if 'mesh' in n:
        g=classify(path)
        if g:
            for pr in meshes[n['mesh']]['primitives']:
                if pr.get('mode',4)!=4 or 'indices' not in pr: continue
                V=read(pr['attributes']['POSITION']).astype(np.float64); I=read(pr['indices']).astype(np.int64).reshape(-1,3)
                V=(np.c_[V,np.ones(len(V))]@W.T)[:,:3]
                c=J['materials'][pr['material']].get('pbrMetallicRoughness',{}).get('baseColorFactor',[0.6,0.6,0.6,1]) if 'material' in pr else [0.6,0.6,0.6,1]
                hx='%02x%02x%02x'%tuple(srgb(x) for x in c[:3])
                pj=' / '.join(path)
                if 'ESTRUTURA_SOLDADA' in pj: hx='ff8080' if '_CHAPA' in pj else '008000'
                G.setdefault((g,hx),[]).append((V,I))
    for c in n.get('children',[]): walk(c,W,path)
for r in J['scenes'][0]['nodes']: walk(r,np.eye(4),[])
RATIO={'gabarito':0.5,'gabarito_det':0.3,'grampo':0.45,'peca':0.35,'robo_j1':0.3,'robo_l':0.3,'robo_u':0.3,'robo_r':0.35,'robo_b':0.4,'robo_t':0.35,'fixo_indexacao':0.5,'operador1':0.5,'operador2':0.5}
out_meshes=[]; allV=[]
for (g,hx),parts in G.items():
    vs=[];fs=[];o=0
    for V,I in parts: vs.append(V); fs.append(I+o); o+=len(V)
    m=trimesh.Trimesh(np.vstack(vs),np.vstack(fs),process=True)
    n0=len(m.faces); r=RATIO.get(g,1.0)
    big = n0>(20000 if g.startswith('robo') or g.startswith('operador') else 60000)
    if r<1 and big:
        V2,F2=fast_simplification.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int32),target_reduction=1-r)
        m=trimesh.Trimesh(V2,F2,process=True)
    # arestas: dobras acima de 32° e bordas abertas
    E=[]
    if len(m.faces):
        adj=m.face_adjacency; ang=m.face_adjacency_angles
        E.append(m.face_adjacency_edges[ang>np.radians(32)])
        es=np.sort(m.edges,axis=1); u,cnt=np.unique(es,axis=0,return_counts=True); E.append(u[cnt==1])
    E=np.vstack(E) if E else np.zeros((0,2),int)
    out_meshes.append((g,hx,m.vertices.astype(np.float64),m.faces.astype(np.int64),E.astype(np.int64)))
    allV.append(m.vertices)
allV=np.vstack(allV); lo=allV.min(0); hi=allV.max(0); span=hi-lo
head={'lo':lo.tolist(),'span':span.tolist(),'meshes':[]}
bufs=[]; off=0
def put(a):
    global off
    b=a.tobytes(); pad=(-len(b))%4; bufs.append(b+b'\0'*pad); o=off; off+=len(b)+pad; return o
tri=0; ed=0
for g,hx,V,F,E in out_meshes:
    q=np.round((V-lo)/span*65534-32767).astype(np.int16)
    big=len(V)>65535; it=np.uint32 if big else np.uint16
    head['meshes'].append({'g':g,'c':hx,'nv':len(V),'ni':int(F.size),'ne':int(E.size),'i32':big,'p':put(q),'i':put(F.astype(it).ravel()),'e':put(E.astype(it).ravel())})
    tri+=len(F); ed+=len(E)
hj=json.dumps(head).encode(); hj+=b' '*((-len(hj))%4)
raw=struct.pack('<I',len(hj))+hj+b''.join(bufs)
gz=gzip.compress(raw,9)
open(out,'wb').write(gz)
print(f'{len(out_meshes)} malhas, {tri} triângulos, {ed} arestas, bruto {len(raw)/1e6:.1f} MB, gzip {len(gz)/1e6:.1f} MB')
print(sorted({g for g,*_ in out_meshes}))
