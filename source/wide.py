# The film for wide screens: the whole height of the scene always shows. Wall and floor are carried on to both sides and a little above, so a screen of any shape crops only wall.
import cv2,numpy as np,subprocess,sys
W,H,T=2800,1170,90; X=(W-1920)//2; I='hero_src.mp4'; O='/mnt/user-data/outputs/site/hero.mp4'; only=[int(a) for a in sys.argv[1:]]
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
rng=np.random.default_rng(3); grain=[rng.random((H,W,1),np.float32)-.5 for _ in range(4)]
enc=None if only else subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r 30 -i - -an -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p -g 30 -movflags +faststart -vf scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+bicubic -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv'.split()+[O],stdin=subprocess.PIPE)
r=subprocess.Popen(['ffmpeg','-v','error','-i',I,'-vf','scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int+bicubic','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
bg=np.array([21,25,27],np.float32); x=np.arange(W,dtype=np.float32); y=np.arange(H,dtype=np.float32); xs=np.arange(1920,dtype=np.float32); ys=np.arange(1080,dtype=np.float32); i=-1
dl=np.exp(-np.clip(X-x,0,None)/420)[None,:,None]; dr=np.exp(-np.clip(x-X-1919,0,None)/420)[None,:,None]; up=np.exp(-np.clip(T-y,0,None)/300)[:,None,None]
while 1:
    b=r.stdout.read(1920*1080*3); i+=1
    if len(b)<1920*1080*3: break
    if only and i not in only: continue
    f=np.frombuffer(b,np.uint8).reshape(1080,1920,3); g=f.astype(np.float32)
    draw=min(1,1-ss((i-118)/16)+ss((i-349)/13)); deep=bg*draw+np.array([7,8,9],np.float32)*(1-draw); cap=np.array([34,38,44],np.float32)
    side=lambda s:cv2.GaussianBlur(np.minimum(g[:,s].mean(1),cap)[:,None],(0,0),45,borderType=cv2.BORDER_REPLICATE)
    L,R=side(slice(0,24)),side(slice(1896,1920))
    go=ss((i-264)/6)*(1-ss((i-288)/8)); L=L*(1-.8*go)+deep*.8*go      # no brown or beige glow from what is crossing the edge
    pad=lambda e:np.concatenate([np.repeat(e[:1],T,0),e])
    base=np.where(x[None,:,None]<W/2,deep+(pad(L)-deep)*dl,deep+(pad(R)-deep)*dr)
    # things that enter or leave at the left come out of the shade, and so does the stack when it leaves at the top
    lw=310-120*ss((i-283)/5)*(1-ss((i-298)/6)); rw=300-235*ss((i-316)/14)*(1-ss((i-349)/13)); a=ss(xs/lw)[None,:,None]*ss((1919-xs)/rw)[None,:,None]
    soft=22+230*ss((i-319)/14)*(1-ss((i-349)/13)); top=cv2.GaussianBlur(np.minimum(g[:24].mean(0),cap)[None],(0,0),80,borderType=cv2.BORDER_REPLICATE)
    out=base; mid=out[:,X:X+1920]; e=ss((np.clip(xs,0,None))/260)[None,:,None]*ss((1919-xs)/260)[None,:,None]
    mid[:T]=mid[:T]*(1-e)+(deep+(top-deep)*up[:T])*e
    under=mid[T:]*(1-e)+top*e; m=a*ss(ys/soft)[:,None,None]; fall=np.where(ss(ys/soft)[:,None,None]<1,under,mid[T:]); mid[T:]=fall*(1-m)+g*m
    out=np.clip(out+grain[i%4]*1.1+.5,0,255).astype(np.uint8)
    if only: cv2.imwrite(f'wide_{i:03d}.png',out)
    else: enc.stdin.write(out.tobytes())
if enc: enc.stdin.close(); enc.wait()
