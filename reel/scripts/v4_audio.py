"""Voice plus an original trailer-style sound design for the V4 sample. Run after prepare.py."""
import json,subprocess,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
SR=48000;N=459*SR//30;rng=np.random.default_rng(7)
v=np.asarray(wavfile.read('work/v2.wav')[1],float)[:N]
bp=lambda y,a,b:sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),y)
nz=lambda d:rng.standard_normal(int(d*SR)); T=lambda d:np.arange(int(d*SR))/SR
def whoosh(d=.36): t=T(d);e=np.exp(-((t-d*.6)/(d*.2))**2);return (bp(nz(d),300,1400)+.6*bp(nz(d),1500,5000)*np.exp(-((t-d*.68)/(d*.12))**2))*e*.9
def boom(): t=T(.9);return np.tanh(2*np.sin(2*np.pi*(44*t+3.6*(1-np.exp(-t*22))))*np.exp(-t*5))*.7+bp(nz(.9),150,2500)*np.exp(-t*38)*.5
def hit(): t=T(.3);return np.sin(2*np.pi*(70*t+2*(1-np.exp(-t*40))))*np.exp(-t*16)*.6+bp(nz(.3),800,4000)*np.exp(-t*70)*.35
def shutter():
    y=np.zeros(int(.2*SR))
    for o,g in((0,1),(.07,.7)):
        n=bp(nz(.05),1800,9000)*np.exp(-T(.05)*90)*g; i=int(o*SR); y[i:i+len(n)]+=n
    return y*.8
def riser(d=.8): t=T(d);x=(t/d)**2.4;return (bp(nz(d),900,6000)*.5+np.sin(2*np.pi*(180*t+260*t*t))*.12)*x
def marker(): t=T(.42);return bp(nz(.42),1600,7000)*np.sin(np.pi*t/.42)*(.7+.3*np.sin(2*np.pi*21*t))*.35
def pop(): t=T(.09);return np.sin(2*np.pi*(420*t+1800*t*t))*np.exp(-t*45)*.35
fx=np.zeros(N+SR)
def put(y,f,g=1.,lead=0): i=max(0,int((f/30-lead)*SR)); fx[i:i+len(y)]+=y*g

def braam():
    t=T(1.1);y=sum(((55*k*t+d)%1-.5)/k**.6 for k,d in((1,0),(1.006,.3),(2,.1),(1.5,.6)))
    return np.tanh(1.6*sosfilt(butter(2,900,fs=SR,output='sos'),y))*np.minimum(1,t/.02)*np.exp(-t*2.6)*.6
def pulse(): t=T(.32);return np.sin(2*np.pi*(46*t+1.6*(1-np.exp(-t*30))))*np.exp(-t*11)*.55
def clock(): t=T(.05);return bp(nz(.05),2500,6500)*np.exp(-t*120)*.6
def glitch():
    y=bp(nz(.16),700,7000)*(np.sin(2*np.pi*47*T(.16))>0)*.5;return y*np.linspace(1,.2,len(y))
t=np.arange(len(fx))/SR
drone=(np.sin(2*np.pi*41*t)+.6*np.sin(2*np.pi*61.7*t+.4*np.sin(t))+.25*np.sin(2*np.pi*82.6*t))*(.7+.3*np.sin(2*np.pi*.25*t))
fx+=drone*.13
for f in range(8,460,15): put(pulse(),f,.75)
for f in np.arange(8,460,7.5): put(clock(),float(f),.35)
put(braam(),8,.9);put(boom(),8,.7)
for f in(45,57,80): put(whoosh(.24),f,.8,.15);put(hit(),f,1.2);put(glitch(),f,.35)
put(hit(),115,1);put(whoosh(),126,.8,.2);put(hit(),146,1);put(whoosh(.28),162,.9,.17);put(boom(),173,.7)
put(riser(.7),186,.8,.7);put(braam(),186,1.1);put(boom(),186,1);put(shutter(),186,1);put(shutter(),193,.6)
for f in(208,213,217,221,225): put(shutter(),f,.8)
put(boom(),229,.9);put(whoosh(),251,.9,.2);put(marker(),256,.8);put(hit(),282,1.2);put(whoosh(.5),302,1,.2);put(riser(1.2),351,.7,1.2)
put(boom(),351,.8);put(hit(),366,1);put(whoosh(),392,.8,.2);put(braam(),406,.8);put(hit(),406,1);put(glitch(),438,.7);put(whoosh(),438,.8,.2);put(hit(),449,1)
mix=v+fx[:N]*.36; wavfile.write('work/v4mix.wav',SR,np.stack([mix]*2,1).astype(np.float32))
m=subprocess.run('ffmpeg -hide_banner -i work/v4mix.wav -af loudnorm=print_format=json -f null -',shell=True,capture_output=True,text=True).stderr
g=-14.4-float(json.loads(m[m.rindex('{'):m.rindex('}')+1])['input_i'])
subprocess.run(f'ffmpeg -v error -y -i work/v4mix.wav -af "volume={g}dB,alimiter=limit=0.8:attack=2:release=60:level=false:latency=1" -ar 48000 -c:a pcm_s16le public/v4/audio.wav',shell=True,check=True)
