"""Voice plus original split-flap and airport sounds for the full reel. Run after final_voice.py."""
import json,subprocess,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
SR=48000;N=2165*SR//30;rng=np.random.default_rng(7)
v=np.asarray(wavfile.read('work/final_voice.wav')[1],float)[:N]/32768;v=np.pad(v,(0,N-len(v)))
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
F=lambda x:x*30
riffle(4,18,12,.6)
for x in(1.12,1.82,2.62): riffle(F(x),9,9,.7);put(thud(),F(x)+5,.4)
put(whoosh(.35),F(4.5),.35,.3)
for x in(6.24,6.72): put(shutter(),F(x),.7);put(thud(),F(x)+1,.45)
for x in(7.23,8.7,15.95,18.97,24.7,26.5,35.73,37.7,42.4,47.3,55.2): put(whoosh(.32),F(x),.32,.15)
for x in(5.58,7.91,10.15,11.57,14.69,21.57,23.49,27.23,28.47,29.13,30.35,35.29,38.25,39.69,44.69,47.95,54.43,56.4,58.5,60.3,63.93,68.18): put(marker(),F(x),.34)
put(whoosh(2.),F(11),.5,.4);put(thud(),F(13.1),.9);put(thud(),F(51.73),.9)
for x in(43.13,45.73): riffle(F(x)-3,12,9,.8);put(thud(),F(x)+7,.6)
for x in(55.98,58.1,59.92): put(thud(),F(x)+6,.45)
riffle(F(70.7),12,16,.5);put(thud(),F(71.5),.7)
for x in(65.2,67.2): riffle(F(x),18,16,.6);put(thud(),F(x)+16,.6)
mix=v+fx[:N]*.30; wavfile.write('work/finalmix.wav',SR,np.stack([mix]*2,1).astype(np.float32))
m=subprocess.run('ffmpeg -hide_banner -i work/finalmix.wav -af loudnorm=print_format=json -f null -',shell=True,capture_output=True,text=True).stderr
g=-14.4-float(json.loads(m[m.rindex('{'):m.rindex('}')+1])['input_i'])
subprocess.run(f'ffmpeg -v error -y -i work/finalmix.wav -af "volume={g}dB,alimiter=limit=0.8:attack=2:release=60:level=false:latency=1" -ar 48000 -c:a pcm_s16le public/final/audio.wav',shell=True,check=True)
# the recording's sound sits about 2 frames late: bring it forward
subprocess.run("ffmpeg -v error -y -i public/final/audio.wav -af 'atrim=start=0.0667,asetpts=PTS-STARTPTS,afade=t=in:d=0.008,apad=whole_dur=72.1667' work/a_sync.wav",shell=True,check=True)
