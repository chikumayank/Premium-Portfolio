/* ---------- FULL-SIZE PHOTOS AND VIDEOS (hosted site only) ---------- */
/* p.orig = the untouched photo file, p.vid.file = the untouched video, p.cloud = {photo:link, video:link} once stored, p.os = their sizes */
const FS={on:false,jobs:[],busy:0,total:0,done:0,sent:0,state:'',ctl:null,seen:new Set()};
const size=b=>!b?'0 MB':b>=1e9?+(b/1e9).toFixed(1)+' GB':b>=1e6?Math.round(b/1e6)+' MB':Math.max(1,Math.round(b/1e3))+' KB';
class ApiErr extends Error{constructor(s,b){super(b?.error||'http '+s);this.status=s;this.body=b||{}}}
async function api(path,o={}){const h={...o.headers};if(o.auth!==false){const {data}=await CD.sb.auth.getSession();if(!data.session)throw new ApiErr(401,{error:'sign_in'});h.authorization='Bearer '+data.session.access_token}
  if(o.json){h['content-type']='application/json';o.body=JSON.stringify(o.json);o.method=o.method||'POST'}
  const r=await fetch('/api/'+path,{method:o.method||'GET',headers:h,body:o.body,signal:o.signal});const b=await r.json().catch(()=>null);if(!r.ok||!b)throw new ApiErr(r.status,b);return b}
/* short network failures are retried; a clear "no" is not */
async function tryHard(fn){for(let k=0;;k++){try{return await fn()}catch(e){const real=e.name==='AbortError'||(e.status&&e.status<500&&e.status!==429&&e.status!==408);if(real||k>=4)throw e;await new Promise((r,j)=>{const t=setTimeout(r,800*2**k);FS.ctl?.signal.addEventListener('abort',()=>{clearTimeout(t);j(new DOMException('','AbortError'))},{once:true})})}}}

const sizesOf=p=>{if(p.gm)return;const a=p.orig?.size,b=p.vid?.file?.size;return a||b?{p:a||0,v:b||0,vn:p.vid?.file?.name||''}:p.os};
const needs=p=>p.gm?[]:[!p.cloud?.photo&&p.orig&&{kind:'photo',file:p.orig},!p.cloud?.video&&p.vid?.file&&{kind:'video',file:p.vid.file}].filter(Boolean);
/* what this trip should hold in full, what it holds, and what is missing but not on this device */
function fullState(){let want=0,have=0,lost=0;S.photos.forEach(p=>{const z=sizesOf(p);if(!z)return;if(z.p){want++;if(p.cloud?.photo)have++;else if(!p.orig)lost++}if(z.v){want++;if(p.cloud?.video)have++;else if(!p.vid?.file)lost++}});return{want,have,lost}}

/* ----- the upload queue ----- */
document.body.insertAdjacentHTML('beforeend','<div id="upl" role="status" hidden><div><b id="upT"></b><small id="upS"></small><i><u id="upB"></u></i></div><button class="btn sm" id="upX"></button></div>');
let lastDraw=0;function drawUp(force){const n=performance.now();if(!force&&n-lastDraw<200)return;lastDraw=n;const b=$('upl');b.hidden=!FS.state;if(!FS.state)return;
  const T={run:'Saving full size',pause:'Paused',err:'Saving stopped',full:'Your space is full'}[FS.state];$('upT').textContent=T;
  $('upS').textContent=FS.state==='run'?`${FS.done} of ${FS.total} files · keep this page open`:FS.state==='full'?`${plural(FS.jobs.length,'file')} did not fit`:FS.note||`${plural(FS.jobs.length,'file')} left`;
  const all=FS.jobs.reduce((a,j)=>a+j.file.size,0)+FS.sent;$('upB').style.width=(all?FS.jobs.reduce((a,j)=>a+(j.up||0),FS.sent)/all*100:0)+'%';$('upX').textContent={run:'Pause',pause:'Resume',err:'Try again',full:'Close'}[FS.state]}
$('upX').onclick=()=>{if(FS.state==='run'){FS.state='pause';FS.note='';FS.ctl.abort();drawUp(true)}else if(FS.state==='full'){resetUp()}else pump()};
function resetUp(){FS.ctl?.abort();FS.jobs=[];FS.total=FS.done=FS.sent=0;FS.state='';drawUp(true)}
function dropJobs(trip){const n=FS.jobs.length;FS.jobs.filter(j=>j.trip===trip).forEach(j=>j.gone=true);FS.jobs=FS.jobs.filter(j=>!j.gone);FS.total-=n-FS.jobs.length;if(!FS.jobs.length)resetUp()}
function queueFull(withVideo){const t=CD.trip,P=S.photos;P.forEach(p=>{if(S.removed.has(p.id))return;needs(p).forEach(n=>{if(n.kind==='video'&&!withVideo)return;if(FS.jobs.some(j=>j.trip===t&&j.id===p.id&&j.kind===n.kind))return;FS.jobs.push({trip:t,id:p.id,p,...n});FS.total++})});pump()}
async function pump(){if(!FS.jobs.length)return;if(FS.state!=='run'){FS.state='run';FS.ctl=new AbortController()}drawUp(true);const run=FS.ctl,max=matchMedia('(pointer:coarse)').matches?2:3;
  while(FS.busy<max&&FS.state==='run'){const j=FS.jobs.find(j=>!j.on);if(!j)break;j.on=true;FS.busy++;
    sendOne(j,run.signal).then(()=>{if(j.gone)return;FS.jobs=FS.jobs.filter(x=>x!==j);FS.done++;FS.sent+=j.file.size;j.p.cloud={...j.p.cloud,[j.kind]:true}},e=>{if(e.name==='AbortError'||j.gone||run.signal.aborted)return;
        if(e.body?.error==='quota'){FS.state='full';run.abort()}else if(e.status===415||e.name==='NotReadableError'||e.name==='NotFoundError'){FS.jobs=FS.jobs.filter(x=>x!==j);FS.total--;FS.skip=(FS.skip||0)+1}else if(e.body?.error==='no_trip')dropJobs(j.trip);else{FS.state='err';FS.note=e.status===401?'Please sign in again.':navigator.onLine?'The connection failed.':'You are offline.';run.abort()}})
      .finally(()=>{j.on=false;if(!j.gone)j.up=j.up||0;FS.busy--;if(FS.state==='run'){if(FS.jobs.length)pump();else{const s=FS.skip,d=FS.done;FS.skip=0;resetUp();toast(`${plural(d,'full-size file')} saved.${s?` ${plural(s,'file')} could not be read.`:''}`)}}else drawUp(true)})}}
async function sendOne(j,signal){const f=j.file;
  if(!j.ticket||j.exp<Date.now()){j.parts=[];j.up=0;const r=await tryHard(()=>api('start',{json:{trip:j.trip,photo:j.id,kind:j.kind,size:f.size,name:f.name},signal}));if(r.done)return;j.ticket=r.ticket;j.part=r.part;j.exp=Date.now()+20*36e5}
  const n=Math.ceil(f.size/j.part);
  try{for(let i=1;i<=n;i++){if(j.parts.some(p=>p.n===i))continue;const body=f.slice((i-1)*j.part,i*j.part);const r=await tryHard(()=>api('part?n='+i,{method:'PUT',auth:false,headers:{'x-ticket':j.ticket},body,signal}));j.parts.push(r);j.up=Math.min(f.size,j.parts.length*j.part);drawUp()}
    let again=false;await tryHard(async()=>{const a=again;again=true;return api('finish',{auth:false,json:{ticket:j.ticket,parts:j.parts,again:a},signal})})}
  catch(e){if(e.status===409||e.status===403)j.ticket=null;throw e}}
addEventListener('online',()=>{if(FS.state==='err')pump()});
addEventListener('beforeunload',e=>{if(FS.state==='run')e.preventDefault()});

/* ----- the offer ----- */
async function offerFull(first){if(!FS.on||!CD.trip||S.sample)return;let ph=0,vi=0,np=0,nv=0;S.photos.forEach(p=>{if(!S.removed.has(p.id))needs(p).forEach(n=>{if(n.kind==='photo'){ph+=n.file.size;np++}else{vi+=n.file.size;nv++}})});const st=fullState();
  if(!np&&!nv){if(!first)pane('Full-size files',st.lost?`<p>${plural(st.lost,'full-size file')} of this trip ${st.lost===1?'is':'are'} not saved, and not on this page any more.</p><button class="btn pri" data-ac="pick">Choose the photos again</button><p class="fine">Pick the same files or folder. Only the missing ones are saved.</p>`:'<p>Everything in this trip is saved in full size.</p>');return}
  let u;try{u=await api('usage')}catch(e){if(!first)toast('Could not reach your storage. Please try again.');return}
  if(first&&dlg.open)return;const left=Math.max(0,u.limit-u.used),btn=(k,t,b,pri)=>`<button class="btn${pri?' pri':''}" data-ac="${k}"${b>left?' disabled':''}>${t} · ${size(b)}${b>left?' · not enough space':''}</button>`;
  pane('Save full size too?',`<p>Your trip is saved with small copies. Save the original files as well, and you can open or download them on any device.</p>${bar(u)}${nv?btn('fullall',np?'Photos and videos':'Videos',ph+vi,true):''}${np?btn('fullph',nv?'Photos only':'Save all photos',ph,!nv):''}<button class="btn" data-ac="close">Not now</button><p class="fine">Large trips take a while. Use Wi-Fi, and keep this page open.</p>`)}
const bar=u=>`<div class="use"><i><u style="width:${clamp(u.used/Math.max(1,u.limit)*100,0,100)}%"></u></i><small>${size(u.used)} of ${size(u.limit)} used</small></div>`;
document.body.insertAdjacentHTML('beforeend','<input type="file" id="againIn" multiple hidden accept="image/*,video/*,.heic,.heif,.hif,.mov,.mp4,.m4v">');
/* put files back on an opened trip by name and exact size, then carry on saving */
$('againIn').onchange=e=>{const m=new Map();[...e.target.files].forEach(f=>m.set(f.name+'|'+f.size,f));e.target.value='';let n=0;
  S.photos.forEach(p=>{if(!p.os)return;const a=p.os.p&&!p.orig&&m.get(p.name+'|'+p.os.p),b=p.os.v&&!p.vid?.file&&m.get((p.os.vn||p.name)+'|'+p.os.v);if(a){p.orig=a;p.file=a;n++}if(b){p.vid={live:!!p.was?.live,dur:p.was?.dur||0,at:p.was?.at||0,...p.vid,file:b,url:null};n++}});
  if(!n){oops('None of those match this trip. Choose the original files, not edited copies.');return}HI.clear();refreshAll();offerFull()};
Object.assign(DO,{fullall:()=>{shut();queueFull(true)},fullph:()=>{shut();queueFull(false)},full:()=>offerFull(),pick:()=>$('againIn').click()});

/* ----- reading them back ----- */
async function attachFull(trip,P){if(!FS.on)return;let L;try{L=await api('links',{json:{trip}})}catch(e){toast('Full-size files are out of reach right now. Showing small copies.');return}hang(L,P)}
function hang(L,P){const by=new Map(P.map(p=>[p.id,p]));L.forEach(r=>{const p=by.get(r.photo);if(!p)return;p.cloud={...p.cloud,[r.kind]:r.url};if(r.kind==='photo')p.src=r.url;else p.vid={live:!!p.was?.live,dur:p.was?.dur||0,at:p.was?.at||0,file:null,src:r.url,url:null}})}
window.lbExtra=p=>{const L=['photo','video'].filter(k=>typeof p.cloud?.[k]==='string');return L.map(k=>`<a class="btn" href="${esc(p.cloud[k])}&d=1" download>Download original ${k}</a>`).join('')};
async function wipeFull(path){if(!FS.on)return;for(let i=0;i<50;i++)if(!(await api(path,{method:'DELETE'})).more)return}
const fsBoot=()=>api('status',{auth:false}).then(r=>{FS.on=!!r.on;SH.on=!!r.share}).catch(()=>{});
