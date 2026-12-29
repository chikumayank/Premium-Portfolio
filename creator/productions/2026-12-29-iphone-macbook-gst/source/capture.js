// Records real pages in Chromium: loads the live site, scrolls it, saves every frame, encodes an MP4.
// Frames are taken one by one, so playback is smooth; page content is untouched except closing Apple's region banner.
const {chromium}=require('playwright');const {execFileSync}=require('child_process');const fs=require('fs');const os=require('os');const path=require('path');
const OUT=path.join(__dirname,'../assets/recordings');const FPS=30;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
// keys: [frame, target]; target = px, or text to centre
const JOBS={
 iphone_product:['https://www.apple.com/in/iphone-18-pro/',[[0,0],[45,0],[165,2900],[200,2900]]],
 macbook_product:['https://www.apple.com/in/macbook-air/',[[0,0],[45,0],[165,2000],[200,2000]]],
 iphone_buy:['https://www.apple.com/in/shop/buy-iphone/iphone-18-pro',[[0,0],[40,0],[130,620],[180,620]]],
 macbook_buy:['https://www.apple.com/in/shop/buy-mac/macbook-air',[[0,0],[40,0],[130,560],[180,560]]],
 apple_mrp_note:['https://www.apple.com/in/iphone-18-pro/',[[0,'-900:Listed pricing is'],[80,'Listed pricing is'],[130,'Listed pricing is']]],
 apple_business_note:['https://www.apple.com/in/iphone-18-pro/',[[0,'-700:cashback is not available to business'],[70,'cashback is not available to business'],[200,'cashback is not available to business']]],
 apple_gstin_policy:['https://www.apple.com/in/shop/browse/open/salespolicies',[[0,'-900:Providing correct GSTIN'],[80,'Providing correct GSTIN'],[200,'Providing correct GSTIN']]],
 cbic_home:['https://cbic-gst.gov.in/',[[0,0],[30,0],[120,420],[150,420]]],
 gst_portal:['https://www.gst.gov.in/',[[0,0],[30,0],[120,900],[150,900]]],
};
(async()=>{const b=await chromium.launch();const pick=process.argv.slice(2);const names=Object.keys(JOBS).filter(k=>!pick.length||pick.includes(k));const log={};
const run=async k=>{const [u,keys]=JOBS[k];const note=k.startsWith('apple_');const c=await b.newContext({viewport:note?{width:360,height:640}:{width:540,height:960},deviceScaleFactor:note?3:2,locale:'en-IN',timezoneId:'Asia/Kolkata'});const p=await c.newPage();
 for(let a=0;;a++){const r=await p.goto(u,{waitUntil:'domcontentloaded',timeout:45000});await p.waitForTimeout(4000);if(r.ok()&&(await p.evaluate(()=>document.body.innerText.length))>300)break;if(a>3)throw Error('status '+r.status());}
 for(const s of ['button[aria-label*="lose" i][class*="locale" i]','.ac-ls-close','.ac-gn-localeswitcher-close','.modal.in .close','.modal .close','.modal.in button','[data-dismiss=modal]']){const l=p.locator(s).first();if(await l.isVisible().catch(()=>false)){await l.click({timeout:1500}).catch(()=>{});await p.waitForTimeout(700)}}
 const res=async t=>{if(typeof t==='number')return t;let off=0;const m=t.match(/^(-?\d+):(.*)$/);if(m){off=+m[1];t=m[2]}
  const l=p.getByText(t);for(let i=0;i<await l.count();i++)if(await l.nth(i).isVisible())return off+await l.nth(i).evaluate((e,t)=>{const w=document.createTreeWalker(e,4);let n;while(n=w.nextNode()){const i=n.data.indexOf(t);if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+t.length);const q=r.getBoundingClientRect();return scrollY+q.top-innerHeight*.4}}const q=e.getBoundingClientRect();return scrollY+q.top-300},t);throw Error('no text '+t)};
 // walk the page once so lazy images load, then go back
 const ys=[];for(const [f,t] of keys)ys.push([f,await res(t)]);const mx=Math.max(...ys.map(y=>y[1]));const mn=Math.max(0,Math.min(...ys.map(y=>y[1])));
 for(let y=mn;y<=mx;y+=500){await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(150)}
 const Y=[];for(const [f,t] of keys)Y.push([f,await res(t)]);
 await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),Y[0][1]);await p.waitForTimeout(1200);
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'cap-'));const N=Y[Y.length-1][0];const t0=new Date().toISOString();
 for(let f=0;f<N;f++){let i=0;while(i<Y.length-2&&f>=Y[i+1][0])i++;const [a,ya]=Y[i],[z,yz]=Y[i+1];const y=ya+(yz-ya)*ease((f-a)/(z-a));
  await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.screenshot({path:`${d}/${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:93})}
 const HL=k.startsWith('apple_')?['Listed pricing is Maximum Retail Price (inclusive of all taxes)','Instant cashback is not available to business customers','No Cost EMI is not available to business customers','Providing correct GSTIN information is your sole responsibility','offence under GST law']:['₹164900.00','₹149900.00'];
 const rects=await p.evaluate(([H,s])=>{const o=[];const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode())for(const h of H){const i=n.data.indexOf(h);if(i<0)continue;const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+h.length);for(const q of r.getClientRects())if(q.top>0&&q.top<innerHeight&&q.width>5)o.push([h.slice(0,24),q.left*s,q.top*s,q.width*s,q.height*s].map(v=>typeof v==='number'?Math.round(v):v))}return o},[HL,k.startsWith('apple_')?3:2]);
 execFileSync('ffmpeg',['-v','error','-y','-framerate',FPS,'-i',`${d}/%04d.jpg`,'-c:v','libx264','-crf','15','-pix_fmt','yuv420p',`${OUT}/${k}.mp4`]);
 fs.rmSync(d,{recursive:true});log[k]={url:p.url(),title:await p.title(),capturedUTC:t0,frames:N,rects};console.log('ok',k,N,JSON.stringify(Y));await c.close()};
const q=[...names];await Promise.all([0,1,2,3].map(async()=>{while(q.length){const k=q.shift();await run(k).catch(e=>console.log('ERR',k,e.message.slice(0,200)))}}));
const lf=`${OUT}/capture-log.json`;const old=fs.existsSync(lf)?JSON.parse(fs.readFileSync(lf)):{};fs.writeFileSync(lf,JSON.stringify({...old,...log},null,1));await b.close()})()
