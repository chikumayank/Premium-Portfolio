"""V6 speaker frames, taken straight from the original take at its native 720p.
Colour only: pulls excess red/yellow out of the skin, leaves lips, features and movement alone.
usage: v6_media.py MATTE.mp4 PART PARTS"""
import cv2,numpy as np,subprocess,sys
matte,part,parts=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);W,H=720,1280;N=460
f=("[0:v]split=4"+''.join(f'[s{i}]' for i in range(4))+';'+''.join(f'[s{i}]trim={a}:{a+n/30},setpts=PTS-STARTPTS,fps=30[v{i}];' for i,(a,n) in enumerate([(.25,202),(8.40,192),(14.95,42),(17.28,40)]))+'[v0][v1][v2][v3]concat=n=4:v=1,hqdn3d=1.5:1.5:4:4,scale=720:1280[o]')
rd=lambda c,k:subprocess.Popen(c,stdout=subprocess.PIPE)
a=rd(['ffmpeg','-v','error','-i','input/take.mp4','-filter_complex',f,'-map','[o]','-frames:v',str(N),'-f','rawvideo','-pix_fmt','bgr24','-'],0)
b=rd(['ffmpeg','-v','error','-i',matte,'-frames:v',str(N),'-vf','scale=720:1280','-f','rawvideo','-pix_fmt','gray','-'],0)
sm=lambda x,l,h:np.clip((x-l)/(h-l),0,1)
for n in range(N):
    r,m=a.stdout.read(W*H*3),b.stdout.read(W*H)
    if len(r)<W*H*3: break
    if n%parts!=part: continue
    i=np.frombuffer(r,np.uint8).reshape(H,W,3);m=np.frombuffer(m,np.uint8).reshape(H,W).astype(np.float32)
    L,A,B=cv2.split(cv2.cvtColor(i.astype(np.float32)/255,cv2.COLOR_BGR2LAB))
    al=np.clip((m-64)/165,0,1)
    w=sm(A,3,7)*(1-sm(A,25,32))*(1-sm(B,30,42))*sm(L,18,32)*al
    w=cv2.GaussianBlur(w,(0,0),4)
    A=A*(1-w)+w*(7.5+(A-7.5)*.5); B=B*(1-w)+w*(9.5+(B-9.5)*.55)
    L=np.clip(L+5*w*(1-sm(L,72,92)),0,100)
    core=cv2.GaussianBlur(cv2.erode(al,np.ones((23,23),np.uint8)),(0,0),3); chroma=np.hypot(A,B)
    al=al*(1-(1-core)*sm(L,48,72)*(1-sm(chroma,9,14))*(np.arange(H)[:,None]<720))  # drop ceiling light caught in the hair edge
    o=cv2.cvtColor(cv2.merge([L,A,B]),cv2.COLOR_LAB2BGR);o=np.clip(o,0,1)
    o=np.clip(o+.45*(o-cv2.GaussianBlur(o,(0,0),1.4)),0,1)
    cv2.imwrite(f'public/v6/fg/{n+1:04d}.webp',np.dstack([(o*255).astype(np.uint8),(al*255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,93])
    g=cv2.cvtColor(cv2.GaussianBlur(i,(0,0),2.2),cv2.COLOR_BGR2LAB).astype(np.float32);g[...,0]*=.74;g[...,1:]=128+(g[...,1:]-128)*.35
    cv2.imwrite(f'public/v6/fg/r{n+1:04d}.jpg',cv2.cvtColor(np.clip(g,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR),[cv2.IMWRITE_JPEG_QUALITY,88])
