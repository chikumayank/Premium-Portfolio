/* ---------- MAP: Natural Earth coastlines, cities and lakes, drawn here ---------- */
const MP={c:{x:138,y:-38,s:40},stops:[],seq:[],vis:[],f:1,open:-1,raf:0};
const merc=(lat,lon)=>[lon,-Math.log(Math.tan(Math.PI/4+clamp(lat,-84,84)*Math.PI/360))*180/Math.PI];
let GEO=null,geoP=null;
function unpack(s){const o=[];let i=0,x=0,y=0;const next=()=>{let b,sh=0,r=0;do{b=s.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5}while(b>=32);return r&1?~(r>>1):r>>1};while(i<s.length){x+=next();y+=next();o.push(merc(y/500,x/500))}
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [a,b] of o){if(a<x0)x0=a;if(a>x1)x1=a;if(b<y0)y0=b;if(b>y1)y1=b}return{o,b:[x0,y0,x1,y1],p:null}}
const shapePath=s=>{if(!s.p){s.p=new Path2D();s.o.forEach(([x,y],i)=>i?s.p.lineTo(x,y):s.p.moveTo(x,y));s.o=null}return s.p};
const loadGeo=()=>geoP||(geoP=fetch('geo/world.json').then(r=>r.json()).then(g=>{for(const k of ['land','lake','urban','river','line'])g[k]=g[k].map(unpack);g.place=g.place.map(([n,lon,lat,pop,c])=>({n,lat,lon,pop,c:g.country[c],m:merc(lat,lon)}));return GEO=g}).catch(e=>{geoP=null;throw e}));
/* a fuller list for India, fetched only when it can help: towns, villages and holiday places, with other spellings and the state */
let IND=null,indP=null;const loadIndia=()=>indP||(indP=fetch('geo/india.json').then(r=>r.json()).then(g=>IND=g.town.map(([n,lat,lon,pop,s,a])=>({n,lat,lon,pop,c:g.state[s]||'India',alt:a?a.split('|'):[]}))).catch(e=>{indP=null;throw e}));
const inIndia=p=>p.lat>6&&p.lat<37.5&&p.lon>68&&p.lon<97.5;
const towns=()=>IND&&GEO?GEO.place.filter(p=>p.c!=='India').concat(IND):GEO?.place||[];
/* real names for stops, from the nearest town on the map */
async function nameStops(){const pl=S.places;if(!pl.some(p=>p.auto))return;try{await loadGeo()}catch(e){return}if(pl.some(p=>p.auto&&inIndia(p)))await loadIndia().catch(()=>{});if(S.places!==pl)return;const calm=window.staysSaved?.();let n=0;const used={},T=towns().filter(q=>!q.alt||q.pop>=5);
  pl.forEach(p=>{if(!p.auto||!/^Stop \d+$/.test(p.name))return;let b=null,bd=70;for(const q of T){if(Math.abs(q.lat-p.lat)>1)continue;const d=km(p,q)-Math.min(8,q.pop/800);if(d<bd){bd=d;b=q}}if(!b)return;const nm=(bd<14?'':'Near ')+b.n;used[nm]=(used[nm]||0)+1;p.name=used[nm]>1?`${nm} (${used[nm]})`:nm;n++});
  if(n)refreshAll();calm?.()}
function mapSize(){const c=$('mapC'),d=Math.min(2,devicePixelRatio);MP.W=c.clientWidth;MP.H=c.clientHeight;if(c.width!==Math.round(MP.W*d)||c.height!==Math.round(MP.H*d)){c.width=Math.round(MP.W*d);c.height=Math.round(MP.H*d)}MP.d=d}
const toS=([x,y])=>[MP.W/2+(x-MP.c.x)*MP.c.s,MP.H/2+(y-MP.c.y)*MP.c.s];
const later=()=>{if(!MP.raf)MP.raf=requestAnimationFrame(()=>{MP.raf=0;drawMap()})};
function drawMap(){if(cur!=='map')return;mapSize();const {W,H,d,c}=MP,x=$('mapC').getContext('2d');x.setTransform(d,0,0,d,0,0);x.fillStyle='#07090b';x.fillRect(0,0,W,H);
  if(GEO){const x0=c.x-W/2/c.s,x1=c.x+W/2/c.s,y0=c.y-H/2/c.s,y1=c.y+H/2/c.s;x.setTransform(d*c.s,0,0,d*c.s,d*(W/2-c.x*c.s),d*(H/2-c.y*c.s));
    const each=(k,min,f)=>{for(const s of GEO[k]){const b=s.b;if(b[2]<x0||b[0]>x1||b[3]<y0||b[1]>y1||Math.max(b[2]-b[0],b[3]-b[1])*c.s<min)continue;f(shapePath(s))}};x.lineJoin='round';
    x.fillStyle='#1b1d20';x.strokeStyle='#4b5057';x.lineWidth=1/c.s;each('land',1.2,p=>{x.fill(p);x.stroke(p)});
    if(c.s>60){x.fillStyle='#2d3035';each('urban',2,p=>x.fill(p))}
    x.fillStyle='#07090b';each('lake',2,p=>x.fill(p));if(c.s>28){x.strokeStyle='#0b0e11';x.lineWidth=1.4/c.s;each('river',6,p=>x.stroke(p))}
    x.strokeStyle='#5a5f67';x.lineWidth=.8/c.s;x.setLineDash([3/c.s,3/c.s]);each('line',4,p=>x.stroke(p));x.setLineDash([])}
  x.setTransform(d,0,0,d,0,0);
  // the route
  const R=MP.seq.map(i=>toS(MP.stops[i].m)),pts=[];R.forEach((b,i)=>{if(!i){pts.push(b);return}const a=R[i-1],mx=(a[0]+b[0])/2-(b[1]-a[1])*.16,my=(a[1]+b[1])/2+(b[0]-a[0])*.16;for(let k=1;k<=24;k++){const t=k/24,u=1-t;pts.push([u*u*a[0]+2*u*t*mx+t*t*b[0],u*u*a[1]+2*u*t*my+t*t*b[1]])}});
  const n=(pts.length-1)*MP.f,m=Math.floor(n);if(pts.length>1){x.beginPath();pts.slice(0,m+1).forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));let h=pts[m];if(m<pts.length-1){const q=pts[m+1],f=n-m;h=[h[0]+(q[0]-h[0])*f,h[1]+(q[1]-h[1])*f];x.lineTo(...h)}x.strokeStyle='#fff';x.lineWidth=2;x.lineCap='round';x.stroke();if(MP.f<1){x.fillStyle='#fff';x.beginPath();x.arc(h[0],h[1],6,0,7);x.fill();x.fillStyle='#ffffff2b';x.beginPath();x.arc(h[0],h[1],15,0,7);x.fill()}}
  // photo pins: stops closer than a thumb's width share one
  const G2=[];MP.stops.forEach((s,i)=>{const at=MP.seq.indexOf(i);if(at>0&&at*24>n+.5)return;const [px,py]=toS(s.m),g=G2.find(g=>Math.hypot(g.x-px,g.y-py)<66);if(g)g.i.push(i);else G2.push({x:px,y:py,i:[i]})});
  const box=$('pins'),seen=new Set();MP.vis=G2;G2.forEach(g=>{const key=g.i.join('_'),ps=g.i.map(i=>MP.stops[i]);seen.add(key);let e=box.querySelector(`[data-k="${key}"]`);
    if(!e){e=document.createElement('button');e.className='pin'+(MP.f<1&&!reduce?' in':'');e.dataset.k=key;const top=ps.map(s=>s.top).sort((a,b)=>b.score-a.score)[0];e.setAttribute('aria-label',ps.map(s=>s.name).join(', '));e.innerHTML=`<span><img src="${top.url}" alt=""><b>${ps.reduce((a,s)=>a+s.n,0)}</b></span>`;box.append(e)}
    e.classList.toggle('on',g.i.includes(MP.open));e.style.transform=`translate3d(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px,0)`;e.style.zIndex=Math.round(g.y)+1000});
  [...box.children].forEach(e=>{if(!seen.has(e.dataset.k))e.remove()});
  // town names, biggest first, never on top of a pin or each other
  if(GEO){const mh=$('mapT').parentNode,B=G2.map(g=>[g.x-42,g.y-82,g.x+42,g.y+8]);B.push([0,0,mh.offsetLeft+mh.offsetWidth+8,mh.offsetTop+mh.offsetHeight+8]);let k=0;x.textAlign='left';x.textBaseline='middle';for(const q of GEO.place){if(k>42)break;const [px,py]=toS(q.m);if(px<8||px>W-20||py<70||py>H-20)continue;const big=q.pop>3000,sz=big?15:13;x.font=`${big?500:400} ${sz}px Geist,Inter,sans-serif`;const w=x.measureText(q.n).width,b=[px-6,py-11,px+w+14,py+11];if(B.some(a=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]))continue;B.push(b);k++;x.fillStyle='#8d9299';x.beginPath();x.arc(px,py,big?2.5:1.8,0,7);x.fill();x.lineWidth=3;x.strokeStyle='#101214';x.strokeText(q.n,px+8,py);x.fillStyle=big?'#d7dadf':'#a0a5ad';x.fillText(q.n,px+8,py)}}}
const camFor=(idx,zoom)=>{const m=idx.map(i=>MP.stops[i].m),xs=m.map(p=>p[0]),ys=m.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),small=MP.W<700,pw=small?60:180,pt=small?210:230,pb=small?210:150;
  const s=clamp(Math.min((MP.W-pw*2)/Math.max(x1-x0,1e-6),(MP.H-pt-pb)/Math.max(y1-y0,1e-6)),8,zoom||900);return{x:(x0+x1)/2,y:(y0+y1)/2+(pb-pt)/2/s,s}};
let fly=0;function flyTo(to,T=1400){cancelAnimationFrame(fly);if(reduce){MP.c=to;later();return}const a={...MP.c},t0=performance.now(),dist=Math.hypot((to.x-a.x)*a.s,(to.y-a.y)*a.s)/MP.W,dip=Math.min(1.2,Math.log2(1+dist)*.5);
  const step=now=>{const f=clamp((now-t0)/T,0,1),e=E.io(f),s=Math.exp(Math.log(a.s)+(Math.log(to.s)-Math.log(a.s))*e-Math.sin(f*Math.PI)*dip);const k=Math.abs(to.s-a.s)<1e-6?e:(1/a.s-1/Math.exp(Math.log(a.s)+(Math.log(to.s)-Math.log(a.s))*e))/(1/a.s-1/to.s);MP.c={x:a.x+(to.x-a.x)*k,y:a.y+(to.y-a.y)*k,s};drawMap();if(f<1&&cur==='map')fly=requestAnimationFrame(step)};fly=requestAnimationFrame(step)}
let runA=0;function playRoute(){cancelAnimationFrame(runA);closeStop();MP.c=camFor(MP.stops.map((_,i)=>i));if(reduce||MP.seq.length<2){MP.f=1;drawMap();return}$('pins').innerHTML='';const T=clamp(MP.seq.length*650,2200,9000),t0=performance.now();const step=now=>{MP.f=clamp((now-t0)/T,0,1);drawMap();if(MP.f<1&&cur==='map')runA=requestAnimationFrame(step);else{MP.f=1;drawMap()}};runA=requestAnimationFrame(step)}
function renderMap(){const L=live(),geo=L.filter(p=>p.place>=0).sort((a,b)=>a.t-b.t);MP.stops=S.places.map((p,i)=>{const ps=geo.filter(q=>q.place===i);return ps.length?{name:p.name,m:merc(p.lat,p.lon),n:ps.length,top:[...ps].sort((a,b)=>b.score-a.score)[0],day:Math.min(...ps.map(q=>q.day)),i}:null}).filter(Boolean);
  const at=Object.fromEntries(MP.stops.map((s,k)=>[s.i,k]));MP.seq=[];geo.forEach(p=>{const k=at[p.place];if(MP.seq[MP.seq.length-1]!==k)MP.seq.push(k)});MP.f=1;MP.open=-1;$('drawer').classList.remove('on');$('pins').innerHTML='';
  const no=L.length-geo.length;$('mapT').textContent=S.trip.split(',')[0];$('replay').hidden=MP.seq.length<2;
  $('mapLede').textContent=MP.stops.length?`${plural(MP.stops.length,'stop')}, about ${Math.round(routeKm()).toLocaleString()} km between them.${no?` ${plural(no,'photo')} had no location.`:''}`:'None of these photos have a location. Turn on location for your camera app and the route draws itself next time.';
  $('stops').innerHTML=MP.stops.map((s,k)=>`<button data-k="${k}"><img src="${s.top.url}" alt=""><span><b>${esc(s.name)}</b><small>Day ${s.day+1}, ${plural(s.n,'photo')}</small></span></button>`).join('')}
function openStop(k){const s=MP.stops[k];if(!s)return;MP.open=k;MP.f=1;const ps=live().filter(p=>p.place===s.i);MP.ids=ps.map(p=>p.id);$('dwT').textContent=s.name;$('dwS').textContent=`${plural(ps.length,'photo')}, ${fmtDate(ps[0].t)}`;$('dwStrip').innerHTML=ps.filter(p=>p.dupOf==null&&!p.blurry).map(p=>`<img src="${p.url}" data-id="${p.id}" width="${p.iw}" height="${p.ih}" alt="${esc(what(p))}">`).join('');$('drawer').classList.add('on');
  [...$('stops').children].forEach((b,i)=>b.classList.toggle('on',i===k));$('stops').children[k].scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest',inline:'center'});const s2=clamp(MP.c.s*2,420,900),wide=MP.W>860;flyTo({x:s.m[0]+(wide?190/s2:0),y:s.m[1]+(wide?0:MP.H*.14/s2),s:s2})}
function closeStop(){MP.open=-1;$('drawer').classList.remove('on');[...$('stops').children].forEach(b=>b.classList.remove('on'));later()}
$('stops').onclick=e=>{const b=e.target.closest('[data-k]');if(b){cancelAnimationFrame(runA);openStop(+b.dataset.k)}};$('dwX').onclick=closeStop;$('dwStrip').onclick=e=>{const m=e.target.closest('[data-id]');if(m)openLB(+m.dataset.id,MP.ids)};
$('pins').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k.split('_').map(Number);cancelAnimationFrame(runA);MP.f=1;if(k.length===1)return openStop(k[0]);const to=camFor(k,2600);if(to.s<MP.c.s*1.2)openStop(k[0]);else flyTo(to)};
(function(){const c=$('mapC'),P=new Map();let last=0;const zoom=(k,px,py)=>{cancelAnimationFrame(fly);const s=clamp(MP.c.s*k,3,3600),ax=MP.c.x+(px-MP.W/2)/MP.c.s,ay=MP.c.y+(py-MP.H/2)/MP.c.s;MP.c={s,x:ax-(px-MP.W/2)/s,y:clamp(ay-(py-MP.H/2)/s,-150,150)};later()};
  c.addEventListener('wheel',e=>{e.preventDefault();const r=c.getBoundingClientRect();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);last=0;cancelAnimationFrame(fly)});
  c.addEventListener('pointermove',e=>{const q=P.get(e.pointerId);if(!q)return;P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),r=c.getBoundingClientRect();if(last)zoom(d/last,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top);last=d;return}
    MP.c={...MP.c,x:MP.c.x-(e.clientX-q[0])/MP.c.s,y:clamp(MP.c.y-(e.clientY-q[1])/MP.c.s,-150,150)};later()});
  const up=e=>{P.delete(e.pointerId);last=0};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  c.ondblclick=e=>{const r=c.getBoundingClientRect();zoom(2,e.clientX-r.left,e.clientY-r.top)};$('zin').onclick=()=>{const c=MP.c;flyTo({...c,s:Math.min(3600,c.s*2)},350)};$('zout').onclick=()=>{const c=MP.c;flyTo({...c,s:Math.max(3,c.s/2)},350)}})();
$('replay').onclick=playRoute;addEventListener('resize',()=>{if(cur==='map')later()});
REFRESH.map=()=>{renderMap();if(cur==='map')ENTER.map()};
ENTER.map=()=>{mapSize();if(MP.stops.length)MP.c=camFor(MP.stops.map((_,i)=>i));const lede=$('mapLede').textContent;if(!GEO)$('mapLede').textContent='Loading the map…';loadGeo().then(()=>{$('mapLede').textContent=lede;if(cur==='map')playRoute()},()=>{$('mapLede').textContent=lede+' The map background did not load.';playRoute()})};

/* ---------- ASK ---------- */
const SYN={sea:/\b(sea|ocean|beach|coast|sky|blue sky|water|waves?|boat|seaside)\b/,green:/\b(green|nature|forest|trees?|park|garden|hills?|mountains?|countryside|vineyards?|hike|hiking)\b/,
 gold:/\b(sunsets?|sunrise|golden|dusk|dawn|warm light|evening sky)\b/,night:/\b(night|dark|lights|nightlife|after dark|stars|moon)\b/,
 stone:/\b(streets?|city|stone|buildings?|architecture|alley|old town|cobbles?)\b/,vivid:/\b(colou?rful|vivid|bright|vibrant|pop|tram)\b/,soft:/\b(soft|pastel|calm|food|cafe|coffee|breakfast|flowers?|dessert|cake)\b/};
const HUES={red:[345,15],orange:[15,45],yellow:[45,70],green:[70,170],blue:[170,250],purple:[250,300],pink:[300,345]};
function ask(q){
  const s=' '+q.toLowerCase()+' ';let L=live();const why=[];
  const moods=Object.entries(SYN).filter(([k,re])=>re.test(s)).map(([k])=>k);
  const hues=Object.keys(HUES).filter(h=>new RegExp('\\b'+h+'\\b').test(s)&&!(h==='green'&&moods.includes('green')));
  if(moods.length){L=L.filter(p=>moods.includes(p.mood));if(/\b(sunsets?|dusk|evening sky)\b/.test(s))L=L.filter(p=>new Date(p.t).getHours()>=16);if(/\b(sunrise|dawn)\b/.test(s))L=L.filter(p=>new Date(p.t).getHours()<9);why.push(moods.map(m=>MOODS[MI[m]].n.toLowerCase()).join(' or '))}
  if(/\blive\b/.test(s)&&L.some(isLive)){L=L.filter(isLive);why.push('Live Photos')}
  else if(/\b(videos?|clips?|movies?)\b/.test(s)){L=L.filter(isClip);why.push('videos')}
  if(hues.length){L=L.filter(p=>hues.some(h=>{const[a,b]=HUES[h];return a<b?p.hue>=a&&p.hue<b:p.hue>=a||p.hue<b})&&p.Sat>.18);why.push(hues.join('/')+' tones')}
  if(!moods.length&&!hues.length){const ws=(s.match(/[a-z]{3,}/g)||[]).filter(w=>!/^(the|and|with|photos?|pictures?|videos?|clips?|movies?|live|show|find|all|day|best|top|from|our|last|first)$/.test(w));const hit=L.filter(p=>{const x=((p.tags||[]).join(' ')+' '+(p.cap||'')).toLowerCase();return ws.some(w=>x.includes(w.replace(/s$/,'')))});if(hit.length){L=hit;why.push('showing '+ws.join(' '))}}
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
  if(/\b(duplicates?|similar|same)\b/.test(s)){L=L.filter(p=>p.dupOf!=null);why.push('near-duplicates')}else L=L.filter(p=>p.dupOf==null)
  if(/\b(no location|without location|no gps)\b/.test(s)){L=L.filter(p=>p.place<0);why.push('no location')}
  let lim=0;if((m=s.match(/\b(?:top|best)\s*(\d+)\b/)))lim=+m[1];
  if(/\b(best|top|sharpest|favou?rites?|highlights?|nicest|great)\b/.test(s)){L=L.filter(p=>p.dupOf==null&&!p.blurry).sort((a,b)=>b.score-a.score);if(!lim)lim=12;why.unshift('best')}
  else L.sort((a,b)=>a.t-b.t);
  if(lim)L=L.slice(0,lim);
  return{L,why,understood:why.length>0}}
const SUG=['ramen','torii','Kyoto','day 5','after dark','top 9','blue tones','duplicates'];
function renderAskSug(){const pn=S.places[0]?.name.split(',')[0];const sg=S.sample?SUG:['best 12','sunsets','night',S.days.length>2?'day 2':'morning','blue tones',pn?pn.toLowerCase():'greenery','duplicates','blurry'];
  $('sugg').innerHTML=sg.map(x=>`<button class="chip" type="button">${esc(x)}</button>`).join('')}
function runAsk(q){$('askIn').value=q;const r=ask(q);ASKIDS=r.L.map(p=>p.id);
  $('ans').innerHTML=!r.understood?`Nothing matched <em>${esc(q)}</em>. Try a place, a day, a colour or a time of day.`:r.L.length?`<em>${r.L.length}</em> photo${r.L.length===1?'':'s'} · ${esc(r.why.join(' · '))}`:`No photos match ${esc(r.why.join(' · '))}.`;
  const B=bestSet();$('askGrid').innerHTML=r.understood?r.L.map((p,i)=>tileHTML(p,i,B.has(p.id))).join(''):''}
let ASKIDS=[];gridOpen($('askGrid'),()=>ASKIDS);
$('askF').onsubmit=e=>{e.preventDefault();const q=$('askIn').value.trim();if(q)runAsk(q)};
$('sugg').onclick=e=>{const b=e.target.closest('button');if(b)runAsk(b.textContent)};
REFRESH.ask=()=>{renderAskSug();if($('askIn').value)runAsk($('askIn').value);else{$('ans').textContent='';$('askGrid').innerHTML=''}};
ENTER.ask=()=>setTimeout(()=>$('askIn').focus(),300);
