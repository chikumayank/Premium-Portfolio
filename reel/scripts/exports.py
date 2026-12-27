"""Writes output/Final_Subtitles.srt and output/Final_Timing.json from src/timing.json."""
import json
t=json.load(open('src/timing.json')); F=t['fps']; c=t['cues']
def ts(f): ms=round(f*1000/F); return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
open('output/Final_Subtitles.srt','w',encoding='utf-8').write('\n'.join(f"{i}\n{ts(s['start'])} --> {ts(s['end'])}\n{' '.join(w['t'] for w in s['words'])}\n" for i,s in enumerate(t['subs'],1)))
S=[('01','Hook and audience',0,'A'),('02','Presidential Memorandum signed',c['title'],'C then B'),('03','What does this mean',c['talk3'],'A'),('04','Offshoring and operating costs',t['segments'][3]['start'],'A, C, B'),('05','Accounting, finance, engineering, auditors',c['talk5'],'A, B, C'),('06','Only outsourcing companies?',c['talk6'],'A'),('07','GCCs under review',c['paths'],'C then B'),('08','45 day economic assessment',c['talk8'],'A then C'),('09','90 day procurement review',c['d90'],'B'),('10','What does this mean for India',c['talk10'],'A'),('11','My analysis',c['talk11'],'A then B'),('12','Immediate layoffs?',c['talk12'],'A'),('13','No immediate offshoring ban',c['noBan'],'C'),('14','Dates to watch and close',c['dates'],'B then A')]
sc=[dict(scene=i,title=n,mode=m,startFrame=s,endFrame=e,start=round(s/F,3),end=round(e/F,3)) for (i,n,s,m),e in zip(S,[x[2] for x in S[1:]]+[t['total']])]
json.dump(dict(fps=F,totalFrames=t['total'],duration=round(t['total']/F,3),modes=dict(A='talking head',B='document overlay with face',C='full-screen evidence'),scenes=sc,
 animationTriggers={k:dict(frame=v,time=round(v/F,3)) for k,v in sorted(c.items(),key=lambda x:x[1])},
 sourceCuts=[dict(sourceIn=round(s['src'],3),sourceOut=round(s['srcEnd'],3),outIn=round(s['start']/F,3),outOut=round(s['end']/F,3)) for s in t['segments']],
 words=[dict(text=w['t'],time=round(w['f']/F,3)) for s in t['subs'] for w in s['words']]),open('output/Final_Timing.json','w'),ensure_ascii=False,indent=1)
