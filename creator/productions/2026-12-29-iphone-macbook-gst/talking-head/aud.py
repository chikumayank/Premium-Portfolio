import subprocess,numpy as np,wave
from tl import *
SR=48000
def rd(n):
    F="highpass=f=75,afftdn=nr=14:nf=-42:tn=1,agate=threshold=0.018:ratio=2.2:attack=6:release=170:range=0.18:knee=4"
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{n}.mp4','-vn','-af',F,'-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32)
S={n:rd(n) for n in(324,326,328)};N=int(TOT*SR);o=np.zeros(N,np.float32);x=int(.014*SR);r=np.sin(np.linspace(0,np.pi/2,x))**2
for c,a,f0,n in OUT:
    k=int(n/FPS*SR);i=int(a*SR);y=S[c][i:i+k].copy();y=np.pad(y,(0,k-len(y)));y[:x]*=r;y[-x:]*=r[::-1];j=int(f0/FPS*SR);o[j:j+k]+=y[:N-j]
w=wave.open('v0.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(o*.8,-1,1)*32767).astype('<i2').tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i','v0.wav','-af','equalizer=f=220:t=q:w=1.1:g=-2,equalizer=f=420:t=q:w=1.2:g=-2.5,equalizer=f=3200:t=q:w=1.2:g=2,highshelf=f=9000:g=1.5,deesser=i=0.35,acompressor=threshold=-21dB:ratio=2.4:attack=12:release=160:makeup=2,loudnorm=I=-16:TP=-2:LRA=7','-ar','48000','voice.wav'],check=True)
