"""Background behind the speaker: the Earth at night, turning from America to India over the whole reel.
usage: final_earth_bg.py night.jpg day.jpg OUTDIR FRAMES PART PARTS"""
import cv2,numpy as np,sys
Nt=cv2.imread(sys.argv[1]).astype(np.float32)/255;D=cv2.imread(sys.argv[2]).astype(np.float32)/255
out,N,part,parts=sys.argv[3],int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6]);W,H=720,1280
li=np.clip(Nt.max(2,keepdims=True)-.16,0,1)*1.9;glow=cv2.GaussianBlur(li,(0,0),5)[...,None]
city=(li+glow*.9)*np.array([.36,.72,1.],np.float32);land=D**1.1*np.array([.62,.36,.22],np.float32)*.85+np.array([.035,.012,.004],np.float32)
T=np.clip(city+land,0,1.5).astype(np.float32)
rng=np.random.default_rng(7);st=np.zeros((H,W),np.float32)
for _ in range(150): st[rng.integers(H),rng.integers(W)]=rng.uniform(.2,1)
st=cv2.GaussianBlur(st,(0,0),.7)*1.8
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);R,cx,cy=560.,360.,800.
x=(xx-cx)/R;y=(cy-yy)/R;r=np.sqrt(x*x+y*y);z=np.sqrt(np.clip(1-r*r,0,1));p=np.radians(24);la=np.arcsin(np.clip(z*np.sin(p)+y*np.cos(p),-1,1));dl=np.arctan2(x,z*np.cos(p)-y*np.sin(p))
atm=np.array([1.,.55,.2],np.float32);rim=(1-z)**2.6;lit=np.clip(.55+.75*x+.25*y,.12,1.4)
halo=np.exp(-np.clip(r-1,0,9)*9)*.75*lit;bg=np.array([.05,.022,.012],np.float32)+st[...,None]+atm*halo[...,None]
m=np.clip((1-r)*R+.5,0,1)[...,None];v=((90-np.degrees(la))/180*T.shape[0]-.5).astype(np.float32)
for n in range(part,N,parts):
    lo=np.radians(-100+178*n/2140)+dl;u=(((np.degrees(lo)+180)%360)/360*T.shape[1]-.5).astype(np.float32)
    c=cv2.remap(T,u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP);c=c*(.35+.75*z)[...,None]+atm*(rim*lit*.8)[...,None]
    o=np.clip(c*m+bg*(1-m),0,1);cv2.imwrite(f'{out}/{n+1:04d}.jpg',np.clip(o*255+rng.uniform(-.7,.7,o.shape),0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
