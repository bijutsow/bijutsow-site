# the loop on the home page: the game itself, played frame by frame with its own physics
import sys,os,subprocess,io
from playwright.sync_api import sync_playwright
from PIL import Image
n,w,h,f=dict(wide=('wide',1920,720,1),tall=('tall',560,840,1.5))[sys.argv[1]]
only=sys.argv[2:]          # a few frames, to look at
S='/mnt/user-data/outputs/site/'; FPS=30; X=14
s=open('/tmp/gt/game.js').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
import re
i=s.index('Math.max(1, tower.length)'); s=s[:i]+'4.7'+s[i+len('Math.max(1, tower.length)'):]
assert s.count('if (idle && loose.length)')==1; s=s.replace('if (idle && loose.length)','if (false)')
s,k=re.subn(r'loose\.length \? \(far_ \+ 430\)','false ? (far_ + 430)',s); assert k==1
os.makedirs('/tmp/gf',exist_ok=True); subprocess.run('cp /tmp/gt/* /tmp/gf/',shell=True); open('/tmp/gf/game.js','w').write(s)
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler; import threading,functools
class Q(SimpleHTTPRequestHandler):
    def log_message(*a): pass
H=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='/tmp/gf')); threading.Thread(target=H.serve_forever,daemon=True).start()
JS='''()=>{window.requestAnimationFrame=()=>0;Math.random=(n=>()=>(n=n*16807%2147483647)/2147483647)(7);navigator.vibrate=()=>{};sound=false;
 begin();tower=[];loose=[];seed=1;coat_=0;settle({...fresh(),t:'b'},0,0,0);{const u=topOf();settle(fresh(),u.y,u.z+G+1,0)}state='wait';live=null;
 const ring=document.createElement('i'),say_=document.createElement('b');ring.style.cssText='position:fixed;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:3px solid #1b1613;opacity:0;z-index:9';say_.style.cssText='position:fixed;left:0;top:0;font:500 30px/34px Exo;color:#1b1613;opacity:0;z-index:9;white-space:nowrap';stage.append(ring,say_);
 /* when to tap, and how far out: straight, straight, a little out, straight, and one too far */
 const PLAN=[[0,1],[60,1],[0,1],[-300,1]];let side_=0,g=0,now=1e6,k=0,at=-9,pos=[0,0],wait=0,prev=null;then=now;
 window.tick=()=>{now+=1000/30;lean=1;pace=.016;
  if(window.GO){if(!live&&k<PLAN.length&&--wait<0){hang();live.dir=-1;live.s=-Math.PI/2;prev=null}
   if(live&&live.in>=1&&k<PLAN.length){const x=live.rel;g=PLAN[k][0];if(prev!==null&&(prev-PLAN[k][0])*(x-PLAN[k][0])<=0&&(window.F||0)>0){live.rel=g;const p=spot([237,live.y+g+20,live.z+190]);state='play';lives=9;tap();state='wait';pos=p;at=now;side_=SHIFT;say_.textContent=k===2?'':g===0?'Perfect':g>0?'6 cm out':'Too far';k++;wait=3}prev=x}window.F=(window.F||0)+1}
  loop(now);document.querySelector('.word').style.display='none';document.querySelector('.hud').hidden=true;for(const a of air)if(a.h===2.4)a.g.style.display='none';
  const e=(now-at)/1000,q=Math.min(1,e/.45);ring.style.opacity=e<.45?1-q:0;ring.style.transform=`translate(${pos[0]}px,${pos[1]}px) scale(${.4+q*1.1})`;
  const o=e<0||e>.95?0:Math.min(1,e/.1,(.95-e)/.25);say_.style.opacity=o;say_.style.transform=`translate(${pos[0]+side_}px,${pos[1]-16}px)`};
 for(let i=0;i<150;i++)tick();window.GO=true}'''.replace('SHIFT','(g===-300?-250:170)' if n=='wide' else '(g===-300?-122:74)').replace('500 30px/34px',"500 30px/34px" if n=='wide' else '500 23px/34px')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=f); g.on('pageerror',lambda m:print('ERR',m)); g.goto(f'http://127.0.0.1:{H.server_port}/index.html'); g.wait_for_timeout(1500)
    g.add_style_tag(content='.sound,.card,.tap,.hud,.home{display:none!important}'); g.evaluate(JS); F=[]; done=None; i=0
    while True:
        g.evaluate('tick()'); i+=1
        if only and str(i) not in only:
            if i>int(only[-1]): break
            continue
        F.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))
        if i>=228 and not only: break
        if i>400: break
print(len(F),F[0].size)
if only:
    W=640 if n=='wide' else 240; q=[m.resize((W,int(m.height*W/m.width))) for m in F]; c=Image.new('RGB',(W*3 if n=='wide' else W*6,(len(q)+2)//(3 if n=='wide' else 6)*q[0].height+q[0].height)); C=3 if n=='wide' else 6
    for j,m in enumerate(q): c.paste(m,((j%C)*W,(j//C)*m.height))
    c.save('c.png'); sys.exit()
N=len(F)-X; O=[Image.blend(F[N+i],F[i],(i+1)/(X+1)) for i in range(X)]+F[X:N]
K=62; O=O[K:]+O[:K]          # it opens on a clean moment, which is also the still
O[0].save(f'{S}game-{n}.webp',quality=84); O[0].save(f'{S}game-{n}.jpg',quality=86)
P=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','%dx%d'%O[0].size,'-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryslow','-crf','25','-tune','animation','-pix_fmt','yuv420p','-movflags','+faststart',f'{S}game-{n}.mp4'],stdin=subprocess.PIPE)
for m in O: P.stdin.write(m.tobytes())
P.stdin.close(); P.wait(); print(n,len(O)/FPS,'s',os.path.getsize(f'{S}game-{n}.mp4')//1024,'kB')
