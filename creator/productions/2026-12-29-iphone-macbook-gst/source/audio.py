"""Builds the sound bed (original synth pad + effects), adds ../audio/voice.wav if present, and muxes the final MP4."""
import json,os,subprocess,sys,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));R=os.path.join(H,'..');B=os.environ.get('BUILD',os.path.join(R,'build'));SR=48000
m=json.load(open(B+'/meta.json'));N=int(m['total']*SR);t=np.arange(N)/SR;rng=np.random.default_rng(7);base=dict(hook=6.5,price=10,rate=8,calc=10,law=11,catch1=8.5,catch2=7,catch3=8,close=9)
mus=np.zeros((N,2))
chords=[[110,220,261.63,329.63],[87.31,174.61,261.63,349.23],[130.81,196,261.63,329.63],[98,196,246.94,293.66]]
L=4.0
for k in range(int(m['total']/L)+1):
    a=int(k*L*SR);z=min(N,a+int((L+1.2)*SR))
    if a>=N:break
    x=np.arange(z-a)/SR;e=np.minimum(1,x/1.0)*np.minimum(1,np.maximum(0,(L+1.2-x)/1.2))
    for i,f in enumerate(chords[k%4]):
        for c,d in ((0,.9985),(1,1.0015)): mus[a:z,c]+=.05*e*(np.sin(2*np.pi*f*d*x)+.3*np.sin(4*np.pi*f*d*x)*np.exp(-x/2))
    for j in range(8):   # soft plucks
        b=a+int(j*L/8*SR);f=chords[k%4][1+(j*2)%3]*2;w=min(N,b+int(.6*SR))-b
        if w>0:
            y=np.arange(w)/SR;p=.035*np.sin(2*np.pi*f*y)*np.exp(-7*y);mus[b:b+w,0]+=p*(1.2 if j%2 else .7);mus[b:b+w,1]+=p*(.7 if j%2 else 1.2)
fx=np.zeros((N,2))
def add(at,y,g=1):
    a=int(at*SR);w=min(len(y),N-a)
    if a>=0 and w>0: fx[a:a+w]+=g*y[:w,None]
x=lambda d:np.arange(int(d*SR))/SR
def whoosh(d=.5):
    n=np.convolve(rng.standard_normal(int(d*SR)),np.ones(9)/9,'same');return .22*n*np.sin(np.pi*x(d)/d)**2
hit=lambda:.55*np.sin(2*np.pi*(50*x(.7)+18*(1-np.exp(-20*x(.7)))/20*6))*np.exp(-6*x(.7))+.1*rng.standard_normal(int(.7*SR))*np.exp(-50*x(.7))
tick=lambda:.22*np.sin(2*np.pi*1500*x(.09))*np.exp(-60*x(.09))
pop=lambda:.3*np.sin(2*np.pi*(260*x(.2)+30*(1-np.exp(-30*x(.2)))))*np.exp(-18*x(.2))
mark=lambda:.07*rng.standard_normal(int(.4*SR))*np.sin(np.pi*x(.4)/.4)
ding=lambda:.2*(np.sin(2*np.pi*1046*x(1))+.5*np.sin(2*np.pi*1568*x(1)))*np.exp(-5*x(1))
CUES=dict(hook=[(0,hit)]+[(i*.09,tick) for i in range(2,12)]+[(3.2,hit)],price=[(1.55,whoosh),(3,mark),(4.7,whoosh),(6,whoosh),(6.9,mark),(7.6,whoosh),(8.6,mark)],
 rate=[(.05,pop),(.7,pop),(1.5,pop),(1.9,mark),(2.3,pop),(2.7,mark),(3.8,pop),(4.6,pop),(5.4,hit),(5.6,whoosh)],
 calc=[(.9,pop),(3.2,pop)]+[(3.4+i*.09,tick) for i in range(9)]+[(5.2,pop)]+[(5.4+i*.09,tick) for i in range(9)]+[(7.5,hit),(8.4,ding)],
 law=[(3.6,mark),(5.2,mark),(7.3,whoosh),(8,pop),(8.6,pop),(9.5,ding)],catch1=[(0.2,hit),(1.7,mark),(3.1,hit),(4.5,whoosh),(5.6,mark),(6.1,pop)],catch2=[(.2,hit),(1.7,mark),(3.7,mark),(4.6,pop)],
 catch3=[(.2,hit),(2.6,mark),(3.8,mark),(5,pop),(5.3,tick),(5.7,tick)],close=[(1.9,mark),(4.9,whoosh),(5.3,ding)])
for s in m['scenes']:
    if s['start']: add(s['start']-.15,whoosh(.4),.7)
    for at,f in CUES[s['id']]: add(s['start']+at*s['dur']/base[s['id']],f())
v=os.path.join(R,'audio/voice.wav');mix=mus*np.minimum(1,(m['total']-t)/1.5).clip(0)[:,None]
if os.path.exists(v):
    raw=subprocess.run(['ffmpeg','-v','error','-i',v,'-af','highpass=f=80,loudnorm=I=-16:TP=-2','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout
    y=np.frombuffer(raw,np.float32)[:N];y=np.pad(y,(0,N-len(y)));k=int(.15*SR);env=np.convolve(np.abs(y),np.ones(k)/k,'same')
    duck=1-.75*np.clip(env/.03,0,1);out=mix*duck[:,None]+fx*.35+y[:,None]
else: out=mix+fx*.8
out=out/max(1,np.abs(out).max()/.95)
w=wave.open(B+'/mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes());w.close()
o=sys.argv[1] if len(sys.argv)>1 else os.path.join(R,'final.mp4')
subprocess.run(['ffmpeg','-v','error','-y','-i',B+'/picture.mp4','-i',B+'/mix.wav','-c:v','copy','-af','loudnorm=I=-15:TP=-1.5:LRA=9','-ar','48000','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',o],check=True)
def ts(s): return f'{int(s//3600):02}:{int(s%3600//60):02}:{int(s%60):02},{int(s%1*1000):03}'
q=[(s['start']+c['s']*s['dur']*.95,s['start']+c['e']*s['dur']*.95,c['txt']) for s in m['scenes'] for c in s['ch']]
open(os.path.join(R,'captions.srt'),'w').write('\n'.join(f'{i+1}\n{ts(a)} --> {ts(z)}\n{x}\n' for i,(a,z,x) in enumerate(q)))
