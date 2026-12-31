/* Talk with us. Nothing here can send a message yet, so the form says so and points to where we do answer. */
const form=$('.talk form'),said=form.querySelector('.said');
document.querySelectorAll('[data-topic]').forEach(a=>a.addEventListener('click',()=>{$('#topic-'+a.dataset.topic).checked=true;ask()}));
const ask=()=>{const w=$('#topic-waitlist').checked;form.classList.toggle('short',w);form.querySelector('.go').textContent=w?'Join the waitlist':'Send message';said.textContent=''};
form.onchange=e=>{if(e.target.name==='topic')ask()};ask();
form.onsubmit=e=>{e.preventDefault();const m=$('#mail');
 if(!m.value.trim()||!m.checkValidity()){said.textContent='Write your email so we can answer you.';m.focus();return}
 said.innerHTML='This form is not connected yet, so nothing was sent. Until then, write to us on <a href="https://instagram.com/bijutsow">Instagram</a>.'};
/* Someone comes back from the configurator: what they made goes with their email. */
{const c=new URLSearchParams(location.search).get('morpho')||'';if(/^([ab]\d{0,2}){1,5}\.[ck]\d{0,2}(-([ab]\d{0,2}){1,5}\.[ck]\d{0,2}){0,9}$/.test(c)){
 const L=c.replace(/([ab])\d+/g,'$1').split('-'),cm=x=>String(Math.round(x/5)/2),N=L.reduce((a,x)=>a+x.indexOf('.'),0),
  t=`${N} ${N===1?'Morpho':'Morphos'}, ${cm(475.4+380*(L.length-1))} × 38 × ${cm(380*Math.max(...L.map(x=>x.indexOf('.')))+59.5)} cm`,m=form.querySelector('.mine');
 m.hidden=false;m.firstElementChild.innerHTML='You configured '+t.replace(/Morphos?/,w=>`<b class="mo">${w}</b>`)+'.';m.querySelector('a').href='configure.html#'+c;$('#morpho-code').value=t+' https://bijutsow.com/configure#'+c;
 history.scrollRestoration='manual';addEventListener('load',()=>$('#talk').scrollIntoView({behavior:'instant'}))}}
const hot=window.claude?.hot,keep=['mail','note'];hot?.snapshot?.(()=>Object.fromEntries(keep.map(i=>[i,$('#'+i).value])));hot?.ready?.(d=>{for(const i of keep)if(d?.[i])$('#'+i).value=d[i]});

/* The drawing. morpho.json holds the CAD meshes of the eight parts, already reduced to what this view can see:
   faces (to hide what is behind them and to carry the hatching) and lines (edges and outlines). Units: millimetres. */
const take=$('.take'),cvs=take.querySelector('canvas'),pull=$('.pull');
const SEQ={
 vista:{parts:['body','back','front','pillow'],at:{pillow:[0,.5],lift:[.5,1]},thin:{pillow:[0,2/3],lift:[2/3,1]},words:[[.02,'Drag to take it apart'],['pillow','The cushion slides off'],[2,'The cork panels lift out']]},
 vault:{parts:['body','drawer','back','front','pillow'],at:{pillow:[0,.5],open:[.5,.75],lift:[.75,1]},thin:{pillow:[0,1/3],open:[1/3,2/3],lift:[2/3,1]},words:[[.02,'Drag to take it apart'],['pillow','The cushion slides off'],['open','The drawer opens with its panel'],[2,'The cork panels lift out']]}};
const steps=w=>SEQ[w].thin;
/* The ruler has twelve cells. Six take the piece apart and put it back, one step a cell; in the other six it is joined by five more. */
const JOIN=.5,crowd=t=>{const c=Math.max(0,(t-JOIN)*12);return c<2?c/2:1+(c-2)/4};
const RISE=200,OPEN=250,SPAN=[0,475.4,-20,360,0,439.5];
/* One canvas that can draw any set of parts, each moved by its own vector, with exact hidden lines. */
const engine=(cvs,data,ink,paper)=>{
 const gl=cvs.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true});if(!gl)return null;
 const un=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
 const cy=Math.cos(data.yaw),sy=Math.sin(data.yaw),cp=Math.cos(data.pitch),sp=Math.sin(data.pitch);
 const R=[cy,sy,0],U=[-sp*sy,sp*cy,cp],D=[sy*cp,-cy*cp,sp],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const prog=(vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}};
 const VIEW=`uniform vec3 R,U,D,move;uniform vec2 mid,half_;uniform float zoom;
 vec3 see(vec3 q){return vec3((dot(q,R)-mid.x)*zoom/half_.x,(dot(q,U)-mid.y)*zoom/half_.y,-dot(q,D)/6000.);}`;
 const face=prog(VIEW+`layout(location=0) in vec3 a;out vec3 o;void main(){o=a*.02;gl_Position=vec4(see(o+move),1);}`,
 `in vec3 o;uniform vec3 R,U,D;uniform vec3 ink,paper;uniform int kind;uniform float zoom,show;out vec4 c;
 float line(float x,float gap,float w){float d=abs(fract(x/gap)-.5)*gap*zoom;return smoothstep(w+.55,w-.55,d);}
 float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){
  vec3 n=normalize(cross(dFdx(o),dFdy(o)));if(dot(n,D)<0.)n=-n;
  vec2 q=vec2(dot(o,R),dot(o,U));                       /* the paper, moving with the part */
  vec2 y=normalize(vec2(R.y,U.y));float along=dot(q,vec2(-y.y,y.x));
  float dark=clamp(.62-dot(n,normalize(vec3(-.25,-.45,.86)))*.75,0.,1.),h=0.;
  bool front=n.y<-.9,side=abs(n.y)<.3;
  if(kind==0){                                          /* PETG: cut faces hatched at 45; every other face shows the printed layers, stacked along the depth, so the lines follow the profile (one line per 10 mm, ten printed layers) */
   if(front)h=line(q.x+q.y,5.2,.55)*.75;
   else{float l=o.y/10.,e=max(length(vec2(dFdx(l),dFdy(l))),1e-4),d=abs(fract(l)-.5)/e,w=mix(.15,.4,dark);h=smoothstep(w+.55,w-.55,d)*mix(.12,.36,smoothstep(.1,.6,dark))*smoothstep(.75,.4,e);}
  }else if(kind==1||kind==3){                           /* cork: grains, on the panels' faces and all over the drawer */
   if(front||kind==3){vec2 g=q/6.2,i=floor(g);float r=rnd(i);vec2 k=vec2(rnd(i+7.),rnd(i+13.))*.6+.2;float a=r*6.283;vec2 d=(g-i-k)*6.2;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;
    h=smoothstep(.6,-.6,(length(d*vec2(1.,2.2))-mix(.5,1.7,rnd(i+3.)))*zoom)*step(.25,r)*.8;}
   else h=line(along,4.,.35)*.4*step(.3,dark);
  }else if(kind==2){                                    /* cushion: woven */
   vec2 g=q/7.,i=floor(g);bool odd=mod(i.x+i.y,2.)>.5;vec2 f=fract(g)-.5;vec2 e=odd?f:f.yx;
   h=smoothstep(.5,-.5,(abs(e.y)*7.-.4)*zoom)*step(abs(e.x),.34)*mix(.34,.8,smoothstep(.2,.7,dark));
  }
  c=vec4(mix(paper,ink,h)*show,show);}`);
 const edge=prog(VIEW+`layout(location=0) in vec3 a;layout(location=1) in vec3 b;uniform float w;out float s;
 void main(){vec4 A=vec4(see(a*.02+move),1),B=vec4(see(b*.02+move),1);vec2 d=(B.xy-A.xy)*half_;float l=length(d);d=l>1e-4?d/l:vec2(1,0);
  vec2 k=vec2(gl_VertexID%2,gl_VertexID/2);s=k.y*2.-1.;vec4 p=k.x<.5?A:B;p.xy+=(vec2(-d.y,d.x)*s*(w+1.)*.5+d*(k.x*2.-1.)*w*.3)/half_;p.z-=.0006;gl_Position=p;}`,
 `in float s;uniform vec3 ink;uniform float w,show;out vec4 c;void main(){float a=smoothstep((w+1.)*.5,(w-1.)*.5,abs(s)*(w+1.)*.5)*show;c=vec4(ink*a,a);}`);
 const buf=(t,d)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b};
 const mesh={},box={};
 for(const[k,m]of Object.entries(data.parts)){
  const v=un(m.v,Int16Array),f=un(m.f,Uint16Array),l=un(m.l,Uint16Array),seg=new Int16Array(l.length*3);l.forEach((j,i)=>seg.set(v.subarray(j*3,j*3+3),i*3));
  const A=gl.createVertexArray();gl.bindVertexArray(A);buf(gl.ARRAY_BUFFER,v);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);buf(gl.ELEMENT_ARRAY_BUFFER,f);
  const B=gl.createVertexArray();gl.bindVertexArray(B);buf(gl.ARRAY_BUFFER,seg);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.SHORT,false,12,i*6);gl.vertexAttribDivisor(i,1)}
  mesh[k]={A,B,f:f.length,l:l.length/2};
  const b=box[k]=[1e9,-1e9,1e9,-1e9];for(let i=0;i<v.length;i+=3){const q=[v[i]*.02,v[i+1]*.02,v[i+2]*.02],x=dot(q,R),y=dot(q,U);b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x);b[2]=Math.min(b[2],y);b[3]=Math.max(b[3],y)}}
 gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 /* parts: [mesh name, [x,y,z]]; z: pixels per millimetre; mx, my: the point of the drawing in the middle of the canvas */
 const render=(parts,{W,H,z,mx,my,show,pen=1.35})=>{
  const dpr=Math.min(devicePixelRatio||1,2),cw=Math.round(W*dpr),ch=Math.round(H*dpr);if(cvs.width!==cw||cvs.height!==ch){cvs.width=cw;cvs.height=ch}
  gl.viewport(0,0,cw,ch);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(const P of[face,edge]){
   gl.useProgram(P.p);gl.uniform3fv(P.u('R'),R);gl.uniform3fv(P.u('U'),U);gl.uniform3fv(P.u('D'),D);gl.uniform3fv(P.u('ink'),ink);
   gl.uniform2f(P.u('mid'),mx,my);gl.uniform2f(P.u('half_'),cw/2,ch/2);gl.uniform1f(P.u('zoom'),z*dpr);gl.uniform1f(P.u('show'),show);
   if(P===edge)gl.uniform1f(P.u('w'),pen*dpr);else gl.uniform3fv(P.u('paper'),paper);
   for(const[n,at]of parts){const m=mesh[n];gl.uniform3fv(P.u('move'),at);
    if(P===face){gl.uniform1i(P.u('kind'),KIND(n));gl.bindVertexArray(m.A);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);gl.drawElements(gl.TRIANGLES,m.f,gl.UNSIGNED_SHORT,0)}
    else{gl.depthMask(false);gl.bindVertexArray(m.B);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m.l);gl.depthMask(true)}}}
  gl.bindVertexArray(null)};
 /* how far along the depth a part must slide to leave a canvas of this size */
 const away=(W,H,z)=>Math.min((W/2/z+420)/Math.abs(R[1]),(H/2/z+620)/Math.abs(U[1]));
 const bounds=parts=>parts.reduce((a,[n,m])=>{const b=box[n],x=dot(m,R),y=dot(m,U);return[Math.min(a[0],b[0]+x),Math.max(a[1],b[1]+x),Math.min(a[2],b[2]+y),Math.max(a[3],b[3]+y)]},[1e9,-1e9,1e9,-1e9]);
 return{render,away,bounds,R,U}};
const KIND=n=>n==='pillow'?2:n.endsWith('body')?0:n.endsWith('drawer')?3:1;
const mix=(a,b,k)=>a+(b-a)*k,BONE=[1,.98,.945],BLACK=[0,0,0];
const mark=(fill,line)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -428 504 442"><path fill="${fill}" stroke="${line}" stroke-width="18" stroke-linejoin="round" d="OUTLINE"/></svg>`)}")`;

const draw=data=>{
 const E=engine(cvs,data,BONE,BLACK);if(!E)return;const boxes={},full=(w,n)=>n==='pillow'?n:w+'_'+n;
 for(const w in SEQ){const p=SEQ[w].parts,o=SEQ[w].at.open?-OPEN:0,all=m=>p.map(n=>[full(w,n),m[n]||[0,0,0]]);
  boxes[w]=[E.bounds(all({})),[0,RISE].map(z=>E.bounds(all({back:[0,0,z],front:[0,o,z],drawer:[0,o,0]}).filter(([n])=>n!=='pillow'))).reduce((a,b)=>a.map((v,i)=>i%2?Math.max(v,b[i]):Math.min(v,b[i])))]}

 boxes.vault[0]=boxes.vista[0];                                    /* whole, both are the same size to a hair: one frame for the two */
 let which='vista',t=0,show=0,to=1,next=null,last=0,run=0,near=false,held=false;
 const bit=(s,r)=>r?soft((s-r[0])/(r[1]-r[0])):0;
 /* the measures of a whole piece, as on a drawing: in line with its three edges, folding away as soon as it opens (k: 1 to 0) */
 const lines=take.querySelector('.size path'),words=[...take.querySelectorAll('.size text')],[X0,X1,Y0,Y1,Z0,Z1]=SPAN;
 const size=(W,H,z,mx,my,k)=>{
  if(!k&&size.k===0)return;size.k=k;
  const dot=(p,a)=>p[0]*a[0]+p[1]*a[1]+p[2]*a[2],P=(...p)=>[W/2+(dot(p,E.R)-mx)*z,H/2-(dot(p,E.U)-my)*z],n=24,e_=Math.hypot(E.R[0],E.U[0]),side=[35*E.R[0]/e_,-35*E.U[0]/e_];
  const L=[[P(X0,Y0,Z0),P(X1,Y0,Z0),[0,n]],[P(X1,Y0,Z0),P(X1,Y1,Z0),side],[P(X0,Y0,Z0),P(X0,Y0,Z1),[-24,0]]];let d='';
  L.forEach(([a,b,o],i)=>{
   const m=[(a[0]+b[0])/2+o[0],(a[1]+b[1])/2+o[1]],e=q=>[mix(m[0],q[0]+o[0],k),mix(m[1],q[1]+o[1],k)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],T=k?6:0,s=i===2?-1:1;
   const [f,g]=[e(a),e(b)],w=i===1?-1:1,far=i===1?1.1:1.2,c=[(u[0]-w*u[1])*T*.7,(u[1]+w*u[0])*T*.7];
   d+=`M${f}L${g}`;for(const[q,h]of[[a,f],[b,g]])d+=`M${h[0]-c[0]} ${h[1]-c[1]}l${2*c[0]} ${2*c[1]}M${q[0]+o[0]*.25} ${q[1]+o[1]*.25}L${q[0]+o[0]*mix(.25,far,k)} ${q[1]+o[1]*mix(.25,far,k)}`;
   const r=i===2?-90:Math.atan2(u[1],u[0])*57.29578,v=i===2?-10:24;words[i].setAttribute('transform',`translate(${m}) rotate(${r}) translate(0 ${v})`);words[i].style.opacity=Math.max(0,2*k-1)});
  lines.setAttribute('d',d);lines.style.opacity=Math.min(1,k*3)};
 /* Joined by five more. Each one slides in along the depth, the only way they lock; the cushions leave before the second row lands.
    u: 0 one piece, .5 two, 1 three, 1.25 no cushions, 2 six. */
 const G=380,duo=()=>[which,which==='vista'?'vault':'vista'],come=(u,a,b)=>(1-Math.min(1,Math.max(0,(u-a)/(b-a))))**2;
 const group=(u,far)=>{const [p,q]=duo(),y=[0,come(u,0,.5),come(u,.5,1),come(u,1.25,1.5),come(u,1.5,1.75),come(u,1.75,2)].map(v=>v*far),list=[];
  [[p,0,0],[q,1,0],[p,2,0],[q,0,1],[p,1,1],[q,2,1]].forEach(([k,c,r],i)=>{if(y[i]<far*.999)for(const n of['body','back','front'])list.push([k+'_'+n,[c*G,-y[i],r*G]])});
  for(let c=0;c<3;c++){const s=y[c]+Math.min(1,Math.max(0,(u-1-c*.03)/.19))**2*far;if(u<1.27&&s<far*.999)list.push(['pillow',[c*G,-s,0]]);if(y[c+3]<far*.999)list.push(['pillow',[c*G,-y[c+3],G]])}
  return list};
 /* on wide screens the piece steps aside by whole cells of the paper and leaves the right to the line of text */
 const lines_=[...take.querySelectorAll('.lines p')],track=take.parentElement,END=[.2,.42,.8,2];let laid=0;
 const desk_=W=>{const wide=W>=1140,cx=Math.floor(W/2)-(wide?Math.round(W*.165/60)*60:0),half=wide?Math.min(600,cx-60):0;
  const H=H_;if(laid!==W+'x'+H){laid=W+'x'+H;const s=take.style;if(wide){const x=cx+Math.ceil((half+12)/60)*60,w=Math.min(W-x-40,620);s.setProperty('--tx',x+'px');s.setProperty('--tw',w+'px');s.setProperty('--tf',Math.min(80,w/7.1)+'px');s.setProperty('--cx',cx+'px')}else for(const k of['--tx','--tw','--tf','--cx'])s.removeProperty(k);
   /* the button is four cells by one, on the lines of the paper */
   const p=lines_.at(-1),b=p.querySelector('a'),c=W<=560?12:60;s.setProperty('--oy','0px');const at=p.parentElement.offsetTop+(wide?p.parentElement.clientHeight/2+Math.round(p.parentElement.getBoundingClientRect().height*0):0)+p.offsetTop*(wide?0:1)+b.offsetTop-(wide?p.getBoundingClientRect().height/2:0);s.setProperty('--oy',(wide?Math.round(at/c):Math.ceil(at/c-.1))*c-at+'px')}
  return{cx,half,wide}};
 const tell=()=>{const g=pull.value/1000,wide=W_>=1140,top=wide?take.getBoundingClientRect().top:0,i=END.findIndex(e=>g<e),here=wide?top<innerHeight*.45:scrollY-origin()>110||!pinned();if(tell.i===i&&tell.here===here)return;tell.i=i;tell.here=here;
  if(here&&i>0&&!tell.sent){tell.sent=true;for(const[h,a]of[['configure.js','script'],['model.json','fetch'],['cork/sheet-natural.webp','image'],['cork/cork-normal.webp','image'],['cork/weave-normal.webp','image']]){const l=document.createElement('link');l.rel='prefetch';l.href=h;l.as=a;l.crossOrigin='anonymous';document.head.append(l)}}          /* the configurator is probably next: its files come ahead */
  lines_.forEach((l,n)=>{l.classList.toggle('on',here&&n===i);l.classList.toggle('past',n<i)})};
 /* the scroll and the slider are one: scrolling moves the thumb, dragging the thumb moves the page */
 const finger=matchMedia('(pointer:coarse)').matches,LEAD=.07,TAIL=.09,pinned=()=>track.classList.contains('pin'),at0={o:0,l:1,h:0},plan=()=>{at0.o=track.getBoundingClientRect().top+scrollY;at0.l=track.offsetHeight-take.offsetHeight;at0.h=innerHeight},origin=()=>{if(!finger||!at0.h)plan();return at0.o},long=()=>at0.l;
 /* on a phone the page is measured once, when a finger lands or the section comes near, never while it moves. All along the run the section is nailed to the screen like the menu (position:sticky shakes by up to 4 px in every frame on an iPhone; position:fixed does not move at all), and the glass of the menu goes plain: nothing but the drawing is left to redraw */
 const nail=()=>{if(!finger)return;const y=scrollY-at0.o,on=pinned()&&y>0&&y<at0.l,mid=pinned()&&(hand||y>1&&y<at0.l-48);if(nail.on!==on){nail.on=on;document.documentElement.classList.toggle('drawing',on)}if(nail.mid!==mid){nail.mid=mid;track.classList.toggle('held',mid)}};addEventListener('touchstart',()=>pinned()&&plan(),{passive:true});let hand=false;
 /* a finger moves the page in small uneven steps. There the drawing follows like something with weight: no step is ever seen, only the movement */
 let aim=0,pace=0;
 /* only the first way down is guided. Once the slider has reached its end and the page rests, the section lets go: it takes its normal height, and what is on the screen does not move */
 let rest=0,touch=false;addEventListener('touchstart',()=>touch=true,{passive:true});for(const e of['touchend','touchcancel'])addEventListener(e,()=>{touch=false;follow()},{passive:true});
 const free=()=>{if(!pinned()||hand)return;if(touch){rest=setTimeout(free,180);return}
  const root=document.documentElement,y=take.getBoundingClientRect().top;root.style.overflowAnchor='none';track.classList.remove('pin');nail();scrollBy({top:take.getBoundingClientRect().top-y,behavior:'instant'});requestAnimationFrame(()=>root.style.overflowAnchor='');tell()};
 const follow=()=>{nail();if(pinned()&&!hand){const f=Math.min(1,Math.max(0,((scrollY-origin())/long()-LEAD)/(1-LEAD-TAIL))),v=Math.round(1000*f);
   clearTimeout(rest);if(v===1000)rest=setTimeout(free,180);
   if(aim!==f){aim=f;if(+pull.value!==v){pull.value=v;if(v>10)take.classList.add('used');ticks();say()}wake()}}tell()};
 const lead=()=>{if(pinned())scrollTo({top:origin()+(pull.value/1000*(1-LEAD-TAIL)+LEAD)*long(),behavior:'instant'})};
 let W_=0,H_=0;const measure=()=>{W_=take.clientWidth;H_=take.clientHeight};
 const low_=matchMedia('(max-height:620px)');          /* the same question the styles ask, so that the ruler and the drawing always agree */
 const paint=()=>{
  if(!W_)measure();const W=W_,H=H_;
  const S=SEQ[which],a=Math.min(1,t/JOIN),s=1-Math.abs(2*a-1),at_=steps(which),lift=bit(s,at_.lift),open=bit(s,at_.open),pr=at_.pillow,off=Math.min(1,Math.max(0,(s-pr[0])/(pr[1]-pr[0])));
  /* frame: the outermost points of the piece land on vertical lines of the paper and its lowest point on a horizontal one,
     both when it is whole and when it is fully open */
  const phone=W<=560,{cx,half,wide:beside}=desk_(W),tight=phone&&low_.matches,low=H-(tight?180:216),room=H-(tight?138:180)-(phone?96:120)-(beside?0:phone?84:96),WW=beside?2*half+120:W;
  const [A,B]=boxes[which],set=(b,side,cell,room)=>{const w=Math.min(WW-side,room*(b[1]-b[0])/(b[3]-b[2])),n=Math.max(2,Math.floor(w/2/cell))*cell*2,z=n/(b[1]-b[0]);return[z,(b[0]+b[1])/2,b[2]]};
  /* open, the measures are gone, so the piece may use their room and hardly has to shrink */
  const deep=phone?low:H-156,a0=set(A,phone?120:120,phone?12:60,room),b0=set(B,phone?30:120,12,phone?room:deep-(beside?84:210));b0[0]=Math.min(a0[0],b0[0]);
  if(t>JOIN){
   const u=crowd(t),wide=Math.min(WW-(phone?30:120),1200),fit=u=>{const b=E.bounds(group(u,1e5));return[Math.min(a0[0],wide/(b[1]-b[0]),(deep-(phone?214:beside?84:324))/(b[3]-b[2])),(b[0]+b[1])/2,b[2]]};
   const v=[a0,fit(1),fit(2)],i=u<1?0:1,k=soft(i?(u-1)/.45:u/.9),z=mix(v[i][0],v[i+1][0],k),base=mix(low,deep,soft(u/.5)),mx=mix(v[i][1],v[i+1][1],k)-(cx-W/2)/z,my=mix(v[i][2],v[i+1][2],k)+(base-H/2)/z;
   size(W,H,z,mx,my,0);
   E.render(group(u,E.away(W+2*(W/2-cx),H,Math.min(z,v[2][0]))+1400),{W,H,z,mx,my,show,pen:mix(1.35,1.1,Math.min(1,u))});return}
  const k=Math.max(lift,open),base=mix(low,deep,k),z=mix(a0[0],b0[0],k),mx=mix(a0[1],b0[1],k),my=mix(a0[2],b0[2],k)+(base-H/2)/z,dx=(cx-W/2)/z;
  const gone=E.away(W+2*(W/2-cx),H,z)*(off*off*(1.6-.6*off));
  size(W,H,z,mx-dx,my,t<JOIN/2?(held?1:show)*soft(1-s/.09):0);
  const at={body:[0,0,0],back:[0,0,lift*RISE],front:[0,-open*OPEN,lift*RISE],drawer:[0,-open*OPEN,0],pillow:[0,-gone,0]};
  E.render(S.parts.filter(n=>n!=='pillow'||off<1).map(n=>[full(which,n),at[n]]),{W,H,z,mx:mx-dx,my,show})};
 const loop=now=>{
  const dt=Math.min(Math.max(0,now-last)/1000,.05);last=now;const goal=aim;
  if(finger&&!still)for(let i=0;i<4;i++){pace+=((goal-t)*144-pace*24)*dt/4;t+=pace*dt/4}else t+=(goal-t)*(still?1:1-Math.exp(-dt*14));if(Math.abs(goal-t)<.0004&&Math.abs(pace)<.004){t=goal;pace=0}
  show+=Math.sign(to-show)*dt/(next?.16:.5);show=still?to:Math.min(1,Math.max(0,show));if(Math.abs(to-show)<.02)show=to;if(show===1&&!next)held=false;
  if(next&&show===0){which=next;next=null;to=1;t=goal;ticks()}
  paint();if(near&&(t!==goal||show!==to))requestAnimationFrame(loop);else run=0};
 const wake=()=>{if(!run&&near){run=1;last=performance.now();requestAnimationFrame(loop)}};
 const voice=x=>{if(voice.x!==x)pull.setAttribute('aria-valuetext',voice.x=x)};
 const say=()=>{const v=next||which,g=pull.value/1000,u=crowd(g);if(g>JOIN+.01){voice(u<.4?'A second piece slides in':u<.9?'Two pieces joined':u<1.2?'Three pieces joined':u<1.95?'A second row slides in':'Six pieces joined');return}
  const a=Math.min(1,g/JOIN),s=1-Math.abs(2*a-1),m=steps(v);let x=SEQ[v].words.find(w=>s<(m[w[0]]?.[1]??w[0]))[1];
  if(a>.5)x=s<.02?'Whole again':{'The cushion slides off':'The cushion slides back','The drawer opens with its panel':'The drawer closes','The cork panels lift out':'The cork panels drop in'}[x];
  voice(x)};
 const ticks=()=>{const a=steps(next||which),c=[0,...Object.values(a).map(r=>r[1])],all=[...new Set([...[...c,...c.map(x=>2-x)].map(x=>x/2*JOIN),...[1,2,3,4,5,6].map(n=>JOIN+n/12)].map(x=>+x.toFixed(4)))],g=pull.value/1000;
  /* the thumb is 48px wide, so its centre runs from 24px to 100% - 24px; every mark is one pixel, on a line of the paper */
  const at=x=>`calc(24px + (100% - 48px)*${x})`,bar=(c,x,y,w,h)=>`linear-gradient(${c},${c}) ${x} ${y}/${w} ${h} no-repeat`;
  const base=[...all.map(x=>{const h=x===.5||x===0||x===1?25:13;return`linear-gradient(var(--ink),var(--ink)) 0 0/0 0 no-repeat,linear-gradient(90deg,transparent ${at(x)},var(--ink) 0 calc(${at(x)} + 1px),transparent 0) 0 ${24-(h-1)/2}px/100% ${h}px no-repeat`})].join(',');
  pull.style.setProperty('--g',g);if(ticks.v===(next||which))return;ticks.v=next||which;pull.style.setProperty('--ticks',base+`,linear-gradient(90deg,transparent 24px,var(--ink) 0 ${at('var(--g)')},transparent 0) 0 23px/100% 3px no-repeat`)};
 take.style.setProperty('--morpho',mark('#000','#fffaf1'));
 pull.onpointerdown=()=>{hand=true;take.classList.add('used');clearTimeout(rest);if(finger&&pinned()){plan();if(Math.abs(take.getBoundingClientRect().top)>1)lead();nail()}};for(const e of['pointerup','pointercancel','touchend'])addEventListener(e,()=>{if(hand){lead();if(track.classList.contains('held'))requestAnimationFrame(()=>requestAnimationFrame(()=>{hand=false;follow()}));else{hand=false;follow()}}});
 pull.oninput=()=>{aim=pull.value/1000;take.classList.add('used');ticks();say();wake();if(!track.classList.contains('held'))lead();tell()};addEventListener('scroll',follow,{passive:true});addEventListener('resize',()=>{if(innerHeight<440&&innerWidth>innerHeight)track.classList.remove('pin');follow()});        /* a phone turned on its side has no room to hold the section */
 for(const r of take.querySelectorAll('[name=v]'))r.onchange=()=>{held=held||t<.004&&show===1;                      /* two whole pieces of one size: their measures stay where they are */
  next=r.id===which?null:r.id;to=next?0:1;ticks();say();wake()};
 if($('#vault').checked)which='vault';
 follow();ticks();say();
 new ResizeObserver(()=>{measure();plan();ticks();say();near&&paint()}).observe(take);
 new IntersectionObserver(([e])=>{near=e.isIntersecting;if(near)plan();wake()},{rootMargin:'10%'}).observe(take)};
/* The two real films load when they come near and only run while they are seen. */
document.querySelectorAll('[data-film]').forEach(v=>{
 const n=v.dataset.film,tall=matchMedia(n==='game'?'(max-width:760px)':'(max-aspect-ratio:1/1)');let seen=false;
 const src=()=>{const f=n==='proto'?n:n+(tall.matches?'-tall':'-wide');if(v.dataset.on===f)return;v.dataset.on=f;v.poster=f+'.jpg';v.src=f+(n==='game'?'.mp4':AV);if(seen&&!still)run(v)};
 tall.addEventListener('change',()=>v.dataset.on&&src());
 new IntersectionObserver((l,o)=>{if(l.some(e=>e.isIntersecting)){src();o.disconnect()}},{rootMargin:'100%'}).observe(v);
 new IntersectionObserver(l=>{seen=l[l.length-1].isIntersecting;if(still)return;seen?run(v):v.pause()},{threshold:.2}).observe(v)});
/* the modules that count fill in once, when the figure is reached */
if(!still)document.querySelectorAll('.fact').forEach(f=>{f.classList.add('wait');new IntersectionObserver((l,o)=>{if(l.some(e=>e.isIntersecting)){f.classList.remove('wait');o.disconnect()}},{threshold:.55}).observe(f)});

/* fetched once the reader starts moving, so it never competes with the film */
const first=()=>{removeEventListener('scroll',first);fetch('morpho.json').then(r=>r.json()).then(j=>{draw(j)}).catch(e=>console.warn(e))};
scrollY>0?first():addEventListener('scroll',first,{passive:true});
