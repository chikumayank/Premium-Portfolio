# accessories + texture atlases; writes av/<id>.npz-like raw json for node simplifier
import json,base64,numpy as np,glob,os,sys
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as gf,gaussian_filter1d as g1
R='/home/user/microsoft/microsoft-rocketbox/Assets/'
DIR=dict(m20='Avatars/Adults/Male_Adult_20',m03='Avatars/Adults/Male_Adult_03',m02='Avatars/Adults/Male_Adult_02',m01='Avatars/Adults/Male_Adult_01',f15='Avatars/Adults/Female_Adult_15',f11='Avatars/Adults/Female_Adult_11',f05='Avatars/Adults/Female_Adult_05',f02='Avatars/Adults/Female_Adult_02',f03='Avatars/Adults/Female_Adult_03',f07='Avatars/Adults/Female_Adult_07',f08='Avatars/Adults/Female_Adult_08',f09='Avatars/Adults/Female_Adult_09',f14='Avatars/Adults/Female_Adult_14',cf='Avatars/Children/Female_Child_01',m05='Avatars/Adults/Male_Adult_05',m07='Avatars/Adults/Male_Adult_07',m08='Avatars/Adults/Male_Adult_08',m10='Avatars/Adults/Male_Adult_10',m13='Avatars/Adults/Male_Adult_13',m15='Avatars/Adults/Male_Adult_15',m17='Avatars/Adults/Male_Adult_17',cm='Avatars/Children/Male_Child_01',sec='Avatars/Professions/Security_Male_01',horse='Animals/Horse_Brown_Saddle_01',dog='Animals/Dog_Beagle_01',dog2='Animals/Dog_GermanShepard_01',cow='Animals/Cow_Brown_01')
D=lambda s,t:np.frombuffer(base64.b64decode(s),t)
from skimage.color import rgb2lab,lab2rgb
from skimage.draw import polygon
SKIN=dict(f02=(57,13,22),f03=(54,14,23),f05=(61,12,20),f07=(58,13,21),f08=(56,13,22),f09=(53,14,23),f11=(50,14,23),f14=(58,12,21),f15=(56,13,22),cf=(59,13,21),m01=(54,13,22),m02=(52,13,22),m03=(53,13,21),m05=(49,14,22),m07=(49,14,23),m08=(50,14,23),m10=(54,13,23),m13=(50,14,22),m15=(50,13,24),m17=(40,13,21),m20=(51,13,22),cm=(56,13,22),sec=(46,13,21))
GREY=('m05','m03','m13','sec')
def makeup(id,im,U,SI,SW,M,Q,names,P):
    S=1024;body=np.asarray(im('body_color',S)).astype('f4')/255;head=np.asarray(im('head_color',S)).astype('f4')/255
    op=im('opacity_color',512,'RGBA') or im('equipment_color',512,'RGBA')
    hl=rgb2lab(head);face=hl[int(.24*S):int(.45*S),int(.40*S):int(.60*S)].reshape(-1,3);sel=(face[:,0]>np.percentile(face[:,0],35));mu=np.median(face[sel],0);tg=np.array(SKIN[id],'f4')
    yy,xx=np.mgrid[0:S,0:S]/S
    def retint(l,mask):
        d=(l-mu)*np.array([.92,.72,.72])+tg;k=np.clip(l[...,0]/max(mu[0],1),0,1.3)[...,None]
        d[...,1:]=d[...,1:]*np.clip(k**.6,0,1.1) # shadows lose chroma
        return l*(1-mask[...,None])+d*mask[...,None]
    dist=np.sqrt(((hl-mu)**2*np.array([.16,1,1])).sum(-1))
    eye=((xx-.2625)**2+(yy-.932)**2)**.5<.088;mouth=((xx<.13)&(yy>.585)&(hl[...,0]<mu[0]*.72))|((xx<.205)&(yy>.585)&((hl[...,0]<mu[0]*.5)|(hl[...,1]>mu[1]+9)|(hl[...,0]>mu[0]*1.22)))|((xx<.105)&(yy>.66))
    chroma=np.hypot(hl[...,1],hl[...,2])
    lower=(yy>.62)&(dist>17)
    skin=np.clip((hl[...,0]-mu[0]*.36)/(mu[0]*.26),0,1)*np.clip((30-dist)/9,0,1);core=((xx-.5)/.155)**2+((yy-.36)/.17)**2<1
    skin=np.where(core,np.clip((hl[...,0]-mu[0]*.14)/(mu[0]*.30),0,1),skin);skin=gf(skin,1.2);skin[eye|mouth]=0;skin[lower]=0;skin=gf(skin,.8)*(~(eye|mouth))
    if id=='m15':skin[yy>.62]=0
    hair=(1-skin)*(yy<.62)*(~core) if id!='m17' else (1-skin)*(yy<.5)*(~core)*0
    hair2=gf(np.clip(hair,0,1).astype('f4'),1.)
    out=retint(hl,skin)
    hx=out.copy()
    if id in GREY: hx[...,1:]*=.25;hx[...,0]*=.8
    else: hx[...,0]=np.minimum(hx[...,0]*.40,24);hx[...,1:]*=.3
    w=hair2[...,None];out=out*(1-w)+hx*w
    brow=core&(hl[...,0]<mu[0]*.62)&(yy<.31)&(yy>.23) # darker brows and lashes
    bw=gf(brow.astype('f4'),1.2)[...,None];bx=out.copy();bx[...,0]*=.62 if id not in GREY else .85;bx[...,1:]*=.6;out=out*(1-bw)+bx*bw
    if id=='cf':
        t=out.copy();t[...,0]=np.minimum(t[...,0]*.34,22);t[...,1:]*=.25;q=gf(((yy<.245)|(np.abs(xx-.5)>.20)&(yy<.5)).astype('f4'),9)[...,None];out=out*(1-q)+t*q
    if yy is not None and id[0]=='f' or id=='cf': # hair bun and loose strands drawn lower in the sheet
        b2=((yy>.62)&(xx>.17)&(dist>15)&~eye&(hl[...,0]<mu[0]*.8)&~mouth);t=out.copy();t[...,0]=np.minimum(t[...,0]*.5,32);t[...,1:]*=.3;out=np.where(b2[...,None],t,out)
    # lips: natural, slightly deeper
    lp=core&(yy>.375)&(yy<.44)&(hl[...,1]-mu[1]>5);lw=gf(lp.astype('f4'),1.5)[...,None];lx=out.copy();lx[...,0]*=.86;lx[...,1]+=4;out=out*(1-lw)+lx*lw
    h2=np.clip(lab2rgb(out),0,1)
    # eyes: dark brown iris, soft sclera, catchlight
    lum=head.mean(-1);c0=(slice(int(.90*S),int(.965*S)),slice(int(.235*S),int(.29*S)));q=lum[c0]<.16;ys,xs=np.nonzero(q);ex,ey_=((xs.mean()+c0[1].start)/S,(ys.mean()+c0[0].start)/S) if q.sum()>20 else(.2625,.932);print(id,'iris',round(ex,4),round(ey_,4));r=np.hypot(xx-ex,yy-ey_)*S
    ir=np.clip((21.5-r)/2.5,0,1)[...,None];pu=np.clip((8.5-r)/2,0,1)[...,None]
    scl=eye[...,None]*np.clip((60-r)/14,0,1)[...,None];sc=lum[...,None]*np.array([.90,.85,.79])*.80;h2=h2*(1-scl)+sc*scl
    fib=(.45+1.1*lum)[...,None]*np.array([.205,.098,.045])*(1.1-.35*np.clip(r/21,0,1)[...,None]);h2=h2*(1-ir)+fib*ir;h2=h2*(1-pu)+np.array([.012,.009,.008])*pu
    limb=np.exp(-((r-20.5)/2.6)**2)[...,None]*.55;h2=h2*(1-limb*eye[...,None])
    cl=np.clip((3.6-np.hypot((xx-ex)*S+6.5,(yy-ey_)*S+6.5))/1.6,0,1)[...,None];h2=h2*(1-cl)+.95*cl
    # ---- body: garment regions from bone-driven UV rasterisation
    bl=rgb2lab(body);nm=names;reg=np.zeros((S,S),'u1');bi=[m for m,q in Q.items() if q[0]==0]
    dom=SI[np.arange(len(SI)),SW.argmax(1)];uu=U%1.0;uu=np.where((U>0)&(U==np.floor(U)),.9999,uu)
    kind=[3 if('Hand' in x or 'Finger' in x) else 2 if('Thigh' in x or 'Calf' in x) else 4 if('Foot' in x or 'Toe' in x) else 5 if 'Pelvis' in x else 1 for x in nm]
    tri=np.arange(len(U)).reshape(-1,3);tb=tri[np.isin(M[tri[:,0]],bi)]
    for t in tb:
        c=uu[t];k=np.bincount([kind[dom[q]] for q in t],minlength=6).argmax();rr,cc=polygon((1-c[:,1])*S,c[:,0]*S,(S,S));reg[rr,cc]=k
    from scipy.ndimage import distance_transform_edt as dt
    ix=dt(reg==0,return_distances=False,return_indices=True);reg=reg[tuple(ix)]
    hand=bl[reg==3];hm=np.median(hand[hand[:,0]>np.percentile(hand[:,0],30)],0) if len(hand) else mu
    dd=np.sqrt(((bl-hm)**2*np.array([.10,1,1])).sum(-1));ds=np.clip((19-dd)/6,0,1)*np.clip((bl[...,0]-22)/12,0,1)*(np.hypot(bl[...,1],bl[...,2])>11)
    if id in('m05','f14','f09','f07','f05','m02'):ds=np.where(reg==3,ds,0)
    if id in('m13','m01','m20'):ds*=(reg==3)|(np.abs(bl[...,1]-hm[1])<5.5)&(bl[...,1]>hm[1]-3.5)&(bl[...,0]>hm[0]-16)
    bs=np.where(reg==3,np.clip((34-dd)/8,0,1),ds);bs=np.where(reg==1,ds,bs);bs=np.where(reg==2,ds*(id in('m01','f02','f11','f15')),bs);bs=gf(bs.astype('f4'),1.5)
    mu0=mu;globals()['_']=0
    m_=hm;d=(bl-m_)*np.array([.92,.72,.72])+tg;b2=bl*(1-bs[...,None])+d*bs[...,None]
    top=(reg==1)|(reg==5);bot=(reg==2)
    cs=lambda q:np.median(bl[q&(bs<.3)],0) if (q&(bs<.3)).sum()>50 else np.array([50,0,0.])
    ct,cb=cs(reg==1),cs(reg==2);da,db=[np.sqrt(((bl-c)**2).sum(-1)) for c in(ct,cb)]
    top=np.where(reg==5,da<=db,reg==1);same=np.sqrt(((ct-cb)**2).sum())<9;top=np.where((reg==2)&((da<db)|same),True,top);top=top|((reg==3)&(da<16));bot=(((reg==2)|(reg==5))&~top)
    tm=gf((top&(bs<.5)).astype('f4'),1.2)*(1-bs);bm=gf((bot&(bs<.5)).astype('f4'),1.2)*(1-bs)
    body2=np.clip(lab2rgb(b2),0,1)
    # garments stored normalised so any fabric colour keeps its real folds
    Lm=body.mean(-1)
    meta=dict(t=float(np.median(Lm[top&(bs<.3)])) if top.any() else .5,b=float(np.median(Lm[bot&(bs<.3)])) if bot.any() else .5)
    META[id]=meta
    A=Image.new('RGB',(2048,1024));A.paste(Image.fromarray((body2*255).astype('u1')),(0,0));A.paste(Image.fromarray((h2*255).astype('u1')),(1024,0))
    X=Image.new('RGBA',(1024,512),(0,0,0,255))
    if op is not None:
        o=np.asarray(op).astype('f4')/255
        if id!='sec':
            l=rgb2lab(o[...,:3]);l[...,0]=np.minimum(l[...,0]*(.5 if id not in GREY else .85),36 if id not in GREY else 60);l[...,1:]*=.3;o[...,:3]=np.clip(lab2rgb(l),0,1)
        X.paste(Image.fromarray((o*255).astype('u1'),'RGBA'),(0,0))
    z=lambda a:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).resize((256,256),Image.BILINEAR))
    X.paste(Image.fromarray(np.stack([z(bs),z(tm),z(bm)],-1)),(512,0));e=gf((r<40).astype('f4'),1);X.paste(Image.fromarray(np.stack([z(skin),z(hair2),z(e)],-1)),(768,0))
    B=Image.new('RGB',(1024,512),(128,128,255))
    for k,x in(('body',0),('head',512)):
        t=im(k+'_normal.',512) or im(k+'_normal',512)
        if t is not None:B.paste(t,(x,0))
    return A,X,B
META={}
def run(id):
    j=json.load(open(f'av/{id}.json'));n=j['n'];P=D(j['pos'],'f4').reshape(-1,3).copy();N=D(j['nor'],'f4').reshape(-1,3);U=D(j['uv'],'f4').reshape(-1,2).copy();SI=D(j['si'],'u1').reshape(-1,4);SW=D(j['sw'],'f4').reshape(-1,4);M=D(j['mat'],'u1')
    nb=len(j['names']);human=id not in('horse','dog','dog2','cow')
    F=D(j['F'],'f4').reshape(-1,nb,3,4)
    # bind orientation: make y up using idle frame 0 sanity later
    td=R+DIR[id]+'/Textures/';T=os.listdir(td)
    def im(sub,size,mode='RGB'):
        f=[t for t in T if sub in t.lower()]
        return Image.open(td+f[0]).convert(mode).resize((size,size),Image.LANCZOS) if f else None
    mats=j['mats'];Q={};rgn=None
    if human:
        quad=dict(body=(0,0),head=(1,0),opacity=(2,0),equipment=(2,0))
        for mi,m in enumerate(mats):Q[mi]=quad[[q for q in quad if m.endswith(q)][0]]
        A=makeup(id,im,U,SI,SW,M,Q,j['names'],P)
    else:
        cs=[t for t in T if t.endswith('_color.tga')];main=[t for t in cs if 'reins' not in t][0];A=Image.open(td+main).convert('RGBA').resize((1024,1024),Image.LANCZOS);Q={i:(0,0) for i in range(len(mats))}
        if id=='horse':
            A=Image.new('RGBA',(1024,1024));A.paste(Image.open(td+main).convert('RGB').resize((768,768),Image.LANCZOS).convert('RGBA'),(0,0));A.paste(Image.open(td+[t for t in cs if 'reins' in t][0]).convert('RGBA').resize((256,256)),(768,0));A.putalpha(A.getchannel('A').point(lambda v:255 if v>90 else 0))
    sz=dict(horse=.75).get(id,.5 if human else 1.)
    uv=np.zeros_like(U);u=U%1.0;u=np.where((U>0)&(U==np.floor(U)),.9999,u)
    for mi in (set(M.tolist()) if not human else []):
        s=M==mi;q=Q.get(mi,(0,0));z=sz
        if id=='horse' and mi==2:q=(768,0);z=.25
        uv[s,0]=q[0]/1024+u[s,0]*z;uv[s,1]=q[1]/1024+(1-u[s,1])*z
    part=np.zeros(n,'u1')
    if human:
        for mi in set(M.tolist()):
            k=M==mi;q=Q[mi][0];uv[k,1]=1-u[k,1]
            uv[k,0]=u[k,0]*.5+(.5 if q==1 else 0)
            if q==2:part[k]=8
            if q==1:part[k]=9
    tris=[np.arange(n).reshape(-1,3)];out=[P,N,uv,SI,SW,part]
    if human:
        names=j['names'];W=np.zeros((n,nb),'f4')
        for k in range(4):np.add.at(W,(np.arange(n),SI[:,k]),SW[:,k])
        up=1 if np.ptp(P[:,1])>np.ptp(P[:,2]) else 2;print(id,'up',up,P.min(0).round(2),P.max(0).round(2),len(names))
        # work in Y-up, front = toe direction
        hd=names.index('Bip01_Head');H=P[W[:,hd]>.6];top=P[:,up].max();fw=3-up  # other horizontal axis
        toe=P[W[:,[names.index(x) for x in names if 'Toe0' in x]].sum(1)>.6];heel=P[W[:,[names.index(x) for x in names if x.endswith('Foot')]].sum(1)>.6]
        sg=np.sign(toe[:,fw].mean()-heel[:,fw].mean());Y=P[:,up];Z=P[:,fw]*sg;X=P[:,0]
        hh=(H[:,up].max()-H[:,up].min());c=H[H[:,up]>top-.14];cx=(c[:,0].min()+c[:,0].max())/2;cz=((c[:,fw]*sg).min()+(c[:,fw]*sg).max())/2
        tree=cKDTree(P)
        arm=W[:,[i for i,x in enumerate(names) if any(k in x for k in('UpperArm','Forearm','Hand','Finger'))]].sum(1)>.35
        def emit(verts,faces,uvs,pt,k=10,exc=None):
            v=np.zeros((len(verts),3),'f4');v[:,0]=verts[:,0];v[:,up]=verts[:,1];v[:,fw]=verts[:,2]*sg
            pool=np.where(~exc)[0] if exc is not None else np.arange(n);tr=cKDTree(P[pool]);d,i=tr.query(v,k=k);w=W[pool[i]].mean(1)
            o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True)
            fa=np.array(faces);fnn=np.cross(v[fa[:,1]]-v[fa[:,0]],v[fa[:,2]]-v[fa[:,0]]);nn=np.zeros_like(v)
            for q in range(3):np.add.at(nn,fa[:,q],fnn)
            nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
            cen=np.zeros(3);cen[0]=cx;cen[up]=0;cen[fw]=cz*sg;r=v-cen;r[:,up]=0
            if (nn*r).sum()<0:fa=fa[:,::-1];nn=-nn
            off=sum(len(x) for x in out_P);out_P.append(v);out_N.append(nn);out_U.append(np.array(uvs,'f4'));out_I.append(o.astype('u1'));out_W.append(ww.astype('f4'));out_T.append(np.full(len(v),pt,'u1'));tris.append(fa+off)
        out_P,out_N,out_U,out_I,out_W,out_T=[P],[N],[uv],[SI],[SW],[part]
        th=np.arctan2(X-cx,Z-cz);rr=np.hypot(X-cx,Z-cz)
        def ring(y,h,m,sm=1.5,nT=40,ex=None):
            o=np.zeros(nT);s=(np.abs(Y-y)<h)&(ex if ex is not None else True)
            b=((th[s]+np.pi)/(2*np.pi)*nT).astype(int)%nT;np.maximum.at(o,b,rr[s])
            z=o==0
            if z.all():return None
            if z.any():
                ii=np.arange(nT);g=ii[~z];o=np.interp(ii,np.r_[g-nT,g,g+nT],np.r_[o[g]]*1 if 0 else np.r_[o[g],o[g],o[g]])
            return g1(np.maximum(o,g1(o,sm,mode='wrap')),sm*.6,mode='wrap')+m
        nT=40;ang=(np.arange(nT)+.5)/nT*2*np.pi-np.pi;k=1 if id not in('cf','cm') else .95
        hdm=W[:,hd]>.5
        # patka (headband), part 1
        ue=U[:,0]%1;ve=1-U[:,1]%1;ey=P[:n][(np.hypot(ue-.2625,ve-.932)<.05)&(W[:,hd]>.5)][:,up];by=(np.median(ey)+.062*k) if len(ey)>8 else top-.064*k;V=[];uvv=[]
        for a,dy in enumerate((-.021,-.008,.008,.021)):
            r=ring(by+dy*.5,.022,.0055,ex=hdm);r=r+(-.002 if a in(0,3) else .001)
            for t in range(nT):V.append((cx+np.sin(ang[t])*r[t],by+dy,cz+np.cos(ang[t])*r[t]));uvv.append((t/nT,a/3))
        f=[]
        for a in range(3):
            for t in range(nT):p=a*nT+t;q=a*nT+(t+1)%nT;f+=[(p,q,p+nT),(q,q+nT,p+nT)]
        emit(np.array(V),f,uvv,1,exc=~hdm)
        if id[0]=='m' or id=='sec' or id=='cm': # bandana cap, part 4
            V=[];uvv=[];L=9
            for a in range(L):
                e=a/(L-1);yy=by-.012+(top+.012-(by-.012))*np.sin(e*np.pi/2)
                r=(ring(by,.02,.0065,ex=hdm)*(1-e*.35)+ring(min(yy,top-.02),.02,.0065,ex=hdm)*e*.35)*np.sqrt(max(1-e**2.05,0))+1e-3
                for t in range(nT):V.append((cx+np.sin(ang[t])*r[t],yy,cz+np.cos(ang[t])*r[t]));uvv.append((t/nT,e))
            f=[]
            for a in range(L-1):
                for t in range(nT):p=a*nT+t;q=a*nT+(t+1)%nT;f+=[(p,q,p+nT),(q,q+nT,p+nT)]
            emit(np.array(V),f,uvv,4,exc=~hdm)
        else: # chunri over head and shoulders, part 2
            nA=64;a0=np.linspace(-1,1,nA);H0=top;ys=[];L=40;V=[];uvv=[];ok=~arm;wy=H0*.665
            prev=None
            for a in range(L):
                e=a/(L-1)
                if e<.2: q=e/.2;yy=H0+.014-(1-np.cos(q*np.pi/2))*.075*k;r0=ring(min(yy,H0-.012),.02,.014,2.5,nT,hdm);r0=r0*np.sin(q*np.pi/2)**.75+1e-3
                else:
                    q=(e-.2)/.8;yy=H0-.061*k-(H0-.061*k-wy)*q;r0=ring(yy,.03,.02,2.5,nT,ok);r0=np.minimum(r0,.235*k)
                    if prev is not None:r0=np.maximum(r0,prev*(.985 if q<.35 else .992))
                prev=r0
                op=np.interp(e,[0,.1,.2,.3,.42,1],[np.pi,np.pi*.93,1.92,1.75,2.25,1.75])
                for i in range(nA):
                    t=np.pi+a0[i]*op;rr_=np.interp(((t+np.pi)%(2*np.pi))/(2*np.pi)*nT-.5,np.arange(-1,nT+1),np.r_[r0[-1],r0,r0[0]])
                    bk=np.cos(a0[i]*np.pi/2)**1.5;cl=np.clip((e-.22)*1.6,0,1);fo=(.011*np.sin(a0[i]*19+e*2.2)+.007*np.sin(a0[i]*41-e*4+1))*cl+.02*cl*cl;rr_+=fo
                    V.append((cx+np.sin(t)*rr_,yy-(.16*bk*cl**1.6-.05*abs(a0[i])*cl)*k-.012*np.sin(a0[i]*33)*cl**3,cz+np.cos(t)*rr_));uvv.append(((a0[i]+1)/2,e))
            f=[]
            for a in range(L-1):
                for i in range(nA-1):p=a*nA+i;f+=[(p,p+1,p+nA),(p+1,p+nA+1,p+nA)]
            emit(np.array(V),f,uvv,2,k=24,exc=arm)
        # kameez / kurta (6) and saree skirt (7)
        ib=lambda k:names.index('Bip01_'+k);pel=ib('Pelvis');legs=[ib(x+y) for x in('L_','R_') for y in('Thigh','Calf')]
        lx=P[W[:,ib('L_Thigh')]>.6][:,0].mean();sl=np.sign(lx)
        fm=id[0]=='f' or id=='cf'
        for pt in((6,7) if id[0]=='f' else (6,) if id[0]=='m' or id=='cf' else ()):
            nT=56;L=30;y0=top*(.615 if fm else .60);y1=top*(.045 if pt==7 else .30 if fm else .285);V=[];uvv=[];WW=[];prev=None;Y2=np.linspace(0,1,L)
            hipz=Z[(~arm)&(abs(Y-top*.52)<.05)];cz2=(hipz.min()+hipz.max())/2
            th2=np.arctan2(X-cx,Z-cz2);rr2=np.hypot(X-cx,Z-cz2)
            foot=W[:,[i for i,x in enumerate(names) if 'Foot' in x or 'Toe' in x]].sum(1)>.3
            if id in('f05','f07','f09','f14'):y0=top*.545;
            bd=~arm&~foot
            for a in range(L):
                e=Y2[a];yy=y0+(y1-y0)*e;bw_=.05
                while (bd&(abs(Y-yy)<bw_)).sum()<12:bw_*=1.5
                k_=bd&(abs(Y-yy)<bw_);ax=np.percentile(abs(X[k_]-cx),95);bz0,bz1=np.percentile(Z[k_]-cz2,[1.5,98.5]);ii=np.arange(nT);AA=(ii+.5)/nT*2*np.pi-np.pi
                mg=(.002+.008*min(e*3,1)+.024*e) if id not in('f05','f07','f09','f14') else (-.010+.016*min(e*3,1)+.022*e);ax_=ax+mg;n_=2.35
                if prev is not None:ax_=max(ax_,pax*.995);bz1=max(bz1,pb1-.004);bz0=min(bz0,pb0+.004)
                if pt==7 and e>.55:ax_=min(ax_,pax+.002)
                pax,pb0,pb1=ax_,bz0,bz1
                bb=np.where(np.cos(AA)>0,bz1,-bz0)+mg+.008*min(e*3,1)
                o=(np.abs(np.sin(AA)/ax_)**n_+np.abs(np.cos(AA)/bb)**n_)**(-1/n_)
                prev=o
                for t in range(nT+1):
                    q=t%nT;A_=(q+.5)/nT*2*np.pi-np.pi;c=np.cos(A_);fd=np.clip((e-.10)*1.3,0,1)
                    w_=.011*np.sin(A_*9+e*1.5)+.006*np.sin(A_*23+e*3)
                    if pt==7:w_=(.010*np.sin(A_*11+e)+.016*np.sin(A_*34)*np.exp(-((A_-.25)/.5)**2))
                    R_=o[q]+w_*fd;x_=cx+np.sin(A_)*R_;V.append((x_,yy-.012*np.sin(A_*7)*fd*(pt==6),cz2+np.cos(A_)*R_));uvv.append((t/nT*(3 if pt==6 else 4),e*(1 if pt==6 else 2)))
                    left=np.clip((x_-cx)*sl/.13*.5+.5,0,1);left=left*left*(3-2*left);dn=np.clip((top*.60-yy)/(top*.27),0,1)**.8*(.90 if pt==6 else .80);cf_=np.clip((top*.30-yy)/(top*.25),0,1)*.55*(pt==7)
                    row=np.zeros(nb,'f4');row[pel]=1-dn;row[legs[0]]=dn*left*(1-cf_);row[legs[2]]=dn*(1-left)*(1-cf_);row[legs[1]]=dn*left*cf_;row[legs[3]]=dn*(1-left)*cf_;WW.append(row)
            f=[];m_=nT+1
            for a in range(L-1):
                for t in range(nT):
                    A_=(t+.5)/nT*2*np.pi-np.pi
                    pass
                    p_=a*m_+t;f+=[(p_,p_+1,p_+m_),(p_+1,p_+m_+1,p_+m_)]
            emit(np.array(V),f,uvv,pt,k=3)
            WW=np.array(WW);o=np.argsort(-WW,1)[:,:4];ww=np.take_along_axis(WW,o,1);out_I[-1]=o.astype('u1');out_W[-1]=(ww/ww.sum(1,keepdims=True)).astype('f4')
        if id not in('cf','cm'): # backpack, part 3
            s=ok=(~arm)&(Y>H0*.62 if 0 else Y>top*.62)&(Y<top*.84)&(np.abs(X-cx)<.1);bz=(Z[s]).min();cyy=top*.735;V=[];uvv=[];f=[];nu,nv=12,10
            for a in range(nv+1):
                la=-np.pi/2+np.pi*a/nv
                for b_ in range(nu):
                    lo=b_/nu*2*np.pi;e1=.45;sgp=lambda q:np.sign(q)*abs(q)**e1
                    V.append((cx+.13*sgp(np.cos(la))*sgp(np.cos(lo)),cyy+.185*sgp(np.sin(la)),bz-.075+.08*sgp(np.cos(la))*sgp(np.sin(lo))));uvv.append((b_/nu,a/nv))
            for a in range(nv):
                for b_ in range(nu):p=a*nu+b_;q=a*nu+(b_+1)%nu;f+=[(p,q,p+nu),(q,q+nu,p+nu)]
            v0=len(out_P);emit(np.array(V),f,uvv,3,k=30,exc=arm)
            # fix normals outward from pack centre
            c0=np.zeros(3);c0[0]=cx;c0[up]=cyy;c0[fw]=(bz-.075)*sg
            if ((out_P[-1]-c0)*out_N[-1]).sum()<0:out_N[-1]=-out_N[-1];tris[-1]=tris[-1][:,::-1]
            i=names.index('Bip01_Spine2');out_I[-1][:]=0;out_I[-1][:,0]=i;out_W[-1][:]=0;out_W[-1][:,0]=1
        # phone in right hand, part 5
        i=names.index('Bip01_R_Hand');hp=P[:n][W[:,i]>.6].mean(0);fi=[q for q,x in enumerate(names) if 'R_Finger' in x];fp=P[:n][W[:,fi].sum(1)>.6].mean(0) if fi else hp;ax_=fp-hp;ax_/=np.linalg.norm(ax_)+1e-9;c0=hp+ax_*.055
        q=np.cross(ax_,[0,1,0]);q/=np.linalg.norm(q);dn=np.cross(ax_,q);dn*=-np.sign(dn[1]);V=[];uvv=[]
        for sx in(-1,1):
            for sy in(-1,1):
                for sz_ in(-1,1):V.append(c0+ax_*.072*sx+q*.036*sy+dn*(.032+.004*sz_));uvv.append(((sx+1)/2,(sy+1)/2))
        V=np.array(V);f=[];
        for d_ in range(3):
            for s_ in(0,1):
                o=[k for k in range(8) if ((k>>(2-d_))&1)==s_];f+=[(o[0],o[1],o[2]),(o[1],o[3],o[2])]
        fa=[];ce=V.mean(0)
        for t_ in f:
            nn=np.cross(V[t_[1]]-V[t_[0]],V[t_[2]]-V[t_[0]]);fa.append(t_ if nn@(V[t_[0]]-ce)>0 else (t_[0],t_[2],t_[1]))
        off=sum(len(x) for x in out_P);vv=V[np.array(fa).ravel()].astype('f4');nn=np.repeat(np.cross(vv[1::3]-vv[0::3],vv[2::3]-vv[0::3]),3,0);nn/=np.linalg.norm(nn,axis=1,keepdims=True)
        out_P.append(vv);out_N.append(nn.astype('f4'));out_U.append(np.array(uvv,'f4')[np.array(fa).ravel()]);I4=np.zeros((36,4),'u1');I4[:,0]=i;W4=np.zeros((36,4),'f4');W4[:,0]=1;out_I.append(I4);out_W.append(W4);out_T.append(np.full(36,5,'u1'));tris.append(np.arange(36).reshape(-1,3)+off)
        P,N,uv,SI,SW,part=[np.concatenate(x) for x in(out_P,out_N,out_U,out_I,out_W,out_T)];tri=np.concatenate(tris)
    else: tri=tris[0]
    # weld
    key=np.concatenate([np.round(P*4000),np.round(uv*4096),np.round(N*24),part[:,None]],1).astype('i4');_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    P,N,uv,SI,SW,part=[x[fi] for x in(P,N,uv,SI,SW,part)];tri=inv[tri];tri=tri[(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2])]
    j2=dict(names=j['names'],C=j['C'],meta=META.get(id),P=P.ravel().round(5).tolist(),N=N.ravel().round(3).tolist(),uv=uv.ravel().round(5).tolist(),SI=SI.ravel().tolist(),SW=SW.ravel().round(4).tolist(),part=part.tolist(),I=tri.ravel().tolist(),F=F.ravel().round(5).tolist(),nb=nb)
    json.dump(j2,open(f'av/{id}_p.json','w'));os.makedirs('out2',exist_ok=True)
    if human:
        A[0].save(f'out2/p_{id}.webp',quality=84,method=6);A[1].save(f'out2/p_{id}_x.webp',quality=84,method=6);A[2].save(f'out2/p_{id}_n.webp',quality=74)
    else:
        if id!='horse':A=A.convert('RGB').resize((512,512),Image.LANCZOS)
        A.save(f'out2/p_{id}.webp',quality=82)
    print(id,len(P),len(tri))
for i in sys.argv[1:]:run(i)
