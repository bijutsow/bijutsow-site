# the pictures of the game for the home page and for sharing, taken from the game itself
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for n,w,h,f,k in(('wide',1920,720,1,5),('tall',560,840,2,4),('share',1200,630,1,4)):
        g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=f); g.goto('http://127.0.0.1:4193/index.html'); g.wait_for_timeout(1500)
        g.add_style_tag(content='.sound{display:none!important}'+('' if n=='share' else '.card{visibility:hidden}')+('.card .do{display:none}' if n=='share' else ''))
        g.evaluate("k=>{while(tower.length<k){const u=topOf();settle(fresh(),u.y,u.z+G+1,0)}const h=tower.length;n=0}".replace(',n=0','').replace('n=0',''),k)
        g.evaluate("()=>{const u=topOf();live={...fresh(),in:1,rel:0,v:0,s:.42,dir:1,y:u.y,z:u.z+G};world.step=()=>{};Math.sin_=Math.sin;Object.defineProperty(live,'s',{get:()=>.42,set(){}})}"); g.wait_for_timeout(4500); g.screenshot(path='t.png'); m=Image.open('t.png').convert('RGB')
        if n=='share': m.save('share-play.jpg',quality=90)
        else: m.save(f'/mnt/user-data/outputs/site/game-{n}.webp',quality=84); print(n,m.size)
