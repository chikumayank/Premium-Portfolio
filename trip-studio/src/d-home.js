/* ---------- HOME: 3D photo universe ---------- */
const G={ok:!!window.THREE,N:0,prog:0,list:[],F:[],cur:[],t0:0};
(function init3d(){
  if(!G.ok)return;
  try{G.R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){G.ok=false;return}
  G.R.setPixelRatio(Math.min(2,devicePixelRatio));G.scene=new THREE.Scene();G.cam=new THREE.PerspectiveCamera(45,1,.1,300);G.root=new THREE.Group();G.scene.add(G.root);
  G.atlas=document.createElement('canvas');G.atlas.width=G.atlas.height=2048;G.tex=new THREE.CanvasTexture(G.atlas);G.tex.minFilter=THREE.LinearMipmapLinearFilter;G.tex.anisotropy=4;
  G.dummy=new THREE.Object3D();G.ray=new THREE.Raycaster();G.mouse=new THREE.Vector2(-9,-9);G.q=new THREE.Quaternion();G.v=new THREE.Vector3();
  addEventListener('resize',size3d);size3d();
})();
function size3d(){if(!G.ok)return;const w=innerWidth-(innerWidth>760?84:0),h=innerHeight;G.R.setSize(w,h,false);G.cam.aspect=w/h;G.cam.updateProjectionMatrix();const port=G.cam.aspect<.9;G.camZ=port?30:Math.max(20,26/(.83*G.cam.aspect));G.cam.position.set(0,0,G.camZ);const vh=2*G.camZ*Math.tan(22.5*Math.PI/180),vw=vh*G.cam.aspect;G.fit=port?Math.min(1,vw/23):1;G.lift=port?vh*.16:0;G.side=port?0:vw*.21;if(!port)G.fit=Math.min(1,vw*.45/21)}
function build3d(){
  if(!G.ok)return;const L=live();let list=L;if(L.length>256)list=[...L].sort((a,b)=>b.score-a.score).slice(0,256).sort((a,b)=>a.t-b.t);
  G.list=list;const N=G.N=list.length;if(G.mesh){G.root.remove(G.mesh);G.mesh.geometry.dispose()}
  if(!N)return;
  const ax=G.atlas.getContext('2d');ax.clearRect(0,0,2048,2048);
  let pending=N;const done=()=>{if(--pending<=0)G.tex.needsUpdate=true};
  list.forEach((p,i)=>{const im=new Image();im.onload=()=>{ax.drawImage(im,(i%16)*128+2,((i/16)|0)*128+2,124,124);done();if(i%24===0)G.tex.needsUpdate=true};im.onerror=done;im.src=p.url});
  const geo=new THREE.PlaneGeometry(1,1);const off=new Float32Array(N*2),ar=new Float32Array(N),idx=new Float32Array(N);
  list.forEach((p,i)=>{off[i*2]=(i%16)/16;off[i*2+1]=1-(((i/16)|0)+1)/16;ar[i]=clamp(p.iw/p.ih,.6,1.6);idx[i]=i});
  geo.setAttribute('aOff',new THREE.InstancedBufferAttribute(off,2));geo.setAttribute('aAr',new THREE.InstancedBufferAttribute(ar,1));geo.setAttribute('aIdx',new THREE.InstancedBufferAttribute(idx,1));
  const mat=new THREE.ShaderMaterial({uniforms:{map:{value:G.tex},hov:{value:-1},fog:{value:new THREE.Color(.8,.93,1)}},side:THREE.DoubleSide,transparent:true,
   vertexShader:`attribute vec2 aOff;attribute float aAr;attribute float aIdx;varying vec2 vUv;varying vec2 vB;varying float vD;varying float vAr;varying float vH;uniform float hov;
    void main(){vB=uv;vAr=aAr;vUv=aOff+(uv*124.+2.)/2048.;vH=abs(aIdx-hov)<.5?1.:0.;vec3 p=position;p.x*=aAr;vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D map;uniform vec3 fog;varying vec2 vUv;varying vec2 vB;varying float vD;varying float vAr;varying float vH;
    void main(){vec2 sz=vec2(vAr,1.);vec2 q=abs((vB-.5)*sz)-(sz*.5-.07);float d=length(max(q,0.))-.07;if(d>0.)discard;vec3 c=texture2D(map,vUv).rgb;
    if(d>-.025)c=mix(vec3(1.),vec3(.94,.25,.12),vH);c=mix(c,fog,clamp((vD-22.)/26.,0.,.75));c+=vH*.08;gl_FragColor=vec4(c,1.);}`});
  G.mesh=new THREE.InstancedMesh(geo,mat,N);G.mesh.frustumCulled=false;G.root.add(G.mesh);
  forms3d();
}
function forms3d(){
  const L=G.list,N=G.N,r=rng(7);const D=G.dummy;
  const mk=(x,y,z,s,look)=>{D.position.set(x,y,z);D.rotation.set(0,0,0);if(look)D.lookAt(look);return{p:D.position.clone(),q:D.quaternion.clone(),s}};
  const sizeK=Math.min(1,Math.sqrt(160/Math.max(N,40)));
  // 0 cosmos
  G.F[0]=L.map((p,i)=>{const arm=i%3,rr=1.2+Math.pow(r(),.7)*12,a=rr*.38+arm*2.094+r()*.6;const o=mk(Math.cos(a)*rr,Math.sin(a)*rr*.62,(r()-.5)*10,(.9+r()*.5)*sizeK);D.rotation.set((r()-.5)*.8,(r()-.5)*.8,(r()-.5)*.6);o.q=D.quaternion.clone();return o});
  // 1 mood columns
  const by=MOODS.map(()=>[]);L.forEach((p,i)=>by[MI[p.mood]].push(i));
  const cell=.62;const cols=by.map(a=>a.length?Math.max(1,Math.ceil(Math.sqrt(a.length/2.2))):0);const gap=.9;
  const totalW=cols.reduce((s,c)=>s+(c?c*cell+gap:0),0)-gap;const maxH=Math.max(1,...by.map((a,k)=>cols[k]?Math.ceil(a.length/cols[k])*cell:0));
  const fit=Math.min(22/totalW,10/maxH,1.6);G.F[1]=new Array(N);let x0=-totalW/2;G.moodX=[];
  by.forEach((a,k)=>{if(!a.length){G.moodX[k]=null;return}const c=cols[k];G.moodX[k]=(x0+c*cell/2)*fit;
    a.forEach((idx,j)=>{G.F[1][idx]=mk((x0+(j%c+.5)*cell)*fit,(maxH/2-(Math.floor(j/c)+.5)*cell)*fit-.6,0,cell*.86*fit)});x0+=c*cell+gap});
  // 2 time spiral
  const t0=L[0].t,t1=L[N-1].t||t0+1,days=Math.max(1,S.days.length);
  G.F[2]=L.map((p,i)=>{const f=N>1?i/(N-1):.5;const a=f*days*Math.PI*2*.999-Math.PI/2,R=6.2;const x=Math.cos(a)*R,z=Math.sin(a)*R,y=5.2-f*10.4;return mk(x,y,z,.95*sizeK,new THREE.Vector3(x*2,y,z*2))});
  // 3 best sphere
  const ord=L.map((p,i)=>i).sort((a,b)=>L[b].score-L[a].score);const pts=[];for(let i=0;i<N;i++){const y=1-(i+.5)/N*2,rr=Math.sqrt(1-y*y),a=i*2.39996;pts.push(new THREE.Vector3(Math.cos(a)*rr,y,Math.sin(a)*rr))}
  pts.sort((a,b)=>b.z-a.z);G.F[3]=new Array(N);ord.forEach((idx,k)=>{const v=pts[k].clone().multiplyScalar(6);const sc=(.45+clamp(L[idx].score,0,1)*1.1)*sizeK;G.F[3][idx]=mk(v.x,v.y,v.z,sc,v.clone().multiplyScalar(2))});
  G.seeds=L.map(()=>r());
  $('legend').innerHTML=MOODS.map((m,k)=>by[k].length?`<span><i style="background:${m.c}"></i>${m.n} ${by[k].length}</span>`:'').join('');
}
let rotY=0,rotV=0,dragX=null,hovI=-1;
const ss=t=>t*t*(3-2*t);
function frame3d(now){requestAnimationFrame(frame3d);if(!G.ok||!G.mesh||cur!=='home'||document.hidden)return;
  const st=$('stage').getBoundingClientRect();if(st.bottom<0)return;
  G.prog+=((G.goal||0)-G.prog)*(reduce?1:.09);const t=now/1000,N=G.N,fa=Math.min(2,Math.floor(G.prog)),ft=G.prog-fa,D=G.dummy;
  for(let i=0;i<N;i++){const A=G.F[fa][i],B=G.F[fa+1][i];let k=ss(clamp((ft-G.seeds[i]*.4)/.6,0,1));if(G.prog>=3)k=1;
    G.v.lerpVectors(A.p,B.p,k);G.q.copy(A.q).slerp(B.q,k);let s=A.s+(B.s-A.s)*k;
    if(fa===0&&k<1){const sp=(1-k)*t*.05;const x=G.v.x,y=G.v.y;G.v.x=x*Math.cos(sp)-y*Math.sin(sp);G.v.y=x*Math.sin(sp)+y*Math.cos(sp)}
    G.v.y+=Math.sin(t*1.1+i*.7)*.04;if(i===hovI)s*=1.25;
    D.position.copy(G.v);D.quaternion.copy(G.q);D.scale.setScalar(s);D.updateMatrix();G.mesh.setMatrixAt(i,D.matrix)}
  G.mesh.instanceMatrix.needsUpdate=true;
  if(dragX===null){rotV*=.94;const auto=(G.prog<.5||G.prog>2.5)&&!reduce?.0015:0;rotY+=rotV+auto;if(G.prog>.5&&G.prog<1.5)rotY*=.92}
  G.root.scale.setScalar(G.fit||1);G.root.position.y=G.lift||0;G.root.position.x=G.side||0;G.mesh.material.uniforms.fog.value.setRGB(...SKY.b);G.root.rotation.y=rotY+(G.mx||0)*.12;G.root.rotation.x=(G.my||0)*.08;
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
/* the scroll is one day: morning, noon, golden hour, night */
const SKYS=[[[118,192,245],[226,244,255]],[[52,152,232],[190,229,255]],[[226,104,98],[255,214,150]],[[12,18,66],[74,58,140]]];
const SKY={b:[.8,.93,1]};const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
function paintSky(p){const i=Math.min(2,Math.floor(p)),k=ss(clamp(p-i,0,1)),t=mix(SKYS[i][0],SKYS[i+1][0],k),b=mix(SKYS[i][1],SKYS[i+1][1],k);SKY.b=b.map(v=>v/255);
  $('sky').style.background=`linear-gradient(${rgb(t.map(Math.round))},${rgb(b.map(Math.round))})`;
  const f=p/2.6;$('sun').style.transform=`translate3d(${(6+f*76).toFixed(2)}vw,${(62-Math.sin(clamp(f,0,1.2)*Math.PI*.86+.25)*54).toFixed(2)}vh,0)`;$('sun').style.background=p>1.4?'#fff0b8':'#fffbe0';$('sky').style.setProperty('--co',(.75*clamp(2.6-p,.08,1)).toFixed(2));$('stars').style.opacity=clamp(p-2.2,0,.8)/.8}
function onScrollHome(){if(cur!=='home')return;const st=$('stage'),r=st.getBoundingClientRect();const f=clamp(-r.top/(st.offsetHeight-innerHeight),0,1);G.goal=clamp(f*3.35,0,3);if(!G.ok)G.prog=G.goal;
  const ci=Math.round(G.goal);document.querySelectorAll('#caps>div').forEach((d,i)=>{d.classList.toggle('on',i===ci);d.inert=i!==ci});document.querySelectorAll('#dots button').forEach((d,i)=>d.classList.toggle('on',i===ci));
  $('legend').classList.toggle('on',Math.abs(G.goal-1)<.35);
  const fr=$('films').getBoundingClientRect();document.body.classList.toggle('night',(G.goal>2.45&&r.bottom>60)||(fr.top<60&&fr.bottom>60));document.body.classList.toggle('athome',true);
  const cr=document.querySelector('.crewband').getBoundingClientRect();document.querySelector('.bar').style.background=fr.top<60&&fr.bottom>60?'#17123f':cr.height&&cr.top<60?'#ffd84a':''}
addEventListener('scroll',onScrollHome,{passive:true});
if(!G.ok){$('gl').replaceWith(Object.assign(document.createElement('div'),{id:'gl',className:'nogl'}))}

/* ---------- self-playing films ---------- */
const FILM={plans:{},imgs:new Map(),vis:false,last:0};
function filmImg(p){let i=FILM.imgs.get(p.id);if(!i||i._u!==p.url){i=new Image();i.src=p.url;i._u=p.url;FILM.imgs.set(p.id,i)}return i}
function buildFilms(){if(!live().length)return;for(const [k,bpm] of [['cinematic',84],['postcard',100],['punchy',118]]){const P=makePlan({style:k,bpm,len:15,board:S.board});P.segs.forEach(s=>{if(s.p)s.img=filmImg(s.p)});P.segs[0].img=P.segs.find(s=>s.p)?.img;FILM.plans[k]=P}}
new IntersectionObserver(e=>{FILM.vis=e[0].isIntersecting}).observe($('films'));
$('films').onclick=e=>{const b=e.target.closest('[data-film]');if(!b)return;$('styles').querySelector(`[data-s="${b.dataset.film}"]`).click();go('story')};

/* ---------- days: a sideways journey ---------- */
const ROLL={x:0,n:0};
const tint=(p,l)=>{const [r,g,b]=p.avg.map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),c=mx-mn||1e-6;let h=mx===r?((g-b)/c)%6:mx===g?(b-r)/c+2:(r-g)/c+4;return`hsl(${Math.round((h*60+360)%360)} 78% ${l}%)`};
function buildRoll(){const L=live(),best=L.filter(p=>p.dupOf==null&&!p.blurry);let h='',n=0;
  S.days.forEach((d,i)=>{const all=best.filter(p=>p.day===i).sort((a,b)=>b.score-a.score);const ps=[],seen={};all.forEach(p=>{if((seen[p.mood]=(seen[p.mood]||0)+1)<=2&&ps.length<5)ps.push(p)});all.forEach(p=>{if(ps.length<5&&!ps.includes(p))ps.push(p)});if(!ps.length)return;n++;
    const j=S.journal[i],place=d.place>=0?S.places[d.place].name:fmtDate(d.t),cnt=L.filter(p=>p.day===i).length;
    h+=`<article class="dp" style="background:${tint(ps[0],84)}"><div class="dt"><b class="dn">Day ${i+1}</b><h2>${esc(j?.title||place)}</h2><p class="dm">${j?.title?esc(place)+' · ':''}${fmtDate(d.t)} · ${cnt} photos</p>${j?`<p class="dj">${esc(j.text)}</p><button class="btn sm" data-say="${i}">Listen</button>`:''}</div><div class="dc">${ps.map((p,k)=>`<img class="q${k}" data-z="${[.02,.12,.2,.07,.16][k]}" data-id="${p.id}" data-day="${i}" src="${p.url}" alt="${esc(p.cap||MOODS[MI[p.mood]].n)}" loading="lazy" tabindex="0">`).join('')}</div></article>`});
  ROLL.n=n;$('track').innerHTML=h;$('roll').style.height=reduce?'':`${100+Math.max(0,n-1)*85}vh`;$('roll').classList.toggle('still',reduce);ROLL.imgs=[...document.querySelectorAll('.dc img')];ROLL.x=-1}
$('track').addEventListener('click',e=>{const f=e.target.closest('[data-id]');if(!f)return;openLB(+f.dataset.id,[...document.querySelectorAll(`.dc [data-day="${f.dataset.day}"]`)].map(x=>+x.dataset.id))});
$('track').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.id)e.target.click()});
function homeLoop(now){requestAnimationFrame(homeLoop);if(cur!=='home'||document.hidden)return;
  if($('stage').getBoundingClientRect().bottom>0)paintSky(G.prog);
  if(FILM.vis&&now-FILM.last>32){const first=!FILM.last;FILM.last=now;if(!reduce||first||!FILM.st){FILM.st=1;document.querySelectorAll('[data-film]').forEach((b,i)=>{const P=FILM.plans[b.dataset.film];if(!P)return;const c=b.firstElementChild;renderAt(c.getContext('2d'),360,640,reduce?P.segs[1].s+1:(now/1000+i*2.3)%(P.len-.05),P)})}}
  if(!reduce&&ROLL.n){const r=$('roll').getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0){const f=clamp(-r.top/Math.max(1,r.height-innerHeight),0,1),goal=f*(ROLL.n-1);const prev=ROLL.x;ROLL.x=prev<0?goal:prev+(goal-prev)*.12;
    if(Math.abs(ROLL.x-prev)>1e-4){const W=$('track').clientWidth;$('track').style.transform=`translate3d(${-ROLL.x*W}px,0,0)`;$('rollBar').style.width=(ROLL.n>1?ROLL.x/(ROLL.n-1)*100:100)+'%';
      ROLL.imgs.forEach(im=>{const k=[...$('track').children].indexOf(im.closest('.dp'));const o=k-ROLL.x;if(Math.abs(o)<1.3)im.style.translate=`${(o*W*im.dataset.z*1.6).toFixed(1)}px 0`})}}}}
requestAnimationFrame(homeLoop);
REFRESH.home=()=>{build3d();$('hN').textContent=live().length;$('hU').textContent=live().some(isClip)?'moments':'photos';$('k0').textContent=S.sample?'Showing a painted sample trip to Portugal.':'';buildFilms();buildRoll();onScrollHome()};
ENTER.home=()=>{size3d();ROLL.x=-1;onScrollHome()};
