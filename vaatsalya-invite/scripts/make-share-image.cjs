// Renders Vaatsalya_First_Birthday_Invite.jpg (1080x1350) from the event config and portrait.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..');
  const cfg = fs.readFileSync(path.join(root, 'src/event.config.js'), 'utf8');
  const get = (k) => (cfg.match(new RegExp(k + ":\\s*'([^']*)'")) || [])[1];
  const e = { child: get('child'), hosts: get('hosts'), date: get('dateLabel'), time: get('timeLabel'), venue: get('venue'), address: get('address') };
  const portrait = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(root, 'public/photos/portrait.jpg')).toString('base64');
  const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,600&family=DM+Sans:wght@500;700&display=swap" rel="stylesheet">
<style>
body{margin:0;width:1080px;height:1350px;background:#F6ECD3;color:#1F2A4D;font-family:'DM Sans',sans-serif}
.card{position:relative;width:1080px;height:1350px;box-sizing:border-box;padding:70px 80px;display:flex;flex-direction:column;align-items:center;text-align:center;
 background:#F6ECD3 url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/><feColorMatrix values='0 0 0 0 .45 0 0 0 0 .36 0 0 0 0 .2 0 0 0 .08 0'/></filter><rect width='220' height='220' filter='url(%23n)'/></svg>")}
.card::before{content:"";position:absolute;inset:28px;border:2px solid rgba(31,42,77,.6);box-shadow:inset 0 0 0 6px #F6ECD3,inset 0 0 0 8px rgba(31,42,77,.28)}
.sc{--r:14px;width:420px;padding:22px;background:#FFFDF7;filter:drop-shadow(0 6px 10px rgba(31,42,77,.18));
 -webkit-mask:radial-gradient(var(--r),#000 97%,#0000) 0 0/calc(2*var(--r)) calc(2*var(--r)) round,linear-gradient(#000 0 0) center/calc(100% - 2*var(--r)) calc(100% - 2*var(--r)) no-repeat}
.sc img{width:100%;aspect-ratio:4/5;object-fit:cover;object-position:50% 30%;display:block}
.k{margin:34px 0 0;font-size:30px;font-weight:500;color:#46507A}
.n{margin:2px 0 0;font:600 128px/1 'Cormorant Garamond',serif}
.o{margin:10px 0 0;font:600 46px/1 'Cormorant Garamond',serif;color:#B3202E}
.rule{width:120px;height:2px;background:#B3202E;margin:26px 0 22px}
.d{margin:0;font-size:38px;font-weight:700}
.t{margin:8px 0 0;font-size:34px;font-weight:500}
.v{margin:22px 0 0;font-size:36px;font-weight:700}
.a{margin:4px 0 0;font-size:33px;font-weight:500}
.s{margin:auto 0 6px;font:italic 600 40px 'Cormorant Garamond',serif}
</style></head><body><div class="card">
<div class="sc"><img src="${portrait}"></div>
<p class="k">Look who’s turning one!</p>
<h1 class="n">${e.child}</h1>
<p class="o">First Birthday</p>
<div class="rule"></div>
<p class="d">${e.date}</p><p class="t">${e.time}</p>
<p class="v">${e.venue}</p><p class="a">${e.address}</p>
<p class="s">With love, ${e.hosts.replace('&', '&amp;')}</p>
</div></body></html>`;
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  const p = await (await b.newContext({ viewport: { width: 1080, height: 1350 }, ignoreHTTPSErrors: true })).newPage();
  await p.setContent(html, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const out = path.join(root, 'Vaatsalya_First_Birthday_Invite.jpg');
  await p.screenshot({ path: out, type: 'jpeg', quality: 92 });
  fs.copyFileSync(out, path.join(root, 'public/Vaatsalya_First_Birthday_Invite.jpg'));
  console.log('wrote', out); await b.close();
})();
