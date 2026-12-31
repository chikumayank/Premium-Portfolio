import json,subprocess,sys,os,numpy as np,wave
m=json.load(open('p6/m10.json'));tot=m['total'];SR=48000;c={n:(t,d) for n,t,d in m['cuts']}
A=lambda n,o=0:c[n][0]+o;Z=lambda n,o=0:c[n][0]+c[n][1]+o
src=open('../v3/finish.py').read();HD=src.split("H='''")[1].split("'''")[0]
CY,BY,SY=1410,1330,1462
g=r'{\1c&H8FD87B&}';rd=r'{\1c&H5A5AF5&}';dim=r'{\1c&HA8A8A8&}'
E=[(A('spin1',.02),Z('spin1',-.02),'Cap2',BY,'iPhone becha?'),(A('away',.02),Z('away',-.02),'Big',BY,rd+'−₹13,721'),
(A('drop',.05),Z('drop',-.05),'Cap2',1290,'Business ke naam'),(A('drop',.05),Z('drop',-.05),'Cap2',1385,'pe liya tha na?'),
(A('px',.1),Z('px',-.05),'Big',BY,'₹1,79,900'),(A('px',.25),Z('px',-.05),'Sm',SY,'iPhone 18 Pro Max, 256 GB'),(A('px',.4),Z('px',-.05),'Sm2',1520,'apple.com/in, 31 Dec 2026. Inclusive of all taxes.'),
(A('open1',.05),Z('open4',-.05),'Big',BY,g+'₹27,442'),(A('open1',.2),Z('open4',-.05),'Sm',SY,'GST credit, if eligible business asset'),(A('open2',.3),Z('open4',-.05),'Sm',1530,'CGST ₹13,721 + SGST ₹13,721'),
(A('fly',.1),Z('fly',-.05),'Cap',CY,'Sounds like a great deal, right?'),
(A('cash',.05),Z('cash',-.05),'Big',BY,'₹60,000'),(A('cash',.2),Z('cash',-.05),'Sm',SY,'2.5 saal baad becha, plus GST'),
(A('iris',.05),Z('iris',-.05),'Big',BY,'₹10,800'),(A('iris',.2),Z('iris',-.05),'Sm',SY,'GST on resale'),
(A('glass',.05),Z('glass',-.03),'Cap2',BY,"But here’s the catch."),
(A('r5',.2),Z('r5',-.05),'CapU',1560,'Rule 40(2): har quarter credit 5% kam'),
(A('n2',.1),Z('n2',-.05),'Big',BY,g+'₹13,721'),(A('n2',.25),Z('n2',-.05),'Sm',SY,'Remaining credit: ₹27,442 ka 50%'),
(A('b2',.2),A('b2',2.2),'CapU',1560,'Section 18(6), CGST Act'),(A('b2',2.3),Z('b2',-.05),'CapU',1560,'Do rakam. Jo zyada, wo do.'),
(A('n1',.05),Z('n1',-.05),'Sm',1130,'GST on resale'),(A('n1',.1),Z('n1',-.05),'Cap2',1215,dim+'₹10,800'),(A('n1',.9),Z('n1',-.05),'Sm',1335,'Remaining credit'),(A('n1',.95),Z('n1',-.05),'Big',1445,g+'₹13,721'),
(A('close',.05),Z('close',-.05),'Big',BY,rd+'₹13,721'),(A('close',.2),Z('close',-.05),'Sm',SY,'GST liability'),(A('close',.5),Z('close',-.05),'Sm',1530,'CGST ₹6,861 + SGST ₹6,861 (rounded)'),
(A('eq1',.05),Z('grip',-.05),'Cap',CY,'Business laptop, camera: same rule.'),
(A('ph',.05),Z('ph',-.05),'Cap',1370,'Pehle hi bech diya?'),(A('ph',.7),Z('ph',-.05),'Cap',1455,'Jo kam diya, wo ab bhi dena hai.'),
(A('end',.1),Z('end',-.05),'Cap2',1290,'GST credit is'),(A('end',.4),Z('end',-.05),'Cap2',1385,'not a discount.'),(A('end',.7),Z('end',-.05),'Sm2',1490,'Resale price illustrative. Assumes full eligible ITC, capitalised asset, exactly 30 months.'),(A('end',.7),Z('end',-.05),'Sm2',1530,'Educational only. Views personal. Not affiliated with Apple.'),
(A('loop',.05),tot-.05,'Cap',1330,'“Company ke naam pe le le”'),(A('loop',.4),tot-.05,'Cap2',1430,'wale dost ko bhejo.')]
QS=[A('q8',.95+.4*k) for k in range(10)];ed=[A('q8',.1)]+QS+[Z('q8',-.05)]
E+=[(ed[k],ed[k+1],'Pct',BY,f'{100-5*k}%') for k in range(11)]
E+=[(A('q8',.3),QS[5],'Sm',SY,'5-year period. 1 mark = 1 quarter'),(QS[5]+.05,Z('q8',-.05),'Sm',SY,'2.5 years = 50% left')]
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
    x0=246+k*30;t1=QS[k] if k<10 else Z('q8',-.05);bx=lambda a,b,al,c:L.append(f'Dialogue: 2,{ts(a)},{ts(b)},Sm,,0,0,0,,{{\\an7\\pos({x0},1520)\\bord0\\1c&H{c}&\\1a&H{al}&\\fad(120,0)\\p1}}m 0 0 l 22 0 l 22 14 l 0 14')
    bx(A('q8',.1),t1,'00','1E8CFF')
    if k<10:bx(t1,Z('q8',-.05),'B0','FFFFFF')
open('t11.ass','w').write(HD+'\n'.join(L))
st=lambda s:f'{int(s//3600):02}:{int(s%3600//60):02}:{int(s%60):02},{int(s%1*1000):03}'
import re
E=[(a,b,s,y,re.sub(r'\{[^}]*\}','',x).replace('\\N',' ')) for a,b,s,y,x in E]
open('captions11.srt','w').write('\n'.join(f'{i+1}\n{st(a)} --> {st(b)}\n{x.split(chr(125))[-1]}\n' for i,(a,b,s,y,x) in enumerate(E)))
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
at('spin1',0,boom(),1);at('away',.0,boom(1.8,34),1.3);at('loop',.05,boom(1.6,40),.8);[put(A('away',.03+k*.18),scr(.16),.9,(-1)**k*.3) for k in range(8)];at('drop',.1,boom(2.4,34),1);at('drop',.2,air(1.4,.35),.6);at('px',.08,boom(1.4,46),.7);at('open1',0,metal(620),1);at('open1',.05,boom(1.8,40),.8)
for q in np.linspace(A('open1',.2),A('open4',.2),15):put(q,click(),.32,rg.uniform(-.6,.6));put(q,metal(rg.uniform(700,1700),.5),.4,rg.uniform(-.6,.6))
for k in range(9):put(A('cash',.1+k*.27),scr(.2),.7,(-1)**k*.3)
for n,d in(('r5',.75),('b2',.6),('b2',1.2),('b2',2.5)):at(n,d,scr(),.8)
for k,q in enumerate(QS):put(q,click(),1.1);put(q,boom(.7,70-3*k),.55);put(q,metal(520-22*k,.6),.7)
for n in('cash','iris','glass','n2','close'):at(n,.08,boom(1.8,40),.85)
at('n1',.08,click(),1);at('n1',.93,boom(1.8,40),1);at('eq1',.02,boom(1,52),.6);at('ph',.05,boom(1,52),.5)
z=X(2.4);bell=.08*sum(np.sin(2*np.pi*f*z) for f in(440,554.4,659.3))*np.exp(-1.7*z)*np.minimum(1,z/.02);at('n1',.95,bell);at('end',.5,bell);at('end',.05,boom(2.8,34),.9)
o*=np.minimum(1,(tot-y)/.2).clip(0)[:,None]
v='voice6.wav'
if os.path.exists(v):
    raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',v,'-af','loudnorm=I=-16','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)[:N];raw=np.pad(raw,(0,N-len(raw)));o=o*(.55-.35*np.clip(lp(np.abs(raw),7200)/.03,0,1))[:,None]+raw[:,None]
o=np.tanh(o*1.1);w=wave.open('a11.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*30000).astype('<i2').tobytes());w.close()
if '--audio' not in sys.argv: subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-i','p6/l10.txt','-i','a11.wav','-vf',"eq=contrast=1.05:saturation=1.04,vignette=PI/6,ass=t11.ass,noise=alls=5:allf=t",'-c:v','libx264','-preset','medium','-crf','18','-maxrate','12M','-bufsize','24M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-af','loudnorm=I=-15:TP=-2:LRA=11','-ar','48000','-c:a','aac','-b:a','224k','-movflags','+faststart','-t',str(tot),'final11.mp4'],check=True)
