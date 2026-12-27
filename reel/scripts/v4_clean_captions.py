# remove the baked-in caption glyphs (white text + dark outline) from the clothing/neck band only
import cv2,numpy as np,sys,subprocess
a,b,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
src='public/cut.mp4'
c=cv2.VideoCapture(src);c.set(1,a)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-crf','10','-preset','veryfast','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
Y0,Y1=1560,1775;K=cv2.getStructuringElement(2,(23,23))
prev=None
for n in range(a,b):
    ok,f=c.read()
    if not ok: break
    r=f[Y0:Y1]; s=cv2.resize(r,None,fx=.5,fy=.5,interpolation=3)
    mn=r.min(2).astype(int);mx=r.max(2).astype(int)
    m=((mn>165)&(mx-mn<45)).astype(np.uint8); m[:22]=0
    if m.sum()>800:
        m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2),np.uint8));m=cv2.dilate(m,K)
        ms=cv2.resize(m,(s.shape[1],s.shape[0]),interpolation=0)
        q=cv2.inpaint(s,ms,7,cv2.INPAINT_TELEA);q=cv2.GaussianBlur(q,(0,0),2.2)
        q=cv2.resize(q,(r.shape[1],r.shape[0]),interpolation=2).astype(np.float32)
        q+=np.random.default_rng(n).normal(0,2.2,q.shape[:2])[...,None]
        w=cv2.GaussianBlur(m.astype(np.float32),(0,0),4)[...,None]
        w=np.clip(w*1.6,0,1)
        f[Y0:Y1]=np.clip(r*(1-w)+q*w,0,255).astype(np.uint8)
    p.stdin.write(f.tobytes())
p.stdin.close();p.wait()
