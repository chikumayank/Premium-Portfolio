// node render.js [t1 t2 ...]  -> stills at those seconds; with no arguments, the full silent picture (build/picture.mp4)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const {execFileSync,spawn}=require('child_process');
const ROOT=path.join(__dirname,'..'),B=process.env.BUILD||path.join(ROOT,'build');fs.mkdirSync(B+'/frames',{recursive:true});
for(const f of fs.readdirSync(ROOT+'/assets/recordings').filter(f=>f.endsWith('.mp4'))){const d=`${B}/frames/${f.slice(0,-4)}`;if(!fs.existsSync(d)){fs.mkdirSync(d);execFileSync('ffmpeg',['-v','error','-i',`${ROOT}/assets/recordings/${f}`,'-q:v','2',`${d}/%04d.jpg`])}}
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.normalize(u.startsWith('/frames/')?B+u:ROOT+u);if(!(f.startsWith(ROOT)||f.startsWith(B))||!fs.existsSync(f)){r.statusCode=404;return r.end()}
 r.setHeader('content-type',{'.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[path.extname(f)]||'application/octet-stream');r.setHeader('cache-control','max-age=999');fs.createReadStream(f).pipe(r)});
srv.listen(0,'127.0.0.1',async()=>{const url=`http://127.0.0.1:${srv.address().port}/source/index.html`;const b=await chromium.launch();
 const open=async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('PAGE',e.message));await p.goto(url);return[p,await p.evaluate(()=>init())]};
 const times=process.argv.slice(2).map(Number);
 if(times.length){const[p]=await open();for(const t of times){await p.evaluate(t=>seek(t),t);await p.screenshot({path:`${B}/still_${t.toFixed(1).padStart(5,'0')}.png`})}}
 else{const N0=4;const parts=await Promise.all([...Array(N0).keys()].map(async w=>{const[p,m]=await open();const N=Math.round(m.total*m.fps),a=Math.floor(N*w/N0),z=Math.floor(N*(w+1)/N0);if(!w)fs.writeFileSync(B+'/meta.json',JSON.stringify(m,null,1));const o=`${B}/part${w}.mp4`;
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(m.fps),'-i','-','-c:v','libx264','-threads','1','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','30000',o],{stdio:['pipe','inherit','inherit']});
  for(let i=a;i<z;i++){await p.evaluate(t=>seek(t),i/m.fps);const s=await p.screenshot({type:'jpeg',quality:94});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise(r=>ff.on('close',r));return o}));
  fs.writeFileSync(B+'/list.txt',parts.map(p=>`file '${p}'`).join('\n'));execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',B+'/list.txt','-c','copy',B+'/picture.mp4'])}
 await b.close();srv.close()})
