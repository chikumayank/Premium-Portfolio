import json,numpy as np,soundfile as sf,re
from scipy.signal import butter,sosfilt
sr=48000;T=json.load(open('v10/t.json'))['T'];N=int(T*sr);r=np.random.default_rng(5);A=lambda d:np.arange(int(d*sr))/sr
def fl(x,a,b):return sosfilt(butter(2,[a,b],'band',fs=sr,output='sos'),x)
mu=np.zeros((N,2));fx=np.zeros(N);vo=np.zeros(N)
def add(m,t,x,g=1,p=.5):
  i=max(0,int(t*sr));k=min(len(x),N-i)
  if k<=0:return
  if m.ndim==2:m[i:i+k,0]+=x[:k]*g*(1-p)*1.4;m[i:i+k,1]+=x[:k]*g*p*1.4
  else:m[i:i+k]+=x[:k]*g
def pno(f,v=1,d=3.2):
  t=A(d);x=sum(np.sin(2*np.pi*f*h*(1+.0004*h*h)*t+r.random())*np.exp(-t*(1.1+.9*h))*w for h,w in((1,1),(2,.42),(3,.16),(4,.08),(5,.03)))
  return (x*np.minimum(1,t*180)+.05*fl(r.standard_normal(len(t)),300,1800)*np.exp(-t*60))*v
b=60/92;ch=[[110,220,261.63,329.63,493.88],[87.31,174.61,261.63,329.63,440],[130.81,196,261.63,329.63,392],[98,196,246.94,293.66,440]]
for k in range(int(T/(4*b))+1):
  c=ch[k%4];t=k*4*b;add(mu,t,pno(c[0],.55),1,.45)
  for j,(o,n) in enumerate([(0,1),(.5,2),(1,3),(1.75,4),(2.5,3),(3,2),(3.5,4)]):add(mu,t+o*b+r.normal(0,.006),pno(c[n],.26+.06*r.random()),1,.3+.07*j)
  if 12.9<t<T-9:
    for o in(0,1.5,2):q=A(.3);add(mu,t+o*b,np.sin(2*np.pi*(44*q+4*(1-np.exp(-q*30))))*np.exp(-q*12),.5)
    for o in(1,3):q=A(.12);add(mu,t+o*b,fl(r.standard_normal(len(q)),1200,6000)*np.exp(-q*40),.25,.6)
    for o in np.arange(0,4,.5):q=A(.04);add(mu,t+o*b,fl(r.standard_normal(len(q)),6000,12000)*np.exp(-q*120),.13,.35)
g=np.ones(N)*.55;g[:int(9*sr)]=.22;g=np.convolve(g,np.ones(12000)/12000,'same');mu*=g[:,None];k=int((T-2.9)*sr);mu[k-int(.25*sr):k]*=np.linspace(1,0,int(.25*sr))[:,None];mu[k:]=0
def paper():x=r.standard_normal(int(.22*sr));e=np.abs(fl(r.standard_normal(len(x)),8,60));return fl(x,1500,9000)*np.sin(np.pi*np.linspace(0,1,len(x)))*(.3+e/e.max())
def shut():
  x=np.zeros(int(.12*sr))
  for o,a in((0,1),(.055,.7)):q=A(.03);y=fl(r.standard_normal(len(q)),900,8000)*np.exp(-q*150);i=int(o*sr);x[i:i+len(y)]+=y*a
  return x*1.6
clk=lambda:fl(r.standard_normal(int(.02*sr)),1500,7000)*np.exp(-A(.02)*220)*2
import json
D=json.load(open('v10/t.json'))['L'];P={l[0]:l[1] for l in D}
for l in D:add(fx,l[1]-.01,shut(),.3)
for i in range(1,11):add(fx,P['h3']+.31*i,shut(),.5)
add(fx,P['h1']+.75,clk(),1.1);add(fx,P['b2']+.1,paper(),.9);[add(fx,P['z2']-.35+i*.3,clk(),.8) for i in range(9)];add(fx,P['z3']+.5,shut(),1.)
for o in range(3):add(fx,P['g1']+o*.34,clk(),.9)
def put(y,t,l):
  y=y/np.sqrt((y**2)[np.abs(y)>.01*np.abs(y).max()].mean())*l;add(vo,t,np.tanh(y*1.25)/1.15)
y,_=sf.read('v4/1.wav');put(y.mean(1),0,.14);y,_=sf.read('v4/5b.wav');put(y.mean(1),P['K'],.14)
ir=r.standard_normal(int(.16*sr))*np.exp(-A(.16)*38);ir=fl(ir,300,5000);ir/=np.sqrt((ir**2).sum())
for l in D:
  if l[0]=='K':continue
  y,_=sf.read(f'v10/vo/{l[0]}.wav');y=sosfilt(butter(2,85,'high',fs=sr,output='sos'),y);w=np.convolve(y,ir)[:len(y)+4000];y=np.pad(y,(0,len(w)-len(y)))+w*.10;put(y,l[1],.145)
m=vo[:,None]+mu*.17+fx[:,None]*.2;m=np.tanh(m);sf.write('v10/a.wav',m*.95,sr)
