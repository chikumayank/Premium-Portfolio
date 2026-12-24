/* ---------- STORY ENGINE ---------- */
const STYLES={
 cinematic:{n:'Cinematic',d:'Slow, warm, film-like',range:[2.3,3.6],tr:['fade','zoom','dip','fade'],pv:'linear-gradient(120deg,#1b1410,#7a3b1f 60%,#d89a5b)'},
 postcard:{n:'Postcard',d:'Framed prints on paper',range:[1.9,2.9],tr:['slide','lift','slide','spin'],pv:'linear-gradient(120deg,#f4efe6,#e9dcc6)'},
 punchy:{n:'Punchy',d:'Fast cuts, bold type',range:[.9,1.5],tr:['flash','wipe','cut','punch','wipe','cut'],pv:'linear-gradient(120deg,#ff3d7f,#ffb547 50%,#5b8cff)'}};
const MUSIC={calm:{n:'Calm',bpm:84},upbeat:{n:'Upbeat',bpm:118},epic:{n:'Epic',bpm:72},song:{n:'Your song',bpm:0},none:{n:'No music',bpm:100}};
const ST={style:'cinematic',music:'calm',len:30,title:'',sub:'',plan:null,dirty:true,t:0,play:false,ac:null,nodes:[],song:null,songBpm:0,songName:'',building:null,clipSound:true};
const sv=$('sv'),sx=sv.getContext('2d');
$('styles').innerHTML=Object.entries(STYLES).map(([k,s])=>`<button data-s="${k}" aria-pressed="${k===ST.style}"><div class="pv" style="background:${s.pv}"></div><b>${s.n}</b><small>${s.d}</small></button>`).join('');
$('music').innerHTML=Object.entries(MUSIC).map(([k,m])=>`<button class="chip" data-m="${k}" aria-pressed="${k===ST.music}">${m.n}</button>`).join('');
$('lens').innerHTML=[15,30,60].map(l=>`<button data-l="${l}" aria-pressed="${l===ST.len}">${l} s</button>`).join('');
$('styles').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;ST.style=b.dataset.s;$('styles').querySelectorAll('button').forEach(x=>x.ariaPressed=x===b);storyDirty(true)};
$('lens').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;ST.len=+b.dataset.l;$('lens').querySelectorAll('button').forEach(x=>x.ariaPressed=x===b);storyDirty(true)};
$('music').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;if(b.dataset.m==='song'){$('songIn').click();return}setMusic(b.dataset.m)};
function setMusic(k){ST.music=k;$('music').querySelectorAll('[data-m]').forEach(x=>x.ariaPressed=x.dataset.m===k);$('musicNote').textContent=k==='song'?`${ST.songName} · ${ST.songBpm} bpm detected, cuts land on its beat. For public posts, use music you have the rights to.`:k==='none'?'':'Original music, generated live in your browser. Free to use anywhere.';storyDirty(true)}
$('songIn').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('musicNote').textContent='Listening for the beat…';
  try{const ac=getAC();const buf=await ac.decodeAudioData(await f.arrayBuffer());ST.song=buf;ST.songBpm=bpmOf(buf);ST.songName=f.name.replace(/\.[^.]+$/,'');setMusic('song')}catch(err){$('musicNote').textContent='That audio file could not be read. Try an MP3 or M4A.'}};
$('clipS').onclick=()=>{ST.clipSound=!ST.clipSound;$('clipS').ariaPressed=ST.clipSound;if(ST.play&&!ST.silent){stopStory();playStory()}};
$('sT').oninput=e=>{ST.title=e.target.value;storyDirty()};$('sS').oninput=e=>{ST.sub=e.target.value;storyDirty()};
const getAC=()=>ST.ac||(ST.ac=new (window.AudioContext||window.webkitAudioContext)());
function bpmOf(buf){const d=buf.getChannelData(0),sr=buf.sampleRate,hop=Math.round(sr/100),n=Math.min(Math.floor(d.length/hop),100*90);const e=new Float32Array(n);
  for(let i=0;i<n;i++){let s=0;for(let j=0;j<hop;j+=4){const x=d[i*hop+j]||0;s+=x*x}e[i]=Math.sqrt(s)}
  const o=new Float32Array(n);for(let i=1;i<n;i++)o[i]=Math.max(0,e[i]-e[i-1]);let best=120,bv=-1;
  for(let bpm=70;bpm<=170;bpm++){const lag=6000/bpm;let s=0;for(let i=0;i+lag<n;i++){const a=Math.floor(i+lag),f=i+lag-a;s+=o[i]*(o[a]*(1-f)+(o[a+1]||0)*f)}s/=Math.pow(bpm,.15);if(s>bv){bv=s;best=bpm}}return best}
function curBpm(){return ST.music==='song'?ST.songBpm||120:MUSIC[ST.music].bpm}

/* plan */
function storyDirty(hard){if(hard){ST.dirty=true;stopStory();if(cur==='story')prepStory();else ST.plan=null;return}if(ST.plan){ST.plan.title=ST.title||S.trip.split(',')[0]||'Our trip';ST.plan.sub=ST.sub||defSub();if(!ST.play&&cur==='story')drawStory(ST.t)}}
const defSub=()=>{const d=S.days[0];return d?`${new Date(d.t).toLocaleDateString(undefined,{month:'long',year:'numeric'})} · ${S.days.length} day${S.days.length>1?'s':''}`:''};
function makePlan(o){const st=STYLES[o.style],beat=60/o.bpm;let k=1;while(k*beat<st.range[0]&&k<16)k*=2;const per=k*beat;
  const mn=o.style==='punchy'?1.9:2.5;let tb=1;while(tb*beat<mn)tb*=2;const tTitle=tb*beat;let eb=1;while(eb*beat<mn)eb*=2;const tEnd=eb*beat;
  const board=(o.board||[]).map(pById).filter(p=>p&&!S.removed.has(p.id));const useDay=!board.length&&o.style!=='punchy'&&S.days.length>1&&o.len>=60;
  const avail=o.len-tTitle-tEnd-(useDay?S.days.length*per*.75:0);const slots=Math.max(3,Math.floor(avail/per));let n=slots;
  const rank=p=>p.score+Math.min(4,loves(p))*.12+(isClip(p)?.15:isLive(p)?.05:0),long=p=>isClip(p)&&p.vid.dur>=per*2;const pool=live().filter(p=>p.dupOf==null&&!p.blurry);const byDay=S.days.map((d,i)=>pool.filter(p=>p.day===i).sort((a,b)=>rank(b)-rank(a)));
  const tot=pool.length||1;let quota;const share=()=>{quota=byDay.map(a=>Math.max(a.length?1:0,Math.round(a.length/tot*n)));
  while(quota.reduce((a,b)=>a+b,0)>n){const i=quota.indexOf(Math.max(...quota));quota[i]--}
  while(quota.reduce((a,b)=>a+b,0)<n&&quota.some((q,i)=>q<byDay[i].length)){let bi=-1,bs=-1;quota.forEach((q,i)=>{if(q<byDay[i].length&&byDay[i][q].score>bs){bs=byDay[i][q].score;bi=i}});if(bi<0)break;quota[bi]++}};
  /* a video gets two slots, so make room for it */
  share();const vids=()=>board.length?board.slice(0,n).filter(long).length:byDay.reduce((a,d,i)=>a+d.slice(0,quota[i]).filter(long).length,0);
  let dbl=Math.min(vids(),Math.floor(slots/4));n=slots-dbl;share();dbl=Math.min(dbl,vids());const dur=p=>long(p)&&dbl-->0?per*2:per;
  const segs=[];let t=0;const push=(o,d)=>{segs.push({...o,s:t,e:t+d});t+=d};
  push({type:'title',img:null},tTitle);let ti=0;
  /* everyone who added photos gets at least one shot, as long as there is room */
  const picks=byDay.map((a,i)=>a.slice(0,quota[i]));if(!board.length&&GR.on)GR.people.forEach(x=>{const cnt={};picks.flat().forEach(p=>cnt[whoId(p)]=(cnt[whoId(p)]||0)+1);if(cnt[x.id])return;const b=pool.filter(p=>whoId(p)===x.id).sort((a,b)=>rank(b)-rank(a))[0];if(!b)return;
    const spare=d=>picks[d].map((p,i)=>[rank(p),d,i,p]).filter(z=>cnt[whoId(z[3])]>1).sort((a,b)=>a[0]-b[0])[0],z=spare(b.day)||picks.map((_,d)=>spare(d)).filter(Boolean).sort((a,b)=>a[0]-b[0])[0];if(z){picks[z[1]].splice(z[2],1);picks[b.day].push(b)}});
  if(board.length)board.slice(0,n).forEach((p,j,a)=>push({type:'photo',p,first:!j||a[j-1].day!==p.day,day:p.day,tr:st.tr[ti++%st.tr.length],dir:ti%4},dur(p)));
  else picks.forEach((a,di)=>{a.sort((x,y)=>x.t-y.t);if(!a.length)return;
    if(useDay)push({type:'day',day:di},per*.75>1.4?Math.round(per*.75/beat)*beat||beat:beat*Math.ceil(1.4/beat));
    a.forEach((p,j)=>push({type:'photo',p,first:j===0,day:di,tr:st.tr[ti++%st.tr.length],dir:ti%4},dur(p)))});
  push({type:'end'},tEnd);
  return{segs,len:t,beat,per,style:o.style,title:ST.title||S.trip.split(',')[0]||'Our trip',sub:ST.sub||defSub(),by:GR.on&&GR.people.length>1?GR.people.filter(x=>live().some(p=>whoId(p)===x.id)).map(x=>x.id==='you'?'you':x.name):null,
    pal:kpal(pool.slice().sort((a,b)=>b.score-a.score).slice(0,40)),stats:{photos:live().length,days:S.days.length,places:S.places.length,km:Math.round(routeKm())}}}
async function prepStory(){const my=Symbol();ST.building=my;const plan=makePlan({style:ST.style,bpm:curBpm(),len:ST.len,board:S.board}),segs=plan.segs;
  freeClips(ST.plan);ST.plan=plan;ST.t=0;$('tLen').textContent=fmtT(plan.len);drawStory(0);
  // load images
  const ph=segs.filter(s=>s.type==='photo');
  await Promise.all(ph.filter(s=>s.p.src&&!s.p.file).map(s=>hi(s.p,1440)));
  for(const s of ph){s.img=await hi(s.p,1440);if(ST.building!==my)return}
  segs[0].img=ph[0]?.img;segs[segs.length-1].imgs=ph.slice(0,6).map(s=>s.img);
  await loadClips(plan,()=>ST.building!==my);
  if(ST.building!==my)return;$('clipS').hidden=!segs.some(s=>s.v&&isClip(s.p));ST.dirty=false;ST.t=segs[0].e*.85;ST.poster=true;setTimeout(()=>{if(ST.plan===plan&&cur==='story'&&!ST.play&&!EXP&&!ST.hold)playStory(true)},60);
  $('scrub').innerHTML=segs.map(s=>`<i style="flex:${(s.e-s.s).toFixed(2)};${s.p?`background-image:url(${s.p.url})`:'background:'+(s.type==='end'?'#fff':'#3a3a40')}"></i>`).join('')+'<b id="head"></b>';
  drawStory(ST.t)}
function routeKm(){const g=live().filter(p=>p.lat!=null).sort((a,b)=>a.t-b.t);const seq=[];g.forEach(p=>{if(seq[seq.length-1]!==p.place)seq.push(p.place)});let k=0;for(let i=1;i<seq.length;i++)k+=km(S.places[seq[i-1]],S.places[seq[i]]);return k}
function kpal(ps){const pts=ps.flatMap(p=>p.sw);if(!pts.length)return['#ff6a3d','#ffb547','#5b8cff','#3ccf7a','#f4c9d8'];
  let c=[0,1,2,3,4].map(i=>pts[Math.floor(i*pts.length/5)].slice());
  for(let it=0;it<8;it++){const sum=c.map(()=>[0,0,0,0]);pts.forEach(p=>{let bi=0,bd=1e9;c.forEach((q,i)=>{const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(d<bd){bd=d;bi=i}});sum[bi][0]+=p[0];sum[bi][1]+=p[1];sum[bi][2]+=p[2];sum[bi][3]++});c=c.map((q,i)=>sum[i][3]?[sum[i][0]/sum[i][3],sum[i][1]/sum[i][3],sum[i][2]/sum[i][3]]:q)}
  return c.sort((a,b)=>(a[0]*.3+a[1]*.59+a[2]*.11)-(b[0]*.3+b[1]*.59+b[2]*.11)).map(q=>rgb(q.map(Math.round)))}
const fmtT=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

/* renderer */
const E={out:t=>1-Math.pow(1-t,3),io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,back:t=>{const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)}};
function coverDraw(c,img,x,y,w,h,s=1,px=0,py=0){if(!img)return;const iw=img.videoWidth||img.width,ih=img.videoHeight||img.height,k=Math.max(w/iw,h/ih)*s,dw=iw*k,dh=ih*k;c.drawImage(img,x+(w-dw)/2+px*(dw-w)/2,y+(h-dh)/2+py*(dh-h)/2,dw,dh)}
function font(c,w,sz,fam){const pc=c._sty==='postcard',it=/italic/.test(w),n=parseInt(String(w).replace(/\D/g,''))||500;c.letterSpacing=fam==='s'&&!pc?(-sz*.05).toFixed(1)+'px':n>=800?(-sz*.045).toFixed(1)+'px':'0px';c.font=fam==='s'&&pc?`${it?'italic 400':500} ${sz}px Newsreader, Georgia, serif`:`${n>=800?800:n>=700?600:500} ${sz}px Geist, Inter, system-ui, sans-serif`}
function revealText(c,txt,x,y,f,{size,fam='s',weight=600,align='left',color='#fff',stagger=.04,rise=.5,ital=false}){
  font(c,(ital?'italic ':'')+weight,size,fam);const chars=[...txt];let w=c.measureText(txt).width;let cx=align==='center'?x-w/2:x;
  chars.forEach((ch,i)=>{const k=clamp((f-i*stagger)/.5,0,1),e=E.out(k);c.globalAlpha=e*(c._a??1);c.fillStyle=color;c.fillText(ch,cx,y+size*rise*(1-e));cx+=c.measureText(ch).width});c.globalAlpha=c._a??1}
function drawSeg(c,W,H,seg,lt,P){const u=W/100,d=seg.e-seg.s,f=clamp(lt/d,0,1),sty=c._sty=P.style;const beatPh=(lt%P.beat)/P.beat;
  c.save();
  if(seg.type==='photo'){const p=seg.p;
    if(sty==='postcard'){c.fillStyle='#f3ede2';c.fillRect(0,0,W,H);paper(c,W,H);const ar=seg.img?seg.img.width/seg.img.height:.75;const fw=W*.82,fh=Math.min(H*.62,fw/ar);const x=(W-fw)/2,y=H*.16;
      c.translate(W/2,y+fh/2);c.rotate(((seg.dir%2?1:-1)*1.6+Math.sin(lt)*0.3)*Math.PI/180);c.translate(-W/2,-(y+fh/2));
      c.shadowColor='#0005';c.shadowBlur=4*u;c.shadowOffsetY=1.5*u;c.fillStyle='#fff';c.fillRect(x-2.4*u,y-2.4*u,fw+4.8*u,fh+14*u);c.shadowColor='transparent';
      c.save();c.beginPath();c.rect(x,y,fw,fh);c.clip();coverDraw(c,clipSrc(seg),x,y,fw,fh,1.04+f*.06,0,0);c.restore();
      c._a=1;revealText(c,capOf(p),W/2,y+fh+9*u,f*3,{size:fitSz(c,capOf(p),5.4*u,W*.8,'s'),align:'center',color:'#2b2420',ital:true,weight:400});
      font(c,'600',2.6*u,'i');c.fillStyle='#8a7a6a';c.textAlign='center';c.fillText(`${dayName(p.day)}, ${fmtTime(p.t)}`,W/2,y+fh+20*u);c.textAlign='left'}
    else{const pulse=sty==='punchy'?1+.025*Math.exp(-beatPh*6):1;const dirs=[[-1,-1],[1,-.5],[.5,1],[-1,.6]][seg.dir];
      coverDraw(c,clipSrc(seg),0,0,W,H,(1.08+f*(sty==='cinematic'?.12:.07))*pulse,dirs[0]*(f-.5)*.6,dirs[1]*(f-.5)*.6);
      if(sty==='cinematic'){const g=c.createLinearGradient(0,H*.55,0,H);g.addColorStop(0,'#0000');g.addColorStop(1,'#000a');c.fillStyle=g;c.fillRect(0,0,W,H);
        if(seg.first||lt<d){c._a=clamp(Math.min(f*4,(1-f)*5),0,1);revealText(c,capOf(p),7*u,H-15*u,f*2.5,{size:fitSz(c,capOf(p),8*u,W*.86,'s'),color:'#fff',weight:500});
          font(c,'500',3*u,'i');c.globalAlpha=c._a*.8;c.fillStyle='#fff';c.fillText(`${dayName(p.day)}, ${fmtTime(p.t)}`,7*u,H-9*u);c._a=1;c.globalAlpha=1}}
      else{if(seg.dir%2===0||seg.first){const word=(p.word&&!seg.first?p.word:seg.first?(placeName(p)||dayName(p.day)).split(',')[0]:MOODS[MI[p.mood]].n.split(/[ &]/)[0]).toUpperCase();
          font(c,'900',15*u,'i');let sz=15*u;while(c.measureText(word).width>W*.86&&sz>6*u){sz-=u;font(c,'900',sz,'i')}
          const k=E.back(clamp(lt/.35,0,1));c.save();c.translate(W/2,H*.5);c.scale(.6+.4*k,.6+.4*k);c.globalAlpha=clamp(lt/.15,0,1)*clamp((d-lt)/.15,0,1);
          c.textAlign='center';c.textBaseline='middle';c.globalCompositeOperation='difference';c.fillStyle='#fff';c.fillText(word,0,0);c.restore()}
        c.fillStyle='#fff';c.fillRect(0,H-1*u,W*f,1*u)}}}
  else if(seg.type==='title'){
    if(sty==='postcard'){c.fillStyle='#f3ede2';c.fillRect(0,0,W,H);paper(c,W,H);
      c._a=1;revealText(c,'Greetings from',W/2,H*.36,f*3,{size:6*u,align:'center',color:'#8a5a3c',ital:true,weight:400});
      big(c,P.title,W/2,H*.5,W*.86,22*u,'s','700','#e4572e',f,'center');
      font(c,'600',3*u,'i');c.fillStyle='#5a4a3c';c.textAlign='center';c.globalAlpha=clamp(f*3-1,0,1);c.fillText(P.sub,W/2,H*.6);c.globalAlpha=1;
      stamp(c,W*.78,H*.18,9*u,f)}
    else if(sty==='punchy'){const cols=['#fff','#000'];const bi=Math.floor(lt/P.beat);const ink=cols[(bi+1)%2];c.fillStyle=cols[bi%2];c.fillRect(0,0,W,H);
      if(seg.img){c.globalAlpha=.18;coverDraw(c,seg.img,0,0,W,H,1.2+f*.1);c.globalAlpha=1}
      const words=P.title.toUpperCase().split(/\s+/);const show=Math.min(words.length,bi+1);font(c,'900',18*u,'i');c.textAlign='center';c.textBaseline='middle';
      words.slice(0,show).forEach((w,i)=>{let sz=18*u;font(c,'900',sz,'i');while(c.measureText(w).width>W*.9&&sz>6*u){sz-=u;font(c,'900',sz,'i')}const k=i===show-1?E.back(clamp((lt-i*P.beat)/.3,0,1)):1;c.save();c.translate(W/2,H*.42+i*sz*.95-(show-1)*sz*.45);c.scale(k,k);c.fillStyle=ink;c.fillText(w,0,0);c.restore()});
      font(c,'600',3.4*u,'i');c.fillStyle=ink;c.globalAlpha=clamp(f*2-.6,0,1);c.fillText(P.sub,W/2,H*.78);c.globalAlpha=1}
    else{c.fillStyle='#000';c.fillRect(0,0,W,H);if(seg.img){c.globalAlpha=clamp(f*2,0,.8);coverDraw(c,seg.img,0,0,W,H,1.25-f*.1);c.globalAlpha=1;const g=c.createRadialGradient(W/2,H/2,0,W/2,H/2,H*.7);g.addColorStop(0,'#0003');g.addColorStop(1,'#000c');c.fillStyle=g;c.fillRect(0,0,W,H)}
      big(c,P.title,W/2,H*.49,W*.88,27*u,'s','600','#fff',f*1.4,'center');
      font(c,'700',2.8*u,'i');c.textAlign='center';c.fillStyle='#fff';c.globalAlpha=clamp(f*2.5-1,0,1);c.fillText(P.sub,W/2,H*.6);c.globalAlpha=1}}
  else if(seg.type==='day'){const dd=S.days[seg.day],pn=dd&&dd.place>=0?S.places[dd.place].name:fmtDate(dd?.t||0);
    if(sty==='postcard'){c.fillStyle='#f3ede2';c.fillRect(0,0,W,H);paper(c,W,H);stamp(c,W/2,H*.38,15*u,f,'DAY '+(seg.day+1));c._a=1;revealText(c,pn,W/2,H*.6,f*2,{size:8*u,align:'center',color:'#2b2420',ital:true,weight:400});
      font(c,'600',2.8*u,'i');c.fillStyle='#8a7a6a';c.textAlign='center';c.fillText(fmtDate(dd.t),W/2,H*.66)}
    else{c.fillStyle='#000';c.fillRect(0,0,W,H);font(c,'700',3*u,'i');c.textAlign='center';c.fillStyle='#ffffffb0';c.globalAlpha=clamp(f*4,0,1);c.fillText('Day '+(seg.day+1),W/2,H*.43);c.globalAlpha=1;
      big(c,pn,W/2,H*.52,W*.84,11*u,'s','500','#fff',f*1.6,'center');font(c,'500',2.8*u,'i');c.fillStyle='#999';c.textAlign='center';c.globalAlpha=clamp(f*3-1,0,1);c.fillText(fmtDate(dd.t),W/2,H*.59);c.globalAlpha=1}}
  else if(seg.type==='end'){const dark=sty!=='postcard';c.fillStyle=dark?'#000':'#f3ede2';c.fillRect(0,0,W,H);if(!dark)paper(c,W,H);
    const pal=P.pal;const bw=W/pal.length;pal.forEach((col,i)=>{const k=E.out(clamp(f*2.2-i*.12,0,1));c.fillStyle=col;c.fillRect(i*bw,H*.62-H*.36*k,bw+1,H*.36*k)});
    const st=P.stats,rows=[[st.photos,S.photos.some(isClip)?'moments':'photos'],[st.days,st.days===1?'day':'days'],[st.places,st.places===1?'place':'places'],[st.km,'km']].filter(r=>r[0]>0);
    rows.forEach(([n,l],i)=>{const k=clamp(f*2-.3-i*.1,0,1);const x=W*(.12+i*(.76/Math.max(1,rows.length-1)));font(c,'700',8*u,'s');c.textAlign=rows.length===1?'center':'center';c.fillStyle=dark?'#fff':'#2b2420';c.globalAlpha=k;c.fillText(Math.round(n*E.out(k)).toLocaleString(),rows.length===1?W/2:x,H*.72);font(c,'600',2.6*u,'i');c.fillStyle=dark?'#aaa':'#8a7a6a';c.fillText(l,rows.length===1?W/2:x,H*.76)});c.globalAlpha=1;
    big(c,P.title,W/2,H*.18,W*.8,12*u,'s','600',dark?'#fff':'#e4572e',f*2,'center');
    if(P.by){const n=P.by,t='By '+(n.length>7?n.slice(0,6).join(', ')+` and ${n.length-6} more`:n.length>1?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n[0]);font(c,'600',4.4*u,'i');c.font=c.font.replace(/([\d.]+)px/,(_,z)=>Math.min(+z,z*W*.86/Math.max(1,c.measureText(t).width))+'px');c.textAlign='center';c.fillStyle=dark?'#fff':'#2b2420';c.globalAlpha=clamp(f*2.4-.6,0,1);c.fillText(t,W/2,H*.84);c.globalAlpha=1}font(c,'600',2.4*u,'i');c.textAlign='center';c.fillStyle=dark?'#777':'#a08f7c';c.globalAlpha=clamp(f*2-1,0,1);c.fillText('Made with Trip Studio',W/2,H*.92);c.globalAlpha=1;
    const fade=clamp((d-lt)/.8,0,1);if(fade<1){c.fillStyle='#000';c.globalAlpha=1-fade;c.fillRect(0,0,W,H);c.globalAlpha=1}}
  c.restore()}
function big(c,txt,x,y,maxW,size,fam,weight,color,f,align){let sz=size;font(c,weight,sz,fam);while(c.measureText(txt).width>maxW&&sz>size*.35){sz*=.94;font(c,weight,sz,fam)}c.textBaseline='alphabetic';c.textAlign='left';c._a=1;revealText(c,txt,x,y+sz*.3,f,{size:sz,fam,weight,align,color,stagger:.035,rise:.6})}
const capOf=p=>p.cap||placeName(p)||dayName(p.day);
function fitSz(c,t,z,w,fam){font(c,'500',z,fam);const m=c.measureText(t).width;return m>w?z*w/m:z}
function paper(c,W,H){const r=rng(5);c.fillStyle='#0000000a';for(let i=0;i<220;i++)c.fillRect(r()*W,r()*H,1.2,1.2)}
function stamp(c,x,y,r,f,txt){const k=E.back(clamp(f*2.5-.3,0,1));if(k<=0)return;c.save();c.translate(x,y);c.rotate(-.18);c.scale(k,k);c.strokeStyle='#c0392bcc';c.lineWidth=r*.07;c.beginPath();c.arc(0,0,r,0,7);c.stroke();c.lineWidth=r*.03;c.beginPath();c.arc(0,0,r*.8,0,7);c.stroke();
  font(c,'800',r*(txt?.36:.26),'i');c.fillStyle='#c0392bcc';c.textAlign='center';c.textBaseline='middle';c.fillText(txt||'TRAVEL',0,txt?0:-r*.1);if(!txt){font(c,'700',r*.18,'i');c.fillText(new Date(S.days[0]?.t||Date.now()).getFullYear(),0,r*.25)}c.restore()}
function renderAt(c,W,H,t,P){const segs=P.segs;let i=segs.findIndex(s=>t<s.e);if(i<0)i=segs.length-1;const A=segs[i],B=segs[i+1];
  c.save();c.fillStyle='#000';c.fillRect(0,0,W,H);
  const td=B?Math.min(.55,(A.e-A.s)*.32,(B.e-B.s)*.32):0;const k=td?clamp((t-(A.e-td))/td,0,1):0;
  if(!B||k<=0){drawSeg(c,W,H,A,t-A.s,P)}
  else{const tr=B.tr||(P.style==='postcard'?'slide':P.style==='punchy'?'flash':'fade');const e=E.io(k);
    if(tr==='cut'){drawSeg(c,W,H,k<.5?A:B,k<.5?t-A.s:0,P)}
    else if(tr==='fade'||tr==='dip'){drawSeg(c,W,H,A,t-A.s,P);if(tr==='dip'){c.fillStyle='#000';c.globalAlpha=Math.sin(k*Math.PI);c.fillRect(0,0,W,H);c.globalAlpha=1;if(k>.5){c.globalAlpha=(k-.5)*2;drawSeg(c,W,H,B,0,P)}}else{c.globalAlpha=e;drawSeg(c,W,H,B,0,P)}c.globalAlpha=1}
    else if(tr==='zoom'||tr==='punch'){c.save();c.translate(W/2,H/2);c.scale(1+e*.6,1+e*.6);c.translate(-W/2,-H/2);c.globalAlpha=1-e;drawSeg(c,W,H,A,t-A.s,P);c.restore();c.save();c.globalAlpha=e;c.translate(W/2,H/2);const s=tr==='punch'?1.3-.3*e:.85+.15*e;c.scale(s,s);c.translate(-W/2,-H/2);drawSeg(c,W,H,B,0,P);c.restore()}
    else if(tr==='slide'||tr==='lift'){c.save();if(tr==='slide')c.translate(-W*e,0);else c.translate(0,-H*e*.3);if(tr==='lift')c.globalAlpha=1-e;drawSeg(c,W,H,A,t-A.s,P);c.restore();c.save();if(tr==='slide')c.translate(W*(1-e),0);else c.translate(0,H*(1-e));drawSeg(c,W,H,B,0,P);c.restore()}
    else if(tr==='spin'){drawSeg(c,W,H,A,t-A.s,P);c.save();c.globalAlpha=e;c.translate(W/2,H/2);c.rotate((1-e)*.35);c.scale(.7+.3*e,.7+.3*e);c.translate(-W/2,-H/2);drawSeg(c,W,H,B,0,P);c.restore()}
    else if(tr==='wipe'){drawSeg(c,W,H,A,t-A.s,P);c.save();c.beginPath();const x=-W*.4+e*W*1.8;c.moveTo(0,0);c.lineTo(x,0);c.lineTo(x-W*.4,H);c.lineTo(0,H);c.closePath();c.clip();drawSeg(c,W,H,B,0,P);c.restore()}
    else if(tr==='flash'){drawSeg(c,W,H,k<.5?A:B,k<.5?t-A.s:0,P);c.fillStyle='#fff';c.globalAlpha=Math.max(0,1-Math.abs(k-.5)*3);c.fillRect(0,0,W,H);c.globalAlpha=1}
    else{drawSeg(c,W,H,B,0,P)}}
  c.restore()}
function drawStory(t){const P=ST.plan;if(!P){sx.fillStyle='#111';sx.fillRect(0,0,sv.width,sv.height);return}
  if(ST.dirty&&!P.segs.some(s=>s.img)){sx.fillStyle='#111';sx.fillRect(0,0,sv.width,sv.height);font(sx,'600',28,'i');sx.fillStyle='#aaa';sx.textAlign='center';sx.fillText('Picking the best shots…',sv.width/2,sv.height/2);sx.textAlign='left';return}
  renderAt(sx,sv.width,sv.height,t,P);if(!((ST.gl=(ST.gl||0)+1)%6)||!ST.play)$('glow').getContext('2d').drawImage(sv,0,0,36,64);const h=$('head');if(h)h.style.left=(t/P.len*100)+'%';$('tNow').textContent=fmtT(t);
  const i=P.segs.findIndex(s=>t<s.e);$('scrub').querySelectorAll('i').forEach((x,j)=>x.classList.toggle('on',j===i))}

/* audio */
const NOTE=n=>440*Math.pow(2,(n-69)/12);
const PROG=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]];
function music(ac,out,kind,bpm,len,off){const nodes=[];const b=60/bpm,t0=ac.currentTime+.08;const bar=b*4;const master=ac.createGain();master.gain.value=.0001;master.connect(out);nodes.push(master);
  master.gain.setValueAtTime(.0001,t0);master.gain.exponentialRampToValueAtTime(.8,t0+.3);master.gain.setValueAtTime(.8,t0+Math.max(.4,len-off-1.6));master.gain.exponentialRampToValueAtTime(.0001,t0+len-off);
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=kind==='upbeat'?5200:2600;lp.connect(master);
  const rev=ac.createConvolver();const ir=ac.createBuffer(2,ac.sampleRate*2.2,ac.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}rev.buffer=ir;const rg=ac.createGain();rg.gain.value=kind==='calm'?.5:.3;rev.connect(rg);rg.connect(master);
  const at=x=>t0+x-off;
  const osc=(type,f,s,d,g,dest=lp,att=.02)=>{if(s+d<off)return;const o=ac.createOscillator(),e=ac.createGain();o.type=type;o.frequency.value=f;o.connect(e);e.connect(dest);e.connect(rev);const ts=Math.max(at(s),ac.currentTime);e.gain.setValueAtTime(.0001,ts);e.gain.exponentialRampToValueAtTime(g,ts+att);e.gain.exponentialRampToValueAtTime(.0001,ts+d);o.start(ts);o.stop(ts+d+.05);nodes.push(o)};
  const noise=(s,d,g,hp)=>{if(s<off)return;const n=ac.createBufferSource();const bf=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate);const dd=bf.getChannelData(0);for(let i=0;i<dd.length;i++)dd[i]=Math.random()*2-1;n.buffer=bf;const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=hp;const e=ac.createGain();n.connect(f);f.connect(e);e.connect(master);e.gain.setValueAtTime(g,at(s));e.gain.exponentialRampToValueAtTime(.0001,at(s)+d);n.start(at(s));nodes.push(n)};
  const kick=(s,g=.9)=>{if(s<off)return;const o=ac.createOscillator(),e=ac.createGain();o.connect(e);e.connect(master);o.frequency.setValueAtTime(150,at(s));o.frequency.exponentialRampToValueAtTime(42,at(s)+.18);e.gain.setValueAtTime(g,at(s));e.gain.exponentialRampToValueAtTime(.0001,at(s)+.42);o.start(at(s));o.stop(at(s)+.45);nodes.push(o)};
  const bars=Math.ceil(len/bar)+1;
  for(let br=0;br<bars;br++){const ch=PROG[br%4],s=br*bar;
    if(kind==='calm'){ch.forEach((n,i)=>osc('triangle',NOTE(n),s,bar*1.1,.05,lp,.4));osc('sine',NOTE(ch[0]-24),s,bar,.12,lp,.1);
      for(let k=0;k<8;k++){const n=ch[[0,1,2,1,0,2,1,2][k]]+12;osc('sine',NOTE(n),s+k*b/2,b*1.2,.045)}
      for(let k=0;k<4;k++)noise(s+k*b+b/2,.05,.03,8000)}
    else if(kind==='upbeat'){for(let k=0;k<4;k++){kick(s+k*b);noise(s+k*b+b/2,.06,.06,7000);if(k%2)noise(s+k*b,.16,.2,1800)}
      for(let k=0;k<8;k++)osc('sawtooth',NOTE(ch[0]-12),s+k*b/2,b*.4,.05,lp,.01);
      for(let k=0;k<16;k++){const n=ch[k%3]+(k%8>3?12:0)+12;osc('square',NOTE(n),s+k*b/4,b*.2,.022,lp,.005)}
      ch.forEach(n=>osc('sawtooth',NOTE(n),s,bar,.015,lp,.05))}
    else if(kind==='epic'){kick(s,1);kick(s+b*2,.8);if(br%2)kick(s+b*3.5,.6);noise(s+b*2,.3,.12,900);
      ch.forEach(n=>{osc('sawtooth',NOTE(n),s,bar*1.05,.03,lp,.6);osc('sawtooth',NOTE(n)*1.004,s,bar*1.05,.025,lp,.6)});osc('sine',NOTE(ch[0]-24),s,bar,.22,lp,.05);
      if(br%2===1)for(let k=0;k<4;k++)osc('triangle',NOTE(ch[(k+1)%3]+24),s+k*b,b*1.5,.04)}}
  return nodes}
function startAudio(off,out){const ac=getAC();if(ac.state==='suspended')ac.resume();const P=ST.plan;const dest=ac.createGain();dest.connect(ac.destination);if(out)dest.connect(out);clipAudio(P,ac,out);duck(P,dest,ac,off);
  if(ST.music==='none')return[];
  if(ST.music==='song'&&ST.song){const s=ac.createBufferSource();s.buffer=ST.song;const g=ac.createGain();s.connect(g);g.connect(dest);const t0=ac.currentTime+.08;g.gain.setValueAtTime(1,t0);g.gain.setValueAtTime(1,t0+Math.max(0,P.len-off-1.5));g.gain.linearRampToValueAtTime(0,t0+P.len-off);s.start(t0,off%ST.song.duration);s.stop(t0+P.len-off+.1);return[s,g,dest]}
  const ns=music(ac,dest,ST.music==='song'?'upbeat':ST.music,curBpm(),P.len,off);ns.push(dest);return ns}
function stopAudio(){ST.nodes.forEach(n=>{try{n.stop?n.stop():0}catch(e){}try{n.disconnect()}catch(e){}});ST.nodes=[]}
function playStory(silent){silent=silent===true;if(silent&&reduce)return;const P=ST.plan;if(!P||ST.dirty){toast('Still preparing the story…');return}if(ST.t>=P.len-.05||ST.poster)ST.t=0;ST.poster=false;stopAudio();ST.silent=silent;if(!silent)unlockClips(P);ST.nodes=silent?[]:startAudio(ST.t);const clk=silent?()=>performance.now()/1000:(ac=>()=>ac.currentTime)(getAC());ST.t0=clk()+(silent?0:.08)-ST.t;const run=ST.run=Symbol();ST.play=true;$('play').classList.toggle('quiet',silent);if(silent){$('play').classList.remove('hide')}else $('play').classList.add('hide');$('playIc').innerHTML='<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';
  if(silent)$('playIc').innerHTML='<path d="M7 4l14 8-14 8z"/>';
  const loop=()=>{if(!ST.play||ST.run!==run)return;let t=clk()-ST.t0;if(silent&&t>=ST.plan.len){ST.t0+=ST.plan.len;t=0}ST.t=clamp(t,0,P.len);syncClips(P,ST.t,true,!silent);drawStory(ST.t);if(t>=P.len){stopStory();ST.t=P.len;return}requestAnimationFrame(loop)};requestAnimationFrame(loop)}
function stopStory(){if(!ST.play)return;ST.play=false;stopAudio();pauseClips(ST.plan);$('play').classList.remove('hide','quiet');$('playIc').innerHTML='<path d="M7 4l14 8-14 8z"/>'}
$('play').onclick=()=>{if(ST.play&&ST.silent){stopStory();ST.t=0;playStory()}else ST.play?stopStory():playStory()};
$('scrub').addEventListener('pointerdown',e=>{if(!ST.plan)return;const r=$('scrub').getBoundingClientRect();const seek=x=>{ST.poster=false;ST.t=clamp((x-r.left)/r.width,0,1)*ST.plan.len;syncClips(ST.plan,ST.t,false);drawStory(ST.t);const at=ST.t;setTimeout(()=>{if(ST.plan&&!ST.play&&ST.t===at)drawStory(at)},180)};const was=ST.play,wq=ST.silent;stopStory();seek(e.clientX);
  const mv=ev=>seek(ev.clientX),up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(was)playStory(wq)};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
addEventListener('keydown',e=>{if(cur==='story'&&e.code==='Space'&&!e.target.closest('input,button')){e.preventDefault();$('play').click()}});

/* export */
function vidMime(){for(const m of['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'])if(window.MediaRecorder&&MediaRecorder.isTypeSupported(m))return m;return''}
let EXP=null;
$('expBtn').onclick=async()=>{const note=$('expNote');if(EXP){EXP.cancel=true;return}
  const P=ST.plan;if(!P||ST.dirty){note.textContent='The story is still being prepared. Try again in a second.';return}
  const mime=vidMime();if(!mime||!HTMLCanvasElement.prototype.captureStream){note.textContent='This browser cannot record video. Try Chrome, Edge or Safari 17+.';return}
  stopStory();const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  // pre-render high res sources at 1920
  note.textContent='Preparing full-resolution photos…';for(const s of P.segs)if(s.p)s.img=await hi(s.p,1920);P.segs[0].img=P.segs.find(s=>s.p)?.img;unlockClips(P);for(const s of P.segs)if(s.v){s.v.pause();try{await seekTo(s.v,s.clip.a)}catch(e){}}
  const ac=getAC();if(ac.state==='suspended')await ac.resume();const dest=ac.createMediaStreamDestination();
  const vs=c.captureStream(30);const stream=new MediaStream([...vs.getVideoTracks(),...(ST.music!=='none'||P.segs.some(hasSound)?dest.stream.getAudioTracks():[])]);
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8e6});const chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  EXP={cancel:false};$('expBtn').innerHTML='Cancel';$('expM').hidden=false;note.textContent='Recording in real time. Keep this tab open and visible.';
  renderAt(x,W,H,0,P);rec.start(250);const nodes=startAudio(0,dest);const t0=ac.currentTime+.08;
  await new Promise(res=>{const loop=()=>{const t=ac.currentTime-t0;if(EXP.cancel||t>P.len+.15){res();return}syncClips(P,clamp(t,0,P.len),true,true);renderAt(x,W,H,clamp(t,0,P.len),P);$('expBar').style.width=(clamp(t/P.len,0,1)*100)+'%';sx.drawImage(c,0,0,sv.width,sv.height);requestAnimationFrame(loop)};requestAnimationFrame(loop)});
  nodes.forEach(n=>{try{n.stop?.()}catch(e){}try{n.disconnect()}catch(e){}});
  await new Promise(r=>{rec.onstop=r;rec.stop()});pauseClips(P);vs.getTracks().forEach(t=>t.stop());
  const cancelled=EXP.cancel;EXP=null;$('expBtn').innerHTML='<svg><use href="#i-dl"/></svg>Export';$('expM').hidden=true;$('expBar').style.width=0;
  for(const s of P.segs)if(s.p)s.img=await hi(s.p,1440);
  if(cancelled){note.textContent='Export cancelled.';return}
  const ext=mime.includes('mp4')?'mp4':'webm';const blob=new Blob(chunks,{type:mime.split(';')[0]});
  note.textContent=`Video ready: ${(blob.size/1048576).toFixed(1)} MB ${ext.toUpperCase()}.`;window.__lastExport=blob;
  const name=(P.title||'trip').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'trip';const mb=(blob.size/1048576).toFixed(1);await save(`${name}-story.${ext}`,blob,{set textContent(t){note.textContent=`${ext.toUpperCase()} video, ${mb} MB. ${t}`}})};
REFRESH.story=()=>{stopStory();ST.plan=null;ST.dirty=true;$('sT').placeholder=S.trip.split(',')[0]||'Our trip';$('sS').placeholder=defSub();if(cur==='story')prepStory()};
ENTER.story=()=>{if(!ST.plan)prepStory();else{drawStory(ST.t);if(!ST.dirty&&!ST.play&&!ST.hold)playStory(true)}};
setMusic('calm');
