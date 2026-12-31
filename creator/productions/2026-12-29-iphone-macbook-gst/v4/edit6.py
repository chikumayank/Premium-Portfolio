"""70s cut. python3 edit6.py [clip numbers to rebuild]; then python3 finish.py"""
import subprocess,os,sys,json
V=os.path.abspath('../v3')
# name, source, in, out, speed, reverse, zoom, keep-top
C=[('spin','iph',165.15,167.0,.84,0,1,0),('lid','mba',.08,1.5,1,0,1,0),('hands','mba',2.45,3.12,.62,0,1,0),('open1','iph',163.95,165,1.15,1,1,0),('open2','iph',161.95,163.7,2.4,1,1,0),('open3','iph',159.4,161.5,2.8,1,1,0),('open4','iph',155.4,156.4,.9,1,1,0),
('a1','R:a1',0,3.2,1,0,1,0),('drop','iph',7.3,8.6,.5,0,1,0),('eq1','EQ1',0,1.2,1,0,1,0),('eq2','EQ2',0,1.2,1,0,1,0),('eq3','EQ3',0,1.2,1,0,1,0),
('r5','R:r5',0,3.6,1,0,1,0),('q8','iph',166.85,169.9,.5,0,1,0),('b2','R:b2',0,4.4,1,0,1,0),('n2','iph',43.6,45.1,.45,0,1,0),('n1','iph',47.55,50.05,.7,0,1,0),('close','iph',52.6,54.3,.68,0,1,0),
('l4','R:l4',0,3.4,1,0,1,0),('pad1','mba',10.55,11.1,.3,0,1,0),('iris','iph',82.7,83.65,.38,0,1,0),('glass','iph',76.72,78.0,.8,0,1,0),
('grip','mba',32.0,32.45,.28,0,1,0),('fly','mba',38.95,40.1,.55,0,1.16,1),('end','iph',169.1,170.0,.27,0,1,0)]
EQ=json.load(open('eq.json')) if os.path.exists('eq.json') else {}   # file, start, speed for each piece of real equipment footage
os.makedirs('p6',exist_ok=True);L=[];t=0;jobs=[]
for i,(n,s,a,b,sp,rv,z,top) in enumerate(C):
    N=round((b-a)/sp*24);o=f'p6/{n}.mp4';mi=f"minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1," if sp<.8 or s[:2]=='R:' else ''
    end=f"scale=1080:1920:flags=lanczos,unsharp=5:5:{.4 if s[0] in 'RS' else .55},tpad=stop_mode=clone:stop_duration=1,fps=24,trim=end_frame={N},setsar=1,format=yuv420p";rr='reverse,' if rv else ''
    if s=='SL': inp=['-framerate','24','-start_number',str(int(a*24)),'-i',V+'/fr/%04d.png'];vf=f"trim=end_frame={round((b-a)*24)},{rr}setpts=(PTS-STARTPTS)/{sp},{mi}{end}"
    elif s[:2]=='R:': inp=['-framerate','12','-pattern_type','glob','-i',f'out/{s[2:]}/*.png'];vf=mi+end
    else:
        f=f'{V}/{s}.mp4';cx='(iw-ow)/2'
        if s in EQ: f,a0,sp,cx=EQ[s];a,b=a0,a0+(b-a)*sp;N=N
        h=f'floor(ih/{z}/2)*2';inp=['-ss',str(a),'-t',str(b-a+.05),'-i',f];vf=f"crop=w='floor(ih/{z}*9/32)*2':h='{h}':x='{cx}':y={'0' if top else '(ih-oh)/2'},{rr}setpts=(PTS-STARTPTS)/{sp},{mi}{end}"
    ok=not s.startswith('R:') or os.path.isdir(f'out/{s[2:]}')
    if ok and (n in sys.argv[1:] or not os.path.exists(o)): jobs.append(['ffmpeg','-v','error','-y','-threads','2',*inp,'-vf',vf,'-an','-c:v','libx264','-crf','12','-preset','veryfast',o])
    L.append((n,round(t,4),N/24));t+=N/24
from concurrent.futures import ThreadPoolExecutor as T
with T(4) as x:
    for j,r in zip(jobs,x.map(lambda j:subprocess.run(j,capture_output=True,text=True),jobs)):
        if r.returncode or r.stderr: print(j[-1],r.stderr[-200:])
json.dump(dict(cuts=L,total=t),open('p6/m.json','w'));open('p6/l.txt','w').write('\n'.join(f"file '{c[0]}.mp4'" for c in L));print(round(t,2));print([(n,round(a,1)) for n,a,_ in L])
