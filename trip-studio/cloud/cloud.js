/* ---------- ACCOUNTS AND SAVED TRIPS (hosted site only) ---------- */
document.documentElement.classList.add('hosted');
const CD={sb:null,user:null,trip:null,ver:0,up:new Set(),last:'',busy:false,clash:false,want:false,ready:false};
const SPLIT0=JSON.stringify(SP);
{const ic=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
 $('addBtn').insertAdjacentHTML('beforebegin',`<button class="btn sm" id="saveBtn" aria-label="Save trip">${ic('<path d="M7 18a4.500 4.500 0 01-.5-9A6 6 0 0118 8a4 4 0 01.5 10M12 20v-8M9 14.500l3-3 3 3"/>')}<span>Save trip</span></button><button class="btn sm" id="meBtn" aria-label="Sign in">${ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>')}<span>Sign in</span></button>`);
 document.body.insertAdjacentHTML('beforeend','<dialog id="acct" aria-labelledby="acH"><div class="ac" id="ac"></div></dialog>')}
const dlg=$('acct'),shut=()=>dlg.close();
const pane=(title,html)=>{$('ac').innerHTML=`<header><h2 id="acH">${esc(title)}</h2><button class="btn ic" data-ac="close" aria-label="Close"><svg><use href="#i-x"/></svg></button></header>${html}<p class="err" id="acE" role="alert" hidden></p>`;if(!dlg.open)dlg.showModal()};
const oops=t=>{const e=$('acE');if(e&&dlg.open){e.textContent=t;e.hidden=!t}else if(t)toast(t)};
function why(e){const m=String(e?.message||e||'');if(!navigator.onLine||/fetch|network/i.test(m))return'No connection. Check your internet and try again.';if(/trip_limit/.test(m))return'You have reached 25 saved trips. Delete one to save another.';if(/rate|too many|seconds/i.test(m))return'Too many tries. Wait a minute, then try again.';if(/expired|invalid.*(otp|token)|otp/i.test(m))return'That code is wrong or has expired. Ask for a new one.';if(/jwt|not signed/i.test(m))return'Please sign in again.';console.error(e);return'That did not work. Please try again.'}
const label=(t,a)=>{$('saveBtn').querySelector('span').textContent=t;$('saveBtn').ariaLabel=a||t};
const ok=r=>{if(r.error)throw r.error;return r.data};
async function pool(list,n,fn){let i=0,bad=null;await Promise.all(Array.from({length:Math.min(n,list.length)},async()=>{while(i<list.length&&!bad){const x=list[i++];try{await fn(x)}catch(e){bad=e}}}));if(bad)throw bad}

/* ----- a trip as plain data ----- */
const KEEP=['id','name','size','w','h','iw','ih','t','tApprox','tDay','lat','lon','L','Sat','con','hue','avg','sw','mood','lap','cap','word','tags','score','score0','blurry','dupOf','day','place'];
const mineOnly=()=>S.photos.filter(p=>!p.gm);
function pack(){const split=JSON.stringify(SP)===SPLIT0?{cur:SP.cur,ppl:['You'],ex:[]}:SP;
  return{v:1,film:{style:ST.style,music:ST.music==='song'?'calm':ST.music,len:ST.len,title:ST.title,sub:ST.sub,clipSound:ST.clipSound},board:S.board,journal:S.journal,removed:[...S.removed],dec:[...CL.dec],fix:S.fix,jk:Object.fromEntries(dayNotes()),fav:mineOnly().filter(p=>lovedBy(p).has(GR.me)).map(p=>p.id),places:S.places.map(p=>p.name),split,
    photos:mineOnly().map(p=>{const o={hash:[...p.hash],z:new Date(p.t).getTimezoneOffset()};KEEP.forEach(k=>{if(p[k]!=null)o[k]=p[k]});if(p.t0!=null)o.t=p.t0;if(p.lent){delete o.lat;delete o.lon}const m=p.vid||p.was;if(m)o.was={live:!!m.live,dur:m.dur,at:m.at||0};const z=sizesOf(p);if(z)o.os=z;return o})}}
const tripName=()=>(S.trip||'').trim().slice(0,120)||'My trip';
const stateOf=()=>JSON.stringify([tripName(),pack()]);
const ymd=t=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const coverId=()=>{const L=live().filter(p=>p.dupOf==null&&!p.gm).sort((a,b)=>b.score-a.score);return(L[0]||mineOnly()[0])?.id??null};
function rowOf(){const H=mineOnly(),T=H.map(p=>p.t);return{name:tripName(),starts:ymd(T.reduce((a,b)=>Math.min(a,b))),ends:ymd(T.reduce((a,b)=>Math.max(a,b))),photo_count:H.length,cover:coverId(),data:pack()}}
/* photo times are wall-clock times: show 9 am as 9 am, wherever the trip is opened */
const wall=P=>P.forEach(p=>{if(p.z!=null)p.t+=(new Date(p.t).getTimezoneOffset()-p.z)*6e4});
function applyTrip(name,d,P){stopStory();freeClips(ST.plan);freeVids();HI.clear();
  S.photos=P;S.sample=false;S.removed=new Set(d.removed||[]);S.board=d.board||null;S.journal=d.journal||{};S.fix=d.fix||{};S.trip=name;$('tripName').value=name;
  const f=d.film||{};ST.title=f.title||'';ST.sub=f.sub||'';$('sT').value=ST.title;$('sS').value=ST.sub;if(STYLES[f.style])ST.style=f.style;if([15,30,60].includes(f.len))ST.len=f.len;ST.clipSound=f.clipSound!==false;$('clipS').ariaPressed=ST.clipSound;
  $('styles').querySelectorAll('button').forEach(x=>x.ariaPressed=x.dataset.s===ST.style);$('lens').querySelectorAll('button').forEach(x=>x.ariaPressed=+x.dataset.l===ST.len);if(MUSIC[f.music]&&f.music!=='song')setMusic(f.music);
  if(d.split?.ppl){SP.cur=d.split.cur;SP.ppl=d.split.ppl;SP.ex=d.split.ex||[];spSave();renderSplit()}
  S.fav=d.fav;S.jk=d.jk;P.forEach(p=>{const n=d.places?.[p.place];if(n&&!p.pname&&!/^Stop \d+$/.test(n))p.pname=String(n)});
  const was=new Map(P.map(p=>[p.id,{score:p.score,blurry:p.blurry,dupOf:p.dupOf??null}]));post();
  S.photos.forEach(p=>{const w=was.get(p.id);if(w.score!=null){p.score=w.score;p.blurry=!!w.blurry;p.dupOf=was.has(w.dupOf)?w.dupOf:null}});
  if(d.jk){S.journal={};S.days.forEach((x,i)=>{const v=d.jk[dateKey(x.t)];if(v)S.journal[i]=v})}
  if(d.places?.length===S.places.length)S.places.forEach((p,i)=>p.name=String(d.places[i]));
  refreshAll();CL.dec.clear();(d.dec||[]).forEach(([k,v])=>CL.dec.set(k,v));renderClean();crewReset();boardNote();go('home')}

/* ----- keep an unsaved trip safe while Google's sign-in page is open ----- */
const idb=(mode,fn)=>new Promise((res,rej)=>{const o=indexedDB.open('trip-studio',1);o.onupgradeneeded=()=>o.result.createObjectStore('kv');o.onerror=()=>rej(o.error);o.onsuccess=()=>{const t=o.result.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=()=>{o.result.close();res(r.result)};t.onerror=t.onabort=()=>{o.result.close();rej(t.error||new Error('storage'))}}});
async function stash(){if(S.sample)return;const mk=files=>({at:Date.now(),name:S.trip,want:CD.want,d:pack(),urls:S.photos.map(p=>[p.id,p.url]),files:files?S.photos.map(p=>[p.id,p.file||null,p.vid||null,p.orig||null]):[]});
  try{await idb('readwrite',s=>s.put(mk(true),'stash'))}catch(e){await idb('readwrite',s=>s.put(mk(false),'stash'))}}
async function unstash(){let k;try{k=await idb('readonly',s=>s.get('stash'));if(!k)return false;await idb('readwrite',s=>s.delete('stash'))}catch(e){return false}
  if(Date.now()-k.at>36e5)return false;const u=new Map(k.urls),f=new Map(k.files.map(x=>[x[0],x]));
  k.d.photos.forEach(p=>{p.url=u.get(p.id);const x=f.get(p.id);if(x?.[1])p.file=x[1];if(x?.[2])p.vid={...x[2],url:null};if(x?.[3])p.orig=x[3]});applyTrip(k.name,k.d,k.d.photos);return k}

/* ----- save ----- */
const toBlob=u=>{const b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:'image/jpeg'})};
const pathOf=(t,id)=>`${CD.user.id}/${t}/${id}.jpg`;
async function saveTrip(){
  if(!CD.sb){pane('Accounts are not switched on yet','<p>Saving trips will work once the site owner connects the database.</p>');return}
  if(S.sample){toast('This is the sample trip. Add your own photos first, then save.');return}
  if(!CD.user){CD.want=true;signIn('Sign in to save this trip');return}
  if(CD.busy)return;if(CD.clash){clash();return}CD.busy=true;const P=S.photos;
  try{const now=stateOf(),row=rowOf();label('Saving…');
    if(!CD.trip){const r=ok(await CD.sb.from('trips').insert(row).select('id,version').single());if(S.photos!==P)return;CD.trip=r.id;CD.ver=r.version;CD.up=new Set();CD.last=now}
    else if(now!==CD.last){const r=ok(await CD.sb.from('trips').update(row).eq('id',CD.trip).eq('version',CD.ver).select('version').maybeSingle());if(S.photos!==P)return;if(!r){CD.clash=true;clash();return}CD.ver=r.version;CD.last=now}
    const t=CD.trip,todo=P.filter(p=>!CD.up.has(p.id));
    if(todo.length){let n=P.length-todo.length;await pool(todo,6,async p=>{if(S.photos!==P)return;ok(await CD.sb.storage.from('previews').upload(pathOf(t,p.id),toBlob(p.url),{contentType:'image/jpeg',upsert:true,cacheControl:'31536000'}));if(S.photos!==P)return;CD.up.add(p.id);label(`Saving ${Math.round(++n/P.length*100)}%`)});
      if(S.photos!==P)return;const r=ok(await CD.sb.from('trips').update({ready:true}).eq('id',t).eq('version',CD.ver).select('version').maybeSingle());if(!r){CD.clash=true;clash();return}CD.ver=r.version;toast('Trip saved. New changes save by themselves.');setTimeout(()=>SH.want?sharePane():offerFull(true),900)}
    CD.failed=0;
  }catch(e){oops(why(e));CD.failed=Date.now()}
  finally{CD.busy=false;status()}}
function status(){label(CD.clash?'Changed elsewhere':!CD.trip?'Save trip':CD.up.size<S.photos.length?'Finish saving':stateOf()===CD.last?'Saved':'Save now')}
const autosave=()=>{if(CD.user&&CD.trip&&!CD.busy&&!CD.clash&&!S.sample&&(!CD.failed||Date.now()-CD.failed>30000)&&CD.up.size===S.photos.length&&stateOf()!==CD.last)return saveTrip()};
setInterval(autosave,4000);document.addEventListener('visibilitychange',()=>{if(document.hidden)autosave()});
function clash(){pane('This trip was changed on another device',`<p>Which version do you want to keep?</p><button class="btn pri" data-ac="theirs">Open the newer version</button><button class="btn" data-ac="mine">Keep what is on this screen</button>`)}
{const was=crewReset;crewReset=()=>{was();CD.trip=null;CD.up=new Set();CD.last='';CD.clash=false;CD.failed=0;label('Save trip')}}

/* ----- open ----- */
const grey=p=>{const c=document.createElement('canvas');c.width=p.iw||480;c.height=p.ih||360;const x=c.getContext('2d');x.fillStyle=rgb(p.avg||[200,210,220]);x.fillRect(0,0,c.width,c.height);return c.toDataURL('image/jpeg',.7)};
const b64=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)});
async function openTrip(id){await autosave();let gone=0,n=0;shut();scan.on('Opening your trip','Fetching your saved photos');
  try{const r=ok(await CD.sb.from('trips').select('id,name,data,version').eq('id',id).single()),P=r.data.photos,have=new Set();
    await pool(P,8,async p=>{const f=await CD.sb.storage.from('previews').download(pathOf(id,p.id));if(f.error){if(!navigator.onLine||!/not.?found|400|404/i.test(f.error.message+f.error.status+(f.error.originalError?.status||'')))throw f.error;p.url=grey(p);gone++}else{p.url=await b64(f.data);have.add(p.id)}scan.step(++n/P.length,n%4?null:p)});
    await attachFull(id,P);wall(P);applyTrip(r.name,r.data,P);CD.trip=id;CD.ver=r.version;CD.up=have;P.forEach(p=>CD.up.add(p.id));CD.last=stateOf();GP.start();
    toast(gone?`Opened. ${plural(gone,'photo')} never finished uploading, so ${gone===1?'it shows':'they show'} as plain colour.`:'Trip opened')}
  catch(e){toast(why(e))}finally{scan.off();status()}}

/* ----- windows ----- */
function signIn(title='Sign in'){if(!CD.sb){saveTrip();return}
  pane(title,`<p>Your trips are saved to your account, so you can open them on any device.</p>${CD.google?'<button class="btn pri" data-ac="google">Continue with Google</button><p class="or">or use your email</p>':''}<form id="acF"><label>Email<input type="email" id="acM" autocomplete="email" required></label><button class="btn">Email me a code</button></form><p class="fine">Saving stores your trip details and a small copy of each photo in your account. You can then choose whether to save the full-size files too.</p>`);
  $('acF').onsubmit=async e=>{e.preventDefault();const email=$('acM').value.trim(),b=e.submitter||$('acF').querySelector('button');b.disabled=true;oops('');
    try{ok(await CD.sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}}));code(email)}catch(x){oops(why(x));b.disabled=false}}}
function code(email){pane('Check your email',`<p>We sent a code to <b>${esc(email)}</b>. It can take a minute, so check spam too.</p><form id="acF"><label>Code<input id="acC" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required></label><button class="btn pri">Sign in</button></form><button class="lnk" data-ac="signin">Use a different email</button>`);$('acC').focus();
  $('acF').onsubmit=async e=>{e.preventDefault();const b=$('acF').querySelector('button');b.disabled=true;oops('');try{ok(await CD.sb.auth.verifyOtp({email,token:$('acC').value.replace(/\D/g,''),type:'email'}))}catch(x){oops(why(x));b.disabled=false}}}
const span=r=>{const f=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});return r.starts===r.ends?f(r.starts):f(r.starts)+' to '+f(r.ends)};
async function myTrips(){confirmOut=false;pane('My trips','<p>Loading…</p>');
  try{const L=ok(await CD.sb.from('trips').select('id,name,starts,ends,photo_count,cover,ready').order('updated_at',{ascending:false}));
    pane('My trips',`${L.length?`<ul class="tl">${L.map(r=>`<li data-id="${r.id}"><img class="cv" alt="" data-cv="${r.cover??''}"><div><b>${esc(r.name)}</b><small>${esc(span(r))} · ${plural(r.photo_count,'photo')}${r.ready?'':' · not finished saving'}<i data-sh="${r.id}"></i></small></div><div class="do">${r.id===CD.trip?'<button class="btn" disabled>Open now</button>':'<button class="btn" data-ac="open">Open</button>'}<button class="btn" data-ac="ask">Delete</button></div></li>`).join('')}</ul>`:'<p>No saved trips yet. Add your photos, then press Save trip.</p>'}<div id="acU"></div>${CD.trip&&FS.on?`<button class="btn" data-ac="full">Full-size files for this trip</button>`:''}<footer><small>Signed in as ${esc(CD.user.email||'your account')}</small><button class="lnk" data-ac="out">Sign out</button><button class="lnk" data-ac="askall">Delete my account</button></footer>`);
    if(SH.on)api('shares').then(L=>L.forEach(id=>{const e=document.querySelector(`[data-sh="${id}"]`);if(e)e.textContent=' · link shared'})).catch(()=>{});
    if(FS.on)api('usage').then(u=>{if($('acU'))$('acU').innerHTML=bar(u)}).catch(()=>{});
    document.querySelectorAll('[data-cv]').forEach(async im=>{const id=im.dataset.cv;if(!id)return im.style.visibility='hidden';const f=await CD.sb.storage.from('previews').download(pathOf(im.closest('li').dataset.id,id));if(f.data){im.onload=()=>URL.revokeObjectURL(im.src);im.src=URL.createObjectURL(f.data)}else im.style.visibility='hidden'})}
  catch(e){oops(why(e))}}
/* files go first, so a failure never leaves photos behind with no trip pointing at them */
async function wipe(id){dropJobs(id);await wipeFull('trip?id='+id);const st=CD.sb.storage.from('previews'),dir=`${CD.user.id}/${id}`;for(let k=0;k<4;k++){const L=ok(await st.list(dir,{limit:1000}));if(!L.length)break;ok(await st.remove(L.map(f=>`${dir}/${f.name}`)))}ok(await CD.sb.from('trips').delete().eq('id',id))}
let confirmOut=false;
const DO={close:shut,signin:()=>signIn(),
  google:async()=>{try{await stash();ok(await CD.sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}}))}catch(e){oops(why(e))}},
  open:b=>openTrip(b.closest('li').dataset.id),
  ask:b=>{b.dataset.ac='del';b.textContent='Delete for good?';b.classList.add('pri')},
  del:async b=>{const id=b.closest('li').dataset.id;b.disabled=true;b.textContent='Deleting…';while(CD.busy)await new Promise(r=>setTimeout(r,200));if(CD.trip===id){CD.trip=null;CD.up=new Set();CD.last=''}try{await wipe(id);await myTrips()}catch(e){oops(why(e));b.disabled=false;b.textContent='Try again'}status()},
  out:async()=>{if(FS.state==='run'&&!confirmOut){confirmOut=true;oops('Full-size files are still being saved. Press Sign out again to stop.');return}resetUp();await autosave();await CD.sb.auth.signOut();location.reload()},
  askall:()=>pane('Delete my account',`<p>This removes your account, all your saved trips and their photo copies. It cannot be undone. Photos on your own device are not touched.</p><label>Type DELETE to confirm<input id="acD" autocomplete="off"></label><button class="btn pri" data-ac="delall">Delete everything</button>`),
  delall:async b=>{if($('acD').value.trim()!=='DELETE'){oops('Type DELETE in capital letters first.');return}b.disabled=true;b.textContent='Deleting…';CD.trip=null;resetUp();try{await wipeFull('account');for(const r of ok(await CD.sb.from('trips').select('id')))await wipe(r.id);ok(await CD.sb.rpc('delete_my_account'));await CD.sb.auth.signOut({scope:'local'});location.reload()}catch(e){oops(why(e));b.disabled=false;b.textContent='Delete everything'}},
  theirs:()=>{const id=CD.trip;CD.clash=true;openTrip(id)},
  mine:async()=>{try{const r=ok(await CD.sb.from('trips').select('version').eq('id',CD.trip).maybeSingle());if(r)CD.ver=r.version;else{CD.trip=null;CD.up=new Set()}CD.last='';CD.clash=false;shut();saveTrip()}catch(e){oops(why(e))}}};
dlg.addEventListener('click',e=>{if(e.target===dlg)return shut();const b=e.target.closest('[data-ac]');if(b)DO[b.dataset.ac](b)});
dlg.addEventListener('close',()=>{if(!CD.user)CD.want=false});
$('saveBtn').onclick=saveTrip;$('meBtn').onclick=()=>CD.user?myTrips():signIn();

/* ----- start ----- */
async function cloudBoot(){const c=window.TRIP_CONFIG||{};if(!c.url||!c.key||!window.supabase)return;CD.google=c.google!==false;
  CD.sb=supabase.createClient(c.url,c.key,{auth:{flowType:'pkce'}});
  const bad=new URLSearchParams(location.search).get('error_description');
  CD.sb.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{const u=s?.user||null,fresh=u&&!CD.user;CD.user=u;$('meBtn').querySelector('span').textContent=u?'My trips':'Sign in';$('meBtn').ariaLabel=u?'My trips':'Sign in';if(fresh&&CD.ready&&dlg.open){const w=CD.want;shut();w?saveTrip():myTrips()}},0));
  await Promise.all([fsBoot(),CD.sb.auth.getSession()]);await new Promise(r=>setTimeout(r,0));const k=await unstash();CD.ready=true;
  if(bad){toast('Sign-in was not completed.');history.replaceState(null,'',location.pathname+location.hash)}else if(k?.want&&CD.user){CD.want=false;saveTrip()}}
