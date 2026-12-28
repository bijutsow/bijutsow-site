# Upright cut of the film for phones: a closer window on the piece, the wall and floor carried on above and below in their own colours.
import cv2,numpy as np,subprocess,sys
W,H=1080,2340; I='hero_src.mp4'; O='/mnt/user-data/outputs/site/hero-tall.mp4'
# (frame, centre x, width) in the wide film. The end is framed like the start, so the loop holds.
K=[(0,945,1040),(125,945,1040),(170,882,1050),(195,882,1050),(228,940,1190),(300,940,1190),(355,945,1040),(363,945,1040)]
# One continuous move: the path between those marks is blurred over about a second, so the frame never stops and starts again.
P=np.array([[np.interp(i,[k[0] for k in K],[k[j] for k in K]) for j in(1,2)] for i in range(-90,453)])
_g=np.exp(-.5*(np.arange(-45,46)/13)**2); _g/=_g.sum(); P=np.stack([np.convolve(P[:,j],_g,'same') for j in(0,1)],1)[90:453]
P=P+(P[0]-P[-1])*np.linspace(0,1,363)[:,None]**3
only=[int(a) for a in sys.argv[1:]]
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
at=lambda i:P[i]
rng=np.random.default_rng(3); grain=[rng.random((H,W,1),np.float32)-.5 for _ in range(4)]
enc=None if only else subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1080x2340 -r 30 -i - -an -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -g 30 -movflags +faststart -vf scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+bicubic -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv'.split()+[O],stdin=subprocess.PIPE)
r=subprocess.Popen(['ffmpeg','-v','error','-i',I,'-vf','scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int+bicubic','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
bg=np.array([21,25,27],np.float32); y=np.arange(H,dtype=np.float32); i=-1
while 1:
    b=r.stdout.read(1920*1080*3); i+=1
    if len(b)<1920*1080*3: break
    if only and i not in only: continue
    f=np.frombuffer(b,np.uint8).reshape(1080,1920,3); cx,w=at(i); k=W/w; h=1080*k; top=(H-h)/2
    M=np.float32([[k,0,-(cx-w/2)*k],[0,k,top]]); g=cv2.warpAffine(f,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    # the wall above and the floor below: the colour found at the edge, blurred along it, sinking slowly into the dark
    def edge(rows,cap):
        e=np.minimum(f[rows].astype(np.float32).mean(0),cap); e=cv2.GaussianBlur(e[None],(0,0),90,borderType=cv2.BORDER_REPLICATE); return cv2.warpAffine(e,np.float32([[k,0,-(cx-w/2)*k],[0,1,0]]),(W,1),borderMode=cv2.BORDER_REPLICATE)
    draw=1-ss((i-118)/16)+ss((i-349)/13); draw=min(1,draw); deep=bg*draw+np.array([7,8,9],np.float32)*(1-draw)
    up,dn=edge(slice(0,24),np.array([30,32,34],np.float32)),edge(slice(1056,1080),np.array([60,70,90],np.float32))
    U=deep+(up-deep)*np.exp(-np.clip(top-y,0,None)/620)[:,None,None]; D=deep+(dn-deep)*np.exp(-np.clip(y-top-h,0,None)/330)[:,None,None]
    soft=70+250*ss((i-312)/18)*(1-ss((i-349)/13))              # the stack leaves the frame at the top near the end: a longer shade there
    a=ss((y-top)/(soft*k))[:,None,None]; z=ss((top+h-y)/(46*k))[:,None,None]
    g=U*(1-a)+g*a; g=D*(1-z)+g*z
    g=np.clip(g+grain[i%4]*1.1+.5,0,255).astype(np.uint8)
    if only: cv2.imwrite(f'tall_{i:03d}.png',g)
    else: enc.stdin.write(g.tobytes())
if enc: enc.stdin.close(); enc.wait()
