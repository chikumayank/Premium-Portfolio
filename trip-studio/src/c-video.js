/* ---------- VIDEOS AND LIVE PHOTOS ---------- */
/* A video is a photo item whose picture is its best frame, plus p.vid={file,dur,at,live}. A Live Photo is the still, plus its short .MOV. */
const VID=/\.(mov|mp4|m4v|webm)$/i;
const isVid=f=>f.type.startsWith('video/')||VID.test(f.name);
const stem=f=>(f._dir??(f.webkitRelativePath||'').replace(/[^/]*$/,''))+f.name.replace(/\.[^.]+$/,'').toLowerCase();
const isClip=p=>!!p.vid&&!p.vid.live,isLive=p=>!!p.vid?.live;
const vidURL=p=>p.vid.url||(p.vid.url=p.vid.file?URL.createObjectURL(p.vid.file):p.vid.src);
const freeVids=()=>S.photos.forEach(p=>{if(p.vid?.url){URL.revokeObjectURL(p.vid.url);p.vid.url=null}});
const secs=d=>`${Math.floor(Math.round(d)/60)}:${String(Math.round(d)%60).padStart(2,'0')}`;
const plural=(n,w)=>`${n.toLocaleString()} ${w}${n===1?'':'s'}`;
function countText(L){const v=L.filter(isClip).length,n=L.length-v;return[n||!v?plural(n,'photo'):'',v?plural(v,'video'):''].filter(Boolean).join(' · ')}
const once=(el,ok,ms=12000)=>new Promise((res,rej)=>{const done=(f,x)=>{clearTimeout(t);el.removeEventListener(ok,y);el.removeEventListener('error',n);f(x)},y=()=>done(res),n=()=>done(rej,new Error('format')),t=setTimeout(()=>done(rej,new Error('slow')),ms);el.addEventListener(ok,y);el.addEventListener('error',n)});
async function openVideo(url){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';const w=once(v,'loadeddata');v.src=url;v.load();await w;if(!v.videoWidth)throw new Error('format');return v}
function dropVideo(v){v.pause();v.removeAttribute('src');v.load()}
async function seekTo(v,t){if(Math.abs(v.currentTime-t)<.01&&v.readyState>=2)return;const w=once(v,'seeked',8000);v.currentTime=t;await w}

/* date and place: Apple writes both as text inside the moov box; other cameras use mvhd and udta */
async function vidMeta(file){const r={};try{let o=0,moov=null;
  for(let k=0;k<64&&o+16<=file.size;k++){const h=new DataView(await file.slice(o,o+16).arrayBuffer());let n=h.getUint32(0);const ty=h.getUint32(4);if(n===1)n=h.getUint32(8)*4294967296+h.getUint32(12);else if(n===0)n=file.size-o;if(n<8)break;
    if(ty===0x6d6f6f76){if(n<=4e7)moov=await file.slice(o,o+n).arrayBuffer();break}o+=n}
  if(!moov)return r;const s=new TextDecoder('latin1').decode(moov);
  const d=s.match(/(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.\d+)?[+-]\d\d:?\d\d/);
  if(d)r.t=new Date(+d[1],d[2]-1,+d[3],+d[4],+d[5],+d[6]).getTime();
  else{const i=s.indexOf('mvhd'),v=new DataView(moov);if(i>0){const c=v.getUint8(i+4)===1?v.getUint32(i+8)*4294967296+v.getUint32(i+12):v.getUint32(i+8);const t=(c-2082844800)*1000;if(t>9466848e5&&t<Date.now()+864e5)r.t=t}}
  const g=s.match(/([+-]\d{2}(?:\.\d+))([+-]\d{3}(?:\.\d+))(?:[+-]\d+(?:\.\d+)?)?(?:CRS[^/]*)?\//);
  if(g&&Math.abs(+g[1])<=90&&Math.abs(+g[2])<=180&&(+g[1]||+g[2])){r.lat=+g[1];r.lon=+g[2]}}catch(e){}return r}

/* look at a few moments and keep the sharpest, well-lit one */
async function readVideo(f){const url=URL.createObjectURL(f);let v;try{const [meta,vv]=await Promise.all([vidMeta(f),openVideo(url)]);v=vv;
    const dur=isFinite(v.duration)?v.duration:0,W=v.videoWidth,H=v.videoHeight,s=Math.min(1,480/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*s);c.height=Math.round(H*s);const x=c.getContext('2d');let best=null;
    for(const k of dur>1?[.12,.35,.6,.85]:[0]){await seekTo(v,dur*k);x.drawImage(v,0,0,c.width,c.height);const a=analyse(c,c.width,c.height),q=a.lap*(a.L<.1||a.L>.93?.1:1);if(!best||q>best.q)best={q,a,at:dur*k,url:c.toDataURL('image/jpeg',.8)}}
    await seekTo(v,best.at);const k=Math.min(1,1920/Math.max(W,H)),o=document.createElement('canvas');o.width=Math.round(W*k);o.height=Math.round(H*k);o.getContext('2d').drawImage(v,0,0,o.width,o.height);const still=await new Promise(r=>o.toBlob(r,'image/jpeg',.9));
    return{meta,dur,W,H,iw:c.width,ih:c.height,still,...best}}
  finally{if(v)dropVideo(v);URL.revokeObjectURL(url)}}
/* does the moving half of a Live Photo play here, and how long is it? */
async function readLive(f){const url=URL.createObjectURL(f);let v;try{v=await openVideo(url);const [d,meta]=[v.duration,await vidMeta(f)];if(!isFinite(d))throw new Error('format');return{file:f,dur:d,at:d/2,live:true,meta}}finally{if(v)dropVideo(v);URL.revokeObjectURL(url)}}

/* ----- clips inside a film ----- */
const CLIPMAX=8;
const clipSrc=s=>s.v&&s.v.readyState>=2?s.v:s.img;
function clipAt(s,t){const c=s.clip;return clamp(c.a+clamp(t-s.s,0,s.e-s.s)*c.r,0,Math.max(0,c.dur-.05))}
function setClip(s){const d=s.e-s.s,D=s.p.vid.dur,r=clamp(D/d,.5,1);s.clip={dur:D,r,a:clamp((s.p.vid.at||0)-d*r/2,0,Math.max(0,D-d*r))}}
async function loadClips(P,stale){const L=P.segs.filter(s=>s.p?.vid).sort((a,b)=>isClip(b.p)-isClip(a.p)||b.p.score-a.p.score).slice(0,CLIPMAX);
  for(const s of L){try{const v=await openVideo(vidURL(s.p));if(stale()){dropVideo(v);return}setClip(s);s.v=v;v.playbackRate=v.defaultPlaybackRate=s.clip.r;await seekTo(v,s.clip.a)}catch(e){}}}
function freeClips(P){P?.segs.forEach(s=>{if(s.v){dropVideo(s.v);try{s.node?.disconnect()}catch(e){}s.v=s.node=null}})}
const hasSound=s=>ST.clipSound&&s.v&&isClip(s.p);
/* keep every clip in step with the film clock */
function syncClips(P,t,playing,loud){for(const s of P.segs){const v=s.v;if(!v)continue;const on=playing&&t>=s.s&&t<s.e,want=clipAt(s,t);
    if(on){const m=!(loud&&hasSound(s));if(v.muted!==m)v.muted=m;if(v.paused&&!v.ended&&want<s.clip.dur-.1){if(Math.abs(v.currentTime-want)>.25&&!v.seeking)v.currentTime=want;v.play().catch(e=>{if(e.name==='NotAllowedError'){v.muted=true;v.play().catch(()=>{})}})}
      else if(!v.paused&&!v.seeking&&Math.abs(v.currentTime-want)>.45)v.currentTime=want}
    else{if(!v.paused)v.pause();if(!v.seeking&&Math.abs(v.currentTime-want)>.08&&(!playing||t<s.s-.6||t>s.e+.1))v.currentTime=playing?s.clip.a:want}}}
const pauseClips=P=>P?.segs.forEach(s=>s.v&&!s.v.paused&&s.v.pause());
/* send clip sound through the same mixer as the music, and let the music step back while people talk */
function clipAudio(P,ac,out){P.segs.forEach(s=>{if(!hasSound(s))return;try{if(!s.node){s.node=ac.createMediaElementSource(s.v)}s.node.disconnect();s.node.connect(ac.destination);if(out)s.node.connect(out)}catch(e){}})}
function duck(P,g,ac,off){const t0=ac.currentTime+.08;P.segs.forEach(s=>{if(!hasSound(s)||s.e<=off)return;g.gain.setTargetAtTime(.22,Math.max(ac.currentTime,t0+s.s-off-.1),.12);g.gain.setTargetAtTime(1,Math.max(ac.currentTime,t0+s.e-off-.2),.25)})}
/* Safari lets a clip make sound later only if it was started inside the tap */
function unlockClips(P){P.segs.forEach(s=>{if(hasSound(s)&&!s.open){s.open=1;s.v.muted=false;const p=s.v.play();s.v.pause();p?.catch(()=>{})}})}

/* library tiles move on hover */
let hovV=null;const unHover=()=>{if(hovV){dropVideo(hovV);hovV.remove();hovV=null}};
$('libGrid').addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'||reduce)return;const t=e.target.closest('.tile');if(!t||hovV?.parentNode===t)return;unHover();const p=pById(+t.dataset.id);if(!p?.vid)return;
  const v=hovV=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.src=vidURL(p);v.onplaying=()=>v.classList.add('on');t.append(v);v.play().catch(()=>{})});
$('libGrid').addEventListener('pointerleave',unHover);
