import json,subprocess,numpy as np,wave
m=json.load(open('p/m.json'));tot=m['total'];SR=48000
ts=lambda s:f'{int(s//3600)}:{int(s%3600//60):02}:{s%60:05.2f}'
H='''[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Big,Inter Display,196,&H00F2F6FA,0,&H00000000,&H00000000,-1,0,0,0,100,100,-9,0,1,0,0,5,0,0,0,1
Style: Cap,Inter Display SemiBold,60,&H00F2F6FA,0,&H00000000,&H00000000,0,0,0,0,100,100,-1,0,1,0,0,5,0,0,0,1
Style: Sm,Inter Display SemiBold,32,&H30F2F6FA,0,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
'''
E=[(.25,2.2,'Big',1330,'₹1,64,900'),(.4,2.2,'Sm',1455,'iPhone 18 Pro, MRP. apple.com/in, 29 Dec 2026'),
(2.3,3.85,'Cap',1410,'Ab isko kholte hain.'),(3.95,5.7,'Cap',1410,'Iske andar kya chhupa hai?'),(7.35,8.95,'Cap',1590,'Itna sirf GST hai.'),
(9.1,11.45,'Big',1330,'₹1,49,900'),(9.2,11.45,'Sm',1455,'MacBook Air, MRP. apple.com/in, 29 Dec 2026'),(11.55,12.55,'Cap',1410,'Isme ₹22,866 GST.'),
(12.65,14.6,'Cap',1370,'Business ke liye liya?'),(13.35,14.6,'Cap',1450,'Ye GST credit ban sakta hai.')]
L=[]
for a,b,s,y,x in E:
    d=r'{\pos(540,%d)\blur34\bord16\3c&H000000&\3a&H50&\1a&HFF&\fad(180,120)}'%y;L.append(f'Dialogue: 0,{ts(a)},{ts(b)},{s},,0,0,0,,{d}{x}')
    f=r'{\move(540,%d,540,%d,0,350)\blur8\t(0,300,\blur0.4)\fad(180,120)}'%(y+16,y);L.append(f'Dialogue: 1,{ts(a)},{ts(b)},{s},,0,0,0,,{f}{x}')
open('t.ass','w').write(H+'\n'.join(L))
# sound: room tone, low pulses, metal and air. No beat.
N=int(tot*SR);o=np.zeros((N,2));rg=np.random.default_rng(5);X=lambda d:np.arange(int(d*SR))/SR;lp=lambda x,k:np.convolve(x,np.ones(k)/k,'same')
def put(t,y,g=1,p=0):
    a=int(t*SR);w=min(len(y),N-a)
    if a>=0 and w>0:o[a:a+w,0]+=y[:w]*g*(1-max(0,p));o[a:a+w,1]+=y[:w]*g*(1+min(0,p))
def boom(d=2.2,f=36):y=X(d);return np.tanh(1.5*np.sin(2*np.pi*(f*y+45*(1-np.exp(-14*y))/14))*np.exp(-2.3*y))*.8+lp(rg.standard_normal(len(y)),30)*np.exp(-9*y)*.7
def air(d,pk=.6):y=X(d);n=lp(rg.standard_normal(len(y)),8);return .5*n*np.where(y<pk*d,(y/(pk*d))**2.2,np.maximum(0,(d-y)/(d*(1-pk)))**1.6)
def metal(f,d=1.1):y=X(d);return .10*sum(np.sin(2*np.pi*f*r*y+r)*np.exp(-(4+2.5*i)*y) for i,r in enumerate((1,2.32,3.61,5.13,6.77)))*(1+.4*rg.standard_normal(len(y))*np.exp(-60*y))
def click():y=X(.05);return .5*(rg.standard_normal(len(y))*np.exp(-160*y)+np.sin(2*np.pi*2300*y)*np.exp(-120*y)*.5)
def rise(d):y=X(d);return (.25*lp(rg.standard_normal(len(y)),4)+.14*np.sin(2*np.pi*(70*y+95*y*y/d)))*(y/d)**2.5
y=np.arange(N)/SR
for f,p in((55,-.4),(82.4,.4),(110.3,-.2),(164.8,.2)):put(0,.035*np.sin(2*np.pi*f*y+.8*np.sin(2*np.pi*.13*y+f))*(.75+.25*np.sin(2*np.pi*.21*y+f)),1,p)
put(0,.03*lp(rg.standard_normal(N),60),1.5)
for s,t,d in m['cuts']:
    if t:put(t-.28,air(.5),.5)
put(0,boom(),.9);put(1.2,air(1.3,.75),.7);put(2.21,metal(620),1);put(2.21,boom(1.2,48),.5)
for t in(2.45,2.62,2.8,2.95,3.12,3.3,3.41,3.6,3.72,3.88,4.02,4.2,4.4,4.62):put(t,click(),.35,rg.uniform(-.6,.6));put(t,metal(rg.uniform(700,1700),.5),.45,rg.uniform(-.6,.6))
put(4.4,rise(1.8),1);put(6.2,metal(410,1.6),1.4);put(6.2,air(1.3,.35),.7);put(6.72,boom(2.6,34),1.15)
y=X(2);put(6.72,.09*sum(np.sin(2*np.pi*f*y) for f in(440,554.4,659.3))*np.exp(-1.8*y)*np.minimum(1,y/.02))
put(9,boom(1.4,46),.55);[put(t,click(),.22,rg.uniform(-.4,.4)) for t in(10.55,10.72,10.8,10.98,11.1,11.25)];put(11.55,boom(1.2,48),.45);put(12.58,boom(2.2,36),.8)
o*=np.minimum(1,(tot-np.arange(N)/SR)/.8).clip(0)[:,None];o=np.tanh(o*1.1);w=wave.open('a.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*30000).astype('<i2').tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-i','p/l.txt','-i','a.wav','-vf',"eq=contrast=1.05:saturation=1.04,vignette=PI/6,ass=t.ass,noise=alls=6:allf=t",'-c:v','libx264','-preset','medium','-crf','17','-maxrate','20M','-bufsize','30M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-af','loudnorm=I=-15:TP=-2:LRA=11','-ar','48000','-c:a','aac','-b:a','224k','-movflags','+faststart','-t',str(tot),'sample.mp4'],check=True)
