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
function size3d(){if(!G.ok)return;const w=innerWidth-(innerWidth>760?84:0),h=innerHeight;G.R.setSize(w,h,false);G.cam.aspect=w/h;G.cam.updateProjectionMatrix();const port=G.cam.aspect<.9;G.camZ=port?30:Math.max(20,26/(.83*G.cam.aspect));G.cam.position.set(0,0,G.camZ);const vh=2*G.camZ*Math.tan(22.5*Math.PI/180),vw=vh*G.cam.aspect;G.fit=port?Math.min(1,vw/23):1;G.lift=port?vh*.14:0}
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
  const mat=new THREE.ShaderMaterial({uniforms:{map:{value:G.tex},hov:{value:-1}},side:THREE.DoubleSide,transparent:true,
   vertexShader:`attribute vec2 aOff;attribute float aAr;attribute float aIdx;varying vec2 vUv;varying vec2 vB;varying float vD;varying float vAr;varying float vH;uniform float hov;
    void main(){vB=uv;vAr=aAr;vUv=aOff+(uv*124.+2.)/2048.;vH=abs(aIdx-hov)<.5?1.:0.;vec3 p=position;p.x*=aAr;vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D map;varying vec2 vUv;varying vec2 vB;varying float vD;varying float vAr;varying float vH;
    void main(){vec2 sz=vec2(vAr,1.);vec2 q=abs((vB-.5)*sz)-(sz*.5-.07);float d=length(max(q,0.))-.07;if(d>0.)discard;vec3 c=texture2D(map,vUv).rgb;
    if(d>-.025)c=mix(vec3(1.),vec3(1.,.71,.28),vH);c*=mix(1.,.28,clamp((vD-14.)/30.,0.,1.));c+=vH*.08;gl_FragColor=vec4(c,1.);}`});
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
  const t=now/1000,N=G.N,fa=Math.min(2,Math.floor(G.prog)),ft=G.prog-fa,D=G.dummy;
  for(let i=0;i<N;i++){const A=G.F[fa][i],B=G.F[fa+1][i];let k=ss(clamp((ft-G.seeds[i]*.4)/.6,0,1));if(G.prog>=3)k=1;
    G.v.lerpVectors(A.p,B.p,k);G.q.copy(A.q).slerp(B.q,k);let s=A.s+(B.s-A.s)*k;
    if(fa===0&&k<1){const sp=(1-k)*t*.05;const x=G.v.x,y=G.v.y;G.v.x=x*Math.cos(sp)-y*Math.sin(sp);G.v.y=x*Math.sin(sp)+y*Math.cos(sp)}
    G.v.y+=Math.sin(t*1.1+i*.7)*.04;if(i===hovI)s*=1.25;
    D.position.copy(G.v);D.quaternion.copy(G.q);D.scale.setScalar(s);D.updateMatrix();G.mesh.setMatrixAt(i,D.matrix)}
  G.mesh.instanceMatrix.needsUpdate=true;
  if(dragX===null){rotV*=.94;const auto=(G.prog<.5||G.prog>2.5)&&!reduce?.0015:0;rotY+=rotV+auto;if(G.prog>.5&&G.prog<1.5)rotY*=.92}
  G.root.scale.setScalar(G.fit||1);G.root.position.y=G.lift||0;G.root.rotation.y=rotY+(G.mx||0)*.12;G.root.rotation.x=(G.my||0)*.08;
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
function onScrollHome(){if(cur!=='home')return;const st=$('stage'),r=st.getBoundingClientRect();const f=clamp(-r.top/(st.offsetHeight-innerHeight),0,1);G.prog=clamp(f*3.35,0,3);
  const ci=Math.round(G.prog);document.querySelectorAll('#caps>div').forEach((d,i)=>d.classList.toggle('on',i===ci));document.querySelectorAll('#dots button').forEach((d,i)=>d.classList.toggle('on',i===ci));
  $('legend').classList.toggle('on',Math.abs(G.prog-1)<.35);$('hint').style.opacity=G.prog<.15?1:0;
  // parallax on day photos
  document.querySelectorAll('.ph figure.in img').forEach(im=>{const b=im.parentNode.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight)return;const o=(b.top+b.height/2-innerHeight/2)/innerHeight;im.style.transform=`translate3d(0,${-8-o*8}%,0)`})}
addEventListener('scroll',onScrollHome,{passive:true});
if(!G.ok){$('gl').replaceWith(Object.assign(document.createElement('div'),{id:'gl',className:'nogl'}))}

/* ---------- day-by-day editorial ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -10% 0px'});
REFRESH.home=()=>{
  build3d();const L=live();$('hN').textContent=L.length;$('k0').textContent=S.sample?'Sample trip · Portugal':S.trip;
  const best=L.filter(p=>p.dupOf==null&&!p.blurry);
  let h=`<div class="intro"><h2 class="serif">The trip,<br><span class="it grad">day by day.</span></h2><p>The best photos of each day, chosen automatically. Tap any photo to see it full size.</p></div>`;
  S.days.forEach((d,i)=>{const ps=best.filter(p=>p.day===i).sort((a,b)=>b.score-a.score).slice(0,7);if(!ps.length)return;
    const all=L.filter(p=>p.day===i);const mc={};all.forEach(p=>mc[p.mood]=(mc[p.mood]||0)+1);const tm=Object.entries(mc).sort((a,b)=>b[1]-a[1])[0];
    const place=d.place>=0?S.places[d.place].name:fmtDate(d.t);
    h+=`<article class="day"><div class="lab"><div class="num">${String(i+1).padStart(2,'0')}</div><h3 class="serif">${esc(place)}</h3><div class="meta">${fmtDate(d.t)} · <b>${all.length}</b> photos · mostly <b>${MOODS[MI[tm[0]]].n.toLowerCase()}</b></div><div class="sw">${ps.slice(0,5).map(p=>`<i style="background:${rgb(p.avg)}"></i>`).join('')}</div></div>
      <div class="ph">${ps.map(p=>`<figure data-id="${p.id}" data-day="${i}"><img src="${p.url}" alt="${esc(MOODS[MI[p.mood]].n)} photo, ${fmtTime(p.t)}" loading="lazy"><figcaption>${fmtTime(p.t)}</figcaption></figure>`).join('')}</div></article>`});
  const cq=cleanQueue().length;
  h+=`<div class="outro"><h2 class="serif">Now make it<br><span class="it grad">something to share.</span></h2><div class="row"><button class="btn pri" data-go="story">Make the story video</button><button class="btn" data-go="wrapped">See it wrapped</button>${cq?`<button class="btn" data-go="clean">Clean up ${cq} photos</button>`:''}</div></div>`;
  $('days').innerHTML=h;document.querySelectorAll('.ph figure').forEach(f=>io.observe(f));onScrollHome()};
$('days').addEventListener('click',e=>{const f=e.target.closest('figure');if(!f)return;const ids=[...document.querySelectorAll(`.ph figure[data-day="${f.dataset.day}"]`)].map(x=>+x.dataset.id);openLB(+f.dataset.id,ids)});
ENTER.home=()=>{size3d();onScrollHome()};
