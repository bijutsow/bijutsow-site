/* ---- the game. One rule from the real piece: a Morpho only moves along its depth. One rule from the world: a tower falls when what is above a joint no longer rests on it. */
const DEPTH=340,NICE=18,things=[[1.75,'Person'],[2.1,'Door'],[3.05,'Basketball hoop'],[4.4,'London bus'],[5.5,'Giraffe'],[8,'House'],[13,'Four floors'],[19,'Six floors']];
let tower=[],live=null,state='wait',view=null,then=0,eye=300,zed=0,level=.5,row=0,fall=null,sound=true,ac=null,best=0,seed=1,shake=0;
try{best=+localStorage.getItem('slide-best')||0}catch{}
const metres=n=>(n*.38+.0595),show=n=>metres(n).toFixed(1)+' m',score=$('.score'),word=$('.word'),first=$('.first'),end=$('.end');
const tock=(f,l=.09,g=.25)=>{if(!sound)return;try{ac??=new(window.AudioContext||webkitAudioContext);const t=ac.currentTime,o=ac.createOscillator(),v=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(f*1.5,t);o.frequency.exponentialRampToValueAtTime(f,t+.03);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+l)}catch{}};
const call=t=>{word.textContent=t;word.classList.remove('on');void word.offsetWidth;word.classList.add('on')};
const reach=()=>430,speed=()=>620+Math.min(900,tower.length*34);
const next=()=>{live={t:tower.length%2?'b':'a',y:0,s:0,from:tower.length%4<2?1:-1,seed:++seed}};
const start=()=>{first.hidden=end.hidden=true;score.hidden=false;tower=[{t:'b',y:0,seed:++seed}];row=0;fall=null;state='play';score.textContent=show(1);next();tock(180);stage.focus?.()};
/* where does it break? For every joint, the middle of all that stands above it must lie over the part where the two pieces touch */
const breaks=()=>{for(let i=tower.length-1;i>0;i--){const above=tower.slice(i),m=above.reduce((a,p)=>a+p.y,0)/above.length+DEPTH/2,lo=Math.max(tower[i].y,tower[i-1].y),hi=Math.min(tower[i].y,tower[i-1].y)+DEPTH;if(lo>hi||m<lo||m>hi)return{i,side:m<(lo+hi)/2?-1:1,edge:m<(lo+hi)/2?lo:hi}}return null};
const tap=()=>{if(state!=='play'||!live)return;const under=tower.at(-1).y;let y=live.y,d=Math.abs(y-under);
 if(d<NICE){y=under;row++;tock(300*2**(Math.min(row,10)/12),.16);navigator.vibrate?.(12);
  if(row%3===0){tower.forEach((p,i)=>{if(i)p.to=0});y=0;live.to=0;call('Three in a row. Straight again')}else call('Perfect')}
 else{row=0;tock(150);if(d>90)call(Math.round(d/10)+' cm out')}
 tower.push({t:live.t,y,seed:live.seed,...(live.to===0?{to:0}:{})});live=null;score.textContent=show(tower.length);
 const b=row&&row%3===0?null:breaks();if(b){state='fall';fall={...b,a:0,v:0,t:0};score.textContent=show(tower.length-1);tock(70,.7,.4);navigator.vibrate?.([30,40,80]);tower.at(-1).last=true}
 else setTimeout(()=>state==='play'&&!live&&next(),170)};
const over=()=>{state='over';const n=tower.length-1,m=metres(n),r=things.filter(t=>t[0]<=m).at(-1);const old=best;if(m>best){best=m;try{localStorage.setItem('slide-best',m)}catch{}}
 end.querySelector('h1').textContent=show(n);end.querySelector('p').textContent=(r?`Taller than ${/floors/.test(r[1])?'':'a '}${r[1].replace(/^[A-Z](?=[a-z]+( floors| hoop)?$)/,c=>r[1]==='London bus'?c:c.toLowerCase())}. `:'')+(m>old&&old?'Your best so far.':`Your best is ${best.toFixed(1)} m.`);
 const L=[['Player A',12.2],['Player B',9.6],['Player C',7.3],['Player D',4.6],['Player E',2.3],['You',m]].sort((a,b)=>b[1]-a[1]);
 end.querySelector('tbody').replaceChildren(...L.map((r,i)=>[...r,i]).filter((r,i,a)=>{if(innerWidth>=620)return true;const u=a.findIndex(q=>q[0]==='You'),f=Math.min(a.length-3,Math.max(0,u-1));return i>=f&&i<f+3}).map(([k,v,i])=>{const t=document.createElement('tr');t.className=k==='You'?'me':'';for(const x of[i+1,k,v.toFixed(1)+' m']){const c=document.createElement('td');c.textContent=x;t.append(c)}return t}));
 end.hidden=false;score.hidden=true};
const spot=p=>[view.W/2+(dot(p,R)-view.mx)*view.z,view.H/2-(dot(p,U)-view.my)*view.z];
const [rule,mark]=document.querySelectorAll('.ruler path'),g=$('.ruler g'),tags=[];
const ruler=()=>{let d='',k='',n=0;const x=view.W<620?18:Math.max(40,view.W/2-Math.min(430,view.W*.36)),y=m=>view.H/2-(m*1000*U[2]+dot([237,170,0],U)-view.my)*view.z,lo=Math.max(0,Math.floor((view.my-view.H/2/view.z)/U[2]/500)-1),hi=lo+Math.ceil(view.H/view.z/U[2]/500)+3;
 const put=(a,b,t,c)=>{const e=tags[n]??=g.appendChild(document.createElementNS('http://www.w3.org/2000/svg','text'));n++;e.setAttribute('x',a);e.setAttribute('y',b);e.setAttribute('class',c);if(e.textContent!==t)e.textContent=t;e.style.display=''};
 d+=`M${x} ${Math.min(view.H,y(0))}V0`;for(let i=lo;i<hi;i++){const v=y(i/2);d+=`M${x} ${v}h${i%2?8:16}`;if(i%2===0&&!(view.W<620&&v<60)&&!things.some(t=>Math.abs(t[0]-i/2)<.2))put(x+22,v+5,i/2+' m','')}
 for(const[m,t]of things){const v=y(m);if(v>(view.W<620?150:-20)&&v<view.H+20){k+=`M${x} ${v}h16`;put(x+22,v+5,`${t}, ${m} m`,'thing')}}
 for(let i=n;i<tags.length;i++)tags[i].style.display='none';rule.setAttribute('d',d);mark.setAttribute('d',k)};
const loop=now=>{const raw=(now-then)/1000,dt=Math.min(Math.max(0,raw),.04);then=now;
 if(live){live.s+=dt*speed()/reach();const w=live.s%4,v=w<2?1-w:w-3;live.y=v*reach()*live.from}           /* to and fro at an even pace */
 for(const p of tower)if(p.to!=null){p.y+=(p.to-p.y)*(1-Math.exp(-dt*12));if(Math.abs(p.y-p.to)<.4){p.y=p.to;delete p.to}}
 if(fall){fall.t+=dt;fall.v+=dt*(1.1+Math.sin(Math.min(1.5,Math.abs(fall.a)))*9);fall.a+=fall.v*dt;if(fall.t>1.7&&state==='fall')over()}
 const W=stage.clientWidth,H=stage.clientHeight,small=W<620,near=Math.min((W-(small?40:200))/860,H/1500,.62),tall=tower.length*G+300,over_=state==='over',goal=over_?Math.min(near,(small?H*.36:H-120)/(tall*U[2])):near;zed=zed?zed+(goal-zed)*(1-Math.exp(-dt*3.5)):goal;const z=zed;
 const want=over_?tall/2-100:state==='wait'?(small?250:560):tower.length*G+190;eye+=(want-eye)*(1-Math.exp(-dt*(over_?3.5:5)));const at=over_?(small?.22:.5):state==='wait'?(small?.3:.5):small?.45:.54;level+=(at-level)*(1-Math.exp(-dt*3.5));
 const c=[237,170,eye],side=small?14:0;view={W,H,z,mx:dot(c,R)-side/z,my:dot(c,U)+(level-.5)*H/z};
 stage.style.setProperty('--up',((view.my*view.z)%60).toFixed(1)+'px');
 const list=[],put=(p,i,tip)=>{const v=p.t==='a'?'vista':'vault',id=(p.seed*5)%245+1;for(const[k,s]of['body','front','back',...(v==='vault'?['drawer']:[])].entries())list.push({mesh:v+'_'+s,at:[0,p.y,i*G],kind:k?1:0,id:id+k,dim:1,seed:p.seed+k*3,tip})};
 const base=over_||zed<near*.95?0:Math.max(0,Math.floor(eye/G)-6);
 tower.forEach((p,i)=>{if(i<base)return;let tip=null;if(fall&&i>=fall.i){tip=[-fall.side*Math.min(fall.a,2.6),fall.edge,fall.i*G+30]}const q=tip&&fall.a>1.2?{...p}:p;put(q,i,tip)});
 if(live)put(live,tower.length,null);
 if(raw>0&&raw<.2){pace=mix(pace,raw,.1);if(pace>.021)lean=Math.max(.5,lean-.03);else if(pace<.0135&&lean<1)lean=Math.min(1,lean+.01)}
 render(list,view,true);ruler();requestAnimationFrame(loop)};let pace=.0167;
stage.addEventListener('pointerdown',e=>{e.preventDefault();tap()});
addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){if(state==='play'){e.preventDefault();tap()}}});
$('.first .go').onclick=e=>{e.currentTarget.blur();start()};$('.end .go').onclick=e=>{e.currentTarget.blur();start()};
$('.sound').onclick=e=>{sound=!sound;e.currentTarget.textContent=sound?'Sound on':'Sound off';e.currentTarget.setAttribute('aria-pressed',sound)};
$('.share').onclick=async e=>{const b=e.currentTarget,t=`I built ${end.querySelector('h1').textContent} of Morpho before it fell.`;try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);b.textContent='Copied'}}catch{}setTimeout(()=>b.textContent='Share',2000)};
if(!gl)$('.first p').textContent='This browser cannot draw the game.';
else fetch('morpho3d.json').then(r=>r.json()).then(j=>{setup(j);tower=[{t:'b',y:0,seed:1},{t:'a',y:0,seed:2},{t:'b',y:0,seed:3}];then=performance.now();requestAnimationFrame(loop)}).catch(e=>{console.warn(e);$('.first p').textContent='The game did not load. Reload the page.'});
