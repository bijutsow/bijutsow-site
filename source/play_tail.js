/* ---- the game. A Morpho slides to and fro on the joint of the last one, the one way the real piece moves. Tap, it stops there. In line: cats, and a streak. A piece tips when its weight passes the edge it rests on, and so does everything above a joint that can no longer carry it; that costs one of three lives. */
yaw=.98;pitch=.3;look();
const DEPTH=340,SNAP=22,GRAV=5600,CATC=['#cea578','#fffaf1','#8b8178','#bb6d33'],WOOD=['#cea578','#cea578','#e4dac8','#bb6d33','#6d7047','#70332c'];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),tone=h=>{const t=rgb(h);return{tint:t,bright:t[0]*.3+t[1]*.59+t[2]*.11>.33}},PETG=tone('#f6f1e8'),wood=WOOD.map(tone);
const HIGH=[[1.75,'a person'],[3.05,'a basketball hoop'],[5.5,'a giraffe'],[8,'a house'],[11,'a telegraph pole'],[15,'a cork oak'],[20,'a cinema screen'],[30,'a blue whale'],[46,'the Statue of Liberty'],[70,'the Clérigos tower']];
const S=(n,a={})=>{const e=document.createElementNS('http://www.w3.org/2000/svg',n);for(const k in a)e.setAttribute(k,a[k]);return e};
let tower=[],live=null,lost=[],state='wait',view=null,then=0,eye=0,side=0,zed=0,level=.5,off_=0,seed=1,cats=0,streak=0,clock=0,lives=3,sway=0,swayV=0,bump=0,T=0,passed=0,best=0,sound=true,ac=null,pace=.0167,wait=0;
try{best=+localStorage.getItem('tower-best')||0}catch{}
const hud=$('.hud'),count=$('.cats span'),high=$('.high'),bar=$('.bar'),fill=$('.bar i'),word=$('.word'),first=$('.first'),end=$('.end'),hint=$('.tap'),home=$('.home'),fly=$('.fly'),dust=$('.dust'),lifeBox=$('.lives');
const metres=()=>tower.length*.38+.06;
/* ---- sound: a wooden knock, a rising scale for a streak, a small mew */
const voice=(f,to,l,g,type='triangle',d=0)=>{if(!sound)return;try{ac??=new(window.AudioContext||webkitAudioContext);if(ac.state==='suspended')ac.resume();const t=ac.currentTime+d,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+l);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+l+.02)}catch{}};
const knock=()=>{voice(210,90,.11,.35);voice(900,300,.03,.08,'square')},chime=n=>{const s=[0,2,4,7,9,12,14,16,19,21][Math.min(n-1,9)];voice(392*2**(s/12),392*2**(s/12),.28,.2);voice(784*2**(s/12),784*2**(s/12),.2,.07,'sine',.05)},mew=d=>voice(620+Math.random()*160,430,.16,.05,'sawtooth',d),thud=()=>{voice(130,45,.35,.4);voice(80,40,.4,.3,'sine')};
const say=(t,big,p)=>{const[x,y]=spot(p);word.textContent=t;word.className='word';void word.offsetWidth;const w=word.offsetWidth;word.style.transform=`translate(${Math.max(10,Math.min(view.W-w-10,x-w/2))}px,${Math.max(130,y)}px)`;word.className='word on'+(big?' big':'')};
const spot=p=>[view.W/2+(dot(p,R)-view.mx)*view.z,view.H/2-(dot(p,U)-view.my)*view.z];
/* the tower gives a little: it leans more the higher and the more crooked it is, and only what is near the top shows it */
const lean_=i=>{const k=Math.max(0,i-(tower.length-9))/8;return sway*k*k};
const tilt=i=>{const k=Math.max(0,i-(tower.length-9))/8;return-sway*2*k/8/G};
const topY=()=>tower.at(-1).y+lean_(tower.length-1),topZ=()=>tower.length*G;
const fresh=()=>({t:Math.random()<.62?'a':'b',seed:++seed,wood:wood[Math.random()*wood.length|0],y:0,z:0,a:0});
const swing=()=>{const n=tower.length;return{amp:290,beat:Math.min(4.6,2.1+n*.07)}};
const hang=()=>{const d=tower.length%2?1:-1;live={...fresh(),dir:d,s:d*Math.PI/2,in:0,z:topZ()}};
const drawLives=()=>[...lifeBox.children].forEach((e,i)=>e.classList.toggle('lost',i>=lives));
const start=()=>{first.hidden=end.hidden=true;hud.hidden=lifeBox.hidden=false;tower=[{...fresh(),t:'b'}];lost=[];cats=streak=clock=passed=0;lives=3;sway=swayV=0;state='play';wait=0;drawLives();home.replaceChildren();fly.replaceChildren();flock.length=0;count.textContent=0;high.textContent=metres().toFixed(1)+' m';hang();hint.hidden=false;knock()};
const tap=()=>{if(state!=='play'||!live||live.in<.75)return;hint.hidden=true;land()};
/* ---- weight. Every joint, from the top down: the middle of all it carries has to stay over the strip where the two pieces touch */
const weigh=()=>{let sum=0,n=0,worst=1,out=null;for(let i=tower.length-1;i>0;i--){sum+=tower[i].y;n++;const m=sum/n+DEPTH/2,lo=Math.max(tower[i].y,tower[i-1].y),hi=Math.min(tower[i].y,tower[i-1].y)+DEPTH,k=Math.min(m-lo,hi-m);worst=Math.min(worst,k/(DEPTH/2));if(k<0&&!out)out={i,side:m<lo?-1:1,edge:m<lo?lo:hi,over:-k,high:n*G/2,n}}return{out,worst:Math.max(0,worst)}};
/* it turns over that edge, slowly at first, and once it has turned far enough it lets go and flies on with the speed it has */
const topple=o=>{lost.push({ps:tower.splice(o.i).map((p,k)=>({...p,z:(o.i+k)*G})),side:o.side,py:o.edge+lean_(o.i),pz:o.i*G+14,o:o.over+4,h:o.high,k:(DEPTH*DEPTH+(o.n*G)**2)/12,a:0,w:.35,ty:0,tz:0})};
const fall=(p,dt)=>{if(!p.free){const c=Math.cos(p.a),q=Math.sin(p.a);p.w+=GRAV*(p.o*c+p.h*q)/(p.o*p.o+p.h*p.h+p.k)*dt;p.a+=p.w*dt;
  if(p.a>.8){const c=Math.cos(p.a),q=Math.sin(p.a),out=p.o*c+p.h*q,up=p.h*c-p.o*q;p.free=true;p.ty=p.side*(out-p.o);p.tz=up-p.h;p.vy=p.side*(p.w*up+90);p.vz=-p.w*out;p.py+=p.side*p.o;p.pz+=p.h}}
 else{p.vz-=GRAV*dt;p.ty+=p.vy*dt;p.tz+=p.vz*dt;p.a+=p.w*dt}};
/* ---- it stops */
const flock=[],pay=n=>{cats+=n;count.textContent=cats;count.parentElement.classList.remove('pop');void count.offsetWidth;count.parentElement.classList.add('pop')};
const land=()=>{const u=tower.at(-1).y,d=live.rel,off=Math.abs(d),n=tower.length,good=off<SNAP,at=[237,topY()+d,topZ()+520];
 tower.push({t:live.t,seed:live.seed,wood:live.wood,y:good?u:u+d});live=null;knock();bump=good?4:3;navigator.vibrate?.(good?14:7);swayV+=d*.8;
 const{out}=weigh();
 if(out){const many=out.n>1;topple(out);lives--;streak=0;clock=0;drawLives();say(lives?many?out.n+' go over':'Over the edge':'Down it goes',false,at);wait=1.05;setTimeout(thud,620);navigator.vibrate?.([10,300,60]);if(!lives)state='fall';high.textContent=metres().toFixed(1)+' m';return}
 wait=.12;puff(n,good);let got;if(good){streak=clock>0?streak+1:1;clock=4;got=3+Math.min(streak,6);chime(streak);say(streak>1?`Perfect × ${streak}`:'Perfect',true,at)}else{got=off<80?2:1;if(clock<=0)streak=0;say(off<80?'Good':Math.round(off/10)+' cm out',false,at)}
 settle(got);high.textContent=metres().toFixed(1)+' m';
 const h=HIGH[passed];if(h&&metres()>h[0]){while(HIGH[passed]&&metres()>HIGH[passed][0])passed++;const t='Taller than '+HIGH[passed-1][1];setTimeout(()=>state==='play'&&view&&say(t,false,[237,topY(),topZ()+300]),620)}};
/* cats come down under a cushion and move into the last open Morpho */
const settle=n=>{let i=tower.length-1;while(i>0&&tower[i].t!=='a')i--;for(let k=0;k<n;k++){const g=S('g'),c=CATC[Math.random()*CATC.length|0],side=Math.random()<.5?-1:1;g.style.setProperty('--c',c);g.setAttribute('fill',c);g.innerHTML='<path d="M-26-74q26-26 52 0q-26-9-52 0zM-24-74L-6-42M24-74L6-42" fill="none" stroke="#fffaf1" stroke-width="2" stroke-linejoin="round"/><use href="#cat"/>';fly.append(g);flock.push({g,i,c,t:-k*.13,side,x:side*(.35+Math.random()*.3),h:.5+Math.random()*.25,sw:Math.random()*6})}};
const puff=(n,good)=>{for(let k=0;k<(good?16:9);k++){const c=S('circle',{r:1.5+Math.random()*2.5,fill:good?'#cea578':'#fffaf1'});dust.append(c);const s=Math.random()<.5?-1:1;motes.push({c,p:[Math.random()*475,topY()+(s<0?0:340),n*G+20],v:[(Math.random()-.5)*300,s*(150+Math.random()*420),120+Math.random()*420],t:0})}},motes=[];
const over=()=>{state='over';hint.hidden=true;const old=best;if(cats>best){best=cats;try{localStorage.setItem('tower-best',cats)}catch{}}end.querySelector('h1').textContent=cats===1?'1 cat':cats+' cats';end.querySelector('p').textContent=`moved into a tower of ${metres().toFixed(1)} m. `+(cats>old&&old?'That is your best.':old||best?`Your best is ${best}.`:'');end.hidden=false;hud.hidden=lifeBox.hidden=true};
/* ---- what goes by on the way up, in line like everything else. Height in metres, place across the screen, drawing */
const cloud='M-60 0q-16 0-16-14t18-15q4-20 26-20 15 0 22 12 24-8 32 12 20 0 20 13t-18 12z',SKY=[
 [0,0,'M-6000 0H6000M-420 0v-60h70v60M-350-60l-35-34-35 34M-385 0v-26h-14v26M-330 0v-44h56v44M-330-44l28-28 28 28M300 0v-52h64v52M300-52l32-32 32 32M332 0v-24h-12v24M420 0v-26M420-26q-22-26 0-48 22 22 0 48M-520 0v-34M-520-34q-26-30 0-58 26 28 0 58'],
 [1.6,.34,'M-14 0q7-9 14 0q7-9 14 0M20-18q7-9 14 0q7-9 14 0'],[2.6,-.36,cloud],[4.4,.38,cloud],[6,-.3,'M-14 0q7-9 14 0q7-9 14 0M26 14q7-9 14 0q7-9 14 0M-40 20q7-9 14 0q7-9 14 0'],[7.6,-.38,cloud],
 [10,.34,'M0-90a34 38 0 0 1 34 38q0 22-24 44h-20q-24-22-24-44a34 38 0 0 1 34-38zM-10-8l3 16h14l3-16M0-90q-16 40-6 82M0-90q16 40 6 82'],[13,-.34,cloud],[17,.3,'M-60 0h92q22-2 26-10-8-8-26-8h-70l-22-20h-10l10 20zM-14-2l-18 26h12l30-26M-12-18l-10-16h10l20 16'],
 [22,-.32,'M20-44a44 44 0 1 0 18 74A36 36 0 0 1 20-44z'],[28,.32,'M0-10v20M-10 0h20M60 40v14M53 47h14M-70 60v12M-76 66h12'],[33,-.2,'M-18-12h36v24h-36zM18 0h16M34-16h40v32H34zM54-16v32M-18 0h-16M-34-16h-40v32h40zM-54-16v32'],[40,.3,'M0-30a30 30 0 1 0 .1 0M-58 8Q0 34 58-16Q30-12 27-12'],[50,-.3,'M0-10v20M-10 0h20M80 30v14M73 37h14M40-60v12M34-54h12']];
const sky=$('.sky'),air=SKY.map(([h,x,d])=>{const p=S('path',{d});sky.append(p);return{h,x,p}});for(let k=0;k<70;k++){const p=S('circle',{r:1.1,fill:'#fffaf1',stroke:'none'});sky.append(p);air.push({h:14+Math.random()*60,x:Math.random()-.5,p,star:true})}
const OUT='VISTAPATH';for(let i=0;i<3;i++){const s=S('svg',{viewBox:'VISTABOX'});s.append(S('path',{d:OUT,'fill-rule':'evenodd'}));lifeBox.append(s)}
/* ---- every frame */
const step=dt=>{T+=dt;
 const n=tower.length,drive=Math.min(150,Math.max(0,n-6)*2.4+(n>1?(1-weigh().worst)*70:0));      /* the less a joint has to spare, the more it shakes */
 swayV+=(-sway*3.4+Math.cos(T*1.84)*drive*1.5-swayV*.55)*dt;sway=Math.max(-190,Math.min(190,sway+swayV*dt));
 if(clock>0){clock-=dt;if(clock<=0)streak=0}
 if(live){live.in=Math.min(1,live.in+dt/.42);const w=swing();if(live.in>=1||live.s*live.dir<Math.PI/2)live.s+=dt*w.beat*(live.in<1?live.in*.4:1);live.rel=w.amp*Math.sin(live.s)+live.dir*(1-live.in)**2*1700;live.y=topY()+live.rel;live.z=topZ()}
 for(const p of lost)fall(p,dt);lost=lost.filter(p=>p.tz>-3600);
 if(state==='play'&&!live){wait-=dt;if(wait<=0)hang()}if(state==='fall'&&!lost.length)over();
 const idle=state==='wait'||state==='over',go=1-Math.exp(-dt*(idle?3:5));eye+=((idle?(tower.length*G+60)/2:topZ())-eye)*go;side+=((idle?0:tower.at(-1)?.y||0)-side)*(1-Math.exp(-dt*3));bump*=Math.exp(-dt*11)};
const loop=now=>{const raw=(now-then)/1000;then=now;let dt=Math.min(Math.max(0,raw),.1);while(dt>0){const h=Math.min(dt,1/120);step(h);dt-=h}
 const W=stage.clientWidth,H=stage.clientHeight,small=W<760,idle=state==='wait'||state==='over',near=Math.min(W/1180,H/1750,.6),goal=idle?Math.min(near*1.15,H*(small?.4:.78)/((tower.length*G+260)*U[2])):near,q=1-Math.exp(-Math.min(.05,Math.max(0,raw))*4);zed=zed?zed+(goal-zed)*q:goal;level+=((idle?small?.3:.5:.62)-level)*q;off_+=((idle&&!small?-W*.16:0)-off_)*q;const z=zed,c=[237,170+side,eye];
 view={W,H,z,mx:dot(c,R)-off_/z,my:dot(c,U)+(level-.5)*H/z+bump*Math.sin(T*70)*.6/z};
 stage.style.setProperty('--up',((view.my*view.z)%60).toFixed(1)+'px');
 const list=[],put=(p,y,zz,tip)=>{const v=p.t==='a'?'vista':'vault',id=(p.seed*5)%245+1;for(const[k,s]of['body','front','back',...(v==='vault'?['drawer']:[])].entries())list.push({mesh:v+'_'+s,at:[0,y,zz],kind:k?1:0,tone:k?p.wood:PETG,id:id+k,dim:1,seed:p.seed+k*3,tip})};
 const base=idle?0:Math.max(0,tower.length-8);tower.forEach((p,i)=>{if(i<base)return;const y=p.y+lean_(i);put(p,y,i*G,[tilt(i),y+170,i*G])});
 if(idle&&tower.length)list.push({mesh:'pillow',at:[0,topY(),(tower.length-1)*G],kind:2,tone:PETG,id:250,dim:1,seed:7});
 for(const f of lost)for(const p of f.ps)put(p,p.y+f.ty,p.z+f.tz,[-f.side*f.a,f.py+f.ty,f.pz+f.tz]);if(live)put(live,live.y,live.z,null);
 if(raw>0&&raw<.2){pace=mix(pace,raw,.1);if(pace>.021)lean=Math.max(.5,lean-.03);else if(pace<.0135&&lean<1)lean=Math.min(1,lean+.01)}
 render(list,view,true);
 fill.style.transform=`scaleX(${Math.max(0,clock/4.2)})`;bar.classList.toggle('on',clock>0);
 for(const a of air){const far=a.h===0?1:a.star?.35:.6,y=a.h===0?spot([237,170,0])[1]:H*.62+(eye/1000*far-a.h*.6)*1000*near*U[2],on=y>-160&&y<H+160;a.p.style.display=on?'':'none';if(on)a.p.setAttribute('transform',`translate(${W/2+(a.h===0?off_:0)+a.x*Math.min(W,1300)} ${y}) scale(${W<620&&a.h?.8:a.h===0?z/near:1})`)}
 /* cats under way, and cats at home, sitting in the plane of the opening */
 const dtc=Math.min(Math.max(0,raw),.05),seat=(i,k)=>{const p=tower[i];return p&&spot([215+(k%3-1)*62,p.y+lean_(i)-22,i*G+66])};
 for(let q=flock.length-1;q>=0;q--){const f=flock[q];f.t+=dtc/1.25;const e=seat(f.i,q);if(!e||f.t>=1){f.g.remove();flock.splice(q,1);if(e){pay(1);mew(0);const p=tower[f.i];if((p.in_??=[]).length<3)p.in_.push(f.c)}continue}
  const t=Math.max(0,f.t),k=1-(1-t)**2,x=mix(W/2+f.x*W,e[0],k)+Math.sin(T*3+f.sw)*14*(1-k),y=mix(-60,e[1],t**.85);f.g.setAttribute('transform',`translate(${x} ${y}) rotate(${Math.sin(T*3+f.sw)*9*(1-k)}) scale(${z*2.1})`);f.g.style.display=f.t<0?'none':''}
 let n=0;tower.forEach((p,i)=>{if(i<base||!p.in_||p.t!=='a')return;p.in_.forEach((c,k)=>{const e=seat(i,k),u=home.children[n]??home.appendChild(S('use',{href:'#cat'}));n++;u.style.display='';u.setAttribute('fill',c);u.style.setProperty('--c',c);u.setAttribute('transform',`matrix(${R[0]*z*2.2} ${-U[0]*z*2.2} 0 ${U[2]*z*2.2} ${e[0]} ${e[1]})`)})});for(;n<home.children.length;n++)home.children[n].style.display='none';
 for(let q=motes.length-1;q>=0;q--){const m=motes[q];m.t+=dtc;m.v[2]-=1500*dtc;m.p=m.p.map((a,i)=>a+m.v[i]*dtc);if(m.t>.7){m.c.remove();motes.splice(q,1);continue}const[x,y]=spot(m.p);m.c.setAttribute('cx',x);m.c.setAttribute('cy',y);m.c.setAttribute('opacity',1-m.t/.7)}
 requestAnimationFrame(loop)};
stage.addEventListener('pointerdown',e=>{e.preventDefault();tap()});
addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat&&state==='play'){e.preventDefault();tap()}});
for(const b of document.querySelectorAll('.go'))b.onclick=()=>{b.blur();start()};
$('.sound').onclick=e=>{sound=!sound;e.currentTarget.textContent=sound?'Sound on':'Sound off';e.currentTarget.setAttribute('aria-pressed',sound);e.currentTarget.blur()};
$('.share').onclick=async e=>{const b=e.currentTarget,t=`${cats} cats moved into my ${metres().toFixed(1)} m Morpho tower.`;try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);b.textContent='Copied'}}catch{}setTimeout(()=>b.textContent='Share',2000)};
if(!gl)$('.first p').textContent='This browser cannot draw the game.';
else fetch('morpho3d.json').then(r=>r.json()).then(j=>{setup(j);tower=[{...fresh(),t:'b',wood:wood[0]},{...fresh(),t:'a',wood:wood[0],in_:['#cea578','#fffaf1']}];eye=topZ();then=performance.now();requestAnimationFrame(loop)}).catch(e=>{console.warn(e);$('.first p').textContent='The game did not load. Reload the page.'});
