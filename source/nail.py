# the shake of the iPhone, imitated: sticky is made to lag, fixed is not. Then: does anything but the drawing move between two places of the run?
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
c=Image.new('RGB',(1500,900))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':414,'height':800},has_touch=True,is_mobile=True); g.on('pageerror',lambda m:print('ERR',m)); g.goto('http://127.0.0.1:4191/index.html'); g.wait_for_timeout(900)
    g.add_style_tag(content='.take{height:660px!important}'); g.evaluate("dispatchEvent(new Event('resize'))")
    y=g.evaluate("document.querySelector('.track').getBoundingClientRect().top+scrollY"); l=g.evaluate("(()=>{const t=document.querySelector('.track');return t.offsetHeight-660})()"); L=[]
    for d in(-30,1,3,60,300,700,1200,1500,l-60,l-30,l-5):
        g.evaluate(f"scrollTo({{top:{y+d},behavior:'instant'}})"); g.wait_for_timeout(120); print(round(d),g.evaluate("(()=>{const t=document.querySelector('.track');return[t.className,getComputedStyle(document.querySelector('.take')).position,document.querySelector('.take').getBoundingClientRect().top,+document.querySelector('.pull').value]})()"),end=' | ')
    print()
    g.close(); g=b.new_page(viewport={'width':414,'height':800},has_touch=True,is_mobile=True); g.on('pageerror',lambda m:print('ERR',m)); g.goto('http://127.0.0.1:4191/index.html'); g.wait_for_timeout(900); g.add_style_tag(content='.take{height:660px!important}')
    for d in(300,713,1207): g.evaluate(f"scrollTo({{top:{y+d},behavior:'instant'}})"); g.wait_for_timeout(1300); g.screenshot(path='t.png'); L.append(Image.open('t.png').convert('RGB'))
    for i,m in enumerate(L): c.paste(m,(i*430,0))
    for m in L[1:]:
        D=ImageChops.difference(L[0],m); print('below the slider:',D.crop((0,540,414,800)).getbbox(),'| left margin:',D.crop((0,150,5,800)).getbbox())
    T="(()=>{const t=document.querySelector('.track');return[t.className,Math.round(document.querySelector('.pick').getBoundingClientRect().top)]})()"
    g.evaluate(f"scrollTo({{top:{y+l*.95},behavior:'instant'}})"); g.wait_for_timeout(40); A=g.evaluate(T); g.wait_for_timeout(900); print('end: before',A,'after it lets go',g.evaluate(T)); g.screenshot(path='t.png'); c.paste(Image.open('t.png').convert('RGB'),(1290,0))
c.save('c.png')
