import json,subprocess,sys,os,numpy as np,wave
m=json.load(open('p6/m.json'));tot=m['total'];SR=48000;c={n:(t,d) for n,t,d in m['cuts']}
A=lambda n,o=0:c[n][0]+o;Z=lambda n,o=0:c[n][0]+c[n][1]+o
src=open('../v3/finish.py').read();HD=src.split("H='''")[1].split("'''")[0]
CY,BY,SY=1410,1330,1462
E=[(A('spin',.15),Z('spin',-.05),'Cap',CY,'Business ke naam pe iPhone liya?'),(A('lid',.1),Z('lid',-.05),'Cap',CY,'Saath mein MacBook bhi?'),(A('hands',.05),Z('hands',-.03),'Big',BY,'₹3,14,800'),
(A('open1',.05),A('open3',.3),'Big',BY,'₹48,020'),(A('open1',.2),A('open3',.3),'Sm',SY,'Dono ki keemat mein itna GST'),(A('open3',.4),Z('open4',-.05),'Cap',CY,'Poora credit le liya. Badhiya.'),
(A('a1',.2),Z('a1',-.05),'CapU',1560,'Section 16. Yahan tak sab sahi.'),
(A('drop',.15),Z('drop',-.05),'Cap2',BY,'2 saal baad bech diya?'),
(A('eq1',.1),A('eq2',.55),'Cap',CY,'Phone, camera, machine.'),(A('eq2',.65),Z('eq3',-.05),'Cap',CY,'Har business asset par yahi rule.'),
(A('r5',.2),A('r5',1.7),'CapU',1560,'GST mein asset ki life: 5 saal.'),(A('r5',1.8),Z('r5',-.05),'CapU',1560,'Har quarter 5% kam.'),
(A('b2',.2),A('b2',2.2),'CapU',1560,'Pehle becha? Do rakam dekho.'),(A('b2',2.3),Z('b2',-.05),'CapU',1560,'Jo zyada, wahi dena hai.'),
(A('n2',.1),Z('n2',-.05),'Big',BY,'₹28,812'),(A('n2',.25),Z('n2',-.05),'Sm',SY,'1. Bacha hua credit: ₹48,020 ka 60%'),
(A('n1',.1),Z('n1',-.05),'Big',BY,'₹21,600'),(A('n1',.25),Z('n1',-.05),'Sm',SY,'2. Maan lo ₹1,20,000 mein becha: uska 18%'),
(A('close',.1),Z('close',-.05),'Big',BY,'₹28,812'),(A('close',.25),Z('close',-.05),'Sm',SY,'Zyada yahi hai. Yahi dena hoga.'),
(A('l4',.2),Z('l4',-.05),'CapU',1560,'Credit ledger se de sakte ho.'),(A('pad1',.1),Z('pad1',-.05),'Cap',CY,'Credit kam pada? Baaki cash.'),
(A('iris',.1),Z('iris',-.05),'Big',BY,'0%'),(A('iris',.25),Z('iris',-.05),'Sm',SY,'5 saal poore: purana credit wapas nahi'),(A('glass',.1),Z('glass',-.05),'Cap',CY,'Sirf sale price par GST.'),
(A('grip',.1),Z('grip',-.05),'Cap',CY,'Bechne se pehle'),(A('fly',.1),Z('fly',-.05),'Cap',CY,'invoice ki date dekh lo.'),
(A('end',.2),tot-.25,'Cap2',1290,'Headline samjho,'),(A('end',.6),tot-.25,'Cap2',1385,'paisa bachao.'),(A('end',1.0),tot-.25,'Sm2',1490,'Educational only, tax advice nahi. Views personal. Apple se affiliation nahi.')]
QS=[A('q8',1.1+.5*k) for k in range(8)];ed=[A('q8',.1)]+QS+[Z('q8',-.05)]
E+=[(ed[k],ed[k+1],'Pct',BY,f'{100-5*k}%') for k in range(9)]
E+=[(A('q8',.3),QS[3],'Sm',SY,'Bacha hua credit. Har dabba = 1 quarter'),(QS[3]+.05,Z('q8',-.05),'Sm',SY,'1 saal = 20% kam.  2 saal = 40% kam.')]
E.sort()
HD=HD.replace('Style: Sm,Inter Display SemiBold,32','Style: Sm,Inter Display SemiBold,40')
HD=HD.replace('[Events]','Style: Pct,Inter Display,190,&H00F2F6FA,0,&H00000000,&H00000000,-1,0,0,0,100,100,-5,0,1,0,0,5,0,0,0,1\nStyle: CapU,Inter Display SemiBold,60,&H00F2F6FA,0,&H00000000,&H00000000,0,0,0,0,100,100,-1,0,1,0,0,5,0,0,0,1\nStyle: Cap2,Inter Display,92,&H00F2F6FA,0,&H00000000,&H00000000,-1,0,0,0,100,100,-3,0,1,0,0,5,0,0,0,1\nStyle: Sm2,Inter Display SemiBold,30,&H18F2F6FA,0,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1\n[Events]')
ts=lambda s:f'{int(s//3600)}:{int(s%3600//60):02}:{s%60:05.2f}'
L=[]
for a,b,s,y,x in E:
    if s=='Pct':
        q=r'\fad(120,0)' if a<QS[0] else r'\fscx109\fscy109\t(0,170,\fscx100\fscy100)'
        L.append(f'Dialogue: 0,{ts(a)},{ts(b)},Pct,,0,0,0,,{{\\pos(540,{y})\\blur34\\bord16\\3a&H48&\\3c&H000000&\\1a&HFF&}}{x}');L.append(f'Dialogue: 1,{ts(a)},{ts(b)},Pct,,0,0,0,,{{\\pos(540,{y}){q}}}{x}');continue
    sh=r'\blur40\bord26\3a&H18&' if s=='CapU' else r'\blur34\bord16\3a&H48&'
    L.append(f'Dialogue: 0,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\pos(540,{y}){sh}\\3c&H000000&\\1a&HFF&\\fad(160,110)}}{x}');L.append(f'Dialogue: 1,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\move(540,{y+14},540,{y},0,320)\\blur7\\t(0,280,\\blur0.4)\\fad(160,110)}}{x}')
for k in range(20):
    x0=162+k*38;t1=QS[k] if k<8 else Z('q8',-.05);bx=lambda a,b,al,c:L.append(f'Dialogue: 2,{ts(a)},{ts(b)},Sm,,0,0,0,,{{\\an7\\pos({x0},1535)\\bord0\\1c&H{c}&\\1a&H{al}&\\fad(120,0)\\p1}}m 0 0 l 30 0 l 30 46 l 0 46')
    bx(A('q8',.1),t1,'00','1E8CFF')
    if k<8:bx(t1,Z('q8',-.05),'B0','FFFFFF')
open('t6.ass','w').write(HD+'\n'.join(L))
st=lambda s:f'{int(s//3600):02}:{int(s%3600//60):02}:{int(s%60):02},{int(s%1*1000):03}'
open('captions6.srt','w').write('\n'.join(f'{i+1}\n{st(a)} --> {st(b)}\n{x.split(chr(125))[-1]}\n' for i,(a,b,s,y,x) in enumerate(E)))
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
at=lambda n,d,g_,g=1,p=0:put(A(n,d),g_,g,p)
at('spin',0,boom(),.9);at('hands',.05,boom(1.6,42),.8);at('open1',0,metal(620),1);at('open1',.05,boom(1.8,40),.8)
for q in np.linspace(A('open1',.2),A('open4',.2),15):put(q,click(),.32,rg.uniform(-.6,.6));put(q,metal(rg.uniform(700,1700),.5),.4,rg.uniform(-.6,.6))
for n,d in(('a1',1.0),('a1',1.5),('a1',1.9),('r5',.75),('b2',.6),('b2',1.2),('b2',2.5),('l4',.5),('l4',1.2)):at(n,d,scr(),.8)
at('drop',.1,boom(2.4,34),1.1);at('drop',.2,air(1.4,.35),.6)
for n in('eq1','eq2','eq3'):at(n,.02,boom(1,52),.6)
for k,q in enumerate(QS):put(q,click(),1.1);put(q,boom(.7,70-3*k),.55);put(q,metal(520-22*k,.6),.7)
for n in('n2','n1','iris','close'):at(n,.1,boom(1.8,40),.85)
z=X(2.4);bell=.08*sum(np.sin(2*np.pi*f*z) for f in(440,554.4,659.3))*np.exp(-1.7*z)*np.minimum(1,z/.02);at('close',.15,bell);at('end',.6,bell);at('end',.05,boom(2.8,34),.9)
o*=np.minimum(1,(tot-y)/1.4).clip(0)[:,None]
v='voice6.wav'
if os.path.exists(v):
    raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',v,'-af','loudnorm=I=-16','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)[:N];raw=np.pad(raw,(0,N-len(raw)));o=o*(.55-.35*np.clip(lp(np.abs(raw),7200)/.03,0,1))[:,None]+raw[:,None]
o=np.tanh(o*1.1);w=wave.open('a6.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*30000).astype('<i2').tobytes());w.close()
if '--audio' not in sys.argv: subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-i','p6/l.txt','-i','a6.wav','-vf',"eq=contrast=1.05:saturation=1.04,vignette=PI/6,ass=t6.ass,noise=alls=5:allf=t",'-c:v','libx264','-preset','medium','-crf','18','-maxrate','12M','-bufsize','24M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-af','loudnorm=I=-15:TP=-2:LRA=11','-ar','48000','-c:a','aac','-b:a','224k','-movflags','+faststart','-t',str(tot),'final6.mp4'],check=True)
