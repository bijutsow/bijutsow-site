# Each swatch of the supplier's page, spread over a whole panel by image quilting (pieces of the photo laid side by side, cut along the line where they differ least), then given the fine relief of a real cork scan.
import numpy as np,cv2,sys,json,os; cv2.setNumThreads(1)
from concurrent.futures import ProcessPoolExecutor
U='/mnt/user-data/uploads/'
def crops(f,names):
    a=cv2.imread(U+f); X,Y=((15,178,341,504,666),(11,247,482)) if len(names)==14 else ((7,170,333,496,658),(9,243,478))
    return {k:a[Y[i//5]+4:Y[i//5]+201,X[i%5]+4:X[i%5]+152] for i,k in enumerate(names)}
def quilt(src,W,H,b,o,seed,vert=False):
    r=np.random.default_rng(seed); S=[q.astype(np.float32) for q in (src,src[:,::-1],src[::-1],src[::-1,::-1])]; s=S[0]; used=[]; st=b-o; out=np.zeros((H+b,W+b,3),np.float32); h,w=s.shape[:2]
    for y in range(0,H,st):
        for x in range(0,W,st):
            best=None; C=[(r.integers(0,4),r.integers(0,h-b+1),r.integers(0,w-b+1)) for _ in range(700)]
            t=out[y:y+b,x:x+b]; E=[]
            for f,j,i in C:
                p=S[f][j:j+b,i:i+b]; e=1.
                if x: e+=((p[:,:o]-t[:,:o])**2).sum()
                if y: e+=((p[:o]-t[:o])**2).sum()
                jj,ii=(h-b-j if f>1 else j),(w-b-i if f%2 else i); near=sum(max(0,1-np.hypot(jj-v,ii-u)/(b*.55)) for v,u in used[-60:]); E.append((e+b*o*60)*(1+1.6*near))
            E=np.array(E); k=r.choice(np.where(E<=E.min()*1.12)[0]); f,j,i=C[k]; used.append(((h-b-j if f>1 else j),(w-b-i if f%2 else i))); p=S[f][j:j+b,i:i+b]; m=np.ones((b,b),np.float32)
            def cut(e):
                M=e.copy()
                for q in range(1,b): 
                    L=np.pad(M[q-1],1,constant_values=1e12); M[q]+=np.minimum(np.minimum(L[:-2],L[1:-1]),L[2:])
                z=[int(M[-1].argmin())]
                for q in range(b-2,-1,-1): c=z[-1]; a=max(0,c-1); z.append(a+int(M[q,a:c+2].argmin()))
                return z[::-1]
            if x:
                for q,c in enumerate(cut(((p[:,:o]-t[:,:o])**2).sum(2))): m[q,:c]=0
            if y:
                for q,c in enumerate(cut(((p[:o]-t[:o])**2).sum(2).T)): m[:c,q]=np.minimum(m[:c,q],0)
            m=cv2.GaussianBlur(m,(3,3),0) if (x or y) else m; m=m[...,None]; out[y:y+b,x:x+b]=p*m+t*(1-m)
    return np.clip(out[:H,:W],0,255).astype(np.uint8)
SHEETS=['Fjord Black','Fjord Maroon','Fjord Moss','Fjord Ginger','Fjord White','Snow White','Samba','Iceberg Nat','Iceberg Grey','Iceberg Green','Iceberg Red','HD Sandwich','Tiger','Angola']
CLOTH=['Natural','Rustic','White','Mustard','Pink','Aubergine','Red','Turquoise','Green','Grey','Country','Brown','Snake','Dark Blue','Black']
scan=cv2.imread(U+'Cork004_2K-JPG/Cork004_2K-JPG_Color.jpg'); fine=cv2.cvtColor(cv2.resize(scan,(1024,1024),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY).astype(np.float32); fine-=cv2.GaussianBlur(fine,(0,0),5); fine/=fine.std()
slug=lambda n:n.lower().replace(' ','-')
def make(a):
    kind,name,src,seed=a; cv2.setNumThreads(1); W=340 if kind=='sheet' else 300; t=name=='Tiger'
    q=quilt(src,W,W,(84 if not t else 96),(24 if not t else 28),seed); big=cv2.resize(q,(1024,1024),interpolation=cv2.INTER_LANCZOS4).astype(np.float32); s=big-cv2.GaussianBlur(big,(0,0),2.2); big=big+s*.9+(fine*(4.5 if kind=='sheet' else 3))[...,None]
    big=np.clip(big,0,255).astype(np.uint8); cv2.imwrite(f'tex/{kind}-{slug(name)}.png',big); return kind+'-'+slug(name)
if __name__=='__main__':
    A=[('sheet',k,v,i+1) for i,(k,v) in enumerate(crops('9fad2155-image.png',SHEETS).items())]+[('cloth',k,v,i+50) for i,(k,v) in enumerate(crops('f32c63c6-image.png',CLOTH).items())]
    k=int(sys.argv[1]); [make(a) for a in A[k::2]]
    cv2.imwrite('tex/sheet-natural.png',cv2.resize(scan,(1024,1024),interpolation=cv2.INTER_AREA))
