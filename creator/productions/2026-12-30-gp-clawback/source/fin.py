import json,subprocess,sys,wave,numpy as np
m=json.load(open('m.json'));tot=m['total'];c={n:(t,d) for n,t,d in m['cuts']};A=lambda n,o=0:c[n][0]+o;Z=lambda n,o=0:c[n][0]+c[n][1]+o
G='007BD88F';I='00E4F0F4';Rr='004B4BF0'
E=[(A('rip',1.3),Z('hold'),'Cap',I,'Deal phat gayi. Painful.'),(A('rthrow',.05),Z('rrip'),'Cap',I,'But what\u2019s worse than this?'),
(A('key',.15),A('key',1.1),'Cap',I,'Cheque clears.'),(A('key',1.15),Z('key'),'Cap',I,'You buy a car.'),(A('rkey',.02),Z('rkey'),'Cap',Rr,'2 saal baad: \u201cPaisa wapas.\u201d'),
(A('title',.9),Z('title'),'Cap',I,'In venture capital, ye sach hai.'),(A('env',.05),Z('env'),'Cap',I,'A fund manager invests\\Nother people\u2019s money.'),
(A('bund',.1),Z('bund'),'Cap',I,'Profit hua? Usually 20% uska.'),
(A('cel',.05),Z('cel'),'Big',G,'+\u20b9100 cr'),(A('cel',.2),Z('cel'),'Sm',I,'Startup 1: superhit profit'),(A('n500',.05),Z('n500'),'Big',G,'\u20b920 cr'),(A('n500',.2),Z('n500'),'Sm',I,'Manager ka 20%. Le liya.'),
(A('car',.05),Z('car'),'Cap',I,'Car, ghar, sab set.'),(A('on',.1),Z('on'),'Cap',I,'Startup 2...'),(A('off',.4),Z('off'),'Cap',I,'band.'),
(A('closed',.05),Z('closed'),'Big',Rr,'\u2212\u20b950 cr'),(A('closed',.15),Z('closed'),'Sm',I,'Startup 2: loss'),(A('tie',.15),Z('tie'),'Cap',I,'Ab total profit kitna bacha?'),
(A('sum1',.05),Z('sum1'),'Big',I,'\u20b950 cr'),(A('sum1',.2),Z('sum1'),'Sm',I,'\u20b9100 cr \u2212 \u20b950 cr'),(A('sum2',.05),Z('sum2'),'Big',G,'\u20b910 cr'),(A('sum2',.2),Z('sum2'),'Sm',I,'20% of \u20b950 cr. Bas itna banta tha.'),
(A('tie2',.05),Z('tie2'),'Cap',I,'But the manager\\Nalready took \u20b920 cr.'),(A('rn500',.05),Z('rn500'),'Big',Rr,'\u2212\u20b910 cr'),(A('rn500',.2),Z('rn500'),'Sm',I,'Extra paisa wapas, to the investors'),
(A('renv',.1),Z('renv'),'Cap',I,'Bas, yahi hai clawback.'),(A('ph1',.1),Z('ph1'),'Cap',I,'Joining bonus bhi aisa hi hai.'),(A('ph2',.05),Z('ph2'),'Cap',I,'Leave early,\\NHR may want it back.'),
(A('end1',.05),Z('end1'),'Cap',I,'Paisa account mein aana,'),(A('end2',.02),Z('end2',-.15),'Cap',I,'aur tumhara hona...\\Ntwo different things.'),
(A('sum1',.3),Z('sum2'),'Tiny',I,'Simplified example. Fees, hurdle and tax ignored.')]
ts=lambda s:f'{int(s//3600)}:{int(s%3600//60):02}:{s%60:05.2f}'
st=lambda n,f,z,b:f'Style: {n},{f},{z},&H00FFFFFF,0,&H00000000,&H00000000,{b},0,0,0,100,100,-1,0,1,0,0,5,60,60,0,1\n'
L='[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'+st('Cap','Inter Display',78,-1)+st('Big','Inter Display Black',190,0)+st('Sm','Inter Display SemiBold',56,0)+st('Tiny','Inter Display SemiBold',28,0)+'\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
Y=dict(Cap=1390,Big=1270,Sm=1410,Tiny=1490)
for a,b,s,col,x in E:
    y=Y[s]+(170 if A('closed')<=a<Z('closed') else 0);L+=f'Dialogue: 0,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\pos(540,{y})\\blur30\\bord18\\3c&H000000&\\3a&H40&\\1a&HFF&\\fad(90,60)}}{x}\n'
    pop=r'\fscx112\fscy112\t(0,150,\fscx100\fscy100)' if s=='Big' else ''
    L+=f'Dialogue: 1,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\pos(540,{y})\\1c&H{col[2:]}&{pop}\\fad(80,60)}}{x}\n'
open('t.ass','w').write(L)
q=lambda s:f'{int(s//3600):02}:{int(s%3600//60):02}:{int(s%60):02},{int(s%1*1000):03}'
open('captions.srt','w').write('\n'.join(f'{i+1}\n{q(a)} --> {q(b)}\n{x.replace(chr(92)+"N"," ")}\n' for i,(a,b,s,_,x) in enumerate(sorted(E))))
# sound: everything synthesised here
SR=48000;N=int(tot*SR);o=np.zeros((N,2));r=np.random.default_rng(3);X=lambda d:np.arange(int(d*SR))/SR
def lp(x,k):return np.convolve(x,np.ones(k)/k,'same')
def put(t,x,g=1,p=0):
    i=int(max(0,t)*SR);x=x[:max(0,N-i)];o[i:i+len(x),0]+=x*g*(1-max(0,p));o[i:i+len(x),1]+=x*g*(1+min(0,p))
def tear(d):  # crackle of many small fibres breaking
    z=X(d);n=r.standard_normal(len(z));n=n-lp(n,9);cr=np.repeat(r.random(len(z)//90+1)**3,90)[:len(z)];return .55*n*cr*np.minimum(1,z/.03)*np.minimum(1,(d-z)/.06)*(.5+.8*z/d)
def boom(d=1.6,f=44):z=X(d);return .55*np.sin(2*np.pi*(f*z+14*(1-np.exp(-9*z))))*np.exp(-3.2*z)*np.minimum(1,z/.004)
def swell(d):z=X(d);n=lp(r.standard_normal(len(z)),14);return .5*n*(z/d)**3
def click(f=1900):z=X(.09);return .35*(np.sin(2*np.pi*f*z)*np.exp(-70*z)+.4*r.standard_normal(len(z))*np.exp(-160*z))
def keys(d=.7):
    y=np.zeros(int(d*SR))
    for _ in range(9):
        i=int(r.random()*d*.6*SR);z=X(d)[:len(y)-i];f=r.uniform(3200,7600);y[i:]+=.07*np.sin(2*np.pi*f*z)*np.exp(-22*z)
    return y
def rustle(d):z=X(d);n=r.standard_normal(len(z));n=n-lp(n,20);return .12*n*np.abs(np.sin(2*np.pi*7*z+r.random()))**4*np.sin(np.pi*z/d)
def buzz():z=X(.42);return .2*np.sign(np.sin(2*np.pi*165*z))*np.minimum(1,z/.02)*np.minimum(1,(.42-z)/.03)
tr=tear(1.05);put(A('rip',.85),tr,.9);put(A('throw',.45),rustle(.9),1.4);put(A('hold'),boom(1.2,50),.7)
put(A('rthrow'),rustle(.6)[::-1],1.4);put(A('rrip',.02),tr[::-1],.8);put(A('rrip',.55),swell(.62),.8)
put(A('key',1.6),keys(),1.1);put(A('key',2.0),click(900),.6);put(A('rkey',.1),keys()[::-1],1.2);put(A('rkey',0),boom(1.4,40),.9);put(A('rkey',.7),swell(.8),.9)
put(A('title',.35),boom(2.4,34),1.2);put(A('env',.4),rustle(1.4),1.5);put(A('env',1.4),click(500),.6)
for n in('cel','n500'):put(A(n,.03),boom(1.2,56),.7)
for k in range(9):put(A('n500',.15+k*.23),rustle(.22),1.7,(-1)**k*.3)
z=X(2.2)
for f in(523.3,659.3,784):put(A('cel',.05),.05*np.sin(2*np.pi*f*z)*np.exp(-2.2*z)*np.minimum(1,z/.01))
put(A('off',.1),click(300),2.2);put(A('off',.1),boom(1.0,60),.9);put(A('closed',.03),boom(2,34),1.1)
for n in('sum1','sum2','tie2'):put(A(n,.03),boom(1.1,52),.6);put(A(n,.03),click(1200),.6)
for k in range(9):put(A('rn500',.12+k*.23),rustle(.22)[::-1],1.8,(-1)**k*.3)
put(A('rn500',.02),boom(1.8,36),1.1);put(A('renv',.6),rustle(1.4)[::-1],1.5);put(A('renv',1.9),swell(.9),.7)
put(A('ph1',.25),buzz(),.8);put(A('ph1',.8),buzz(),.8);put(A('ph2',.05),boom(1.2,48),.6)
put(A('end1'),rustle(1.4)[::-1],1.4);put(A('end2',.9),tear(1.5)[::-1],.8);put(A('end2',1.9),swell(.7),.8)
# low pulse bed that stops dead when startup 2 shuts
y=np.arange(N)/SR;bed=np.zeros(N)
for i in range(int(tot/4)+1):
    f=(55,49,43.65,49)[i%4];z=X(4.4);en=np.minimum(1,z/.5)*np.minimum(1,(4.4-z)/.5);s=en*(.09*np.sin(2*np.pi*f*z)+.05*np.sin(4*np.pi*f*z)+.022*np.sin(6*np.pi*f*z+1)+.012*np.sin(8*np.pi*f*z))
    j=int(i*4*SR);s=s[:N-j];bed[j:j+len(s)]+=s
beat=np.zeros(N)
for t in np.arange(A('title'),tot-1,.6):
    if A('off')<t+.1<A('tie'):continue
    h=.05*r.standard_normal(int(.05*SR))*np.exp(-90*X(.05));j=int(t*SR);h=h[:N-j];beat[j:j+len(h)]+=h
g=np.where((y>A('off',.1))&(y<A('closed')),0,1.);g=lp(g,900);o+=((bed+beat)*g)[:,None]
mute=(y>A('off',.75))&(y<A('closed'));o[mute]*=.05
o*=np.minimum(1,(tot-y)/.25).clip(0)[:,None];o=np.tanh(o*1.2)
w=wave.open('a.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*30000).astype('<i2').tobytes());w.close()
def enc(lst,vf,out):return subprocess.Popen(['ffmpeg','-v','error','-y','-threads','2','-f','concat','-i',lst,'-i','a.wav','-vf',vf,'-c:v','libx264','-preset','fast','-crf','18','-maxrate','14M','-bufsize','28M','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-af','highshelf=f=9000:g=-6,acompressor=threshold=-20dB:ratio=5:attack=2:release=120:makeup=4,lowpass=f=14000,alimiter=limit=0.5:level=false:attack=1','-ar','48000','-c:a','aac','-b:a','192k','-movflags','+faststart','-t',str(tot),out])
s=open('l.txt').read();open('lt.txt','w').write(''.join(s.replace(f'p/{n}.mp4',f'p/{n}.mp4') for _ in [0]) if 0 else s.replace("p/title.mp4","p/title_t.mp4").replace("p/env.mp4","p/env_t.mp4").replace("p/renv.mp4","p/renv_t.mp4"))
V='vignette=PI/5,noise=alls=5:allf=t'
P=[enc('lt.txt',V+',ass=t.ass','final.mp4')]+([enc('l.txt',V,'clean.mp4')] if '--clean' in sys.argv else []);[p.wait() for p in P];print(tot)
