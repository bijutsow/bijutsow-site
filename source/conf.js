import * as T from 'three';import{GLTFLoader}from'three/addons/loaders/GLTFLoader.js';import{RoomEnvironment}from'three/addons/environments/RoomEnvironment.js';
/* The configurator. A Morpho is a row of columns; a column is its pieces from the floor up and what lies on top.
   Written down: "b2a.k-a.c3" is two columns, a Vault in the third cork with a Vista on it under a cork top, then a Vista with a cushion in the fourth fabric. */
const $=q=>document.querySelector(q),G=380,HIGH=5,WIDE=10,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const STOOL='a.c';
const FORM=/^([ab]\d{0,2}){1,5}\.[ck]\d{0,2}(-([ab]\d{0,2}){1,5}\.[ck]\d{0,2}){0,9}$/;
/* one cork and six cottons for now. A second cork added here brings its swatches back; the first of each needs no number in the link */
const CORK=['Natural'],
 COTTON=[['Ecru','#e9dfcc'],['Ochre','#cf9433'],['Terracotta','#b04f33'],['Moss','#5b6843'],['Ocean','#32556f'],['Charcoal','#35332f']],slug=n=>n.toLowerCase().replace(' ','-');
let ids=0,cols=[],sel=null,past=[],last='b';
const code=()=>cols.map(c=>c.m.map(p=>p.t+(p.k||'')).join('')+'.'+c.c+(c.f||'')).join('-');
const read=s=>s.split('-').map(q=>{const[m,c]=q.split('.');return{m:m.match(/[ab]\d*/g).map(q=>({id:++ids,t:q[0],k:(+q.slice(1)||0)%CORK.length})),c:c[0],f:(+c.slice(1)||0)%(c[0]==='k'?CORK.length:COTTON.length),id:++ids}});
const find=id=>{for(const[i,c]of cols.entries()){const r=c.m.findIndex(p=>p.id===id);if(r>=0)return{i,r,c,p:c.m[r]}}return null};
const cm=x=>String(Math.round(x/5)/2);
const span=()=>({w:475.4+G*(cols.length-1),d:380,h:G*Math.max(...cols.map(c=>c.m.length))+59.5});
const say=()=>{const s=span(),n=cols.reduce((a,c)=>a+c.m.length,0);return[n+(n===1?' Morpho':' Morphos'),`${cm(s.w)} cm wide, ${cm(s.d)} cm deep, ${cm(s.h)} cm high`]};

/* ---- the scene: his own CAD as morpho.glb, lit like a studio, over the squared paper of the page */
const stage=$('.stage'),cvs=stage.querySelector('canvas');let gl=null;try{gl=new T.WebGLRenderer({canvas:cvs,antialias:true,alpha:true,powerPreference:'high-performance'})}catch{}
let yaw=.5934,pitch=.3665,R,U,D,ready=false;const HOME=[.5934,.3665];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mix=(a,b,k)=>a+(b-a)*k;
const look=()=>{const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);R=[cy,sy,0];U=[-sp*sy,sp*cy,cp];D=[sy*cp,-cy*cp,sp]};look();
const world=new T.Scene,cam=new T.PerspectiveCamera(20,1,.1,200),sun=new T.DirectionalLight('#fff0dc',2.15),rim=new T.DirectionalLight('#dfe9ff',.7),floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.62}));cam.matrixAutoUpdate=false;floor.receiveShadow=true;world.add(floor,sun,sun.target,rim,rim.target);
const mm=.001,shape={},tex={},got={};let loader;
const picture=(f,colour)=>tex[f]??=loader.loadAsync('cork/'+f+'.webp').then(t=>{t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=8;if(colour)t.colorSpace=T.SRGBColorSpace;return got[f]=t});
/* one picture, laid a little differently on every piece; the piece shows itself in a plain colour until the picture is there */
const lay=(m,slot,f,x,y,seed,tile)=>{const put=b=>{const t=b.clone();if(tile)t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/x,1/y);if(!tile)t.offset.set((seed*.37)%1,(seed*.61)%1);m[slot]=t;if(slot==='map')m.color.set('#fff'),m.userData.c&&(m.userData.c.set('#fff'),m.color.multiplyScalar(m.userData.dim??1));m.needsUpdate=true};if(got[f])put(got[f]);else picture(f,slot==='map').then(b=>{put(b);wake()}).catch(()=>{});return m};
const paint={
 /* PETG: smooth, printed one millimetre at a time along the depth. The joints are drawn by the shader, so they stay fine up close and melt away, without a moiré, once they are smaller than the screen can show */
 petg:()=>{const m=new T.MeshStandardMaterial({color:'#f1ede5',roughness:.38,vertexColors:true});m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float deep_;varying vec3 along_;').replace('#include <begin_vertex>','#include <begin_vertex>\ndeep_=position.y*1000.;along_=normalize(normalMatrix*vec3(0.,1.,0.));');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float deep_;varying vec3 along_;').replace('#include <color_fragment>','#include <color_fragment>\nfloat bead_=deep_*6.28318,seen_=1.-smoothstep(.24,.46,fwidth(deep_));diffuseColor.rgb*=1.-.09*seen_*pow(.5+.5*cos(bead_),2.);').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(abs(dot(normal,along_))<.7)normal=normalize(normal+along_*-sin(bead_)*.13*seen_);')};return m},
 cork:(i,seed)=>{const m=new T.MeshStandardMaterial({color:'#b98a55',roughness:.86,vertexColors:true});m.normalScale.set(.4,.4);lay(m,'map','sheet-'+slug(CORK[i]),.52,.52,seed);return lay(m,'normalMap','cork-normal',.4,.4,seed)},
 cover:(i,seed)=>{const m=new T.MeshStandardMaterial({color:COTTON[i][1],roughness:.95,vertexColors:true});m.normalScale.set(.8,.8);return lay(m,'normalMap','weave-normal',.036,.036,0,true)}};
const setup=async()=>{gl.toneMapping=T.NeutralToneMapping;gl.toneMappingExposure=.98;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.setClearColor(0,0);loader=new T.TextureLoader;
 const p=new T.PMREMGenerator(gl);world.environment=p.fromScene(new RoomEnvironment,.03).texture;world.environmentRotation.set(Math.PI/2,0,0);world.environmentIntensity=.42;
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.0025;sun.shadow.radius=5;
 const pics=Promise.all([picture('sheet-natural',true),picture('cork-normal'),picture('weave-normal')]).catch(()=>{});
 const glb=await model();progress(.86);
 const g=await new GLTFLoader().parseAsync(glb,'');
 g.scene.traverse(o=>{if(!o.isMesh)return;const q=o.geometry,c=q.attributes.color,n=o.material.name;                   /* the baked shade, softened: light also comes round corners */
  if(c&&!c.soft){c.soft=true;const a=new Float32Array(c.count*3);for(let i=0;i<c.count;i++){const v=c.getX(i),s=.1+.9*Math.min(1,v*1.3)**.95;a[i*3]=a[i*3+1]=a[i*3+2]=s}const b=new T.BufferAttribute(a,3);b.soft=true;q.setAttribute('color',b)}
  shape[n]=q});await pics;await warm();ready=true};
/* the model travels packed inside a text file, which every host hands out; a browser that cannot unpack it takes the plain one */
const model=async()=>{if(!window.DecompressionStream)return(await fetch('morpho.glb')).arrayBuffer();const r=await fetch('model.json');if(!r.ok)throw Error('model '+r.status);const q=r.body.getReader(),d=new TextDecoder;let n=0,t='';for(;;){const{done,value}=await q.read();if(done)break;n+=value.length;t+=d.decode(value,{stream:true});progress(.06+.78*Math.min(1,n/MODEL_BYTES))}
 const s=atob(JSON.parse(t).gz),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const veil=$('.load'),progress=k=>veil.style.setProperty('--k',k);
/* every kind of piece is painted once behind the veil, so that later nothing has to be prepared while it moves */
const warm=async()=>{const w=[{mod:{t:'a',k:0}},{mod:{t:'b',k:0}},{cover:'c',col:{f:0}},{cover:'k',col:{f:0}}].map((p,i)=>{p.seed=i;dress(p,'warm');p.g.position.x=i*.4;return p});for(const t of Object.values(got))gl.initTexture(t);
 progress(.94);view=aim();set(view);await gl.compileAsync(world,cam).catch(()=>{});shoot(false);for(const p of w)world.remove(p.g);warm.keep=w};
const PARTS={a:['all_vista_body','face_vista_front','side_vista_front','face_vista_back','side_vista_back'],b:['all_vault_body','face_vault_front','side_vault_front','face_vault_back','side_vault_back','all_vault_drawer']};
/* the body of a piece: built when it is first seen, repainted when its choice changes */
const dress=(p,want)=>{if(p.g&&p.look===want)return;if(p.g){world.remove(p.g);p.g.traverse(o=>o.material?.dispose())}p.look=want;p.g=new T.Group;const s=p.seed;
 const add=(n,m)=>{const o=new T.Mesh(shape[n],m);o.castShadow=o.receiveShadow=true;p.g.add(o)};
 if(p.mod){const body=paint.petg(),face=paint.cork(p.mod.k,s),edge=paint.cork(0,s+3);for(const n of PARTS[p.mod.t])add(n,n.includes('body')?body:n.startsWith('face')?face:edge)}
 else add('all_pillow',p.cover==='k'?paint.cork(p.col.f,s+5):paint.cover(p.col.f,s));world.add(p.g);p.dim=0};
const shade=(p,dim)=>{if(p.dim===dim)return;p.dim=dim;p.g.traverse(o=>{if(!o.material)return;const m=o.material;m.userData.c??=m.color.clone();m.userData.dim=dim;m.color.copy(m.userData.c).multiplyScalar(dim);m.envMapIntensity=dim})};
/* ---- the pieces move the only way they can: along the depth */
const parts=new Map;let view=null,run=0,then=0;
let born=false;                                  /* what is there on arrival simply stands there */
const sync=()=>{const want=new Map;let late=0;                   /* a cushion arrives on its own Morpho, not after it */
 cols.forEach((c,i)=>{c.m.forEach((p,r)=>want.set('m'+p.id,{mod:p,to:[i*G,0,r*G]}));want.set(`c${c.id}${c.c}${c.m.length}`,{cover:c.c,col:c,id:c.id,to:[i*G,0,(c.m.length-1)*G],top:c.m.at(-1)})});
 for(const[k,p]of parts)if(!want.has(k)){p.out??=0;p.in=null}
 for(const[k,w]of want){let p=parts.get(k);if(p){p.to=w.to;p.mod=w.mod;p.col=w.col;p.top=w.top;p.out=null;p.in??=1;continue}
  parts.set(k,{to:w.to,at:[w.to[0],0,w.to[2]],mod:w.mod,cover:w.cover,col:w.col,top:w.top,seed:w.mod?.id??w.id+50,in:still||!born?1:w.mod?-(late+=.03):parts.get('m'+w.top.id)?.in<1?parts.get('m'+w.top.id).in:-.12})}
 wake()};
const away=()=>{const b=view||{z:.4,W:1200,H:800,far:6000};return Math.min(b.far*.6,(b.W+b.H)/b.z*.7+700)};
const box=()=>{const s=span();return[[0,s.w],[-20,360],[0,s.h]]};
const corners=b=>[0,1,2,3,4,5,6,7].map(i=>[b[0][i&1],b[1][i>>1&1],b[2][i>>2]]);
const FAR=13;let near=1,pan=[0,0];                     /* what the eye asked for: how close, and shifted by how much */
const aim=()=>{const W=stage.clientWidth,H=stage.clientHeight,small=W<620,s=span(),px=small?54:120,top=small?100:130,low=small?74:110,f=3*Math.max(W,H*1.2),c=[s.w/2,170,s.h/2];
 /* how far the eye has to stand for the whole to fit between the margins, from any side */
 let far=f/(small?.4:.78);const l=Math.hypot(s.w,s.d)/2;far=Math.max(far,l*2*f/(W-2*px)+l,(s.h*.93+l*.7)*f/(H-top-low)+l);for(const q of corners(box())){const v=q.map((a,i)=>a-c[i]);far=Math.max(far,Math.abs(dot(v,R))*2*f/(W-2*px)+dot(v,D),Math.abs(dot(v,U))*2*f/(H-top-low)+dot(v,D))}
 return{W,H,f,far,cx:c[0],cz:c[2],drop:(top-low)/2,near,px:pan[0],py:pan[1]}};
const set=v=>{v.z=v.f/v.far*v.near};
const zoom=(f,x,y)=>{const a=aim(),n=Math.min(FAR,Math.max(1,near*f));f=n/near;x??=a.W/2;y??=a.H/2+a.drop;const o=[x-a.W/2,y-a.H/2-a.drop];pan=pan.map((p,i)=>o[i]-(o[i]-p)*f);near=n;hold();wake()};
const hold=()=>{const W=stage.clientWidth,H=stage.clientHeight;pan=[W,H].map((l,i)=>{const m=(near-1)*l*.5;return Math.min(m,Math.max(-m,pan[i]))});ends()};
const [closer,wider]=document.querySelectorAll('.zoom button'),ends=()=>{closer.disabled=near>=FAR;wider.disabled=near<=1};
closer.onclick=()=>zoom(1.5);wider.onclick=()=>zoom(1/1.5);ends();
const spot=p=>{const q=[p[0]-view.cx,p[1]-170,p[2]-view.cz],k=view.f*view.near/(view.far-dot(q,D));return[view.W/2+view.px+dot(q,R)*k,view.H/2+view.drop+view.py-dot(q,U)*k]};
const shoot=busy=>{const{W,H,f,far,cx,cz,drop,near,px,py}=view,dpr=Math.min(devicePixelRatio||1,2);if(size!==W+'x'+H+'x'+dpr){size=W+'x'+H+'x'+dpr;gl.setPixelRatio(dpr);gl.setSize(W,H,false)}
 const e=[cx+D[0]*far,170+D[1]*far,cz+D[2]*far];cam.matrix.set(R[0],U[0],D[0],e[0]*mm,R[1],U[1],D[1],e[1]*mm,R[2],U[2],D[2],e[2]*mm,0,0,0,1);cam.matrixWorldNeedsUpdate=true;
 cam.near=Math.max(.05,(far-6000)*mm);cam.far=(far+9000)*mm;cam.fov=2*Math.atan(H/2/(f*near))*57.29578;cam.aspect=W/H;cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]=-2*px/W;cam.projectionMatrix.elements[9]=2*(drop+py)/H;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 const s=span(),r=Math.hypot(s.w,s.d,s.h)*mm*.62+.25,c=[cx*mm,.17,cz*mm],a=yaw*.55;                                /* the lamp goes half way round with the eye, so no side is left in the dark */
 sun.target.position.set(...c);sun.position.set(c[0]+(Math.sin(a)*1.1-Math.cos(a)*1.15)*r*2,c[1]+(-Math.cos(a)*1.1-Math.sin(a)*1.15)*r*2,c[2]+r*3.1);rim.target.position.set(...c);rim.position.set(c[0]+Math.cos(a)*r*3,c[1]+Math.sin(a)*r*3,c[2]+r*1.2);
 const k=sun.shadow.camera;if(k.right!==r){k.left=k.bottom=-r;k.right=k.top=r;k.near=.1;k.far=r*9;k.updateProjectionMatrix()}gl.render(world,cam)};let size='';
const ease=k=>1-(1-k)**3;
const loop=now=>{
 const raw=(now-then)/1000,dt=Math.min(Math.max(0,raw),.05);then=now;let busy=turn(dt);const a=aim();
 if(!view||still||view.W!==a.W||view.H!==a.H)view=a;else{const k=1-Math.exp(-dt*7),q=1-Math.exp(-dt*14);view.f=a.f;view.drop=a.drop;for(const n of['far','cx','cz','near','px','py']){const e=a[n]-view[n];if(Math.abs(e)>(n==='near'?.0004:n==='far'?2:.3)){view[n]+=e*(n==='near'||n[0]==='p'?q:k);busy=true}else view[n]=a[n]}}
 set(view);run++;
 const far=away();
 for(const[k,p]of parts){
  for(const i of[0,2]){const e=p.to[i]-p.at[i];if(Math.abs(e)>.3&&!still){p.at[i]+=e*(1-Math.exp(-dt*11));busy=true}else p.at[i]=p.to[i]}
  let y=0;if(p.out!=null){p.out+=dt/.3;if(p.out>=1||still){if(p.g)world.remove(p.g);parts.delete(k);continue}y=-far*p.out**2.2;busy=true}
  else if(p.in<1){p.in=Math.min(1,p.in+dt/.46);y=-far*(1-ease(Math.max(0,p.in)));busy=true;if(p.in<=0){if(p.g)p.g.visible=false;continue}}
  dress(p,p.mod?p.mod.t+p.mod.k:p.cover+p.col.f);p.g.visible=true;p.g.position.set(p.at[0]*mm,y*mm,p.at[2]*mm);shade(p,sel&&(p.mod?p.mod.id!==sel:p.top?.id!==sel)?.38:1)}
 shoot(busy);if(!moving){measure();place()}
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
 cols.forEach((c,i)=>{if(c.m.length<HIGH&&(!tight||(f?f.i===i:i===0)))L.push([[i*G+190,170,c.m.length*G+59.5],[0,-34],'Add a Morpho on top of column '+(i+1),()=>add(i)])});
 if(cols.length<WIDE){const s=R[0]>=0?1:-1;L.push([[0,170,190],[(view.W<620?12:-46)*s,0],'Add a Morpho on the left',()=>add(-1)],[[cols.length*G+95,170,190],[34*s,0],'Add a Morpho on the right',()=>add(cols.length)])}
 spare(L.length).forEach((b,i)=>{const l=L[i];b.hidden=!l;if(!l)return;const[x,y]=spot(l[0]);if(view.near>1.05&&(x<20||y<20||x>view.W-20||y>view.H-20)){b.hidden=true;return}b.style.transform=`translate(${Math.min(view.W-24,Math.max(24,x+l[1][0]))}px,${Math.max(24,y+l[1][1])}px)`;if(b.ariaLabel!==l[2])b.ariaLabel=l[2];b.go=l[3]})};

/* ---- changes */
const change=(f,keep)=>{past.push(JSON.stringify([cols,sel]));if(past.length>60)past.shift();f();tell();sync()};
const add=i=>change(()=>{const by=cols.at(i<0?0:Math.min(i,cols.length-1)),p={id:++ids,t:last,k:by.m.at(-1).k};if(i<0||i>=cols.length){const c={id:++ids,m:[p],c:by.c,f:by.f};i<0?cols.unshift(c):cols.push(c);if(i<0)for(const q of parts.values()){q.at[0]+=G}}else cols[i].m.push(p);sel=p.id});
const use=s=>change(()=>{const old=cols;cols=read(s);cols.forEach((c,i)=>{const o=old[i];if(!o)return;c.id=o.id;c.m.forEach((p,r)=>{const q=o.m[r];if(q?.t===p.t)p.id=q.id})});sel=null});
const pickOne=id=>{sel=id;if(id)last=find(id).p.t;tell();wake()};
const who=$('.who_'),all=$('.all'),less=$('.less'),undo=$('.undo'),list=$('.list'),want=$('.want'),tops=$('.top');
const MO='<b class="mo">Morpho</b>',covers=$('.cover_');
/* swatches: made once for each set, then only told which one is on. A set is a list of [name, background] */
const strip=(f,n)=>(q,i)=>[q,`url(cork/${f}.webp) ${n>1?i/(n-1)*100:0}% 0/${n*100}% 100%`],SETS={cork:CORK.map(strip('sheets',CORK.length)),cover:COTTON};
const paintbox=(q,set,name,on)=>{const b=$(q),r=b.querySelector('.dots');if(b.set!==set){b.set=set;r.replaceChildren(...set.map(([n,h],i)=>{const l=document.createElement('label'),o=document.createElement('input');l.style.background=h;l.title=n;o.type='radio';o.className='sr';o.name=q;o.value=i;o.ariaLabel=n;
  o.onchange=()=>change(()=>{const f=sel&&find(sel);for(const c of cols){if(q==='.cork_'){for(const p of c.m)if(!f||p===f.p)p.k=i}else if(!f||c===f.c)c.f=i}});l.append(o);return l}))}
 const one=on.every(x=>x===on[0])?on[0]:-1;[...r.querySelectorAll('input')].forEach((o,i)=>o.checked=i===one);b.querySelector('legend').textContent=name+': '+(one<0?'mixed':set[one][0])};
const tell=()=>{const f=sel&&find(sel);if(!f)sel=null;const every=cols.flatMap(c=>c.m),n=every.length,c=code(),[a,b]=say();
 who.innerHTML=f?(n===1?'This '+MO:`${MO} ${every.findIndex(p=>p.id===sel)+1} of ${n}`):n===1?'One '+MO:`All ${n} ${MO.replace('o<','os<')}`;all.hidden=!f||n===1;less.hidden=!f;less.disabled=n===1;undo.disabled=!past.length;
 const t=f?[f.p.t]:every.map(p=>p.t),k=f?[f.c.c]:cols.map(c=>c.c),under=f&&f.r<f.c.m.length-1;tops.disabled=!!under;tops.querySelector('legend').innerHTML=under?'On top: another '+MO:'On top';
 for(const r of document.querySelectorAll('[name=t]'))r.checked=t.every(x=>x===r.value);for(const r of document.querySelectorAll('[name=c]'))r.checked=!under&&k.every(x=>x===r.value);
 $('.count').innerHTML=a.replace(/Morphos?/,w=>`<b class="mo">${w}</b>`);
 $('.cork_').hidden=CORK.length<2;paintbox('.cork_',SETS.cork,'Cork',f?[f.p.k]:every.map(p=>p.k));const kind=k.every(x=>x===k[0])?k[0]:'';covers.hidden=!kind||!!under||kind==='k'&&CORK.length<2;if(kind)paintbox('.cover_',kind==='k'?SETS.cork:SETS.cover,kind==='k'?'Cork on top':'Fabric',f?[f.c.f]:cols.map(c=>c.f));$('.dims').textContent=b;$('.wall').hidden=!cols.some(c=>c.m.length>3);cvs.setAttribute('aria-label',`Drawing of your Morpho: ${a}, ${b}`);
 want.href=`index.html?morpho=${c}#talk`;try{history.replaceState(null,'','#'+c)}catch{}
 list.replaceChildren(...every.map((p,i)=>{const o=document.createElement('button'),g=find(p.id);o.type='button';o.textContent=`Morpho ${i+1}, column ${g.i+1}, level ${g.r+1}, ${p.t==='a'?'Vista':'Vault'}, ${CORK[p.k]} cork`;o.onclick=()=>pickOne(p.id);return o}))};
all.onclick=()=>pickOne(null);
for(const r of document.querySelectorAll('[name=t]'))r.onchange=()=>change(()=>{last=r.value;for(const c of cols)for(const p of c.m)if(!sel||p.id===sel)p.t=r.value});
for(const r of document.querySelectorAll('[name=c]'))r.onchange=()=>change(()=>{const f=sel&&find(sel);for(const c of cols)if((!f||c===f.c)&&c.c!==r.value){c.c=r.value;c.f=0}});
less.onclick=()=>change(()=>{const f=find(sel);f.c.m.splice(f.r,1);if(!f.c.m.length)cols.splice(f.i,1);sel=null});
undo.onclick=()=>{if(past.length){[cols,sel]=JSON.parse(past.pop());tell();sync()}};
$('.copy').onclick=async e=>{const b=e.currentTarget,u=location.origin.startsWith('http')&&!/claude/.test(location.host)?location.origin+location.pathname.replace(/\.html$/,'')+'#'+code():'https://bijutsow.com/configure#'+code();try{await navigator.clipboard.writeText(u);b.textContent='Link copied'}catch{b.textContent=u}setTimeout(()=>b.textContent='Copy the link',2600)};

/* ---- turning it, and touching a piece */
/* the hand sets where it should face; the piece follows a moment behind, always about its own middle */
let grab=null,spin=0,face_=[...HOME],moving=false;const hands=new Map;let two=null;
const turn=dt=>{if(!grab&&spin){face_[0]+=spin*dt;spin*=Math.exp(-dt*4);if(Math.abs(spin)<.03)spin=0}
 const e=[face_[0]-yaw,face_[1]-pitch],go=Math.abs(e[0])+Math.abs(e[1])>.0006;if(go){const k=still?1:1-Math.exp(-dt*22);yaw+=e[0]*k;pitch+=e[1]*k}else[yaw,pitch]=face_;look();
 const m=go&&(!!grab&&grab.far>6||Math.abs(spin)>.12||Math.abs(e[0])+Math.abs(e[1])>.02)||!!two||!!grab&&grab.far>6;if(m!==moving){moving=m;stage.classList.toggle('turning',m)}return go||!!spin};
const pinch=()=>{const[a,b]=[...hands.values()];return{l:Math.hypot(a[0]-b[0],a[1]-b[1]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}},here=e=>{const r=stage.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button')||!ready)return;hands.set(e.pointerId,here(e));stage.setPointerCapture(e.pointerId);spin=0;
 if(hands.size===2){grab=null;two=pinch();stage.classList.add('used');return}if(hands.size>2)return;
 grab={x:e.clientX,y:e.clientY,yaw:face_[0],pitch:face_[1],far:0,t:e.timeStamp,v:0,lx:e.clientX,ly:e.clientY,slide:e.button===2||e.button===1||e.shiftKey}});
stage.addEventListener('pointermove',e=>{if(!hands.has(e.pointerId))return;hands.set(e.pointerId,here(e));
 if(two){if(hands.size<2)return;const n=pinch();zoom(n.l/two.l,n.x,n.y);pan=[pan[0]+n.x-two.x,pan[1]+n.y-two.y];hold();two=n;wake();return}
 if(!grab)return;const x=e.clientX-grab.x,y=e.clientY-grab.y;if(grab.far<=6&&Math.hypot(x,y)>6){grab.x=e.clientX;grab.y=e.clientY;grab.far=7;stage.classList.add('used');return}if(grab.far<=6)return;
 if(grab.slide){pan=[pan[0]+e.clientX-grab.lx,pan[1]+e.clientY-grab.ly];hold()}
 else{const dt=Math.max(1,e.timeStamp-grab.t)/1000;grab.v=mix(grab.v,-(e.clientX-grab.lx)*.007/dt,.35);face_=[grab.yaw-x*.007,Math.min(1.35,Math.max(.03,grab.pitch+y*.006))]}
 grab.t=e.timeStamp;grab.lx=e.clientX;grab.ly=e.clientY;wake()});
const drop=e=>{if(!hands.delete(e.pointerId))return;if(two){if(!hands.size)two=null;wake();return}if(!grab)return;const g=grab;grab=null;if(e.type==='pointerup'&&g.far<=6){if(!g.slide)hit(e)}else if(!still&&!g.slide&&e.timeStamp-g.t<60)spin=Math.max(-4,Math.min(4,g.v));wake()};
stage.addEventListener('pointerup',drop);stage.addEventListener('pointercancel',drop);stage.addEventListener('contextmenu',e=>e.preventDefault());
/* the wheel comes closer, towards the pointer; where the page itself scrolls it only does so with a pinch on the trackpad */
stage.addEventListener('wheel',e=>{if(!e.ctrlKey&&innerWidth<1000)return;e.preventDefault();stage.classList.add('used');zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:e.deltaMode?.05:.0016)),...here(e))},{passive:false});
$('.hint').innerHTML=matchMedia('(pointer:coarse)').matches?'Drag to turn, pinch to zoom, tap a <b class="mo">Morpho</b> to change it.':'Drag to turn, scroll to zoom, click a <b class="mo">Morpho</b> to change it.';
const hit=e=>{const r=stage.getBoundingClientRect(),k=view.f*view.near,x=(e.clientX-r.left-view.W/2-view.px)/k,y=-(e.clientY-r.top-view.H/2-view.drop-view.py)/k,o=[view.cx+D[0]*view.far,170+D[1]*view.far,view.cz+D[2]*view.far],w=[0,1,2].map(i=>R[i]*x+U[i]*y-D[i]);let best=1e9,id=null;
 cols.forEach((c,i)=>c.m.forEach((p,r)=>{const b=[[i*G,i*G+(i===cols.length-1?440:G)],[-20,360],[r*G,r*G+(r===c.m.length-1?440:G)]];let a=-1e9,z=1e9;for(let k=0;k<3;k++){const d=w[k];if(Math.abs(d)<1e-6){if(o[k]<b[k][0]||o[k]>b[k][1])return;continue}const s=(b[k][0]-o[k])/d,t=(b[k][1]-o[k])/d;a=Math.max(a,Math.min(s,t));z=Math.min(z,Math.max(s,t))}if(a<z&&a<best){best=a;id=p.id}}));
 stage.classList.add('used');pickOne(id===sel?null:id)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&sel)pickOne(null);if((e.key==='z'||e.key==='Z')&&(e.ctrlKey||e.metaKey)){e.preventDefault();undo.click()}});
const open_=()=>{const h=decodeURIComponent(location.hash.slice(1));return FORM.test(h)?h:null};
addEventListener('hashchange',()=>{const h=open_();if(h&&h!==code())use(h)});
cols=read(open_()||STOOL);last=cols[0].m[0].t==='a'?'b':'a';tell();new ResizeObserver(wake).observe(stage);
if(!gl)veil.classList.add('gone'),$('.hint').textContent='This browser cannot show the model, but the choices work.';
else setup().then(()=>{sync();born=true;progress(1);requestAnimationFrame(()=>requestAnimationFrame(()=>veil.classList.add('gone')))}).catch(e=>{console.warn(e);veil.classList.add('gone');$('.hint').textContent='The model did not load. Reload the page to try again.'});
