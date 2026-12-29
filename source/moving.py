# the films as moving pictures, for phones that save battery and refuse to start a film. Every picture is whole: pictures built on the one before leave blocks and ghosts.
import subprocess,sys,os
from PIL import Image
O='/mnt/user-data/outputs/site/'
for n,fps,w,h,q in(('hero-tall',15,540,1170,60),('hero',15,1512,600,58),('many-tall',12.5,640,1138,50),('many-wide',12.5,1120,630,48),('proto',12.5,720,540,50)):
    if sys.argv[1:] and n not in sys.argv[1:]: continue
    r=subprocess.Popen(['ffmpeg','-v','error','-i',O+n+'.mp4','-vf',f'fps={fps},scale={w}:{h}:in_color_matrix=bt709:in_range=tv:flags=lanczos+accurate_rnd+full_chroma_int','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE); F=[]
    while len(b:=r.stdout.read(w*h*3))==w*h*3: F.append(Image.frombytes('RGB',(w,h),b))
    F[0].save(O+n+'.webp',save_all=True,append_images=F[1:],duration=[round((k+1)*1000/fps)-round(k*1000/fps) for k in range(len(F))],loop=0,quality=q,method=3,kmin=0,kmax=1,allow_mixed=False,minimize_size=False)
    print(n,len(F),os.path.getsize(O+n+'.webp')//1000,'kB',flush=True)
