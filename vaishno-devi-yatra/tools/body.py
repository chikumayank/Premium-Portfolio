import numpy as np,json
from skimage.measure import marching_cubes
import fast_simplification as fs
V=np.array
def cap(p,a,b,ra,rb):
    a,b=V(a,float),V(b,float);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1)[...,None]
    return np.linalg.norm(p-a-t*ab,axis=-1)-(ra+(rb-ra)*t[...,0])
def ell(p,c,r):
    r=V(r,float);q=(p-V(c,float))/r;k=np.linalg.norm(q,axis=-1);return (k-1)*r.min()*(.55+.45*k/np.maximum(k,1))
def box(p,c,h,r):
    q=np.abs(p-V(c,float))-V(h,float)+r;return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
SK,TOP,BOT,HAIR,SHOE,BAG,RED=range(7)
def legs(w=.085,y=.92,c=BOT,z0=0):
    o=[]
    for s,l in((1,1),(-1,2)):
        x=.095*s
        o+=[(lambda p,x=x:cap(p,(x,y,z0),(x*1.02,.48,.015+z0),w,.058),c,l),(lambda p,x=x:cap(p,(x*1.02,.48,.015+z0),(x*1.02,.1,-.015+z0),.06,.045),c,l),(lambda p,x=x:cap(p,(x*1.05,.045,-.03+z0),(x*1.15,.035,.13+z0),.045,.038),SHOE,l)]
    return o
def arms(c,up=1.40,w=.19):
    o=[]
    for s,l in((1,3),(-1,4)):
        o+=[(lambda p,s=s:cap(p,(w*s,up,0),((w+.055)*s,up-.28,-.02),.058,.045),c,l),(lambda p,s=s:cap(p,((w+.055)*s,up-.28,-.02),((w+.05)*s,up-.5,.09),.045,.034),c,l),(lambda p,s=s:ell(p,((w+.05)*s,up-.56,.12),(.032,.06,.04)),SK,l)]
    return o
def head(y=1.60,z=.01):
    return [(lambda p:cap(p,(0,y-.18,-.01+z),(0,y-.06,z),.052,.05),SK,0),(lambda p:ell(p,(0,y,.012+z),(.076,.108,.092)),SK,0),(lambda p:ell(p,(0,y-.012,.105+z),(.013,.02,.018)),SK,0),(lambda p:ell(p,(0,y+.028,-.014+z),(.086,.1,.096)),HAIR,0)]
man=legs()+arms(TOP)+head()+[(lambda p:ell(p,(0,.98,0),(.155,.14,.115)),BOT,0),(lambda p:ell(p,(0,1.2,0),(.175,.27,.118)),TOP,0),(lambda p:ell(p,(0,1.37,-.005),(.2,.1,.105)),TOP,0),(lambda p:box(p,(0,1.24,-.2),(.14,.2,.075),.06),BAG,0),(lambda p:cap(p,(.1,1.42,.03),(.1,1.1,.1),.022,.02),BAG,0),(lambda p:cap(p,(-.1,1.42,.03),(-.1,1.1,.1),.022,.02),BAG,0),(lambda p:np.maximum(ell(p,(0,1.628,-.004),(.091,.11,.101)),np.abs(p[...,1]-1.64)-.011),RED,0)]
def skirt(p):
    y=np.clip((1.15-p[...,1])/.62,0,1);r=.118+.1*y;d=np.hypot(p[...,0]/1.2,p[...,2])-r-.006*np.sin(np.arctan2(p[...,2],p[...,0])*9)*y
    return np.maximum(d*.8,np.maximum(p[...,1]-1.2,.52-p[...,1]))
def dup(p):
    h=np.maximum(ell(p,(0,1.575,-.02),(.112,.15,.125)),-ell(p,(0,1.56,.12),(.075,.12,.09)))
    return h
woman=legs(.075)+arms(TOP,1.36,.165)+head(1.545)+[(lambda p:ell(p,(0,1.16,0),(.148,.25,.108)),TOP,0),(skirt,TOP,0),(lambda p:ell(p,(0,1.33,0),(.172,.085,.095)),TOP,0),(dup,RED,0),(lambda p:cap(p,(0,1.45,-.1),(0,.95,-.15),.085,.1),RED,0),(lambda p:cap(p,(.1,1.38,.05),(.13,.95,.13),.055,.04),RED,0)]
# pony + rider; forward +z
def hl(x,z,l):
    return [(lambda p:cap(p,(x,.95,z),(x,.5,z+.02),.1,.05),TOP,l),(lambda p:cap(p,(x,.5,z+.02),(x,.09,z),.045,.035),TOP,l),(lambda p:cap(p,(x,.08,z),(x,.03,z+.03),.045,.055),HAIR,l)]
ry=.52
pony=hl(.13,.5,1)+hl(-.13,.5,2)+hl(.13,-.5,2)+hl(-.13,-.5,1)+[(lambda p:cap(p,(0,1.03,.42),(0,1.05,-.45),.235,.245),TOP,0),(lambda p:cap(p,(0,1.1,.55),(0,1.52,.88),.17,.1),TOP,0),(lambda p:cap(p,(0,1.55,.87),(0,1.3,1.18),.105,.06),TOP,0),(lambda p:cap(p,(.05,1.62,.85),(.06,1.73,.86),.028,.012),TOP,0),(lambda p:cap(p,(-.05,1.62,.85),(-.06,1.73,.86),.028,.012),TOP,0),(lambda p:cap(p,(0,1.25,.5),(0,1.66,.8),.05,.045),HAIR,0),(lambda p:cap(p,(0,1.15,-.68),(0,.55,-.82),.06,.05),HAIR,0),(lambda p:box(p,(0,1.28,-.03),(.27,.05,.3),.045),RED,0),
 (lambda p:ell(p,(0,1.45,-.03),(.17,.15,.14)),BOT,0),(lambda p:ell(p,(0,1.7,-.03),(.185,.26,.13)),BAG,0),(lambda p:ell(p,(0,2.1,0),(.08,.112,.095)),SK,0),(lambda p:ell(p,(0,2.135,-.02),(.09,.1,.1)),HAIR,0),(lambda p:cap(p,(0,1.9,-.03),(0,2.05,-.02),.055,.05),SK,0)]
for s in(1,-1):
    pony+=[(lambda p,s=s:cap(p,(.13*s,1.42,0),(.31*s,1.2,.25),.085,.065),BOT,0),(lambda p,s=s:cap(p,(.31*s,1.2,.25),(.31*s,.82,.15),.06,.05),BOT,0),(lambda p,s=s:cap(p,(.31*s,.79,.12),(.31*s,.77,.27),.045,.04),SHOE,0),(lambda p,s=s:cap(p,(.19*s,1.85,-.03),(.25*s,1.6,.08),.06,.045),BAG,0),(lambda p,s=s:cap(p,(.25*s,1.6,.08),(.1*s,1.5,.32),.045,.035),BAG,0)]
def build(pr,lo,hi,h,tri,name):
    ax=[np.arange(a,b,h) for a,b in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype('f4')
    def smin(ds,k=.022):
        m=np.min(ds,0);return m-k*np.log(sum(np.exp(-(d-m)/k) for d in ds))*.6
    # blend only within same part
    gr={}
    for f,c,l in pr: gr.setdefault((c,l if c not in(TOP,BOT) else 9),[]).append(f(G))
    d=np.min([smin(v) for v in gr.values()],0)
    v,f,_,_=marching_cubes(d,0,spacing=(h,)*3);v+=V(lo)
    v,f=fs.simplify(v.astype('f4'),f.astype('i4'),target_count=tri)
    D=np.stack([g(v) for g,_,_ in pr]);k=D.argmin(0);c=V([x[1] for x in pr])[k];l=V([x[2] for x in pr])[k]
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n=np.zeros_like(v)
    for j in range(3):np.add.at(n,f[:,j],fn)
    vol=(np.einsum('ij,ij->i',v[f[:,0]],fn)).sum()
    if vol<0:f=f[:,::-1];n=-n
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    print(name,len(v),len(f),v.min(0),v.max(0))
    return dict(p=np.round(v*1000).astype(int).ravel().tolist(),n=np.round(n*127).astype(int).ravel().tolist(),c=c.tolist(),l=l.tolist(),i=f.ravel().tolist())
O=dict(man=build(man,(-.4,-.02,-.35),(.4,1.8,.3),.011,2400,'man'),woman=build(woman,(-.4,-.02,-.32),(.4,1.76,.3),.011,2300,'woman'),pony=build(pony,(-.45,-.03,-.95),(.45,2.3,1.3),.017,3600,'pony'))
json.dump(O,open('out/people.json','w'),separators=(',',':'))
