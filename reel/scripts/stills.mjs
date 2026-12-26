// node scripts/stills.mjs outDir frame frame ...   fast review frames without a full render
import {bundle} from '@remotion/bundler';import {openBrowser,renderStill,selectComposition} from '@remotion/renderer';import fs from 'fs';
const [dir,...fr]=process.argv.slice(2);fs.mkdirSync(dir,{recursive:true});
const exe='/opt/pw-browsers/chromium_headless_shell';const browserExecutable=fs.existsSync(exe)?exe:undefined;
const serveUrl=await bundle({entryPoint:'src/index.ts'});const b=await openBrowser('chrome',{browserExecutable});
const composition=await selectComposition({serveUrl,id:process.env.COMP||'Reel',puppeteerInstance:b});
const q=fr.map(Number);await Promise.all([0,1,2,3].map(async()=>{while(q.length){const frame=q.shift();await renderStill({serveUrl,composition,frame,puppeteerInstance:b,output:`${dir}/${String(frame).padStart(4,'0')}.jpeg`,imageFormat:'jpeg',scale:.5});}}));
await b.close({silent:true});
