import sys,cv2,numpy as np,torch
torch.set_num_threads(4)
from ultralytics.models.sam import SAM2VideoPredictor
n=int(sys.argv[1]);B={1:[160,50,590,529],2:[145,65,585,529],3:[130,70,690,529],4:[285,55,719,529]}[n]
P={1:([[340,170],[350,380],[170,170]],[1,1,0]),2:([[340,170],[350,380],[200,150]],[1,1,0]),3:([[340,170],[350,380],[170,200]],[1,1,0]),4:([[450,180],[470,400],[240,120]],[1,1,0])}[n]
p=SAM2VideoPredictor(overrides=dict(conf=.25,task='segment',mode='predict',imgsz=512,model='v2/sam2.1_t.pt',verbose=False,save=False))
for i,r in enumerate(p(source=f'v2/c{n}.mp4',points=[P[0]],labels=[P[1]],stream=True)):
  f=r.orig_img;m=(r.masks.data[0].cpu().numpy()>0).astype('f4');m=cv2.resize(m,(720,530));b=(m>.5).astype('u1');b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,np.ones((9,9),'u1'));k,l,st,_=cv2.connectedComponentsWithStats(b);b=(l==1+st[1:,4].argmax()).astype('u1') if k>1 else b;cs,_=cv2.findContours(b,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);b[:]=0;cv2.drawContours(b,cs,-1,1,-1);m=b.astype('f4')
  F=1.5;f=cv2.resize(f,None,fx=F,fy=F,interpolation=cv2.INTER_LANCZOS4);m=cv2.resize(m,(f.shape[1],f.shape[0]),interpolation=cv2.INTER_CUBIC)
  m=cv2.erode(m,np.ones((3,3)));m=np.clip((cv2.GaussianBlur(m,(0,0),2.2)-.25)/.6,0,1)
  bl=cv2.GaussianBlur(f,(0,0),1.6);f=cv2.addWeighted(f,1.45,bl,-.45,0)
  cv2.imwrite(f'v2/cut/{n}-{i+1:03d}.webp',np.dstack([f,(m*255).astype('u1')]),[cv2.IMWRITE_WEBP_QUALITY,92])
  import time;print(i,round(time.time()%1000,1),flush=True)
