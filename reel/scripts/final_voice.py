import json,subprocess,numpy as np
from scipy.io import wavfile
SR=48000;M=json.load(open('map.json'));src={}
for k,f in (('A','a218.wav'),('B','a219.wav')): src[k]=wavfile.read(f)[1].astype(np.float32)/32768
r=lambda x:np.sqrt(np.mean(x[np.abs(x)>.02]**2));src['B']*=r(src['A'])/r(src['B'])
N=M[-1][3];o=np.zeros(N*SR//30+SR)
for i,(f,a,s,e) in enumerate(M):
    fd=int(.012*SR);n=(e-s)*SR//30;p=int(a*SR);x=src[f][p:p+n].copy()
    if len(x)<n:x=np.pad(x,(0,n-len(x)))
    w=np.linspace(0,1,fd);x[:fd]*=w;x[-fd:]*=w[::-1];o[s*SR//30:s*SR//30+n]+=x
wavfile.write('raw.wav',SR,(o[:N*SR//30]*32767).astype(np.int16))
ch="highpass=f=78,afftdn=nr=8:nf=-52:tn=1,agate=threshold=0.018:ratio=1.7:range=0.25:attack=4:release=160,equalizer=f=310:t=q:w=1.1:g=-3.2,equalizer=f=140:t=q:w=1:g=1.6,equalizer=f=3300:t=q:w=1:g=2.6,highshelf=f=9500:g=2.2,deesser=i=0.25,acompressor=threshold=-20dB:ratio=2.8:attack=8:release=130:makeup=1.6,alimiter=limit=0.9"
subprocess.run(['ffmpeg','-v','error','-y','-i','raw.wav','-af',ch,'-ar','48000','voice.wav'],check=True)
