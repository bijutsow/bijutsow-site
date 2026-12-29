# The film frame by frame, for wide.py and tall.py. The camera of the render already turned while the drawing was still changing into the piece:
# here it stands still (render frame 2) until the last line is gone, and only then sets off. That adds 11 frames.
import cv2,numpy as np,subprocess
STAY,LAST,MORE=2,136,11; N=363+MORE
png=lambda k:cv2.imread(f'/tmp/rfin/morpho_{k:04d}.png').astype(np.float32)
E_=np.r_[0:40,1880:1920]
def frames(only=()):
    """gives: place in the new film, picture 1920x1080, render frame behind it (or None), how much of the render shows, background"""
    r=subprocess.Popen(['ffmpeg','-v','error','-i','hero_src.mp4','-vf','scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int+bicubic','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
    n=-1; bg=None; want=lambda m:not only or m in only
    while len(b:=r.stdout.read(1920*1080*3))==1920*1080*3:
        n+=1; f=np.frombuffer(b,np.uint8).reshape(1080,1920,3)
        if bg is None: bg=np.median(f.reshape(-1,3)[::97],axis=0).astype(np.float32)
        m=n+(MORE if n>LAST else 0)
        if n==LAST: off=np.median((f.astype(np.float32)-png(n-123))[::7,::7].reshape(-1,3),axis=0)
        if want(m):
            f=f.astype(np.float32)
            if n<125: yield m,f,None,0.,bg
            else:
                k=n-123; R=png(k); a=(R[:,E_]-bg).ravel(); d=(f[:,E_]-bg).ravel(); w=float(np.clip(a@d/(a@a),0,1)); w=1. if w>.94 and 132<n<350 else w
                if n<=LAST: yield m,np.clip(f+w*(png(STAY)-R),0,255),STAY,w,bg
                else: yield m,f,k,w,bg
        if n==LAST:
            for j in range(MORE):
                if want(LAST+1+j): yield LAST+1+j,np.clip(png(STAY+1+j)+off,0,255),STAY+1+j,1.,bg

def calm(floor,k,w):
    """Near the start and the end the camera is low and the floor in front mirrors a lamp of the set: the floor stays as dark as it is just above that mirror image."""
    o=float(w>0)*float(np.clip(max((45-k)/17,(k-218)/12),0,1))
    if not o: return floor
    l=cv2.GaussianBlur(floor.mean(2),(0,0),sigmaX=30,sigmaY=3)+1.5
    return floor*(1-o+o*np.minimum(1,np.minimum.accumulate(l,0)/l))[:,:,None]
