/* The configurator. A Morpho is a row of columns; a column is its pieces from the floor up and what lies on top.
   Written down: "ba.k-a.c" is two columns, a Vault with a Vista on it under cork, then a Vista with a cushion. */
const $=q=>document.querySelector(q),G=380,HIGH=5,WIDE=10,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const START={Stool:'a.c',Bench:'a.c-b.c-a.c',Bedside:'ba.k','TV stand':'b.k-a.k-a.k-b.k',Shelf:'bab.c-ab.k-ba.k-a.c'};
const FORM=/^[ab]{1,5}\.[ck](-[ab]{1,5}\.[ck]){0,9}$/;
let ids=0,cols=[],sel=null,past=[],last='b';
const code=()=>cols.map(c=>c.m.map(p=>p.t).join('')+'.'+c.c).join('-');
const read=s=>s.split('-').map(q=>{const[m,c]=q.split('.');return{m:[...m].map(t=>({id:++ids,t})),c,id:++ids}});
const find=id=>{for(const[i,c]of cols.entries()){const r=c.m.findIndex(p=>p.id===id);if(r>=0)return{i,r,c,p:c.m[r]}}return null};
const cm=x=>String(Math.round(x/5)/2);
const span=()=>({w:475.4+G*(cols.length-1),d:380,h:G*Math.max(...cols.map(c=>c.m.length))+59.5});
const say=()=>{const s=span(),n=cols.reduce((a,c)=>a+c.m.length,0);return[n+(n===1?' piece':' pieces'),`${cm(s.w)} cm wide, ${cm(s.d)} cm deep, ${cm(s.h)} cm high`]};

/* ---- the drawing: the parts are painted flat with their hatching, then every line is found from what the eye can see, so it holds from any side */
const stage=$('.stage'),cvs=stage.querySelector('canvas'),gl=cvs.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:true});
let yaw=.5934,pitch=.3665,R,U,D,ready=false;const HOME=[.5934,.3665];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mix=(a,b,k)=>a+(b-a)*k;
const look=()=>{const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);R=[cy,sy,0];U=[-sp*sy,sp*cy,cp];D=[sy*cp,-cy*cp,sp]};look();
let face,line,fbo,tex=[],size='',mesh={},anyVao;const DEEP=9000;
const prog=(vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\nprecision highp float;precision highp int;\n'+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}};
const setup=data=>{
 face=prog(`uniform vec3 R,U,D,move;uniform vec2 mid,half_;uniform float zoom;layout(location=0) in vec3 a;out vec3 o;
 void main(){o=a*.02;vec3 q=o+move;gl_Position=vec4((dot(q,R)-mid.x)*zoom/half_.x,(dot(q,U)-mid.y)*zoom/half_.y,-dot(q,D)/${DEEP}.,1);}`,
 `in vec3 o;uniform vec3 R,U,D,seed;uniform int kind;uniform float zoom,id,dim;layout(location=0) out vec4 c;layout(location=1) out vec4 k;
 float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 float line(float x,float gap,float w){float d=abs(fract(x/gap)-.5)*gap*zoom;return smoothstep(w+.55,w-.55,d);}
 void main(){
  vec3 n=normalize(cross(dFdx(o),dFdy(o)));if(dot(n,D)<0.)n=-n;
  float dark=clamp(.62-dot(n,normalize(R*-.55+U*.6+D*.55))*.62,0.,1.);
  vec2 q=abs(n.y)>.6?o.xz:abs(n.x)>.6?o.yz:o.xy;q+=seed.xy;
  vec3 ink=vec3(1.,.98,.945),col=vec3(0);
  if(kind==0){                                       /* PETG: one line for every ten printed layers, along the depth */
   if(abs(n.y)<.9){float l=o.y/10.,e=max(length(vec2(dFdx(l),dFdy(l))),1e-4),d=abs(fract(l)-.5)/e,w=mix(.15,.4,dark);col=ink*(smoothstep(w+.55,w-.55,d)*mix(.14,.4,smoothstep(.1,.6,dark))*smoothstep(.75,.4,e)+.02);}
  }else if(kind==1){                                 /* cork, in its own colour */
   vec3 base=vec3(.808,.647,.471)*mix(1.06,.62,smoothstep(.1,.85,dark));
   for(int i=0;i<2;i++){float s=i==0?6.2:15.;vec2 g=q/s+float(i)*3.7,j=floor(g);float r=rnd(j);vec2 m=vec2(rnd(j+7.),rnd(j+13.))*.6+.2;float a=r*6.283;vec2 d=(g-j-m)*s;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;
    float h=smoothstep(.7,-.7,(length(d*vec2(1.,2.))-(i==0?mix(.4,1.5,rnd(j+3.)):mix(.8,3.6,rnd(j+3.))))*zoom)*step(.3,r)*(i==0?.45:.38);base=mix(base,rnd(j+21.)>.35?vec3(.42,.27,.14):vec3(.93,.8,.62),h*smoothstep(.12,.5,zoom));}
   col=base;
  }else{                                             /* cushion: woven cotton */
   vec2 g=q/7.,i=floor(g);bool odd=mod(i.x+i.y,2.)>.5;vec2 f=fract(g)-.5;vec2 e=odd?f:f.yx;
   float h=smoothstep(.5,-.5,(abs(e.y)*7.-.4)*zoom)*step(abs(e.x),.34)*mix(.3,.8,smoothstep(.2,.7,dark));
   col=ink*mix(.13+.1*(1.-dark),h,smoothstep(.16,.4,zoom));
  }
  c=vec4(col*dim,1);k=vec4(vec2(dot(n,R),dot(n,U))*.5+.5,id,(kind==1?2.:1.)*.25+(dim<1.?.5:0.));}`);
 line=prog(`void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}`,
 `uniform sampler2D paint,key,deep;uniform vec2 px;uniform float ss,w,mm;out vec4 c;
 vec3 nor(vec4 k){vec2 v=k.xy*2.-1.;return vec3(v,sqrt(max(0.,1.-dot(v,v))));}
 vec4 one(vec2 p){                                   /* one look at one spot: is there a line here, and of which ink */
  vec4 k=texture(key,p);float z=texture(deep,p).r;bool here=k.a>.1;bool cork=here&&(k.a>.4&&k.a<.6||k.a>.9);bool pale=here&&k.a>.6;vec3 n=nor(k);
  float e=0.;bool hard=false,bone=!cork&&here;vec2 off[2]=vec2[2](vec2(w,0),vec2(0,w));
  for(int i=0;i<2;i++){float s=0.;int on=0;
   for(int j=-1;j<=1;j+=2){vec2 q=p+off[i]*px*float(j);vec4 m=texture(key,q);bool there=m.a>.1;
    if(there!=here||abs(m.b-k.b)>.001){e=1.;if(there){bool mc=m.a>.4&&m.a<.6||m.a>.9;if(!mc)bone=true;if(!here)pale=m.a>.6;if(!here&&mc)hard=true;}}
    if(there&&here){if(dot(n,nor(m))<.8)e=1.;s+=texture(deep,q).r-z;on++;}}
   if(on==2&&abs(s)*mm>9.)e=1.;}
  if(!here&&hard&&!bone)e=0.;
  vec3 ink=cork?vec3(.1,.055,.02):vec3(1.,.98,.945);
  vec4 b=here?vec4(texture(paint,p).rgb,1):vec4(0);
  return mix(b,vec4(ink*(pale?.45:1.),1),e);}
 void main(){vec2 p=gl_FragCoord.xy*ss*px;vec2 h=px*ss*.25;c=(one(p+h)+one(p-h)+one(p+vec2(h.x,-h.y))+one(p+vec2(-h.x,h.y)))*.25;}`);
 const un=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),buf=(t,d)=>{gl.bindBuffer(t,gl.createBuffer());gl.bufferData(t,d,gl.STATIC_DRAW)};
 for(const[k,m]of Object.entries(data.parts)){const A=gl.createVertexArray(),f=un(m.f,Uint16Array);gl.bindVertexArray(A);buf(gl.ARRAY_BUFFER,un(m.v,Int16Array));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);buf(gl.ELEMENT_ARRAY_BUFFER,f);mesh[k]={A,n:f.length}}
 anyVao=gl.createVertexArray();gl.bindVertexArray(null);gl.depthFunc(gl.LEQUAL);ready=true};
const room=(w,h)=>{if(size===w+'x'+h)return;size=w+'x'+h;tex.forEach(t=>gl.deleteTexture(t));fbo??=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 tex=[[gl.RGBA8,gl.COLOR_ATTACHMENT0],[gl.RGBA8,gl.COLOR_ATTACHMENT1],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]].map(([f,a],i)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);for(const m of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,m,i?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.framebufferTexture2D(gl.FRAMEBUFFER,a,gl.TEXTURE_2D,t,0);return t});
 gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])};
const render=(list,{W,H,z,mx,my})=>{
 const dpr=Math.min(devicePixelRatio||1,2),cw=Math.round(W*dpr),ch=Math.round(H*dpr);if(cvs.width!==cw||cvs.height!==ch){cvs.width=cw;cvs.height=ch}
 const ss=dpr<1.5?2:1.5,w=Math.round(cw*ss),h=Math.round(ch*ss),zoom=z*dpr*ss;room(w,h);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
 gl.useProgram(face.p);gl.uniform3fv(face.u('R'),R);gl.uniform3fv(face.u('U'),U);gl.uniform3fv(face.u('D'),D);gl.uniform2f(face.u('mid'),mx,my);gl.uniform2f(face.u('half_'),w/2,h/2);gl.uniform1f(face.u('zoom'),zoom);
 for(const p of list){const m=mesh[p.mesh];gl.uniform3fv(face.u('move'),p.at);gl.uniform1i(face.u('kind'),p.kind);gl.uniform1f(face.u('id'),p.id/255);gl.uniform1f(face.u('dim'),p.dim);gl.uniform3f(face.u('seed'),p.seed*173%997,p.seed*71%613,0);gl.bindVertexArray(m.A);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cw,ch);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.useProgram(line.p);
 ['paint','key','deep'].forEach((n,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);gl.uniform1i(line.u(n),i)});gl.activeTexture(gl.TEXTURE0);
 gl.uniform2f(line.u('px'),1/w,1/h);gl.uniform1f(line.u('ss'),ss);gl.uniform1f(line.u('w'),.62*dpr*ss);gl.uniform1f(line.u('mm'),2*DEEP);gl.bindVertexArray(anyVao);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)};

/* ---- the pieces move the only way they can: along the depth */
const parts=new Map;let view=null,run=0,then=0,shown=0;
const sync=()=>{const want=new Map;let late=0;
 cols.forEach((c,i)=>{c.m.forEach((p,r)=>want.set('m'+p.id,{mod:p,to:[i*G,0,r*G]}));want.set(`c${c.id}${c.c}${c.m.length}`,{cover:c.c,id:c.id,to:[i*G,0,(c.m.length-1)*G],top:c.m.at(-1)})});
 for(const[k,p]of parts)if(!want.has(k)){p.out??=0;p.in=null}
 for(const[k,w]of want){let p=parts.get(k);if(p){p.to=w.to;p.mod=w.mod;p.top=w.top;p.out=null;p.in??=1;continue}
  parts.set(k,{to:w.to,at:[w.to[0],0,w.to[2]],mod:w.mod,cover:w.cover,top:w.top,seed:w.mod?.id??w.id+50,in:still?1:-(w.cover?.38:.05)-(late+=.035)})}
 wake()};
const away=()=>{const b=view||{z:.4,W:1200,H:800};return Math.min(DEEP*.6,(b.W+b.H)/b.z*.75+900)};
const box=()=>{const s=span();return[[0,s.w],[-20,360],[0,s.h]]};
const corners=b=>[0,1,2,3,4,5,6,7].map(i=>[b[0][i&1],b[1][i>>1&1],b[2][i>>2]]);
const aim=()=>{const W=stage.clientWidth,H=stage.clientHeight,small=W<620,q=corners(box()),x=q.map(p=>dot(p,R)),y=q.map(p=>dot(p,U)),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);
 const px=small?54:120,top=small?100:130,low=small?74:110,z=Math.min((W-2*px)/(x1-x0),(H-top-low)/(y1-y0),small?.42:.8);
 return{W,H,z,mx:(x0+x1)/2,my:(y0+y1)/2+(top-low)/2/z}};
const spot=p=>[view.W/2+(dot(p,R)-view.mx)*view.z,view.H/2-(dot(p,U)-view.my)*view.z];
const ease=k=>1-(1-k)**3;
const loop=now=>{
 const dt=Math.min(Math.max(0,now-then)/1000,.05),a=aim();then=now;let busy=turn(dt);
 if(!view||still||view.W!==a.W||view.H!==a.H)view=a;else{const k=1-Math.exp(-dt*7);for(const n of['z','mx','my']){view[n]=mix(view[n],a[n],k);if(Math.abs(view[n]-a[n])>(n==='z'?.0004:.4))busy=true;else view[n]=a[n]}}
 const far=away(),list=[];
 for(const[k,p]of parts){
  for(const i of[0,2]){const e=p.to[i]-p.at[i];if(Math.abs(e)>.3&&!still){p.at[i]+=e*(1-Math.exp(-dt*11));busy=true}else p.at[i]=p.to[i]}
  let y=0;if(p.out!=null){p.out+=dt/.45;if(p.out>=1||still){parts.delete(k);continue}y=-far*p.out**2.2;busy=true}
  else if(p.in<1){p.in=Math.min(1,p.in+dt/.7);y=-far*(1-ease(Math.max(0,p.in)));busy=true;if(p.in<=0)continue}
  const at=[p.at[0],y,p.at[2]],dim=sel&&(p.mod?p.mod.id!==sel:p.top?.id!==sel)?.42:1,n=(p.seed*5)%245+1;
  if(p.mod){const v=p.mod.t==='a'?'vista':'vault';for(const[i,s]of['body','front','back',...(v==='vault'?['drawer']:[])].entries())list.push({mesh:v+'_'+s,at,kind:i?1:0,id:n+i,dim,seed:p.seed+i*3})}
  else list.push({mesh:'pillow',at,kind:p.cover==='k'?1:2,id:n,dim,seed:p.seed})}
 render(list,view);measure();place();
 if(busy)requestAnimationFrame(loop);else run=0};
const wake=()=>{if(!run&&ready){run=1;then=performance.now();requestAnimationFrame(loop)}};

/* ---- measures, along the three edges nearest to the eye */
const path=stage.querySelector('path'),words=[...stage.querySelectorAll('text')];
const measure=()=>{const b=box(),s=span(),mid=spot([s.w/2,170,s.h/2]),near=(b,i)=>dot(i?[0,1,0]:[1,0,0],D)>0?b[i][1]:b[i][0],fx=near(b,0),fy=near(b,1),z0=0;
 const up=[[b[0][0],b[1][0]],[b[0][1],b[1][0]],[b[0][0],b[1][1]],[b[0][1],b[1][1]]].sort((p,q)=>spot([...p,0])[0]-spot([...q,0])[0])[0];
 const E=[[[b[0][0],fy,z0],[b[0][1],fy,z0],s.w],[[fx,b[1][0],z0],[fx,b[1][1],z0],s.d],[[...up,0],[...up,b[2][1]],s.h]];let d='';
 E.forEach(([p,q,mm],i)=>{let a=spot(p),c=spot(q);if(a[0]>c[0])[a,c]=[c,a];const l=Math.hypot(c[0]-a[0],c[1]-a[1]),t=words[i];if(l<46){t.style.opacity=0;return}
  const u=[(c[0]-a[0])/l,(c[1]-a[1])/l];let n=[-u[1],u[0]];const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];if((m[0]-mid[0])*n[0]+(m[1]-mid[1])*n[1]<0)n=[-n[0],-n[1]];if(i===2)n=[-1,0];
  const o=view.W<620?16:24,A=[a[0]+n[0]*o,a[1]+n[1]*o],C=[c[0]+n[0]*o,c[1]+n[1]*o],x=[(u[0]+n[0])*4.2,(u[1]+n[1])*4.2];
  d+=`M${A}L${C}`;for(const[e,g]of[[a,A],[c,C]])d+=`M${e[0]+n[0]*5} ${e[1]+n[1]*5}L${g[0]+n[0]*5} ${g[1]+n[1]*5}M${g[0]-x[0]} ${g[1]-x[1]}l${2*x[0]} ${2*x[1]}`;
  let r=Math.atan2(u[1],u[0])*57.29578;if(i===2)r=-90;if(r>90.1)r-=180;if(r<-90.1)r+=180;const down=i===2||n[1]<0?-9:22;t.textContent=cm(mm)+' cm';t.style.opacity=1;t.setAttribute('transform',`translate(${(A[0]+C[0])/2} ${(A[1]+C[1])/2}) rotate(${r}) translate(0 ${down})`)});
 path.setAttribute('d',d)};

/* ---- where a piece can go: on top of a column, or at either end */
const spots=$('.spots'),plus=[];
const spare=n=>{while(plus.length<n){const b=document.createElement('button');b.type='button';b.className='plus';spots.append(b);b.onclick=()=>b.go();plus.push(b)}return plus};
const place=()=>{const L=[],f=sel&&find(sel),tight=G*view.z*Math.abs(R[0])<50;
 cols.forEach((c,i)=>{if(c.m.length<HIGH&&(!tight||(f?f.i===i:i===0)))L.push([[i*G+190,170,c.m.length*G+59.5],[0,-34],'Add a piece on top of column '+(i+1),()=>add(i)])});
 if(cols.length<WIDE){const s=R[0]>=0?1:-1;L.push([[0,170,190],[(view.W<620?12:-46)*s,0],'Add a piece on the left',()=>add(-1)],[[cols.length*G+95,170,190],[34*s,0],'Add a piece on the right',()=>add(cols.length)])}
 spare(L.length).forEach((b,i)=>{const l=L[i];b.hidden=!l;if(!l)return;const[x,y]=spot(l[0]);b.style.transform=`translate(${Math.min(view.W-24,Math.max(24,x+l[1][0]))}px,${Math.max(24,y+l[1][1])}px)`;if(b.ariaLabel!==l[2])b.ariaLabel=l[2];b.go=l[3]})};

/* ---- changes */
const change=(f,keep)=>{past.push(JSON.stringify([cols,sel]));if(past.length>60)past.shift();f();tell();sync()};
const add=i=>change(()=>{const p={id:++ids,t:last};if(i<0||i>=cols.length){const c={id:++ids,m:[p],c:cols.at(i<0?0:-1).c};i<0?cols.unshift(c):cols.push(c);if(i<0)for(const q of parts.values()){q.at[0]+=G}}else cols[i].m.push(p);sel=p.id});
const use=s=>change(()=>{const old=cols;cols=read(s);cols.forEach((c,i)=>{const o=old[i];if(!o)return;c.id=o.id;c.m.forEach((p,r)=>{const q=o.m[r];if(q?.t===p.t)p.id=q.id})});sel=null});
const pickOne=id=>{sel=id;if(id)last=find(id).p.t;tell();wake()};
const who=$('.who_'),all=$('.all'),less=$('.less'),undo=$('.undo'),chips=$('.start'),list=$('.list'),want=$('.want'),tops=$('.top');
for(const n in START){const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=n;b.onclick=()=>code()!==START[n]&&use(START[n]);chips.append(b)}
const tell=()=>{const f=sel&&find(sel);if(!f)sel=null;const every=cols.flatMap(c=>c.m),n=every.length,c=code(),[a,b]=say();
 who.textContent=f?(n===1?'This piece':`Piece ${every.findIndex(p=>p.id===sel)+1} of ${n}`):n===1?'One piece':`All ${n} pieces`;all.hidden=!f||n===1;less.hidden=!f;less.disabled=n===1;undo.disabled=!past.length;
 const t=f?[f.p.t]:every.map(p=>p.t),k=f?[f.c.c]:cols.map(c=>c.c),under=f&&f.r<f.c.m.length-1;tops.disabled=!!under;tops.querySelector('legend').textContent=under?'On top: another piece':'On top';
 for(const r of document.querySelectorAll('[name=t]'))r.checked=t.every(x=>x===r.value);for(const r of document.querySelectorAll('[name=c]'))r.checked=!under&&k.every(x=>x===r.value);
 [...chips.children].forEach(q=>q.classList.toggle('on',START[q.textContent]===c));
 $('.count').textContent=a;$('.dims').textContent=b;$('.wall').hidden=!cols.some(c=>c.m.length>3);cvs.setAttribute('aria-label',`Drawing of your Morpho: ${a}, ${b}`);
 want.href=`index.html?morpho=${c}#talk`;try{history.replaceState(null,'','#'+c)}catch{}
 list.replaceChildren(...every.map((p,i)=>{const o=document.createElement('button'),g=find(p.id);o.type='button';o.textContent=`Piece ${i+1}, column ${g.i+1}, level ${g.r+1}, ${p.t==='a'?'Vista':'Vault'}`;o.onclick=()=>pickOne(p.id);return o}))};
all.onclick=()=>pickOne(null);
for(const r of document.querySelectorAll('[name=t]'))r.onchange=()=>change(()=>{last=r.value;for(const c of cols)for(const p of c.m)if(!sel||p.id===sel)p.t=r.value});
for(const r of document.querySelectorAll('[name=c]'))r.onchange=()=>change(()=>{const f=sel&&find(sel);for(const c of cols)if(!f||c===f.c)c.c=r.value});
less.onclick=()=>change(()=>{const f=find(sel);f.c.m.splice(f.r,1);if(!f.c.m.length)cols.splice(f.i,1);sel=null});
undo.onclick=()=>{if(past.length){[cols,sel]=JSON.parse(past.pop());tell();sync()}};
$('.copy').onclick=async e=>{const b=e.currentTarget,u=location.origin.startsWith('http')&&!/claude/.test(location.host)?location.origin+location.pathname.replace(/\.html$/,'')+'#'+code():'https://bijutsow.com/configure#'+code();try{await navigator.clipboard.writeText(u);b.textContent='Link copied'}catch{b.textContent=u}setTimeout(()=>b.textContent='Copy the link to this Morpho',2600)};

/* ---- turning it, and touching a piece */
let grab=null,spin=0;
const turn=dt=>{if(grab||!spin)return false;yaw+=spin*dt;spin*=Math.exp(-dt*5);if(Math.abs(spin)<.02)spin=0;look();return true};
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button')||!ready)return;grab={x:e.clientX,y:e.clientY,yaw,pitch,far:0,t:e.timeStamp,v:0,lx:e.clientX};spin=0;stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',e=>{if(!grab)return;const x=e.clientX-grab.x,y=e.clientY-grab.y;grab.far=Math.max(grab.far,Math.hypot(x,y));if(grab.far<6)return;stage.classList.add('used');
 const dt=Math.max(1,e.timeStamp-grab.t)/1000;grab.v=mix(grab.v,-(e.clientX-grab.lx)*.007/dt,.4);grab.t=e.timeStamp;grab.lx=e.clientX;yaw=grab.yaw-x*.007;pitch=Math.min(1.35,Math.max(.03,grab.pitch+y*.006));look();wake()});
const drop=e=>{if(!grab)return;const g=grab;grab=null;if(e.type==='pointerup'&&g.far<6)hit(e);else if(!still&&e.timeStamp-g.t<60)spin=Math.max(-5,Math.min(5,g.v));wake()};
stage.addEventListener('pointerup',drop);stage.addEventListener('pointercancel',drop);
const hit=e=>{const r=stage.getBoundingClientRect(),u=(e.clientX-r.left-view.W/2)/view.z+view.mx,v=(view.H/2-(e.clientY-r.top))/view.z+view.my,o=[0,1,2].map(i=>R[i]*u+U[i]*v+D[i]*DEEP);let best=1e9,id=null;
 cols.forEach((c,i)=>c.m.forEach((p,r)=>{const b=[[i*G,i*G+(i===cols.length-1?440:G)],[-20,360],[r*G,r*G+(r===c.m.length-1?440:G)]];let a=-1e9,z=1e9;for(let k=0;k<3;k++){const d=-D[k];if(Math.abs(d)<1e-6){if(o[k]<b[k][0]||o[k]>b[k][1])return;continue}const s=(b[k][0]-o[k])/d,t=(b[k][1]-o[k])/d;a=Math.max(a,Math.min(s,t));z=Math.min(z,Math.max(s,t))}if(a<z&&a<best){best=a;id=p.id}}));
 stage.classList.add('used');pickOne(id===sel?null:id)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&sel)pickOne(null);if((e.key==='z'||e.key==='Z')&&(e.ctrlKey||e.metaKey)){e.preventDefault();undo.click()}});
const open_=()=>{const h=decodeURIComponent(location.hash.slice(1));return FORM.test(h)?h:null};
addEventListener('hashchange',()=>{const h=open_();if(h&&h!==code())use(h)});
cols=read(open_()||START.Stool);last=cols[0].m[0].t==='a'?'b':'a';tell();new ResizeObserver(wake).observe(stage);
if(!gl)$('.hint').textContent='This browser cannot show the drawing, but the choices work.';
else fetch('morpho3d.json').then(r=>r.json()).then(j=>{setup(j);sync()}).catch(e=>{console.warn(e);$('.hint').textContent='The drawing did not load. Reload the page to try again.'});
