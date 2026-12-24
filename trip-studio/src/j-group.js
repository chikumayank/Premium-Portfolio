/* ---------- GROUP: everyone's photos in one trip, hearts, what is missing, and a guessing game ---------- */
/* p.who = the person who added a photo (empty = the host). p.gm = it came from someone else, so it is not part of the host's own saved copy. */
const GR={on:false,open:false,demo:false,keep:new Map(),me:'you',host:'you',people:[],hearts:new Map(),held:[],feed:[],send:null,next:null,P:null,fresh:[],fly:false};
const whoId=p=>p.who||GR.host,person=id=>GR.people.find(x=>x.id===id),nameOf=id=>id===GR.me?'You':person(id)?.name||'Someone';
const lovedBy=p=>GR.hearts.get(p.id)||new Set(),loves=p=>lovedBy(p).size,canLove=()=>!SHARED||GR.on&&GR.open;
/* a new set of photos starts a new group; adding to the same set keeps it */
function grSync(){if(GR.P===S.photos)return;GR.P=S.photos;Object.assign(GR,{on:false,open:false,demo:false,me:'you',host:'you',people:[{id:'you',name:'You',score:0}],hearts:new Map(),held:[],feed:[],fresh:[]});QZ.list=null;
  GR.keep=new Map(Object.entries(S.jk||{}));S.jk=null;if(S.sample)demoGroup();else(S.fav||[]).forEach(id=>GR.hearts.set(id,new Set(['you'])));S.fav=null}

/* ----- the sample group: made-up people on the sample trip ----- */
function demoGroup(){GR.on=GR.open=GR.demo=true;GR.people=[['you','You'],['maya','Maya'],['alex','Alex'],['noor','Noor'],['sam','Sam']].map(([id,name])=>({id,name,score:0}));
  const leo=new Set([5,6,7,14,30,58,59]),byF=new Map(),r=rng(11),ids=['you','maya','alex','noor','maya','sam','you','noor','alex','maya'];
  S.photos.forEach(p=>{const f=parseInt(p.f);if([14,30,59].includes(f))p.lat=p.lon=p.pname=null;p.who=leo.has(f)?'leo':byF.get(f)||ids[(f*7+(f/9|0))%10];byF.set(f,p.who)});
  GR.held=S.photos.filter(p=>p.who==='leo');for(let i=S.photos.length-1;i>=0;i--)if(S.photos[i].who==='leo')S.photos.splice(i,1);
  S.photos.forEach(p=>{if(p.dupOf!=null||p.blurry)return;const s=new Set();GR.people.forEach(x=>{if(x.id!=='you'&&r()<p.score*.55)s.add(x.id)});if(s.size)GR.hearts.set(p.id,s)});
  GR.feed=[['noor','loved 6 photos'],['sam','added 5 photos'],['maya','added 18 photos']].map(([w,t])=>({w,t}));post()}
function demoJoin(){const L=GR.held;GR.held=[];GR.people.push({id:'leo',name:'Leo',score:0});merge(L);GR.feed.unshift({w:'leo',t:`joined and added ${plural(L.length,'photo')}`});landed('leo',L)}

/* ----- new photos arriving ----- */
const dateKey=t=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
/* names, journal days and clean-up choices stay with their photos while the trip is sorted again */
function dayNotes(){const J=new Map(GR.keep);S.days.forEach((d,i)=>{const k=dateKey(d.t);S.journal[i]?J.set(k,S.journal[i]):J.delete(k)});return J}
function regroup(change){const J=GR.keep=dayNotes(),set=S.photos.filter(p=>p.score0!=null).map(p=>[p,p.score]);S.photos.forEach(p=>{const n=p.place>=0&&S.places[p.place]?.name;if(n&&!/^Stop \d+$/.test(n))p.pname=n});change();post();set.forEach(([p,v])=>p.score=v);S.journal={};S.days.forEach((d,i)=>{const v=J.get(dateKey(d.t));if(v)S.journal[i]=v});const dec=new Map(CL.dec),h=CL.hist;refreshAll();CL.dec=dec;CL.hist=h;renderClean();renderNav()}
const merge=L=>regroup(()=>S.photos.push(...L));
function landed(who,L){GR.fresh=L.filter(p=>p.dupOf==null&&!p.blurry).map(p=>p.id);const days=[...new Set(L.map(p=>p.day))].sort((a,b)=>a-b).map(d=>'Day '+(d+1));$('gNew')._w=who;toast(`${Array.isArray(who)?who.length+' people':nameOf(who)} added ${plural(L.length,'photo')}, from ${days.length>3?days.length+' days':days.join(', ').replace(/, ([^,]*)$/,' and $1')}. The film now includes ${who===GR.me?'you':'them'}.${(n=>n?` ${n===1?'One had':n+' had'} no location, so ${n===1?'it was':'they were'} placed using the group’s photos.`:'')(L.filter(p=>p.near).length)}`);renderGroup();if(cur==='group'&&(GR.demo||who===GR.me))$('gNew').scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})}

/* ----- hearts ----- */
const HEART='<svg viewBox="0 0 24 24"><path d="M12 20.300C5.5 16 3 12.6 3 9.2 3 6.6 5 4.7 7.4 4.700c1.9 0 3.5 1.1 4.6 2.9 1.1-1.8 2.7-2.9 4.6-2.900C19 4.7 21 6.6 21 9.200c0 3.4-2.5 6.8-9 11.100z"/></svg>';
function love(id,on){const p=pById(id);if(!p||!canLove())return;if(GR.on&&!GR.me){GR.askJoin?.(()=>love(id,true));return}
  if(!GR.hearts.has(id))GR.hearts.set(id,new Set());const s=GR.hearts.get(id),was=s.has(GR.me);on=on??!was;if(on===was)return;on?s.add(GR.me):s.delete(GR.me);GR.send?.(p,on);paintLove(id);
  clearTimeout(GR.t);GR.t=setTimeout(()=>{storyDirty(true);if(cur==='group')renderGroup()},500)}
function paintLove(id){const p=pById(id);if(LBs.ids[LBs.i]===id)lbLove(p);document.querySelectorAll(`.tile[data-id="${id}"]`).forEach(t=>{t.querySelector('.hv')?.remove();if(loves(p))t.insertAdjacentHTML('beforeend',badge(p))})}
const badge=p=>loves(p)?`<span class="hv">${HEART}${loves(p)}</span>`:'';
function lbLove(p){const b=$('lbH'),n=loves(p),mine=lovedBy(p).has(GR.me);b.hidden=!canLove();b.ariaPressed=mine;b.innerHTML=HEART+(n?`<span>${n}</span>`:'');b.ariaLabel=mine?'Remove your heart':'Love this photo';b.title=[...lovedBy(p)].map(nameOf).join(', ')}
$('lbH').onclick=()=>love(LBs.ids[LBs.i]);
function burst(){if(reduce)return;const h=document.createElement('div');h.className='burst';h.innerHTML=HEART;document.querySelector('.lbimg').append(h);setTimeout(()=>h.remove(),900)}
$('lbI').addEventListener('dblclick',()=>{if(!canLove())return;love(LBs.ids[LBs.i],true);if(!GR.on||GR.me)burst()});
addEventListener('keydown',e=>{if(e.key==='l'&&$('lb').classList.contains('on')&&!e.target.closest('input,textarea'))$('lbH').click()});

/* ----- what is missing ----- */
function asks(){if(!GR.on||!GR.open||!S.days.length)return[];const L=live(),A=[],nd=S.days.length,evening=p=>new Date(p.t).getHours()+new Date(p.t).getMinutes()/60>=17.5,at=i=>{const d=S.days[i],n=d.place>=0?S.places[d.place].name.split(',')[0]:'';return{d,n,s:`Day ${i+1}${n?' in '+n:''}`}};
  const by=S.days.map((_,i)=>L.filter(p=>p.day===i)),late=by.filter(a=>a.some(evening)).length;
  by.forEach((a,i)=>{const x=at(i);if(a.length&&!a.some(evening)&&late>=2)A.push({w:9+a.length*.1,i,t:`Nothing from the evening of ${x.s}`,m:`We have no photos from the evening of ${x.s}, ${fmtDate(x.d.t)}. Did anyone take some?`,q:`evening ${i}`})
    const ps=new Set(a.map(whoId));if(GR.people.length>2&&ps.size===1&&a.length>2){const w=[...ps][0];A.push({w:7,i,t:`${x.s} is only ${w===GR.me?'your':nameOf(w)+'’s'} view`,m:`All our photos from ${x.s} are from one person. Can everyone else add theirs?`})}});
  GR.people.forEach(p=>{const mine=L.filter(x=>whoId(x)===p.id),me=p.id===GR.me;if(!mine.length){A.push({w:12,who:p.id,t:me?'You have not added any photos yet':`${p.name} has not added any photos yet`,m:`${me?'':p.name+', w'}${me?'W':''}e are still missing your photos from the trip!`,mine:me});return}
    const no=S.days.map((_,i)=>i).filter(i=>by[i].length>3&&!mine.some(x=>x.day===i));if(no.length&&no.length<nd){const i=no.sort((a,b)=>by[b].length-by[a].length)[0],x=at(i);A.push({w:me?8:4+no.length*.3,i,who:p.id,t:me?`You have nothing in ${x.s}`:`${p.name} has nothing in ${x.s}`,m:`${p.name}, do you have any photos from ${x.s}, ${fmtDate(x.d.t)}?`,mine:me})}});
  const seen=new Set();return A.sort((a,b)=>b.w-a.w).filter(a=>{const k=a.i??a.who;if(seen.has(k))return false;seen.add(k);return true}).slice(0,3)}
async function sendAsk(a,b){const link=GR.link?.()||'',text=a.m+(link?`\nAdd them here: ${link}`:'');
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(text)}catch(e){const i=document.createElement('textarea');i.value=text;document.body.append(i);i.select();document.execCommand('copy');i.remove()}
  b.textContent='Copied';setTimeout(()=>b.textContent='Ask the group',1800);toast('Message copied. Paste it in your group chat.')}

/* ----- the game ----- */
const QZ={list:null,i:0,ok:0,done:false};
function quiz(){const r=Math.random,sh=a=>a.map(x=>[r(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),L=sh(live().filter(p=>p.dupOf==null&&!p.blurry)),ppl=GR.people.filter(x=>L.some(p=>whoId(p)===x.id)),out=[];
  for(const p of L){if(out.length>=6)break;const who=ppl.length>2&&out.length%2===0&&whoId(p)!==GR.me;
    if(who){const o=sh([whoId(p),...sh(ppl.map(x=>x.id).filter(x=>x!==whoId(p))).slice(0,3)]);out.push({p,q:'Who added this one?',o:o.map(nameOf),a:o.indexOf(whoId(p))})}
    else if(S.days.length>2){const ds=sh(S.days.map((_,i)=>i).filter(i=>i!==p.day)).slice(0,3).concat(p.day).sort((a,b)=>a-b);out.push({p,q:'Which day was this?',o:ds.map(i=>'Day '+(i+1)),a:ds.indexOf(p.day)})}}
  QZ.list=out;QZ.i=QZ.ok=0;QZ.done=false;QZ.pick=null}
function drawQuiz(){const el=$('gG'),n=QZ.list?.length;
  if(!QZ.list){const p=live().filter(p=>p.dupOf==null&&!p.blurry).sort((a,b)=>loves(b)-loves(a)||b.score-a.score)[2];el.hidden=!p||S.days.length<3&&GR.people.length<3;if(!p)return;el.innerHTML=`<img src="${full(p)}" alt=""><div class="gq"><h2>How well do you remember it?</h2><p>Six photos. Guess who added them and which day they are from.</p><button class="btn pri" data-q="go">Play</button>${best()}</div>`;return}
  if(QZ.i>=n){const p=QZ.list[n-1].p;el.innerHTML=`<img src="${full(p)}" alt=""><div class="gq"><h2>${QZ.ok} of ${n}</h2><p>${QZ.ok===n?'Were you taking notes?':QZ.ok>=n/2?'You were paying attention.':'You may need to go again. On the trip, too.'}</p><button class="btn pri" data-q="go">Play again</button>${best()}</div>`;return}
  const q=QZ.list[QZ.i];el.innerHTML=`<img src="${full(q.p)}" alt="Photo to guess"><div class="gq"><small>${QZ.i+1} of ${n}</small><h2>${q.q}</h2><div class="go">${q.o.map((t,i)=>`<button class="btn${QZ.pick!=null?i===q.a?' yes':i===QZ.pick?' no':' off':''}" data-o="${i}"${QZ.pick!=null?' disabled':''}>${esc(t)}</button>`).join('')}</div></div>`}
const best=()=>{const L=GR.people.filter(p=>p.score>0).sort((a,b)=>b.score-a.score).slice(0,5);return L.length?`<ol class="gs">${L.map(p=>`<li><span>${esc(nameOf(p.id))}</span><b>${p.score} of 6</b></li>`).join('')}</ol>`:''};
$('gG').onclick=e=>{if(e.target.closest('[data-q]')){quiz();drawQuiz();return}const b=e.target.closest('[data-o]');if(!b||QZ.pick!=null)return;const q=QZ.list[QZ.i];QZ.pick=+b.dataset.o;if(QZ.pick===q.a)QZ.ok++;drawQuiz();
  setTimeout(()=>{QZ.pick=null;QZ.i++;if(QZ.i>=QZ.list.length){const me=person(GR.me);if(me&&QZ.ok>me.score){me.score=QZ.ok;GR.score?.(QZ.ok)}}drawQuiz()},1100)};

/* ----- the page ----- */
const faces=()=>GR.people.map(x=>{const ps=live().filter(p=>whoId(p)===x.id),top=[...ps].sort((a,b)=>loves(b)-loves(a)||b.score-a.score).find(p=>p.dupOf==null)||ps[0];return{...x,n:ps.length,top}}).sort((a,b)=>b.n-a.n);
function renderGroup(){if(!S.photos.length)return;const F=faces(),L=live(),solo=!GR.on,A=asks();
  $('gL').textContent=solo?'One link for everyone who was there. They add their photos, love the best ones, and all of it lands in this trip.':`${F.length+(F.length===1?' person':' people')}, ${plural(L.length,'photo')}, one trip.`+(GR.demo?' These people are made up, so you can try it.':'');
  $('gB').innerHTML=GR.demo?(GR.held.length?'<button class="btn pri" data-gr="demo">Watch a friend join</button>':'<button class="btn" data-go="story">Play everyone’s film</button>'):(GR.buttons?GR.buttons():'<button class="btn pri" data-gr="invite">Invite your group</button>');
  $('gP').innerHTML=solo?'':F.map(x=>`<li><button data-w="${esc(x.id)}"${x.n?'':' disabled'}>${x.top?`<img src="${x.top.url}" alt="">`:''}<span><b>${esc(nameOf(x.id))}</b><small>${x.n?plural(x.n,'photo'):'No photos yet'}</small></span></button>${GR.kick&&x.id!==GR.me?`<button class="gx" data-kick="${esc(x.id)}" aria-label="Remove ${esc(x.name)}"><svg><use href="#i-x"/></svg></button>`:''}</li>`).join('');
  const N=GR.fresh.map(pById).filter(p=>p&&!S.removed.has(p.id));$('gNew').innerHTML=N.length?`<h2>Just in${N.every(p=>whoId(p)===whoId(N[0]))?' from '+esc(whoId(N[0])===GR.me?'you':nameOf(whoId(N[0]))):''}</h2><div class="just in">${N.map(tileHTML).join('')}</div>`:'';
  $('gA').innerHTML=A.length?`<h2>Still missing</h2><ul>${A.map((a,i)=>`<li><b>${esc(a.t)}</b><button class="btn sm" data-ask="${i}">${a.mine&&GR.add?'Add photos':'Ask the group'}</button></li>`).join('')}</ul>`:'';GR.asks=A;{const n=SHARED?0:lost().length;if(n){const li=`<li><b>${plural(n,'photo')} without a place or the right day</b><button class="btn sm" data-fix="all">Place ${n===1?'it':'them'}</button></li>`;$('gA').innerHTML=A.length?$('gA').innerHTML.replace('<ul>','<ul>'+li):`<h2>Still missing</h2><ul>${li}</ul>`}}
  const H=L.filter(p=>loves(p)&&p.dupOf==null).sort((a,b)=>loves(b)-loves(a)||b.score-a.score).slice(0,9);GR.top=H.map(p=>p.id);$('gH').innerHTML=H.length?`<div class="gh"><h2>Most loved</h2><span>These go into the film first</span></div><div class="just">${H.map(tileHTML).join('')}</div>`:canLove()?'<div class="gh"><h2>Most loved</h2></div><p class="lede">Open a photo and tap the heart, or double-tap it. The film picks loved photos first.</p>':'';
  if(!QZ.list||QZ.i>=QZ.list.length)drawQuiz();
  $('gF').innerHTML=GR.feed.length?`<h2>Latest</h2><ul>${GR.feed.slice(0,6).map(f=>`<li><b>${esc(nameOf(f.w))}</b> ${esc(f.t)}${f.at?`<small>${ago(f.at)}</small>`:''}</li>`).join('')}</ul>`:''}
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':plural(Math.round(m/1440),'day')+' ago'};
$('v-group').addEventListener('click',e=>{const t=e.target,b=t.closest('button'),f=t.closest('.tile');if(f){const id=+f.dataset.id;openLB(id,f.closest('#gNew')?GR.fresh:GR.top);return}if(!b)return;
  if(b.dataset.gr==='demo')demoJoin();else if(b.dataset.gr==='invite')GR.invite?GR.invite():toast('Group links work once your website is online. The sample trip shows how it will feel.');
  else if(b.dataset.gr==='add')GR.add();else if(b.dataset.kick)GR.kick(b.dataset.kick);else if(b.dataset.w){LIB.by='day';LIB.sel='w'+b.dataset.w;document.querySelectorAll('#v-library [data-by]').forEach(x=>x.ariaPressed=x.dataset.by==='day');renderLib();go('library')}
  else if(b.dataset.ask){const a=GR.asks[+b.dataset.ask];a.mine&&GR.add?GR.add():sendAsk(a,b)}});
$('v-group').addEventListener('keydown',e=>{const f=e.target.closest('.tile');if(f&&e.key==='Enter')f.click()});
/* the invitation on the Trip page */
function groupBand(){const b=$('gband');b.hidden=!!SHARED&&!GR.on;const F=faces().filter(x=>x.top).slice(0,6);$('gbF').innerHTML=(F.length>1?F.map(x=>x.top):live().filter(p=>p.dupOf==null).sort((a,b)=>b.score-a.score).slice(0,5)).map(p=>`<img src="${p.url}" alt="" loading="lazy">`).join('')}
REFRESH.group=()=>{renderGroup();groupBand()};ENTER.group=renderGroup;
