# Original jagrata-style instrumental (Pahadi colours, keherwa groove). Composition and synthesis: this project.
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
sr=44100;bpm=148;b=60/bpm;rng=np.random.default_rng(7);Sa=277.18
deg={'S':0,'R':2,'G':4,'M':5,'P':7,'D':9,'n':10,'N':11}
def hz(t):
    o=t.count("'")-t.count('.');return Sa*2**((deg[t[0]]+12*o)/12)
bars=64;L=int((bars*4*b+4)*sr);mx=np.zeros((L,2));rev=np.zeros((L,2))
def add(x,t,g=1,pan=0,r=.25):
    i=int(t*sr);n=min(len(x),L-i)
    if n<=0:return
    s=np.stack([x[:n]*np.cos((pan+1)*np.pi/4),x[:n]*np.sin((pan+1)*np.pi/4)],1)*g;mx[i:i+n]+=s;rev[i:i+n]+=s*r
def env(n,a,r):e=np.ones(n);A=int(a*sr);R=min(int(r*sr),n);e[:A]=np.linspace(0,1,A);e[-R:]*=np.linspace(1,0,R)**1.5;return e
def harm(f,d,br=1):
    n=int((d+.06)*sr);t=np.arange(n)/sr;x=np.zeros(n)
    for o,g,de in((1,1,0),(1,.8,.0035),(2,.55,-.002),(.5,.4,.001)):
        ff=f*o*(1+de);ph=rng.random()*6
        for k in range(1,15):
            if ff*k>9000:break
            x+=g*np.sin(2*np.pi*ff*k*t+ph*k)/k**(1.05)*(1.25 if k in(3,4,5) else .8)
    return x*env(n,.025,.07)*(1+.05*np.sin(2*np.pi*5.1*t))*.13*br
def flute(seq,g=1): # [(note,dur)] with meend
    d=sum(x[1] for x in seq);n=int(d*b*sr);f=np.zeros(n);a=np.zeros(n);i=0
    for k,(no,du) in enumerate(seq):
        m=int(du*b*sr);j=min(i+m,n)
        if no!='-':f[i:j]=hz(no);e=np.ones(j-i);A=min(1400,j-i);e[:A]=np.linspace(.25,1,A);R=min(1800,j-i);e[-R:]*=np.linspace(1,.35,R);a[i:j]=e
        elif i:f[i:j]=f[i-1]
        i=j
    lf=np.log(np.maximum(f,60));k=np.exp(-np.arange(3500)/700);k/=k.sum();lf=fftconvolve(np.r_[np.full(3500,lf[0]),lf],k)[3500:3500+n];t=np.arange(n)/sr
    vib=1+.0075*np.sin(2*np.pi*5.4*t)*np.clip(fftconvolve(a,np.ones(6000)/6000)[:n]-.5,0,1)*2;ph=2*np.pi*np.cumsum(np.exp(lf)*2*vib)/sr;nz=sosfilt(butter(2,[1800,6000],'band',fs=sr,output='sos'),rng.standard_normal(n))*.05
    x=(np.sin(ph)+.42*np.sin(2*ph)+.2*np.sin(3*ph)+.08*np.sin(4*ph)+nz)*fftconvolve(a,np.ones(500)/500)[:n];return x*.2*g
def dho(kind,v=1):
    n=int(.5*sr);t=np.arange(n)/sr
    if kind=='g':f=78+62*np.exp(-t*26)+18*np.exp(-((t-.12)/.05)**2);x=np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-t*8.5)*1.15+rng.standard_normal(n)*np.exp(-t*240)*.25
    elif kind=='n':x=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*d) for f,a,d in((392,.7,17),(640,.5,24),(905,.35,30),(1290,.2,44)))+rng.standard_normal(n)*np.exp(-t*170)*.5
    else:x=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*d) for f,a,d in((420,.5,42),(760,.4,55)))+rng.standard_normal(n)*np.exp(-t*130)*.45
    return x*v*.5
def manj(v=1,o=False):
    n=int((.9 if o else .16)*sr);t=np.arange(n)/sr;x=sum(np.sin(2*np.pi*f*t+rng.random()*6)*a for f,a in((2950,1),(3010,.9),(5230,.7),(7410,.6),(8890,.5),(11200,.35)));return x*np.exp(-t*(5 if o else 34))*.055*v
def clap(v=1):
    n=int(.2*sr);x=np.zeros(n)
    for _ in range(9):
        o=int(rng.random()*.022*sr);m=n-o;x[o:]+=rng.standard_normal(m)*np.exp(-np.arange(m)/sr*95)
    return sosfilt(butter(2,[700,3800],'band',fs=sr,output='sos'),x)*.11*v
A=["P - D S'","S' N D P","M G M P","G - - -","G M P D","P M G R","S R G M","P - - -"]
B=["S' - S' R'","G' R' S' D","P D S' R'","S' - - -","D S' D P","M P G M","R G M R","S - - -"]
C=["G G P P","D P G -","G P D S'","D - P -","R G M P","G M R -","N. S R G","S - - -"]
def phr(bar,inst,t0):
    for k,x in enumerate(bar):
        seq=[];
        for tok in x.split():
            if tok=='-' and seq:seq[-1][1]+=1
            else:seq.append([tok,1])
        yield k,seq
chord=[['S','G','P'],['S','G','P'],['M','D',"S'"],['S','G','P'],['P.','N.','R'],['P.','N.','R'],['M','D',"S'"],['S','G','P']]
form=[('in',None),('A','f'),('A','h'),('B','f'),('B','h'),('C','f'),('C','h'),('A','b')]
for si,(sec,inst) in enumerate(form):
    t0=si*8*4*b
    for bar in range(8):
        t=t0+bar*4*b
        for c in chord[bar]:add(harm(hz(c),4*b*.97,.42),t,.5,-.25,.3)
        full=sec!='in' or bar>=4
        if full:
            pat='g.n.k.g.k.n.g.n.' if bar%4!=3 else 'g.n.k.gnk.nng.nk'
            for i,ch in enumerate(pat):
                if ch!='.':add(dho(ch,.8+.25*rng.random()),t+i*b/4+rng.normal(0,.003)+(.018*b if i%2 else 0),.95,.12,.12)
            for i in range(8):add(manj(1 if i%2 else .6,i==7),t+i*b/2+.004*rng.random(),1,.5,.3)
            for i in(1,3):add(clap(1.2 if sec!='in' else .8),t+i*b,1.3,-.1,.45)
        else:
            add(manj(1.3,True),t,1,.4,.6)
            if bar==3:
                for i in range(8):add(dho('k' if i%2 else 'n',.4+i*.08),t+(2+i/4)*b,1,.1,.2)
    if sec=='in':
        f=flute([('P',3),('D',1),("S'",4),('D',2),('P',2),('G',6),('M',1),('G',1),('R',2),('S',10)],1);add(f,t0,.9,.1,.9);continue
    ph={'A':A,'B':B,'C':C}[sec]
    if inst in('f','b'):
        seq=[(n_,d) for _,s in phr(ph,0,0) for n_,d in s];add(flute(seq,1),t0,1.0,.12,.5)
    if inst in('h','b'):
        for k,s in phr(ph,0,0):
            u=0
            for no,d in s:
                if no!='-':
                    for o in(1,2):add(harm(hz(no)*o*.5,d*b*.95,1),t0+(k*4+u)*b,1.15 if o==2 else .8,-.3 if o==1 else .3,.4)
                u+=d
ir=rng.standard_normal((int(2.2*sr),2))*np.exp(-np.arange(int(2.2*sr))/sr*3.1)[:,None];ir=sosfilt(butter(1,4200,fs=sr,output='sos'),ir,axis=0)
w=np.stack([fftconvolve(rev[:,c],ir[:,c])[:L] for c in(0,1)],1);w/=np.abs(w).max()
y=mx/np.abs(mx).max()+w*.28;y=np.tanh(y/np.sqrt((y**2).mean())*.16*1.6)
from scipy.io import wavfile;wavfile.write('au/tune.wav',sr,(y/np.abs(y).max()*.93*32767).astype('i2'));print(L/sr)
