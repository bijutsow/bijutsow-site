import re
s=open('conf.js').read(); a=s.index('/* ---- the drawing'); b=s.index('/* ---- the pieces move')
i=open('icon_bw.svg').read(); d=re.search(r' d="([^"]+)"',i)[1]; v=re.search(r'viewBox="([^"]+)"',i)[1]
j='const $=q=>document.querySelector(q),G=380;\n'+s[a:b]+open('play_tail.js').read().replace('VISTAPATH',d).replace('VISTABOX',v)
open('/mnt/user-data/outputs/slide/index.html','w').write(open('play.html').read().replace('PLAYJS',lambda m:j) if 0 else open('play.html').read().replace('PLAYJS',j))
