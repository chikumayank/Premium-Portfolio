import subprocess,json,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor as T
R,K,E,B,C,N,D,L,X,O,H='429536356 1967618483 300847415 1529599631 522317044 745990795 469811083 470288571 692527189 2042565135 879822854'.split()
G='eq=contrast=1.08:brightness=-.03:saturation=.82,colorbalance=rs=-.03:gs=.02:bs=0:rh=.02:bh=-.03';GD='eq=contrast=1.05:brightness=-.17:saturation=.7,colorbalance=gs=.02'
GN='eq=contrast=1.05:brightness=-.2:saturation=.8'
# name, source, from, to, seconds, crop centre, grade   (from > to = plays backwards)
S=[('rip',R,6.9,9.3,2.0,.51,G),('throw',R,27.9,28.55,.8,.51,G),('hold',R,28.55,28.55,.45,.51,G),('rthrow',R,28.55,27.9,.5,.51,G),('rrip',R,9.3,6.9,1.2,.51,G),
('key',K,3.6,5.9,2.4,.6,G),('rkey',K,5.9,3.5,1.5,.6,G),('title',E,.3,2.3,2.6,.45,G),('env',E,2.3,4.9,2.7,.45,G),('bund',B,.2,2.8,2.6,.5,GD),('cel',C,9.2,11.2,2.0,.5,G),
('n500',N,3.2,18,2.4,.45,GN),('car',D,2,3.8,1.8,.6,G),('on',L,5,6.2,1.3,.86,G),('off',L,6.2,6.2,1.3,.86,G),('closed',X,.1,1.8,1.7,.5,G),('tie',R,31.2,33.8,2.5,.51,G),
('sum1',O,2,4.3,2.3,.5,GD),('sum2',O,4.3,6.6,2.3,.5,GD),('tie2',R,36.4,38.4,1.9,.51,G),('rn500',N,18,3.2,2.4,.45,GN),('renv',E,4.9,2.3,2.8,.45,G),
('ph1',H,1.6,3.7,2.1,.6,G),('ph2',H,6.2,8.4,2.2,.6,G),('end1',R,29.0,27.95,1.5,.51,G),('end2',R,9.3,6.9,2.6,.51,G)]
t=0;cuts=[]
for s in S: n=round(s[4]*30);cuts.append((s[0],t/30,n/30));t+=n
json.dump(dict(cuts=cuts,total=t/30),open('m.json','w'));open('l.txt','w').write('\n'.join(f"file 'p/{s[0]}.mp4'" for s in S))
def mk(s):
    n,f,a,b,d,c,g=s;N_=round(d*30);lo,hi=min(a,b),max(a,b);sp=(hi-lo)/d
    crop=f"crop=ih*9/16:ih:(iw-ow)*{c}:0,scale=1080:1920:flags=lanczos"
    if a==b: vf=f"{crop},{g},trim=end_frame=1,loop={N_}:1:0"
    else: vf=f"{crop},{'reverse,' if a>b else ''}setpts=(PTS-STARTPTS)/{sp:.5f},{g}"
    if n=='off': vf+=",eq=brightness='-.06-.34*gte(t,.12)+.35*between(t,.2,.26)':eval=frame,colorchannelmixer=rr='.55':gg=.55:bb=.55"
    vf+=f",unsharp=5:5:.35,fps=30,tpad=stop_mode=clone:stop_duration=1,trim=end_frame={N_},setpts=N/30/TB,setsar=1,format=yuv420p"
    r=subprocess.run(['ffmpeg','-v','error','-y','-threads','2','-ss',str(lo),*([] if a==b else ['-t',str(hi-lo+.04)]),'-i',f'src/{f}.mov','-vf',vf,'-an','-c:v','libx264','-crf','14','-preset','veryfast',f'p/{n}.mp4'],capture_output=True,text=True)
    return n,r.returncode,r.stderr[-200:]
w=[s for s in S if len(sys.argv)<2 or s[0] in sys.argv[1:]]
with T(2) as x:
    for r in x.map(mk,w): print(*r,flush=True)
print(t/30)
