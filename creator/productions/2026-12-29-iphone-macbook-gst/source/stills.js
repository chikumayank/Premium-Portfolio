// High-resolution stills of Apple's own product images, as displayed on apple.com/in
const {chromium}=require('playwright');const path=require('path');const OUT=path.join(__dirname,'../assets/stills');
(async()=>{const b=await chromium.launch();await Promise.all([['iphone','https://www.apple.com/in/iphone-18-pro/',[0,3300,3600,3900]],['macbook','https://www.apple.com/in/macbook-air/',[0,1250,1500,3500]]].map(async([k,u,ys])=>{const p=await(await b.newContext({viewport:{width:540,height:960},deviceScaleFactor:4,locale:'en-IN'})).newPage();
for(let a=0;a<4;a++){const r=await p.goto(u,{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);if(r.ok())break}
const l=p.locator('.ac-ls-close,.ac-gn-localeswitcher-close,button[aria-label*="lose" i][class*="locale" i]').first();if(await l.isVisible().catch(()=>false))await l.click().catch(()=>{});
for(const y of ys){await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(1800);await p.screenshot({path:`${OUT}/${k}_${y}.png`})}}));await b.close()})()
