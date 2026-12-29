# The film frame by frame, for wide.py and tall.py, with its timing:
# - the square is drawn in 13 frames instead of 20;
# - the camera of the render stands still while the drawing changes into the piece, then sets off at once and faster than it was rendered, easing into its own pace;
# - the end fades sooner, so from the second time round the drawing starts 6 frames (0.2 s) earlier.
import cv2,numpy as np,subprocess
SQ,GO,RUN=13,131,16; CUT=6; SLIP=2; N=363-(20-SQ)-SLIP-CUT
png=lambda k:cv2.imread(f'/tmp/rfin/morpho_{k:04d}.png').astype(np.float32)
E_=np.r_[0:40,1880:1920]
_D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def between(get,k):
    """a render frame between two others: both are moved along the motion between them"""
    a=int(np.floor(k)); t=k-a
    if t<.02: return get(a)
    A,B=get(a),get(a+1); q=[cv2.cvtColor(np.clip(v*1.6,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY) for v in(A,B)]; h,w=q[0].shape; x,y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    u,v=_D.calc(q[0],q[1],None),_D.calc(q[1],q[0],None); m=lambda I,F,s:cv2.remap(I,x+F[...,0]*s,y+F[...,1]*s,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return m(A,v,t)*(1-t)+m(B,u,1-t)*t
def pace(n):                                                     # render frame shown at film frame n while the camera sets off: twice the pace at first, its own after RUN frames
    j=n-GO; return 2.+2*j-j*j/(2.*RUN) if j>0 else 2.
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
        if n<19 or n>362-CUT: continue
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
        R=png(n-123); a=(R[:,E_]-bg).ravel(); d=(f[:,E_]-bg).ravel(); w=float(np.clip(a@d/(a@a),0,1)); w=1. if w>.94 and 132<n<350 else w
        if n<137: yield m,np.clip(f+w*(between(png,k)-R),0,255),k,w,bg; continue
        if n>344:
            old=1-(max(0,n-348)/14.5)**1.6; w=1-((n-344)/12.6)**1.6; f=bg+(f-bg)*(w/old)
        yield m,f,k,w,bg

def calm(floor,k,w):
    """Near the start and the end the camera is low and the floor in front mirrors a lamp of the set: the floor stays as dark as it is just above that mirror image."""
    o=float(w>0)*float(np.clip(max((45-k)/17,(k-218)/12),0,1))
    if not o: return floor
    l=cv2.GaussianBlur(floor.mean(2),(0,0),sigmaX=30,sigmaY=3)+1.5
    return floor*(1-o+o*np.minimum(1,np.minimum.accumulate(l,0)/l))[:,:,None]
