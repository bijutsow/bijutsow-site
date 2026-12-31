# The site as it goes on bijutsow.com: own fonts, share picture, icon, old addresses sent home. Built from the live page, never edited by hand.
import re,os,shutil,zipfile
from fontTools.ttLib import TTFont
from PIL import Image
S='/mnt/user-data/outputs/site/'; D='/home/claude/word/dominio/'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D+'fonts')
s=open(S+'index.html').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
F=[('Exo',400,'normal','exo-latin-400'),('Exo',500,'normal','exo-latin-500'),('Exo',700,'italic','exo-latin-700i'),('Caveat',600,'normal','caveat-latin-600')]
css=''
for fam,w,st,n in F:
    t=TTFont(f'/root/.fonts/{n}.ttf'); m=set(t.getBestCmap()); miss={c for c in 'Móvel Meuble Möbel’“”€×–é' if ord(c) not in m}; print(n,'missing',miss); t.flavor='woff2'; t.save(D+f'fonts/{n}.woff2')
    css+=f"@font-face{{font-family:{fam};font-weight:{w};font-style:{st};font-display:swap;src:url(fonts/{n}.woff2) format('woff2')}}\n"
s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s); s=re.sub(r'<link rel="preconnect"[^>]*>\n','',s); s=re.sub(r'<link href="https://fonts.googleapis[^>]*>\n','',s)
T='Bijutsow | Morpho, much more than a stool'; X='Morpho is a modular storage stool made of 3D-printed PETG and cork. No screws, no tools: the next one just slides into the first. Made in Portugal, when you ask for it.'
import json as _j0
LD=_j0.dumps({'@context':'https://schema.org','@type':'Organization','name':'Bijutsow','url':'https://www.bijutsow.com/','logo':'https://www.bijutsow.com/icon-512.png','description':X,'sameAs':sorted(set(re.findall(r'href="(https://(?:www\.)?(?:instagram|linkedin)\.com[^"]*)"',s)))},ensure_ascii=False)
r('<title>Bijutsow</title>',f'''<title>{T}</title>
<meta name="description" content="{X}">
<link rel="canonical" href="https://www.bijutsow.com/">
<meta name="theme-color" content="#1b1a16">
<meta property="og:type" content="website"><meta property="og:site_name" content="Bijutsow"><meta property="og:url" content="https://www.bijutsow.com/">
<meta property="og:title" content="{T}"><meta property="og:description" content="{X}">
<meta property="og:image" content="https://www.bijutsow.com/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="preload" href="fonts/exo-latin-500.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">{LD}</script>''')
# the form: Netlify finds it in the page and keeps what it receives
r('<form novalidate>','<form novalidate name="contact" method="POST" data-netlify="true" netlify-honeypot="website">\n<input type="hidden" name="form-name" value="contact"><p hidden><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></p>')
r('<input id="mail" type="email"','<input id="mail" name="email" type="email"'); r('id="morpho-code"','id="morpho-code" name="morpho"'); r('<textarea id="note">','<textarea id="note" name="message">')
i=s.index("said.innerHTML='This form is not connected yet"); j=s.index("'}",i)
s=s[:i]+"""const b=form.querySelector('.go');b.disabled=true;said.textContent='Sending…';const w=$('#topic-waitlist').checked;
 fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form)).toString()}).then(r=>{if(!r.ok)throw 0;m.value='';$('#note').value='';$('#morpho-code').value='';form.querySelector('.mine').hidden=true;said.textContent=w?'You are on the waitlist. We will write when the first pieces are ready.':'Message sent. We will answer by email.'}).catch(()=>{said.innerHTML='That did not go through. Try again, or write to us on <a href="https://instagram.com/bijutsow">Instagram</a>.'}).finally(()=>{b.disabled=false})"""+s[j+1:]
s=s.replace('<style>\n','<style>\n'+css,1); open(D+'index.html','w').write(s)
used={f for f in os.listdir(S) if f not in('index.html','privacy.html','configure.html') and (f in s or f.rsplit('.',1)[0] in('hero-av1','hero-tall-av1','proto-av1','many-wide-av1','many-tall-av1','hero-tall','hero-tall-light','hero-light','poster-tall','many-wide','many-tall','game-wide','game-tall','hero','poster','proto'))}; print('left out',set(os.listdir(S))-used-{'index.html','privacy.html'})
used|={'configure.js','morpho.glb','model.json','game.js','morpho3d.json'}; used-={'configure.html','play.html','cork'}; shutil.copytree(S+'cork',D+'cork',dirs_exist_ok=True)
for f in used: shutil.copy(S+f,D)
c=open(D+'configure.js').read(); assert c.count('index.html?morpho=')==1; open(D+'configure.js','w').write(c.replace('index.html?morpho=','/?morpho='))
k=open(S+'configure.html').read(); k=re.sub(r'<link (?:rel="preconnect"|href="https://fonts)[^>]*>\n','',k); KT='Morpho Configurator | Bijutsow'; KX='Put your own Morpho together: up to ten wide and five high, open or with a drawer, under a cushion or cork.'
k=k.replace(f'<title>{KT}</title>',f'''<title>{KT}</title>
<meta name="description" content="{KX}">
<link rel="canonical" href="https://www.bijutsow.com/configure">
<meta name="theme-color" content="#000000">
<meta property="og:type" content="website"><meta property="og:site_name" content="Bijutsow"><meta property="og:url" content="https://www.bijutsow.com/configure">
<meta property="og:title" content="{KT}"><meta property="og:description" content="{KX}">
<meta property="og:image" content="https://www.bijutsow.com/share-configure.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">''').replace('<style>\n','<style>\n'+css,1).replace('index.html?morpho=','/?morpho=').replace('href="index.html#talk"','href="/#talk"').replace('href="index.html"','href="/"'); assert 'index.html' not in k; open(D+'configure.html','w').write(k); shutil.copy('share-configure.jpg',D)
g=open(S+'play.html').read(); g=re.sub(r'<link (?:rel="preconnect"|href="https://fonts)[^>]*>\n','',g); GT='Morpho Tower | Bijutsow'; GX='How high can you stack? Each Morpho slides over the last one: stop it as straight as you can.'; assert g.count(f'<title>{GT}</title>')==1
g=g.replace(f'<title>{GT}</title>',f'''<title>{GT}</title>
<meta name="description" content="{GX}">
<link rel="canonical" href="https://www.bijutsow.com/play">
<meta name="theme-color" content="#f3e4cb">
<meta property="og:type" content="website"><meta property="og:site_name" content="Bijutsow"><meta property="og:url" content="https://www.bijutsow.com/play">
<meta property="og:title" content="{GT}"><meta property="og:description" content="{GX}">
<meta property="og:image" content="https://www.bijutsow.com/share-play.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">''').replace('<style>\n','<style>\n'+css,1).replace('href="index.html"','href="/"').replace('href="configure.html"','href="/configure"'); open(D+'play.html','w').write(g); shutil.copy('share-play.jpg',D)
q=open(S+'privacy.html').read(); q=re.sub(r'<link (?:rel="preconnect"|href="https://fonts)[^>]*>\n','',q); q=q.replace('<style>\n','<link rel="icon" href="favicon.ico" sizes="32x32">\n<link rel="icon" href="icon.svg" type="image/svg+xml">\n<link rel="canonical" href="https://www.bijutsow.com/privacy">\n<style>\n'+css,1).replace('href="index.html"','href="/"'); open(D+'privacy.html','w').write(q)
i=Image.open(S+'poster.jpg').convert('RGB'); w,h=i.size; C=round(h*1200/630*.86); H=round(C*630/1200); i.crop(((w-C)//2-20,h-H,(w-C)//2-20+C,h)).resize((1200,630),Image.LANCZOS).save(D+'share.jpg',quality=88)
m=re.search(r'<(?:path|symbol)[^>]*id="mod"[^>]*>',s).group(0); d=re.search(r' d="([^"]+)"',m) or re.search(r' d="([^"]+)"',s[s.index(m):])
# The front of the Vista (icon2.py): white on dark browsers, black on light ones. The .ico is always black, for Safari and Google; the iPhone home screen needs a solid ground.
I=open('icon_bw.svg').read(); open(D+'icon.svg','w').write(I)
import cairosvg,io
from PIL import Image as _I
P_=re.sub(r'<style>.*?</style>','',I); png=lambda x,n:_I.open(io.BytesIO(cairosvg.svg2png(bytestring=x.encode(),output_width=n,output_height=n))).convert('RGBA')
png(P_,48).save(D+'favicon.ico',sizes=[(16,16),(32,32),(48,48)])
_a=_I.new('RGBA',(180,180),(27,26,22,255)); _m=png(P_.replace('#1b1a16','#fffaf1'),124); _a.alpha_composite(_m,(28,28)); _a.convert('RGB').save(D+'apple-touch-icon.png')
open(D+'_redirects','w').write('/morpho / 301\n/who-are-we /#who 301\n/circular-vision / 301\n/talk-with-us /#talk 301\n')
open(D+'_headers','w').write('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n')
open(D+'robots.txt','w').write('User-agent: *\nAllow: /\nSitemap: https://www.bijutsow.com/sitemap.xml\n')
open(D+'sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>https://www.bijutsow.com/{x}</loc></url>\n' for x in('','configure','play','privacy'))+'</urlset>\n')
Z='/mnt/user-data/outputs/bijutsow_site.zip'
with zipfile.ZipFile(Z,'w',zipfile.ZIP_DEFLATED) as z:
    for a,_,L in os.walk(D):
        for f in L: z.write(os.path.join(a,f),os.path.relpath(os.path.join(a,f),D))
# ---- the game without internet: the worker, its list, and the way to the home screen
import hashlib,json as _j,subprocess as _s
g=open(D+'play.html').read(); FILES=['/play','/game.js','/morpho3d.json','/logo.png','/icon.svg','/favicon.ico','/apple-touch-icon.png','/icon-192.png','/icon-512.png','/play.webmanifest','/fonts/exo-latin-500.woff2','/fonts/caveat-latin-600.woff2']
g=g.replace('<link rel="apple-touch-icon"','<link rel="manifest" href="play.webmanifest">\n<meta name="apple-mobile-web-app-title" content="Morpho Tower">\n<link rel="apple-touch-icon"',1)
_j.dump({'name':'Morpho Tower','short_name':'Morpho Tower','description':GX,'id':'/play','start_url':'/play','scope':'/','display':'fullscreen','background_color':'#f3e4cb','theme_color':'#f3e4cb','icons':[{'src':'/icon-192.png','sizes':'192x192','type':'image/png'},{'src':'/icon-512.png','sizes':'512x512','type':'image/png','purpose':'any'},{'src':'/icon-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open(D+'play.webmanifest','w'))
for n in(192,512): shutil.copy(f'icon-{n}.png',D)
REG="<script>if('serviceWorker'in navigator)addEventListener('load',()=>setTimeout(()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}),WAIT))</script>\n</body>"
open(D+'play.html','w').write(g)
for f,w in(('index.html',4000),('configure.html',4000),('privacy.html',1000),('play.html',300)):
    t=open(D+f).read(); assert t.count('</body>')==1,f; open(D+f,'w').write(t.replace('</body>',REG.replace('WAIT',str(w))))
h=hashlib.sha256(); [h.update(open(D+(x[1:] if x!='/play' else 'play.html'),'rb').read()) for x in FILES]
open(D+'sw.js','w').write(open('sw.js').read().replace('VERSION',h.hexdigest()[:10]).replace('LIST',_j.dumps(FILES)))
H=open(D+'_headers').read()
if '/sw.js' not in H: open(D+'_headers','w').write(H.rstrip()+'\n/sw.js\n  Cache-Control: no-cache\n')
print('without internet:',sum(os.path.getsize(D+(x[1:] if x!='/play' else 'play.html')) for x in FILES)//1024,'kB')
print(len(zipfile.ZipFile(Z).namelist()),'files',os.path.getsize(Z)//1000,'kB; ids',[x in s for x in('id="who"','id="talk"')], 'outside',set(re.findall(r'(?:src|href)="(https?://[^"]+)',s)))
