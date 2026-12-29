# The film for wide screens: the 1920 film untouched in the middle, the real room rendered on both sides (strips.py). Nothing is blurred or invented.
import cv2,numpy as np,subprocess,sys
W,H,X=2720,1080,400; O='/mnt/user-data/outputs/site/hero.mp4'; only=[int(a) for a in sys.argv[1:]]; Q=np.load('steady.npz')
enc=None if only else subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r 30 -i - -an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -g 30 -movflags +faststart -vf scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+bicubic -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv'.split()+[O],stdin=subprocess.PIPE)
r=subprocess.Popen(['ffmpeg','-v','error','-i','hero_src.mp4','-vf','scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int+bicubic','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
rng=np.random.default_rng(3); grain=[(rng.random((H,W,1),np.float32)-.5)*1.2+.5 for _ in range(4)]
ramp=np.linspace(0,1,40,dtype=np.float32)[None,:,None]; bg=None; n=-1; log=[]
def room(k):                                                     # one render frame, 2720 wide
    a,b=[cv2.resize(cv2.imread(f'strips/{t}_{k:04d}.png',-1)[:,:,:3],(440,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)/257 for t in'LR']
    c=cv2.imread(f'/tmp/rfin/morpho_{k:04d}.png').astype(np.float32); g=np.hstack([a[:,:X],c,b[:,40:]]); j=k+123-int(Q['a'])
    if 0<=j<len(Q['k']):
        z=Q['k'][j]; u=Q['u'][j]+[X,0]; t=Q['n'][j]+[X,0]-z*u; g=cv2.warpAffine(g,np.float32([[z,0,t[0]],[0,z,t[1]]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return g
while len(b:=r.stdout.read(1920*H*3))==1920*H*3:
    n+=1; f=np.frombuffer(b,np.uint8).reshape(H,1920,3)
    if bg is None: bg=np.median(f.reshape(-1,3)[::97],axis=0).astype(np.float32)
    if only and n not in only: continue
    g=f.astype(np.float32); out=np.empty((H,W,3),np.float32); out[:]=bg
    if n>=125:
        m=room(n-123); e=np.r_[0:40,1880:1920]; a=(m[:,X+e]-bg).ravel(); d=(g[:,e]-bg).ravel(); w=float(np.clip(a@d/(a@a),0,1)); w=1 if w>.985 else w; out=bg+(m-bg)*w
        for s,q in((slice(0,X+40),g[:,:40]-out[:,X:X+40]),(slice(X+1880,W),g[:,-40:]-out[:,X+1880:X+1920])): out[:,s]+=np.median(q.reshape(-1,3),axis=0)
        log.append((n,round(w,2)))
    keepL,keepR=out[:,X:X+40].copy(),out[:,X+1880:X+1920].copy(); out[:,X:X+1920]=g
    out[:,X:X+40]=keepL*(1-ramp)+g[:,:40]*ramp; out[:,X+1880:X+1920]=keepR*ramp+g[:,-40:]*(1-ramp)
    out=np.clip(out+grain[n%4],0,255).astype(np.uint8)
    if only: cv2.imwrite(f'wide_{n:03d}.png',out)
    else: enc.stdin.write(out.tobytes())
print(log[:12],log[-16:])
if enc: enc.stdin.close(); print(enc.wait())
