# The film without its dead frames, so the drawing starts from its first stroke the moment the render is gone.
import cv2,numpy as np,subprocess,os
N=15; V='/mnt/user-data/outputs/Morpho_hero_1080p_v3.mp4'; O='hero_src.mp4'
def read(p):
    r=subprocess.Popen(['ffmpeg','-v','error','-i',p,'-vf','scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int+bicubic','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
    while 1:
        b=r.stdout.read(1920*1080*3)
        if len(b)<1920*1080*3: return
        yield np.frombuffer(b,np.uint8).reshape(1080,1920,3)
src=V if os.path.exists(V) else 'hero_v3.mp4'
print('source',src)
enc=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1920x1080 -r 30 -i - -an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -g 30 -movflags +faststart -vf scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+bicubic -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv'.split()+[O],stdin=subprocess.PIPE)
# Frame 0 is empty and frames 350-361 are nearly dark: both go. The render fades over 336-349 instead, and the first stroke follows at once.
A,Z=335,349; left={342:1,343:.97,344:.94,345:.88,346:.83,347:.76,348:.68,349:.63}   # how much of the render the original fade still shows
# The square used to be drawn in 5 frames, too quick to see. Its own finished line is now uncovered along the same path over S frames.
S=20; first=[]
def square(f):
    d=f.astype(int).max(2)-int(bg[0,0].max()); on=d>40
    X=np.where(on.sum(0)>300)[0]; Y=np.where(on.sum(1)>300)[0]; x0,x1,y0,y1=X[0],X[-1],Y[0],Y[-1]; print('square',x0,x1,y0,y1,'at frame 6')
    yy,xx=np.mgrid[0:1080,0:1920]; w,h=x1-x0,y1-y0; p=np.full((1080,1920),9e9)
    near=lambda v,c:abs(v-c)<=3
    inx=(xx>=x0-3)&(xx<=x1+3); iny=(yy>=y0-3)&(yy<=y1+3)
    for m,q in((near(xx,x0)&iny,2*w+h+(yy-y0)),(near(yy,y0)&inx,w+h+(x1-xx)),(near(xx,x1)&iny,w+(y1-yy)),(near(yy,y1)&inx,xx-x0)): p=np.where(m,np.maximum(q,0),p)
    L=2*(w+h)
    for n in range(1,S+1):
        x=n/S; e=(1-np.cos(np.pi*(.18+.82*x)))/2; e0=(1-np.cos(np.pi*.18))/2; e=(e-e0)/(1-e0)
        k=np.clip(e*L+1-p,0,1)[...,None]; yield (bg+(f.astype(np.float32)-bg)*k).round().clip(0,255).astype(np.uint8)
Q=np.load('steady.npz')
def steady(f,n):
    n-=int(Q['a'])
    if not 0<=n<len(Q['k']): return f
    k=Q['k'][n]; t=Q['n'][n]-k*Q['u'][n]; return cv2.warpAffine(f,np.float32([[k,0,t[0]],[0,k,t[1]]]),(1920,1080),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
for i,f in enumerate(read(src)):
    if i==0: bg=np.full_like(f,np.median(f.reshape(-1,3)[::97],axis=0).astype(np.uint8)); continue
    if i<6: continue
    if i==6:
        for g in square(f): enc.stdin.write(g.tobytes())
        continue
    if i>Z: break
    f=steady(f,i+13)                                          # number of the frame in the finished film
    if i>A:
        k=(1-((i-A)/(Z-A+.5))**1.6)/left.get(i,1); f=cv2.addWeighted(f,k,bg,1-k,0)
    enc.stdin.write(f.tobytes())
enc.stdin.close(); enc.wait()
