/* ---------- scan overlay ---------- */
const scan={on(t,s){$('scan').classList.add('on');$('scanT').textContent=t;$('scanS').textContent=s;
  $('buckets').innerHTML=MOODS.map(m=>`<div data-m="${m.k}"><b>0</b><span style="color:${m.c}">●</span> ${m.n}</div>`).join('');this.c={};this.set(0)},
 set(f){$('scanC').style.strokeDashoffset=289*(1-f)},
 step(f,p){this.set(f);if(!p)return;$('scanI').src=p.url;$('scanI').style.animation='none';$('scanI').offsetWidth;$('scanI').style.animation='';
   this.c[p.mood]=(this.c[p.mood]||0)+1;const b=document.querySelector(`#buckets [data-m="${p.mood}"]`);if(b){b.querySelector('b').textContent=this.c[p.mood];b.classList.add('bump');setTimeout(()=>b.classList.remove('bump'),200)}},
 off(){$('scan').classList.remove('on')}};

/* ---------- real files ---------- */
const OK=/\.(jpe?g|png|webp|gif|avif|bmp)$/i;
async function decode(file){
  if(window.createImageBitmap){try{return await createImageBitmap(file)}catch(e){}}
  return new Promise((res,rej)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{res(i)};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('decode'))};i.src=u})}
async function loadFiles(list){
  const files=[...list].filter(f=>f.type.startsWith('image/')||OK.test(f.name));
  const heic=[...list].filter(f=>/\.hei[cf]$/i.test(f.name)).length;
  if(!files.length){toast(heic?'HEIC photos are not supported by this browser yet. Export them as JPEG first.':'No photos found in that selection.');return}
  const MAX=800;const use=files.slice(0,MAX);
  stopStory();scan.on('Reading your photos',`0 of ${use.length} · on your device, nothing is uploaded`);
  const P=[];let skipped=0;const c=document.createElement('canvas'),x=c.getContext('2d');
  for(let i=0;i<use.length;i++){const f=use[i];
    try{const [meta,img]=await Promise.all([exif(f),decode(f)]);const iw=img.width,ih=img.height,s=Math.min(1,480/Math.max(iw,ih));
      c.width=Math.round(iw*s);c.height=Math.round(ih*s);x.drawImage(img,0,0,c.width,c.height);img.close?.();
      const a=analyse(c,c.width,c.height);const p={id:i,name:f.name,file:f,size:f.size,w:iw,h:ih,iw:c.width,ih:c.height,t:meta.t||f.lastModified||Date.now(),tApprox:!meta.t,lat:meta.lat,lon:meta.lon,...a,url:c.toDataURL('image/jpeg',.8)};
      P.push(p);scan.step((i+1)/use.length,p)}
    catch(e){skipped++}
    $('scanS').textContent=`${i+1} of ${use.length} · on your device, nothing is uploaded`;
    if(i%3===0)await new Promise(r=>setTimeout(r,0))}
  scan.off();
  if(!P.length){toast('None of those photos could be opened.');return}
  S.photos=P;S.removed.clear();S.sample=false;S.board=null;S.journal={};HI.clear();
  const d0=new Date(P.reduce((a,p)=>Math.min(a,p.t),Infinity));
  S.trip='My trip, '+d0.toLocaleDateString(undefined,{month:'long',year:'numeric'});$('tripName').value=S.trip;
  post();refreshAll();crewReset();
  toast(`${P.length} photos sorted${skipped?`, ${skipped} skipped`:''}${files.length>MAX?`. The first ${MAX} were used`:''}${heic?`. ${heic} HEIC files skipped`:''}.`);
  go('home');scrollTo(0,0)}
async function loadSample(){
  stopStory();scan.on('Developing the sample trip','Six days in Portugal, painted for you');
  S.photos=await makeSample((f,p)=>scan.step(f,p));scan.off();S.removed.clear();S.sample=true;S.board=null;S.journal={};HI.clear();S.trip='Portugal, May 2026';$('tripName').value=S.trip;post();refreshAll();crewReset()}

/* hi-res source for story/lightbox */
const HI=new Map();
async function hi(p,long=1440){const k=p.id+':'+long;if(HI.has(k))return HI.get(k);let c;
  if(p.file){try{const img=await decode(p.file);const s=Math.min(1,long/Math.max(img.width,img.height));c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close?.()}catch(e){}}
  else if(p.kind)c=paintTo(p,long);
  if(!c){c=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=p.url})}
  if(HI.size>80)HI.delete(HI.keys().next().value);HI.set(k,c);return c}

/* add / drop */
$('addBtn').onclick=()=>$('fileIn').click();
$('fileIn').onchange=e=>{loadFiles(e.target.files);e.target.value=''};
$('dirIn').onchange=e=>{loadFiles(e.target.files);e.target.value=''};
$('sampleBtn').onclick=loadSample;
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;if(a.dataset.act==='add')$('fileIn').click();if(a.dataset.act==='dir')$('dirIn').click();if(a.dataset.act==='sample')loadSample()});
let dragN=0;
addEventListener('dragenter',e=>{if([...e.dataTransfer.types].includes('Files')){dragN++;$('drop').classList.add('on')}});
addEventListener('dragleave',()=>{if(--dragN<=0){dragN=0;$('drop').classList.remove('on')}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',async e=>{e.preventDefault();dragN=0;$('drop').classList.remove('on');
  const items=[...e.dataTransfer.items||[]];const files=[];
  const walk=async en=>{if(!en)return;if(en.isFile)await new Promise(r=>en.file(f=>{files.push(f);r()},r));else if(en.isDirectory){const rd=en.createReader();let batch;do{batch=await new Promise(r=>rd.readEntries(r,()=>r([])));for(const b of batch)await walk(b)}while(batch.length)}};
  if(items.length&&items[0].webkitGetAsEntry){for(const it of items)await walk(it.webkitGetAsEntry())}else files.push(...e.dataTransfer.files);
  loadFiles(files)});
$('tripName').addEventListener('input',e=>{S.trip=e.target.value;storyDirty()});

/* ---------- nav ---------- */
const VIEWS=[['home','Home','i-home'],['library','Library','i-lib'],['clean','Clean up','i-clean'],['map','Route','i-map'],['ask','Search','i-ask'],['story','Story','i-story'],['wrapped','Wrapped','i-wrap'],['split','Expenses','i-split']];
let cur='home';
function renderNav(){const n=cleanQueue().length;$('nav').innerHTML=VIEWS.map(([k,t,i])=>`<button class="nb${k===cur?' on':''}" data-go="${k}" aria-current="${k===cur?'page':'false'}"><svg><use href="#${i}"/></svg>${t}${k==='clean'&&n?`<span class="badge">${n}</span>`:''}</button>`).join('')}
function go(v){if(!VIEWS.some(x=>x[0]===v))v='home';const prev=cur;cur=v;
  const swap=()=>{VIEWS.forEach(([k])=>$('v-'+k).classList.toggle('on',k===v));renderNav();if(prev!==v)scrollTo(0,0);document.querySelector('.bar').style.background='';if(v!=='home')document.body.classList.remove('night','athome');ENTER[v]?.()};
  if(prev!==v&&v!=='story')stopStory();
  if(document.startViewTransition&&!reduce&&prev!==v)document.startViewTransition(swap);else swap();
  if(location.hash.slice(1)!==v)history.replaceState(null,'','#'+v)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){e.preventDefault();go(b.dataset.go)}});
addEventListener('hashchange',()=>go(location.hash.slice(1)));
const ENTER={};
function refreshAll(){VIEWS.forEach(([k])=>REFRESH[k]?.());ENTER[cur]?.()}
const REFRESH={};
