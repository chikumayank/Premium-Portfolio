"""70s cut. python3 edit.py [clip numbers to rebuild]; then python3 finish.py"""
import subprocess,os,sys,json
V=os.path.abspath('../v3')
# name, source, in, out, speed, reverse, zoom, keep-top
C=[('spin','iph',165.15,167.35,1,0,1,0),('lid','mba',.08,1.5,1,0,1,0),('hands','mba',2.45,3.12,.62,0,1,0),('open1','iph',163.95,165,1.15,1,1,0),('open2','iph',161.95,163.7,2.4,1,1,0),('open3','iph',159.4,161.5,2.8,1,1,0),('open4','iph',155.4,156.4,.9,1,1,0),
('pb','R:pb',0,3.4,1,0,1,0),('desk','mba',3.7,4.45,.75,0,1,0),('pad1','mba',10.55,11.1,.42,0,1,0),('pad2','mba',32.0,32.45,.42,0,1,0),
('r0','R:r0',0,2.6,1,0,1,0),('r1','R:r1',0,2.2,1,0,1,0),('r2','R:r2',0,2.4,1,0,1,0),('iris','iph',82.95,83.65,.4,0,1,0),('glass','iph',76.72,78.0,.95,0,1,0),
('slice','SL',0,3.2,.8,0,1,0),('ms','R:ms',0,3.4,1,0,1,0),('close','iph',52.6,54.3,.85,0,1,0),
('top','mba',36.95,37.6,.45,0,1.18,1),('touch','mba',15.15,16.1,.85,0,1,0),('a1','R:a1',0,4.6,1,0,1,0),('join','SL',.02,1.15,.52,1,1,0),('back','iph',166.9,168.05,.6,0,1,0),
('surf','iph',146.62,147.4,.42,0,1,0),('a2','R:a2',0,2.6,1,0,1,0),('a3','R:a3',0,2.8,1,0,1,0),('b1','R:b1',0,3.4,1,0,1,0),('n1','iph',47.55,50.05,.7,0,1,0),('b2','R:b2',0,4.4,1,0,1,0),('n2','iph',74.8,76.3,.45,0,1,0),
('a4','R:a4',0,4.6,1,0,1,0),('pn','R:pn',0,5.2,1,0,1,0),
('grip','mba',26.52,27.0,.36,0,1,0),('fly','mba',38.95,40.1,.55,0,1.16,1),('end','iph',167.55,169.25,.5,0,1,0)]
os.makedirs('p',exist_ok=True);L=[];t=0;jobs=[]
for i,(n,s,a,b,sp,rv,z,top) in enumerate(C):
    N=round((b-a)/sp*24);o=f'p/{n}.mp4';mi=f"minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1," if sp<.8 or s[:2]=='R:' else ''
    end=f"scale=1080:1920:flags=lanczos,unsharp=5:5:{.4 if s[0] in 'RS' else .55},tpad=stop_mode=clone:stop_duration=1,fps=24,trim=end_frame={N},setsar=1,format=yuv420p";rr='reverse,' if rv else ''
    if s=='SL': inp=['-framerate','24','-start_number',str(int(a*24)),'-i',V+'/fr/%04d.png'];vf=f"trim=end_frame={round((b-a)*24)},{rr}setpts=(PTS-STARTPTS)/{sp},{mi}{end}"
    elif s[:2]=='R:': inp=['-framerate','12','-pattern_type','glob','-i',f'out/{s[2:]}/*.png'];vf=mi+end
    else:
        h=int(1080/z)//2*2;w=int(h*9/16)//2*2;inp=['-ss',str(a),'-t',str(b-a+.05),'-i',f'{V}/{s}.mp4'];vf=f"crop={w}:{h}:(iw-ow)/2:{'0' if top else '(ih-oh)/2'},{rr}setpts=(PTS-STARTPTS)/{sp},{mi}{end}"
    ok=not s.startswith('R:') or os.path.isdir(f'out/{s[2:]}')
    if ok and (n in sys.argv[1:] or not os.path.exists(o)): jobs.append(['ffmpeg','-v','error','-y','-threads','2',*inp,'-vf',vf,'-an','-c:v','libx264','-crf','12','-preset','veryfast',o])
    L.append((n,round(t,4),N/24));t+=N/24
from concurrent.futures import ThreadPoolExecutor as T
with T(4) as x:
    for j,r in zip(jobs,x.map(lambda j:subprocess.run(j,capture_output=True,text=True),jobs)):
        if r.returncode or r.stderr: print(j[-1],r.stderr[-200:])
json.dump(dict(cuts=L,total=t),open('p/m.json','w'));open('p/l.txt','w').write('\n'.join(f"file '{c[0]}.mp4'" for c in L));print(round(t,2));print([(n,round(a,1)) for n,a,_ in L])
