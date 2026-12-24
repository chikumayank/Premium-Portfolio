/* ---------- scan overlay ---------- */
const scan={on(t,s){$('scan').classList.add('on');$('scanT').textContent=t;$('scanS').textContent=s;$('scanN').textContent='0';$('scanI').removeAttribute('src');this.n=0;this.last=0;$('scanC').style.width=0},
 step(f,p){this.n++;$('scanN').textContent=this.n;$('scanC').style.width=f*100+'%';const now=performance.now();if(p&&now-this.last>260){this.last=now;$('scanI').src=p.url}},
 off(){$('scan').classList.remove('on')}};

/* ---------- real files ---------- */
const OK=/\.(jpe?g|png|webp|gif|avif|bmp|hei[cf]|hif)$/i;
/* iPhone HEIC: Safari opens it by itself; elsewhere a decoder in heic/ does, loaded only when needed */
const isHeic=async f=>{try{const b=new Uint8Array(await f.slice(0,64).arrayBuffer()),s=String.fromCharCode(...b);return s.slice(4,8)==='ftyp'&&/hei[cxms]|hev[cxms]|mif1|msf1/.test(s.slice(8))}catch(e){return false}};
const HEIC={own:null,ws:[],q:[],n:0,max:Math.max(1,Math.min(matchMedia('(pointer:coarse)').matches?2:4,(navigator.hardwareConcurrency||4)-1)),
  open(file){return new Promise((ok,no)=>{this.q.push({id:++this.n,file,ok,no});this.pump()})},
  pump(){while(this.q.length){let w=this.ws.find(w=>!w.job);if(!w){if(this.ws.length>=this.max)return;try{w=this.spawn()}catch(e){this.q.shift().no(e);continue}}
    const j=w.job=this.q.shift();w.tm=setTimeout(()=>this.drop(w,'slow'),90000);w.k.postMessage({id:j.id,file:j.file,max:2048})}},
  spawn(){const w={k:new Worker('heic/worker.js')};w.k.onmessage=({data:d})=>{const j=w.job;if(!j||d.id!==j.id)return;clearTimeout(w.tm);w.job=null;d.err?j.no(new Error(d.err)):j.ok(d);this.pump()};w.k.onerror=e=>{e.preventDefault?.();this.drop(w,'crash')};this.ws.push(w);return w},
  drop(w,why){clearTimeout(w.tm);w.k.terminate();this.ws=this.ws.filter(x=>x!==w);w.job?.no(new Error(why));w.job=null;this.pump()},
  end(){this.ws.forEach(w=>{if(!w.job)w.k.terminate()});this.ws=this.ws.filter(w=>w.job)}};
async function decodeHeic(f){
  if(HEIC.own!==false&&window.createImageBitmap){try{const b=await createImageBitmap(f);HEIC.own=true;return b}catch(e){HEIC.own=HEIC.own||false}}
  const d=await HEIC.open(f);let blob=d.blob;
  if(!blob){const c=document.createElement('canvas'),s=Math.min(1,2048/Math.max(d.w,d.h)),o=document.createElement('canvas');c.width=d.dw;c.height=d.dh;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.px),d.dw,d.dh),0,0);o.width=Math.round(d.w*s);o.height=Math.round(d.h*s);o.getContext('2d').drawImage(c,0,0,o.width,o.height);blob=await new Promise(r=>o.toBlob(r,'image/jpeg',.92))}
  const b=await createImageBitmap(blob);b.orig={w:d.w,h:d.h,blob};return b}
async function decode(file){
  if(await isHeic(file))return decodeHeic(file);
  if(window.createImageBitmap){try{return await createImageBitmap(file)}catch(e){}}
  return new Promise((res,rej)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{res(i)};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('decode'))};i.src=u})}
async function loadFiles(list,sink){const soft=sink?'getting them ready to add':'on your device, nothing is uploaded';
  const imgs=[...list].filter(f=>!isVid(f)&&(f.type.startsWith('image/')||OK.test(f.name))),byStem=new Map();
  imgs.forEach(f=>{const k=stem(f);if(!byStem.has(k)||/hei[cf]$/i.test(f.name))byStem.set(k,f)});
  const motion=new Map(),clips=[];let still=0,noPlay=0;[...list].filter(isVid).forEach(f=>{const im=byStem.get(stem(f));if(im&&!motion.has(im)&&f.size<4e7)motion.set(im,f);else clips.push(f)});
  const files=[...imgs,...clips];
  if(!files.length){toast('No photos or videos found in that selection.');return}
  const MAX=sink?300:800;const use=files.slice(0,MAX);
  stopStory();scan.on(clips.length?'Reading your photos and videos':'Reading your photos',`0 of ${use.length} · ${soft}`);
  const P=[];let skipped=0;const jobs=[],ahead=files.some(f=>/hei[cf]|hif$/i.test(f.name+f.type))?HEIC.max:1;
  const job=i=>{if(i<use.length&&!jobs[i]&&!isVid(use[i])){jobs[i]=Promise.all([exif(use[i]),decode(use[i])]);jobs[i].catch(()=>{})}return jobs[i]};
  const c=document.createElement('canvas'),x=c.getContext('2d');
  for(let i=0;i<use.length;i++){const f=use[i];
    try{if(isVid(f)){const r=await readVideo(f);const p={id:i,name:f.name,file:r.still,size:f.size,w:r.W,h:r.H,iw:r.iw,ih:r.ih,t:r.meta.t||f.lastModified||Date.now(),tApprox:!r.meta.t,lat:r.meta.lat,lon:r.meta.lon,...r.a,url:r.url,vid:{file:f,dur:r.dur,at:r.at,live:false}};P.push(p);scan.step((i+1)/use.length,p);$('scanS').textContent=`${i+1} of ${use.length} · ${soft}`;continue}
      const [meta,img]=await(()=>{for(let k=0;k<=ahead;k++)job(i+k);return job(i)})();jobs[i]=1;const iw=img.width,ih=img.height,s=Math.min(1,480/Math.max(iw,ih));
      c.width=Math.round(iw*s);c.height=Math.round(ih*s);x.drawImage(img,0,0,c.width,c.height);img.close?.();
      const a=analyse(c,c.width,c.height);const p={id:i,name:f.name,file:img.orig?.blob||f,orig:f,size:f.size,w:img.orig?.w||iw,h:img.orig?.h||ih,iw:c.width,ih:c.height,t:meta.t||f.lastModified||Date.now(),tApprox:!meta.t,lat:meta.lat,lon:meta.lon,...a,url:c.toDataURL('image/jpeg',.8)};
      const mf=motion.get(f);if(mf){try{const l=await readLive(mf);if(l.dur<=6){p.vid=l;p.size+=mf.size;if(!meta.t&&l.meta.t){p.t=l.meta.t;p.tApprox=false}if(p.lat==null&&l.meta.lat!=null){p.lat=l.meta.lat;p.lon=l.meta.lon}}else if(use.length<MAX)use.push(mf)}catch(e){still++}}
      P.push(p);scan.step((i+1)/use.length,p)}
    catch(e){isVid(f)?noPlay++:skipped++;jobs[i]=1}
    $('scanS').textContent=`${i+1} of ${use.length} · ${soft}`;
    if(i%3===0)await new Promise(r=>setTimeout(r,0))}
  scan.off();HEIC.end();
  P.forEach(dateFromName);if(!P.length){toast(noPlay?'This browser cannot play those videos. Try Safari, or save them as H.264 MP4.':'None of those files could be opened.');return}
  if(sink)return sink(P,skipped);stopStory();freeClips(ST.plan);freeVids();S.photos=P;S.removed.clear();S.sample=false;S.board=null;S.journal={};S.fix={};HI.clear();
  const d0=new Date(P.reduce((a,p)=>Math.min(a,p.t),Infinity));
  S.trip='My trip, '+d0.toLocaleDateString(undefined,{month:'long',year:'numeric'});$('tripName').value=S.trip;
  post();refreshAll();crewReset();
  const lv=P.filter(isLive).length;
  toast(`${countText(P)} sorted${lv?`, ${lv} of them Live`:''}${skipped?`. ${plural(skipped,'photo')} could not be opened`:''}${files.length>MAX?`. The first ${MAX} were used`:''}${noPlay?`. ${plural(noPlay,'video')} skipped: this browser can't play that format, but Safari may`:''}${still?`. ${plural(still,'Live Photo')} kept as a still`:''}.`);
  go('home');scrollTo(0,0)}
async function loadSample(){
  stopStory();const first=!S.photos.length;if(!first)scan.on('Opening the sample trip','Eight days in Japan');
  let smp;try{smp=await makeSample((f,p,n,N)=>{if(first)$('hP').textContent=`Loading ${n} of ${N} photos`;else scan.step(f,p)})}catch(e){console.error(e);scan.off();$('hP').textContent='The sample trip did not load. You can still add your own photos.';return}
  freeClips(ST.plan);freeVids();S.photos=smp;scan.off();S.removed.clear();S.sample=true;S.board=null;S.journal={};S.fix={};HI.clear();S.trip='Japan, April 2026';$('tripName').value=S.trip;post();refreshAll();crewReset()}
/* the sharpest picture we have, as an address for an <img> */
const full=p=>p.src||(p.file?p._u||(p._u=URL.createObjectURL(p.file)):p.url);

/* hi-res source for story/lightbox */
const HI=new Map();
async function hi(p,long=1440){const k=p.id+':'+long;if(HI.has(k))return HI.get(k);let c;
  const f=p.file||(p.src&&await fetch(p.src).then(r=>r.ok?r.blob():null).catch(()=>null));
  if(f){try{const img=await decode(f);const s=Math.min(1,long/Math.max(img.width,img.height));c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close?.()}catch(e){}}
  if(!c){c=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=p.url})}
  if(HI.size>80)HI.delete(HI.keys().next().value);HI.set(k,c);return c}

/* add / drop */
$('addBtn').onclick=()=>GR.on&&GR.open&&!GR.demo&&GR.add?GR.add():$('fileIn').click();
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
  const walk=async en=>{if(!en)return;if(en.isFile)await new Promise(r=>en.file(f=>{f._dir=en.fullPath.replace(/[^/]*$/,'');files.push(f);r()},r));else if(en.isDirectory){const rd=en.createReader();let batch;do{batch=await new Promise(r=>rd.readEntries(r,()=>r([])));for(const b of batch)await walk(b)}while(batch.length)}};
  if(items.length&&items[0].webkitGetAsEntry){for(const it of items)await walk(it.webkitGetAsEntry())}else files.push(...e.dataTransfer.files);
  loadFiles(files)});
$('tripName').addEventListener('input',e=>{S.trip=e.target.value;storyDirty()});

/* ---------- nav ---------- */
const VIEWS=[['home','Trip'],['library','Photos'],['map','Map'],['story','Film'],['group','Group'],['ask','Search'],['clean','Clean up'],['wrapped','Recap'],['split','Expenses']];
let cur='home';
function renderNav(){const n=cleanQueue().length;$('nav').innerHTML=VIEWS.slice(0,5).filter(([k])=>k!=='group'||!SHARED||GR.on).map(([k,t])=>`<button class="nb${k===cur?' on':''}" data-go="${k}" aria-current="${k===cur?'page':'false'}">${t}</button>`).join('');$('cnt').textContent=n||''}
function go(v){if(!VIEWS.some(x=>x[0]===v)||SHARED&&(v==='clean'||v==='split'||v==='group'&&!GR.on))v='home';const prev=cur;cur=v;
  const swap=()=>{VIEWS.forEach(([k])=>$('v-'+k).classList.toggle('on',k===v));renderNav();document.body.classList.toggle('solid',v!=='home'&&v!=='map');if(prev!==v)scrollTo(0,0);ENTER[v]?.()};
  if(prev!==v&&v!=='story')stopStory();
  if(document.startViewTransition&&!reduce&&prev!==v)document.startViewTransition(swap).ready.catch(()=>{});else swap();
  if(location.hash.slice(1)!==v)history.replaceState(null,'','#'+v)}
const moreMenu=on=>{$('more').hidden=!on;$('moreBtn').ariaExpanded=on};
$('moreBtn').onclick=e=>{e.stopPropagation();moreMenu($('more').hidden)};document.addEventListener('click',()=>moreMenu(false));addEventListener('keydown',e=>{if(e.key==='Escape')moreMenu(false);
  if((e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key==='k'))&&!e.target.closest('input,select,dialog')&&!$('lb').classList.contains('on')){e.preventDefault();go('ask')}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){e.preventDefault();go(b.dataset.go)}});
addEventListener('hashchange',()=>go(location.hash.slice(1)));
const ENTER={};
function refreshAll(){grSync();VIEWS.forEach(([k])=>REFRESH[k]?.());ENTER[cur]?.()}
const REFRESH={};
