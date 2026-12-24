/* ---------- SAMPLE TRIP: real photos, credited in sample/trip.json ---------- */
let CREDITS=null;
async function makeSample(onStep){
  const T=await fetch('sample/trip.json').then(r=>r.json());CREDITS=T;const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),P=[];
  const grab=T.map(o=>fetch('sample/s/'+o.f).then(r=>r.blob()).then(decode));let id=0;
  const add=(img,o,t,extra)=>{const s=Math.min(1,480/Math.max(img.width,img.height)),fx=extra||{};c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);x.filter=fx.blur?'blur(5px)':'none';const k=fx.shift||0;x.drawImage(img,-c.width*k,-c.height*k*.5,c.width*(1+k*2),c.height*(1+k*2));x.filter='none';
    P.push({id,name:`IMG_${4100+id++}.JPG`,w:o.w,h:o.h,iw:c.width,ih:c.height,size:(2.4+(id*7%26)/10)*1048576,t,lat:o.lat,lon:o.lon,pname:o.place,cap:o.cap,...analyse(c,c.width,c.height),url:c.toDataURL('image/jpeg',.84),src:extra?null:'sample/'+o.f,by:o.by,f:o.f})};
  for(let i=0;i<T.length;i++){const o=T[i],img=await grab[i],t=new Date(2026,3,3+o.d,0,Math.round(o.hr*60)).getTime();add(img,o,t);
    // a few near-duplicates and blurry frames, so Clean up has something real to do
    if(i%9===4)add(img,o,t+25e3,{shift:.005});if(i%17===6)add(img,o,t+9e3,{blur:1});
    if(onStep){onStep((i+1)/T.length,P[P.length-1],i+1,T.length);if(i%6===0)await new Promise(r=>setTimeout(r,0))}}
  return P}
document.addEventListener('click',e=>{if(!e.target.closest('[data-cred]'))return;(CREDITS?Promise.resolve(CREDITS):fetch('sample/trip.json').then(r=>r.json())).then(T=>{$('crL').innerHTML=T.map(o=>`<li><img src="sample/s/${esc(o.f)}" alt="" loading="lazy"><span>${esc(o.by)}<small><a href="${esc(o.u)}">${esc(o.title)}</a></small></span></li>`).join('');$('cred').showModal()})});
$('crX').onclick=()=>$('cred').close();$('cred').onclick=e=>{if(e.target===$('cred'))$('cred').close()};
