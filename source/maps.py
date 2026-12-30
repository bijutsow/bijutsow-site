import cv2,numpy as np,glob,os
cv2.setNumThreads(1); os.makedirs('/mnt/user-data/outputs/site/cork',exist_ok=True); O='/mnt/user-data/outputs/site/cork/'
SH=['natural','fjord-black','fjord-maroon','fjord-moss','fjord-ginger','fjord-white','snow-white','samba','iceberg-nat','iceberg-grey','iceberg-green','iceberg-red','hd-sandwich','tiger','angola']
CL=['natural','rustic','white','mustard','pink','aubergine','red','turquoise','green','grey','country','brown','snake','dark-blue','black']
q=lambda k:[cv2.IMWRITE_WEBP_QUALITY,k]; T=[]; C=[]
for n in SH: a=cv2.imread(f'/home/claude/real/tex/sheet-{n}.png'); cv2.imwrite(O+f'sheet-{n}.webp',a,q(78)); T.append(cv2.resize(a[200:560,200:560],(88,88),interpolation=cv2.INTER_AREA))
for n in CL: a=cv2.imread(f'/home/claude/real/tex/cloth-{n}.png'); cv2.imwrite(O+f'cloth-{n}.webp',cv2.resize(a,(768,768),interpolation=cv2.INTER_AREA),q(76)); C.append(cv2.resize(a[200:560,200:560],(88,88),interpolation=cv2.INTER_AREA))
cv2.imwrite(O+'sheets.webp',np.hstack(T),q(80)); cv2.imwrite(O+'cloths.webp',np.hstack(C),q(80))
h=cv2.resize(cv2.imread('/mnt/user-data/uploads/Cork004_2K-JPG/Cork004_2K-JPG_Displacement.jpg',0),(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def nor(h,k): gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=np.dstack([-gx,gy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True); return ((n*.5+.5)*255).astype(np.uint8)[...,::-1]
cv2.imwrite(O+'cork-normal.webp',nor(h,9),q(82))
# woven cloth: over and under, one thread every 16 px, a little uneven
y,x=np.mgrid[0:256,0:256].astype(np.float32); u,v=x/16,y/16; odd=((np.floor(u)+np.floor(v))%2)>0; fu,fv=(u%1)-.5,(v%1)-.5; a=np.sqrt(np.clip(1-(2*fv)**2,0,1))*np.cos(fu*np.pi*.9); b=np.sqrt(np.clip(1-(2*fu)**2,0,1))*np.cos(fv*np.pi*.9); w=np.where(odd,a,b); w+=cv2.GaussianBlur(np.random.default_rng(1).normal(0,1,(256,256)).astype(np.float32),(0,0),1.1,borderType=cv2.BORDER_REFLECT)*.12; cv2.imwrite(O+'weave-normal.webp',nor(w,2.2),q(86))
# printed PETG: one rounded bead a layer, eight layers, none quite like the next
r=np.random.default_rng(3); H=np.zeros((64,512),np.float32); t=(np.arange(512)%64)/64-.5
H[:]=np.sqrt(np.clip(1-(2*t)**2,.02,1))[None]*.5; H+=np.repeat(r.normal(0,.03,8),64)[None]; H+=cv2.GaussianBlur(r.normal(0,1,(64,512)).astype(np.float32),(0,0),6,borderType=cv2.BORDER_REFLECT)*.10; cv2.imwrite(O+'layers-normal.webp',nor(H,14),q(90))
print(sum(os.path.getsize(f) for f in glob.glob(O+'*'))//1000,'kB in',len(glob.glob(O+'*')))
