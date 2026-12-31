# the cut: (clip, from, to). Everything else (captions, shots, sound) hangs off these times.
SEG=[(324,.60,8.46),(326,9.66,14.84),(326,15.0,18.84),(326,19.02,20.2),(326,20.62,25.3),(326,25.62,28.7),(326,28.92,30.06),(326,30.42,31.42),(326,31.64,33.94),(326,37.94,42.86),
(328,.58,2.66),(328,2.86,4.08),(328,4.32,6.92),(328,7.08,9.86),(328,10.1,13.62),(328,13.86,16.46),(328,16.7,18.64),(328,19.02,21.22),(328,21.42,22.44),(328,22.64,24.8),(328,24.94,33.46),(328,33.86,35.46),(328,36.1,39.94)]
FPS=30
OUT=[];t=0
for c,a,b in SEG:
    n=round((b-a)*FPS);OUT.append((c,a,t,n));t+=n
TALK=t/FPS;TAIL=2.2;TOT=TALK+TAIL
def at(c,s):
    for cc,a,f0,n in OUT:
        if cc==c and a-.05<=s<a+n/FPS+.12: return f0/FPS+min(max(0,s-a),n/FPS)
    raise SystemExit(f'cut out: {c} {s}')
if __name__=='__main__':print(round(TALK,2),round(TOT,2))
