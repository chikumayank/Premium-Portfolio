import numpy as np,soundfile as sf,re
from scipy.signal import butter,sosfilt
sr=48000;T=56.2;N=int(T*sr);r=np.random.default_rng(5);A=lambda d:np.arange(int(d*sr))/sr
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
  if t>27:
    for o in(0,1.5,2):q=A(.3);add(mu,t+o*b,np.sin(2*np.pi*(44*q+4*(1-np.exp(-q*30))))*np.exp(-q*12),.5)
    for o in(1,3):q=A(.12);add(mu,t+o*b,fl(r.standard_normal(len(q)),1200,6000)*np.exp(-q*40),.25,.6)
    for o in np.arange(0,4,.5):q=A(.04);add(mu,t+o*b,fl(r.standard_normal(len(q)),6000,12000)*np.exp(-q*120),.13,.35)
g=np.ones(N)*.30;g[int(27.5*sr):int(50.1*sr)]=.85;g[int(50.1*sr):int(52.35*sr)]=.25;g[int(52.35*sr):]=.9
g=np.convolve(g,np.ones(12000)/12000,'same');mu*=g[:,None];mu[-int(1.6*sr):]*=np.linspace(1,0,int(1.6*sr))[:,None]
def paper():x=r.standard_normal(int(.22*sr));e=np.abs(fl(r.standard_normal(len(x)),8,60));return fl(x,1500,9000)*np.sin(np.pi*np.linspace(0,1,len(x)))*(.3+e/e.max())
def shut():
  x=np.zeros(int(.12*sr))
  for o,a in((0,1),(.055,.7)):q=A(.03);y=fl(r.standard_normal(len(q)),900,8000)*np.exp(-q*150);i=int(o*sr);x[i:i+len(y)]+=y*a
  return x*1.6
clk=lambda:fl(r.standard_normal(int(.02*sr)),1500,7000)*np.exp(-A(.02)*220)*2
html=open('v5/index.html').read();st=[float(x) for x in re.findall(r'^\{s:([\d.]+)',html,re.M)]
for i,t in enumerate(st[1:]):add(fx,t,(shut if i%3==1 else paper)(),.38 if t<27.4 else .6)
for t,f in((7.72,clk),(20,clk),(19.95,paper),(36.3,paper),(36.8,paper),(37.3,paper),(37.9,shut),(40.9,paper),(47.9,paper)):add(fx,t,f(),.7)
for i in range(13):add(fx,29+i*.055,clk(),.22)
o=0
for i,t in((1,0),(2,8.95),(3,17.25),(4,24.41),(5,50.2)):
  y,_=sf.read(f'v4/{i}.wav');y=y.mean(1) if y.ndim>1 else y;y=y/np.sqrt((y**2).mean())*.11;add(vo,t,np.tanh(y*1.2)/1.1)
m=vo[:,None]+mu*.30+fx[:,None]*.28;m=np.tanh(m);sf.write('v5/a.wav',m*.95,sr)
