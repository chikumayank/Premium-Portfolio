// Live official pages, captured in Chromium for the device screens. Highlight boxes are measured from the page text.
const {chromium}=require('playwright');const fs=require('fs');const O=__dirname+'/tex/';(async()=>{const b=await chromium.launch();const R={};
const J=[['ph_buy','https://www.apple.com/in/shop/buy-iphone/iphone-18-pro',402,1500,3,0,['₹164900.00']],
['ph_note','https://www.apple.com/in/iphone-18-pro/',402,871,3,'cashback is not available to business',['Instant cashback is not available to business customers','No Cost EMI is not available to business customers']],
['mac_buy','https://www.apple.com/in/shop/buy-mac/macbook-air',1280,835,2,0,['₹149900.00']],
['mac_gst','https://www.apple.com/in/shop/buy-mac',1280,835,2,'18% GST',['18% GST']]];
await Promise.all(J.map(async([n,u,w,h,s,at,hs])=>{const p=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:s,locale:'en-IN'})).newPage();
for(let a=0;a<5;a++){const r=await p.goto(u,{waitUntil:'domcontentloaded',timeout:40000});await p.waitForTimeout(4500);if(r.ok())break}
const l=p.locator('.ac-ls-close,.ac-gn-localeswitcher-close,button[aria-label*="lose" i][class*="locale" i]').first();if(await l.isVisible().catch(()=>false))await l.click().catch(()=>{});
if(at){await p.evaluate(async at=>{for(let k=0;k<3;k++){const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){if(!n.data.includes(at))continue;const r=document.createRange();r.selectNodeContents(n);const q=r.getBoundingClientRect();if(q.width<20)continue;n.parentElement.scrollIntoView({block:'center',inline:'center'});await new Promise(r=>setTimeout(r,1200));const i=n.data.indexOf(at);r.setStart(n,i);r.setEnd(n,i+at.length);scrollBy({top:r.getBoundingClientRect().top-innerHeight*.42,behavior:'instant'});break}await new Promise(r=>setTimeout(r,700))}},at)}
await p.waitForTimeout(1500);await p.screenshot({path:O+n+'.jpg',type:'jpeg',quality:93});
R[n]={url:p.url(),w:w*s,h:h*s,at:new Date().toISOString(),rects:await p.evaluate(([H,s])=>{const o=[];const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode())for(const h of H){const i=n.data.indexOf(h);if(i<0)continue;const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+h.length);for(const q of r.getClientRects())if(q.top>0&&q.top<innerHeight&&q.width>8)o.push([h.slice(0,16),...[q.left,q.top,q.width,q.height].map(v=>Math.round(v*s))])}return o},[hs,s])};}));
fs.writeFileSync(O+'screens.json',JSON.stringify(R,null,1));console.log(JSON.stringify(R));await b.close()})()
