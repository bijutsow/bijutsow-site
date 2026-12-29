from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':1200,'height':630}); g.goto('http://127.0.0.1:4191/configure.html#bab.c-ab.k-ba.k-a.c')
    g.add_style_tag(content='aside,.spots,.hint,.stage svg{display:none!important}main{grid-template-columns:1fr!important;min-height:0!important}'); g.wait_for_timeout(5000); g.screenshot(path='share-configure.jpg',type='jpeg',quality=90)
