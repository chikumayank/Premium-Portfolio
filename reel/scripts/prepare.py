"""Cut + master the original recording and write src/timing.json. Needs ffmpeg, numpy, scipy.
All times in SEG / CUES are seconds in the ORIGINAL take.mp4."""
import json,subprocess,os,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
os.makedirs('work',exist_ok=True)
FPS,SR=30,48000; TAKE='input/take.mp4'
run=lambda c:subprocess.run(c,shell=True,check=True)
SEG=[[.25,6.98],[8.40,14.80],[14.95,16.35],[17.28,24.55],[25.08,33.15],[34.72,38.85],[39.33,45.50],[45.82,57.02],[57.85,68.85],[69.02,74.45],[74.98,80.25]]
segs=[];f=0
for a,b in SEG:
    n=round((b-a)*FPS); segs.append(dict(src=a,srcEnd=a+n/FPS,start=f,end=f+n)); f+=n
TOTAL=f
def T(s):
    for g in segs:
        if s<g['src']: return g['start']
        if s<g['srcEnd']: return g['start']+round((s-g['src'])*FPS)
    return TOTAL
CUES=dict(bigFour=1.72,it=2.2,gcc=2.9,hook=5.64,sign=6.40,
 title=8.62,date=9.0,signed=9.98,hlSigned=10.2,whiteCollar=12.9,talk3=14.95,mean=15.2,
 map=18.4,india=20.7,lower=22.3,scope=22.6,hlCheap=23.25,talk5=25.08,
 fn=27.75,hlAcc=29.96,hlFin=31.15,hlEng=31.72,aud=32.25,hlAud=32.5,
 talk6=35.6,only=36.2,review=38.14,paths=39.6,path2=41.3,gccDoc=43.0,hlGcc=43.8,inhouse=44.35,
 talk8=45.82,d45=47.1,hl45=47.7,hlWage=48.76,d90=49.8,hl90=50.1,restrict=50.92,hlDisc=51.4,hlFed=52.3,
 talk10=54.2,indiaQ=54.7,talk11=57.85,concern=59.3,expand=62.46,hiring=64.3,ai=66.6,
 talk12=68.8,layoffs=70.5,noBan=72.35,talk14=75.0,dates=75.4,next=78.0)
cues={k:T(v) for k,v in CUES.items()}
# ---- subtitles: | separates groups, words taken in order from the forced alignment
GROUPS=["If you are working in|a Big Four, IT company or|a Global Capability Centre in India,|you might want to pay attention|to what Donald Trump just signed.",
"So on December 24th,|Trump signed a|Presidential Memorandum|targeting the offshoring of|American white-collar jobs.",
"अब इसका मतलब समझते हैं।",
"For years, American companies|have been moving jobs|to countries like India,|primarily to reduce|their operating costs.",
"But what's particularly interesting|is that the White House|has specifically mentioned|accounting, finance, engineering,|and even auditors.",
"और अगर आपको लगता है कि|इसमें सिर्फ outsourcing companies|पर असर पड़ेगा,|तो ऐसा नहीं है।",
"Even American companies|setting up their own offices overseas,|commonly known as GCCs,|are under review.",
"The administration has been given|45 days to assess|the economic impact|and 90 days to examine|possible restrictions|on federal contractors|and subcontractors.",
"Now, what does this mean|for India?",
"In my opinion,|the bigger concern|is future hiring.|Companies could reconsider|their expansion plans,|slow down recruitment in India,|or even accelerate|automation through AI.",
"लेकिन क्या इसका मतलब है कि|कल से लोगों की|नौकरियाँ जाने लगेंगी?",
"Well, there is no|immediate ban on offshoring.",
"However, the next 90 days|could be crucial for the future of|India's outsourcing and|GCC industry."]
al=json.load(open('scripts/align.json'))
al[11]=[["Well,",72.32,72.5],["there",72.5,72.7]]+al[11][1:]
fix={(0,0):.35,(1,0):8.6,(1,2):8.9,(3,0):17.39,(4,0):25.2,(4,10):31.15,(4,11):31.72,(5,0):34.83,(6,0):39.39,(7,0):45.9,(8,0):54.2,(8,1):55.0,(9,0):57.95,(9,9):61.66,(10,0):69.1,(12,0):75.1}
YEL={'Big','Four,','IT','Global','Capability','Centre','signed.','Presidential','Memorandum','offshoring','offshoring.','accounting,','finance,','engineering,','auditors.','outsourcing','GCCs,','45','90','days','India?','hiring.','expansion','recruitment','automation','AI.','GCC'}
RED={'नौकरियाँ','restrictions'}
subs=[]
for i,(g,ws) in enumerate(zip(GROUPS,al)):
    for (a,b),v in fix.items():
        if a==i: ws[b][1]=v
    toks=[x.split() for x in g.split('|')]; assert sum(toks,[])==[w[0] for w in ws],(sum(toks,[]),[w[0] for w in ws])
    j=0
    for t in toks:
        W=ws[j:j+len(t)]; j+=len(t)
        subs.append(dict(words=[dict(t=w[0],f=T(w[1]),c='y' if w[0] in YEL and not (w[0]=='days' and i==12 and 0) else 'r' if w[0] in RED else 'w') for w in W],start=max(0,T(W[0][1])-2),end=0,src_end=W[-1][2]))
for a,b in zip(subs,subs[1:]+[None]):
    e=T(a['src_end'])+8; a['end']=min(e,b['start']) if b else TOTAL-6
    if b and b['start']-a['end']<8: a['end']=b['start']
    del a['src_end']
json.dump(dict(fps=FPS,total=TOTAL,segments=segs,cues=cues,subs=subs),open('src/timing.json','w'),ensure_ascii=False,indent=1)
# ---- audio
run(f'ffmpeg -v error -y -i {TAKE} -vn -ac 1 -ar {SR} -af "highpass=f=75,afftdn=nr=10:nf=-42:tn=1" work/a.wav')
_,x=wavfile.read('work/a.wav'); x=x.astype(np.float64)/32768
# even out delivery level phrase by phrase (the take swings by more than 15 dB)
B=[0,7.2,14.8,17.0,20.85,24.9,30.8,34.5,39.1,45.6,49.75,54.1,57.5,61.5,64.3,68.9,72.3,74.9,77.8,81.1]
def act(y):
    n=SR//50; r=np.sqrt((y[:len(y)//n*n].reshape(-1,n)**2).mean(1)+1e-12); r=r[r>max(r.max()*.12,1e-4)]
    return 20*np.log10(np.sqrt((r**2).mean()))
env=np.zeros(len(x))
for a,b in zip(B,B[1:]):
    i,j=int(a*SR),min(len(x),int(b*SR)); g=np.clip(-20-act(x[i:j]),-14,12); env[i:j]=g; print(f'{a:5.1f}-{b:5.1f}s gain {g:+.1f} dB')
k=int(.12*SR); env=np.convolve(np.pad(env,k,'edge'),np.ones(k)/k,'same')[k:-k]
x=x*10**(env/20)
out=np.zeros(TOTAL*SR//FPS)
fd=int(.012*SR)
for s in segs:
    i=int(s['src']*SR); n=(s['end']-s['start'])*SR//FPS; y=x[i:i+n].copy(); y=np.pad(y,(0,n-len(y)))
    y[:fd]*=np.linspace(0,1,fd); y[-fd:]*=np.linspace(1,0,fd); o=s['start']*SR//FPS; out[o:o+n]+=y
out[-int(.2*SR):]*=np.linspace(1,0,int(.2*SR))
wavfile.write('work/v.wav',SR,out.astype(np.float32))
run('ffmpeg -v error -y -i work/v.wav -af "deesser=i=0.25:m=0.4:f=0.5,equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3500:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.2:attack=12:release=160:makeup=1.5" -ac 1 -ar 48000 -c:a pcm_f32le work/v2.wav')
_,v=wavfile.read('work/v2.wav'); v=np.asarray(v,float); v=np.pad(v,(0,max(0,len(out)-len(v))))[:len(out)]
# ---- original synthesised SFX
rng=np.random.default_rng(4); t_=lambda d:np.arange(int(d*SR))/SR
bp=lambda y,a,b:sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),y)
nz=lambda d:rng.standard_normal(int(d*SR))
def slide(): t=t_(.34); return bp(nz(.34),500,3800)*np.sin(np.pi*t/.34)**2*.30
def marker(): t=t_(.45); return bp(nz(.45),1800,6500)*np.sin(np.pi*np.minimum(1,t/.45))**.8*(.7+.3*np.sin(2*np.pi*23*t))*.13
def paper(): t=t_(.22); return bp(nz(.22),2200,8000)*np.exp(-t*16)*np.abs(np.sin(2*np.pi*31*t))*.25
def whoosh(): 
    t=t_(.5); return (bp(nz(.5),250,900)*np.exp(-((t-.22)/.11)**2)+.4*bp(nz(.5),900,2600)*np.exp(-((t-.27)/.08)**2))*.5
def impact(): t=t_(.6); return (np.sin(2*np.pi*(52*t+22*(1-np.exp(-t*18))/18*2))*np.exp(-t*7.5)*.5+bp(nz(.6),200,1400)*np.exp(-t*45)*.2)
def tick(): t=t_(.12); return np.sin(2*np.pi*1500*t)*np.exp(-t*55)*.16+bp(nz(.12),2500,7000)*np.exp(-t*110)*.12
FX=[('impact','hook'),('marker','sign'),('slide','title'),('paper','signed'),('marker','hlSigned'),('whoosh','talk3'),('whoosh','map'),('slide','scope'),('marker','hlCheap'),
('slide','fn'),('marker','hlAcc'),('marker','hlFin'),('marker','hlEng'),('impact','aud'),('whoosh','talk6'),('whoosh','paths'),('tick','path2'),('slide','gccDoc'),('marker','hlGcc'),
('tick','d45'),('marker','hl45'),('tick','d90'),('marker','hl90'),('marker','hlDisc'),('marker','hlFed'),('slide','expand'),('paper','hiring'),('paper','ai'),('impact','noBan'),('slide','dates'),('tick','next')]
fx=np.zeros(len(out))
for n,c in FX:
    y=globals()[n](); o=int(cues[c]*SR/FPS); m=min(len(y),len(fx)-o); fx[o:o+m]+=y[:m]
wavfile.write('work/mix.wav',SR,np.stack([v+fx*.38]*2,1).astype(np.float32))
m=subprocess.run('ffmpeg -hide_banner -i work/mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=9:print_format=json -f null -',shell=True,capture_output=True,text=True).stderr
j=json.loads(m[m.rindex('{'):m.rindex('}')+1])
run(f"ffmpeg -v error -y -i work/mix.wav -af \"volume={-15-float(j['input_i'])+.4}dB,alimiter=limit=0.80:attack=3:release=60:level=false:latency=1\" -ar 48000 -c:a pcm_s16le public/voice.wav")
# ---- picture: cut, conform to 30 fps, clean upscale and a light grade (highlights are hot in the take)
fc=''.join(f"[0:v]fps=30,trim=start={s['src']:.4f}:end={s['srcEnd']+.05:.4f},setpts=PTS-STARTPTS,trim=end_frame={s['end']-s['start']}[v{i}];" for i,s in enumerate(segs))
fc=fc.replace('[0:v]',''  ) if 0 else fc
sp=f"[0:v]split={len(segs)}"+''.join(f'[i{i}]' for i in range(len(segs)))+';'
for i in range(len(segs)): fc=fc.replace('[0:v]',f'[i{i}]',1)
fc=sp+fc+''.join(f'[v{i}]' for i in range(len(segs)))+f"concat=n={len(segs)}:v=1[c];[c]hqdn3d=1.2:1:3:3,scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:3:3:0,curves=all='0/0 0.25/0.235 0.5/0.49 0.8/0.755 1/0.93',eq=contrast=1.03:saturation=1.05,format=yuv420p[o]"
run(f"ffmpeg -v error -y -i {TAKE} -filter_complex \"{fc}\" -map [o] -r 30 -c:v libx264 -preset veryfast -crf 14 -g 15 public/cut.mp4")
print('total',TOTAL,TOTAL/FPS)
