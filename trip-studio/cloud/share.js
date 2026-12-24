/* ---------- SHARE LINKS (hosted site only) ---------- */
const SH={on:false,want:false,link:null};
$('moreBtn').parentNode.insertAdjacentHTML('beforebegin','<button class="btn ic" id="shareBtn" aria-label="Share trip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 002 2h10a2 2 0 002-2v-5"/></svg></button>');
$('more').insertAdjacentHTML('afterbegin','<button data-share>Share trip</button>');
const shareURL=k=>`${location.origin}/trip?s=${k}`;
$('shareBtn').onclick=()=>shareTrip();$('more').querySelector('[data-share]').onclick=()=>shareTrip();
function shareTrip(){
  if(S.sample){toast('This is the sample trip. Add your own photos first, then share.');return}
  if(!CD.sb||CD.user&&!SH.on){pane('Sharing is not switched on yet','<p>Share links will work once the site owner finishes the setup.</p>');return}
  if(!CD.user||!CD.trip||CD.up.size<S.photos.length){pane('Save this trip first','<p>A share link opens the saved copy of your trip, so it has to be saved once.</p><button class="btn pri" data-ac="savefirst">Save trip</button>');return}
  sharePane()}
async function sharePane(){SH.want=false;pane('Share this trip','<p>Loading…</p>');
  try{SH.link=(await api('share?trip='+CD.trip)).link;if(SH.link?.adds)await GP.start();if(stateOf()!==CD.last)autosave();if(dlg.open)drawShare()}catch(e){oops(why(e))}}
const until=d=>new Date(d).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'});
function drawShare(){const L=SH.link,o=L||{places:true,full:false,adds:true},opt=(id,on,t,s)=>`<label class="tg2"><input type="checkbox" id="${id}"${on?' checked':''}><span><b>${t}</b><small>${s}</small></span></label>`;
  const orig=S.photos.some(p=>p.cloud?.photo||p.cloud?.video);
  pane(L?'Your trip is shared':'Share this trip',`<p>${o.adds?'Send one link to everyone who was there. They open the trip and add their own photos, no account needed.':'Anyone with the link can look at this trip. They do not need an account and cannot change anything.'}</p>
   ${L?`<div class="lk"><input id="shL" readonly aria-label="Share link" value="${esc(shareURL(L.token))}"><button class="btn pri" data-ac="shcopy">Copy</button></div>${navigator.share?'<button class="btn" data-ac="shsend">Send it…</button>':''}`:''}
   ${opt('shA',o.adds,'Let people add photos and hearts','Their photos are saved in your space, up to 300 each. You can remove any photo or person.')}
   <label id="shW"${o.adds?'':' hidden'}>Your name, as the group will see it<input id="shN" maxlength="24" autocomplete="given-name" value="${esc(GP.host()||CD.user.user_metadata?.given_name||(CD.user.user_metadata?.full_name||'').split(' ')[0]||'')}"></label>
   ${opt('shP',o.places,'Show the map and place names','Pins are placed to about 1 km, never the exact spot.')}
   ${FS.on&&(orig||o.full)?opt('shF',o.full,'Allow full-size photos and videos','Visitors can download your original files. These can contain the exact place and time they were taken.'):''}
   <label class="sl">Link works<select id="shD">${L?`<option value="">${L.expires?'Until '+esc(until(L.expires)):'Until I turn it off'}</option>`:''}${L&&!L.expires?'':'<option value="0">Until I turn it off</option>'}<option value="7">For 7 days</option><option value="30">For 30 days</option></select></label>
   ${L?'<button class="btn" data-ac="shoff">Turn off this link</button>':'<button class="btn pri" data-ac="shon">Create link</button>'}
   <p class="fine">Your group sees everything in the trip except expenses and photos you removed. Changes you save show up in the link too.</p>`);
  $('shA').addEventListener('change',e=>$('shW').hidden=!e.target.checked);if(L)['shA','shN','shP','shF','shD'].forEach(id=>{const e=$(id);if(e)e.onchange=()=>setShare('Link updated')})}
async function setShare(msg){const d=$('shD').value,json={trip:CD.trip,adds:$('shA').checked,name:$('shN').value,places:$('shP').checked,full:!!$('shF')?.checked,days:d===''?null:+d},all=[...$('ac').querySelectorAll('input,select,button')];oops('');all.forEach(e=>e.disabled=true);
  try{SH.link=(await api('share',{json})).link;await GP.start(true);if(dlg.open)drawShare();if(msg)toast(msg)}catch(e){all.forEach(e=>e.disabled=false);if(SH.link)drawShare();oops(why(e))}}
Object.assign(DO,{savefirst:()=>{SH.want=true;if(CD.user)shut();saveTrip()},shon:()=>setShare(),
  shcopy:async b=>{const i=$('shL');try{await navigator.clipboard.writeText(i.value)}catch(e){i.select();document.execCommand('copy')}b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1600)},
  shsend:()=>navigator.share({title:tripName(),text:SH.link?.adds?`Add your photos from ${tripName()} here. We all get the film.`:undefined,url:$('shL').value}).catch(()=>{}),
  shoff:async b=>{b.disabled=true;try{await api('share?trip='+CD.trip,{method:'DELETE'});SH.link=null;drawShare();GP.sync();toast('Link turned off. Anyone who has it open may still see photos for up to two hours.')}catch(e){oops(why(e));b.disabled=false}}});

/* ----- what a visitor sees ----- */
if(SHARED){document.documentElement.classList.add('shared');$('tripName').readOnly=true;$('tripName').value='';$('hT').textContent='';$('hP').textContent='Opening the trip';$('shot').innerHTML='';
  $('addBtn').insertAdjacentHTML('beforebegin','<a class="btn pri sm" id="ownBtn" href="/">Make your own</a>');
  for(const k of ['drop','dragenter'])addEventListener(k,e=>{e.preventDefault();e.stopImmediatePropagation()},true)}
async function openShared(){let r;
  try{const q=await fetch('/api/shared?s='+encodeURIComponent(SHARED));if(q.status===404||q.status===400)return ended('This link has ended','Ask the person who sent it for a new one.');if(!q.ok)throw 0;r=await q.json()}catch(e){return ended('Could not open the trip','Check your internet, then reload this page.')}
  const P=r.data.photos;if(!P.length)return ended('Nothing here yet','This trip has no photos to show.');
  document.title=r.name;$('hT').textContent=r.name.split(',')[0];let n=0;
  await pool(P,8,async p=>{try{const f=await fetch(p.small);if(!f.ok)throw 0;p.url=await b64(await f.blob())}catch(e){p.url=grey(p)}delete p.small;$('hP').textContent=`Opening ${++n} of ${P.length} photos`});
  hang(r.full,P);wall(P);applyTrip(r.name,r.data,P);await fsBoot();await GP.start();document.documentElement.classList.add('open');go(SH.first||'home')}
function ended(t,s){document.documentElement.classList.add('ended');$('hT').textContent=t;$('hT').classList.add('long');$('hP').textContent=s;document.title=t}
if(SHARED)SH.first=location.hash.slice(1);
