import subprocess,time
from playwright.sync_api import sync_playwright
from PIL import Image
up=lambda:(subprocess.Popen(['python3','/home/claude/word/pretty.py']),time.sleep(1))[0]
S=up(); c=Image.new('RGB',(1720,1000),(90,90,90)); U='http://localhost:4195'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); X=b.new_context(viewport={'width':414,'height':760}); g=X.new_page(); g.on('pageerror',lambda m:print('ERR',m))
    g.goto(U+'/'); g.wait_for_timeout(7000); print('kept after one visit to the home page:',g.evaluate("caches.keys().then(async k=>[k,(await (await caches.open(k[0])).keys()).length,!!navigator.serviceWorker.controller])"))
    S.kill(); S.wait(); time.sleep(.5)
    for i,u in enumerate(('/','/configure','/privacy','/play','/nothing/here?x=1')):
        g.goto(U+u); g.wait_for_timeout(2200); print('no internet',u,'->',g.url.replace(U,''),'|',g.evaluate("document.querySelector('.first h1').innerText"),'| canvas',g.evaluate("document.querySelector('canvas').width"),'| font',g.evaluate("document.fonts.check('500 20px Exo')"))
        if i==0: g.screenshot(path='t.png'); c.paste(Image.open('t.png').convert('RGB'),(0,0))
    g.goto(U+'/configure'); g.wait_for_timeout(1500); g.click('.first .go')
    for _ in range(60):
        if not g.evaluate("document.querySelector('.end').hidden"): break
        g.wait_for_timeout(500); g.mouse.click(200,400)
    g.wait_for_timeout(3500); g.screenshot(path='t.png'); c.paste(Image.open('t.png').convert('RGB'),(425,0)); print(g.evaluate("document.querySelector('.end').innerText.replace(/\\n+/g,' | ')"))
    S=up(); g.evaluate("dispatchEvent(new Event('online'))"); g.wait_for_timeout(2500); g.screenshot(path='t.png'); c.paste(Image.open('t.png').convert('RGB'),(850,0)); g.click('.end .back'); g.wait_for_timeout(2500); print('back ->',g.url.replace(U,''),g.title())
    d=X.new_page(); d.set_viewport_size({'width':1280,'height':700}); S.kill(); S.wait(); d.goto(U+'/'); d.wait_for_timeout(2500); d.screenshot(path='t.png'); m=Image.open('t.png').convert('RGB'); c.paste(m.resize((440,240)),(1275,0)); 
    c.paste(Image.open('icon-512.png').convert('RGB').resize((200,200)),(1275,260))
c.save('c.png')
