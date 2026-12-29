import json,base64
from shapely.geometry import Polygon
from playwright.sync_api import sync_playwright
o,h=json.load(open('vista_ring.json')); P=Polygon(o,[h]); print(P.is_valid)
def path(g): return ''.join('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in r.coords[:-1])+'Z' for r in [g.exterior,*g.interiors])
G=P.simplify(.6); a,b,c,e=P.bounds; w=max(c-a,e-b)+6; vb=f'{(a+c-w)/2:.1f} {(b+e-w)/2:.1f} {w:.1f} {w:.1f}'
def svg(col,css=''): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{css}<path fill="{col}" fill-rule="evenodd" d="{path(G)}"/></svg>'
ad='<style>path{fill:#1b1a16}@media(prefers-color-scheme:dark){path{fill:#fffaf1}}</style>'
open('icon_cork.svg','w').write(svg('#cea578')); open('icon_bw.svg','w').write(svg('#1b1a16',ad))
U=lambda x:'data:image/svg+xml;base64,'+base64.b64encode(x.encode()).decode()
O=[('1','Cortiça',lambda dk:svg('#cea578')),('2','Branco ou preto, conforme o browser',lambda dk:svg('#fffaf1' if dk else '#1b1a16'))]
s='<style>body{margin:0;padding:20px 32px;background:#fff;font:13px Arial,sans-serif;width:900px}.r{display:flex;align-items:center;gap:24px;padding:18px 0}.r+.r{border-top:1px solid #ddd}.n{width:150px;font-size:15px;line-height:20px}.t{display:flex;align-items:center;gap:9px;width:190px;height:36px;border-radius:9px;padding:0 12px;box-sizing:border-box}.t img{width:16px;height:16px}.t span{flex:1;white-space:nowrap;overflow:hidden}.d{background:#3b3c40;color:#eee}.l{background:#eef0f3;color:#222}.b{width:120px;height:120px;padding:18px;border-radius:12px;box-sizing:border-box}</style>'
for k,n,f in O: s+=f'<div class="r"><div class="n"><b>{k}</b><br>{n}</div><img class="b" style="background:#202124" src="{U(f(1))}"><img class="b" style="background:#f4f4f4" src="{U(f(0))}">'+''.join(f'<div class="t {c}"><img src="{U(f(dk))}"><span>Bijutsow | Morpho…</span>✕</div>' for c,dk in(('d',1),('l',0)))+'</div>'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':964,'height':360},device_scale_factor=2); g.set_content(s); g.screenshot(path='/mnt/user-data/outputs/icone_opcoes.png',full_page=True)
