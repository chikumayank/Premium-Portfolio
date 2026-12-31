from tl import *
K=dict(o='3C96FF',g='7BD88F',r='545CFF')
P=[ # clip, from, to, words ({x:...} = coloured)
(324,.64,1.28,'Agar aapne bhi'),(324,1.28,2.24,'apne business ke naam par'),(324,2.26,2.96,'{o:iPhone} liya tha'),(324,2.96,3.98,'aur ab soch rahe ho'),(324,3.98,4.70,'yaar, naya aa gaya'),(324,4.72,5.82,'purana wala bech deta hoon'),(324,5.84,6.70,'agar aisa hai'),(324,6.70,8.44,'toh {o:GST} ka hisaab abhi baaki hai'),
(326,9.70,10.42,'Maan lo aapne'),(326,10.44,11.52,'{o:iPhone 18 Pro Max} liya'),(326,11.54,12.60,'1,80,000 mein'),(326,12.70,14.80,'isme around {g:27,000 GST} tha'),(326,15.04,15.88,'aadha CGST'),(326,15.90,16.60,'aadha SGST'),(326,16.64,17.74,'aur aapne poora ka poora'),(326,17.74,18.80,'{g:credit claim} kar liya'),(326,19.02,20.16,'Sahi kiya. No problem.'),
(326,20.66,21.56,'Lekin dhai saal baad'),(326,21.58,23.24,'aapne use bechne ka socha'),(326,23.26,24.06,'aur wo bik gaya'),(326,24.08,25.26,'{o:60,000} mein, GST alag'),(326,25.66,27.04,'aapne us par GST charge kiya'),(326,27.06,28.66,'18% jo bana {o:10,800}'),(326,28.94,30.02,'Aapne socha, ho gaya kaam'),(326,30.44,31.40,'Lekin {r:aisa nahi hai}'),
(326,31.66,32.54,'GST ka ek rule hai'),(326,32.54,33.90,'{o:Rule 40(2)}'),(326,37.96,39.40,'har teen mahine'),(326,39.40,40.10,'ya uske hisse mein'),(326,40.12,41.62,'aapka credit {r:5% kam} hota hai'),(326,41.62,42.82,'5 saal mein poora {r:zero}'),
(328,.62,1.70,'Aapne chalaya {o:dhai saal}'),(328,1.74,2.62,'yaani 10 quarters'),(328,2.88,4.06,'so {r:50% khatam}'),(328,4.36,5.42,'Bacha hua aadha credit'),(328,5.44,6.88,'{g:13,700} abhi baaki hai'),(328,7.12,8.66,'Now {o:Section 18(6)}'),(328,8.66,9.82,'of the CGST Act'),(328,10.14,11.58,'compare both the amounts'),(328,11.62,13.58,'10,800 and {g:13,700}'),(328,13.90,15.18,'jo bhi {o:zyada} hoga'),(328,15.18,16.42,'wo government ko dena hoga'),(328,16.72,17.70,'yahan dena padega'),(328,17.70,18.60,'{r:13,700}'),
(328,19.04,20.06,'Aur agar bina soche'),(328,20.08,21.20,'already bech diya hai'),(328,21.44,22.42,'toh jo difference hai'),(328,22.66,23.48,'{r:around 2,900}'),(328,23.50,24.76,'wo abhi bhi dena padega'),(328,24.96,26.12,'Aur ye rule sirf'),(328,26.14,28.26,'iPhone ya MacBook par nahi'),(328,28.46,30.62,'har {o:capital asset} par applicable hai'),(328,30.64,31.76,'jo business ke naam par lekar'),(328,31.78,33.42,'{o:capitalise} kar diya'),
(328,33.90,35.42,'Agli baar koi dost bole na'),(328,36.14,37.08,'“are company ke naam par'),(328,37.08,38.58,'iPhone le le, GST bach jaayega”'),(328,38.60,39.90,'usko ye reel {o:zaroor bhej dena}')]
import re
C=[(at(c,a),at(c,b),x) for c,a,b,x in P]
T=at;I='FFFFFF'
N=[ # numbers and labels on the product shots: start, end, size, y, colour, text
(T(326,10.95),T(326,12.60),176,1185,I,'₹1,79,900'),(T(326,11.2),T(326,12.60),40,1300,I,'iPhone 18 Pro Max 256 GB, apple.com/in'),
(T(326,17.1),T(326,18.80),176,1185,'7BD88F','₹27,442'),(T(326,17.3),T(326,18.80),44,1300,I,'GST credit, if eligible business asset'),
(T(326,23.9),T(326,25.26),176,1185,I,'₹60,000'),(T(326,24.1),T(326,25.26),44,1300,I,'+ GST'),
(T(326,27.2),T(326,28.66),176,1185,'3C96FF','₹10,800'),(T(326,27.3),T(326,28.66),44,1300,I,'18% of ₹60,000'),
(T(326,32.6),T(326,40.08),50,1290,I,'CGST Rules, Rule 40(2)'),
(T(328,4.5),T(328,6.88),176,1185,'7BD88F','₹13,721'),(T(328,4.7),T(328,6.88),44,1300,I,'₹27,442 ka 50%'),
(T(328,7.2),T(328,9.82),50,1290,I,'CGST Act, Section 18(6)'),
(T(328,10.2),T(328,13.58),44,1010,I,'GST on resale'),(T(328,10.25),T(328,13.58),104,1095,'B4B4B4','₹10,800'),(T(328,11.7),T(328,13.58),44,1195,I,'Remaining credit'),(T(328,11.75),T(328,13.58),160,1295,'7BD88F','₹13,721'),
(T(328,16.8),T(328,18.62),176,1185,'545CFF','₹13,721'),(T(328,17.0),T(328,18.62),44,1300,I,'CGST ₹6,861 + SGST ₹6,861 (rounded)'),
(T(328,28.5),T(328,29.58),60,1250,I,'Camera'),(T(328,29.62),T(328,30.6),60,1250,I,'Machine'),
(TALK+.1,TOT,64,1240,I,'Poori detailed guide chahiye?'),(TALK+.35,TOT,120,1360,'3C96FF','Comment “GUIDE”'),(TALK+.3,TOT,26,1470,I,'Illustrative example: capitalised asset, full eligible ITC, exactly 30 months.'),(TALK+.3,TOT,26,1505,I,'Educational only. Views personal. Not affiliated with Apple.')]
a0,a1=T(326,40.12),T(326,42.82);b0,b1=T(328,1.74),T(328,4.04)
Q=[]
def run(s,e,lo,hi,n0,n1):
    st=(e-s)/(n1-n0+1);return [(s+st*i,s+st*(i+1) if i<n1-n0 else hi,100-5*(n0+i)) for i in range(n1-n0+1)]
Q+=[(a0,a0+.55,100),(a0+.55,a0+1.5,95)]+[(a0+1.5+.045*i,a0+1.5+.045*(i+1) if i<18 else a1,90-5*i) for i in range(19)]
Q+=[(b0+.09*i,b0+.09*(i+1) if i<10 else b1,100-5*i) for i in range(11)]
ts=lambda s:f'{int(s//3600)}:{int(s%3600//60):02}:{s%60:05.2f}'
st=lambda n,f,z:f'Style: {n},{f},{z},&H00FFFFFF,0,&H00000000,&H00000000,0,0,0,0,100,100,-1,0,1,0,0,5,50,50,0,1\n'
L='[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'+st('C','Inter Display Black',82)+st('N','Inter Display Black',176)+st('S','Inter Display SemiBold',44)+'\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
def ev(a,b,s,y,x,size=None,pop=1,col=None):
    global L
    z=f'\\fs{size}' if size else '';c=f'\\1c&H{col}&' if col else ''
    pl=re.sub(r'\{\\1c[^}]*\}','',x)
    L+=f'Dialogue: 0,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\pos(540,{y}){z}\\blur22\\bord15\\3c&H000000&\\3a&H38&\\1a&HFF&\\fad(50,0)}}{pl}\n'
    p='\\fscx86\\fscy86\\t(0,110,\\fscx103\\fscy103)\\t(110,190,\\fscx100\\fscy100)' if pop else ''
    L+=f'Dialogue: 1,{ts(a)},{ts(b)},{s},,0,0,0,,{{\\pos(540,{y}){z}{c}{p}\\fad(40,0)}}{x}\n'
def fit(x):
    n=len(re.sub(r'\{.:|\}','',x))
    if n<=20:return x,84
    w=x.split(' ');best=None
    for i in range(1,len(w)):
        A,B_=' '.join(w[:i]),' '.join(w[i:])
        if A.count('{')!=A.count('}'):continue
        d=abs(len(re.sub(r'\{.:|\}','',A))-len(re.sub(r'\{.:|\}','',B_)))
        if best is None or d<best[0]:best=(d,A+'\\N'+B_)
    return best[1],80
for i,(a,b,x) in enumerate(C):
    if i+1<len(C) and C[i+1][0]-b<.12:b=C[i+1][0]
    x,z=fit(x);x=re.sub(r'\{(.):([^}]*)\}',lambda m:'{\\1c&H'+K[m[1]]+'&}'+m[2]+'{\\1c&HFFFFFF&}',x);ev(a,b,'C',1425,x,z)
for a,b,z,y,c,x in N:ev(a,b,'N' if z>=90 else 'S',y,x,z,z>=90,c)
for a,b,v in Q:ev(a,b,'N',1130,f'{v}%',210,0)
def bar(s,e,steps):
    global L
    for k in range(20):
        x0=246+k*30;t1=next((a for a,b,v in steps if v<=100-5*(k+1)),e);sh=lambda a,b,al,c:f'Dialogue: 2,{ts(a)},{ts(b)},S,,0,0,0,,{{\\an7\\pos({x0},1262)\\bord0\\1c&H{c}&\\1a&H{al}&\\p1}}m 0 0 l 22 0 l 22 16 l 0 16\n'
        L+=sh(s,t1,'00','3C96FF')
        if t1<e:L+=sh(t1,e,'A8','FFFFFF')
bar(a0,a1,Q[:21]);bar(b0,b1,Q[21:])
open('cap.ass','w').write(L)
q=lambda s:f'{int(s//3600):02}:{int(s%3600//60):02}:{int(s%60):02},{int(s%1*1000):03}'
open('captions.srt','w').write('\n'.join(f"{i+1}\n{q(a)} --> {q(b)}\n{re.sub(r'\{.:|\}','',x)}\n" for i,(a,b,x) in enumerate(C)))
print(len(C),'captions')
