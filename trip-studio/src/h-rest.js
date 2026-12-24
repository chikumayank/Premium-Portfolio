/* ---------- WRAPPED ---------- */
const WR={i:0,t0:0,dur:5200,paused:false,cards:[]};
function buildWrapped(){const L=live();if(!L.length){$('wCards').innerHTML='';return}
  const best=L.filter(p=>p.dupOf==null&&!p.blurry).sort((a,b)=>b.score-a.score);const top=best[0]||L[0];
  const perDay=S.days.map((d,i)=>L.filter(p=>p.day===i).length);const busiest=perDay.indexOf(Math.max(...perDay));
  const mc={};L.forEach(p=>mc[p.mood]=(mc[p.mood]||0)+1);const tm=Object.entries(mc).sort((a,b)=>b[1]-a[1]);const m0=MOODS[MI[tm[0][0]]];
  const gold=L.filter(p=>p.mood==='gold').length,night=L.filter(p=>p.mood==='night').length;
  const hrs=L.map(p=>new Date(p.t).getHours());const hc=new Array(24).fill(0);hrs.forEach(h=>hc[h]++);const ph=hc.indexOf(Math.max(...hc));
  const kmT=Math.round(routeKm());const pal=kpal(best.slice(0,40));const cleaned=[...CL.dec.values()].filter(v=>v==='del').length;
  const img=p=>`<img class="bgimg" src="${p.url}" alt="">`;const pick=k=>best.find(p=>p.mood===k)||top;
  const cards=[
   `<div class="wc" style="background:linear-gradient(160deg,#ff6a3d,#7a1f5c)"><div class="k rise">${esc(S.trip)}</div><div class="n rise d1" data-count="${L.length}">0</div><h3 class="rise d2">${L.some(isClip)?'photos and videos':'photos'}.<br>That's a lot of moments.</h3><p class="rise d3">${S.days.length} day${S.days.length===1?'':'s'}, about ${Math.round(L.length/Math.max(1,S.days.length))} a day.</p></div>`,
   `<div class="wc" style="background:#111">${img(pick(tm[0][0]))}<div class="sh"></div><div class="k rise" style="color:${m0.c}">Your trip's mood</div><h3 class="rise d1" style="font-size:52px">${m0.n}</h3><p class="rise d2">${Math.round(tm[0][1]/L.length*100)}% of your photos. ${tm[1]?`Then ${MOODS[MI[tm[1][0]]].n.toLowerCase()} at ${Math.round(tm[1][1]/L.length*100)}%.`:''}</p></div>`,
   `<div class="wc" style="background:linear-gradient(180deg,#14141c,#2a1640)"><div class="k rise">Busiest day</div><h3 class="rise d1">Day ${busiest+1} was the big one.</h3><div class="wbars">${perDay.map((n,i)=>`<i style="height:${8+n/Math.max(...perDay)*92}%;background:${i===busiest?'#ffb547':'#ffffff40'};transition-delay:${i*.08}s"></i>`).join('')}</div><p class="rise d2">${perDay[busiest]} photos${S.days[busiest]?.place>=0?' in '+esc(S.places[S.days[busiest].place].name):''}.</p></div>`,
   gold?`<div class="wc" style="background:#111">${img(pick('gold'))}<div class="sh"></div><div class="k rise">Golden hours chased</div><div class="n rise d1" data-count="${gold}">0</div><h3 class="rise d2">golden-hour photos.</h3><p class="rise d3">${night?`And ${night} more after dark.`:'The light was on your side.'}</p></div>`:'',
   kmT?`<div class="wc" style="background:linear-gradient(160deg,#0f2a4a,#5b8cff)"><div class="k rise">Distance between stops</div><div class="n rise d1" data-count="${kmT}">0</div><h3 class="rise d2">kilometres, ${S.places.length} places.</h3><p class="rise d3">From ${esc(S.places[0]?.name||'')} to ${esc(S.places[S.places.length-1]?.name||'')}.</p></div>`:'',
   `<div class="wc" style="background:#0b0b10"><div class="k rise">Your favourite hour</div><div class="n rise d1">${new Date(2026,0,1,ph).toLocaleTimeString(undefined,{hour:'numeric'})}</div><h3 class="rise d2">is when you shot the most.</h3><div class="wbars" style="height:90px">${hc.map((n,i)=>`<i style="height:${4+n/Math.max(...hc)*96}%;background:${i===ph?'#ffb547':'#ffffff30'};transition-delay:${i*.03}s"></i>`).join('')}</div></div>`,
   `<div class="wc" style="background:#0b0b10"><div class="k rise">The colours of your trip</div><div class="wpal">${pal.map((c,i)=>`<i style="background:${c};transition-delay:${i*.1}s"></i>`).join('')}</div><h3 class="rise d2">Five colours your camera kept coming back to.</h3></div>`,
   `<div class="wc" style="background:#111">${img(top)}<div class="sh"></div><div class="k rise">Shot of the trip</div><h3 class="rise d1">${esc(placeName(top)||dayName(top.day))}</h3><p class="rise d2">${fmtDate(top.t)}, ${fmtTime(top.t)}. Sharpest, best lit, one of a kind.</p></div>`,
   `<div class="wc" style="background:linear-gradient(160deg,#1c1c27,#0b0b10)"><div class="k rise">Your top 9</div><div class="w9">${best.slice(0,9).map((p,i)=>`<img src="${p.url}" alt="" style="transition-delay:${i*.07}s">`).join('')}</div><p class="rise d2">${cleaned?`You also cleared ${cleaned} near-duplicates and blurry shots.`:'Want them as a video? Open Story.'}</p><button class="btn pri rise d3" data-go="story" style="margin-top:14px;position:relative;z-index:6">Make the video</button></div>`].filter(Boolean);
  WR.cards=cards;$('wCards').innerHTML=cards.join('');$('wBars').innerHTML=cards.map(()=>'<i><b></b></i>').join('');WR.i=0;WR.t0=performance.now();showW()}
function showW(){const cs=$('wCards').children;[...cs].forEach((c,i)=>c.classList.toggle('on',i===WR.i));const c=cs[WR.i];if(!c)return;
  c.querySelectorAll('[data-count]').forEach(el=>{const n=+el.dataset.count,t0=performance.now();const tk=now=>{const f=clamp((now-t0)/1300,0,1);el.textContent=Math.round(n*(1-Math.pow(1-f,3))).toLocaleString();if(f<1)requestAnimationFrame(tk)};requestAnimationFrame(tk)});
  [...$('wBars').children].forEach((b,i)=>b.firstChild.style.width=i<WR.i?'100%':'0')}
function wStep(d){const n=$('wCards').children.length;WR.i=clamp(WR.i+d,0,n-1);WR.t0=performance.now();showW()}
(function wloop(now){requestAnimationFrame(wloop);if(cur!=='wrapped'||WR.paused||document.hidden)return;const n=$('wCards').children.length;if(!n)return;const f=(now-WR.t0)/WR.dur;const b=$('wBars').children[WR.i];if(b)b.firstChild.style.width=clamp(f,0,1)*100+'%';if(f>=1&&WR.i<n-1)wStep(1)})(0);
$('wNext').onclick=()=>wStep(1);$('wPrev').onclick=()=>wStep(-1);
$('wPause').onclick=()=>{WR.paused=!WR.paused;$('wPause').textContent=WR.paused?'Play':'Pause';if(!WR.paused)WR.t0=performance.now()-WR.dur*parseFloat($('wBars').children[WR.i]?.firstChild.style.width||0)/100};
$('wRe').onclick=()=>{WR.i=0;WR.t0=performance.now();showW()};
addEventListener('keydown',e=>{if(cur!=='wrapped')return;if(e.key==='ArrowRight')wStep(1);if(e.key==='ArrowLeft')wStep(-1)});
REFRESH.wrapped=buildWrapped;ENTER.wrapped=()=>{WR.i=0;WR.t0=performance.now();showW()};

/* ---------- EXPENSES ---------- */
const CUR={USD:'$',EUR:'€',GBP:'£',INR:'₹',JPY:'¥',AUD:'A$',CAD:'C$',SGD:'S$',AED:'AED '};
const AVC=['#ffb547','#5b8cff','#3ccf7a','#ff6a3d','#c9b6ff','#ff8fb1','#2fd3c4','#ffd23f'];
const SP=(()=>{let d=null;try{d=JSON.parse(localStorage.getItem('ts-split'))}catch(e){}return d||{cur:'EUR',ppl:['You','Alex','Sam','Maya'],ex:[{d:'Tram 28 day passes',a:25.6,p:'Alex',w:['You','Alex','Sam','Maya']},{d:'Dinner in Alfama',a:96,p:'You',w:['You','Alex','Sam','Maya']},{d:'Sintra palace tickets',a:60,p:'Sam',w:['You','Alex','Sam']},{d:'Port tasting, Porto',a:44,p:'Maya',w:['You','Maya']}]}})();
const spSave=()=>{try{localStorage.setItem('ts-split',JSON.stringify(SP))}catch(e){}};
const money=n=>{const s=CUR[SP.cur]||'';const v=Math.abs(n);return(n<0?'−':'')+s+(SP.cur==='JPY'?Math.round(v).toLocaleString():v.toFixed(2))};
function renderSplit(){
  $('cur').innerHTML=Object.keys(CUR).map(k=>`<option ${k===SP.cur?'selected':''}>${k}</option>`).join('');
  $('ppl').innerHTML=SP.ppl.map((p,i)=>`<span class="pp"><span class="av" style="background:${AVC[i%8]}">${esc(p[0].toUpperCase())}</span>${esc(p)}${SP.ppl.length>2?`<button data-rm="${i}" aria-label="Remove ${esc(p)}">×</button>`:''}</span>`).join('');
  $('eP').innerHTML=SP.ppl.map(p=>`<option>${esc(p)}</option>`).join('');
  $('eW').innerHTML='<span style="color:var(--mute);font-size:13px;align-self:center">Split between</span>'+SP.ppl.map(p=>`<label><input type="checkbox" checked value="${esc(p)}">${esc(p)}</label>`).join('');
  $('exl').innerHTML=SP.ex.map((e,i)=>`<div><span>${esc(e.d)}<br><small>${esc(e.p)} paid · split ${e.w.length} way${e.w.length>1?'s':''}</small></span><b>${money(e.a)}</b><button data-dx="${i}" aria-label="Delete">×</button></div>`).reverse().join('')||'<p style="color:var(--mute)">No expenses yet.</p>';
  const bal=Object.fromEntries(SP.ppl.map(p=>[p,0]));let tot=0;SP.ex.forEach(e=>{const w=e.w.filter(x=>x in bal);if(!w.length||!(e.p in bal))return;tot+=e.a;bal[e.p]+=e.a;w.forEach(x=>bal[x]-=e.a/w.length)});
  $('tot').textContent=`${money(tot)} spent in total · ${money(tot/SP.ppl.length)} per person on average`;
  const mx=Math.max(1,...Object.values(bal).map(Math.abs));
  $('bal').innerHTML=SP.ppl.map((p,i)=>{const v=bal[p],w=Math.abs(v)/mx*50;return`<div><span>${esc(p)}</span><div class="tr"><i style="${v>=0?`left:50%;width:${w}%;background:#3ccf7a`:`left:${50-w}%;width:${w}%;background:#ff5470`}"></i><span>${v>=0?'gets back ':'owes '}${money(Math.abs(v))}</span></div></div>`}).join('');
  const cr=Object.entries(bal).filter(a=>a[1]>.005).sort((a,b)=>b[1]-a[1]),db=Object.entries(bal).filter(a=>a[1]<-.005).sort((a,b)=>a[1]-b[1]);const tx=[];
  let i=0,j=0;while(i<db.length&&j<cr.length){const v=Math.min(-db[i][1],cr[j][1]);tx.push([db[i][0],cr[j][0],v]);db[i][1]+=v;cr[j][1]-=v;if(-db[i][1]<.005)i++;if(cr[j][1]<.005)j++}
  const ci=p=>AVC[SP.ppl.indexOf(p)%8];
  $('settle').innerHTML=tx.length?tx.map(([a,b,v])=>`<div><span class="av" style="background:${ci(a)};width:32px;height:32px">${esc(a[0])}</span>${esc(a)}<span class="arr"></span><b>${money(v)}</b><span class="arr"></span>${esc(b)}<span class="av" style="background:${ci(b)};width:32px;height:32px">${esc(b[0])}</span></div>`).join('')+`<p class="note">${tx.length} payment${tx.length>1?'s':''} settle everything.</p>`:'<p class="note">Everyone is square.</p>';spSave()}
$('cur').onchange=e=>{SP.cur=e.target.value;renderSplit()};
$('ppl').onclick=e=>{const b=e.target.closest('[data-rm]');if(!b)return;const n=SP.ppl[+b.dataset.rm];SP.ppl.splice(+b.dataset.rm,1);SP.ex=SP.ex.filter(x=>x.p!==n).map(x=>({...x,w:x.w.filter(y=>y!==n)})).filter(x=>x.w.length);renderSplit()};
$('addP').onsubmit=e=>{e.preventDefault();const n=$('pIn').value.trim();if(!n||SP.ppl.includes(n))return;SP.ppl.push(n);$('pIn').value='';renderSplit()};
$('exF').onsubmit=e=>{e.preventDefault();const w=[...$('eW').querySelectorAll('input:checked')].map(x=>x.value);const a=parseFloat($('eA').value);if(!w.length){toast('Pick at least one person to split with.');return}if(!(a>0))return;SP.ex.push({d:$('eD').value.trim(),a,p:$('eP').value,w});$('eD').value='';$('eA').value='';renderSplit();toast('Expense added.')};
$('exl').onclick=e=>{const b=e.target.closest('[data-dx]');if(b){SP.ex.splice(+b.dataset.dx,1);renderSplit()}};
renderSplit();

/* ---------- boot ---------- */
(async()=>{renderNav();await (document.fonts?.ready||Promise.resolve());await loadSample();go(location.hash.slice(1)||'home')})();
