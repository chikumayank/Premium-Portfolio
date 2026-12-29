const {chromium}=require('playwright');const path=require('path');(async()=>{const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:540,height:960},deviceScaleFactor:4,locale:'en-IN'})).newPage();
for(let a=0;a<4;a++){const r=await p.goto('https://www.apple.com/in/shop/buy-mac',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4000);if(r.ok())break}
const l=p.locator('a[href*="smb/financing"]').first();await l.evaluate(e=>e.scrollIntoView({block:'center',inline:'center'}));await p.waitForTimeout(2500);
await p.screenshot({path:path.join(__dirname,'../assets/stills/mac_business_gst_tile.png')});
console.log(await p.evaluate(()=>{const o=[];const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode())if(/18% GST/.test(n.data)){const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())o.push([n.data,q.left*4,q.top*4,q.width*4,q.height*4])}return JSON.stringify(o)}));await b.close()})()
