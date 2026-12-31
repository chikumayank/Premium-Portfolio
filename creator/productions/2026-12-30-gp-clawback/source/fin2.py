import re,json,subprocess,sys,wave,numpy as np
m=json.load(open('m2.json'));tot=m['total'];c={n:(t,d) for n,t,d in m['cuts']};A=lambda n,o=0:c[n][0]+o;Z=lambda n,o=0:c[n][0]+c[n][1]+o
G='007BD88F';I='00E4F0F4';Rr='004B4BF0'
Y1,G1,R1,O1='E4F0F4','8FD87B','545CFF','3C96FF'
def k(c,x):return '{\\1c&H'+c+'&}'+x+'{\\1c&H'+Y1+'&}'
def B(n,x,s,col,o=.04):return [(A(n,o),Z(n,-.02),'Big',col,x),(A(n,o+.14),Z(n,-.02),'Sm',I,s)]
E=[*B('n500','₹20 crore','bonus mila',G),(A('car',.03),Z('car',-.02),'Cap',I,'Life set.'),*B('rn500','₹10 crore','“Wapas karo.”',Rr),
(A('title',.8),Z('title',-.02),'Cap',I,'Mazaak nahi hai.\\N'+k(O1,'Real rule hai.')),(A('env',.03),Z('env',-.02),'Cap',I,'A fund manager invests\\N'+k(O1,'other people’s money')),
(A('bund',.05),Z('bund',-.02),'Cap',I,'Profit hua?\\N'+k(G1,'Usually 20%')+' uska'),*B('cel','+₹100 cr','Startup 1: superhit',G),(A('key',.05),A('key',1.15),'Cap',I,k(G1,'₹20 crore')+' le liye'),(A('key',1.2),Z('key',-.02),'Cap',I,'Car bhi aa gayi'),
(A('on',.05),Z('on',-.02),'Cap',I,'Startup 2...'),(A('off',.4),Z('off',-.02),'Cap',Rr,'band.'),*B('closed','−₹50 cr','Startup 2: loss',Rr),(A('tie',.05),Z('tie',-.02),'Cap',I,'Ab '+k(O1,'total profit')+'\\Nkitna bacha?'),
*B('sum1','₹50 cr','₹100 cr − ₹50 cr',I),*B('sum2','₹10 cr','20% of ₹50 cr. Bas itna banta tha.',G),(A('tie2',.03),Z('tie2',-.02),'Cap',I,'But already took\\N'+k(R1,'₹20 crore')),
(A('renv',.05),Z('renv',-.02),'Cap',I,'Extra '+k(R1,'₹10 crore')+'\\Nback to investors'),(A('ph1',.05),Z('ph1',-.02),'Cap',I,'Your '+k(O1,'joining bonus')+'\\Nbhi same hai'),(A('ph2',.03),Z('ph2',-.02),'Cap',I,'Jaldi chhoda?\\NHR can ask for it back'),
(A('end1',.03),Z('end1',-.02),'Cap',I,'Paisa account mein aana'),(A('end2',.03),Z('end2',-.02),'Cap',I,'and paisa aapka hona...\\N'+k(O1,'two different things')),
(A('rip',.03),Z('rip',-.02),'Cap',I,'Kabhi bonus wapas kiya?\\N'+k(O1,'Comment karo')),
(A('sum1',.3),Z('sum2'),'Tiny',I,'Simplified example. Fees, hurdle and tax ignored.'),(A('end2',.3),Z('rip'),'Tiny',I,'Educational only. Views are personal.')]
ts=lambda s:f'{int(s//3600)}:{int(s%3600//60):02}:{s%60:05.2f}'
st=lambda n,f,z,b:f'Style: {n},{f},{z},&H00FFFFFF,0,&H00000000,&H00000000,{b},0,0,0,100,100,-1,0,1,0,0,5,60,60,0,1\n'
L='[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'+st('Cap','Inter Display Black',86,0)+st('Big','Inter Display Black',200,0)+st('Sm','Inter Display SemiBold',58,0)+st('Tiny','Inter Display SemiBold',30,0)+'\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
Y=dict(Cap=1360,Big=1250,Sm=1395,Tiny=1500)
for a,b,s,col,x in E:
    y=Y[s]+(170 if A('closed')<=a<Z('closed') else 0);L+=f'Dialogue: 0,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\pos(540,{y})\\blur30\\bord18\\3c&H000000&\\3a&H40&\\1a&HFF&\\fad(90,60)}}{re.sub(r'\{[^}]*\}','',x)}\n'
    pop=r'\fscx84\fscy84\t(0,110,\fscx104\fscy104)\t(110,190,\fscx100\fscy100)' if s!='Tiny' else ''
    L+=f'Dialogue: 1,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\pos(540,{y})\\1c&H{col[2:]}&{pop}\\fad(80,60)}}{x}\n'
open('t2.ass','w').write(L)
q=lambda s:f'{int(s//3600):02}:{int(s%3600//60):02}:{int(s%60):02},{int(s%1*1000):03}'
open('captions2.srt','w').write('\n'.join(f'{i+1}\n{q(a)} --> {q(b)}\n{re.sub(r'\{[^}]*\}','',x).replace(chr(92)+'N',' ')}\n' for i,(a,b,s,_,x) in enumerate(sorted(E,key=lambda q:q[0]))))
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
put(A('n500'),boom(1.6,44),1)
for q in range(9):put(A('n500',.05+q*.24),rustle(.22),1.7,(-1)**q*.3);put(A('rn500',.05+q*.24),rustle(.22)[::-1],1.8,(-1)**q*.3)
put(A('car',.02),boom(1.2,52),.6);put(A('rn500',-.35),swell(.4),.9);put(A('rn500',.02),boom(2.2,33),1.3);put(A('title',.35),boom(2.4,34),1.2);put(A('env',.4),rustle(1.4),1.5)
z=X(2.2)
for q in(523.3,659.3,784):put(A('cel',.04),.05*np.sin(2*np.pi*q*z)*np.exp(-2.2*z)*np.minimum(1,z/.01))
put(A('cel',.03),boom(1.2,56),.7);put(A('key',1.6),keys(),1.1);put(A('off',.1),click(300),2.2);put(A('off',.1),boom(1,60),.9);put(A('closed',.03),boom(2,34),1.1)
for n in('sum1','sum2','tie2','bund'):put(A(n,.03),boom(1.1,52),.6);put(A(n,.03),click(1200),.6)
put(A('renv',.6),rustle(1.4)[::-1],1.5);put(A('renv',.03),boom(1.6,38),.9);put(A('ph1',.25),buzz(),.8);put(A('ph1',.8),buzz(),.8);put(A('ph2',.05),boom(1.2,48),.6)
tr=tear(1.05);put(A('end1'),rustle(1.4)[::-1],1.4);put(A('end2',.9),tr[::-1],.7);put(A('end2',1.9),swell(.7),.7);put(A('rip',.85),tr,.9)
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
w=wave.open('a2.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*30000).astype('<i2').tobytes());w.close()
def enc(lst,vf,out):return subprocess.Popen(['ffmpeg','-v','error','-y','-threads','2','-f','concat','-i',lst,'-i','a2.wav','-vf',vf,'-c:v','libx264','-preset','fast','-crf','18','-maxrate','14M','-bufsize','28M','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-af','highshelf=f=9000:g=-6,acompressor=threshold=-20dB:ratio=5:attack=2:release=120:makeup=4,lowpass=f=14000,alimiter=limit=0.5:level=false:attack=1','-ar','48000','-c:a','aac','-b:a','192k','-movflags','+faststart','-t',str(tot),out])
s=open('l.txt').read();open('/dev/null','w').write(''.join(s.replace(f'p/{n}.mp4',f'p/{n}.mp4') for _ in [0]) if 0 else s.replace("p/title.mp4","p/title_t.mp4").replace("p/env.mp4","p/env_t.mp4").replace("p/renv.mp4","p/renv_t.mp4"))
V='vignette=PI/5,noise=alls=5:allf=t'
P=[enc('l2t.txt',V+',ass=t2.ass','final2.mp4')]+([enc('l2.txt',V,'clean2.mp4')] if '--clean' in sys.argv else []);[p.wait() for p in P];print(tot)
