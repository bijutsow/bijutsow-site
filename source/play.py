import re,subprocess
s=open('engine2d.js').read(); a=s.index('/* ---- the drawing'); b=s.index('/* ---- the pieces move'); e=s[a:b]
def r(x,y):
    global e
    assert e.count(x)==1,(e.count(x),x[:80]); e=e.replace(x,y)
i=e.index("  if(kind==0){"); j=e.index("  c=vec4(col*dim,1);"); e=e[:i]+"""  float l=dot(r,normalize(R*-.5+U*.62+D*.6));vec3 t=tint;if(kind==0&&o.x>26.&&o.x<354.&&o.z>28.&&o.z<384.)t=vec3(.29,.185,.235);          /* flat colour in three steps, like cut paper; inside the frame it is dusk */
  col=t*(l>.42?1.:l>.02?.86:.7);
"""+e[j:]
r("uniform vec3 tip;out vec3 v;","uniform vec3 tip;uniform float sq;out vec3 v;"); r("void main(){o=a*.02;vec3 q=o+move;","void main(){o=a*.02;vec3 b=vec3(237.5+(o.x-237.5)*(1.-sq*.5),170.+(o.y-170.)*(1.-sq*.5),o.z*(1.+sq));vec3 q=b+move;")
r("if(!here&&hard&&!bone)e=0.;",""); r("vec3 ink=cork?vec3(.1,.055,.02):vec3(1.,.98,.945);","vec3 ink=vec3(.2,.125,.1);")
r("gl.uniform3fv(face.u('tip'),p.tip||[0,0,0]);","gl.uniform3fv(face.u('tip'),p.tip||[0,0,0]);gl.uniform1f(face.u('sq'),p.sq||0);"); r("gl.uniform1f(line.u('w'),.62*dpr*ss)","gl.uniform1f(line.u('w'),1.35*dpr*ss)")
i=open('icon_bw.svg').read(); d=re.search(r' d="([^"]+)"',i)[1]; v=re.search(r'viewBox="([^"]+)"',i)[1]
t=open('play_tail.js').read().replace('VISTAPATH',d).replace('VISTABOX',v).replace('const P=PLANCK,','const P=planck,')
open('/home/claude/three/game.js','w').write("import * as planck from 'planck';\nconst $=q=>document.querySelector(q),G=380;\n"+e+t)
print(subprocess.run('cd /home/claude/three && npx esbuild game.js --bundle --minify --format=iife --target=es2022 --outfile=/mnt/user-data/outputs/slide/game.js 2>&1 | tail -3',shell=True,capture_output=True,text=True).stdout)
open('/mnt/user-data/outputs/slide/index.html','w').write(open('play.html').read())
