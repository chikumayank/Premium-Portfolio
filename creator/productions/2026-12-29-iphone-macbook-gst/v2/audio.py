"""Original 120 BPM track + effects cut to the shots. Usage: python3 audio.py out.mp4   (needs numpy, ffmpeg)"""
import json,os,sys,subprocess,wave,numpy as np
H=os.path.dirname(os.path.abspath(__file__));B=os.environ.get('BUILD',H+'/build');SR=48000;m=json.load(open(B+'/meta.json'));N=int(m['total']*SR)
rg=np.random.default_rng(3);st={s['id']:s['start'] for s in m['shots']};X=lambda d:np.arange(int(d*SR))/SR
def lp(x,k): return np.convolve(x,np.ones(k)/k,'same')
def hpn(d): n=rg.standard_normal(int(d*SR));return n-lp(n,14)
def put(b,at,y,g=1,p=0):
    a=int(at*SR);w=min(len(y),N-a)
    if w>0 and a>=0: b[a:a+w,0]+=y[:w]*g*(1-max(0,p));b[a:a+w,1]+=y[:w]*g*(1+min(0,p))
x=X(.42);kick=np.sin(2*np.pi*(46*x+130*(1-np.exp(-38*x))/38))*np.exp(-7.5*x);kick[:90]+=.3*np.linspace(1,0,90)
x=X(.22);clap=lp(hpn(.22),2)*(np.exp(-22*x)+.6*np.exp(-300*abs(x-.012)))*.6
x=X(.06);hat=hpn(.06)*np.exp(-75*x)*.35;x=X(.2);oh=hpn(.2)*np.exp(-18*x)*.25
D=np.zeros((N,2));Mu=np.zeros((N,2));F=np.zeros((N,2));tot=m['total'];t=np.arange(N)/SR
# arrangement: sparse hook, drop on the slice, stripped for the law, drums back for the catches
def lev(b):
    if b<st['total']:return 0
    if b<st['slice']+.99:return 1
    if b<st['rate']:return 3
    if b<st['math']:return 2
    if b<st['itc']:return 3
    if b<st['itc']+4.5:return 1
    if b<st['end']+2:return 3
    return 0
duck=np.ones(N);b=0.
while b<tot:
    L=lev(b);i=int(round(b*4))
    if i%2==0 and L>=2: put(D,b,kick,.85);a=int(b*SR);w=min(N-a,int(.3*SR));duck[a:a+w]=np.minimum(duck[a:a+w],np.linspace(.25,1,int(.3*SR))[:w])
    elif i%8==0 and L==1: put(D,b,kick,.55)
    if L==3 and i%4==2: put(D,b,clap,.42)
    if L>=2: put(D,b,hat,.5 if i%2 else .25,.3 if i%2 else -.3)
    if L==3 and i%4==1: put(D,b,oh,.35,-.2)
    b=round(b+.25,3)
roots=[55,55,43.65,49];ch=[[220,261.6,329.6,392],[220,261.6,329.6,493.9],[174.6,220,261.6,329.6],[196,246.9,293.7,440]]
for k in range(int(tot/4)+1):
    a=k*4.;f=roots[k%4];y=X(4.6);e=np.minimum(1,y/.4)*np.minimum(1,(4.6-y)/.7)
    for j,c in enumerate(ch[k%4]):
        for p,d in((-.5,.997),(.5,1.003)): put(Mu,a,.045*e*sum(np.sin(2*np.pi*c*d*n*y+j)/n**1.7 for n in(1,2,3,4)),1,p)
    for j in range(16):
        q=a+j*.25;L=lev(q) if q<tot else 0
        if L>=2 and j%4!=0: y2=X(.24);put(Mu,q,.30*np.tanh(1.8*np.sin(2*np.pi*f*y2)+.5*np.sin(4*np.pi*f*y2))*np.exp(-6*y2)*np.minimum(1,y2/.004))
        if L>=2 and j%16 in(0,3,6,8,11,14): y2=X(.5);c=ch[k%4][(j*3)%4]*2;put(Mu,q,.07*np.sin(2*np.pi*c*y2+1.4*np.sin(4*np.pi*c*y2)*np.exp(-14*y2))*np.exp(-8*y2),1,.5 if j%2 else -.5)
def rise(d): y=X(d);return (.16*hpn(d)+.10*np.sin(2*np.pi*(160*y+240*y**2/d)))*(y/d)**2.2
def wh(d=.45): y=X(d);return .34*lp(rg.standard_normal(len(y)),5)*np.sin(np.pi*(y/d)**.7)**2
y=X(1.6);boom=.9*np.sin(2*np.pi*(38*y+60*(1-np.exp(-16*y))/16))*np.exp(-3*y)+.18*rg.standard_normal(len(y))*np.exp(-30*y)
y=X(.35);cut=.5*hpn(.35)*np.exp(-26*y)+.25*np.sin(2*np.pi*(2600*y-2500*y*y))*np.exp(-20*y)
y=X(.12);tk=.25*np.sin(2*np.pi*1900*y)*np.exp(-70*y);y=X(1.1);bell=.2*sum(np.sin(2*np.pi*q*y)*a for q,a in((880,1),(1318.5,.7),(1760,.4)))*np.exp(-4.5*y)
y=X(.4);mk=.12*hpn(.4)*np.sin(np.pi*y/.4);y=X(.3);nope=.35*np.sign(np.sin(2*np.pi*92*y))*np.exp(-9*y)
for s,v in st.items():
    if v: put(F,v-.22,wh(),.8)
c=lambda s,a,z,g=1: put(F,st[s]+a,z,g)
put(F,0,boom,.5);put(F,.9,rise(1.6));c('total',0,boom,.8);[c('total',.1+i*.08,tk,.7) for i in range(9)]
put(F,st['slice']-.55,rise(1.4),.9);c('slice',.76,cut,1.1);c('slice',1.0,boom,1);c('phone',1.9,mk);c('phone',2.2,boom,.55);c('mac',2.6,mk);c('mac',2.8,boom,.55)
c('rate',1.5,mk);c('rate',1.9,mk);c('rate',3.6,boom,.4);c('rate',4.05,boom,.4);c('rate',4.5,boom,.9);[c('math',a+i*.07,tk,.6) for a in(1.4,3.9) for i in range(9)];c('math',1.4,cut,.6);c('math',4.2,cut,.6)
c('itc',2,wh());[c('itc',2.7+i*.28,mk) for i in range(3)];c('itc',5.2,wh(.5));c('itc',6.05,bell,1.2);c('itc',6.0,boom,.6);c('c1',.7,nope);c('c1',2.5,cut);c('c2',2,nope);c('c3',1.1,mk);c('c3',1.9,mk);c('c3',3.2,nope,.8);c('c3',3.6,nope,.8);c('end',2.0,boom,.7);c('end',2.5,bell)
fade=np.minimum(1,(tot-t)/1.6).clip(0)[:,None];out=(D*.8+Mu*duck[:,None]*1.0)*fade+F*.75
v=os.path.join(H,'audio/voice.wav')
if os.path.exists(v):
    raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',v,'-af','loudnorm=I=-16','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)[:N];raw=np.pad(raw,(0,N-len(raw)));env=lp(np.abs(raw),7200);out=out*(.5-.32*np.clip(env/.03,0,1))[:,None]+raw[:,None]
out=np.tanh(out*.9);w=wave.open(B+'/mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32000).astype('<i2').tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i',B+'/picture.mp4','-i',B+'/mix.wav','-c:v','copy','-af','loudnorm=I=-14:TP=-2.5:LRA=9,alimiter=limit=0.8:level=0','-ar','48000','-c:a','aac','-b:a','224k','-movflags','+faststart','-shortest',sys.argv[1]],check=True)
