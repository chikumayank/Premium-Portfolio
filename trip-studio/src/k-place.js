/* ---------- PLACES AND DAYS FOR PHOTOS THAT ARRIVE WITHOUT THEM ----------
   S.fix[id] = {at:[lat,lon,name], day:'2025-03-01'} is what a person told us. p.lent = its position came from there.
   p.near = {id,m}: the place is worked out from a photo taken around the same time, by anyone in the group. */
const sure=p=>!p.tApprox&&p.lat!=null&&!p.lent;
/* dates hidden in file names: cameras write the moment, WhatsApp only the day it was sent */
function nameDate(n){let m=/^(?:IMG|VID)-(20\d\d)(\d\d)(\d\d)-WA/i.exec(n)||/^WhatsApp .*?(20\d\d)-(\d\d)-(\d\d) at/i.exec(n);const wa=!!m;m=m||/(?:^|\D)(20\d\d)(\d\d)(\d\d)[-_ ](\d\d)(\d\d)(\d\d)(?!\d{4})/.exec(n);if(!m)return null;
  const [y,mo,d,h,mi,s]=m.slice(1).map(Number),t=new Date(y,mo-1,d,wa?12:h,wa?0:mi,wa?0:s);if(t.getMonth()!==mo-1||t.getDate()!==d||!wa&&(h>23||mi>59||s>59)||t>Date.now()+864e5)return null;return{t:t.getTime(),wa}}
function dateFromName(p){if(!p.tApprox)return p;const d=nameDate(p.name||'');if(d){p.t=d.t;if(d.wa)p.tDay=true;else p.tApprox=false}return p}
/* runs before sorting */
function useFixes(P){P.forEach(p=>{if(p.t0!=null){p.t=p.t0;p.t0=null}if(p.lent){p.lat=p.lon=null;p.lent=false}const f=S.fix[p.id];if(!f)return;
  if(f.day){const [y,m,d]=f.day.split('-').map(Number),n=new Date(p.t);p.t0=p.t;n.setFullYear(y,m-1,d);p.t=n.getTime()}
  if(f.at){if(p.lat==null){p.lat=f.at[0];p.lon=f.at[1];p.lent=true;p.pname=p.pname||f.at[2]}}})}
/* runs after places are known. A = photos with a sure place and time, in order */
function guess(p,A){if(!A.length)return null;const day=dateKey(p.t);
  if(p.tApprox||p.t0!=null){const D=p.tDay||p.t0!=null?A.filter(a=>dateKey(a.t)===day):[];return D.length>1&&D.every(a=>a.place===D[0].place)?{id:D[0].id,place:D[0].place,m:null}:null}
  let a=null,b=null;for(const x of A){if(x.t<=p.t)a=x;else{b=x;break}}
  const da=a?p.t-a.t:Infinity,db=b?b.t-p.t:Infinity,n=da<=db?a:b,d=Math.min(da,db),same=a&&b&&a.place===b.place&&da+db<=8*36e5&&dateKey(a.t)===dateKey(b.t);
  return n&&(d<=90*6e4||same)?{id:n.id,place:n.place,m:Math.round(d/6e4)}:null}
function borrow(P){const A=P.filter(p=>sure(p)&&p.place>=0);P.forEach(p=>{p.near=null;if(p.lat!=null)return;const g=guess(p,A);if(g){p.near=g;p.place=g.place;S.places[g.place].ids.push(p.id)}})}
const oddDay=(p,A)=>p.tApprox&&p.t0==null&&A.length>0&&!A.some(a=>dateKey(a.t)===dateKey(p.t));
function lost(){const A=S.photos.filter(p=>!p.tApprox);return live().filter(p=>p.place<0||oddDay(p,A))}
const howPlaced=p=>p.lent?' (you chose this)':!p.near?'':p.near.m==null?' (worked out from that day’s photos)':` (from ${(w=>w===GR.me?'your':nameOf(w)==='You'?'your':nameOf(w)+'’s')(whoId(pById(p.near.id)||p))} photo, ${p.near.m<1?'the same minute':p.near.m<60?p.near.m+' min apart':Math.round(p.near.m/60)+' h apart'})`;

/* ----- the one question we ask ----- */
document.body.insertAdjacentHTML('beforeend','<dialog id="fixD" aria-labelledby="fxH"><form method="dialog" id="fxF"></form></dialog>');
const FX={L:[],off:new Set(),at:null,day:null,done:null};
/* done(photos, {at,day}) is called with what was chosen, or with null when skipped */
function askPlace(L,done,opt={}){Object.assign(FX,{L,off:new Set(),at:null,day:null,done,opt});const days=S.days.map(d=>[dateKey(d.t),`Day ${d.i+1}, ${fmtDate(d.t)}`]),n=L.length;
  $('fxF').innerHTML=`<header><h2 id="fxH">${n===1?'Where was this?':'Where were these?'}</h2><button class="btn ic" value="skip" aria-label="Close"><svg><use href="#i-x"/></svg></button></header>
   <p>${opt.why||(n===1?'This photo came without a place.':'These photos came without a place. Tap any that do not belong together to leave them out.')}</p>
   <div id="fxP">${L.map((p,i)=>`<button type="button" data-i="${i}" aria-pressed="true" aria-label="Photo ${i+1}"><img src="${p.url}" alt=""></button>`).join('')}</div>
   <div class="fxc" id="fxC">${S.places.slice(0,10).map((p,i)=>`<button type="button" class="chip" data-pl="${i}" aria-pressed="false">${esc(p.name)}</button>`).join('')}</div>
   <label for="fxS">${S.places.length?'Somewhere else':'Town or city'}</label><input type="text" id="fxS" autocomplete="off" placeholder="Search for a town"><div class="fxc" id="fxR" aria-live="polite"></div>
   ${days.length>1?`<label for="fxD">Day</label><select id="fxD"><option value="">${opt.day?'Not sure':'Keep the day it has'}</option>${days.map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join('')}</select>`:''}
   <div class="row"><button class="btn pri" value="ok" id="fxO" disabled>Save</button><button class="btn" value="skip">${opt.skip||'Not now'}</button></div>`;
  $('fixD').returnValue='';$('fixD').showModal();$('fxH').tabIndex=-1;$('fxH').focus();loadGeo().catch(()=>{});loadIndia().catch(()=>{})}
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function findTown(q){q=plain(q.trim());if(q.length<2||!GEO)return[];const at=n=>n===q?0:n.startsWith(q)?2:n.includes(q)?4:9;return towns().map(p=>{const k=p.key||(p.key=[plain(p.n),...(p.alt||[]).map(plain)]);let r=at(k[0]);for(let i=1;i<k.length&&r;i++)r=Math.min(r,at(k[i])+1);return[r,p]}).filter(x=>x[0]<6).map(x=>[...x,S.places.some(s=>km(s,x[1])<250)?0:1]).sort((a,b)=>a[0]-b[0]||a[2]-b[2]||b[1].pop-a[1].pop).slice(0,6).map(x=>x[1])}
const fxReady=()=>{$('fxO').disabled=!(FX.at||$('fxD')?.value)||FX.off.size===FX.L.length};
$('fxF').addEventListener('input',async e=>{if(e.target.id==='fxS'){const v=e.target.value;if(!GEO||!IND)await Promise.all([loadGeo(),loadIndia()]).catch(()=>{});if($('fxS').value!==v)return;FX.R=findTown(v);$('fxR').innerHTML=FX.R.map((p,i)=>`<button type="button" class="chip" data-tw="${i}" aria-pressed="false">${esc(p.n)}<b>${esc(p.c)}</b></button>`).join('')||(v.trim().length>1?'<p class="fine">No town by that name. Try the nearest larger one.</p>':'')}fxReady()});
$('fxF').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='fxS'){e.preventDefault();$('fxR').querySelector('button')?.click()}});
$('fxF').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.i!=null){const i=+d.i;FX.off.has(i)?FX.off.delete(i):FX.off.add(i);b.ariaPressed=!FX.off.has(i)}
  else if(d.pl!=null||d.tw!=null){const p=d.pl!=null?S.places[+d.pl]:FX.R[+d.tw];FX.at=[+p.lat.toFixed(4),+p.lon.toFixed(4),p.name||p.n];$('fxF').querySelectorAll('.chip').forEach(x=>x.ariaPressed=x===b)}else return;fxReady()});
$('fixD').addEventListener('close',()=>{const ok=$('fixD').returnValue==='ok',L=FX.L.filter((_,i)=>!FX.off.has(i)),day=$('fxD')?.value||null,f=FX.done;FX.done=null;f?.(ok?L:[],ok?{at:FX.at,day}:null)});
/* the host fixes photos already in the trip, one batch at a time */
function setPlace(L,f){if(!f)return;regroup(()=>L.forEach(p=>{const o={...S.fix[p.id]};if(f.at){o.at=f.at;p.pname=null}if(f.day)o.day=f.day;S.fix[p.id]=o}));if($('lb').classList.contains('on'))showLB()}
function fixLost(){const L=lost();if(!L.length)return;const A=S.photos.filter(p=>!p.tApprox),k=dateKey(L[0].t),B=L.filter(p=>dateKey(p.t)===k).slice(0,60),odd=B.some(p=>oddDay(p,A));
  askPlace(B,(X,f)=>{if(!f)return;setPlace(X,f);toast(`${plural(X.length,'photo')} sorted.`);const n=lost();if(n.length&&!n.every(p=>X.includes(p)))setTimeout(fixLost,350)},{day:odd,why:odd?(B.length===1?'This photo\'s date does':'The dates on these photos do')+' not match the trip. Photos sent through WhatsApp often lose their place and date.':''})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fix]');if(!b)return;if(b.dataset.fix==='all')return fixLost();const p=pById(+b.dataset.fix);askPlace([p],setPlace,{why:'Choose the right place, the right day, or both.'})});
{const f=REFRESH.library;REFRESH.library=()=>{f();const n=SHARED||LIB.sel?0:lost().length;if(n){const L=lost().slice(0,3);$('libNudge').insertAdjacentHTML('beforeend',`<div class="nudge"><div>${L.map(p=>`<img src="${p.url}" alt="">`).join('')}</div><p>${plural(n,'photo')} without a place or the right day <span>so ${n===1?'it is':'they are'} not on the map</span></p><button class="btn sm" data-fix="all">Place ${n===1?'it':'them'}</button></div>`)}}}
