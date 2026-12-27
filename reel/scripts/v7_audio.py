"""Voice plus original split-flap and airport sounds for the V7 sample. Run after prepare.py."""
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

def flick(): t=T(.028);return (bp(nz(.028),1400,6500)*.8+np.sin(2*np.pi*310*t)*.5)*np.exp(-t*170)
def riffle(f,n,span,g=.5):
    for k in range(n): put(flick(),f+span*k/n+rng.uniform(-.2,.2),g*rng.uniform(.6,1))
def chime():
    y=np.zeros(int(1.7*SR))
    for o,h in((0,659.3),(.26,523.3)):
        t=T(1.3);n=(np.sin(2*np.pi*h*t)+.35*np.sin(4*np.pi*h*t))*np.exp(-t*3.2)*np.minimum(1,t/.006);k=int(o*SR);y[k:k+len(n)]+=n
    return y*.42
def thud(): t=T(.22);return np.sin(2*np.pi*(95*t+1.4*(1-np.exp(-t*50))))*np.exp(-t*22)*.8+bp(nz(.22),500,3000)*np.exp(-t*60)*.5
riffle(11,20,13,.6)
for f in(45,57,80): riffle(f,9,9,.8);put(thud(),f+5,.45)
put(whoosh(.35),134,.4,.3)
for f in(162,178): put(shutter(),f,.7);put(thud(),f+1,.5)
for f in(45,57,87,102,146,186,224,256,282,321,366,406,449): put(marker(),f,.38)
put(whoosh(.3),208,.35,.15);put(whoosh(.3),251,.35,.15)
put(whoosh(2.),302,.55,.5);put(thud(),366,1.);put(thud(),392,.5)
mix=v+fx[:N]*.30; wavfile.write('work/v7mix.wav',SR,np.stack([mix]*2,1).astype(np.float32))
m=subprocess.run('ffmpeg -hide_banner -i work/v7mix.wav -af loudnorm=print_format=json -f null -',shell=True,capture_output=True,text=True).stderr
g=-14.4-float(json.loads(m[m.rindex('{'):m.rindex('}')+1])['input_i'])
subprocess.run(f'ffmpeg -v error -y -i work/v7mix.wav -af "volume={g}dB,alimiter=limit=0.8:attack=2:release=60:level=false:latency=1" -ar 48000 -c:a pcm_s16le public/v7/audio.wav',shell=True,check=True)
