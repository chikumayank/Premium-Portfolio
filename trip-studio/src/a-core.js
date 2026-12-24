'use strict';
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),Math.max(2800,t.length*65))};
const rng=s=>()=>(s=(s+0x6D2B79F5)|0,s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296);
let dl=null;window.claude?.use?.('downloads').then(d=>{dl=d}).catch(()=>{});
async function save(filename,blob,noteEl){
  const say=t=>noteEl?noteEl.textContent=t:toast(t);
  if(!window.claude){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);say('Saved '+filename);return true}
  if(!dl){say('Saving files works when this page is opened in claude.ai.');return false}
  try{await dl.save({filename,data:blob});say('Saved '+filename);return true}
  catch(e){say(e?.code==='declined'?'Save cancelled.':e?.code==='rate_limited'?'Another save is still open. Try again in a moment.':'Could not save the file.');return false}}

const MOODS=[
 {k:'sea',n:'Sea & sky',c:'#3aa7ff'},{k:'green',n:'Greenery',c:'#3ccf7a'},{k:'gold',n:'Warm light',c:'#ff9a3c'},
 {k:'night',n:'After dark',c:'#8b7cff'},{k:'stone',n:'Streets & stone',c:'#c2ad94'},{k:'vivid',n:'Colour pop',c:'#ff4f8b'},{k:'soft',n:'Soft light',c:'#f4c9d8'}];
const MI=Object.fromEntries(MOODS.map((m,i)=>[m.k,i]));
const DAYC=['#ff6a3d','#ffb547','#3ccf7a','#3aa7ff','#8b7cff','#ff4f8b','#2fd3c4','#f4c9d8','#c2ad94','#ffd23f'];

const S={photos:[],removed:new Set(),sample:true,places:[],days:[],trip:'Japan, April 2026',ver:0,board:null,journal:{},fix:{}};
const SHARED=/\/trip$/.test(location.pathname)&&new URLSearchParams(location.search).get('s')||'';   // set when a visitor opens a share link
const live=()=>S.photos.filter(p=>!S.removed.has(p.id));

/* ---------- EXIF ---------- */
async function exif(file){
  try{
    const b=await file.slice(0,262144).arrayBuffer(),v=new DataView(b);
    if(v.byteLength>12&&v.getUint32(4)===0x66747970){ // HEIC: the camera data sits anywhere in the file, starting with a TIFF header
      const w=new DataView(await file.arrayBuffer());
      for(let i=12;i<w.byteLength-16;i++){const a=w.getUint8(i);if(a!==0x4D&&a!==0x49)continue;const h=w.getUint32(i);if((h===0x4D4D002A&&w.getUint32(i+4)===8)||(h===0x49492A00&&w.getUint32(i+4,true)===8))return tiff(w,i)}
      return{}}
    if(v.byteLength<4||v.getUint16(0)!==0xFFD8)return{};
    let o=2;
    while(o<v.byteLength-10){const m=v.getUint16(o);if((m&0xFF00)!==0xFF00)break;
      if(m===0xFFE1&&v.getUint32(o+4)===0x45786966)return tiff(v,o+10);
      if(m===0xFFDA)break;o+=2+v.getUint16(o+2)}
  }catch(e){}
  return{}}
function tiff(v,s){
  const le=v.getUint16(s)===0x4949,u16=o=>v.getUint16(s+o,le),u32=o=>v.getUint32(s+o,le);
  const ifd=o=>{const r={};if(s+o+2>v.byteLength)return r;const n=u16(o);for(let i=0;i<n;i++){const e=o+2+i*12;if(s+e+12>v.byteLength)break;r[u16(e)]={c:u32(e+4),o:e+8}}return r};
  const rat=(en,i)=>{const p=u32(en.o)+i*8;const d=u32(p+4);return d?u32(p)/d:0};
  const str=en=>{const p=en.c>4?u32(en.o):en.o;let x='';for(let i=0;i<en.c-1&&s+p+i<v.byteLength;i++)x+=String.fromCharCode(v.getUint8(s+p+i));return x};
  const r={},i0=ifd(u32(4));
  let d=i0[0x132];if(i0[0x8769]){const ex=ifd(u32(i0[0x8769].o));d=ex[0x9003]||ex[0x9004]||d}
  if(d){const m=str(d).match(/(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d):(\d\d):(\d\d)/);if(m)r.t=new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6]).getTime()}
  if(i0[0x8825]){const g=ifd(u32(i0[0x8825].o));
    if(g[2]&&g[4]){const dms=en=>rat(en,0)+rat(en,1)/60+rat(en,2)/3600;let la=dms(g[2]),lo=dms(g[4]);
      if(g[1]&&String.fromCharCode(v.getUint8(s+g[1].o))==='S')la=-la;if(g[3]&&String.fromCharCode(v.getUint8(s+g[3].o))==='W')lo=-lo;
      if((la||lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180){r.lat=la;r.lon=lo}}}
  return r}

/* ---------- image analysis ---------- */
const AC=document.createElement('canvas'),AX=AC.getContext('2d',{willReadFrequently:true});
function cover(ctx,img,W,H,iw,ih){const s=Math.max(W/iw,H/ih),w=iw*s,h=ih*s;ctx.drawImage(img,(W-w)/2,(H-h)/2,w,h)}
function analyse(img,iw,ih){
  // colour 48x48
  AC.width=48;AC.height=48;cover(AX,img,48,48,iw,ih);
  const d=AX.getImageData(0,0,48,48).data;let L=0,L2=0,Sat=0,R=0,G=0,B=0;const hh=new Float32Array(12);const n=48*48;
  for(let i=0;i<d.length;i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,c=mx-mn;
    const s=c===0?0:c/(1-Math.abs(2*l-1)+1e-6);L+=l;L2+=l*l;Sat+=s;R+=r;G+=g;B+=b;
    if(c>.08){let h=mx===r?((g-b)/c)%6:mx===g?(b-r)/c+2:(r-g)/c+4;h=(h*60+360)%360;hh[(h/30)|0]+=1}}
  L/=n;Sat/=n;const con=Math.sqrt(Math.max(0,L2/n-L*L));
  let hb=0;for(let i=1;i<12;i++)if(hh[i]>hh[hb])hb=i;const ht=hh.reduce((a,b)=>a+b,0)||1;
  const frac=(a,b)=>{let x=0;for(let i=a;i<=b;i++)x+=hh[i%12];return x/ht};
  const avg=[R/n*255|0,G/n*255|0,B/n*255|0];
  // dominant colours (4 buckets) from a coarse grid
  const sw=[];for(let y=0;y<48;y+=16)for(let x=0;x<48;x+=16){let r=0,g=0,b=0;for(let yy=y;yy<y+16;yy+=2)for(let xx=x;xx<x+16;xx+=2){const k=(yy*48+xx)*4;r+=d[k];g+=d[k+1];b+=d[k+2]}sw.push([r/64|0,g/64|0,b/64|0])}
  // mood
  const warm=frac(0,1)+frac(11,11),blue=frac(6,8),green=frac(2,5);
  let mood;
  if(L<.2)mood='night';
  else if(Sat<.15)mood=L>.75?'soft':'stone';
  else if(L>.76)mood='soft';
  else if(green>.4)mood='green';
  else if(warm>.5&&blue<.15&&L<.56&&Sat>.3)mood='gold';
  else if(blue>.6)mood='sea';
  else if(Sat>.4)mood='vivid';
  else if(L>.66)mood='soft';
  else mood=['gold','gold','green','green','green','green','sea','sea','sea','vivid','vivid','vivid'][hb];
  // dHash 9x8
  AC.width=9;AC.height=8;AX.drawImage(img,0,0,9,8);const q=AX.getImageData(0,0,9,8).data;const h=[0,0];
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){const a=q[(y*9+x)*4]+q[(y*9+x)*4+1],b=q[(y*9+x+1)*4]+q[(y*9+x+1)*4+1];const bit=y*8+x;if(a>b)h[bit>>5]|=1<<(bit&31)}
  // sharpness: Laplacian variance at 200px
  const SW=200,SH=Math.max(40,Math.round(200*ih/iw));AC.width=SW;AC.height=SH;AX.drawImage(img,0,0,SW,SH);
  const g=AX.getImageData(0,0,SW,SH).data;const gr=new Float32Array(SW*SH);for(let i=0;i<gr.length;i++)gr[i]=g[i*4]*.3+g[i*4+1]*.59+g[i*4+2]*.11;
  let m=0,m2=0,c=0;for(let y=1;y<SH-1;y++)for(let x=1;x<SW-1;x++){const i=y*SW+x;const l=4*gr[i]-gr[i-1]-gr[i+1]-gr[i-SW]-gr[i+SW];m+=l;m2+=l*l;c++}
  m/=c;const lap=m2/c-m*m;
  return{L,Sat,con,hue:hb*30+15,avg,sw,mood,hash:h,lap}}
const pop=x=>{x-=(x>>>1)&0x55555555;x=(x&0x33333333)+((x>>>2)&0x33333333);return(((x+(x>>>4))&0x0F0F0F0F)*0x01010101)>>>24};
const ham=(a,b)=>pop(a.hash[0]^b.hash[0])+pop(a.hash[1]^b.hash[1]);
const km=(a,b)=>{const R=6371,t=Math.PI/180,dl=(b.lat-a.lat)*t,dn=(b.lon-a.lon)*t;const x=Math.sin(dl/2)**2+Math.cos(a.lat*t)*Math.cos(b.lat*t)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))};

/* ---------- library post-processing ---------- */
function post(){
  const P=S.photos;useFixes(P);
  P.sort((a,b)=>a.t-b.t);
  const laps=P.map(p=>p.lap).sort((a,b)=>a-b),med=laps[laps.length>>1]||1;
  P.forEach(p=>{let lo=0,hi=laps.length;while(lo<hi){const m=(lo+hi)>>1;laps[m]<p.lap?lo=m+1:hi=m}p.sharp=laps.length>1?lo/(laps.length-1):1;
    p.blurry=!isClip(p)&&p.sharp<.2&&p.lap<med*.08;
    const expo=1-Math.abs(p.L-.5)*2;p.score=.5*p.sharp+.2*clamp(p.con*4,0,1)+.18*clamp(p.Sat*1.8,0,1)+.12*expo-(p.blurry?.5:0);p.dupOf=null});
  // duplicates: near hashes taken within 15 minutes
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(P[j].t-P[i].t>15*60e3)break;
    if(!isClip(P[i])&&!isClip(P[j])&&ham(P[i],P[j])<=(P[j].t-P[i].t<6e4?12:7)){const a=P[i].dupOf!=null?P.find(x=>x.id===P[i].dupOf):P[i],b=P[j];const keep=a.score>=b.score?a:b,lose=keep===a?b:a;
      if(lose.dupOf==null&&lose!==keep){lose.dupOf=keep.id;P.forEach(x=>{if(x.dupOf===lose.id)x.dupOf=keep.id})}}}
  P.forEach(p=>{if(p.dupOf!=null)p.score-=.4});
  // days
  const dk=t=>{const d=new Date(t);return d.getFullYear()*1e4+d.getMonth()*100+d.getDate()};
  const keys=[...new Set(P.map(p=>dk(p.t)))].sort((a,b)=>a-b);
  P.forEach(p=>p.day=keys.indexOf(dk(p.t)));
  // places: greedy 4 km clusters
  const pl=[];
  P.forEach(p=>{if(p.lat==null){p.place=-1;return}
    let best=-1,bd=4;pl.forEach((c,i)=>{const d=km(c,p);if(d<bd){bd=d;best=i}});
    if(best<0){pl.push({lat:p.lat,lon:p.lon,n:0,ids:[],name:p.pname||'Stop '+(pl.length+1),auto:!p.pname,t:p.t});best=pl.length-1}
    const c=pl[best];if(c.auto&&p.pname){c.name=p.pname;c.auto=false}c.lat=(c.lat*c.n+p.lat)/(c.n+1);c.lon=(c.lon*c.n+p.lon)/(c.n+1);c.n++;c.ids.push(p.id);p.place=best});
  S.places=pl;borrow(P);nameStops();
  S.days=keys.map((k,i)=>{const ps=P.filter(p=>p.day===i);const pc={};ps.forEach(p=>{if(p.place>=0)pc[p.place]=(pc[p.place]||0)+1});
    const top=Object.entries(pc).sort((a,b)=>b[1]-a[1])[0];return{i,t:ps[0].t,n:ps.length,place:top?+top[0]:-1}});
  S.ver++;
  const L=live();$('tripMeta').textContent=`${countText(L)} · ${S.days.length} day${S.days.length===1?'':'s'}${S.sample?' · sample':''}`;
  $('sampleBtn').hidden=S.sample;
  renderNav();
}
const pById=id=>S.photos.find(p=>p.id===id);
const placeName=p=>p.place>=0?S.places[p.place].name:'';
const dayName=i=>{const d=S.days[i];if(!d)return'';return'Day '+(i+1)};
const fmtDate=t=>new Date(t).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
const fmtTime=t=>new Date(t).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
const rgb=a=>`rgb(${a[0]},${a[1]},${a[2]})`;
