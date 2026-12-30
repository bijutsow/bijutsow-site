/* ---- the game. A Morpho slides to and fro on the last one, the one way the real piece moves; tap, and it stays. From there on nothing is acted: every piece is a solid body with weight and friction (Planck, a Box2D), so it rocks, tips, tumbles and knocks others over by itself. Three falls end it. */
yaw=.92;pitch=.27;look();
const P=PLANCK,N=100,DEEP_=380,SNAP=24,INK='#33201a',COATS=['#f2b25c','#f27d52','#6cc3a0','#f7d35e','#e8697d','#7fb2e5'],CREAM='#fff6e6';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),tone=h=>({tint:rgb(h),bright:true}),coat=COATS.map(tone),cream=tone(CREAM),dusk=tone('#4a2f3c');
const HIGH=[[1.75,'a person'],[3.05,'a basketball hoop'],[5.5,'a giraffe'],[8,'a house'],[11,'a telegraph pole'],[15,'a cork oak'],[20,'a cinema screen'],[30,'a blue whale'],[46,'the Statue of Liberty'],[76,'the Clérigos tower']];
const S=(n,a={})=>{const e=document.createElementNS('http://www.w3.org/2000/svg',n);for(const k in a)e.setAttribute(k,a[k]);return e};
let world,tower=[],loose=[],live=null,state='wait',view=null,then=0,left=0,eye=0,side=0,zed=0,level=.5,off_=0,seed=1,points=0,streak=0,clock=0,lives=3,T=0,passed=0,best=0,sound=true,ac=null,pace=.0167,wait=0,slow=1,bump=0,judged=true;
try{best=+localStorage.getItem('morpho-tower')||0}catch{}
const hud=$('.hud'),count=$('.points'),high=$('.high'),bar=$('.bar'),fill=$('.bar i'),word=$('.word'),first=$('.first'),end=$('.end'),hint=$('.tap'),faces=$('.faces'),dust=$('.dust'),lifeBox=$('.lives');
/* ---- sound */
const voice=(f,to,l,g,type='triangle',d=0)=>{if(!sound)return;try{ac??=new(window.AudioContext||webkitAudioContext);if(ac.state==='suspended')ac.resume();const t=ac.currentTime+d,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+l);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+l+.02)}catch{}};
const knock=(g=1)=>{voice(210,90,.11,.35*g);voice(900,300,.03,.08*g,'square')},chime=n=>{const f=392*2**([0,2,4,7,9,12,14,16,19,21][Math.min(n-1,9)]/12);voice(f,f,.28,.2);voice(f*2,f*2,.2,.07,'sine',.05)},whee=()=>{voice(980,190,.95,.09,'sine');voice(1010,200,.95,.05,'triangle',.02)};
/* ---- bodies. 1 unit is 100 mm; the plane is depth across and height up */
const body=(y,z,a=0,type='dynamic')=>{const b=world.createBody({type,position:{x:(y+170)/N,y:(z+190)/N},angle:a,angularDamping:.05});b.createFixture({shape:new P.Box(DEEP_/2/N,G/2/N-.004),density:1,friction:.85,restitution:.04});return b};
const where=p=>{const q=p.b.getPosition();return{y:q.x*N-170,z:q.y*N-190,a:p.b.getAngle()}};
const begin=()=>{world=new P.World({gravity:{x:0,y:-62},allowSleep:true});const g=world.createBody();g.createFixture({shape:new P.Box(400,1,{x:0,y:-1},0),friction:.9,restitution:.12});
 world.on('post-solve',(c,i)=>{const f=i.normalImpulses[0]||0,a=c.getFixtureA().getBody().piece,b=c.getFixtureB().getBody().piece;if(f>26&&(a?.fell||b?.fell)&&T-(begin.last||0)>.09){begin.last=T;knock(Math.min(1,f/90));bump=Math.min(12,f/9);const w=c.getWorldManifold(null);const q=w?.points?.[0];if(q)puff([120+Math.random()*240,q.x*N-170,q.y*N],7,CREAM)}})};
const coatOf=()=>{let k;do k=Math.random()*coat.length|0;while(k===coatOf.last);coatOf.last=k;return k};
const fresh=()=>({t:Math.random()<.5?'a':'b',seed:++seed,c:coatOf(),sq:0,sv:0,mood:'calm',blink:1+Math.random()*4});
const settle=(p,y,z,a)=>{p.b=body(y,z,a);p.b.piece=p;p.home=z;tower.push(p);while(tower.length>14&&tower[tower.length-15].b.getType()!=='static')tower[tower.length-15].b.setType('static');return p};
const topOf=()=>tower.length?where(tower.at(-1)):{y:0,z:-G,a:0},metres=()=>tower.length*.38+(tower.length?.06:0);
/* is there a joint that cannot carry what stands on it? Only used to know whether to wait and watch */
const doomed=()=>{let sum=0,n=0;const q=tower.map(where);for(let i=q.length-1;i>0;i--){sum+=q[i].y;n++;const m=sum/n+DEEP_/2,lo=Math.max(q[i].y,q[i-1].y),hi=Math.min(q[i].y,q[i-1].y)+DEEP_;if(m<lo+2||m>hi-2)return true}return false};
/* ---- play */
const swing=()=>({amp:330,beat:Math.min(4.3,1.95+tower.length*.062)});
const hang=()=>{const d=tower.length%2?1:-1;live={...fresh(),dir:d,s:d*Math.PI/2,in:0,rel:0,v:0}};
const drawLives=()=>[...lifeBox.children].forEach((e,i)=>e.classList.toggle('lost',i>=lives));
const score=n=>{points+=n;count.textContent=points;count.classList.remove('pop');void count.offsetWidth;count.classList.add('pop')};
const start=()=>{first.hidden=end.hidden=true;hud.hidden=lifeBox.hidden=false;begin();tower=[];loose=[];points=streak=clock=passed=0;lives=3;state='play';judged=true;drawLives();settle({...fresh(),t:'b'},0,0,0);count.textContent=0;high.textContent=metres().toFixed(1)+' m';hang();hint.hidden=false;knock()};
const say=(t,big,p)=>{const[x,y]=spot(p);word.textContent=t;word.className='word'+(big?' big':'');void word.offsetWidth;const w=word.offsetWidth;word.style.transform=`translate(${Math.max(12,Math.min(view.W-w-12,x-w/2))}px,${Math.max(150,y)}px)`;word.classList.add('on')};
const puff=(p,n,c)=>{for(let k=0;k<n;k++){const e=S('circle',{r:4+Math.random()*8,fill:c,stroke:INK,'stroke-width':2.5});dust.append(e);const s=Math.random()<.5?-1:1;motes.push({e,p:[p[0]+(Math.random()-.5)*200,p[1]+(p[3]?s*DEEP_/2:0),p[2]],v:[(Math.random()-.5)*300,s*(160+Math.random()*420),60+Math.random()*260],t:0})}},motes=[];
const tap=()=>{if(state!=='play'||!live||live.in<.8)return;hint.hidden=true;const u=topOf(),d=live.rel,off=Math.abs(d),good=off<SNAP,p=live;live=null;settle(p,good?u.y:u.y+d,u.z+G+1,u.a);p.sv=good?-7:-4.5;p.rel=undefined;knock();navigator.vibrate?.(good?14:7);bump=good?5:3;
 const at=[237,u.y+d,u.z+G*2+130];judged=false;p.age=0;
 if(doomed()){streak=clock=0;wait=2.6;slow=.8;for(const q of tower.slice(-3))q.mood='fear';say(['Whoa','Uh-oh','Oh no'][Math.random()*3|0],false,at);return}
 judged=true;wait=.1;puff([237,u.y+d+170,u.z+G+8,1],good?8:4,good?'#ffd66b':CREAM);
 if(good){streak=clock>0?streak+1:1;clock=4.2;score(1+Math.min(streak,9));chime(streak);say(streak>1?`Perfect × ${streak}`:'Perfect',true,at);for(const q of tower.slice(-4)){q.mood='joy';q.glad=.9}if(streak%5===0&&lives<3){lives++;drawLives();setTimeout(()=>say('Extra life',true,at),700)}}
 else{score(1);if(clock<=0)streak=0;say(off<90?'Good':Math.round(off/10)+' cm out',false,at)}
 high.textContent=metres().toFixed(1)+' m';const h=HIGH[passed];if(h&&metres()>h[0]){while(HIGH[passed]&&metres()>HIGH[passed][0])passed++;const t='Taller than '+HIGH[passed-1][1];setTimeout(()=>state==='play'&&view&&say(t,false,[237,topOf().y,topOf().z+G+320]),640)}};
/* who has fallen? A piece that turned over, or that no longer stands where it stood */
const watch=()=>{let cutAt=-1;for(let i=0;i<tower.length;i++){const q=where(tower[i]);if(Math.abs(q.a)>.42||q.z<tower[i].home-150){cutAt=i;break}}
 if(cutAt<0)return;const gone=tower.splice(cutAt);for(const p of gone){p.fell=true;p.mood='fear';p.gone=T;loose.push(p);if(p.b.getType()==='static')p.b.setType('dynamic')}
 if(state!=='play')return;if(!live||T-(watch.last??-9)>1.6){watch.last=T;lives--;drawLives();whee();navigator.vibrate?.([20,40,60]);streak=clock=0;if(lives<=0){lives=0;state='fall';live=null;wait=1.5}else{wait=Math.max(.75,Math.min(wait,.75));judged=true}}
 if(!tower.length&&state==='play'){settle({...fresh(),t:'b'},0,0,0)}high.textContent=metres().toFixed(1)+' m'};
const over=()=>{state='over';hint.hidden=true;const old=best;if(points>best){best=points;try{localStorage.setItem('morpho-tower',points)}catch{}}end.querySelector('h1').textContent=points+(points===1?' point':' points');end.querySelector('p').textContent=`${tower.length} high, ${metres().toFixed(1)} m still standing. `+(points>old&&old?'That is your best.':best?`Your best is ${best}.`:'');end.hidden=false;hud.hidden=lifeBox.hidden=true;for(const p of tower)p.mood='calm'};
const step=dt=>{T+=dt;world.step(dt,10,8);if(clock>0){clock-=dt;if(clock<=0)streak=0}watch();
 if(live){live.in=Math.min(1,live.in+dt/.4);const w=swing(),r=live.rel;if(live.in>=1)live.s+=dt*w.beat;live.rel=w.amp*Math.sin(live.s)+live.dir*(1-live.in)**2*1700;live.v+=((live.rel-r)/dt-live.v)*Math.min(1,dt*14)}
 for(const p of[...tower,...loose,...(live?[live]:[])]){p.sv+=(-p.sq*420-p.sv*15)*dt;p.sq+=p.sv*dt;p.blink-=dt;if(p.blink<-.12)p.blink=1.5+Math.random()*4;if(p.glad>0&&(p.glad-=dt)<=0)p.mood='calm'}
 if(state==='play'&&!live){wait-=dt;if(wait<=0){judged=true;for(const p of tower)if(p.mood==='fear')p.mood='calm';hang()}}if(state==='fall'&&(wait-=dt)<=0)over();
 for(let i=loose.length-1;i>=0;i--){const p=loose[i];if(T-p.gone>7||where(p).z<eye-4200){world.destroyBody(p.b);loose.splice(i,1)}}
 bump*=Math.exp(-dt*11);slow+=(1-slow)*dt*1.5};
/* ---- what goes by: a cartoon of Espinho, then the sky, then further */
const SKYS=[[0,'#9fdcef','#e9f7ee'],[7,'#7cc7ea','#c9edf2'],[14,'#f39f7c','#ffd9a0'],[22,'#5b4a86','#e88f8a'],[32,'#1f2350','#4a4283'],[60,'#0b0c22','#1b1d44']];
const hex=(a,b,k)=>{const p=rgb(a),q=rgb(b);return`rgb(${p.map((v,i)=>Math.round((v+(q[i]-v)*k)*255))})`};
const sky=$('.sky'),air=[],put_=(h,x,far,svg,w)=>{const g=S('g');g.innerHTML=svg;sky.append(g);air.push({h,x,far,g,w})};
const hut=(x,c,w=74,h=70)=>{let s=`<path d="M${x} 0v${-h}l${w/2} ${-w*.42}l${w/2} ${w*.42}V0z" fill="${CREAM}"/>`;const T=t=>-(h+Math.min(t,w-t)*.84);for(let i=1;i<6;i+=2)s+=`<path d="M${x+i*w/6} 0V${T(i*w/6)}L${x+(i+1)*w/6} ${T((i+1)*w/6)}V0z" fill="${c}" stroke="none"/>`;return s+`<path d="M${x} 0v${-h}l${w/2} ${-w*.42}l${w/2} ${w*.42}V0z" fill="none"/><path d="M${x+w*.34} 0v-34h${w*.32}V0z" fill="#fff"/>`};
const cloud='<path d="M-74 18q-26 0-26-23t28-24q6-32 40-32 24 0 36 20 38-12 50 19 32 0 32 21t-28 19z" fill="#fffdf6"/>';
let hill='M-4200 60V-60';for(let i=0;i<14;i++)hill+=`q300 ${[-190,-110,-240,-140][i%4]} 600 0`;put_(0,0,.55,`<path d="${hill}V60z" fill="#8fd0a5"/>`);
put_(0,0,.8,'<path d="M-6000 60V-34H6000V60z" fill="#4fb3cf"/><path d="M-1200-18q20-12 40 0t40 0M-560-12q20-12 40 0t40 0M620-20q20-12 40 0t40 0M1180-10q20-12 40 0t40 0" fill="none"/>');
put_(0,0,1,'<path d="M-6000 4H6000V900H-6000z" fill="#f6dba4"/>'+hut(-560,'#e8697d')+hut(-476,'#4fa7c9')+hut(-392,'#f2b25c')+hut(330,'#6cc3a0')+hut(414,'#e8697d')+hut(498,'#4fa7c9')+'<path d="M-250 4v-96M-250-92q-56 4-70 34 34-14 70-10 36-4 70 10-14-30-70-34z" fill="#f27d52"/>');
[[2.2,-.36],[3.6,.4],[5.6,-.24],[7.4,.36],[9.6,-.4],[12,.3],[15,-.34]].forEach(([h,x],i)=>put_(h,x,.55,cloud));
put_(3,.33,.55,'<path d="M-26 0q13-18 26 0q13-18 26 0" fill="none"/><path d="M20-30q10-14 20 0q10-14 20 0" fill="none"/>');put_(6.6,-.36,.55,'<path d="M-26 0q13-18 26 0q13-18 26 0" fill="none"/>');
put_(5,.28,.3,'<circle r="52" fill="#ffd34f"/>');put_(10.6,.36,.55,'<path d="M0-78a50 54 0 0 1 50 54q0 32-34 62h-32q-34-30-34-62a50 54 0 0 1 50-54z" fill="#e8697d"/><path d="M0-78q-24 58-9 116M0-78q24 58 9 116" fill="none"/><path d="M-13 50h26v20h-26z" fill="#c98b52"/>');
put_(17,-.3,.55,'<path d="M-92 6q-12-34 24-34h96q46 4 58 26-10 16-46 16H-70z" fill="#fffdf6"/><path d="M-20 6l-26 40h22l52-40zM-84-20l-18-34h22l26 28z" fill="#7fb2e5"/>');
put_(27,.3,.35,'<circle r="62" fill="#fff1c9"/><circle cx="-18" cy="-12" r="13" fill="#efdca6"/><circle cx="22" cy="20" r="9" fill="#efdca6"/>');put_(36,-.3,.45,'<path d="M-26-20h52v40h-52zM-96-24h54v48h-54zM42-24h54v48H42z" fill="#7fb2e5"/><path d="M-42 0h16M26 0h16M0-20v-24" fill="none"/>');put_(46,.3,.4,'<circle r="46" fill="#f2b25c"/><path d="M-84 16Q0 52 84-22" fill="none" stroke-width="9" stroke="#fff6e6"/>');
for(let k=0;k<60;k++)put_(26+Math.random()*50,Math.random()-.5,.3,`<circle r="${1.5+Math.random()*2}" fill="#fff" stroke="none"/>`);
for(let i=0;i<3;i++){const s=S('svg',{viewBox:'VISTABOX'});'VISTAPATH'.split(/(?=M)/).forEach((d,k)=>s.append(S('path',{d,...(k?{class:'hole'}:{})})));lifeBox.append(s)}
/* ---- a face, laid on the front of the piece: it turns, tips and squashes with it */
const EYE={calm:(b,x)=>b?'<path d="M-46 0h36M10 0h36"/>':`<ellipse cx="-28" cy="0" rx="21" ry="25" fill="#fff"/><ellipse cx="28" cy="0" rx="21" ry="25" fill="#fff"/><circle cx="${-28+x*8}" cy="4" r="10" fill="${INK}"/><circle cx="${28+x*8}" cy="4" r="10" fill="${INK}"/><path d="M-12 42q12 10 24 0"/>`,
 joy:()=>'<path d="M-50 8q20-34 40 0M10 8q20-34 40 0"/><path d="M-20 30h40q-2 28-20 28t-20-28z" fill="#e8697d"/>',
 fear:()=>`<circle cx="-30" cy="-4" r="28" fill="#fff"/><circle cx="30" cy="-4" r="28" fill="#fff"/><circle cx="-30" cy="-4" r="6" fill="${INK}"/><circle cx="30" cy="-4" r="6" fill="${INK}"/><ellipse cx="0" cy="48" rx="12" ry="16" fill="${INK}"/><path d="M-62-44l26-12M62-44l-26-12"/>`};
const spot=p=>[view.W/2+(dot(p,R)-view.mx)*view.z,view.H/2-(dot(p,U)-view.my)*view.z];
const turn_=(p,tip)=>{const c=Math.cos(tip[0]),s=Math.sin(tip[0]),y=p[1]-tip[1],z=p[2]-tip[2];return[p[0],tip[1]+c*y-s*z,tip[2]+s*y+c*z]};
const loop=now=>{const raw=(now-then)/1000;then=now;left=Math.min(.12,left+Math.max(0,raw)*slow);while(left>=1/120){step(1/120);left-=1/120}
 const W=stage.clientWidth,H=stage.clientHeight,small=W<760,idle=state==='wait'||state==='over',near=Math.min(W/1160,H/1780,.62),n=Math.max(1,tower.length),goal=idle?Math.min(near*1.1,H*(small?.42:.74)/((n*G+260)*U[2])):near,q=1-Math.exp(-Math.min(.05,Math.max(0,raw))*4),top=topOf();
 zed=zed?zed+(goal-zed)*q:goal;level+=((idle?small?.32:.54:.6)-level)*q;off_+=((idle&&!small?-W*.17:0)-off_)*q;side+=((idle?0:top.y)-side)*q;const tz=top.z+G;eye+=((idle?(n*G+60)/2:tz)-eye)*(1-Math.exp(-Math.min(.05,Math.max(0,raw))*(idle?3:4.5)));
 const z=zed,c=[237,170+side,eye];view={W,H,z,mx:dot(c,R)-off_/z,my:dot(c,U)+(level-.5)*H/z+bump*Math.sin(T*70)*.7/z};
 const m=eye/1000;let i=0;while(i<SKYS.length-2&&SKYS[i+1][0]<m)i++;const k=Math.min(1,Math.max(0,(m-SKYS[i][0])/(SKYS[i+1][0]-SKYS[i][0])));stage.style.background=`linear-gradient(${hex(SKYS[i][1],SKYS[i+1][1],k)},${hex(SKYS[i][2],SKYS[i+1][2],k)})`;
 const g0=spot([237,170,0])[1];for(const a of air){const y=a.h?H*.55+(m*a.far-a.h*a.far)*1000*near*U[2]:g0-(1-a.far)*(H*.05)+(1-a.far)*m*1000*z*U[2]*-.25,on=y>-220&&y<H+260;a.g.style.display=on?'':'none';if(on)a.g.setAttribute('transform',`translate(${W/2+(a.h?0:off_)+a.x*Math.min(W,1300)} ${y}) scale(${a.h?small?.8:1.1:Math.max(.35,z/near)*(small?.75:1.15)})`)}
 const list=[];let f=0;
 const draw=(p,y,zz,a,cy,cz)=>{const v=p.t==='a'?'vista':'vault',id=(p.seed*5)%245+1,tip=[a,cy??y+170,cz??zz+190],sq=Math.max(-.3,Math.min(.3,p.sq));for(const[j,s]of['body','front','back',...(v==='vault'?['drawer']:[])].entries())list.push({mesh:(s==='back'?'vault':v)+'_'+s,at:[0,y,zz],kind:j===0?0:1,tone:j===0?cream:j===2&&p.t==='a'?dusk:coat[p.c],id:id+j,dim:1,seed:0,tip,sq});
  /* the face */
  const e=faces.children[f]??faces.appendChild(S('g'));f++;const lay=(x,zq)=>{let r=[237.5+(x-237.5)*(1-sq*.5),y-21,zz+zq*(1+sq)];return spot(turn_(r,tip))},o=p.t==='a'?[212,205]:[212,232],A=lay(o[0],o[1]),B=lay(o[0]+100,o[1]),C=lay(o[0],o[1]-100),lk=live&&p!==live?Math.max(-1,Math.min(1,live.rel/220)):Math.max(-1,Math.min(1,-(p.v||0)/700)),mood=p.mood==='calm'&&Math.abs(a)>.1?'fear':p.mood,key=mood+(mood==='calm'?(p.blink<0?'b':Math.round(lk*3)):'')+p.t;
  if(e.key!==key){e.key=key;e.innerHTML=EYE[mood](p.blink<0,Math.round(lk*3)/3);e.classList.toggle('in',p.t==='a')}e.style.display=A[1]<-150||A[1]>H+150?'none':'';e.setAttribute('transform',`matrix(${(B[0]-A[0])/100*1.25} ${(B[1]-A[1])/100*1.25} ${(C[0]-A[0])/100*1.25} ${(C[1]-A[1])/100*1.25} ${A[0]} ${A[1]})`)};
 const base=idle?0:Math.max(0,tower.length-9);for(const p of loose){const w=where(p);draw(p,w.y,w.z,w.a)}tower.forEach((p,i)=>{if(i<base)return;const w=where(p);draw(p,w.y,w.z,w.a)});
 if(live){const u=top,y=u.y+live.rel,l=Math.max(-.11,Math.min(.11,live.v*.00007));draw(live,y,u.z+G,u.a+l,y+170,u.z+G)}
 for(;f<faces.children.length;f++)faces.children[f].style.display='none';
 if(raw>0&&raw<.2){pace=mix(pace,raw,.1);if(pace>.021)lean=Math.max(.5,lean-.03);else if(pace<.0135&&lean<1)lean=Math.min(1,lean+.01)}
 render(list,view,true);fill.style.transform=`scaleX(${Math.max(0,clock/4.2)})`;bar.classList.toggle('on',clock>0);
 const d=Math.min(.05,Math.max(0,raw));for(let q=motes.length-1;q>=0;q--){const m=motes[q];m.t+=d;m.v[2]-=700*d;m.p=m.p.map((a,i)=>a+m.v[i]*d);if(m.t>.55){m.e.remove();motes.splice(q,1);continue}const[x,y]=spot(m.p);m.e.setAttribute('transform',`translate(${x} ${y}) scale(${(1-m.t/.55)*1.1})`)}
 requestAnimationFrame(loop)};
stage.addEventListener('pointerdown',e=>{e.preventDefault();tap()});
addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat&&state==='play'){e.preventDefault();tap()}});
for(const b of document.querySelectorAll('.go'))b.onclick=()=>{b.blur();start()};
$('.sound').onclick=e=>{sound=!sound;e.currentTarget.textContent=sound?'Sound on':'Sound off';e.currentTarget.setAttribute('aria-pressed',sound);e.currentTarget.blur()};
$('.share').onclick=async e=>{const b=e.currentTarget,t=`${points} points in Morpho Tower. Can you stack higher?`;try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);b.textContent='Copied'}}catch{}setTimeout(()=>b.textContent='Share',2000)};
if(!gl)$('.first p').textContent='This browser cannot draw the game.';
else fetch('morpho3d.json').then(r=>r.json()).then(j=>{setup(j);begin();settle({...fresh(),t:'b',c:0},0,0,0);settle({...fresh(),t:'a',c:2},0,G+1,0);eye=G;then=performance.now();requestAnimationFrame(loop)}).catch(e=>{console.warn(e);$('.first p').textContent='The game did not load. Reload the page.'});
