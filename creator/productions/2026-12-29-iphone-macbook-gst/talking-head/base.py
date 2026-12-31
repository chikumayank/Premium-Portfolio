import cv2,numpy as np,subprocess,sys,mediapipe as mp
from PIL import Image,ImageDraw,ImageFont
from mediapipe.tasks import python as MP
from mediapipe.tasks.python import vision as V
from shots import *
W_,H=1080,1920;cv2.setNumThreads(1)
f0,f1,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
sg=V.ImageSegmenter.create_from_options(V.ImageSegmenterOptions(base_options=MP.BaseOptions(model_asset_path='selfie_multiclass_256x256.tflite'),running_mode=V.RunningMode.IMAGE,output_confidence_masks=True))
B=lambda x,k:cv2.blur(x,(k,k))
prev=None;HT=.52
def matte(b):
    global prev
    sq=cv2.resize(b[330:],(540,795),interpolation=cv2.INTER_AREA);r=sg.segment(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(sq,cv2.COLOR_BGR2RGB).copy())).confidence_masks
    bg=np.squeeze(r[0].numpy_view());hr=np.squeeze(r[1].numpy_view());m=np.zeros((960,540),np.float32);m[165:]=1-bg;h=np.zeros((960,540),np.float32);h[165:]=hr
    if prev is not None and np.abs(prev-m).mean()<.03:m=.7*m+.3*prev
    prev=m.copy();g=cv2.cvtColor(cv2.resize(b,(540,960),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY).astype(np.float32)/255
    mi,mp_=B(g,21),B(m,21);a=(B(g*m,21)-mi*mp_)/(B(g*g,21)-mi*mi+1e-3);c=mp_-a*mi
    m2=np.clip((cv2.resize(B(a,21),(W_,H))*(cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(np.float32)/255)+cv2.resize(B(c,21),(W_,H))-.12)/.76,0,1)
    return m2,cv2.resize(cv2.dilate(h,np.ones((31,31))),(W_,H)),cv2.resize(m,(W_,H),interpolation=cv2.INTER_CUBIC),cv2.resize(h,(W_,H))
dp=None
def face(b):
    # hair and face stay exactly as filmed. Only the wall away from the head is blurred and dimmed, with a wide soft falloff.
    global dp
    m,hz,lo,hh=matte(b);fb=b.astype(np.float32)
    s=cv2.resize(b,(135,240),interpolation=cv2.INTER_AREA).astype(np.float32);sm=cv2.resize(np.maximum(m,lo),(135,240),interpolation=cv2.INTER_AREA);w=1-cv2.dilate(sm,np.ones((9,9)))
    n=cv2.GaussianBlur(s*w[...,None],(0,0),3.4);d=cv2.GaussianBlur(w,(0,0),3.4);n2=cv2.GaussianBlur(s*w[...,None],(0,0),20);d2=cv2.GaussianBlur(w,(0,0),20);k=np.clip(d/.2,0,1)[...,None]
    bg=cv2.resize(k*n/(d[...,None]+1e-3)+(1-k)*n2/(d2[...,None]+1e-3),(W_,H),interpolation=cv2.INTER_CUBIC)
    near=cv2.GaussianBlur(cv2.dilate(sm,np.ones((11,11))),(0,0),3.5);far=cv2.GaussianBlur(cv2.dilate(sm,np.ones((7,7))),(0,0),13)
    if dp is not None and np.abs(dp[1]-far).mean()<.05:near=.45*near+.55*dp[0];far=.25*far+.75*dp[1]
    dp=(near,far)
    keep=np.clip(cv2.resize(near,(W_,H),interpolation=cv2.INTER_CUBIC)*1.25,0,1)[...,None];x=fb*keep+bg*(1-keep)
    p=np.clip(x/255,0,1);p=p*np.array([.965,.975,1.025],np.float32);p=np.clip(p+(p-.5)*.10*(1-np.abs(2*p-1)),0,1);g=p.mean(2,keepdims=True);red=np.clip((p[...,2:]-p[...,1:2]-.34)*4,0,1);p=g+(p-g)*(1.04-.14*red)
    f=np.clip(cv2.resize(far,(W_,H),interpolation=cv2.INTER_CUBIC),0,1);f=(.50+.50*np.clip(f*1.15,0,1)**.8)[...,None]
    L=fb.mean(2);st=np.clip((bg.mean(2)-L-6)/60,0,1);sk=np.clip((fb[...,2]-fb[...,0]-20)/20,0,1);occ=np.where(hz>.05,np.minimum(m,np.maximum(st,sk)),m)
    return p*255*f,occ
F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Black.otf',s)
def words(rows):
    im=Image.new('RGBA',(W_,H),(0,0,0,0));d=ImageDraw.Draw(im)
    for t,s,y,c in rows:
        f=F(s)
        while d.textlength(t,font=f)>1010:s-=4;f=F(s)
        d.text(((W_-d.textlength(t,font=f))/2,y),t,font=f,fill=(c[2],c[1],c[0],255))
    return np.asarray(im).astype(np.float32)
TX=[(a,b,words(r)) for a,b,r in BACK]
def warp(x,z,cx,cy,dy=0): 
    M=np.float32([[z,0,cx-z*cx],[0,z,cy-z*cy+dy]]);return cv2.warpAffine(x,M,(W_,H),flags=cv2.INTER_LANCZOS4 if x.ndim==3 and x.shape[2]==3 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
class Src:
    def __init__(s,p):s.c=cv2.VideoCapture(p);s.i=-1;s.f=None;s.n=int(s.c.get(7));s.r=s.c.get(5)
    def at(s,k):
        k=max(0,min(k,s.n-1))
        if k<s.i or k>s.i+90:s.c.set(1,k);s.i=k-1
        while s.i<k:
            ok,f=s.c.read()
            if not ok:break
            s.f=f;s.i+=1
        return s.f
SR={};src=lambda p:SR.setdefault(p,Src(p))
PO=None
def product(t):
    for s,e,f,a,sp,ln in CUT:
        if s<=t<e:
            sp_=sp or ln/(e-s);u=a+(t-s)*sp_
            if 'open1' in f:
                for n in('open1','open2','open3','open4'):
                    S=src(P+n+'.mp4');L=S.n/S.r
                    if u<L or n=='open4':return S.at(int(u*S.r)),t-s,e-s
                    u-=L
            S=src(f);return S.at(int(u*S.r)),t-s,e-s
W=subprocess.Popen(['ffmpeg','-v','error','-y','-threads','1','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W_}x{H}','-r','30','-i','-','-c:v','libx264','-crf','13','-preset','veryfast','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
vx,vy=np.meshgrid(np.linspace(-1,1,W_),np.linspace(-1,1,H));VG=(1-.30*np.clip((vx**2*.7+vy**2*.8)-.35,0,1))[...,None].astype(np.float32)
for fr in range(f0,f1):
    t=fr/FPS;p=product(t)
    if p:
        x,u,L=p;x=x.astype(np.float32);z=1.0+.035*u/max(L,.1)+.05*np.exp(-u*16)
        x=warp(x,z,540,960)
    else:
        i=[k for k,(c,a,q,n) in enumerate(OUT) if q<=fr<q+n][0];c,a,q,n=OUT[i];b=src(f'c{c}.mp4').at(round(a*30)+fr-q)
        pr,m=face(b);u=(fr-q)/30
        z=(1.05 if i%2==0 else 1.17)+.018*u
        for s,e,_ in TX:
            if s<=t<e:z=1.02+.02*(t-s)
        if 326==c and 30.4<a<31:z=1.06+.03*u
        cy=1000;dy=0
        x=warp(pr,z,520,cy,dy)
        for s,e,r in TX:
            if s-.001<=t<e:
                mm=np.clip(warp(m,z,520,cy,dy),0,1);q_=min(1,(t-s)/.16);k=1-(1-q_)**3;rr=warp(r,1.10-.10*k+.012*(t-s),540,480)
                al=rr[...,3:]/255*k*min(1,(e-t)/.08)*(1-mm[...,None]);x=x*(1-al)+rr[...,:3]*al
    W.stdin.write(np.clip(x*VG,0,255).astype(np.uint8).tobytes())
W.stdin.close();W.wait();print('done',out)
