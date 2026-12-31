const OFF=document.documentElement.hasAttribute('data-offline'),SITE=document.documentElement.dataset.site;
/* ---- the game. A Morpho slides to and fro on the last one, the one way the real piece moves; tap, and it stays. From there on nothing is acted: every piece is a solid body with weight and friction (Planck, a Box2D), so it rocks, tips, tumbles and knocks others over by itself. You start with one life; every three Perfects win another, up to three. */
yaw=.92;pitch=.27;look();
const P=PLANCK,N=100,DEEP_=380,SNAP=24,INK='#1b1613',WHITE='#f7f1e6';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),tone=h=>({tint:rgb(h),bright:true}),cream=tone(WHITE),cork=tone('#cf9f6a'),back_=tone('#a97c4e');
const HIGH=[[1.75,'A person'],[3.05,'A basketball hoop'],[4.4,'A double-decker bus'],[5.5,'A giraffe'],[8,'A two-storey house'],[11,'A telegraph pole'],[15,'A cork oak'],[20,'A cinema screen'],[30,'A blue whale, on its tail'],[46,'The Statue of Liberty'],[75,'The Clérigos tower']];
const S=(n,a={})=>{const e=document.createElementNS('http://www.w3.org/2000/svg',n);for(const k in a)e.setAttribute(k,a[k]);return e};
let world,tower=[],loose=[],live=null,state='wait',view=null,then=0,left=0,eye=0,side=0,zed=0,level=.5,off_=0,seed=1,points=0,streak=0,clock=0,T=0,passed=0,lives=1,won=0,best=0,sound=true,ac=null,pace=.0167,wait=0,slow=1,bump=0,judged=true;
try{best=+localStorage.getItem('morpho-tower')||0}catch{}
const hud=$('.hud'),count=$('.points'),high=$('.high'),bar=$('.bar'),fill=$('.bar i'),word=$('.word'),first=$('.first'),end=$('.end'),hint=$('.tap'),dust=$('.dust'),hearts=$('.lives');
/* ---- sound */
const voice=(f,to,l,g,type='triangle',d=0)=>{if(!sound)return;try{ac??=new(window.AudioContext||webkitAudioContext);if(ac.state==='suspended')ac.resume();const t=ac.currentTime+d,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+l);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+l+.02)}catch{}};
const knock=(g=1)=>{voice(210,90,.11,.35*g);voice(900,300,.03,.08*g,'square')},chime=n=>{const f=392*2**([0,2,4,7,9,12,14,16,19,21][Math.min(n-1,9)]/12);voice(f,f,.28,.2);voice(f*2,f*2,.2,.07,'sine',.05)};
/* ---- bodies. 1 unit is 100 mm; the plane is depth across and height up */
const body=(y,z,a=0,type='dynamic')=>{const b=world.createBody({type,position:{x:(y+170)/N,y:(z+190)/N},angle:a,angularDamping:.05});b.createFixture({shape:new P.Box(DEEP_/2/N,G/2/N-.004),density:1,friction:.85,restitution:.04});return b};
const where=p=>{const q=p.b.getPosition();return{y:q.x*N-170,z:q.y*N-190,a:p.b.getAngle()}};
const begin=()=>{world=new P.World({gravity:{x:0,y:-62},allowSleep:true});const g=world.createBody();g.createFixture({shape:new P.Box(400,1,{x:0,y:-1},0),friction:.9,restitution:.12});
 world.on('post-solve',(c,i)=>{const f=i.normalImpulses[0]||0,a=c.getFixtureA().getBody().piece,b=c.getFixtureB().getBody().piece;if(f>26&&(a?.fell||b?.fell)&&T-(begin.last||0)>.09){begin.last=T;knock(Math.min(1,f/90));bump=Math.min(12,f/9);const w=c.getWorldManifold(null);const q=w?.points?.[0];if(q)puff([120+Math.random()*240,q.x*N-170,q.y*N],9)}})};

const fresh=()=>({t:tower.at(-1)?.t==='b'?'a':'b',seed:++seed,sq:0,sv:0});
const settle=(p,y,z,a)=>{p.b=body(y,z,a);p.b.piece=p;p.home=z;tower.push(p);while(tower.length>14&&tower[tower.length-15].b.getType()!=='static')tower[tower.length-15].b.setType('static');return p};
const topOf=()=>tower.length?where(tower.at(-1)):{y:0,z:-G,a:0},metres=()=>tower.length*.38+(tower.length?.06:0);
/* is there a joint that cannot carry what stands on it? Only used to know whether to wait and watch */
const doomed=()=>{let sum=0,n=0;const q=tower.map(where);for(let i=q.length-1;i>0;i--){sum+=q[i].y;n++;const m=sum/n+DEEP_/2,lo=Math.max(q[i].y,q[i-1].y),hi=Math.min(q[i].y,q[i-1].y)+DEEP_;if(m<lo+2||m>hi-2)return true}return false};
/* ---- play */
const swing=()=>({amp:330,beat:Math.min(4.3,1.95+tower.length*.062)});
const hang=()=>{const d=tower.length%2?1:-1;const u=topOf();live={...fresh(),dir:d,s:d*Math.PI/2,in:0,rel:0,v:0,y:u.y,z:u.z+G}};
const score=n=>{points+=n;count.textContent=points;count.classList.remove('pop');void count.offsetWidth;count.classList.add('pop')};
/* lives: a row of three, and the next one fills up by a third with every Perfect */
const showLives=()=>[...hearts.children].forEach((e,i)=>{e.style.setProperty('--k',i<lives?1:i===lives?won/3:0);e.classList.toggle('has',i<lives)});
for(let i=0;i<3;i++)hearts.insertAdjacentHTML('beforeend','<svg viewBox="VISTABOX"><path d="VISTAOUT"/><path d="VISTAOUT"/></svg>');
const start=()=>{first.hidden=end.hidden=true;hud.hidden=false;begin();tower=[];loose=[];points=streak=clock=passed=won=0;lives=1;watch.lost=false;watch.at=-9;showLives();state='play';judged=true;settle({...fresh(),t:'b'},0,0,0);count.textContent=0;high.textContent=metres().toFixed(1)+' m';hang();hint.hidden=false;knock()};
const say=(t,big,p)=>{const[x,y]=spot(p);word.textContent=t;word.className='word'+(big?' big':'');void word.offsetWidth;const w=word.offsetWidth;word.style.transform=`translate(${Math.max(12,Math.min(view.W-w-12,x-w/2))}px,${Math.max(150,y)}px)`;word.classList.add('on')};
const puff=(p,n)=>{for(let k=0;k<n;k++){const w=2+Math.random()*5,e=S('path',{d:`M${-w} 0l${w*.7} ${-w*.8} ${w*1.1} ${w*.5} ${-w*.6} ${w*.9}z`,fill:Math.random()<.3?INK:'#b9854f'});dust.append(e);const s=Math.random()<.5?-1:1;motes.push({e,p:[p[0]+(Math.random()-.5)*200,p[1]+(p[3]?s*DEEP_/2:0),p[2]],v:[(Math.random()-.5)*300,s*(160+Math.random()*420),60+Math.random()*260],t:0})}},motes=[];
const tap=()=>{if(state!=='play'||!live||live.in<.8)return;hint.hidden=true;watch.lost=false;const u=topOf(),y=live.y+live.rel,d=y-u.y,off=Math.abs(d),still_=Math.abs(u.a)<.02&&live.z-u.z-G<12,good=still_&&off<SNAP,p=live,home=(tower.at(-1)?.home??-G)+G;live=null;settle(p,good?u.y:y,good?u.z+G+1:p.z+1,still_?u.a:0);p.home=Math.min(home,p.home);p.rel=undefined;knock();navigator.vibrate?.(good?14:7);
 const at=[237,u.y+d,u.z+G*2+130];judged=false;p.age=0;
 wait=.05;if(doomed()||!still_){streak=clock=0;return}
 judged=true;puff([237,u.y+d+170,u.z+G+8,1],good?12:5);
 if(good){streak=clock>0?streak+1:1;clock=4.2;score(1+Math.min(streak,9));chime(streak);say(streak>1?`Perfect × ${streak}`:'Perfect',true,at);if(lives<3){if(++won===3){won=0;lives++;chime(8);}showLives()}}
 else{score(1);if(clock<=0)streak=0;say((off/10).toFixed(off<100?1:0)+' cm out',false,at)}
 high.textContent=metres().toFixed(1)+' m';while(HIGH[passed]&&metres()>HIGH[passed][0])passed++};
/* who has fallen? A piece that turned over, or that no longer stands where it stood */
const watch=()=>{let cutAt=-1;for(let i=0;i<tower.length;i++){const q=where(tower[i]);if(Math.abs(q.a)>.42||q.z<tower[i].home-150){cutAt=i;break}}
 if(cutAt<0)return;const gone=tower.splice(cutAt);for(const p of gone){p.fell=true;p.gone=T;loose.push(p);if(p.b.getType()==='static')p.b.setType('dynamic')}
 if(state==='over')tally();if(state!=='play')return;streak=clock=0;judged=true;if(live&&tower.length)live.t=tower.at(-1).t==='b'?'a':'b';
 if(!watch.lost&&T-(watch.at??-9)>1.4){watch.lost=true;watch.at=T;lives--;showLives();knock(.6);navigator.vibrate?.([20,40,60]);if(lives<1){state='fall';live=null;slow=.55;wait=1.5}else say(lives===1?'Last life':'2 lives left',true,[237,topOf().y,topOf().z+G*2+130])}
 if(!tower.length)settle({...fresh(),t:'b'},0,0,0);high.textContent=metres().toFixed(1)+' m';if(state==='over')tally()};
const tally=()=>{end.querySelector('p').textContent=`${tower.length} high, ${metres().toFixed(1)} m still standing. `+(over.new?'That is your best.':best?`Your best is ${best}.`:'')+(OFF&&!document.querySelector('.back')?' Still no internet, so one more?':'')};
const over=()=>{state='over';hint.hidden=true;const old=best;if(points>best){best=points;try{localStorage.setItem('morpho-tower',points)}catch{}}end.querySelector('h1').textContent=points+(points===1?' point':' points');over.new=points>old&&old;tally();end.hidden=false;hud.hidden=true};
const step=dt=>{T+=dt;world.step(dt,10,8);if(clock>0){clock-=dt;if(clock<=0)streak=0}watch();
 if(live){const u=topOf(),k=1-Math.exp(-dt*9);live.y+=(u.y-live.y)*k;live.z+=(u.z+G-live.z)*k;live.in=Math.min(1,live.in+dt/.4);const w=swing(),r=live.rel;if(live.in>=1)live.s+=dt*w.beat;live.rel=w.amp*Math.sin(live.s)+live.dir*(1-live.in)**2*1700;live.v+=((live.rel-r)/dt-live.v)*Math.min(1,dt*14)}
 for(const p of[...tower,...loose,...(live?[live]:[])]){p.sv+=(-p.sq*420-p.sv*15)*dt;p.sq+=p.sv*dt}
 if(state==='play'&&!live){wait-=dt;if(wait<=0){judged=true;hang()}}if(state==='fall'&&(wait-=dt)<=0)over();
 for(let i=loose.length-1;i>=0;i--){const p=loose[i];const w=where(p),low=w.z<520;p.b.setLinearDamping(low?Math.abs(w.y)>2200?7:2.2:0);p.b.setAngularDamping(low?2.4:.05)}
 bump*=Math.exp(-dt*11);slow+=(1-slow)*dt*1.5};
/* ---- the sheet behind: an elevation of the beach at Espinho, then the evening, then the night; and at their true heights the things the tower passes */
const SKYS=[[0,'#f3e4cb','#fffaf1'],[2,'#efd7b6','#fdf1de'],[4.5,'#e4ad84','#f7dcba'],[7,'#b0705d','#eab08a'],[10,'#4a3c50','#a86c64'],[14,'#1a1822','#3d3444'],[32,'#050507','#15141b']];
const rows=(a,b)=>{const p=rgb(a),q=rgb(b);return k=>`rgb(${p.map((v,i)=>Math.round((v+(q[i]-v)*k)*255))})`},hex=(a,b,k)=>rows(a,b)(k);
const sky=$('.sky'),air=[],put_=(h,x,far,svg)=>{const g=S('g');g.innerHTML=svg;sky.append(g);air.push({h,x,far,g});return g},rnd=(n=>()=>(n=n*16807%2147483647)/2147483647)(41);
/* a cloud is a handful of level strokes, longest in the middle; the sea the same, closer together towards the shore */
const strokes=(n,w,gap)=>{let d='';for(let i=0;i<n;i++){const k=Math.sin((i+.7)/(n+.4)*Math.PI),l=w*(.25+.75*k)*(.7+rnd()*.5),x=(rnd()-.5)*w*.5;d+=`M${(x-l/2).toFixed(1)} ${i*gap}h${(l*.62).toFixed(1)}m${10+rnd()*14|0} 0h${(l*.3).toFixed(1)}`}return`<path d="${d}"/>`};
const sun=S('g');sun.innerHTML='<circle r="1" fill="#d98e5b" stroke="none"/>';sky.append(sun);
/* the white floor runs back to the horizon, and the horizon stands high enough for whatever has rolled away on it */
put_(0,0,1,'<path class="land" d="M-6000 0H6000V4000H-6000z"/><path d="M-6000 0H6000"/>');let level_=50;const shade=S('path',{class:'shade'});sky.append(shade);
[[1.9,-.33,5,150],[3.2,.36,6,190],[4.6,-.36,5,220],[6.2,.33,7,240],[7.9,-.33,5,260],[9.8,.36,6,240],[12,-.36,5,200]].forEach(([h,x,n,w])=>put_(h,x,.6,strokes(n,w,9)));
put_(2.4,.3,.6,'<path d="M-15 2q8-11 15-1 7-10 15 1M22-17q6-8 11-1 5-7 11 1M-34-22q5-6 9-1 4-5 9 1"/>');
for(let k=0;k<9;k++){let d='',c='',x=0,y=0;for(let i=0;i<4+rnd()*3;i++){c+=`<circle class="dot" cx="${x|0}" cy="${y|0}" r="${(1.4+rnd()*1.8).toFixed(1)}"/>`;d+=(i?'L':'M')+(x|0)+' '+(y|0);x+=(rnd()-.35)*100;y+=(rnd()-.5)*90}put_(12+k*3.4,(k%2?1:-1)*(.18+rnd()*.2),.45,`<path class="far" d="${d}"/>${c}`)}
for(let k=0;k<90;k++)put_(9.5+rnd()*42,rnd()-.5,.32,`<circle class="dot" r="${(.6+rnd()*1).toFixed(1)}"/>`);
put_(15.5,.27,.4,'<circle class="flat" r="46"/><path class="far" d="M-20-38h40M-32-26h64M-39-14h52M-42-2h38M-40 10h30M-33 22h26"/>');
/* level marks, as on a section */
const marks=HIGH.map(([h,n])=>{const g=S('g',{class:'mark'});g.innerHTML=`<path d="M0 0H9000"/><path class="flat" d="M0 0l-6-10h12z"/><text y="-9" x="14">${n}, ${h} m</text>`;sky.append(g);return{h,g}});
const spot=p=>[view.W/2+(dot(p,R)-view.mx)*view.z,view.H/2-(dot(p,U)-view.my)*view.z];
const turn_=(p,tip)=>{const c=Math.cos(tip[0]),s=Math.sin(tip[0]),y=p[1]-tip[1],z=p[2]-tip[2];return[p[0],tip[1]+c*y-s*z,tip[2]+s*y+c*z]};
const grain=(()=>{const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d'),d=x.createImageData(180,180);for(let i=0;i<d.data.length;i+=4){const v=Math.random();d.data[i]=d.data[i+1]=d.data[i+2]=v<.5?30:255;d.data[i+3]=Math.random()*13}x.putImageData(d,0,0);return c.toDataURL()})();                  /* the tooth of the paper */
const loop=now=>{const raw=(now-then)/1000;then=now;left=Math.min(.12,left+Math.max(0,raw)*slow);while(left>=1/120){step(1/120);left-=1/120}
 let W=stage.clientWidth,H=stage.clientHeight,small=W<760,idle=state==='wait'||state==='over',near=Math.min(W/1160,H/1780,.62),n=Math.max(1,tower.length),goal=idle?Math.min(near*1.1,H*(small?.42:.74)/((n*G+260)*U[2])):near,q=1-Math.exp(-Math.min(.05,Math.max(0,raw))*4),top=topOf();
 let far_=0,fore=0;for(const p of loose){const y=where(p).y;far_=Math.max(far_,y);fore=Math.max(fore,-y)}if(idle&&loose.length)goal=Math.min(goal,(small?W*.38:W*.59-500)/(far_*R[1]+330),(small?W*.46:W*.31)/(fore*R[1]+330));       /* step back until all that fell is in sight, clear of the words */
 zed=zed?zed+(goal-zed)*q:goal;level+=((idle?small?.32:.54:.6)-level)*q;off_+=((idle&&!small?-W*.17:0)-off_)*q;side+=((idle?0:top.y)-side)*q;const tz=top.z+G;eye+=((idle?(n*G+60)/2:tz)-eye)*(1-Math.exp(-Math.min(.05,Math.max(0,raw))*(idle?3:4.5)));
 const z=zed,c=[237,170+side,eye];view={W,H,z,md:dot(c,D),deep:Math.max(9000,(idle?tower.length*G*.16:0)+6500+Math.max(far_,fore)),mx:dot(c,R)-off_/z,my:dot(c,U)+(level-.5)*H/z+bump*Math.sin(T*70)*.7/z};
 const m=eye/1000;let i=0;while(i<SKYS.length-2&&SKYS[i+1][0]<m)i++;const k=Math.min(1,Math.max(0,(m-SKYS[i][0])/(SKYS[i+1][0]-SKYS[i][0])));const night=m>6.2;if(night!==loop.night){loop.night=night;document.body.classList.toggle('night',night)}stage.style.background=`url(${grain}),linear-gradient(${hex(SKYS[i][1],SKYS[i+1][1],k)},${hex(SKYS[i][2],SKYS[i+1][2],k)})`;
 const at0=spot([237,170,0]),u=z*U[2];level_+=(Math.max(small?40:50,Math.min(H*.45,loose.length?(far_+430)*z*-U[1]*-1+34:0))-level_)*q;const sea=at0[1]-level_;
 for(const e of[first,end])if(small){e.style.top='';e.classList.toggle('low',sea<e.offsetTop+10)}else if(!e.hidden){const h=e.offsetHeight,low=e===end&&sea+34+h<H-24;e.style.top=(low?Math.max(sea+34,(H-h)/2):Math.min((H-h)/2,sea-30-h))+'px';e.classList.toggle('low',low)}          /* the words keep to one side of the horizon */
 {let d='';for(const p of[tower[0],...loose]){if(!p)continue;const w=where(p),c=Math.abs(Math.cos(w.a)),n=Math.abs(Math.sin(w.a)),h=190*(c+n);if(w.z+190-h>60)continue;const a=w.y+170-h+20,b=w.y+170+h-40,P=[[10,a],[465,a],[640,a+70],[640,b+70],[180,b+70],[10,b]].map(([x,y])=>spot([x,y,0]).map(v=>v.toFixed(1)));d+='M'+P.join('L')+'z'}shade.setAttribute('d',d)}
 for(const a of air){let X,Y,k;if(!a.h){X=at0[0];Y=sea;k=1}else{k=small?.75:1.15;X=W/2+a.x*Math.min(W,1400);Y=H*.5+(m-a.h)*a.far*1000*near*U[2]}
  const on=Y>-260&&(a.h?Y<H+60:Y<H+900);a.g.style.display=on?'':'none';if(on&&a.h)a.g.style.opacity=idle?(state==='over'&&!small&&a.x>0?0:SITE&&a.x<0?Math.max(0,Math.min(1,(Y-90)/50)):1):a.x>0&&!small?1:Math.max(0,Math.min(1,(Y-(small?150:220))/90));if(on)a.g.setAttribute('transform',`translate(${X.toFixed(1)} ${Y.toFixed(1)}) scale(${k.toFixed(3)})`)}
 const sr=Math.min(W,H)*(small?.24:.2);sun.setAttribute('transform',`translate(${W*(small?.7:.36)} ${Math.min(sea,H*.3+m*H*.085)}) scale(${sr})`);sun.style.opacity=Math.max(0,Math.min(1,(8.5-m)/3));
 for(const q of marks){const Y=at0[1]-q.h*1000*u,on=!idle&&Y>(small?150:230)&&Y<H-10&&(!small||q.h*1000>eye+260);q.g.style.display=on?'':'none';if(on){q.g.setAttribute('transform',`translate(${small?18:48} ${Y.toFixed(1)})`);q.g.classList.toggle('past',metres()>q.h)}}
 const list=[];
 const draw=(p,y,zz,a,cy,cz)=>{const v=p.t==='a'?'vista':'vault',id=(p.seed*5)%245+1,tip=[a,cy??y+170,cz??zz+190],sq=Math.max(-.3,Math.min(.3,p.sq));for(const[j,s]of['body','front','back',...(v==='vault'?['drawer']:[])].entries())list.push({mesh:(s==='back'?'vault':v)+'_'+s,at:[0,y,zz],kind:j===0?0:1,tone:j===0?cream:j===2?back_:cork,id:id+j,dim:1,seed:p.seed,tip,sq});};
 const base=idle?0:Math.max(0,tower.length-9);for(const p of loose){const w=where(p);draw(p,w.y,w.z,w.a)}tower.forEach((p,i)=>{if(i<base)return;const w=where(p);draw(p,w.y,w.z,w.a)});
 if(live)draw(live,live.y+live.rel,live.z,0,live.y+live.rel+170,live.z+190)
 if(raw>0&&raw<.2){pace=mix(pace,raw,.1);if(pace>.021)lean=Math.max(.5,lean-.03);else if(pace<.0135&&lean<1)lean=Math.min(1,lean+.01)}
 render(list,view,true);fill.style.transform=`scaleX(${Math.max(0,clock/4.2)})`;bar.classList.toggle('on',clock>0);
 const d=Math.min(.05,Math.max(0,raw));for(let q=motes.length-1;q>=0;q--){const m=motes[q];m.t+=d;m.v[2]-=700*d;m.p=m.p.map((a,i)=>a+m.v[i]*d);if(m.t>.55){m.e.remove();motes.splice(q,1);continue}const[x,y]=spot(m.p);m.e.setAttribute('transform',`translate(${x} ${y}) scale(${(1-m.t/.55)*1.1}) rotate(${m.t*500})`)}
 requestAnimationFrame(loop)};
/* no internet: the game says so, and once the connection is back it offers the way to the page that was asked for */
if(OFF){document.body.classList.add('offline');document.title='No internet, but there is Morpho Tower';
 first.querySelector('h1').textContent='Your internet fell over';first.querySelector('p').innerHTML='Don’t let your tower do the same. Tap to stop each <b class="mo">Morpho</b>, as straight as you can. Three Perfects win you a life.';
 const back=()=>fetch('/robots.txt?'+Date.now(),{cache:'no-store'}).then(r=>{if(!r.ok||back.done)return;back.done=true;for(const c of[first,end]){const a=document.createElement('a');a.className='text back';a.href=/^\/play/.test(location.pathname)?'/':location.pathname+location.search+location.hash;a.textContent='Internet is back';a.onclick=e=>{e.preventDefault();location.href===a.href?location.reload():location.assign(a.href)};c.querySelector('.do').append(a)}if(state==='over')tally()}).catch(()=>{});
 addEventListener('online',()=>setTimeout(back,800));setInterval(()=>back.done||document.hidden||back(),20000)}
stage.addEventListener('pointerdown',e=>{e.preventDefault();tap()});
addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat&&state==='play'){e.preventDefault();tap()}});
for(const b of document.querySelectorAll('.go'))b.onclick=()=>{b.blur();start()};
$('.sound').onclick=e=>{sound=!sound;e.currentTarget.textContent=sound?'Sound on':'Sound off';e.currentTarget.setAttribute('aria-pressed',sound);e.currentTarget.blur()};
$('.share').onclick=async e=>{const b=e.currentTarget,t=`${points} points in Morpho Tower. Can you stack higher?`;try{if(navigator.share)await navigator.share({text:t,...(SITE?{url:SITE}:{})});else{await navigator.clipboard.writeText(SITE?t+' '+SITE:t);b.textContent='Copied'}}catch{}setTimeout(()=>b.textContent='Share',2000)};
if(!gl)$('.first p').textContent='This browser cannot draw the game.';
else fetch('morpho3d.json').then(r=>r.json()).then(j=>{setup(j);begin();settle({...fresh(),t:'b',},0,0,0);settle({...fresh(),t:'a'},0,G+1,0);eye=G;then=performance.now();requestAnimationFrame(loop)}).catch(e=>{console.warn(e);$('.first p').textContent='The game did not load. Reload the page.'});
