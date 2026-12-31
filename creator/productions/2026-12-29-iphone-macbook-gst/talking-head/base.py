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
def face(b):
    m,hz,lo,hh=matte(b);fb=b.astype(np.float32)
    s=cv2.resize(b,(135,240),interpolation=cv2.INTER_AREA).astype(np.float32);ms=1-cv2.dilate(cv2.resize(m,(135,240)),np.ones((5,5)))
    n=cv2.GaussianBlur(s*ms[...,None],(0,0),4.2);d=cv2.GaussianBlur(ms,(0,0),4.2);n2=cv2.GaussianBlur(s*ms[...,None],(0,0),22);d2=cv2.GaussianBlur(ms,(0,0),22)
    k=np.clip(d/.15,0,1)[...,None];bg=k*n/(d[...,None]+1e-3)+(1-k)*n2/(d2[...,None]+1e-3);bg=cv2.resize(bg,(W_,H),interpolation=cv2.INTER_CUBIC)
    # keep only real strands around the hair: a pixel as bright as the wall is wall
    # hair: one clean soft outline instead of loose strands, gaps inside filled from the hair around them
    L=fb.mean(2);Lb=bg.mean(2);sk=np.clip((fb[...,2]-fb[...,0]-22)/22,0,1)
    out=np.clip((cv2.resize(cv2.GaussianBlur(cv2.resize(lo,(270,480)),(0,0),4.5),(W_,H),interpolation=cv2.INTER_CUBIC)-HT)/.30,0,1);out=out*out*(3-2*out)
    zone=cv2.resize(cv2.GaussianBlur(cv2.dilate(cv2.resize(hh,(270,480)),np.ones((13,13))),(0,0),5),(W_,H));zone=np.clip(zone*1.5-.1,0,1)*(1-sk)
    er=cv2.erode(b,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19)));er=cv2.GaussianBlur(er,(0,0),3.5).astype(np.float32);er=er*.9+4
    fine=fb-cv2.GaussianBlur(fb,(0,0),5);hairfill=er+np.clip(fine,-26,14)*.8
    gap=np.clip((L-58)/42,0,1)*zone
    fb=fb*(1-gap[...,None])+np.clip(hairfill,8,96)*gap[...,None]
    m=m*(1-zone)+np.maximum(out,m*0)*zone
    gr=fb.mean(2,keepdims=True);dz=(zone*np.clip((120-fb.mean(2))/40,0,1))[...,None];fb=fb*(1-dz*.8)+gr*np.array([1.0,.98,1.02],np.float32)*dz*.8
    bg=bg*np.array([.50,.50,.56],np.float32)          # room, dimmer and a little warmer
    # person: lift, warm, take the green out of the shadows
    p=fb/255;p=np.clip(p,0,1)**.93;p=p*np.array([.955,.975,1.035],np.float32);p=np.clip(p+(p-.5)*.10*(1-np.abs(2*p-1)),0,1);g=p.mean(2,keepdims=True);red=np.clip((p[...,2:]-p[...,1:2]-.34)*4,0,1);p=g+(p-g)*(1.04-.14*red)
    return p*255,bg,m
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
        pr,bg,m=face(b);u=(fr-q)/30
        z=(1.05 if i%2==0 else 1.17)+.018*u
        for s,e,_ in TX:
            if s<=t<e:z=1.02+.02*(t-s)
        if 326==c and 30.4<a<31:z=1.28+.05*u
        cy=1000;dy=0
        pr=warp(pr,z,520,cy,dy);m=warp(m,z,520,cy,dy);bg=warp(bg,1+(z-1)*.5,540,960)
        for s,e,r in TX:
            if s-.001<=t<e:
                q_=min(1,(t-s)/.16);k=1-(1-q_)**3;rr=warp(r,1.10-.10*k+.012*(t-s),540,480) if k<1 or 1 else r
                al=rr[...,3:]/255*k*min(1,(e-t)/.08);bg=bg*(1-al)+rr[...,:3]*al
        x=bg*(1-m[...,None])+pr*m[...,None]
    W.stdin.write(np.clip(x*VG,0,255).astype(np.uint8).tobytes())
W.stdin.close();W.wait();print('done',out)
