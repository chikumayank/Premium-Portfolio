/* ---------- GROUP TRIPS (hosted site only): one link, everyone adds photos and hearts ---------- */
/* The host is recognised by signing in, everyone else by a key kept in this browser. */
const GP={P:null,key:null,busy:false,sending:null,left:[],quiet:0,timer:0,g:null,host:()=>GP.g?.people.find(x=>x.host)?.name};
const keyAt='trip-member-'+SHARED.slice(0,12);if(SHARED)try{GP.key=localStorage.getItem(keyAt)}catch(e){}
const gapi=(path,o={})=>api('group'+path+(path.includes('?')?'&':'?')+(SHARED?'s='+SHARED:'trip='+GP.trip),{...o,auth:!SHARED,headers:{...o.headers,...(GP.key?{'x-member':GP.key}:{})}});
const gwhy=e=>({closed:'The host has closed this trip for new photos.',join:'Please add your name again.',group_full:'This group is full.',name_taken:'Someone already uses that name. Add an initial.',person_full:'You have added 300 photos, the most one person can add.',trip_full:'This trip is full.',gone:'That photo is no longer here.'}[e?.body?.error]||why(e));

/* ----- keeping up with everyone else ----- */
async function groupStart(must){if(!SHARED&&(!SH.on||!CD.trip))return;GP.trip=CD.trip;GP.P=S.photos;GP.g=null;GP.quiet=0;const fav=SHARED?[]:mineOnly().filter(p=>lovedBy(p).has(GR.me)).map(p=>p.id);
  try{await sync(true)}catch(e){if(must)throw e;return}
  if(!SHARED&&GR.on)for(const id of fav)if(!lovedBy(pById(id)||{}).has(GR.me))love(id,true)}
GP.start=groupStart;GP.sync=()=>sync().catch(()=>{});
async function sync(first){if(GP.busy||GP.sending||!GP.P||GP.P!==S.photos)return;GP.busy=true;const P=S.photos;
  try{const g=await gapi('');if(S.photos!==P||GP.sending)return;
    const known=new Set(P.map(p=>p.id)),ids=new Set(g.photos.map(x=>x[0])),need=g.photos.filter(x=>!known.has(x[0])).map(x=>x[0]),gone=P.filter(p=>p.gm&&!ids.has(p.id)),L=[];
    for(let i=0;i<need.length;i+=100)L.push(...await gapi('/photos',{json:{ids:need.slice(i,i+100)}}));
    await pool(L,8,async p=>{try{const f=await fetch(p.small);if(!f.ok)throw 0;p.url=await b64(await f.blob())}catch(e){p.url=grey(p)}p.gm=true;p.name='';if(p.big){p.src=p.big;p.cloud={photo:p.big}}delete p.small;delete p.big});
    if(S.photos!==P||GP.sending)return;wall(L);applyGroup(g);const act=JSON.stringify([g.photos.length,g.hearts.length,g.people]);if(act!==GP.act){GP.act=act;GP.quiet=0}
    if(L.length||gone.length)settle(()=>{gone.forEach(p=>P.splice(P.indexOf(p),1));P.push(...L)});else if(GP.shown!==act){settle(()=>{},true)}GP.shown=act;
    if(L.length&&!first){const w=[...new Set(L.map(p=>p.who))];landed(w.length>1?w:w[0],L)}
  }finally{GP.busy=false}}
/* new photos shift days and scores; that alone is not a change the host has to save */
function settle(change,light){const mine=!SHARED&&CD.trip,clean=mine&&stateOf()===CD.last;if(light){storyDirty(true);renderNav();REFRESH.library();REFRESH.home?.();REFRESH.group()}else regroup(change);if(!SHARED)S.photos.forEach(p=>p.gm&&CD.up.add(p.id));if(clean)CD.last=stateOf();if(mine)status()}
/* the same goes for naming a stop that a friend's photo created */
window.staysSaved=()=>!SHARED&&CD.trip&&S.photos.some(p=>p.gm)&&stateOf()===CD.last?()=>{CD.last=stateOf()}:null;
function applyGroup(g){GP.g=g;const host=g.people.find(x=>x.host);GR.on=g.adds||g.people.length>1;GR.open=g.adds;if(!GR.on)return;
  GR.host=host?.id||'host';GR.me=g.me||'';GR.people=g.people;if(SHARED&&GP.key&&!g.me)forget();
  GR.hearts=new Map();g.hearts.forEach(([p,w])=>{if(!GR.hearts.has(p))GR.hearts.set(p,new Set());GR.hearts.get(p).add(w)});
  const F=[],sum=(L,word)=>{const m=new Map();L.forEach(([,w,at])=>{const x=m.get(w)||{w,n:0,at:0};x.n++;x.at=Math.max(x.at,at);m.set(w,x)});m.forEach(x=>F.push({w:x.w,at:x.at,t:`${word} ${plural(x.n,'photo')}`}))};sum(g.photos,'added');sum(g.hearts,'loved');GR.feed=F.sort((a,b)=>b.at-a.at)}
function forget(){GP.key=null;try{localStorage.removeItem(keyAt)}catch(e){}}
(function tick(){clearTimeout(GP.timer);GP.timer=setTimeout(async()=>{if(!document.hidden&&GP.P&&(SHARED||CD.user&&CD.trip===GP.trip&&GR.on)){GP.quiet++;await sync().catch(()=>{})}tick()},GP.quiet>40?60000:GP.quiet>12?30000:12000)})();
document.addEventListener('visibilitychange',()=>{if(!document.hidden){GP.quiet=0;if(GR.on&&!GR.demo)GP.sync()}});

/* ----- joining ----- */
GR.askJoin=then=>{pane('Join the trip',`<p>${esc(GP.host()||'Your friend')} invited you to ${esc(S.trip)}. Your name shows next to the photos you add.</p><form id="acF"><label>Your name<input id="acN" maxlength="24" autocomplete="given-name" required></label><button class="btn pri">Join</button></form><p class="fine">No account needed. This browser remembers you.</p>`);$('acN').focus();
  $('acF').onsubmit=async e=>{e.preventDefault();const b=$('acF').querySelector('button');b.disabled=true;oops('');try{const r=await gapi('/join',{json:{name:$('acN').value}});GP.key=r.key;try{localStorage.setItem(keyAt,r.key)}catch(x){}while(GP.busy)await new Promise(r=>setTimeout(r,100));await sync();shut();then?.()}catch(x){oops(gwhy(x));b.disabled=false}}};
GR.send=(p,on)=>{if(!GR.demo&&GR.on)gapi('/love',{json:{photo:p.id,on}}).then(()=>GP.quiet=0,e=>{on?GR.hearts.get(p.id)?.delete(GR.me):GR.hearts.get(p.id)?.add(GR.me);paintLove(p.id);toast(gwhy(e))})};
GR.score=score=>{if(!GR.demo&&GR.on)gapi('/score',{json:{score}}).catch(()=>{})};
GR.link=()=>SHARED?location.origin+'/trip?s='+SHARED:SH.link?shareURL(SH.link.token):'';
GR.invite=()=>shareTrip();
GR.buttons=()=>SHARED?(GR.open?`<button class="btn pri" data-gr="add">Add your photos</button>`:''):`<button class="btn pri" data-gr="invite">Invite your group</button>${GR.open?'<button class="btn" data-gr="add">Add photos</button>':''}`;

/* ----- adding photos ----- */
document.body.insertAdjacentHTML('beforeend','<input type="file" id="gIn" multiple hidden accept="image/*,.heic,.heif,.hif">');
GR.add=()=>{if(GP.sending){toast('Your last photos are still being added.');return}if(!GR.me){GR.askJoin(()=>pane('You are in',`<p>Pick the photos you took. They are sorted into the trip by day and place.</p><button class="btn pri" data-ac="gpick">Choose photos</button>`));return}$('gIn').click()};
Object.assign(DO,{gpick:()=>{shut();$('gIn').click()},gagain:()=>sendAll(GP.left),gkick:async b=>{b.disabled=true;try{await gapi('/kick',{json:{member:b.dataset.m}});await sync();shut()}catch(e){oops(gwhy(e));b.disabled=false}}});
$('gIn').onchange=e=>{const f=[...e.target.files].filter(f=>!isVid(f)),v=e.target.files.length-f.length;e.target.value='';if(v)toast('Only photos can be added to a group for now. Videos were left out.');if(f.length)loadFiles(f,(P,bad)=>{
  const mine=S.photos.filter(p=>whoId(p)===GR.me),new_=P.filter(p=>!mine.some(q=>Math.abs(q.t-p.t)<1000&&ham(p,q)<3));if(!new_.length){toast('You already added those.');return}if(bad)toast(`${plural(bad,'photo')} could not be opened.`);placeFirst(new_,()=>sendAll(new_))})};
/* the person who took them knows best, so ask before sending, but only about what the group's photos cannot answer */
function placeFirst(L,go){const T=S.photos.filter(p=>!p.tApprox),A=S.photos.concat(L).filter(p=>sure(p)).sort((a,b)=>a.t-b.t).map(p=>p.place==null||p.place<0?{...p,place:'x'+p.id}:p),Q=L.filter(p=>p.lat==null&&!guess(p,A)||oddDay(p,T));if(!Q.length)return go();const odd=Q.some(p=>oddDay(p,T));
  setTimeout(()=>askPlace(Q.slice(0,60),(X,f)=>{if(f)X.forEach(p=>{if(f.at&&p.lat==null){p.lat=f.at[0];p.lon=f.at[1]}if(f.day){const [y,m,d]=f.day.split('-').map(Number),n=new Date(p.t);n.setFullYear(y,m-1,d);p.t=n.getTime();p.tDay=true}});go()},{day:odd,skip:'Skip',why:odd?'Some of these have a date that does not match the trip. Photos sent through WhatsApp often lose their place and date.':''}),50)}
const META=['w','h','iw','ih','t','tApprox','tDay','lat','lon','L','Sat','con','hue','avg','sw','mood','lap'];
async function large(p){try{const im=await decode(p.file),s=Math.min(1,2048/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close?.();return await new Promise(r=>c.toBlob(r,'image/jpeg',.86))}catch(e){return null}}
async function sendAll(L){while(GP.busy)await new Promise(r=>setTimeout(r,100));const P=S.photos,sent=[];let err=null,noRoom=false;GP.sending={n:0,of:L.length};GP.left=[];drawSend();if(cur!=='group')go('group');
  await pool(L,matchMedia('(pointer:coarse)').matches?2:3,async p=>{if(err){GP.left.push(p);return}try{
      const big=FS.on?await large(p):null,meta={hash:[...p.hash],z:new Date(p.t).getTimezoneOffset()};META.forEach(k=>{if(p[k]!=null)meta[k]=p[k]});if(meta.lat!=null){meta.lat=Math.round(meta.lat*100)/100;meta.lon=Math.round(meta.lon*100)/100}
      const r=await tryHard(()=>gapi('/add',{json:{meta,size:big?.size||0}}));
      if(r.ticket)await tryHard(()=>api('part?n=1',{method:'PUT',auth:false,headers:{'x-ticket':r.ticket},body:big})).then(()=>tryHard(()=>api('finish',{auth:false,json:{ticket:r.ticket,parts:[]}})));else if(big)noRoom=true;
      await tryHard(()=>gapi('/small?n='+r.photo,{method:'PUT',headers:{'content-type':'image/jpeg'},body:toBlob(p.url)}));
      const q={...p,id:r.photo,who:GR.me,gm:true,name:'',lat:meta.lat,lon:meta.lon};delete q.orig;sent.push(q);GP.sending.n++;drawSend()}
    catch(e){err=e;GP.left.push(p)}});
  GP.sending=null;if(S.photos!==P)return;
  if(sent.length){settle(()=>P.push(...sent));landed(GR.me,sent);if(noRoom&&!SHARED)toast('Your space is full, so some photos were added as small copies only.')}
  drawSend(err);GP.quiet=0;GP.sync()}
function drawSend(err){const s=GP.sending;$('gU').innerHTML=s?`<div class="gsend" role="status"><b>Adding your photos</b><small>${s.n} of ${s.of} · keep this page open</small><div class="meter"><i style="width:${s.n/s.of*100}%"></i></div></div>`:GP.left.length?`<div class="gsend"><b>${plural(GP.left.length,'photo')} not added yet</b><small>${esc(gwhy(err))}</small><button class="btn sm" id="gAgain">Try again</button></div>`:'';if($('gAgain'))$('gAgain').onclick=()=>sendAll(GP.left)}
addEventListener('beforeunload',e=>{if(GP.sending)e.preventDefault()});

/* ----- taking photos and people out ----- */
if(!SHARED)GR.kick=id=>{const n=S.photos.filter(p=>p.who===id).length;pane(`Remove ${nameOf(id)}?`,`<p>This deletes ${n?`the ${plural(n,'photo')} they added, and their hearts`:'them from the group'}. It cannot be undone.</p><button class="btn pri" data-ac="gkick" data-m="${esc(id)}">Remove</button><button class="btn" data-ac="close">Keep</button>`)};
{const was=window.lbExtra;window.lbExtra=p=>was(p)+(p.gm&&!GR.demo&&(p.who===GR.me||!SHARED)?`<button class="btn gdrop" data-gdrop="${p.id}">${p.who===GR.me?'Take my photo out':'Take this photo out'}</button>`:'')}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-gdrop]');if(!b)return;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Delete for everyone?';return}b.disabled=true;try{await gapi('/drop',{json:{photo:+b.dataset.gdrop}});closeLB();await sync();toast('Photo deleted for everyone.')}catch(x){toast(gwhy(x));b.disabled=false}});
/* visitors get the group's own button at the top */
if(SHARED){const f=REFRESH.group;REFRESH.group=()=>{f();const b=$('ownBtn');if(GR.open){b.textContent='Add your photos';b.removeAttribute('href');b.role='button';b.tabIndex=0;b.onclick=e=>{e.preventDefault();GR.add()};b.onkeydown=e=>{if(e.key==='Enter')GR.add()}}}}
