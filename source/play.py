s=open('conf.js').read(); a=s.index('/* ---- the drawing'); b=s.index('/* ---- the pieces move')
open('/mnt/user-data/outputs/slide/index.html','w').write(open('play.html').read().replace('PLAYJS','const $=q=>document.querySelector(q),G=380;\n'+s[a:b]+open('play_tail.js').read()))
