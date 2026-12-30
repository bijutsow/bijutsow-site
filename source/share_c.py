from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':1200,'height':630}); g.goto('http://127.0.0.1:4191/configure.html#b0a0b0.c4-a7b7.k7-b2a2.k2-a0.c10')
    g.wait_for_timeout(3000)
    [g.locator('button:text-is("+"),button[aria-label*="oom in"],button[aria-label*="loser"]').first.click() for _ in range(2)]
    g.add_style_tag(content='header,aside,.spots,.hint,.zoom,.stage svg{display:none!important}main{grid-template-columns:1fr!important;min-height:0!important}'); g.wait_for_timeout(9000); g.screenshot(path='share-configure.jpg',type='jpeg',quality=90)
