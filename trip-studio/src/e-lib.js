/* ---------- LIBRARY ---------- */
const LIB={by:'day',sort:'time',sel:null};
const what=p=>p.cap||placeName(p)||MOODS[MI[p.mood]].n;
function tileHTML(p){return`<figure class="tile" tabindex="0" data-id="${p.id}" style="--k:${clamp(p.iw/p.ih,.56,1.9).toFixed(3)}"><img src="${p.url}" alt="${esc(what(p))}, ${esc(fmtDate(p.t))}" loading="lazy" decoding="async">${p.vid?`<span class="mv">${isLive(p)?'Live':secs(p.vid.dur)}</span>`:''}<div class="tg">${esc(what(p))}<span>${GR.on?esc(nameOf(whoId(p)))+', ':''}${dayName(p.day)}, ${fmtTime(p.t)}</span></div>${badge(p)}</figure>`}
function bestSet(){const L=live().filter(p=>p.dupOf==null&&!p.blurry).sort((a,b)=>b.score-a.score);return new Set(L.slice(0,Math.max(5,Math.round(L.length*.12))).map(p=>p.id))}
function renderLib(){const L=live(),B=bestSet();let groups;
  if(LIB.by==='mood')groups=MOODS.map(m=>({k:m.k,n:m.n,f:p=>p.mood===m.k}));
  else if(LIB.by==='day')groups=S.days.map((d,i)=>({k:'d'+i,n:'Day '+(i+1),sub:[d.place>=0?S.places[d.place].name:'',fmtDate(d.t)].filter(Boolean).join(', '),f:p=>p.day===i}));
  else groups=S.places.map((pl,i)=>({k:'p'+i,n:pl.name,f:p=>p.place===i})).concat(L.some(p=>p.place<0)?[{k:'p-',n:'No location',f:p=>p.place<0}]:[]);
  const srt=LIB.sort==='best'?(a,b)=>b.score-a.score:(a,b)=>a.t-b.t;
  groups.forEach(g=>g.list=L.filter(g.f).sort(srt));groups=groups.filter(g=>g.list.length);
  const extra=[['*best','Best shots',p=>B.has(p.id)],['*love','Loved',p=>loves(p)>0],...(GR.on&&GR.people.length>1?GR.people.map(x=>['w'+x.id,nameOf(x.id),p=>whoId(p)===x.id]):[]),['*vid','Videos',isClip],['*live','Live Photos',isLive]].map(([k,n,f])=>({k,n,list:L.filter(f).sort(srt)})).filter(g=>g.list.length);
  const all=[...groups,...extra];if(LIB.sel&&!all.some(g=>g.k===LIB.sel))LIB.sel=null;
  $('libChips').innerHTML=`<div class="chips"><button class="chip" data-g="" aria-pressed="${!LIB.sel}">All <b>${L.length}</b></button>${[...extra,...groups].map(g=>`<button class="chip" data-g="${g.k}" aria-pressed="${LIB.sel===g.k}">${esc(g.n)} <b>${g.list.length}</b></button>`).join('')}</div>`;
  const q=cleanQueue();$('libNudge').innerHTML=q.length&&!LIB.sel?`<div class="nudge"><div>${q.slice(0,3).map(p=>`<img src="${p.url}" alt="">`).join('')}</div><p>${q.length} near-duplicate or blurry ${q.length===1?'shot':'shots'} <span>to look through</span></p><button class="btn sm" data-go="clean">Review</button></div>`:'';
  const show=LIB.sel?all.filter(g=>g.k===LIB.sel):groups;LIB.ids=show.flatMap(g=>g.list.map(p=>p.id));
  $('libGrid').innerHTML=show.length?show.map(g=>`<div class="gh"><h2>${esc(g.n)}</h2><span>${esc(g.sub||'')}</span></div><div class="just">${g.list.map(tileHTML).join('')}</div>`).join(''):'<div class="empty">No photos here yet.</div>'}
$('dens').oninput=e=>document.documentElement.style.setProperty('--h',e.target.value+'px');
REFRESH.library=renderLib;
$('libChips').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;LIB.sel=b.dataset.g||null;renderLib()};
document.querySelectorAll('#v-library [data-by]').forEach(b=>b.onclick=()=>{LIB.by=b.dataset.by;LIB.sel=null;document.querySelectorAll('#v-library [data-by]').forEach(x=>x.ariaPressed=x===b);renderLib()});
document.querySelectorAll('#v-library [data-sort]').forEach(b=>b.onclick=()=>{LIB.sort=b.dataset.sort;document.querySelectorAll('#v-library [data-sort]').forEach(x=>x.ariaPressed=x===b);renderLib()});
const gridOpen=(el,getIds)=>{el.addEventListener('click',e=>{const t=e.target.closest('.tile');if(t)openLB(+t.dataset.id,getIds())});el.addEventListener('keydown',e=>{const t=e.target.closest('.tile');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openLB(+t.dataset.id,getIds())}})};
gridOpen($('libGrid'),()=>LIB.ids);

/* ---------- LIGHTBOX ---------- */
const LBs={ids:[],i:0,from:null};
/* a tapped photo grows into the viewer, and shrinks back to its place */
const thumbOf=id=>[...document.querySelectorAll(`.view.on [data-id="${id}"],.view.on [data-id="${id}"] img`)].filter(e=>e.tagName==='IMG').find(e=>{const r=e.getBoundingClientRect();return r.width&&r.bottom>60&&r.top<innerHeight});
function morph(from,swap,to){if(!document.startViewTransition||reduce||!from())return swap();const a=from();a.style.viewTransitionName='ph';let b;const t=document.startViewTransition(()=>{a.style.viewTransitionName='';swap();b=to();if(b)b.style.viewTransitionName='ph'});t.ready.catch(()=>{});t.finished.catch(()=>{}).then(()=>{if(b)b.style.viewTransitionName=''})}
function openLB(id,ids){LBs.ids=ids&&ids.length?[...ids]:live().map(p=>p.id);LBs.i=Math.max(0,LBs.ids.indexOf(id));LBs.from=document.activeElement;
  morph(()=>thumbOf(id),()=>{$('lb').classList.add('on');document.body.style.overflow='hidden';strip();showLB();$('lbX').focus({preventScroll:true})},()=>$('lbI'))}
const strip=()=>{$('lbS').innerHTML=LBs.ids.map((id,i)=>`<button data-i="${i}" aria-label="Photo ${i+1}"><img src="${pById(id).url}" alt="" loading="lazy"></button>`).join('')};
$('lbS').onclick=e=>{const b=e.target.closest('[data-i]');if(b){LBs.i=+b.dataset.i;showLB(true)}};
$('lbF').onclick=()=>{$('lbF').ariaPressed=$('lb').classList.toggle('info')};
async function showLB(anim){const p=pById(LBs.ids[LBs.i]);if(!p)return;const im=$('lbI');im.src=p.url;im.width=p.w;im.height=p.h;im.style.width='auto';im.alt=what(p);$('lbB').src=p.url;lbLove(p);$('lbT').textContent=what(p);$('lbM').textContent=[fmtDate(p.t)+', '+fmtTime(p.t),p.cap?placeName(p):'',GR.on?'Added by '+(whoId(p)===GR.me?'you':nameOf(whoId(p))):'',p.by?'Photo by '+p.by:''].filter(Boolean).join(' · ');lbVideo(p);
  const sb=[...$('lbS').children];sb.forEach((b,i)=>b.classList.toggle('on',i===LBs.i));const on=sb[LBs.i];if(on)$('lbS').scrollTo({left:on.offsetLeft-$('lbS').clientWidth/2+35,behavior:anim&&!reduce?'smooth':'auto'});
  if(anim&&!reduce)im.animate([{opacity:.2},{opacity:1}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
  if(!isClip(p)){const u=full(p),n=new Image();n.src=u;n.decode().then(()=>{if(LBs.ids[LBs.i]===p.id)im.src=u}).catch(()=>{})}
  const sim=live().filter(x=>x.id!==p.id).map(x=>[x,ham(p,x)+Math.abs(MI[x.mood]-MI[p.mood])]).sort((a,b)=>a[1]-b[1]).slice(0,6).map(a=>a[0]);
  const dup=p.dupOf!=null?pById(p.dupOf):null;
  $('lbInfo').innerHTML=`<h3>${esc(what(p))}</h3><p class="fine" style="margin:0 0 16px">${esc(p.name||'')}</p>
   ${p.tags?.length?`<p class="fine">${esc(p.tags.join(', '))}</p>`:''}
   <div class="row"><span>When</span><b>${fmtDate(p.t)}, ${fmtTime(p.t)}${p.t0!=null?' (you chose the day)':p.tDay?' (day it was sent)':p.tApprox?' (file date)':''}</b></div>
   <div class="row"><span>Day</span><b>${dayName(p.day)}</b></div>
   <div class="row"><span>Place</span><b>${p.place>=0?esc(placeName(p)+howPlaced(p)):'No location'}</b></div>
   ${!SHARED?`<button class="btn" data-fix="${p.id}" style="width:100%;margin:6px 0">${p.place<0?'Add the place':'Change place or day'}</button>`:''}
   ${p.lat!=null&&!p.lent&&!SHARED?`<div class="row"><span>GPS</span><b>${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}</b></div>`:''}
   ${p.vid?`<div class="row"><span>${isLive(p)?'Live Photo':'Video'}</span><b>${isLive(p)?p.vid.dur.toFixed(1)+' s of motion':secs(p.vid.dur)}</b></div>`:''}
   <div class="row"><span>Light</span><b>${MOODS[MI[p.mood]].n}</b></div>
   ${SHARED?'':`<div class="row"><span>Sharpness</span><b>${Math.round(p.sharp*100)}/100${p.blurry?' · blurry':''}</b></div>
   <div class="row"><span>Photo score</span><b>${Math.round(clamp(p.score,0,1)*100)}/100</b></div>
   ${dup?`<div class="row"><span>Duplicate of</span><b>a sharper shot</b></div>`:''}`}
   <div class="sw">${p.sw.slice(0,6).map(c=>`<i style="background:${rgb(c)}"></i>`).join('')}</div>
   ${window.lbExtra?.(p)||''}
   <p class="fine" style="margin-top:22px">Similar photos</p><div class="sim">${sim.map(x=>`<img src="${x.url}" data-id="${x.id}" alt="Similar photo">`).join('')}</div>`;
  $('lbP').disabled=LBs.i<=0;$('lbN').disabled=LBs.i>=LBs.ids.length-1}
function lbVideo(p){const v=$('lbV'),b=$('lbL');if(v.src)dropVideo(v);v.hidden=!isClip(p);v.controls=isClip(p);$('lbI').hidden=isClip(p);b.hidden=!isLive(p);v.onended=null;
  if(isClip(p)){v.poster=p.url;v.src=vidURL(p);if(!reduce)v.play().catch(()=>{})}}
$('lbL').onclick=()=>{const p=pById(LBs.ids[LBs.i]),v=$('lbV');if(!p?.vid)return;const end=()=>{v.pause();v.hidden=true;$('lbI').hidden=false;$('lbL').textContent='Play Live'};if(!v.hidden)return end();
  v.poster=p.url;if(!v.src)v.src=vidURL(p);v.currentTime=0;v.hidden=false;$('lbI').hidden=true;$('lbL').textContent='Stop';v.onended=end;v.play().catch(end)};
function closeLB(){const id=LBs.ids[LBs.i];if($('lbV').src)dropVideo($('lbV'));if(!$('lb').classList.contains('on'))return;morph(()=>$('lbI').hidden||!thumbOf(id)?null:$('lbI'),()=>{$('lb').classList.remove('on');document.body.style.overflow='';LBs.from?.focus?.({preventScroll:true})},()=>thumbOf(id))}
$('lbX').onclick=closeLB;$('lbP').onclick=()=>{if(LBs.i>0){LBs.i--;showLB()}};$('lbN').onclick=()=>{if(LBs.i<LBs.ids.length-1){LBs.i++;showLB()}};
$('lbInfo').onclick=e=>{const im=e.target.closest('[data-id]');if(im){const id=+im.dataset.id;if(!LBs.ids.includes(id)){LBs.ids.push(id);strip()}LBs.i=LBs.ids.indexOf(id);showLB(true)}};
$('lb').addEventListener('click',e=>{if(e.target.classList.contains('lbimg'))closeLB()});
addEventListener('keydown',e=>{if(!$('lb').classList.contains('on'))return;if(e.key==='Escape')closeLB();if(e.key==='i')$('lbF').click();if(e.key==='ArrowLeft')$('lbP').click();if(e.key==='ArrowRight')$('lbN').click()});
(()=>{let sx=null;$('lb').addEventListener('touchstart',e=>sx=e.target.closest('#lbS,.lbinfo')?null:e.touches[0].clientX,{passive:true});$('lb').addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>60)(dx<0?$('lbN'):$('lbP')).click();sx=null})})();

/* ---------- CLEAN UP ---------- */
const CL={dec:new Map(),hist:[]};
function cleanQueue(){return S.photos.filter(p=>(p.dupOf!=null||p.blurry)&&!CL.dec.has(p.id))}
function cleanAll(){return S.photos.filter(p=>p.dupOf!=null||p.blurry)}
function renderClean(){const q=cleanQueue(),all=cleanAll(),done=all.length-q.length;
  $('cDone').textContent=`${done} / ${all.length}`;$('cBar').style.width=(all.length?done/all.length*100:100)+'%';
  $('cLeft').textContent=q.length?`${q.length} left to review`:'All reviewed';
  const del=[...CL.dec].filter(([,v])=>v==='del').map(([k])=>pById(k));$('cDel').textContent=del.length;
  $('cMb').textContent=del.length?`About ${(del.reduce((a,p)=>a+(p.size||0),0)/1048576).toFixed(0)} MB you could free up`:'Nothing yet';
  $('cList').disabled=!del.length;
  const deck=$('deck');
  if(!q.length){deck.innerHTML=`<div class="done"><h3 style="font-size:44px;margin:0 0 12px">${all.length?'All clean.':'Nothing to clean.'}</h3><p style="color:var(--mute)">${all.length?`${del.length} marked to remove. They are hidden from your library, map and story.`:'No near-duplicates or blurry shots were found.'}</p></div>`;$('acts').style.visibility=CL.hist.length?'visible':'hidden';renderNav();return}
  $('acts').style.visibility='visible';
  deck.innerHTML=q.slice(0,3).reverse().map((p,k,arr)=>{const depth=arr.length-1-k;const keep=p.dupOf!=null?pById(p.dupOf):null;
    return`<div class="sc" data-id="${p.id}" style="transform:translateY(${depth*14}px) scale(${1-depth*.05});z-index:${10-depth};${depth?'filter:brightness(.6)':''}"><img src="${p.url}" alt=""><span class="st k">Keep</span><span class="st d">Remove</span>
      <div class="why">${keep?`<img src="${keep.url}" alt="The sharper shot">`:''}<div><b>${keep?'Near-duplicate':'Looks blurry'}</b><small>${keep?`The small one is sharper (${Math.round(keep.sharp*100)} vs ${Math.round(p.sharp*100)}).`:`Sharpness ${Math.round(p.sharp*100)}/100. ${fmtTime(p.t)}, ${dayName(p.day)}.`}</small></div></div></div>`}).join('');
  bindSwipe(deck.lastElementChild);renderNav()}
function decide(id,v){const p=pById(id);CL.dec.set(id,v);CL.hist.push(id);if(v==='del')S.removed.add(id);else S.removed.delete(id);S.ver++}
function fling(v){const c=$('deck').querySelector('.sc:last-child');if(!c)return;c.style.transition='transform .45s cubic-bezier(.3,.7,.3,1),opacity .45s';c.style.transform=`translate(${v==='del'?-140:140}%,-6%) rotate(${v==='del'?-24:24}deg)`;c.style.opacity=0;decide(+c.dataset.id,v);setTimeout(()=>{renderClean();dirtyLive()},260)}
function bindSwipe(c){if(!c)return;let x0=null,dx=0;const kS=c.querySelector('.st.k'),dS=c.querySelector('.st.d');
  c.addEventListener('pointerdown',e=>{x0=e.clientX;dx=0;c.setPointerCapture(e.pointerId);c.style.transition='none'});
  c.addEventListener('pointermove',e=>{if(x0==null)return;dx=e.clientX-x0;c.style.transform=`translateX(${dx}px) rotate(${dx/18}deg)`;kS.style.opacity=clamp(dx/100,0,1);dS.style.opacity=clamp(-dx/100,0,1)});
  const end=()=>{if(x0==null)return;x0=null;if(Math.abs(dx)>100)fling(dx>0?'keep':'del');else{c.style.transition='transform .4s var(--spring)';c.style.transform='';kS.style.opacity=dS.style.opacity=0}};
  c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end)}
$('acts').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;if(b.dataset.c==='undo'){const id=CL.hist.pop();if(id==null)return;CL.dec.delete(id);S.removed.delete(id);S.ver++;renderClean();dirtyLive()}else fling(b.dataset.c)};
addEventListener('keydown',e=>{if(cur!=='clean'||e.target.closest('input'))return;if(e.key==='ArrowLeft')fling('del');if(e.key==='ArrowRight')fling('keep');if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();$('acts').querySelector('[data-c=undo]').click()}});
$('cList').onclick=()=>{const del=[...CL.dec].filter(([,v])=>v==='del').map(([k])=>pById(k));const txt='Photos marked to remove in Trip Studio\n'+'('+del.length+' files)\n\n'+del.map(p=>p.name+(isLive(p)&&p.vid.file?'\n'+p.vid.file.name:'')).join('\n')+'\n';save('photos-to-remove.txt',new Blob([txt],{type:'text/plain'}))};
REFRESH.clean=()=>{CL.dec.clear();CL.hist=[];renderClean()};ENTER.clean=renderClean;
let liveT=0;function dirtyLive(){clearTimeout(liveT);liveT=setTimeout(()=>{const L=live();$('tripMeta').textContent=`${countText(L)}${S.sample?' · sample':''}`;['home','library','map','wrapped'].forEach(k=>REFRESH[k]?.());storyDirty(true)},300)}
