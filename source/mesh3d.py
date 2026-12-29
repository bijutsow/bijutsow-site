# morpho3d.json: the eight parts whole, from his CAD, for the page where the piece can be turned.
import numpy as np,trimesh,json,base64,fast_simplification as fs,gzip
d=np.load('/home/claude/v2/full.npz'); P={}
for k in sorted({x[:-2] for x in d.files}):
    m=trimesh.Trimesh(d[k+'_v'],d[k+'_f'],process=True); m.merge_vertices(digits_vertex=3); n=len(m.faces)
    v,f=m.vertices,m.faces
    if n>1500: v,f=fs.simplify(v.astype('float32'),f.astype('int32'),target_reduction=.7 if 'body' in k else .4,agg=5)
    s=trimesh.Trimesh(v,f); dv=trimesh.proximity.closest_point(s,m.sample(3000))[1].max(); q=np.round(s.vertices/.02).astype('<i2')
    print(k,n,len(s.faces),len(q),'max deviation mm',round(float(dv),3),s.bounds.round(1).tolist())
    P[k]=dict(v=base64.b64encode(q.tobytes()).decode(),f=base64.b64encode(s.faces.astype('<u2').tobytes()).decode())
t=json.dumps(dict(unit=.02,parts=P)); open('/mnt/user-data/outputs/site/morpho3d.json','w').write(t); print(len(t)//1000,'kB, compressed',len(gzip.compress(t.encode()))//1000)
