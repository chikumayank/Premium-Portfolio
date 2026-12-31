import subprocess,os,sys
# src, in, out, speed (>1 faster), reverse, vertical zoom, y shift
C=[('iph',165.15,167.35,1.0,0,1,0),('iph',163.95,165.0,1.15,1,1,0),('iph',161.95,163.7,2.4,1,1,0),('iph',159.4,161.5,2.8,1,1,0),('iph',155.4,156.4,.9,1,1,0),
('SL',0,3.25,1,0,1,0),('mba',.08,1.5,1.0,0,1,0),('mba',2.45,3.12,.62,0,1,0),('mba',3.7,4.5,.75,0,1,0),('mba',38.95,40.1,.55,0,1.16,-1)]
os.makedirs('p',exist_ok=True);L=[];t=0
for i,(s,a,b,sp,rv,z,ys) in enumerate(C):
    n=round((b-a)/sp*24);o=f'p/{i}.mp4';tail=f"fps=24,trim=end_frame={n},setsar=1,format=yuv420p"
    if s=='SL':
        if not os.path.exists(f'fr/{n-1:04d}.png') : print('slice not ready')
        inp=['-framerate','24','-i','fr/%04d.png'];vf="scale=1080:1920:flags=lanczos,unsharp=5:5:.4,"+tail
    else:
        h=int(1080/z)//2*2;w=int(h*9/16)//2*2;y='0' if ys<0 else '(ih-oh)/2'
        mi=f"minterpolate=fps={24/1:.0f}:mi_mode=mci:me_mode=bidir," if sp<.8 else ''
        inp=['-ss',str(a),'-t',str(b-a+.05),'-i',s+'.mp4'];vf=f"crop={w}:{h}:(iw-ow)/2:{y},{'reverse,' if rv else ''}setpts=(PTS-STARTPTS)/{sp},{mi}scale=1080:1920:flags=lanczos,unsharp=5:5:.55,"+tail
    subprocess.run(['ffmpeg','-v','error','-y',*inp,'-vf',vf,'-an','-c:v','libx264','-crf','12','-preset','veryfast',o],check=True);L.append((s,t,n/24));t+=n/24
open('p/l.txt','w').write('\n'.join(f"file '{i}.mp4'" for i in range(len(C))));print([(s,round(a,2),round(d,2)) for s,a,d in L],t)
import json;json.dump(dict(cuts=L,total=t),open('p/m.json','w'))
