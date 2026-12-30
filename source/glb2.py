# morpho.glb straight from the CAD meshes: triangles cut into rings along the depth, smooth curves with crisp edges, texture coordinates in metres, and the light that reaches each corner kept as a colour.
import numpy as np,trimesh,json,struct,math,time
L=np.load('light.npz'); P=['vista_body','vista_front','vista_back','vault_body','vault_front','vault_back','vault_drawer','pillow']; T0=time.time()
def cut(V,F,y):
    V=list(map(tuple,V)); out=[]; memo={}
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in memo: p,q=np.array(V[k[0]]),np.array(V[k[1]]); t=(y-p[1])/(q[1]-p[1]); V.append(tuple(p+(q-p)*t)); memo[k]=len(V)-1
        return memo[k]
    for f in F:
        s=[np.sign(round(V[i][1]-y,3)) for i in f]
        if max(s)<=0 or min(s)>=0: out.append(tuple(f)); continue
        if 0 in s: k=s.index(0); a,b,c=f[k],f[(k+1)%3],f[(k+2)%3]; m=mid(b,c); out+=[(a,b,m),(a,m,c)]; continue
        k=[i for i in range(3) if s.count(s[i])==1][0]; a,b,c=f[k],f[(k+1)%3],f[(k+2)%3]; m,n=mid(a,b),mid(a,c); out+=[(a,m,n),(m,b,c),(m,c,n)]
    return np.array(V),np.array(out)
def fine(V,F,L):                     # every long edge is halved, on both sides of it, until none is left: large flat walls get points of their own for the light
    V=np.array(V); F=np.array(F)
    for _ in range(6):
        e=np.sort(np.stack([F,np.roll(F,-1,1)],2).reshape(-1,2),1); u,J=np.unique(e,axis=0,return_inverse=True); J=J.ravel().reshape(-1,3); far=np.linalg.norm(V[u[:,0]]-V[u[:,1]],axis=1)>L
        if not far.any(): break
        m=np.full(len(u),-1); m[far]=np.arange(far.sum())+len(V); V=np.vstack([V,(V[u[far,0]]+V[u[far,1]])/2]); out=[]
        for f,j in zip(F,J):
            h=m[j]; n=(h>=0).sum()
            if n==0: out.append(f); continue
            if n==3: a,b,c=f; x,y,z=h; out+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]; continue
            if n==1: i=int(np.argmax(h>=0)); a,b,c=np.roll(f,-i); out+=[(a,h[i],c),(h[i],b,c)]; continue
            i=(int(np.argmax(h<0))+1)%3; a,b,c=np.roll(f,-i); x,y=h[i],h[(i+1)%3]; out+=[(x,b,y),(a,x,y),(a,y,c)]
        F=np.array([list(t) for t in out])
    return V,F
def part(k):
    m=trimesh.Trimesh(L[k+'_v'],L[k+'_f'],process=False); m.merge_vertices(digits_vertex=2); V,F=np.array(m.vertices),np.array(m.faces)
    if 'body' in k or 'drawer' in k:
        for y in(30,90,170,250,310): V,F=cut(V,F,y)
        V,F=fine(V,F,62)
    e=V[F]; c=np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]); A=np.linalg.norm(c,axis=1); ok=A>1e-4; return V,F[ok],c[ok]/A[ok][:,None],A[ok]
G={k:part(k) for k in P}
def scene(ks): 
    V=[];F=[];n=0
    for k in ks: V.append(L[k+'_v']);F.append(L[k+'_f']+n);n+=len(L[k+'_v'])
    V.append(np.array([[-3e3,-3e3,-1],[3e3,-3e3,-1],[3e3,3e3,-1],[-3e3,3e3,-1.]]));F.append(np.array([[0,1,2],[0,2,3]])+n); return trimesh.Trimesh(np.vstack(V),np.vstack(F),process=False)
S={'vista':scene(P[:3]),'vault':scene(P[3:7]),'pillow':scene(['pillow','vista_body'])}
N=512; i=np.arange(N); z=np.sqrt(1-(i+.5)/N); a=i*2.399963; r=np.sqrt(1-z*z); H=np.c_[r*np.cos(a),r*np.sin(a),z]          # cosine-weighted
bin_=b''; acc=[]; bv=[]; meshes=[]; nodes=[]; mats=[]
def put(x,ct,tp,target,norm=False):
    global bin_
    bin_+=b'\0'*(-len(bin_)%4); o=len(bin_); d=x.tobytes(); bin_+=d; st={'VEC3':3,'VEC2':2,'VEC4':4,'SCALAR':1}[tp]*x.itemsize; bv.append(dict(buffer=0,byteOffset=o,byteLength=len(d),target=target,**({'byteStride':st} if target==34962 else {})))
    q=dict(bufferView=len(bv)-1,componentType=ct,count=len(x),type=tp)
    if norm: q['normalized']=True
    if tp=='VEC3' and ct==5126: q['min']=x.min(0).tolist(); q['max']=x.max(0).tolist()
    acc.append(q); return len(acc)-1
for k in P:
    V,F,n,A=G[k]; at=[[] for _ in V]
    for f,t in enumerate(F):
        for v in t: at[v].append(f)
    cos=math.cos(math.radians(33)); CN=np.empty((len(F),3,3))
    for v,fs in enumerate(at):
        fs=np.array(fs)
        if not len(fs): continue
        D=(n[fs]@n[fs].T)>cos; M=(D[...,None]*(n[fs]*A[fs][:,None])[None]).sum(1); M/=np.linalg.norm(M,axis=1,keepdims=True)+1e-9
        for f,q in zip(fs,M): CN[f,list(F[f]).index(v)]=q
    pos=V[F].reshape(-1,3); nor=CN.reshape(-1,3); ax=np.repeat(np.abs(n).argmax(1),3); face=(np.abs(n[:,1])>.8)
    uv=np.where((ax==1)[:,None],pos[:,[0,2]],np.c_[pos[:,1],pos[:,0]*(ax==2)+pos[:,2]*(ax==0)])/1000
    if k=='pillow': uv=np.where((ax==2)[:,None],pos[:,[0,1]],np.where((ax==1)[:,None],pos[:,[0,2]],pos[:,[1,2]]))/1000
    key=np.round(np.c_[pos,nor*30,uv*1000,np.repeat(face,3)]).astype(int); _,I,J=np.unique(key,axis=0,return_index=True,return_inverse=True); J=J.ravel(); p,q,u=pos[I],nor[I],uv[I]
    up=np.where(np.abs(q[:,2:3])<.9,[[0,0,1.]],[[1.,0,0]]); t1=np.cross(q,up); t1/=np.linalg.norm(t1,axis=1,keepdims=True); t2=np.cross(q,t1); sc=S['pillow' if k=='pillow' else k[:5]]; ao=np.empty(len(p))
    from trimesh.ray.ray_pyembree import RayMeshIntersector as R; ray=R(sc)
    for s in range(0,len(p),2000):
        e=slice(s,min(s+2000,len(p))); dirs=(t1[e][:,None]*H[None,:,:1]+t2[e][:,None]*H[None,:,1:2]+q[e][:,None]*H[None,:,2:]).reshape(-1,3); org=np.repeat(p[e]+q[e]*2.5,N,0); loc,ir,_=ray.intersects_location(org,dirs,multiple_hits=False); d=np.full(len(org),1e9); d[ir]=np.linalg.norm(loc-org[ir],axis=1); ao[e]=np.clip((d/450)**1.2,0,1).reshape(-1,N).mean(1)
    # the light is measured at scattered points: averaged with its neighbours on the same bend it falls smoothly, without streaks
    if 'body' in k:
        from scipy.spatial import cKDTree
        E=np.c_[p[:,0],p[:,1]*.18,p[:,2],q*14]; d,h=cKDTree(E).query(E,90,distance_upper_bound=26); pz=np.vstack([p,[1e6]*3]); d=np.where(np.abs(((pz[h]-p[:,None])*q[:,None]).sum(2))<2.2,d,np.inf); w=np.where(np.isfinite(d),np.exp(-(np.minimum(d,99)/9)**2),0); a_=np.r_[ao,0]
        for _ in range(5): a_[:-1]=(a_[h]*w).sum(1)/w.sum(1)
        ao=a_[:-1]; w=np.where(np.isfinite(d),np.exp(-(np.minimum(d,99)/5)**2),0); q_=np.vstack([q,[0,0,0]]); q=(q_[h]*w[...,None]).sum(1); q/=np.linalg.norm(q,axis=1,keepdims=True)
    Q=J.reshape(-1,3); prim=[]; two=k.endswith(('front','back'))
    at_=dict(POSITION=put((p/1000).astype('<f4'),5126,'VEC3',34962),NORMAL=put(np.c_[np.round(q*32767),np.zeros(len(q))].astype('<i2'),5122,'VEC4',34962,True),TEXCOORD_0=put(u.astype('<f4'),5126,'VEC2',34962),COLOR_0=put(np.c_[np.repeat(np.round(ao*255)[:,None],3,1),np.full(len(ao),255)].astype('u1'),5121,'VEC4',34962,True))
    acc[at_['NORMAL']]['type']='VEC3'
    for name,sel in((('face_',face),('side_',~face)) if two else (('all_',np.ones(len(Q),bool)),)):
        mats.append(dict(name=name+k)); prim.append(dict(attributes=at_,indices=put(Q[sel].ravel().astype('<u2' if len(p)<65535 else '<u4'),5123 if len(p)<65535 else 5125,'SCALAR',34963),material=len(mats)-1))
    meshes.append(dict(name=k,primitives=prim)); nodes.append(dict(name=k,mesh=len(meshes)-1)); print(k,len(Q),len(p),round(float(ao.min()),2),round(float(ao.mean()),2),round(time.time()-T0))
bin_+=b'\0'*(-len(bin_)%4); j=json.dumps(dict(asset=dict(version='2.0',generator='Bijutsow'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,materials=mats,accessors=acc,bufferViews=bv,buffers=[dict(byteLength=len(bin_))]),separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
open('/mnt/user-data/outputs/site/morpho.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(bin_))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bin_),b'BIN\0')+bin_)
