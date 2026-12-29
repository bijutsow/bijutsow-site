# Upright cut of the film for phones: a closer window on the piece, with the real room rendered above and below (strips_tall.py). Nothing is blurred or invented.
import cv2,numpy as np,subprocess,sys,os
W,H=1080,2340; I='hero_src.mp4'; O='/mnt/user-data/outputs/site/hero-tall.mp4'; X0,T=320,800; Q=np.load('steady.npz')
# (frame, centre x, width) in the wide film. The end is framed like the start, so the loop holds.
K=[(0,945,1040),(125,945,1040),(170,882,1050),(195,882,1050),(228,940,1190),(300,940,1190),(355,945,1040),(363,945,1040)]
# One continuous move: the path between those marks is blurred over about a second, so the frame never stops and starts again.
P=np.array([[np.interp(i,[k[0] for k in K],[k[j] for k in K]) for j in(1,2)] for i in range(-90,453)])
_g=np.exp(-.5*(np.arange(-45,46)/13)**2); _g/=_g.sum(); P=np.stack([np.convolve(P[:,j],_g,'same') for j in(0,1)],1)[90:453]
P=P+(P[0]-P[-1])*np.linspace(0,1,363)[:,None]**3
only=[int(a) for a in sys.argv[1:]]
rng=np.random.default_rng(3); grain=[(rng.random((H,W,1),np.float32)-.5)*1.1+.5 for _ in range(4)]
enc=None if only else subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1080x2340 -r 30 -i - -an -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -g 30 -movflags +faststart -vf scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+bicubic -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv'.split()+[O],stdin=subprocess.PIPE)
r=subprocess.Popen(['ffmpeg','-v','error','-i',I,'-vf','scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int+bicubic','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
HH,WW=1080+2*T,1240; ramp=np.linspace(0,1,110,dtype=np.float32)[:,None,None]; bg=None; n=-1
def room(k):                                                     # one render frame, columns 320-1560, 800 rows more above and below
    a,b=[cv2.resize(cv2.imread(f'strips_tall/{t}_{k:04d}.png',-1)[:,:,:3],(WW,T+40),interpolation=cv2.INTER_CUBIC).astype(np.float32)/257 for t in'TB']
    # near the start and the end the camera is low and the floor in front mirrors a lamp of the set, which the old frame never showed: the floor stays as dark as it is just above that mirror image
    o=float(np.clip(max((45-k)/17,(k-218)/12),0,1))
    if o:
        l=cv2.GaussianBlur(b.mean(2),(0,0),sigmaX=14,sigmaY=2)+1.5; b=b*(1-o+o*np.minimum(1,np.minimum.accumulate(l,0)/l))[:,:,None]
    c=cv2.imread(f'/tmp/rfin/morpho_{k:04d}.png')[:,X0:X0+WW].astype(np.float32); g=np.vstack([a[:T],c,b[40:]]); j=k+123-int(Q['a'])
    if 0<=j<len(Q['k']):
        z=Q['k'][j]; u=Q['u'][j]+[-X0,T]; t=Q['n'][j]+[-X0,T]-z*u; g=cv2.warpAffine(g,np.float32([[z,0,t[0]],[0,z,t[1]]]),(WW,HH),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return g
while len(b:=r.stdout.read(1920*1080*3))==1920*1080*3:
    n+=1; f=np.frombuffer(b,np.uint8).reshape(1080,1920,3)
    if bg is None: bg=np.median(f.reshape(-1,3)[::97],axis=0).astype(np.float32)
    if only and n not in only: continue
    g=f[:,X0:X0+WW].astype(np.float32); out=np.empty((HH,WW,3),np.float32); out[:]=bg
    if n>=125:
        m=room(n-123); e=np.r_[0:40,1880:1920]; full=cv2.imread(f'/tmp/rfin/morpho_{n-123:04d}.png')[:,e].astype(np.float32); a=(full-bg).ravel(); d=(f[:,e].astype(np.float32)-bg).ravel(); w=float(np.clip(a@d/(a@a),0,1)); w=1 if w>.94 and 132<n<350 else w
        out=bg+(m-bg)*w
        for s,q in((slice(0,T+40),g[:40]-out[T:T+40]),(slice(T+1040,HH),g[-40:]-out[T+1040:T+1080])): out[s]+=np.clip(np.median(q.reshape(-1,3),axis=0),-3,3)
    A,B=out[T:T+110].copy(),out[T+970:T+1080].copy(); out[T:T+1080]=g            # the construction circles that run past the old frame fade out instead of stopping
    out[T:T+110]=A*(1-ramp)+g[:110]*ramp; out[T+970:T+1080]=B*(1-ramp[::-1])+g[-110:]*ramp[::-1]
    cx,w=P[n]; k=W/w; v=cv2.warpAffine(out,np.float32([[k,0,-(cx-X0-w/2)*k],[0,k,H/2-(T+540)*k]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    v=np.clip(v+grain[n%4],0,255).astype(np.uint8)
    if only: cv2.imwrite(f'tall_{n:03d}.png',v)
    else: enc.stdin.write(v.tobytes())
if enc: enc.stdin.close(); print(enc.wait())
