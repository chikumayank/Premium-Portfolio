import json,subprocess,sys,os,numpy as np,wave
m=json.load(open('p/m.json'));tot=m['total'];SR=48000;c={n:(t,d) for n,t,d in m['cuts']}
A=lambda n,o=0:c[n][0]+o;Z=lambda n,o=0:c[n][0]+c[n][1]+o
src=open('../v3/finish.py').read();HD=src.split("H='''")[1].split("'''")[0]
CY,BY,SY=1410,1330,1462
E=[(A('spin',.3),A('lid',.55),'Cap',CY,'iPhone aur MacBook.'),(A('lid',.65),Z('hands',-.08),'Big',BY,'₹3,14,800'),(A('lid',.8),Z('hands',-.08),'Sm',SY,'Dono ka MRP'),
(A('open1',.05),Z('open2'),'Cap',CY,'Lekin iske andar'),(A('open3',.05),Z('open4',-.05),'Cap',CY,'₹48,020 sirf GST hai.'),
(A('pb',.25),A('pb',1.75),'CapU',1560,'iPhone 18 Pro. Apple India ki site.'),(A('pb',1.85),Z('pb',-.05),'CapU',1560,'₹1,64,900 se shuru.'),
(A('desk',.1),A('pad1',.15),'Cap',CY,'Aur MacBook Air?'),(A('pad1',.25),Z('pad2',-.05),'Big',BY,'₹1,49,900'),(A('pad1',.4),Z('pad2',-.05),'Sm',SY,'MRP, tax ke saath. apple.com/in, 29 Dec 2026'),
(A('r0',.2),Z('r0',-.05),'CapU',1560,'Government notification 9/2025.'),(A('r1',.3),Z('r1',-.05),'CapU',1560,'8517, yaani phone.'),(A('r2',.3),Z('r2',-.05),'CapU',1560,'8471, yaani laptop.'),
(A('iris',.1),Z('iris',-.05),'Big',BY,'18%'),(A('iris',.25),Z('iris',-.05),'Sm',SY,'9% central GST + 9% state GST'),
(A('glass',.08),Z('glass',-.03),'Big',BY,'÷ 118 × 18'),(A('glass',.2),Z('glass',-.03),'Sm',SY,'MRP ke andar ka GST nikalne ka formula'),
(A('slice',1.9),Z('slice',-.05),'Cap',1590,'iPhone mein itna GST.'),(A('ms',1.4),Z('ms',-.05),'Cap',1500,'MacBook mein itna.'),
(A('close',.2),Z('close',-.05),'Big',BY,'₹48,020'),(A('close',.35),Z('close',-.05),'Sm',SY,'Dono ka total GST'),
(A('top',.1),Z('top',-.03),'Cap',CY,'Business ke liye kharida?'),(A('touch',.05),Z('touch',-.03),'Cap',CY,'GST registered ho?'),
(A('a1',.3),A('a1',2.3),'CapU',1560,'CGST Act, Section 16.'),(A('a1',2.4),Z('a1',-.05),'CapU',1560,'Ye GST credit ban sakta hai.'),
(A('join',.5),Z('join',-.05),'Cap',1590,'Toh asli cost?'),(A('back',.05),Z('back',-.05),'Big',BY,'₹2,66,780'),(A('back',.2),Z('back',-.05),'Sm',SY,'100% business use, regular GST scheme par'),
(A('surf',.1),Z('surf',-.05),'Cap',CY,'Catch 1. Personal use?'),(A('a2',.25),Z('a2',-.05),'CapU',1560,'Credit zero.'),(A('a3',.25),Z('a3',-.05),'CapU',1560,'Mixed use? Sirf business hissa.'),
(A('b1',.2),A('b1',1.55),'CapU',1560,'Taxable aur exempt, dono mein use?'),(A('b1',1.65),Z('b1',-.05),'CapU',1560,'Rule 43. Credit 60 mahine mein bantega.'),
(A('n1',.1),A('n1',1.45),'Big',BY,r'{\fs128}₹48,020 ÷ 60'),(A('n1',1.55),Z('n1',-.05),'Big',BY,'₹800'),(A('n1',1.7),Z('n1',-.05),'Sm',SY,'Har mahine. Isme se exempt wala hissa wapas.'),
(A('b2',.2),A('b2',2.1),'CapU',1560,'Catch 2. Pehle bech diya?'),(A('b2',2.2),Z('b2',-.05),'CapU',1560,'Toh bacha hua credit wapas.'),
(A('n2',.1),Z('n2',-.05),'Big',BY,'₹28,812'),(A('n2',.25),A('n2',1.6),'Sm',SY,'2 saal baad becha: ₹48,020 ka 60%'),(A('n2',1.7),Z('n2',-.05),'Sm',SY,'Ya sale price par GST. Jo zyada ho.'),
(A('a4',.25),A('a4',2.25),'CapU',1560,'Catch 3. GST pe depreciation liya?'),(A('a4',2.35),Z('a4',-.05),'CapU',1560,'Toh uska credit nahi.'),
(A('pn',.25),A('pn',2.1),'CapU',1560,'Catch 4. Apple ke offers.'),(A('pn',2.2),Z('pn',-.05),'CapU',1560,'Business customers ko nahi milte.'),
(A('grip',.1),Z('grip',-.03),'Cap',CY,'GSTIN sahi daalo.'),(A('fly',.1),Z('fly',-.05),'Cap',CY,'Invoice sambhalo.'),
(A('end',.25),tot-.25,'Cap2',1290,'Headline samjho,'),(A('end',.7),tot-.25,'Cap2',1385,'paisa bachao.'),(A('end',1.2),tot-.25,'Sm2',1490,'Educational only, tax advice nahi. Views personal. Apple se affiliation nahi.')]
HD=HD.replace('Style: Sm,Inter Display SemiBold,32','Style: Sm,Inter Display SemiBold,40')
HD=HD.replace('[Events]','Style: CapU,Inter Display SemiBold,60,&H00F2F6FA,0,&H00000000,&H00000000,0,0,0,0,100,100,-1,0,1,0,0,5,0,0,0,1\nStyle: Cap2,Inter Display,92,&H00F2F6FA,0,&H00000000,&H00000000,-1,0,0,0,100,100,-3,0,1,0,0,5,0,0,0,1\nStyle: Sm2,Inter Display SemiBold,30,&H18F2F6FA,0,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1\n[Events]')
ts=lambda s:f'{int(s//3600)}:{int(s%3600//60):02}:{s%60:05.2f}'
L=[]
for a,b,s,y,x in E:
    sh=r'\blur40\bord26\3a&H18&' if s=='CapU' else r'\blur34\bord16\3a&H48&'
    L.append(f'Dialogue: 0,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\pos(540,{y}){sh}\\3c&H000000&\\1a&HFF&\\fad(160,110)}}{x}');L.append(f'Dialogue: 1,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\move(540,{y+14},540,{y},0,320)\\blur7\\t(0,280,\\blur0.4)\\fad(160,110)}}{x}')
open('t.ass','w').write(HD+'\n'.join(L))
st=lambda s:f'{int(s//3600):02}:{int(s%3600//60):02}:{int(s%60):02},{int(s%1*1000):03}'
open('captions.srt','w').write('\n'.join(f'{i+1}\n{st(a)} --> {st(b)}\n{x.split(chr(125))[-1]}\n' for i,(a,b,s,y,x) in enumerate(E)))
N=int(tot*SR);o=np.zeros((N,2));rg=np.random.default_rng(5);X=lambda d:np.arange(int(d*SR))/SR
exec(src[src.index('lp=lambda') if 'lp=lambda' in src else 0:].split('\n')[0].replace(';lp','\nlp') if 0 else "lp=lambda x,k:np.convolve(x,np.ones(k)/k,'same')")
exec(src[src.index('def put('):src.index('y=np.arange(N)/SR')])
y=np.arange(N)/SR
def scr(d=.5):q=X(d);return .20*lp(rg.standard_normal(len(q)),3)*(np.sin(np.pi*q/d)**.6)*(1+.35*np.sin(2*np.pi*31*q))
# slow four-chord pad under everything, thinner in the law section
ch=[(55,110,164.8,220,261.6),(43.65,87.3,174.6,220,261.6),(65.4,130.8,196,246.9,329.6),(49,98,146.8,196,293.7)]
for i in range(int(tot/7)+1):
    q=X(8.6);en=np.minimum(1,q/1.8)*np.minimum(1,np.maximum(0,8.6-q)/1.8)
    for j,f in enumerate(ch[i%4]):
        w=en*(np.sin(2*np.pi*f*q+j)+.35*np.sin(4*np.pi*f*q)*np.exp(-q/3)+.12*np.sin(6*np.pi*f*q));put(i*7,.026*w*(1.5 if j==0 else 1),1,(-.5,.5,-.3,.3,0)[j])
    for k in range(7):  # soft felt notes
        z=X(2.2);f=ch[i%4][2+(k*2)%3]*2;put(i*7+k+.02,.035*(np.sin(2*np.pi*f*z)+.3*np.sin(4*np.pi*f*z))*np.exp(-2.6*z)*np.minimum(1,z/.006),1,rg.uniform(-.4,.4))
put(0,.02*lp(rg.standard_normal(N),60),1.4)
for n,(t,d) in c.items():
    if t:put(max(0,t-.26),air(.46),.32)
at=lambda n,d,f,g=1,p=0:put(A(n,d),f,g,p)
at('spin',0,boom(),.9);at('lid',.65,boom(1.6,42),.8);at('open1',0,metal(620),1)
for q in np.linspace(A('open1',.2),A('open4',.2),15):put(q,click(),.32,rg.uniform(-.6,.6));put(q,metal(rg.uniform(700,1700),.5),.4,rg.uniform(-.6,.6))
at('open3',.05,boom(1.8,40),.8)
for n,d in(('pb',1.2),('r0',.9),('r1',.5),('r2',.4),('a1',1.0),('a1',1.5),('a1',1.9),('a2',.7),('a3',.5),('a3',1.0),('b1',.8),('b2',.6),('b2',1.2),('b2',2.5),('a4',.6),('a4',2.0),('pn',.8),('pn',2.3)):at(n,d,scr(),.8)
for n,d in(('pad1',.25),('iris',.1),('glass',.08),('close',.2),('back',.05),('n1',.1),('n1',1.55),('n2',.1)):at(n,d,boom(1.8,40),.8)
at('glass',.3,rise(1.6),.8);at('slice',.55,metal(410,1.6),1.3);at('slice',.6,air(1.4,.35),.7);at('slice',1.2,boom(2.6,34),1.1);at('ms',.4,metal(330,1.6),1.2);at('ms',.4,air(1.2,.35),.7);at('ms',.95,boom(2.4,36),1)
at('close',1.55,click(),1);at('close',1.55,boom(.8,60),.5);at('join',.3,air(1.6,.8),.8);at('join',1.75,metal(520,1),1.1);at('join',1.75,click(),.9)
z=X(2.4);bell=.08*sum(np.sin(2*np.pi*f*z) for f in(440,554.4,659.3))*np.exp(-1.7*z)*np.minimum(1,z/.02);at('back',.05,bell);at('end',.7,bell);at('end',.05,boom(2.8,34),.9)
for n in('surf','b2','a4','pn'):at(n,.02,boom(1.4,46),.6)
for q in(.15,.4,.62,.9):at('hands',q,click(),.2,rg.uniform(-.3,.3))
o*=np.minimum(1,(tot-y)/1.4).clip(0)[:,None]
v='voice.wav'
if os.path.exists(v):
    raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',v,'-af','loudnorm=I=-16','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)[:N];raw=np.pad(raw,(0,N-len(raw)));o=o*(.55-.35*np.clip(lp(np.abs(raw),7200)/.03,0,1))[:,None]+raw[:,None]
o=np.tanh(o*1.1);w=wave.open('a.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*30000).astype('<i2').tobytes());w.close()
if '--audio' not in sys.argv: subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-i','p/l.txt','-i','a.wav','-vf',"eq=contrast=1.05:saturation=1.04,vignette=PI/6,ass=t.ass,noise=alls=5:allf=t",'-c:v','libx264','-preset','medium','-crf','18','-maxrate','12M','-bufsize','24M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-af','loudnorm=I=-15:TP=-2:LRA=11','-ar','48000','-c:a','aac','-b:a','224k','-movflags','+faststart','-t',str(tot),'final.mp4'],check=True)
