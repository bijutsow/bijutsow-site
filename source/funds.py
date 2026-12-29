# The funding logos, all white on nothing. Shapes come from his files; only the colour goes.
from PIL import Image
import numpy as np,glob,os
S='/mnt/user-data/outputs/site/'; H=180
src=Image.open('/mnt/user-data/uploads/dba14a73-image.png').convert('RGBA'); top,bot=7,264; k=H/(bot-top)
white=lambda a:Image.merge('RGBA',[Image.new('L',a.size,255)]*3+[a])
A=src.getchannel('A')
# República: flag colours stay white; yellow, black and white lines open, so the shield still reads
f=src.crop((990,top,1175,bot)); w=Image.new('RGBA',f.size,'white'); w.alpha_composite(f); w=w.convert('RGB').resize((f.width*8,f.height*8),Image.LANCZOS); p=np.array(w).astype(float)
C=np.array([[230,32,32],[0,104,52],[134,184,72],[20,70,130],[255,235,0],[0,0,0],[255,255,255]]); on=np.array([1,1,.72,1,0,0,0])
flag=Image.fromarray((on[((p[:,:,None]-C)**2).sum(-1).argmin(-1)]*255).astype('uint8')).resize(f.size,Image.LANCZOS)
L=A.crop((0,top,2364,bot)); L.paste(flag,(990,0)); L=L.resize((round(2364*k),H),Image.LANCZOS)
# IAPMEI from its large file, same place and size
i=Image.open('/mnt/user-data/uploads/be72a6ea-image.png').convert('RGBA').getchannel('A'); i=i.crop(i.getbbox()); n=round(770*k); L.paste(0,(0,0,n+6,H)); i=i.resize((n,round(n*i.height/i.width)),Image.LANCZOS); L.paste(i,(0,(H-i.height)//2))
b=Image.open(glob.glob('/mnt/user-data/uploads/IAPMEI/00*/_REC*/Logos/Barra*/Barra*/*RGB/PNG/BarraAssinaturas_RGBBranco.png')[0]).convert('RGBA').getchannel('A'); b=b.crop(b.getbbox())
y0=np.where(np.array(A)[:,2926:].max(1)>20)[0]; n=round(2947*k); b=b.resize((n,round(n*b.height/b.width)),Image.LANCZOS); R=Image.new('L',(n,H)); R.paste(b,(0,round((y0[0]-top)*k)))
v=Image.open('/mnt/user-data/uploads/c2d5f18a-image.png').convert('RGBA').getchannel('A')
for f in glob.glob(S+'logo-*.webp'): os.remove(f)
for n,a in(('state',L),('eu',R),('voucher',v)): white(a).save(S+f'logo-{n}.webp',lossless=True,method=6); print(n,a.size,os.path.getsize(S+f'logo-{n}.webp'))
