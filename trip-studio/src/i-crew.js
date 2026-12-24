/* ---------- AI CREW: Claude, working inside the page ---------- */
const AG=[
 {k:'curator',n:'Curator',c:'#1767d8',d:'Looks at your photos and says what is in them',i:'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z'},
 {k:'scout',n:'Scout',c:'#0b8f6a',d:'Turns GPS points into real place names',i:'M12 21s-7-6.5-7-11a7 7 0 0114 0c0 4.500-7 11-7 11zM12 8a2 2 0 100 4 2 2 0 000-4z'},
 {k:'writer',n:'Writer',c:'#a3318f',d:'Writes a journal entry for each day',i:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'},
 {k:'director',n:'Director',c:'#f0401f',d:'Picks the shots, style and music, then cuts the film',i:'M4 9h16v10H4zM4 9l2-4 4 1-2 3M10 6l5 1-1.500 2M15 7l4 1-.5 1'}];
const CR={s:null,ready:false,lim:null,busy:null,st:{},turns:[],tts:null,undo:null,off:''};
const icon=a=>`<span class="ai" style="background:${a.c}"><svg viewBox="0 0 24 24"><path d="${a.i}"/></svg></span>`;
$('crewList').innerHTML=AG.map(a=>`<li>${icon(a)}<div><b>${a.n}</b><span>${a.d}</span></div></li>`).join('');
function drawAgents(){$('agents').innerHTML=AG.map(a=>{const s=CR.st[a.k]||{};return`<button class="ag ${s.s||''}" data-agent="${a.k}" ${CR.busy?'disabled':''}>${icon(a)}<span><b>${a.n}</b><small>${esc(s.m||a.d)}</small></span></button>`}).join('')}
const setA=(k,s,m)=>{CR.st[k]={s,m};drawAgents()};
function crewOpen(on){const c=$('crew');c.classList.toggle('on',on);c.inert=!on;c.setAttribute('aria-hidden',!on);document.body.classList.toggle('crewon',on);if(on&&innerWidth>760)$('cIn').focus()}
function log(kind,text){const d=document.createElement('div');d.className='m '+kind;d.textContent=text;$('log').append(d);$('cBody').scrollTop=1e6;return d}
const ERR={not_granted:'You chose not to let this page use Claude, so the crew is off. Everything else still works.',sampling_disabled:'Claude is not available for this account.',rate_limited:'Claude is busy or your usage limit is reached. Try again in a little while.',session_expired:'Please sign in to Claude again.',refused:'Claude declined that one. Try asking differently.',images_unavailable:'This view cannot send photos to Claude.',invalid_json:'The answer came back garbled. Try again.',upstream_error:'The connection to Claude dropped. Try again.'};
const errOf=e=>ERR[e?.code]||(e?.code?'That did not work. Try again.':'Something went wrong on the page. Try again.');
const OFF='The AI crew runs when you open this page in claude.ai. Search, clean-up and films work without it.';
const crewReady=(async()=>{
  $('crewNote').textContent='Connecting to Claude…';
  try{CR.s=window.claude?.use?await claude.use('sample'):null}catch(e){}
  CR.ready=true;
  if(!CR.s){$('crewNote').textContent=OFF;return}
  CR.lim=await CR.s.limits().catch(()=>({}));
  $('crewNote').textContent='Uses your own Claude account, and asks you first. The Curator sends small copies of your photos to Claude, and one still from each video, never the video itself. The others send only times, places and captions.';
  try{CR.tts=await claude.use('tts')}catch(e){}document.body.classList.toggle('tts',!!CR.tts);
  try{const d=await claude.use('dictation');if(d){$('micBtn').hidden=false;let on=false;d.onPartial(({text})=>$('cIn').value=text);let fin='';d.onFinal(({text})=>{fin+=(fin?' ':'')+text;$('cIn').value=fin});d.onState(({state})=>{on=state==='listening';$('micBtn').classList.toggle('live',on);if(!on)fin=''});
    $('micBtn').onclick=()=>{if(on)d.stop().catch(()=>{});else d.start().catch(e=>{if(e?.code==='not_granted')$('micBtn').hidden=true})}}}catch(e){}
})();

/* ----- shared data ----- */
const goodP=()=>live().filter(p=>p.dupOf==null&&!p.blurry);
const spread=n=>{const G2=S.days.map((d,i)=>goodP().filter(p=>p.day===i).sort((a,b)=>b.score-a.score)),out=[];for(let k=0;out.length<n&&G2.some(g=>g[k]);k++)G2.forEach(g=>{if(g[k]&&out.length<n)out.push(g[k])});return out.sort((a,b)=>a.t-b.t)};
const line=p=>`${p.id} | day ${p.day+1} ${fmtTime(p.t)} | ${placeName(p)||'no place'} | ${p.cap||MOODS[MI[p.mood]].n} | score ${Math.round(clamp(p.score,0,1)*100)}${p.vid?isLive(p)?' | Live Photo':' | video '+Math.round(p.vid.dur)+' s':''}${p.tags?.length?' | '+p.tags.join(', '):''}`;
const loadImg=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=u});
const str=(x,n)=>String(x??'').replace(/\s+/g,' ').trim().slice(0,n);

/* ----- the four agents ----- */
const RUN={
 async curator(sig){
  if(!CR.lim?.images)throw{code:'images_unavailable'};
  const sheets=Math.min(CR.lim.images.maxCount||1,4),P=spread(sheets*20);setA('curator','run',`Looking at ${P.length} photos`);
  const blobs=[];for(let s=0;s*20<P.length;s++){const part=P.slice(s*20,s*20+20),rows=Math.ceil(part.length/5),c=document.createElement('canvas');c.width=1100;c.height=rows*220;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    for(let i=0;i<part.length;i++){const p=part[i],im=await loadImg(p.url),cx=(i%5)*220,cy=(i/5|0)*220;const k=Math.min(212/im.width,212/im.height);x.drawImage(im,cx+(220-im.width*k)/2,cy+(220-im.height*k)/2,im.width*k,im.height*k);x.fillStyle='#000';x.fillRect(cx+4,cy+4,52,26);x.fillStyle='#fff';x.font='700 18px sans-serif';x.fillText(p.id,cx+10,cy+23)}
    blobs.push(await new Promise(r=>c.toBlob(r,'image/jpeg',.85)))}
  const res=await CR.s.json(`You are the photo curator for a travel album. The attached contact sheets show ${P.length} photos. Each has its number in the black box at its top left.
For every photo reply with an object: {"id": number, "caption": a warm, specific caption of 2 to 5 words saying what is seen, "word": one punchy word for a title card, "tags": 3 to 6 lower-case nouns for what is visible, "rating": 1 to 10 for how good it is as a picture}.
Do not identify people. Reply with only a JSON array.`,{images:blobs,signal:sig});
  let n=0;(Array.isArray(res)?res:[]).forEach(r=>{const p=pById(Number(r?.id));if(!p||!P.includes(p))return;p.cap=str(r.caption,40);p.word=str(r.word,14);p.tags=(Array.isArray(r.tags)?r.tags:[]).slice(0,6).map(t=>str(t,24).toLowerCase()).filter(Boolean);const q=Number(r.rating);if(q>0){p.score0=p.score0??p.score;p.score=p.score0*.4+clamp(q,1,10)/10*.6}n++});
  if(!n)throw{code:'invalid_json'};S.ver++;['home','library'].forEach(k=>REFRESH[k]());return`Captioned ${n} photos`},
 async scout(sig){
  const todo=S.places.map((p,i)=>({i,p})).filter(x=>x.p.auto);
  if(!S.places.length)return'No GPS in these photos';if(!todo.length)return'Every place already has a name';
  setA('scout','run',`Naming ${todo.length} places`);
  const res=await CR.s.json(`Name each GPS point the way a traveller would: neighbourhood or landmark, then city, at most 28 characters. If you are unsure of the neighbourhood give only the city or region. Reply with only a JSON array of {"i": number, "name": string}.\n\n${todo.map(x=>`${x.i}: ${x.p.lat.toFixed(4)}, ${x.p.lon.toFixed(4)}`).join('\n')}`,{signal:sig});
  let n=0;(Array.isArray(res)?res:[]).forEach(r=>{const t=todo.find(x=>x.i===Number(r?.i)),nm=str(r?.name,32);if(t&&nm){t.p.name=nm;t.p.auto=false;n++}});REFRESH.home();REFRESH.library();return`Named ${n} places. Check them on the Map page`},
 async writer(sig){
  setA('writer','run',`Writing ${S.days.length} days`);
  const P=spread(Math.min(90,S.days.length*9));
  const res=await CR.s.json(`Write a travel journal for this trip, "${str(S.trip,60)}", one entry per day, using only the photo log below. First person plural, warm, concrete, a little dry humour. Do not invent people, meals, prices or events that the log does not show. Each entry: a title of 2 to 5 words and 35 to 55 words of text. Reply with only a JSON array of {"day": number, "title": string, "text": string}.\n\nPhoto log (id | time | place | what | score | tags):\n${P.map(line).join('\n')}`,{signal:sig});
  let n=0;(Array.isArray(res)?res:[]).forEach(r=>{const d=Number(r?.day)-1;if(S.days[d]&&r.text){S.journal[d]={title:str(r.title,40),text:str(r.text,600)};n++}});if(!n)throw{code:'invalid_json'};buildRoll();return`Wrote ${n} journal entries. They are on the Trip page`},
 async director(sig){
  setA('director','run','Choosing shots and music');
  const r=await CR.s.json(`You are directing a 30 second vertical film of the trip "${str(S.trip,60)}". Choose 9 to 18 photos from the log and put them in an order that tells a story: a strong opening, changes of pace, an ending that lands. Mostly keep time order. Items marked video or Live Photo move on screen, so use some when there are any. Choose a style: "cinematic" (slow, warm), "postcard" (framed prints) or "punchy" (fast cuts). Choose music: "calm", "upbeat" or "epic". Reply with only JSON: {"ids": number[], "style": string, "music": string, "title": up to 22 characters, "subtitle": up to 34 characters, "why": one sentence to the user about your choices}.\n\nPhoto log (id | time | place | what | score | tags):\n${spread(80).map(line).join('\n')}`,{signal:sig});
  setFilm({photo_ids:r?.ids,style:r?.style,music:r?.music,length:30,title:r?.title,subtitle:r?.subtitle});return str(r?.why,220)||'The film is ready'}};
function setFilm(o){
  const ids=(Array.isArray(o.photo_ids)?o.photo_ids:[]).map(Number).filter((x,i,a)=>pById(x)&&!S.removed.has(x)&&a.indexOf(x)===i);
  if(ids.length>=3)S.board=ids;else if(o.photo_ids===null)S.board=null;
  if(STYLES[o.style]){ST.style=o.style;$('styles').querySelectorAll('button').forEach(x=>x.ariaPressed=x.dataset.s===o.style)}
  if([15,30,60].includes(Number(o.length))){ST.len=Number(o.length);$('lens').querySelectorAll('button').forEach(x=>x.ariaPressed=+x.dataset.l===ST.len)}
  if(o.title!=null){ST.title=str(o.title,28);$('sT').value=ST.title}if(o.subtitle!=null){ST.sub=str(o.subtitle,40);$('sS').value=ST.sub}
  if(['calm','upbeat','epic','none'].includes(o.music))setMusic(o.music);else storyDirty(true);buildFilms();boardNote()}
function boardNote(){let b=$('boardNote');if(!b){b=document.createElement('p');b.id='boardNote';b.className='note';$('scrub').parentNode.append(b)}b.innerHTML=S.board?`Using ${S.board.length} hand-picked photos, in order. <button class="lnk" id="boardX">Go back to automatic picks</button>`:'';if(S.board)$('boardX').onclick=()=>{S.board=null;storyDirty(true);buildFilms();boardNote()}}

async function guard(fn){if(CR.busy)return;if(!CR.ready){log('sys','Still connecting to Claude. Try again in a moment.');return}if(!CR.s){log('sys',OFF);return}
  const ctl=CR.busy=new AbortController();$('stopBtn').hidden=false;$('autoBtn').disabled=$('sendBtn').disabled=true;drawAgents();
  try{return await fn(ctl.signal)}finally{CR.busy=null;$('stopBtn').hidden=true;$('autoBtn').disabled=$('sendBtn').disabled=false;drawAgents()}}
async function runOne(k,sig){setA(k,'run','Thinking');try{const m=await RUN[k](sig);setA(k,'done',m);return true}
  catch(e){const c=e?.code==='cancelled';setA(k,c?'':'bad',c?'Stopped':errOf(e));if(!e?.code)console.error(e);if(c||['not_granted','sampling_disabled','rate_limited','session_expired'].includes(e?.code))throw{stop:1};return false}}
async function autopilot(){crewOpen(true);await guard(async sig=>{const sv=S.photos;AG.forEach(a=>CR.st[a.k]={s:'wait',m:'Waiting'});
  try{for(const k of ['curator','scout','writer','director']){if(S.photos!==sv)return;await runOne(k,sig)}
    if(CR.st.director.s==='done'){log('bot',CR.st.director.m);go('story')}}
  catch(e){if(!e?.stop)throw e;AG.forEach(a=>{if(CR.st[a.k].s==='wait')CR.st[a.k]={}})}})}

/* ----- chat: Claude with the app's own controls ----- */
const T=(name,description,properties,execute,required=[])=>({name,description,inputSchema:{type:'object',properties,required},execute:i=>{const r=execute(i||{});return r}});
const did=t=>log('act',t);
const IDS={type:'array',items:{type:'number'}};
const TOOLS=[
 T('find_photos','Search the trip. Returns up to 40 matching photos as lines: id | time | place | what | score | tags. query takes plain words such as "best sunsets", "day 3", "videos", "Porto at night", "tram".',{query:{type:'string'},limit:{type:'number'}},i=>{const q=str(i.query,120),r=ask(q);const L=(r.understood?r.L:goodP().sort((a,b)=>b.score-a.score)).slice(0,clamp(Number(i.limit)||20,1,40));did(`Searched for “${q||'best photos'}”`);return{matched:r.understood,total:r.L.length,photos:L.map(line)}},['query']),
 T('show_photos','Show photos to the user in the chat, by id. Use it whenever the user wants to see photos.',{ids:IDS},i=>{const P=(i.ids||[]).map(x=>pById(Number(x))).filter(Boolean).slice(0,24);if(!P.length)throw new Error('No such ids');const d=log('pics','');P.forEach(p=>{const m=new Image();m.src=p.url;m.alt=p.cap||MOODS[MI[p.mood]].n;m.tabIndex=0;m.onclick=()=>openLB(p.id,P.map(x=>x.id));d.append(m)});return'shown '+P.length},['ids']),
 T('make_film','Set up the story film and open it, playing. Any field left out stays as it is. photo_ids sets the shots and their order (3 or more); null returns to automatic picks.',{photo_ids:{type:['array','null'],items:{type:'number'}},style:{enum:['cinematic','postcard','punchy']},music:{enum:['calm','upbeat','epic','none']},length:{enum:[15,30,60]},title:{type:'string'},subtitle:{type:'string'}},i=>{setFilm(i);go('story');did('Cut a new film');return{style:ST.style,music:ST.music,length:ST.len,title:ST.title}}),
 T('hide_photos','Hide photos from the library, map and film. The user can undo. Files are never deleted. Only use when the user asks to remove or hide.',{ids:IDS},i=>{const ids=(i.ids||[]).map(Number).filter(x=>pById(x)&&!S.removed.has(x));ids.forEach(x=>{S.removed.add(x);CL.dec.set(x,'del')});S.ver++;dirtyLive();renderNav();const d=log('act',`Hid ${ids.length} photo${ids.length===1?'':'s'}. `),b=document.createElement('button');b.className='lnk';b.textContent='Undo';b.onclick=()=>{ids.forEach(x=>{S.removed.delete(x);CL.dec.delete(x)});S.ver++;dirtyLive();renderNav();d.textContent='Brought them back'};d.append(b);return'hidden '+ids.length},['ids']),
 T('rename_place','Rename a place on the route.',{from:{type:'string'},to:{type:'string'}},i=>{const p=S.places.find(x=>x.name.toLowerCase()===str(i.from,60).toLowerCase());if(!p)throw new Error('Places are: '+S.places.map(x=>x.name).join('; '));p.name=str(i.to,40)||p.name;['home','library','map','ask','wrapped'].forEach(k=>REFRESH[k]());ENTER[cur]?.();did(`Renamed to ${p.name}`);return'ok'},['from','to']),
 T('add_expense','Add a trip expense and split it. split_between defaults to everyone.',{description:{type:'string'},amount:{type:'number'},paid_by:{type:'string'},split_between:{type:'array',items:{type:'string'}}},i=>{const nm=n=>SP.ppl.find(p=>p.toLowerCase()===str(n,20).toLowerCase());const p=nm(i.paid_by),a=Number(i.amount);if(!p)throw new Error('Travellers are: '+SP.ppl.join(', '));if(!(a>0))throw new Error('Amount must be above 0');const w=(i.split_between||[]).map(nm).filter(Boolean);SP.ex.push({d:str(i.description,40)||'Expense',a,p,w:w.length?w:[...SP.ppl]});renderSplit();did(`Added ${money(a)}, paid by ${p}`);return'added'},['description','amount','paid_by']),
 T('open_screen','Open a screen of the app.',{screen:{enum:VIEWS.map(v=>v[0])}},i=>{go(String(i.screen));did('Opened '+(VIEWS.find(v=>v[0]===i.screen)||VIEWS[0])[1]);return'ok'},['screen'])];
const brief=()=>`You are the crew inside Trip Studio, a photo app. You talk to the traveller and work the app with your tools. Do things rather than describe them. Reply in the user's language, in one to three short plain sentences, no markdown, and never mention photo ids or tool names. Say so if something can't be done. Photo captions exist only after the Curator has run.
Trip: ${str(S.trip,60)}. ${countText(live())}. Days: ${S.days.map((d,i)=>`${i+1} ${d.place>=0?S.places[d.place].name:''} (${d.n})`).join('; ')}. Places: ${S.places.map(p=>p.name).join('; ')||'none'}. Moods: ${MOODS.map(m=>m.n).join(', ')}. Near-duplicates and blurry waiting for review: ${cleanQueue().length}. Travellers: ${SP.ppl.join(', ')}, currency ${SP.cur}. Film now: ${ST.style}, ${ST.music}, ${ST.len} s.`;
async function chat(q){log('me',q);await guard(async sig=>{const turn=[...CR.turns.slice(-8),{role:'user',content:q}];const b=log('bot wait','Thinking…');
  try{const o={cache:false,signal:sig,onText:({text})=>{b.classList.remove('wait');b.textContent=text;$('log').append(b);$('cBody').scrollTop=1e6}};if(CR.lim?.tools)o.tools=TOOLS.slice(0,CR.lim.tools.maxCount||TOOLS.length);
    const r=await CR.s([{role:'user',content:brief()},...turn],o);b.classList.remove('wait');b.textContent=r.text;$('log').append(b);CR.turns=[...turn,{role:'assistant',content:r.text}]}
  catch(e){b.classList.remove('wait');b.textContent=e?.code==='cancelled'?(e.text||'Stopped.'):(e?.text?e.text+' ':'')+errOf(e);if(!e?.code)console.error(e)}
  $('cBody').scrollTop=1e6})}
$('csug').innerHTML=['Show me the best sunsets','Make a fast 15 second film of Kyoto','Hide the blurry photos','Alex paid 40 for taxis'].map(t=>`<button class="chip" type="button">${t}</button>`).join('');
$('csug').onclick=e=>{const b=e.target.closest('button');if(b&&!CR.busy)chat(b.textContent)};
$('cForm').onsubmit=e=>{e.preventDefault();const q=$('cIn').value.trim();if(!q||CR.busy)return;$('cIn').value='';chat(q)};
$('stopBtn').onclick=()=>CR.busy?.abort();
$('agents').onclick=e=>{const b=e.target.closest('[data-agent]');if(b)guard(sig=>runOne(b.dataset.agent,sig).then(ok=>{if(ok&&b.dataset.agent==='director')go('story')},()=>{}))};
document.addEventListener('click',e=>{const b=e.target.closest('[data-crew]');if(b){const v=b.dataset.crew;v==='auto'?autopilot():crewOpen(v==='open'?!$('crew').classList.contains('on'):false)}
  const s=e.target.closest('[data-say]');if(s&&CR.tts){const j=S.journal[s.dataset.say];if(s.dataset.on){CR.tts.stop();return}s.dataset.on=1;s.textContent='Stop';CR.tts.speak(j.title+'. '+j.text).catch(()=>{}).finally(()=>{delete s.dataset.on;s.textContent='Listen'})}});
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();crewOpen(!$('crew').classList.contains('on'))}else if(e.key==='Escape'&&!$('lb').classList.contains('on'))crewOpen(false)});
/* new trip: forget old answers */
let crewReset;
crewReset=()=>{CR.busy?.abort();CR.turns=[];CR.st={};$('log').textContent='';drawAgents();boardNote()};drawAgents();
