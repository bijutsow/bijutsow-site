# the words after the film, and the measures against the ruler, at the heights phones really have
from playwright.sync_api import sync_playwright
from PIL import Image
c=Image.new('RGB',(1730,1340)); k=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for w,h in((414,641),(414,622),(414,618),(390,664),(393,740),(375,553),(360,640),(414,719),(430,800),(320,568)):
        g=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True); g.on('pageerror',lambda m:print('ERR',m)); g.goto('http://127.0.0.1:4191/index.html'); g.wait_for_timeout(900)
        y=g.evaluate("document.querySelector('.track').getBoundingClientRect().top+scrollY"); g.evaluate(f"scrollTo({{top:{y-230},behavior:'instant'}})"); g.wait_for_timeout(1300)
        seen=g.evaluate("(()=>{const e=document.querySelector('.say h2 i'),r=e.getBoundingClientRect();document.querySelector('.say').style.pointerEvents='auto';const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);document.querySelector('.say').style.pointerEvents='';return e.contains(t)||t.closest('.say')!==null})()")
        if k<4: g.screenshot(path='t.png'); c.paste(Image.open('t.png').convert('RGB'),(k*432,0))
        g.evaluate(f"scrollTo({{top:{y+60},behavior:'instant'}})"); g.wait_for_timeout(1300)
        q=g.evaluate("(()=>{const r=document.querySelector('.rule').getBoundingClientRect().top;const t=[...document.querySelectorAll('.size text')].map(e=>e.getBoundingClientRect().bottom),p=document.querySelector('.size path').getBoundingClientRect().bottom;return[Math.round(r-Math.max(...t)),Math.round(r-p)]})()")
        if k<4: g.screenshot(path='t.png'); c.paste(Image.open('t.png').convert('RGB'),(k*432,670))
        print(w,h,'words seen',seen,'| space above the ruler, text and lines:',q); k+=1; g.close()
c.save('c.png')
