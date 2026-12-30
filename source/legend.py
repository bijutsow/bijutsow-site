import re,random,json
random.seed(7)
P=[tuple(map(float,p.split())) for p in re.findall(r'[ML]([-\d.]+ [-\d.]+)',re.search(r' d="([^"]+)"',open('/home/claude/siteas/m_solid.svg').read()).group(1))]
# the right flank of the structure, enlarged a little: 165 mm of it over the 240px
fl=[(x,-y) for x,y in P if x>330 and 172<-y<352]; fl.sort(key=lambda p:-p[1])
top=346; k=240/165; pts=[((x-376)*k,(top-z)*k) for x,z in fl]
print('flank',len(pts),min(p[0] for p in pts),max(p[0] for p in pts),max(abs(a[0]-b[0]) for a,b in zip(pts,pts[1:])))
d='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)
petg=f'<defs><path id="flank" d="{d}"/></defs><g fill="none" stroke="currentColor" stroke-width="1" opacity=".6">'+''.join(f'<use href="#flank" x="{x}"/>' for x in range(-36,253,12))+'</g>'
def grains(test=lambda x,y:True):
    o=''
    for i in range(20):
        for j in range(20):
            if random.random()<.25: continue
            x=(i+.2+.6*random.random())*12; y=(j+.2+.6*random.random())*12; r=.8+2.1*random.random(); a=random.random()*180
            if test(x,y): o+=f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{r:.1f}" ry="{r*.5:.1f}" transform="rotate({a:.0f} {x:.1f} {y:.1f})"/>'
    return f'<g fill="currentColor" opacity=".85">{o}</g>'
def weave(test):
    o=''
    for i in range(20):
        for j in range(20):
            x,y=i*12+6,j*12+6
            if test(x,y): o+=f'M{x-4} {y}h8' if (i+j)%2 else f'M{x} {y-4}v8'
    return f'<path d="{o}" fill="none" stroke="currentColor" stroke-width="1" opacity=".75"/>'
top_=lambda x,y:x+y<234; bot=lambda x,y:x+y>246
sw=[petg,grains(),weave(top_)+grains(bot)+'<path d="M240 0L0 240" stroke="currentColor"/>']
tx=[('PETG structure','3D printed from pellets. One day our own, made from city and sea waste.'),('Cork panels and drawer','Natural and renewable. Hand-harvested in Portugal.'),('Cotton or cork top','A soft cushion in 100% cotton fabric, or a hard cork surface.')]
LEG='<ul>'+''.join(f'<li><svg viewBox="0 0 240 240" aria-hidden="true">{s}</svg><p><b>{a}</b>{b}</p></li>\n' for s,(a,b) in zip(sw,tx))+'</ul>'
CSS='''<style>
/* Key to the drawing: two cells square, each with its name beside it. */
.key{position:relative;height:360px;margin-bottom:108px;font-size:18px;line-height:24px}
.key ul{list-style:none;margin:0;padding:0}
.key li{--gap:min(480px,var(--wide)/2 - 180px);position:absolute;top:120px;width:min(360px,var(--wide));left:calc(var(--cx) - 180px - var(--gap));display:grid;grid-template-columns:121px 1fr;gap:23px}
.key li:nth-child(2){left:calc(var(--cx) - 180px)}.key li:nth-child(3){left:calc(var(--cx) - 180px + var(--gap))}
.key svg{display:block;width:121px;height:121px;border:1px solid var(--ink);background:#000;overflow:hidden}
.key p{margin:0}.key li p{padding-top:6px;color:rgb(255 250 241/.72)}
.key b{display:block;margin-bottom:12px;font-weight:500;color:var(--ink)}
@media(max-width:1139px){.key{height:660px;margin-bottom:24px}.key li:nth-child(n){left:calc(var(--cx) - var(--wide)/2)}.key li:nth-child(1){top:60px}.key li:nth-child(2){top:240px}.key li:nth-child(3){top:420px}}
@media(min-width:760px) and (max-width:1139px){.key{height:420px}.key li:nth-child(n){top:60px;width:240px;grid-template-columns:1fr;gap:15px}.key li:nth-child(1){left:calc(var(--cx) - 360px)}.key li:nth-child(2){left:calc(var(--cx) - 120px)}.key li:nth-child(3){left:calc(var(--cx) + 120px)}.key li p{padding-right:24px}}
</style>
<section class="key" aria-label="Materials">
'''+LEG+'''
</section>

'''

J=json.load(open('/home/claude/siteas/paths.json')); VA=re.search(r' d="([^"]+)"',open('/home/claude/siteas/m_vault.svg').read()).group(1); VI=re.search(r' d="([^"]+)"',open('/home/claude/siteas/m_vista.svg').read()).group(1)
random.seed(11)
WHY=open('why.html').read()
from urllib.parse import quote
EDGE=quote('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 39.97"><path d="'+json.load(open("edge.json"))["d"]+'"/></svg>',safe=" =:/\"<>").replace('"',"'").replace('<','%3C').replace('>','%3E')
open('edge.txt','w').write(EDGE)
WHY=WHY.replace('EDGE',EDGE)
s=open('build.py').read()
s=re.sub(r"<style>\n/\* The (?:problem\.|sheet turns over:).*?</section>\n\n",'',s,flags=re.S)
s=s.replace('\nSETJS','')
s=re.sub(r'<!--J-->.*?<!--/J-->\n+','',s,flags=re.S)
s=re.sub(r"<style>\n/\* Key to the drawing.*?</section>\n\n",'',s,flags=re.S)
i=s.index('ENDHTML'); s=s[:i]+open('join.html').read()+CSS+WHY.replace('SOLID',re.search(r' d="([^"]+)"',open('/home/claude/siteas/m_solid.svg').read()).group(1))+s[i:]
open('build.py','w').write(s)
