"""usage: cut.py PART PARTS -> fg/####.webp for output frames (30 fps, pauses removed)"""
import cv2,numpy as np,mediapipe as mp,sys,subprocess,json,os
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as Vn
U=os.environ['CLIPS']+'/'  # folder with the two recordings
SEG=json.load(open('seg.json'));part,parts=int(sys.argv[1]),int(sys.argv[2]);os.makedirs('fg',exist_ok=True)
s=Vn.ImageSegmenter.create_from_options(Vn.ImageSegmenterOptions(base_options=P.BaseOptions(model_asset_path='mc.tflite'),output_confidence_masks=True))
def gf(I,p,r,eps):
    b=lambda x:cv2.blur(x,(r,r));mi=b(I);m=b(p);A=(b(I*p)-mi*m)/(b(I*I)-mi*mi+eps);return b(A)*I+b(m-A*mi)
sm=lambda x,l,h:np.clip((x-l)/(h-l),0,1)
wb=np.array(json.load(open('wb.json')),np.float32)
n=0;last=None
for f,a,k in SEG:
    if f=='A': W,H,src=720,1280,U+'50da9ba0-1000517218.mp4'
    else: W,H,src=1080,1920,U+'14e1b5ae-1000517219.mp4'
    q=subprocess.Popen(['ffmpeg','-v','error','-ss',f'{a:.4f}','-i',src,'-vf','fps=30'+(',hqdn3d=1.2:1:3:3' if f=='A' else ''),'-frames:v',str(k),'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE);last=None
    for j in range(k):
        r=q.stdout.read(W*H*3)
        if len(r)<W*H*3: r=prev
        prev=r;n+=1
        if (n//40)%parts!=part: last=None; continue
        i=np.frombuffer(r,np.uint8).reshape(H,W,3);t=s.segment(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(i,cv2.COLOR_BGR2RGB)))
        m=[np.squeeze(x.numpy_view()) for x in t.confidence_masks];up=lambda x:cv2.resize(x,(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
        al=up(1-m[0]);hair=up(m[1])
        G=i.astype(np.float32)/255;g=cv2.cvtColor(G,cv2.COLOR_BGR2GRAY);R=17 if W==720 else 25
        al=sm(gf(g,al,R,1e-4),.38,.88)
        if last is not None and last.shape==al.shape: al=np.where(np.abs(al-last)<.25,.65*al+.35*last,al)
        last=al
        # wood showing between curls: thin it out and pull it to hair darkness
        hz=cv2.GaussianBlur(sm(cv2.dilate(hair,np.ones((9,9),np.uint8)),.15,.6),(0,0),3);edge=1-cv2.GaussianBlur(cv2.erode(al,np.ones((R+6,R+6),np.uint8)),(0,0),4)
        wood=hz*edge*sm(g,.24,.42);al=al*(1-.8*wood);
        F=np.clip(G*wb,0,1);F*=(1-.45*wood)[...,None]
        L,A,B=cv2.split(cv2.cvtColor(F,cv2.COLOR_BGR2LAB));sk=sm(A,5,9)*sm(L,25,38)*(1-sm(A,26,34));sk=cv2.GaussianBlur(sk,(0,0),3)
        A=A-sk*.18*np.clip(A-10,0,30);B=B-sk*.15*np.clip(B-14,0,40);L=np.clip(50+(L-50)*1.05+1.5,0,100)
        o=np.clip(cv2.cvtColor(cv2.merge([L,A,B]),cv2.COLOR_LAB2BGR),0,1)
        if W==720: o=cv2.resize(o,(1080,1920),interpolation=cv2.INTER_LANCZOS4);al=cv2.resize(al,(1080,1920),interpolation=cv2.INTER_CUBIC)
        o=np.clip(o+.5*(o-cv2.GaussianBlur(o,(0,0),1.8)),0,1)
        cv2.imwrite(f'fg/{n:04d}.webp',np.dstack([o*255,np.clip(al,0,1)*255]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
