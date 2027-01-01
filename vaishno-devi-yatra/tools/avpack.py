# accessories + texture atlases; writes av/<id>.npz-like raw json for node simplifier
import json,base64,numpy as np,glob,os,sys
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as gf,gaussian_filter1d as g1
R='/home/user/microsoft/microsoft-rocketbox/Assets/'
DIR=dict(f03='Avatars/Adults/Female_Adult_03',f07='Avatars/Adults/Female_Adult_07',f08='Avatars/Adults/Female_Adult_08',f09='Avatars/Adults/Female_Adult_09',f14='Avatars/Adults/Female_Adult_14',cf='Avatars/Children/Female_Child_01',m05='Avatars/Adults/Male_Adult_05',m07='Avatars/Adults/Male_Adult_07',m08='Avatars/Adults/Male_Adult_08',m10='Avatars/Adults/Male_Adult_10',m13='Avatars/Adults/Male_Adult_13',m15='Avatars/Adults/Male_Adult_15',m17='Avatars/Adults/Male_Adult_17',cm='Avatars/Children/Male_Child_01',sec='Avatars/Professions/Security_Male_01',horse='Animals/Horse_Brown_Saddle_01',dog='Animals/Dog_Beagle_01',dog2='Animals/Dog_GermanShepard_01',cow='Animals/Cow_Brown_01')
D=lambda s,t:np.frombuffer(base64.b64decode(s),t)
def run(id):
    j=json.load(open(f'av/{id}.json'));n=j['n'];P=D(j['pos'],'f4').reshape(-1,3).copy();N=D(j['nor'],'f4').reshape(-1,3);U=D(j['uv'],'f4').reshape(-1,2).copy();SI=D(j['si'],'u1').reshape(-1,4);SW=D(j['sw'],'f4').reshape(-1,4);M=D(j['mat'],'u1')
    nb=len(j['names']);human=id not in('horse','dog','dog2','cow')
    F=D(j['F'],'f4').reshape(-1,nb,3,4)
    # bind orientation: make y up using idle frame 0 sanity later
    td=R+DIR[id]+'/Textures/';T=os.listdir(td)
    def im(sub,size,mode='RGB'):
        f=[t for t in T if sub in t.lower()]
        return Image.open(td+f[0]).convert(mode).resize((size,size),Image.LANCZOS) if f else None
    A=Image.new('RGBA',(1024,1024),(128,128,128,255));B=Image.new('RGB',(1024,1024),(128,128,255))
    mats=j['mats'];Q={}
    if human:
        quad=dict(body=(0,0),head=(512,0),opacity=(0,512),equipment=(0,512))
        for mi,m in enumerate(mats):
            k=[q for q in quad if m.endswith(q)][0];Q[mi]=quad[k];c=im(k+'_color',512,'RGBA' if k=='opacity' else 'RGB')
            if c is not None: A.paste(c if c.mode=='RGBA' else c.convert('RGBA'),quad[k])
            b=im(k+'_normal.',512) or im(k+'_normal',512)
            if b is not None:B.paste(b,quad[k])
        # skin mask from hue
        for k,x in(('body',0),('head',1)):
            a=np.asarray(A.crop((quad[k][0],quad[k][1],quad[k][0]+512,quad[k][1]+512)).convert('RGB')).astype('f4')/255;mx=a.max(-1);mn=a.min(-1);s=(mx-mn)/np.maximum(mx,.01);h=(a[...,1]-a[...,2])/np.maximum(a[...,0]-a[...,2],.01)
            m=(a[...,0]>=a[...,1])&(a[...,1]>=a[...,2]*.96)&(s>.17)&(s<.66)&(mx>.38)&(h>.12)&(h<.68);m=gf(m.astype('f4'),1.6);m=np.clip((m-.35)*3,0,1)
            if k=='body' and id in('m05','m08','m13','m14'): m*=(mx>.5)
            i=Image.fromarray((np.stack([m]*3,-1)*255).astype('u1')).resize((256,256));A.paste(i,(512+x*256,512))
    else:
        cs=[t for t in T if t.endswith('_color.tga')];main=[t for t in cs if 'reins' not in t][0];A=Image.open(td+main).convert('RGBA').resize((1024,1024),Image.LANCZOS);Q={i:(0,0) for i in range(len(mats))}
        if id=='horse':
            A=Image.new('RGBA',(1024,1024));A.paste(Image.open(td+main).convert('RGB').resize((768,768),Image.LANCZOS).convert('RGBA'),(0,0));A.paste(Image.open(td+[t for t in cs if 'reins' in t][0]).convert('RGBA').resize((256,256)),(768,0));A.putalpha(255 if 0 else A.getchannel('A').point(lambda v:255 if v>90 else 0))
    sz=dict(horse=.75).get(id,.5 if human else 1.)
    uv=np.zeros_like(U);u=U%1.0;u=np.where((U>0)&(U==np.floor(U)),.9999,u)
    for mi in set(M.tolist()):
        s=M==mi;q=Q.get(mi,(0,0));z=sz
        if id=='horse' and mi==2:q=(768,0);z=.25
        uv[s,0]=q[0]/1024+u[s,0]*z;uv[s,1]=q[1]/1024+(1-u[s,1])*z
    part=np.zeros(n,'u1')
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
        by=top-.064*k;V=[];uvv=[]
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
                r=ring(min(yy,top-.012),.018,.007,ex=hdm)*np.sqrt(max(1-e**3.2,0))+1e-3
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
    j2=dict(names=j['names'],C=j['C'],P=P.ravel().round(5).tolist(),N=N.ravel().round(3).tolist(),uv=uv.ravel().round(5).tolist(),SI=SI.ravel().tolist(),SW=SW.ravel().round(4).tolist(),part=part.tolist(),I=tri.ravel().tolist(),F=F.ravel().round(5).tolist(),nb=nb)
    json.dump(j2,open(f'av/{id}_p.json','w'));os.makedirs('out2',exist_ok=True)
    ho=human
    if not ho and id!='horse':A=A.convert('RGB').resize((512,512),Image.LANCZOS)
    A.save(f'out2/p_{id}.webp',quality=82)
    if ho:B.resize((512,512) if id in('cf','cm') else (1024,1024)).save(f'out2/p_{id}_n.webp',quality=72)
    print(id,len(P),len(tri))
for i in sys.argv[1:]:run(i)
