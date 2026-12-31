# words lie on the table: hands and the envelope pass over them
import subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
W,Hh=1080,1920;F='/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
def layer(rows):
    im=Image.new('L',(W,Hh),0);d=ImageDraw.Draw(im)
    for y,s,t in rows:
        f=ImageFont.truetype(F,s);w=d.textlength(t,font=f);d.text(((W-w)/2,y),t,font=f,fill=255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.8)),np.float32)/255
A=layer([(760,190,'GP'),(930,164,'CLAWBACK'),(1105,120,'PROVISION')])
def rd(n):
    b=subprocess.run(['ffmpeg','-v','error','-i',f'p/{n}.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout;return np.frombuffer(b,np.uint8).reshape(-1,Hh,W,3)
def bl(m,r): return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
def go(n,clean,fade):
    v=rd(n);o=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{Hh}','-r','30','-i','-','-c:v','libx264','-crf','14','-preset','veryfast','-pix_fmt','yuv420p',f'p/{n}_t.mp4'],stdin=subprocess.PIPE)
    lum=clean.mean(2)
    for i,f in enumerate(v):
        x=f.astype(np.float32);df=np.abs(x-clean).max(2);fg=bl((bl((bl((df>13).astype(np.float32),14)>.38).astype(np.float32),8)>.5).astype(np.float32),2.5)
        a=A*(1-fg)*np.clip((i/30-.35)/.45,0,1) if fade else A*(1-fg)
        ink=np.array([236,228,206],np.float32)*(.62+.38*np.clip(lum/90,0,1))[...,None]
        o.stdin.write(np.clip(x*(1-a[...,None]*.94)+ink*a[...,None]*.94,0,255).astype(np.uint8).tobytes())
    o.stdin.close();o.wait();print(n,len(v))
c=rd('title')[8:14].astype(np.float32).mean(0)
from concurrent.futures import ThreadPoolExecutor as T
with T(3) as x:list(x.map(lambda q:go(*q),[('title',c,1),('env',c,0),('renv',c,0)]))
