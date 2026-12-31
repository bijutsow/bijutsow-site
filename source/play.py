import re,subprocess
s=open('engine2d.js').read(); a=s.index('/* ---- the drawing'); b=s.index('/* ---- the pieces move'); e=s[a:b]
def r(x,y):
    global e
    assert e.count(x)==1,(e.count(x),x[:80]); e=e.replace(x,y)
i=e.index("  if(kind==0){"); j=e.index("  c=vec4(col*dim,1);"); e=e[:i]+"""  float l=dot(r,normalize(R*-.62+U*.6+D*.5));vec3 t=tint;                                    /* the PETG is one even white that only leans a little away from the light */
  if(kind==0){vec3 f=cross(dFdx(o),dFdy(o));if(dot(cross(dFdx(v),dFdy(v)),D)<0.)f=-f;if(o.x>20.&&o.x<360.&&o.z>20.&&o.z<390.&&dot(f.xz,vec2(190.,206.)-o.xz)>0.&&abs(n.y)<.9)t*=vec3(.62,.57,.52);col=t*mix(.87,1.,smoothstep(-.35,.85,l));}
  else{vec3 base=t*mix(1.,.72,smoothstep(.45,.1,l));for(int i=0;i<2;i++){float s=i==0?9.:21.;vec2 g=q/s+float(i)*3.7,j=floor(g);float h=rnd(j);vec2 m=vec2(rnd(j+7.),rnd(j+13.))*.6+.2;float a=h*6.283;vec2 d=(g-j-m)*s;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;
    base=mix(base,rnd(j+21.)>.3?t*vec3(.5,.4,.3):mix(t,vec3(1.,.93,.8),.6),smoothstep(.7,-.7,(length(d*vec2(1.,2.2))-(i==0?mix(.5,1.7,rnd(j+3.)):mix(1.,4.,rnd(j+3.))))*zoom)*step(.35,h)*.5);}col=base;}
"""+e[j:]
r("uniform vec3 tip;out vec3 v;","uniform vec3 tip;uniform float sq;out vec3 v;"); r("void main(){o=a*.02;vec3 q=o+move;","void main(){o=a*.02;vec3 b=vec3(237.5+(o.x-237.5)*(1.-sq*.5),170.+(o.y-170.)*(1.-sq*.5),o.z*(1.+sq));vec3 q=b+move;")
r("if(!here&&hard&&!bone)e=0.;",""); r("if(dot(n,nor(m))<.8)e=1.;","if(cork&&dot(n,nor(m))<.8)e=1.;"); r("vec3 ink=cork?vec3(.1,.055,.02):vec3(1.,.98,.945);","vec3 ink=vec3(.105,.085,.075);")
r("gl.uniform3fv(face.u('tip'),p.tip||[0,0,0]);","gl.uniform3fv(face.u('tip'),p.tip||[0,0,0]);gl.uniform1f(face.u('sq'),p.sq||0);"); r("gl.uniform1f(line.u('w'),.62*dpr*ss)","gl.uniform1f(line.u('w'),.6*dpr*ss)")
r("return mix(b,vec4(ink*(pale?.45:1.),1),e);","return mix(b,vec4(ink,1),here?e*thin:e*thin*thin);"); r("uniform float ss,w,mm;","uniform float ss,w,mm,thin;"); r("gl.uniform1f(line.u('mm'),2*DEEP);","gl.uniform1f(line.u('mm'),2*DEEP);gl.uniform1f(line.u('thin'),Math.max(.12,Math.min(1,z*G/70)));")    # far away the lines thin out instead of turning everything black
r('if(on==2&&abs(s)*mm>9.)e=1.;','if(on==2&&(cork?abs(s)*mm>9.:s*mm>14.&&s>.5*far))e=1.;'); r('float s=0.;int on=0;','float s=0.,far=0.;int on=0;'); r('s+=texture(deep,q).r-z;on++;','float dz=texture(deep,q).r-z;s+=dz;far=max(far,abs(dz));on++;')   # a surface seen almost edge on is not a step
_i=open('icon_bw.svg').read(); _d=re.search(r' d="([^"]+)"',_i)[1]; _o=_d; _v=re.search(r'viewBox="([^"]+)"',_i)[1]
r('id,(bright?2.:1.)*.25+(dim<1.?.5:0.))','id,kind==0?.75:.5)')          # which of the two it is, for the lines
# depth is measured from where the eye looks, not from the floor: otherwise a tower of 25 m climbs through the near plane and its pieces are cut open
r("-dot(q,D)/${DEEP}.,1);}","-(dot(q,D)-deep0)/deep1,1);}"); r("uniform vec3 tip;uniform float sq;","uniform vec3 tip;uniform float sq,deep0,deep1;")
r("const render=(list,{W,H,z,mx,my},quick)=>{","const render=(list,{W,H,z,mx,my,md,deep},quick)=>{"); r("gl.uniform1f(face.u('zoom'),zoom);","gl.uniform1f(face.u('zoom'),zoom);gl.uniform1f(face.u('deep0'),md);gl.uniform1f(face.u('deep1'),deep);"); r("gl.uniform1f(line.u('mm'),2*DEEP);","gl.uniform1f(line.u('mm'),2*deep);")
t=open('play_tail.js').read().replace('VISTAOUT',_o).replace('VISTABOX',_v).replace('const P=PLANCK,','const P=planck,')
open('/home/claude/three/game.js','w').write("import * as planck from 'planck';\nconst $=q=>document.querySelector(q),G=380;\n"+e+t)
print(subprocess.run('cd /home/claude/three && npx esbuild game.js --bundle --minify --format=iife --target=es2022 --outfile=/mnt/user-data/outputs/slide/game.js 2>&1 | tail -3',shell=True,capture_output=True,text=True).stdout)
open('/mnt/user-data/outputs/slide/index.html','w').write(open('play.html').read())

# the same game as a page of the site: the logo leads home, and the end leads to the configurator
import shutil
S='/mnt/user-data/outputs/site/'; h=open('play.html').read()
def q(a,b):
    global h
    assert h.count(a)==1,a; h=h.replace(a,b)
q('<html lang="en">','<html lang="en" data-site="https://bijutsow.com/play">'); q('<title>Morpho Tower</title>','<title>Morpho Tower | Bijutsow</title>')
q('<!--SITE0-->','<a class="home" href="index.html" aria-label="Bijutsow, back to the site"><img src="logo.png" width="1207" height="236" alt="Bijutsow"></a>'); q('<!--SITE1-->','<a class="text site" href="configure.html">Build yours</a>')
q('/* the result waits','.home{position:fixed;left:20px;top:22px}.home img{display:block;width:120px;height:auto;filter:brightness(0);transition:filter .8s}.night .home img{filter:none}.hud:not([hidden])~.home{display:none}a.text{color:inherit}\n@media(min-width:760px){.home{left:48px;top:40px}.home img{width:144px}}\n/* the result waits')
open(S+'play.html','w').write(h); shutil.copy('/mnt/user-data/outputs/slide/game.js',S); shutil.copy('/mnt/user-data/outputs/slide/morpho3d.json',S)
