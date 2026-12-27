"""Satellite globe frames from NASA Blue Marble. Camera values match EARTH() in src/V7.tsx.
usage: v7_earth.py blue-marble.jpg topology.png PART PARTS"""
import cv2,numpy as np,sys
T=cv2.imread(sys.argv[1]).astype(np.float32)/255;H=cv2.resize(cv2.imread(sys.argv[2],0),(T.shape[1],T.shape[0])).astype(np.float32)/255
gx=cv2.Sobel(H,cv2.CV_32F,1,0);T*=np.clip(1-gx*1.1,.65,1.4)[...,None]
T=np.clip(T,0,1)**.82; g=T.mean(2,keepdims=True);T=np.clip(g+(T-g)*1.08,0,1);T=np.dstack([T,H*0]).astype(np.float32)[...,:3]
T=np.hstack([T,T[:,:8]])
part,parts=int(sys.argv[3]),int(sys.argv[4]);W,HH,N=1080,1920,94
rng=np.random.default_rng(4);st=np.zeros((HH,W),np.float32)
for _ in range(170): st[rng.integers(HH),rng.integers(W)]=rng.uniform(.2,.9)
st=cv2.GaussianBlur(st,(0,0),.8)*2.2
yy,xx=np.mgrid[0:HH,0:W].astype(np.float32)
for n in range(part,N,parts):
    u=np.clip(n/66,0,1);e=u*u*u*(u*(6*u-15)+10)
    lon=-96+175*e;lat=36-15*e+8*np.sin(np.pi*e);R=470+560*e**1.6-60*np.sin(np.pi*e)+n*.5;cy=720.
    x=(xx-540)/R;y=(cy-yy)/R;r2=x*x+y*y;z=np.sqrt(np.clip(1-r2,0,1))
    p=np.radians(lat);la=np.arcsin(np.clip(z*np.sin(p)+y*np.cos(p),-1,1));lo=np.radians(lon)+np.arctan2(x,z*np.cos(p)-y*np.sin(p))
    u_=((np.degrees(lo)+180)%360)/360*4096-.5;v_=(90-np.degrees(la))/180*2048-.5
    c=cv2.remap(T,u_.astype(np.float32),v_.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    c=np.clip(c+.5*(c-cv2.GaussianBlur(c,(0,0),1.6)),0,1)
    sun=np.clip(-.42*x+.38*y+.83*z,0,1);c*=(.12+1.12*sun)[...,None]
    rim=(1-z)**3;atm=np.array([1.,.72,.42],np.float32)
    c=c*(1-.55*rim[...,None])+atm*(rim*.62*(.3+sun))[...,None]
    r=np.sqrt(r2);halo=np.exp(-np.clip(r-1,0,9)*17)*.5*np.clip(.55-.5*x+.4*y,0.1,1.3)
    bg=np.array([.045,.025,.02],np.float32)+st[...,None]+atm*halo[...,None]
    m=np.clip((1-r)*R+.5,0,1)[...,None];o=np.clip(c*m+bg*(1-m),0,1)
    cv2.imwrite(f'public/v7/earth/{n:03d}.jpg',(o*255+rng.uniform(-.5,.5,o.shape)).clip(0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,93])
