import numpy as np,wave,subprocess
from tl import *;from shots import CUT,BACK
from cap import Q,N as NUM
SR=48000;N=int(TOT*SR);o=np.zeros((N,2));r=np.random.default_rng(4);X=lambda d:np.arange(int(d*SR))/SR
lp=lambda x,k:np.convolve(x,np.ones(k)/k,'same')
def put(t,x,g=1,p=0):
    i=int(max(0,t)*SR);x=x[:max(0,N-i)];o[i:i+len(x),0]+=x*g*(1-max(0,p));o[i:i+len(x),1]+=x*g*(1+min(0,p))
def boom(d=1.4,f=44):z=X(d);return .5*np.sin(2*np.pi*(f*z+11*(1-np.exp(-9*z))))*np.exp(-3.6*z)*np.minimum(1,z/.004)
def air(d=.34):z=X(d);n=lp(r.standard_normal(len(z)),11);return .34*n*np.sin(np.pi*z/d)**2
def click(f=1500):z=X(.07);return .3*np.sin(2*np.pi*f*z)*np.exp(-75*z)*np.minimum(1,z/.001)
def pen(d=.6):z=X(d);return .11*lp(r.standard_normal(len(z)),4)*np.sin(np.pi*z/d)**.6*(1+.4*np.sin(2*np.pi*31*z))
def bell(fs):z=X(1.8);return .05*sum(np.sin(2*np.pi*f*z) for f in fs)*np.exp(-2.4*z)*np.minimum(1,z/.01)
for s,e,f,*_ in CUT:put(s-.16,air(),.55)
for s,e,_ in BACK:put(s,boom(1.1,52),.5);put(s-.1,air(.26),.5)
for a,b,z,*_ in NUM:
    if z>=100:put(a,boom(1.3,46),.6);put(a,click(1100),.5)
for a,b,v in Q:put(a,click(700+9*v),.45)
put(at(326,16.9),bell((523,659,784)),.9);put(at(326,30.44),boom(2,34),1.3);put(at(328,16.8),boom(2,36),1.1)
for c,s in((326,32.4),(326,38.0),(328,7.5),(328,8.6)):put(at(c,s),pen(),.7)
put(TALK+.35,bell((440,554,659)),1)
y=np.arange(N)/SR;bed=np.zeros(N);ch=[(55,110,164.8),(49,98,146.8),(43.65,87.3,130.8),(49,98,146.8)]
for i in range(int(TOT/4)+1):
    z=X(4.5);en=np.minimum(1,z/.6)*np.minimum(1,(4.5-z)/.6);s=en*sum(a*np.sin(2*np.pi*f*z+k) for k,(f,a) in enumerate(zip(ch[i%4],(.07,.05,.022))));j=int(i*4*SR);s=s[:N-j];bed[j:j+len(s)]+=s
for t in np.arange(0,TOT-.5,.5):
    h=.03*r.standard_normal(int(.04*SR))*np.exp(-110*X(.04)[:int(.04*SR)]);j=int(t*SR);bed[j:j+len(h)]+=h[:N-j]
a,b=at(326,30.0),at(326,31.7);g=np.where((y>a)&(y<b),.12,1.);bed*=lp(g,2400);o+=bed[:,None]
v=np.frombuffer(wave.open('voice.wav').readframes(10**9),np.int16)/32768;w=wave.open('voice.wav');v=v.reshape(-1,w.getnchannels()).mean(1)[:N];v=np.pad(v,(0,N-len(v)))
env=lp(np.abs(v),4800);duck=1-.55*np.clip(env/.04,0,1);o*=duck[:,None]
o=o*.62+v[:,None]*1.0;o*=np.minimum(1,(TOT-y)/.35).clip(0)[:,None]
w=wave.open('mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.tanh(o*.95)*30500).astype('<i2').tobytes())
