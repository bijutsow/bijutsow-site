# looks at the picture itself: where are the strong lines of the paper, and do the edges of the things on it fall on them?
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
def phase(v,step):                      # brightest phase of a comb with this step
    b=[(v[np.round(np.arange(o,len(v)-1,step)).astype(int)].mean(),o) for o in np.arange(0,step,.5)]; return max(b)[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); worst=0
    for w,h,d in((1482,740,1.25),(1536,730,1.25),(1366,768,1),(1440,900,1),(1920,1080,1),(1280,720,1.5),(1024,768,1),(820,1180,1),(390,664,2),(375,553,2),(393,760,3),(360,640,2)):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d); g=c.new_page(); g.goto('http://127.0.0.1:4190/'); g.wait_for_timeout(700); g.add_style_tag(content='.bar{visibility:hidden}'); out=[]
        for q,els,at in(('.take',['.pick','.rule','.order a'],.97),('.take',['.pick','.rule'],.4),('.key',['.key li svg'],None),('.proto',['.proto figure','.proto .block','.proto .go'],None)):
            if at: g.evaluate(f"()=>{{const t=document.querySelector('.track');scrollTo({{top:t.getBoundingClientRect().top+scrollY+(t.offsetHeight-innerHeight)*{at}+7,behavior:'instant'}})}}")
            else: g.evaluate(f"()=>scrollTo({{top:document.querySelector('{q}').getBoundingClientRect().top+scrollY-31,behavior:'instant'}})")
            g.wait_for_timeout(900); g.screenshot(path='t.png'); a=np.array(Image.open('t.png').convert('L')).astype(float)
            r=g.evaluate("([q,E])=>{const s=document.querySelector(q).getBoundingClientRect();return[s.top,s.bottom,E.flatMap(e=>[...document.querySelectorAll(e)].map(n=>{const c=n.getBoundingClientRect();return[e,c.left,c.top,c.right,c.bottom]}))]}",[q,els])
            y0,y1=max(0,r[0]),min(h,r[1]); y0=int(y0*d)+2; y1=int(y1*d)-2; strip=a[y0:y1]
            rows=np.median(strip,axis=1); cols=np.median(strip,axis=0); st=60*d; py=(phase(rows,st)+y0)/d%60; px=phase(cols,st)/d%60
            for e,l,t,rr,bt in r[2]:
                if t<-5 and q!='.proto': continue
                m=12 if w<=560 or e=='.key li svg' else 60; f=lambda v,o:(lambda k:min(k,m-k))((v-o)%m)
                off=[round(f(l,px),1),round(f(t,py),1)]; worst=max(worst,*off) if max(off)<30 else worst
                if max(off)>1.2: out.append((q,at,e,off))
        print(w,h,d,'OK' if not out else out)
