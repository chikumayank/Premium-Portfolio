/* ---------- HOME: 3D photo universe ---------- */
const G={ok:!!window.THREE,N:0,prog:0,list:[],F:[],cur:[],t0:0};
(function init3d(){
  if(!G.ok)return;
  try{G.R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){G.ok=false;return}
  G.R.setPixelRatio(Math.min(2,devicePixelRatio));G.scene=new THREE.Scene();G.cam=new THREE.PerspectiveCamera(45,1,.1,300);G.root=new THREE.Group();G.scene.add(G.root);
  G.atlas=document.createElement('canvas');G.px=matchMedia('(pointer:coarse)').matches?2048:4096;G.atlas.width=G.atlas.height=G.px;G.tex=new THREE.CanvasTexture(G.atlas);G.tex.minFilter=THREE.LinearMipmapLinearFilter;G.tex.anisotropy=4;
  G.dummy=new THREE.Object3D();G.ray=new THREE.Raycaster();G.mouse=new THREE.Vector2(-9,-9);G.q=new THREE.Quaternion();G.v=new THREE.Vector3();
  addEventListener('resize',size3d);size3d();
})();
function size3d(){if(!G.ok)return;const w=document.documentElement.clientWidth,h=innerHeight;G.R.setSize(w,h,false);G.cam.aspect=w/h;G.cam.updateProjectionMatrix();const port=G.cam.aspect<.9;G.camZ=port?30:22;G.cam.position.set(0,0,G.camZ);if(G.mesh)G.mesh.material.uniforms.cz.value=G.camZ;const vh=2*G.camZ*Math.tan(22.5*Math.PI/180),vw=vh*G.cam.aspect;G.fit=port?Math.min(1,vw/21):Math.min(1.12,vw*.56/21);G.lift=port?vh*.12:0;G.side=port?0:vw*.2}
function build3d(){
  if(!G.ok)return;const L=live();let list=L;if(L.length>256)list=[...L].sort((a,b)=>b.score-a.score).slice(0,256).sort((a,b)=>a.t-b.t);
  G.list=list;const N=G.N=list.length;if(G.mesh){G.root.remove(G.mesh);G.mesh.geometry.dispose()}
  if(!N)return;
  const n=Math.ceil(Math.sqrt(N)),px=G.px,cell=px/n,ax=G.atlas.getContext('2d');ax.clearRect(0,0,px,px);
  let pending=N;const done=()=>{if(--pending<=0)G.tex.needsUpdate=true};
  list.forEach((p,i)=>{const im=new Image();im.onload=()=>{ax.drawImage(im,(i%n)*cell+2,((i/n)|0)*cell+2,cell-4,cell-4);done()};im.onerror=done;im.src=p.url});
  const geo=new THREE.PlaneGeometry(1,1),off=new Float32Array(N*2),ar=new Float32Array(N),idx=new Float32Array(N);
  list.forEach((p,i)=>{off[i*2]=(i%n)/n;off[i*2+1]=1-(((i/n)|0)+1)/n;ar[i]=clamp(p.iw/p.ih,.6,1.6);idx[i]=i});
  geo.setAttribute('aOff',new THREE.InstancedBufferAttribute(off,2));geo.setAttribute('aAr',new THREE.InstancedBufferAttribute(ar,1));geo.setAttribute('aIdx',new THREE.InstancedBufferAttribute(idx,1));
  const mat=new THREE.ShaderMaterial({uniforms:{map:{value:G.tex},hov:{value:-1},cz:{value:G.camZ||22},cell:{value:new THREE.Vector2(cell,px)}},side:THREE.DoubleSide,transparent:true,
   vertexShader:`attribute vec2 aOff;attribute float aAr;attribute float aIdx;varying vec2 vUv;varying vec2 vB;varying float vD;varying float vAr;varying float vH;uniform float hov;uniform vec2 cell;
    void main(){vB=uv;vAr=aAr;vUv=aOff+(uv*(cell.x-4.)+2.)/cell.y;vH=abs(aIdx-hov)<.5?1.:0.;vec3 p=position;p.x*=aAr;vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D map;varying vec2 vUv;varying vec2 vB;varying float vD;varying float vAr;varying float vH;uniform float cz;
    void main(){vec2 sz=vec2(vAr,1.);vec2 q=abs((vB-.5)*sz)-(sz*.5-.04);float d=length(max(q,0.))-.04;float aa=max(fwidth(d),.002);float a=1.-smoothstep(-aa,aa,d);if(a<.02)discard;vec3 c=texture2D(map,vUv).rgb;if(!gl_FrontFacing)c*=.45;
    c*=mix(1.,.22,clamp((vD-cz+4.)/16.,0.,1.)*(1.-vH));gl_FragColor=vec4(c+vH*.05,a);}`,extensions:{derivatives:true}});
  G.mesh=new THREE.InstancedMesh(geo,mat,N);G.mesh.frustumCulled=false;G.root.add(G.mesh);
  forms3d();
}
function forms3d(){
  const L=G.list,N=G.N,r=rng(7);const D=G.dummy;
  const mk=(x,y,z,s,look)=>{D.position.set(x,y,z);D.rotation.set(0,0,0);if(look)D.lookAt(look);return{p:D.position.clone(),q:D.quaternion.clone(),s}};
  const sizeK=clamp(Math.sqrt(170/Math.max(N,30)),.6,1.75);
  // 0 cosmos
  G.F[0]=L.map((p,i)=>{const arm=i%3,rr=1.2+Math.pow(r(),.7)*12,a=rr*.38+arm*2.094+r()*.6;const o=mk(Math.cos(a)*rr,Math.sin(a)*rr*.62,(r()-.5)*10,(.9+r()*.5)*sizeK);D.rotation.set((r()-.5)*.8,(r()-.5)*.8,(r()-.5)*.6);o.q=D.quaternion.clone();return o});
  // 1 mood columns
  const by=MOODS.map(()=>[]);L.forEach((p,i)=>by[MI[p.mood]].push(i));
  // desktop: one band across the screen. phone: three groups to a row
  const port=innerWidth<innerHeight*.9,cell=.62,gap=.8,cols=by.map(a=>a.length?Math.max(1,Math.ceil(Math.sqrt(a.length*(port?.7:1.1)))):0),used=by.map((a,k)=>k).filter(k=>by[k].length),rows=[];
  for(let i=0;i<used.length;i+=port?3:9)rows.push(used.slice(i,i+(port?3:9)));
  const rw=rows.map(r=>r.reduce((s,k)=>s+cols[k]*cell+gap,-gap)),rh=rows.map(r=>Math.max(...r.map(k=>Math.ceil(by[k].length/cols[k])*cell))),TW=Math.max(...rw),TH=rh.reduce((a,b)=>a+b+gap,-gap),vh=2*G.camZ*.4142,vw=vh*innerWidth/innerHeight,fit=Math.min(vw*.88/TW,vh*(port?.44:.46)/TH,3)/G.fit;
  G.F[1]=new Array(N);let y0=TH/2;rows.forEach((r,q)=>{let x0=-rw[q]/2;r.forEach(k=>{const c=cols[k];by[k].forEach((idx,j)=>{G.F[1][idx]=mk((x0+(j%c+.5)*cell)*fit,(y0-(Math.floor(j/c)+.5)*cell)*fit,0,cell*.7*fit)});x0+=c*cell+gap});y0-=rh[q]+gap});
  // 2 time spiral
  const t0=L[0].t,t1=L[N-1].t||t0+1,days=Math.max(1,S.days.length);
  G.F[2]=L.map((p,i)=>{const f=N>1?i/(N-1):.5;const a=f*days*Math.PI*2*.999-Math.PI/2,R=6.2;const x=Math.cos(a)*R,z=Math.sin(a)*R,y=5.2-f*10.4;return mk(x,y,z,.95*sizeK,new THREE.Vector3(x*2,y,z*2))});
  // 3 best sphere
  const ord=L.map((p,i)=>i).sort((a,b)=>L[b].score-L[a].score);const pts=[];for(let i=0;i<N;i++){const y=1-(i+.5)/N*2,rr=Math.sqrt(1-y*y),a=i*2.39996;pts.push(new THREE.Vector3(Math.cos(a)*rr,y,Math.sin(a)*rr))}
  pts.sort((a,b)=>b.z-a.z);G.F[3]=new Array(N);ord.forEach((idx,k)=>{const v=pts[k].clone().multiplyScalar(6);const sc=(.45+clamp(L[idx].score,0,1)*1.1)*sizeK;G.F[3][idx]=mk(v.x,v.y,v.z,sc,v.clone().multiplyScalar(2))});
  G.seeds=L.map(()=>r());
  $('legend').innerHTML=MOODS.map((m,k)=>by[k].length?`<span>${m.n} ${by[k].length}</span>`:'').join('');
}
let rotY=0,rotV=0,dragX=null,hovI=-1;
const ss=t=>t*t*(3-2*t);
function frame3d(now){requestAnimationFrame(frame3d);if(!G.ok||!G.mesh||cur!=='home'||document.hidden)return;
  const st=$('stage').getBoundingClientRect();if(st.bottom<0||st.top>innerHeight)return;
  G.prog+=((G.goal||0)-G.prog)*(reduce?1:.09);const t=now/1000,N=G.N,fa=Math.min(2,Math.floor(G.prog)),ft=G.prog-fa,D=G.dummy;
  for(let i=0;i<N;i++){const A=G.F[fa][i],B=G.F[fa+1][i];let k=ss(clamp((ft-G.seeds[i]*.4)/.6,0,1));if(G.prog>=3)k=1;
    G.v.lerpVectors(A.p,B.p,k);G.q.copy(A.q).slerp(B.q,k);let s=A.s+(B.s-A.s)*k;
    if(fa===0&&k<1){const sp=(1-k)*t*.05;const x=G.v.x,y=G.v.y;G.v.x=x*Math.cos(sp)-y*Math.sin(sp);G.v.y=x*Math.sin(sp)+y*Math.cos(sp)}
    G.v.y+=Math.sin(t*1.1+i*.7)*.04;if(i===hovI)s*=1.25;
    D.position.copy(G.v);D.quaternion.copy(G.q);D.scale.setScalar(s);D.updateMatrix();G.mesh.setMatrixAt(i,D.matrix)}
  G.mesh.instanceMatrix.needsUpdate=true;
  if(dragX===null){rotV*=.94;const auto=(G.prog<.5||G.prog>2.5)&&!reduce?.0015:0;rotY+=rotV+auto;if(G.prog>.5&&G.prog<1.5)rotY*=.92}
  G.root.scale.setScalar(G.fit||1);const mid=Math.max(0,1-Math.abs(G.prog-1)*1.4);G.root.position.y=(G.lift||0)+(G.side?mid*2.4:0);G.root.position.x=(G.side||0)*(1-mid);G.root.rotation.y=rotY+(G.mx||0)*.12;G.root.rotation.x=(G.my||0)*.08;
  G.R.render(G.scene,G.cam);
  // hover pick (throttled)
  if(!(now%3<1)&&G.mouse.x>-5){G.ray.setFromCamera(G.mouse,G.cam);const h=G.ray.intersectObject(G.mesh);const ni=h.length?h[0].instanceId:-1;if(ni!==hovI){hovI=ni;G.mesh.material.uniforms.hov.value=ni;$('gl').classList.toggle('hov',ni>=0)}}
}
requestAnimationFrame(frame3d);
(function bind3d(){const c=$('gl');let moved=0,lx=0;
  c.addEventListener('pointerdown',e=>{dragX=e.clientX;lx=e.clientX;moved=0;c.setPointerCapture(e.pointerId)});
  c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();G.mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);G.mx=G.mouse.x;G.my=-G.mouse.y;
    if(dragX!==null){const dx=e.clientX-lx;lx=e.clientX;moved+=Math.abs(dx);rotY+=dx*.006;rotV=dx*.0015}});
  c.addEventListener('pointerup',e=>{dragX=null;if(moved<6){const r=c.getBoundingClientRect();G.mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);G.ray.setFromCamera(G.mouse,G.cam);const h=G.mesh&&G.ray.intersectObject(G.mesh);if(h&&h.length)openLB(G.list[h[0].instanceId].id,G.list.map(p=>p.id))}});
  c.addEventListener('pointerleave',()=>{G.mouse.set(-9,-9);hovI=-1;if(G.mesh)G.mesh.material.uniforms.hov.value=-1});
  c.addEventListener('pointercancel',()=>dragX=null);
})();
$('dots').innerHTML=[0,1,2,3].map(i=>`<button aria-label="Chapter ${i+1}" data-ch="${i}"></button>`).join('');
$('dots').onclick=e=>{const b=e.target.closest('[data-ch]');if(!b)return;const st=$('stage');const top=st.offsetTop+(st.offsetHeight-innerHeight)*(+b.dataset.ch/3.35);scrollTo({top,behavior:reduce?'auto':'smooth'})};
function onScrollHome(){if(cur!=='home')return;heroScroll();const st=$('stage'),r=st.getBoundingClientRect(),f=clamp(-r.top/(st.offsetHeight-innerHeight),0,1);G.goal=clamp(f*3.35,0,3);if(!G.ok)G.prog=G.goal;
  const ci=Math.round(G.goal);document.querySelectorAll('#caps>div').forEach((d,i)=>{d.classList.toggle('on',i===ci);d.inert=i!==ci});document.querySelectorAll('#dots button').forEach((d,i)=>d.classList.toggle('on',i===ci));
  $('legend').classList.toggle('on',Math.abs(G.goal-1)<.35)}
addEventListener('scroll',onScrollHome,{passive:true});addEventListener('resize',()=>{layWall();onScrollHome()});

/* ---------- the opening: one shot, then the whole wall ---------- */
const HR={list:[],i:0,at:0,S:5,p:0};
function heroSet(){const L=live();if(S.sample){const h=['17','25','35','49','58'].map(n=>L.find(p=>p.src==='sample/'+n+'.webp')).filter(Boolean);if(h.length>2)return h}
  const wide=innerWidth>innerHeight,ok=L.filter(p=>p.dupOf==null&&!p.blurry),rank=p=>p.score+((p.iw>p.ih)===wide?.35:0),out=[];(ok.length?ok:L).slice().sort((a,b)=>rank(b)-rank(a)).forEach(p=>{if(out.length<5&&!out.some(q=>q.day===p.day&&S.days.length>4))out.push(p)});return out}
function layWall(){const w=document.documentElement.clientWidth,h=innerHeight,port=w<h,C=port?5:7,R=port?5:7,g=port?5:8,cw=w*(port?.3:.2),ch=cw*h/w;HR.S=w/cw;const el=$('wall');el.style.cssText=`--gap:${g}px;grid-template-columns:repeat(${C},${cw}px);grid-auto-rows:${ch}px;margin:${-(R*ch+(R-1)*g)/2}px 0 0 ${-(C*cw+(C-1)*g)/2}px`;
  const L=live();if(!L.length){el.innerHTML='';return}const key=C+'|'+S.ver+'|'+L.length;if(HR.key!==key){HR.key=key;const mid=(C*R-1)/2,ps=[...L].filter(p=>p.dupOf==null&&!p.blurry&&!HR.list.includes(p));const src=ps.length?ps:L;let k=0;el.innerHTML=Array.from({length:C*R},(_,i)=>{if(i===mid)return'<span></span>';const p=src[(k++*(src.length%5?5:7))%src.length];return`<img src="${p.url}" data-id="${p.id}" alt="">`}).join('')}}
function heroShow(i,now=performance.now()){const L=HR.list;if(!L.length)return;HR.i=i%L.length;HR.at=now;const p=L[HR.i],u=full(p),box=$('shot'),put=()=>{if(HR.list[HR.i]!==p)return;const old=[...box.children],same=old.find(x=>x.classList.contains('on')&&x.getAttribute('src')===u);if(same)return;const im=new Image();im.alt=what(p);im.src=u;box.append(im);im.decode().catch(()=>{im.src=p.url;return im.decode().catch(()=>{})}).then(()=>requestAnimationFrame(()=>{im.classList.add('on');setTimeout(()=>old.forEach(x=>x.remove()),1700)}))};put();
  [...$('chap').children].forEach((b,k)=>b.classList.toggle('on',k===HR.i));new Image().src=full(L[(HR.i+1)%L.length])}
function heroScroll(){const r=$('hero').getBoundingClientRect(),p=HR.p=clamp(-r.top/(r.height-innerHeight),0,1);if(r.bottom<0)return;
  const e=1-Math.pow(1-clamp(p/.62,0,1),2.2),s=reduce?(p>.3?1:HR.S):Math.pow(HR.S,1-e),k=s/HR.S;$('wall').style.transform=`scale(${s})`;$('shot').style.transform=`scale(${k})`;$('shot').style.borderRadius=p>0?6/k+'px':'0';
  const t=clamp(1-p/.16,0,1);$('ht').style.opacity=t;$('ht').style.transform=`translateY(${(1-t)*-40}px)`;$('ht').inert=t<.2;$('veil').style.opacity=t;const d=clamp((p-.62)/.16,0,1);$('dark').style.opacity=d*.72;$('wsay').style.opacity=d}
$('chap').onclick=e=>{const b=e.target.closest('button');if(b)heroShow([...$('chap').children].indexOf(b))};
$('wall').onclick=e=>{const m=e.target.closest('[data-id]');if(m)openLB(+m.dataset.id)};$('shot').onclick=()=>{const p=HR.list[HR.i];if(p)openLB(p.id)};
function buildHero(){const L=live();if(!L.length)return;HR.list=heroSet();const nm=S.trip.split(',')[0].trim()||'My trip';$('hT').textContent=nm;$('hT').classList.toggle('long',nm.length>7);
  const d=S.days,a=new Date(d[0].t),b=new Date(d[d.length-1].t),f=x=>x.toLocaleDateString(undefined,{day:'numeric',month:'long'});$('hP').textContent=S.sample?`${GR.people.length} friends, one trip, one film. Send your group a link and everyone adds their photos.`:`${countText(L)}${GR.on&&GR.people.length>1?' from '+GR.people.length+' people':''}, ${d.length===1?f(a):f(a)+' to '+f(b)}`;
  const k=Math.round(routeKm());$('wT').innerHTML=`${esc(plural(d.length,'day'))}.<br>${S.places.length>1&&k>1?k.toLocaleString()+' kilometres.':L.length.toLocaleString()+' '+(L.some(isClip)?'moments':'photos')+'.'}`;
  $('chap').innerHTML=HR.list.map(p=>`<button aria-label="Show ${esc(what(p))}"><img src="${p.url}" alt=""><i></i></button>`).join('');layWall();heroShow(0)}
$('tripName').addEventListener('change',()=>buildHero());

/* ---------- self-playing films ---------- */
const FILM={plans:{},imgs:new Map(),vis:false,last:0};
function filmImg(p){let i=FILM.imgs.get(p.id);if(!i||i._u!==p.url){i=new Image();i.src=p.url;i._u=p.url;FILM.imgs.set(p.id,i)}return i}
function buildFilms(){if(!live().length)return;for(const [k,bpm] of [['cinematic',84],['postcard',100],['punchy',118]]){const P=makePlan({style:k,bpm,len:15,board:S.board});P.segs.forEach(s=>{if(s.p)s.img=filmImg(s.p)});P.segs[0].img=P.segs.find(s=>s.p)?.img;FILM.plans[k]=P}}
new IntersectionObserver(e=>{FILM.vis=e[0].isIntersecting}).observe($('films'));
$('films').onclick=e=>{const b=e.target.closest('[data-film]');if(!b)return;$('styles').querySelector(`[data-s="${b.dataset.film}"]`).click();go('story')};

/* ---------- days ---------- */
const DAYIO=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;DAYIO.unobserve(e.target);const p=pById(+e.target.dataset.id);if(!p)return;const u=full(p),n=new Image();n.src=u;n.decode().then(()=>e.target.src=u).catch(()=>{})}),{rootMargin:'900px'});
function buildRoll(){const L=live(),best=L.filter(p=>p.dupOf==null&&!p.blurry);DAYIO.disconnect();
  $('days').innerHTML=S.days.map((d,i)=>{const all=best.filter(p=>p.day===i);if(!all.length)return'';const wide=innerWidth>innerHeight,lead=(S.sample&&all.find(p=>[0,10,17,25,31,44,49,58].includes(parseInt(p.f))&&p.src))||[...all].sort((a,b)=>b.score+((b.iw>b.ih)===wide?.3:0)-a.score-((a.iw>a.ih)===wide?.3:0))[0];
    const rest=all.filter(p=>p!==lead),cut=[...rest].sort((a,b)=>b.score-a.score).slice(0,16),show=rest.filter(p=>cut.includes(p)),j=S.journal[i],names=[...new Set(all.filter(p=>p.place>=0).map(p=>placeName(p).split(',')[0]))],n=L.filter(p=>p.day===i).length;
    return`<article class="day" data-day="${i}"><div class="lead" tabindex="0" data-id="${lead.id}"><img src="${lead.url}" data-id="${lead.id}" alt="${esc(what(lead))}"><div class="dh"><h2>${esc(d.place>=0?S.places[d.place].name.split(',')[0]:'Day '+(i+1))}</h2><p>Day ${i+1}, ${fmtDate(d.t)}<br>${esc(names.length>1?names.slice(0,3).join(', '):plural(n,'photo'))}</p></div></div>${j?`<div class="jn"><h3>${esc(j.title)}</h3><p>${esc(j.text)}</p><button class="btn sm" data-say="${i}">Listen</button></div>`:''}<div class="just">${show.map(tileHTML).join('')}</div></article>`}).join('');
  document.querySelectorAll('.lead>img').forEach(m=>DAYIO.observe(m))}
$('days').addEventListener('click',e=>{const f=e.target.closest('[data-id]');if(!f)return;const d=+f.closest('.day').dataset.day;openLB(+f.dataset.id,live().filter(p=>p.day===d&&p.dupOf==null&&!p.blurry).map(p=>p.id))});
$('days').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.id)e.target.click()});
function homeLoop(now){requestAnimationFrame(homeLoop);if(cur!=='home'||document.hidden)return;
  if(HR.list.length>1&&!reduce&&HR.p<.12&&now-HR.at>7000&&!$('lb').classList.contains('on'))heroShow(HR.i+1,now);
  if(FILM.vis&&now-FILM.last>32){const first=!FILM.last;FILM.last=now;if(!reduce||first||!FILM.st){FILM.st=1;document.querySelectorAll('[data-film]').forEach((b,i)=>{const P=FILM.plans[b.dataset.film];if(!P)return;const c=b.firstElementChild;renderAt(c.getContext('2d'),360,640,reduce?P.segs[1].s+1:(now/1000+i*2.3)%(P.len-.05),P)})}}}
requestAnimationFrame(homeLoop);
REFRESH.home=()=>{buildHero();build3d();$('k0').textContent=S.sample?'You are looking at a sample trip, made from openly licensed photos.':SHARED?'Shared with you. Only the person who made this trip can change it.':'Your photos stay on this device.';buildFilms();buildRoll();onScrollHome()};
ENTER.home=()=>{size3d();onScrollHome()};
