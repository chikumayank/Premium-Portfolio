/* ---------- MAP ---------- */
const MP={vb:null,base:null,route:[],sel:-1,anim:0};
const merc=(lat,lon)=>[lon,-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*180/Math.PI];
function renderMap(replay){MP.fitted=0;
  const svg=$('map'),L=live(),geo=L.filter(p=>p.lat!=null);const W=svg.clientWidth||1000,H=svg.clientHeight||600;
  $('mapLeg').innerHTML='';
  if(!geo.length){svg.innerHTML=`<text x="50%" y="50%" text-anchor="middle" fill="#101a2c" font-size="18" font-family="Inter">None of these photos have a location.</text><text x="50%" y="56%" text-anchor="middle" fill="#6e6c7c" font-size="14" font-family="Inter">Turn on location for your camera app, and the route draws itself next time.</text>`;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    $('mapLede').textContent='No GPS data in this set of photos.';return}
  // order of visits
  const seq=[];geo.slice().sort((a,b)=>a.t-b.t).forEach(p=>{if(seq[seq.length-1]!==p.place)seq.push(p.place)});
  const used=[...new Set(seq)];
  let kmT=0;for(let i=1;i<seq.length;i++)kmT+=km(S.places[seq[i-1]],S.places[seq[i]]);
  const noGeo=L.length-geo.length;
  $('mapLede').textContent=`${used.length} place${used.length===1?'':'s'} · about ${Math.round(kmT).toLocaleString()} km between them${noGeo?` · ${noGeo} photos without location`:''}. Drag to pan, scroll or pinch to zoom, tap a place to open it.`;
  const pts=geo.map(p=>merc(p.lat,p.lon));let x0=Math.min(...pts.map(p=>p[0])),x1=Math.max(...pts.map(p=>p[0])),y0=Math.min(...pts.map(p=>p[1])),y1=Math.max(...pts.map(p=>p[1]));
  let sw=Math.max(x1-x0,.02),sh=Math.max(y1-y0,.02);const cx=(x0+x1)/2,cy=(y0+y1)/2;
  const ar=W/H;if(sw/sh<ar)sw=sh*ar;else sh=sw/ar;sw*=1.6;sh*=1.6;
  if(!MP.base||replay!=='keep'){MP.base={x:cx-sw/2,y:cy-sh/2,w:sw,h:sh};MP.vb={...MP.base}}
  MP.geo=geo;MP.seq=seq;MP.used=used;
  drawMap(replay!=='keep')}
function drawMap(animate){
  const svg=$('map'),vb=MP.vb,u=vb.w/(svg.clientWidth||1000);svg.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  // graticule
  const step=Math.pow(10,Math.floor(Math.log10(vb.w/4)));let g='';
  for(let x=Math.floor(vb.x/step)*step;x<vb.x+vb.w;x+=step)g+=`<line x1="${x}" y1="${vb.y}" x2="${x}" y2="${vb.y+vb.h}"/>`;
  for(let y=Math.floor(vb.y/step)*step;y<vb.y+vb.h;y+=step)g+=`<line x1="${vb.x}" y1="${y}" x2="${vb.x+vb.w}" y2="${y}"/>`;
  const P=MP.used.map(i=>{const pl=S.places[i];return{i,pl,xy:merc(pl.lat,pl.lon)}});const byI=Object.fromEntries(P.map(p=>[p.i,p]));
  P.forEach(p=>p.o=p.xy.slice());const minD=96*u*((svg.clientWidth||1000)<600?.72:1);for(let it=0;it<80;it++)for(let a=0;a<P.length;a++)for(let b=a+1;b<P.length;b++){const A=P[a].xy,B=P[b].xy;let dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy);if(d<minD){if(d<1e-9){dx=u;dy=0;d=u}const m=(minD-d)/2/d;A[0]-=dx*m;A[1]-=dy*m;B[0]+=dx*m;B[1]+=dy*m}}
  if(animate&&!MP.fitted){MP.fitted=1;const xs=P.map(p=>p.xy[0]),ys=P.map(p=>p.xy[1]);const m=60*u;const bx0=Math.min(...xs)-m,bx1=Math.max(...xs)+m,by0=Math.min(...ys)-m,by1=Math.max(...ys)+m*1.4;
   if(bx0<vb.x||bx1>vb.x+vb.w||by0<vb.y||by1>vb.y+vb.h){let w=Math.max(bx1-bx0,vb.w),h=Math.max(by1-by0,vb.h);const ar=vb.w/vb.h;if(w/h<ar)w=h*ar;else h=w/ar;const cx=(bx0+bx1)/2,cy=(by0+by1)/2;MP.base=MP.vb={x:cx-w/2,y:cy-h/2,w,h};MP.base={...MP.vb};return drawMap(true)}}
  const leaders=P.map(p=>Math.hypot(p.xy[0]-p.o[0],p.xy[1]-p.o[1])>4*u?`<line x1="${p.o[0]}" y1="${p.o[1]}" x2="${p.xy[0]}" y2="${p.xy[1]}" stroke="#101a2c55" stroke-width="${1.2*u}"/><circle cx="${p.o[0]}" cy="${p.o[1]}" r="${3.5*u}" fill="#fff"/>`:'').join('');
  let d='';MP.seq.forEach((pi,k)=>{const [x,y]=byI[pi].o;if(!k){d+=`M${x} ${y}`;return}const [px,py]=byI[MP.seq[k-1]].o;const mx=(px+x)/2,my=(py+y)/2,dx=x-px,dy=y-py;d+=` Q${mx-dy*.25} ${my+dx*.25} ${x} ${y}`});
  const dots=MP.geo.map(p=>{const [x,y]=merc(p.lat,p.lon);return`<circle cx="${x}" cy="${y}" r="${2.2*u}" fill="${MOODS[MI[p.mood]].c}" opacity=".55"/>`}).join('');
  const firstDay=i=>{const ps=MP.geo.filter(p=>p.place===i);return Math.min(...ps.map(p=>p.day))};
  const pins=P.map(({i,pl,xy},k)=>{const ps=MP.geo.filter(p=>p.place===i).sort((a,b)=>b.score-a.score);const top=ps[0];const r=(22+Math.min(16,Math.sqrt(ps.length)*2.5))*u;const col=DAYC[firstDay(i)%10];
    return`<g class="pin" data-pl="${i}" transform="translate(${xy[0]} ${xy[1]})" style="--d:${k}" tabindex="0" role="button" aria-label="${esc(pl.name)}, ${ps.length} photos"><g class="pg"><circle r="${r+4*u}" fill="${col}"/><clipPath id="cp${i}"><circle r="${r}"/></clipPath><image href="${top.url}" x="${-r}" y="${-r}" width="${r*2}" height="${r*2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#cp${i})"/>
      <g transform="translate(${r*.75} ${-r*.75})"><circle r="${11*u}" fill="#fff" stroke="${col}" stroke-width="${2*u}"/><text text-anchor="middle" dy="${4*u}" font-size="${11*u}" font-weight="800" fill="#101a2c" font-family="Inter">${ps.length}</text></g>
      <text y="${r+22*u}" text-anchor="middle" font-size="${14*u}" font-weight="700" fill="#101a2c" font-family="Rethink Sans,Inter" paint-order="stroke" stroke="#dff0ff" stroke-width="${4*u}">${esc(pl.name)}</text></g></g>`}).join('');
  svg.innerHTML=`<defs><filter id="glow"><feGaussianBlur stdDeviation="${4*u}"/></filter><linearGradient id="rg"><stop offset="0" stop-color="#ff6a3d"/><stop offset="1" stop-color="#ffb547"/></linearGradient></defs>
   <g stroke="#0a3a6618" stroke-width="${u}">${g}</g>${dots}
   <path d="${d}" fill="none" stroke="#ff6a3d" stroke-width="${8*u}" filter="url(#glow)" opacity=".5" class="rt"/>
   <path d="${d}" fill="none" stroke="url(#rg)" stroke-width="${3.2*u}" stroke-linecap="round" class="rt" id="rtp"/>
   <path d="${d}" fill="none" stroke="#0b0b10" stroke-width="${1.2*u}" stroke-dasharray="${6*u} ${8*u}" opacity=".7"/>
   ${leaders}<circle id="trv" r="${7*u}" fill="#fff" opacity="0"/>${pins}`;
  $('mapLeg').innerHTML=[...new Set(MP.used.map(firstDay))].sort((a,b)=>a-b).map(dd=>`<span><i style="background:${DAYC[dd%10]}"></i>Day ${dd+1}</span>`).join('');
  if(animate&&!reduce){const rt=svg.querySelectorAll('.rt'),len=$('rtp').getTotalLength();rt.forEach(r=>{r.style.strokeDasharray=len;r.style.strokeDashoffset=len});
    const pinsEl=[...svg.querySelectorAll('.pin .pg')];pinsEl.forEach(p=>{p.style.transform='scale(0)';p.style.transformOrigin='center';p.style.transformBox='fill-box'});
    const T=Math.min(6000,1400+MP.seq.length*500),t0=performance.now(),trv=$('trv');cancelAnimationFrame(MP.anim);
    const tick=now=>{const f=clamp((now-t0)/T,0,1),e=1-Math.pow(1-f,2);rt.forEach(r=>r.style.strokeDashoffset=len*(1-e));
      if(len>0){const pt=$('rtp').getPointAtLength(len*e);trv.setAttribute('cx',pt.x);trv.setAttribute('cy',pt.y);trv.setAttribute('opacity',f<1?1:0)}
      P.forEach((p,k)=>{const at=MP.seq.indexOf(p.i)/Math.max(1,MP.seq.length-1);const el=pinsEl[k];if(e>=at-.02&&!el._in){el._in=1;el.animate([{transform:'scale(0)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],{duration:600,easing:'cubic-bezier(.34,1.56,.64,1)',fill:'forwards'})}});
      if(f<1)MP.anim=requestAnimationFrame(tick)};MP.anim=requestAnimationFrame(tick)}}
(function bindMap(){const svg=$('map');const ptrs=new Map();let last=null;
  const toV=(cx,cy)=>{const r=svg.getBoundingClientRect(),vb=MP.vb;return[vb.x+(cx-r.left)/r.width*vb.w,vb.y+(cy-r.top)/r.height*vb.h]};
  const zoom=(k,cx,cy)=>{if(!MP.vb)return;const vb=MP.vb,[x,y]=toV(cx,cy);const nw=clamp(vb.w*k,MP.base.w/60,MP.base.w*3);const f=nw/vb.w;MP.vb={x:x-(x-vb.x)*f,y:y-(y-vb.y)*f,w:nw,h:vb.h*f};drawMap(false)};
  svg.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
  svg.addEventListener('pointerdown',e=>{if(e.target.closest('.pin'))return;svg.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);last=null});
  svg.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId)||!MP.vb)return;const prev=ptrs.get(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);
    if(ptrs.size===2){const [a,b]=[...ptrs.values()];const dd=Math.hypot(a[0]-b[0],a[1]-b[1]);if(last)zoom(last/dd,(a[0]+b[0])/2,(a[1]+b[1])/2);last=dd;return}
    const r=svg.getBoundingClientRect();MP.vb.x-=(e.clientX-prev[0])/r.width*MP.vb.w;MP.vb.y-=(e.clientY-prev[1])/r.height*MP.vb.h;svg.setAttribute('viewBox',`${MP.vb.x} ${MP.vb.y} ${MP.vb.w} ${MP.vb.h}`)});
  const up=e=>{ptrs.delete(e.pointerId);last=null};svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
  const pick=e=>{const g=e.target.closest('.pin');if(g)openPlace(+g.dataset.pl)};svg.addEventListener('click',pick);svg.addEventListener('keydown',e=>{if(e.key==='Enter')pick(e)});
  const r=svg.getBoundingClientRect.bind(svg);$('zin').onclick=()=>{const b=r();zoom(.6,b.left+b.width/2,b.top+b.height/2)};$('zout').onclick=()=>{const b=r();zoom(1.6,b.left+b.width/2,b.top+b.height/2)};
  $('replay').onclick=()=>{MP.vb={...MP.base};drawMap(true)};
})();
function openPlace(i){const pl=S.places[i];const ps=live().filter(p=>p.place===i).sort((a,b)=>a.t-b.t);MP.sel=i;
  $('dwT').textContent=pl.name;$('dwT').contentEditable='true';$('dwT').spellcheck=false;$('dwT').title='Click to rename';
  const days=[...new Set(ps.map(p=>p.day))].map(d=>'Day '+(d+1)).join(', ');$('dwS').textContent=`${ps.length} photos · ${days}`;
  $('dwStrip').innerHTML=ps.map(p=>`<img src="${p.url}" data-id="${p.id}" alt="Photo at ${esc(pl.name)}" loading="lazy">`).join('');$('drawer').classList.add('on');MP.ids=ps.map(p=>p.id)}
$('dwT').addEventListener('input',()=>{if(MP.sel>=0){S.places[MP.sel].name=$('dwT').textContent.trim().slice(0,40)||'Unnamed';clearTimeout(MP.rn);MP.rn=setTimeout(()=>{drawMap(false);REFRESH.home();storyDirty()},600)}});
$('dwT').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}});
$('dwX').onclick=()=>$('drawer').classList.remove('on');
$('dwStrip').onclick=e=>{const im=e.target.closest('[data-id]');if(im)openLB(+im.dataset.id,MP.ids)};
REFRESH.map=()=>{MP.base=null;$('drawer').classList.remove('on');if(cur==='map')renderMap()};
ENTER.map=()=>requestAnimationFrame(()=>renderMap(MP.base?'keep':undefined));
addEventListener('resize',()=>{if(cur==='map'){MP.base=null;renderMap('keep')}});

/* ---------- ASK ---------- */
const SYN={sea:/\b(sea|ocean|beach|coast|sky|blue sky|water|waves?|boat|seaside)\b/,green:/\b(green|nature|forest|trees?|park|garden|hills?|mountains?|countryside|vineyards?|hike|hiking)\b/,
 gold:/\b(sunsets?|sunrise|golden|dusk|dawn|warm light|evening sky)\b/,night:/\b(night|dark|lights|nightlife|after dark|stars|moon)\b/,
 stone:/\b(streets?|city|stone|buildings?|architecture|alley|old town|cobbles?)\b/,vivid:/\b(colou?rful|vivid|bright|vibrant|pop|tram)\b/,soft:/\b(soft|pastel|calm|food|cafe|coffee|breakfast|flowers?|dessert|cake)\b/};
const HUES={red:[345,15],orange:[15,45],yellow:[45,70],green:[70,170],blue:[170,250],purple:[250,300],pink:[300,345]};
function ask(q){
  const s=' '+q.toLowerCase()+' ';let L=live();const why=[];
  const moods=Object.entries(SYN).filter(([k,re])=>re.test(s)).map(([k])=>k);
  const hues=Object.keys(HUES).filter(h=>new RegExp('\\b'+h+'\\b').test(s)&&!(h==='green'&&moods.includes('green')));
  if(moods.length){L=L.filter(p=>moods.includes(p.mood));why.push(moods.map(m=>MOODS[MI[m]].n.toLowerCase()).join(' or '))}
  if(/\blive\b/.test(s)&&L.some(isLive)){L=L.filter(isLive);why.push('Live Photos')}
  else if(/\b(videos?|clips?|movies?)\b/.test(s)){L=L.filter(isClip);why.push('videos')}
  if(hues.length){L=L.filter(p=>hues.some(h=>{const[a,b]=HUES[h];return a<b?p.hue>=a&&p.hue<b:p.hue>=a||p.hue<b})&&p.Sat>.18);why.push(hues.join('/')+' tones')}
  if(!moods.length&&!hues.length){const ws=(s.match(/[a-z]{3,}/g)||[]).filter(w=>!/^(the|and|with|photos?|pictures?|videos?|clips?|movies?|live|show|find|all|day|best|top|from|our|last|first)$/.test(w));const hit=L.filter(p=>p.tags&&ws.some(w=>p.tags.some(t=>t.includes(w.replace(/s$/,'')))));if(hit.length){L=hit;why.push('showing '+ws.join(' '))}}
  let m;const nd=S.days.length;const words={first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,last:nd};
  if((m=s.match(/\bday\s*(\d+)\b/))){const d=+m[1]-1;L=L.filter(p=>p.day===d);why.push('day '+(d+1))}
  else if((m=s.match(/\b(first|second|third|fourth|fifth|sixth|seventh|last)\s+day\b/))){const d=words[m[1]]-1;L=L.filter(p=>p.day===d);why.push(m[1]+' day')}
  const pl=S.places.map((p,i)=>[i,p.name.toLowerCase()]).filter(([i,n])=>n.split(/[ ,]+/).some(w=>w.length>3&&s.includes(' '+w)));
  if(pl.length){const ids=pl.map(a=>a[0]);L=L.filter(p=>ids.includes(p.place));why.push('in '+pl.map(a=>S.places[a[0]].name).join(', '))}
  const hr=p=>new Date(p.t).getHours();
  if(/\bmorning\b/.test(s)){L=L.filter(p=>hr(p)>=5&&hr(p)<12);why.push('morning')}
  if(/\bafternoon\b/.test(s)){L=L.filter(p=>hr(p)>=12&&hr(p)<17);why.push('afternoon')}
  if(/\bevening\b/.test(s)&&!moods.includes('gold')){L=L.filter(p=>hr(p)>=17&&hr(p)<21);why.push('evening')}
  if(/\bblurr?y\b/.test(s)){L=L.filter(p=>p.blurry);why.push('blurry')}
  if(/\b(duplicates?|similar|same)\b/.test(s)){L=L.filter(p=>p.dupOf!=null);why.push('near-duplicates')}
  if(/\b(no location|without location|no gps)\b/.test(s)){L=L.filter(p=>p.lat==null);why.push('no location')}
  let lim=0;if((m=s.match(/\b(?:top|best)\s*(\d+)\b/)))lim=+m[1];
  if(/\b(best|top|sharpest|favou?rites?|highlights?|nicest|great)\b/.test(s)){L=L.filter(p=>p.dupOf==null&&!p.blurry).sort((a,b)=>b.score-a.score);if(!lim)lim=12;why.unshift('best')}
  else L.sort((a,b)=>a.t-b.t);
  if(lim)L=L.slice(0,lim);
  return{L,why,understood:why.length>0}}
const SUG=['best sunsets','after dark in Porto','day 3','top 9','blue tones','morning coffee','greenery','duplicates'];
function renderAskSug(){const pn=S.places[0]?.name.split(',')[0];const sg=S.sample?SUG:['best 12','sunsets','night',S.days.length>2?'day 2':'morning','blue tones',pn?pn.toLowerCase():'greenery','duplicates','blurry'];
  $('sugg').innerHTML=sg.map(x=>`<button class="chip" type="button">${esc(x)}</button>`).join('')}
function runAsk(q){$('askIn').value=q;const r=ask(q);ASKIDS=r.L.map(p=>p.id);
  $('ans').innerHTML=!r.understood?`I couldn't match <em>“${esc(q)}”</em>. Try a mood, colour, day, time of day or place.`:r.L.length?`<em>${r.L.length}</em> photo${r.L.length===1?'':'s'} · ${esc(r.why.join(' · '))}`:`No photos match ${esc(r.why.join(' · '))}.`;
  const B=bestSet();$('askGrid').innerHTML=r.understood?r.L.map((p,i)=>tileHTML(p,i,B.has(p.id))).join(''):''}
let ASKIDS=[];gridOpen($('askGrid'),()=>ASKIDS);
$('askF').onsubmit=e=>{e.preventDefault();const q=$('askIn').value.trim();if(q)runAsk(q)};
$('sugg').onclick=e=>{const b=e.target.closest('button');if(b)runAsk(b.textContent)};
REFRESH.ask=()=>{renderAskSug();if($('askIn').value)runAsk($('askIn').value);else{$('ans').textContent='';$('askGrid').innerHTML=''}};
ENTER.ask=()=>setTimeout(()=>$('askIn').focus(),300);
