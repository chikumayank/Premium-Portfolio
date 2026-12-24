/* ---------- sample trip: painted photos ---------- */
const SPOTS=[
 {name:'Alfama, Lisbon',lat:38.7114,lon:-9.1300,mix:{vivid:5,stone:5,gold:3,night:3,soft:2,sea:1}},
 {name:'Belém',lat:38.6916,lon:-9.2160,mix:{sea:5,stone:4,soft:4,gold:2,vivid:1}},
 {name:'Sintra',lat:38.7876,lon:-9.3907,mix:{green:8,vivid:3,soft:2,stone:2}},
 {name:'Cascais',lat:38.6979,lon:-9.4215,mix:{sea:8,gold:5,soft:2,night:1}},
 {name:'Porto',lat:41.1406,lon:-8.6110,mix:{stone:5,vivid:4,night:4,gold:3,sea:1}},
 {name:'Douro Valley',lat:41.1621,lon:-7.7880,mix:{green:7,gold:4,soft:3,sea:1}}];
function paint(ctx,kind,seed,W,H){
  const r=rng(seed),u=W/100,v=H/100;ctx.save();
  const lg=(stops,x0=0,y0=0,x1=0,y1=H)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g};
  const circ=(x,y,rr,f)=>{ctx.fillStyle=f;ctx.beginPath();ctx.arc(x,y,rr,0,7);ctx.fill()};
  const hills=(base,cols,amp)=>cols.forEach((c,k)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,H);const y0=base+k*amp*.6,ph=r()*6;for(let x=0;x<=W;x+=W/40)ctx.lineTo(x,y0-Math.sin(x/W*3+ph)*amp*.5-Math.sin(x/W*7+ph*2)*amp*.2);ctx.lineTo(W,H);ctx.fill()});
  const facades=(y,h,cols,win)=>{let x=-r()*10*u;while(x<W){const w=(12+r()*14)*u,hh=h*(.7+r()*.3);ctx.fillStyle=cols[(r()*cols.length)|0];ctx.fillRect(x,y-hh,w+1,hh+H);
      ctx.fillStyle='#00000030';ctx.fillRect(x,y-hh,w,3*v*.3);
      for(let yy=y-hh+5*u;yy<y-4*u;yy+=8*u)for(let xx=x+2.5*u;xx<x+w-4*u;xx+=6*u){ctx.fillStyle=win||'#2a2a35';ctx.fillRect(xx,yy,3*u,4.5*u)}
      ctx.fillStyle='#b8452f';ctx.beginPath();ctx.moveTo(x-u,y-hh);ctx.lineTo(x+w/2,y-hh-5*u);ctx.lineTo(x+w+u,y-hh);ctx.fill();x+=w}};
  const H0=H;
  switch(kind){
  case'sea':{const hz=(38+r()*20)*v;ctx.fillStyle=lg(['#4aa8ff','#a8dcff','#e8f6ff'],0,0,0,hz);ctx.fillRect(0,0,W,hz);
    for(let i=0;i<4;i++){ctx.fillStyle='#ffffffcc';const cx=r()*W,cy=r()*hz*.6;for(let k=0;k<5;k++)circ(cx+k*5*u,cy+Math.sin(k)*2*u,(4+r()*4)*u,'#ffffffd0')}
    ctx.fillStyle=lg(['#1d7fc4','#0f5c99','#0a4677'],0,hz,0,H);ctx.fillRect(0,hz,W,H);
    ctx.strokeStyle='#ffffff55';ctx.lineWidth=Math.max(1,u*.5);for(let y=hz+3*v;y<H;y+=(3+r()*4)*v){ctx.beginPath();for(let x=0;x<=W;x+=4*u)ctx.lineTo(x,y+Math.sin(x/(6*u)+y)*u);ctx.stroke()}
    if(r()>.4){const by=hz+(28+r()*20)*v;ctx.fillStyle=lg(['#f6dfb2','#e9c98f'],0,by,0,H);ctx.beginPath();ctx.moveTo(0,by);ctx.quadraticCurveTo(W/2,by-8*v,W,by+5*v);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
      for(let i=0;i<4;i++){const x=r()*W,y=by+5*v+r()*20*v;ctx.fillStyle=['#ff5c5c','#ffd23f','#3ccf7a','#ffffff'][i];ctx.beginPath();ctx.arc(x,y,7*u,Math.PI,0);ctx.fill();ctx.fillRect(x-.3*u,y,.6*u,8*u)}}
    if(r()>.5){ctx.fillStyle='#fff';const x=r()*W,y=hz+4*v;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+8*u,y);ctx.lineTo(x+6*u,y+2*u);ctx.lineTo(x+2*u,y+2*u);ctx.fill();ctx.beginPath();ctx.moveTo(x+4*u,y-.5*u);ctx.lineTo(x+4*u,y-9*u);ctx.lineTo(x+8*u,y-1*u);ctx.fill()}
    break}
  case'green':{ctx.fillStyle=lg(['#8fd0ff','#d8f1ff']);ctx.fillRect(0,0,W,H);circ(80*u,15*v,6*u,'#fff8d0');
    hills(H*.45,['#7fb88a','#5a9e6a','#3f7d4c'],H*.12);
    if(r()>.4){const x=(25+r()*40)*u,y=H*.42;ctx.fillStyle='#f2c14e';ctx.fillRect(x,y-14*u,16*u,16*u);ctx.fillStyle='#e4572e';ctx.fillRect(x+16*u,y-20*u,8*u,22*u);ctx.fillStyle='#3d6fb6';ctx.beginPath();ctx.arc(x+8*u,y-14*u,6*u,Math.PI,0);ctx.fill();ctx.fillStyle='#e4572e';ctx.beginPath();ctx.moveTo(x+15*u,y-20*u);ctx.lineTo(x+20*u,y-27*u);ctx.lineTo(x+25*u,y-20*u);ctx.fill()}
    hills(H*.7,['#2f6b3e','#24553a'],H*.1);
    for(let i=0;i<14;i++){const x=r()*W,y=H*(.72+r()*.25),s=(3+r()*5)*u;ctx.fillStyle='#4e3a2a';ctx.fillRect(x-.5*u,y,u,s*1.4);circ(x,y,s,['#2f8f4e','#3fa860','#1f6b39'][i%3])}
    if(kind==='green'&&r()>.6){ctx.strokeStyle='#c9a46a';ctx.lineWidth=2.4*u;ctx.beginPath();for(let y=H*.55;y<H;y+=4*v)ctx.lineTo(W*.5+Math.sin(y/(9*v))*W*.18,y);ctx.stroke()}
    break}
  case'gold':{ctx.fillStyle=lg(['#3b2a64','#d9546d','#ff9a3c','#ffd08a']);ctx.fillRect(0,0,W,H);
    const sy=(50+r()*15)*v,sx=(30+r()*40)*u;const sg=ctx.createRadialGradient(sx,sy,0,sx,sy,40*u);sg.addColorStop(0,'#fff3c4');sg.addColorStop(.25,'#ffd27a90');sg.addColorStop(1,'#ff9a3c00');ctx.fillStyle=sg;ctx.fillRect(0,0,W,H);circ(sx,sy,9*u,'#fff2c0');
    if(r()>.5){ctx.fillStyle=lg(['#c4573a','#5a2335'],0,sy,0,H);ctx.fillRect(0,sy+4*v,W,H);ctx.fillStyle='#ffe2a0aa';for(let y=sy+6*v;y<H;y+=3*v){const w=(10+r()*20)*u*(1-(y-sy)/H);ctx.fillRect(sx-w/2,y,w,.6*v)}}
    else{ctx.fillStyle='#2a1426';let x=0;while(x<W){const w=(6+r()*10)*u,h=(8+r()*16)*v;ctx.fillRect(x,H*.72-h,w+1,H);if(r()>.7){ctx.fillRect(x+w/2-u,H*.72-h-10*v,2*u,10*v)}x+=w}ctx.fillRect(0,H*.72,W,H);
      ctx.fillStyle='#ffcf7a';for(let i=0;i<30;i++)ctx.fillRect(r()*W,H*(.55+r()*.4),.9*u,1.2*u)}
    if(r()>.5){ctx.strokeStyle='#2a1426';ctx.lineWidth=.5*u;for(let i=0;i<3;i++){const x=r()*W,y=r()*H*.4;ctx.beginPath();ctx.moveTo(x-2*u,y);ctx.quadraticCurveTo(x,y-1.5*u,x+0,y);ctx.quadraticCurveTo(x,y-1.5*u,x+2*u,y);ctx.stroke()}}
    break}
  case'night':{ctx.fillStyle=lg(['#05060f','#121534','#231a3d']);ctx.fillRect(0,0,W,H);
    for(let i=0;i<60;i++)circ(r()*W,r()*H*.5,r()*.35*u,'#ffffffaa');circ((15+r()*70)*u,(10+r()*15)*v,4*u,'#f4f1d8');
    ctx.fillStyle='#0b0c1a';let x=0;while(x<W){const w=(8+r()*12)*u,h=(20+r()*30)*v;ctx.fillRect(x,H-h-H*.2,w+1,H);for(let yy=H-h-H*.2+3*u;yy<H*.8;yy+=5*u)for(let xx=x+1.5*u;xx<x+w-2*u;xx+=4*u)if(r()>.55){ctx.fillStyle=['#ffd27a','#ffb547','#ffe9b8'][(r()*3)|0];ctx.fillRect(xx,yy,2*u,2.6*u);ctx.fillStyle='#0b0c1a'}x+=w}
    ctx.fillStyle='#0b0c1a';ctx.fillRect(0,H*.8,W,H);
    ctx.globalCompositeOperation='lighter';for(let i=0;i<22;i++){const bx=r()*W,by=H*(.55+r()*.45),br=(2+r()*7)*u;const g=ctx.createRadialGradient(bx,by,0,bx,by,br);const c=['255,120,90','255,190,90','120,140,255','255,90,160'][(r()*4)|0];g.addColorStop(0,`rgba(${c},.55)`);g.addColorStop(1,`rgba(${c},0)`);ctx.fillStyle=g;ctx.fillRect(bx-br,by-br,br*2,br*2)}
    ctx.globalCompositeOperation='source-over';break}
  case'stone':{ctx.fillStyle=lg(['#c9d3db','#e8e4dc']);ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#b9ad9c';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(30*u,30*v);ctx.lineTo(30*u,75*v);ctx.lineTo(0,H);ctx.fill();
    ctx.fillStyle='#a89a86';ctx.beginPath();ctx.moveTo(W,0);ctx.lineTo(70*u,30*v);ctx.lineTo(70*u,75*v);ctx.lineTo(W,H);ctx.fill();
    for(let i=0;i<6;i++){ctx.fillStyle=i%2?'#7d8fa8':'#8c9fb7';const y=8*v+i*11*v;ctx.fillRect(4*u,y,9*u,6*v*(1-i*.08));ctx.fillRect(W-13*u,y,9*u,6*v*(1-i*.08))}
    ctx.fillStyle='#9b8f80';ctx.beginPath();ctx.moveTo(30*u,75*v);ctx.lineTo(70*u,75*v);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
    ctx.strokeStyle='#7f7568';ctx.lineWidth=Math.max(1,.4*u);for(let y=76*v;y<H;y+=(y-70*v)*.18+.8*v){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
    for(let i=0;i<14;i++){const x=W/2+(i-7)*8*u;ctx.beginPath();ctx.moveTo(W/2+(i-7)*2*u,75*v);ctx.lineTo(x*1.5-W*.25,H);ctx.stroke()}
    if(r()>.5){ctx.fillStyle='#3d3d4a';circ(50*u,62*v,2.4*u,'#3d3d4a');ctx.fillRect(48*u,64*v,4*u,10*v)}
    break}
  case'vivid':{ctx.fillStyle=lg(['#6ec3ff','#c8ecff']);ctx.fillRect(0,0,W,H);
    facades(H*.75,H*.6,['#ffd23f','#ff6b6b','#4ecdc4','#f7b267','#ff8fb1','#5b8cff','#fef6e4'],'#2a3b5c');
    ctx.fillStyle='#8a7d70';ctx.fillRect(0,H*.75,W,H);ctx.strokeStyle='#cfc5b5';ctx.lineWidth=.6*u;ctx.beginPath();ctx.moveTo(0,H*.84);ctx.lineTo(W,H*.84);ctx.moveTo(0,H*.88);ctx.lineTo(W,H*.88);ctx.stroke();
    if(r()>.35){const x=(5+r()*45)*u,y=H*.84;ctx.fillStyle='#ffcc1a';ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y-22*u,46*u,20*u,3*u):ctx.rect(x,y-22*u,46*u,20*u);ctx.fill();
      ctx.fillStyle='#fff6d0';ctx.fillRect(x,y-8*u,46*u,2*u);ctx.fillStyle='#2a3b5c';for(let k=0;k<5;k++)ctx.fillRect(x+3*u+k*8.6*u,y-19*u,6.5*u,8*u);
      ctx.fillStyle='#111';circ(x+9*u,y-1*u,2.5*u,'#222');circ(x+37*u,y-1*u,2.5*u,'#222');ctx.strokeStyle='#333';ctx.lineWidth=.5*u;ctx.beginPath();ctx.moveTo(x+23*u,y-22*u);ctx.lineTo(x+30*u,y-32*u);ctx.stroke();
      ctx.fillStyle='#111';ctx.font=`700 ${4*u}px Inter,sans-serif`;ctx.fillText('28',x+40*u,y-14*u)}
    break}
  case'soft':{const t=r();if(t<.5){ctx.fillStyle=lg(['#fde8ef','#f6e7d8']);ctx.fillRect(0,0,W,H);
      ctx.fillStyle='#ffffff';ctx.beginPath();ctx.ellipse(50*u,60*v,38*u,14*v,0,0,7);ctx.fill();ctx.fillStyle='#e9e0d8';ctx.beginPath();ctx.ellipse(50*u,61*v,30*u,10*v,0,0,7);ctx.fill();
      for(let k=0;k<(r()>.5?2:1);k++){const x=(k?62:42)*u,y=57*v;ctx.fillStyle='#c98a3a';ctx.beginPath();ctx.ellipse(x,y,11*u,5*v,0,0,7);ctx.fill();ctx.fillStyle='#f2c14e';ctx.beginPath();ctx.ellipse(x,y-.6*v,8.5*u,3.6*v,0,0,7);ctx.fill();
        for(let j=0;j<4;j++)circ(x-4*u+j*3*u,y-1*v+r()*v,1.3*u,'#8a4b1a90')}
      ctx.fillStyle='#d9cbbd';ctx.beginPath();ctx.ellipse(18*u,30*v,10*u,4*v,0,0,7);ctx.fill();ctx.fillStyle='#6b3e26';ctx.beginPath();ctx.ellipse(18*u,29.5*v,7*u,2.5*v,0,0,7);ctx.fill()}
    else{ctx.fillStyle=lg(['#f9d9e6','#fbeee0','#e7f0f8']);ctx.fillRect(0,0,W,H);hills(H*.7,['#e8cfd9','#dcc0cc'],H*.08);
      for(let i=0;i<26;i++){const x=r()*W,y=H*(.6+r()*.4);ctx.strokeStyle='#9fbf9a';ctx.lineWidth=.6*u;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+10*u);ctx.stroke();for(let p=0;p<5;p++)circ(x+Math.cos(p*1.26)*1.6*u,y+Math.sin(p*1.26)*1.6*u,1.3*u,['#ff9ec1','#ffd3e1','#ffffff','#c9b6ff'][i%4]);circ(x,y,.9*u,'#ffd23f')}}
    break}}
  ctx.restore();
  // light film grain + vignette
  const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#00000040');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H0);
}
function paintTo(p,long){const ar=p.w/p.h,W=ar>=1?long:Math.round(long*ar),H=ar>=1?Math.round(long/ar):long;const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  if(p.blur){x.filter=`blur(${Math.round(W/90)}px)`}paint(x,p.kind,p.seed,W,H);if(p.shift){const c2=document.createElement('canvas');c2.width=W;c2.height=H;const y=c2.getContext('2d');y.drawImage(c,-W*p.shift,0,W*(1+p.shift*2),H*(1+p.shift*2));return c2}return c}
async function makeSample(onStep){
  const r=rng(2026),P=[];let id=0;const start=new Date(2026,4,12).getTime();
  const counts=[30,22,28,26,30,24];
  for(let d=0;d<6;d++){const sp=SPOTS[d];const mix=Object.entries(sp.mix),tot=mix.reduce((a,b)=>a+b[1],0);
    for(let i=0;i<counts[d];i++){let pick=r()*tot,kind='sea';for(const[k,w]of mix){if((pick-=w)<0){kind=k;break}}
      const hr=kind==='night'?21+r()*2.5:kind==='gold'?18.6+r()*1.6:8.5+r()*9;
      const port=r()>.45;const p={id:id++,kind,seed:(d*100+i)*7919+13,w:port?3:4,h:port?4:3,t:start+d*864e5+hr*36e5,lat:sp.lat+(r()-.5)*.02,lon:sp.lon+(r()-.5)*.025,pname:sp.name,name:`IMG_${4100+id}.JPG`,size:(2.4+r()*2.6)*1048576};
      P.push(p);
      if(r()<.12){P.push({...p,id:id++,t:p.t+20e3+r()*60e3,shift:.01+r()*.02,name:`IMG_${4100+id}.JPG`})}
      if(r()<.06){P.push({...p,id:id++,t:p.t+5e3,blur:1,name:`IMG_${4100+id}.JPG`})}}}
  for(let i=0;i<P.length;i++){const p=P[i];const c=paintTo(p,360);Object.assign(p,analyse(c,c.width,c.height));p.url=c.toDataURL('image/jpeg',.82);p.iw=c.width;p.ih=c.height;
    if(onStep&&i%8===0){onStep(i/P.length,p);await new Promise(r=>setTimeout(r,0))}}
  return P}
