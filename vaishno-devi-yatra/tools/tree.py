import json,numpy as np,sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
name,node,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]
rng=np.random.default_rng(1)
D=f'm/{name}/';g=json.load(open(D+name+'.gltf'))
bufs=[np.memmap(D+b['uri'],mode='r') for b in g['buffers']]
CT={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5120:'i1',5122:'<i2'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);dt=np.dtype(CT[a['componentType']])
    st=v.get('byteStride',0) or dt.itemsize*n
    b=bufs[v['buffer']]
    if st==dt.itemsize*n: return np.frombuffer(b[o:o+st*a['count']],dt).reshape(-1,n)
    return np.ndarray((a['count'],n),dt,b,o,(st,dt.itemsize)).copy()
def tex(i):
    im=g['images'][g['textures'][i]['source']]['uri'];return Image.open(D+im)
N=g['nodes'][node];P=[];Nn=[];C=[];A=[]
S=512*2
for p in g['meshes'][N['mesh']]['primitives']:
    idx=acc(p['indices']).reshape(-1,3).astype('i8');pos=acc(p['attributes']['POSITION']).astype('f4');nor=acc(p['attributes']['NORMAL']).astype('f4');uv=acc(p['attributes']['TEXCOORD_0']).astype('f4')
    m=g['materials'][p['material']];b=m.get('pbrMetallicRoughness',{}).get('baseColorTexture')
    print(m['name'],len(idx),m.get('alphaMode'),b)
    im=np.asarray(tex(b['index']).convert('RGBA')) if b else np.full((1,1,4),120,'u1')
    a,b_,c=pos[idx[:,0]],pos[idx[:,1]],pos[idx[:,2]]
    ar=np.linalg.norm(np.cross(b_-a,c-a),axis=1)/2
    H=pos[:,1].max()-0
    dens=3.0/( (12/S)**2 )  # samples per m2 for ~12m tree
    n=ar*dens; k=np.floor(n).astype(int)+(rng.random(len(n))<n%1)
    tot=k.sum(); 
    if tot>14e6: k=np.floor(n*14e6/tot).astype(int)+(rng.random(len(n))<(n*14e6/tot)%1)
    t=np.repeat(np.arange(len(idx)),k); r1=np.sqrt(rng.random(len(t),'f4'))[:,None];r2=rng.random(len(t),'f4')[:,None]
    w=(1-r1,r1*(1-r2),r1*r2);I=idx[t]
    q=sum(w[j]*pos[I[:,j]] for j in range(3));nn=sum(w[j]*nor[I[:,j]] for j in range(3));u=sum(w[j]*uv[I[:,j]] for j in range(3))
    x=(u[:,0]%1*im.shape[1]).astype(int)%im.shape[1];y=(u[:,1]%1*im.shape[0]).astype(int)%im.shape[0]
    cc=im[y,x]
    if m.get('alphaMode'): 
        s=cc[:,3]>110;q,nn,cc=q[s],nn[s],cc[s]
    P.append(q.astype('f4'));Nn.append(nn.astype('f4'));C.append(cc[:,:3])
P=np.concatenate(P);Nn=np.concatenate(Nn);C=np.concatenate(C)
P[:,0]-=np.median(P[P[:,1]<P[:,1].max()*.08][:,0]);P[:,2]-=np.median(P[P[:,1]<P[:,1].max()*.08][:,2])
h=P[:,1].max();rad=np.percentile(np.hypot(P[:,0],P[:,2]),99.8);sz=max(h*1.02,2*rad*1.02);print(name,'h',h,'rad',rad,len(P))
# occlusion grid
G=48;gi=np.clip(((P/[sz,sz,sz]+[.5,0,.5])*G).astype(int),0,G-1);vol=np.zeros((G,)*3,'f4');np.add.at(vol,tuple(gi.T),1);vol=np.minimum(vol/np.percentile(vol[vol>0],70),1)
from scipy.ndimage import gaussian_filter as gf
up=np.cumsum(vol[:,::-1],1)[:,::-1];b=gf(vol,2.5)*3.0+gf(up,1.5)*.045;ao=np.exp(-b*.95)[tuple(gi.T)];ao=.28+.72*ao/np.percentile(ao,97)
W=np.zeros((512,512*8,4),'u1');Q=np.zeros((512,512*8,3),'u1')
for v in range(8):
    an=v*np.pi/4;c,s=np.cos(an),np.sin(an)
    X=P[:,0]*c-P[:,2]*s;Z=P[:,0]*s+P[:,2]*c
    nx=Nn[:,0]*c-Nn[:,2]*s;nz=Nn[:,0]*s+Nn[:,2]*c;ny=Nn[:,1]
    f=np.where(nz<0,-1,1);nx,ny,nz=nx*f,ny*f,nz*f
    px=((X/sz+.5)*S).astype(int);py=((1-P[:,1]/sz)*S).astype(int);ok=(px>=0)&(px<S)&(py>=0)&(py<S)
    id_=np.nonzero(ok)[0];id_=id_[np.argsort(Z[id_],kind='stable')]
    buf=np.full(S*S,-1,'i8');buf[py[id_]*S+px[id_]]=id_
    hit=buf>=0;rgb=np.zeros((S*S,3),'f4');nr=np.zeros((S*S,3),'f4')
    bi=buf[hit];lin=(C[bi]/255.)**2.2*np.minimum(ao[bi],1.1)[:,None];rgb[hit]=lin;nr[hit]=np.stack([nx,ny,nz],1)[bi]
    def dn(a):return a.reshape(512,2,512,2,-1).mean((1,3))
    al=dn(hit.astype('f4'));col=dn(rgb)/np.maximum(al,1e-3);n2=dn(nr);n2/=np.linalg.norm(n2,axis=2,keepdims=True)+1e-6
    # bleed
    from scipy.ndimage import distance_transform_edt as dt
    i=dt(al[...,0]<.01,return_distances=False,return_indices=True);col=col[tuple(i)];n2=n2[tuple(i)]
    W[:,v*512:v*512+512,:3]=(np.clip(col,0,1)**(1/2.2)*255);W[:,v*512:v*512+512,3]=np.clip(al[...,0]*1.25,0,1)*255
    Q[:,v*512:v*512+512]=(n2*.5+.5)*255
Image.fromarray(W).save(f'../bake/{out}_c.png');Image.fromarray(Q).save(f'../bake/{out}_n.png')
json.dump(dict(sz=float(sz),h=float(h)),open(f'../bake/{out}.json','w'))
