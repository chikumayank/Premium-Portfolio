import numpy as np,wave,json
sr=48000;T=66.0;N=int(sr*T);rng=np.random.default_rng(3);b=60/140
def tr():return np.zeros(N)
def add(m,t,x,g=1):
  i=int(t*sr);k=min(len(x),N-i)
  if i>=0 and k>0:m[i:i+k]+=x[:k]*g
A=lambda d:np.arange(int(d*sr))/sr
t=A(.5);kick=np.sin(2*np.pi*(46*t+9*(1-np.exp(-t*28))))*np.exp(-t*8)
def hp(x):return np.diff(x,prepend=0)
t=A(.28);nz=rng.standard_normal(len(t));clap=hp(nz)*(np.exp(-t*22)+.7*(np.abs(t-.012)<.006)+.5*(np.abs(t-.026)<.006))
t=A(.06);hat=hp(hp(rng.standard_normal(len(t))))*np.exp(-t*75)
def s808(f,d):
  t=A(d);return np.tanh(2.2*np.sin(2*np.pi*(f*t+1.6*(1-np.exp(-t*20)))))*np.exp(-t*1.7)*np.minimum(1,t*300)
def plk(f):
  t=A(.9);return sum(np.sin(2*np.pi*f*h*t)*np.exp(-t*(5+2.5*h))/h for h in(1,2,3,4))
drum,bass,mel=tr(),tr(),tr()
root=[55,55,43.65,49];sc=[[440,523.25,659.25],[440,523.25,659.25],[349.23,440,523.25],[392,493.88,587.33]]
bar=4*b;n=int(T/bar)+1
for k in range(n):
  t0=k*bar;r=root[k%4];full=t0>6.8
  for s in ([0,.75*2,2.5] if full else [0]):add(drum,t0+s*b,kick,.95);add(bass,t0+s*b,s808(r,1.1 if s else 1.3),.55)
  if full:
    add(drum,t0+2*b,clap,.55)
    for i in range(16):
      if rng.random()<.86:add(drum,t0+i*b/4,hat,.16 if i%2 else .26)
    if k%4==3:
      for i in range(6):add(drum,t0+3.5*b+i*b/12,hat,.22)
  c=sc[k%4]
  for i,x in enumerate([0,2,1,2,0,1,2,1]):add(mel,t0+i*b/2,plk(c[x]*(.5 if i%4==0 else 1)),.13)
def echo(x,d,g):
  y=x.copy();q=int(d*sr)
  for i in(1,2,3):y[q*i:]+=x[:-q*i]*g**i
  return y
mel=echo(mel,b*.75,.42)
S=json.load(open('v2/tl.json'));g=np.ones(N)
def rg(a,z,v):g[int(a*sr):int(z*sr)]=v
for id,t0,d in S:
  if id[0]=='A':rg(t0,t0+d,.34)
  if id=='T1':rg(t0+.2,t0+2.3,.28)           # tension drop while searching
  if id=='DP':rg(t0-.45,t0+.25,0.02)         # silence before the title
  if id=='P5':rg(t0+2.9,t0+3.3,.02)
g=np.convolve(g,np.ones(2400)/2400,'same')
m=(drum*.8+bass+mel)*g;m=np.tanh(m*.9);m[-int(.8*sr):]*=np.linspace(1,0,int(.8*sr));m*=.62/np.abs(m).max()
w=wave.open('v2/music.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((m*32767).astype('<i2').tobytes())
at={i:t for i,t,_ in S};C=[]
def c(id,o,s,g):C.append(dict(sfx=s,t=round(at[id]+o,2),gain=g))
for id,t0,d in S[1:]:C.append(dict(sfx='whoosh',t=round(t0-.2,2),gain=.6))
for a in [('A1',0,'impact',.6),('A1',.45,'impact',.8),('A2',1.05,'pop',1),('A2',1.15,'ding',.6),('A3',2.15,'glitch',.7),('B',3.05,'impact',.9),('T1',.9,'tick',.9),('T1',1.4,'tick',.9),('T1',1.9,'tick',.9),('T1',2.9,'impact',.8),('T2',2.2,'swipe',.8),('T2',3.3,'swipe',.8),('T2',3.97,'impact',.9),('T3',2.4,'ding',.9),('DP',.25,'glitch',.6),('DP',.8,'impact',1),('P1',2.05,'swipe',.8),('P1',3.7,'pop',.8),('P1',4.5,'impact',1),('P2',.85,'pop',.9),('P2',1.55,'pop',.9),('P2',2.25,'impact',.8),('P3',0,'ding',.8),('P3',.9,'ding',.8),('P3',1.9,'impact',1),('P4',0,'impact',.7),('P4',3,'swipe',.7),('P5',1,'tick',1),('P5',3.3,'impact',1.2),('A4',1.85,'impact',1),('A4',2.35,'impact',.7),('E',2.05,'impact',.7),('E',2.65,'impact',.7),('E',3.25,'impact',.7),('E',4.05,'whoosh',.7),('E',4.4,'pop',.8)]:c(*a)
for i in range(13):c('B',3.6+.25+i*.07,'tick',.35)
json.dump(C,open('v2/cues.json','w'))
