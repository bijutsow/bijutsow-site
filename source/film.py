# The film frame by frame, for wide.py and tall.py, with its timing:
# - the square is drawn in 13 frames instead of 20;
# - the camera of the render stands still while the drawing changes into the piece, then sets off at once and faster than it was rendered, easing into its own pace;
# - at the end the camera goes all the way to its front view (render frame 244); only then does the picture give way to the drawing, in 23 soft frames that begin while it is still arriving, and the first stroke follows at once.
import cv2,numpy as np,subprocess
SQ,GO,RUN=13,131,32; LEAVE,FRONT,FADE,EARLY=344,244,23,17; SLIP=2; N=LEAVE+1-(20-SQ)-SLIP+(FRONT-EARLY-(LEAVE-123))+FADE
_Q=np.load('steady.npz')
def held(k):                                                     # the render steadied as the film is
    f=png(k); j=k+123-int(_Q['a'])
    if 0<=j<len(_Q['k']): z=_Q['k'][j]; t=_Q['n'][j]-z*_Q['u'][j]; f=cv2.warpAffine(f,np.float32([[z,0,t[0]],[0,z,t[1]]]),(1920,1080),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return f
png=lambda k:cv2.imread(f'/tmp/rfin/morpho_{k:04d}.png').astype(np.float32)
E_=np.r_[0:40,1880:1920]
_D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def between(get,k):
    """a render frame between two others: the nearer one, moved along the motion between them (never a mix of two, which would make the grain pulse)"""
    a=int(np.floor(k)); t=k-a
    if t<.004: return get(a)
    A,B=get(a),get(a+1); q=[cv2.cvtColor(np.clip(v*1.6,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY) for v in(A,B)]; h,w=q[0].shape; x,y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    I,F,z=(A,_D.calc(q[1],q[0],None),t) if t<.5 else (B,_D.calc(q[0],q[1],None),1-t); F=cv2.GaussianBlur(F,(0,0),5)
    return cv2.remap(I,x+F[...,0]*z,y+F[...,1]*z,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
def pace(n):                                                     # render frame shown at film frame n while the camera sets off: half as fast again at first, its own after RUN frames
    j=n-GO; return 2.+1.5*j-.25*j*j/RUN if j>0 else 2.
def square(f,bg):                                                # the finished square uncovered along its own path
    d=f.astype(int).max(2)-int(bg.max()); on=d>40; X=np.where(on.sum(0)>300)[0]; Y=np.where(on.sum(1)>300)[0]; x0,x1,y0,y1=X[0],X[-1],Y[0],Y[-1]
    yy,xx=np.mgrid[0:1080,0:1920]; w,h=x1-x0,y1-y0; p=np.full((1080,1920),9e9); near=lambda v,c:abs(v-c)<=3
    inx=(xx>=x0-3)&(xx<=x1+3); iny=(yy>=y0-3)&(yy<=y1+3)
    for m,q in((near(xx,x0)&iny,2*w+h+(yy-y0)),(near(yy,y0)&inx,w+h+(x1-xx)),(near(xx,x1)&iny,w+(y1-yy)),(near(yy,y1)&inx,xx-x0)): p=np.where(m,np.maximum(q,0),p)
    for n in range(1,SQ+1):
        e=(1-np.cos(np.pi*(.18+.82*n/SQ)))/2; e0=(1-np.cos(np.pi*.18))/2; e=(e-e0)/(1-e0); yield bg+(f.astype(np.float32)-bg)*np.clip(e*2*(w+h)+1-p,0,1)[...,None]
def frames(only=()):
    """gives: place in the new film, picture 1920x1080, render frame behind it (or None), how much of the render shows, background"""
    r=subprocess.Popen(['ffmpeg','-v','error','-i','hero_src.mp4','-vf','scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int+bicubic','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
    n=-1; bg=None; want=lambda m:not only or m in only; m=-1; off=None
    while len(b:=r.stdout.read(1920*1080*3))==1920*1080*3:
        n+=1; f=np.frombuffer(b,np.uint8).reshape(1080,1920,3)
        if bg is None: bg=np.median(f.reshape(-1,3)[::97],axis=0).astype(np.float32)
        if n<19: continue
        if n>LEAVE: break
        if n==19:
            for g in square(f,bg):
                m+=1
                if want(m): yield m,g,None,0.,bg
            continue
        k=None if n<125 else pace(n) if n<=GO+RUN else n-123.
        if GO+RUN<n<=GO+RUN+SLIP: continue                         # here the render has caught up: pace() ends on the frame after these
        m+=1
        if n==137: off=np.median((f.astype(np.float32)-png(n-123))[::7,::7].reshape(-1,3),axis=0)
        if not want(m): continue
        f=f.astype(np.float32)
        if k is None: yield m,f,None,0.,bg; continue
        if n>=137 and n<=GO+RUN: yield m,np.clip(between(png,k)+off,0,255),k,1.,bg; continue
        j=n-GO-RUN-SLIP
        if 0<j<=24: x=j/25; x=x*x*(3-2*x); f=np.clip(png(n-123)+off,0,255)*(1-x)+f*x      # back to the film little by little: it is a touch softer than the render
        R=png(n-123); a=(R[:,E_]-bg).ravel(); d=(f[:,E_]-bg).ravel(); w=float(np.clip(a@d/(a@a),0,1)); w=1. if w>.94 and n>132 else w
        if n<137: yield m,np.clip(f+w*(between(png,k)-R),0,255),k,w,bg; continue
        if n>LEAVE-20: x=(n-LEAVE+20)/20; x=x*x*(3-2*x); f=f*(1-x)+np.clip(held(n-123)+off,0,255)*x      # from the film to the render itself, which goes on longer
        yield m,f,k,w,bg
    r.kill()
    for k in range(LEAVE-122,FRONT-EARLY+1):
        m+=1
        if want(m): yield m,np.clip(held(k)+off,0,255),float(k),1.,bg
    for i in range(1,FADE+1):
        m+=1; x=(i/(FADE+1))**1.3; w=1-x*x*(3-2*x)
        k=min(FRONT,FRONT-EARLY+i)
        if want(m): yield m,bg+(np.clip(held(k)+off,0,255)-bg)*w,float(k),w,bg

def calm(floor,k,w):
    """Near the start and the end the camera is low and the floor in front mirrors a lamp of the set: the floor stays as dark as it is just above that mirror image."""
    o=float(w>0)*float(np.clip(max((45-k)/17,(k-218)/12),0,1))
    if not o: return floor
    l=cv2.GaussianBlur(floor.mean(2),(0,0),sigmaX=30,sigmaY=3)+1.5
    return floor*(1-o+o*np.minimum(1,np.minimum.accumulate(l,0)/l))[:,:,None]
