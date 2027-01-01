import rasterio,numpy as np,pickle,json,math
from rasterio.merge import merge
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
from scipy.ndimage import gaussian_filter as gf,map_coordinates,median_filter
from pyproj import Transformer
from PIL import Image
a=[rasterio.open(f) for f in('dem32.tif','dem33.tif','dN32_00_E075.tif','dN33_00_E075.tif')]
cx,cy,H=494395.5554550087,3652175.4238677067,6144
n=1025
d,t=merge(a,bounds=(74.84,32.92,75.04,33.10))
T=from_bounds(cx-H-6,cy-H-6,cx+H+6,cy+H+6,n,n)
o=np.full((n,n),np.nan,'f4');reproject(d[0],o,src_transform=t,src_crs=a[0].crs,dst_transform=T,dst_crs='EPSG:32643',resampling=Resampling.cubic_spline,dst_nodata=np.nan)
# seam repair: dark horizontal line near lat 33
tr=Transformer.from_crs(4326,32643,always_xy=True)
r=int(round((cy+H-tr.transform(74.94,33.0)[1])/12));print('seam row',r,'min/max',np.nanmin(o),np.nanmax(o),np.isnan(o).sum())
for k in range(r-4,r+5): print(k,round(float(np.abs(o[k]-o[k-1]).mean()),2),end=' | ')
w=3
for k in range(r-w,r+w+1):
    f=(k-(r-w-1))/(2*w+2);o[k]=o[r-w-1]*(1-f)+o[r+w+1]*f
o=gf(o,.7)
# second wider terrain for horizon (30km half) 
d2,t2=merge(a,bounds=(74.60,32.72,75.36,33.34),res=0.0009)
m=513;H2=30000
o2=np.full((m,m),np.nan,'f4');reproject(d2[0],o2,src_transform=t2,src_crs=a[0].crs,dst_transform=from_bounds(cx-H2,cy-H2,cx+H2,cy+H2,m,m),dst_crs='EPSG:32643',resampling=Resampling.bilinear,dst_nodata=np.nan)
print('\nfar',np.nanmin(o2),np.nanmax(o2),np.isnan(o2).sum(),(o2<50).sum())
np.save('dem.npy',o);np.save('far.npy',o2)
def enc(a,f,lo=0,s=16):
    q=np.clip((a-lo)*s,0,65535).astype('u2');Image.fromarray(np.stack([q>>8,q&255,q*0],-1).astype('u1')).save(f,optimize=True)
enc(o,'../out/height.png');o2=np.where(np.isnan(o2)|(o2<100),300,o2);enc(o2,'../out/far.png')
# albedo
s=np.load('s2.npy');nir=np.load('nir.npy')
good=[i for i in range(10) if s[i].mean()>1];print(good)
g=s[good]
B=np.stack([x/np.median(x,(0,1)) for x in g])  # normalise each scene
ref=np.median(g[0],(0,1))
L=B.sum(-1,keepdims=True)
# shadow removal: weight brighter observations
wgt=np.clip(L,0,1.6)**2.2;wgt[-1]*=1.3
c=(B*wgt).sum(0)/wgt.sum(0)*ref
nd=(nir-s[[g_ for g_ in good if g_ in(2,8,9)],:,:,0]);nd=nd/(nir+s[[2,8,9],:,:,0]+1);nd=np.median(nd,0);print('ndvi',np.percentile(nd,[5,25,50,75,95]))
# flatten remaining topographic shading: divide by low-sun lambert
lum=c.mean(-1);bl=gf(lum,45);small=gf(lum,1.0)
k=(np.clip(bl/np.maximum(gf(lum,14),30),.6,1.9))**.75
c=c*k[...,None]
# unsharp
c=np.clip(c+.7*(c-gf(c,(1.6,1.6,0))),0,None)
v=np.clip(c/3000,0,1)**(1/2.0)
Image.fromarray((v*255).astype('u1')).save('../out/sat.webp',quality=88)
Image.fromarray((v*255).astype('u1')).resize((1100,1100)).save('sat_prev.jpg')
# sky visibility
ao=np.zeros_like(o);z=o
for an in np.arange(0,2*np.pi,np.pi/8):
    mx=np.zeros_like(o)
    for dist in(1,2,3,5,8,13,20,32,50,75):
        dx,dy=int(round(np.cos(an)*dist)),int(round(np.sin(an)*dist))
        zz=np.pad(z,80,mode='edge')[80+dy:80+dy+n,80+dx:80+dx+n];mx=np.maximum(mx,(zz-z)/(dist*12))
    ao+=1-np.sin(np.arctan(mx))
ao/=16
gray=np.clip((s[2].max(-1)-s[2].min(-1)),0,None);sat_=gf(s[2],(1,1,0));bu=(1-np.clip(nd/.38,0,1))
blue=np.clip((sat_[...,2]*1.15-sat_[...,0]*.78)/250,0,1)
urban=gf(np.clip(bu*1.5,0,1)*(sat_[...,2]>560)*np.clip((sat_.sum(-1)-1800)/900,0,1),1.5)
A=np.asarray(Image.fromarray(ao.astype('f4')).resize((2048,2048),Image.BICUBIC))
M=np.stack([np.clip(nd,0,1),np.clip(urban,0,1),np.clip(A,0,1)],-1)
Image.fromarray((M*255).astype('u1')).save('../out/mask.webp',quality=90)
Image.fromarray((M*255).astype('u1')).resize((1100,1100)).save('mask_prev.jpg')
# route
N,W,R=pickle.load(open('osm.pkl','rb'))
def way(i,rev=False):
    p=[N[k][:2] for k in W[i][0]];p=p[::-1] if rev else p
    return [ (x-cx,-(y-cy)) for x,y in (tr.transform(*q) for q in p)]
def L_(p): return sum(math.dist(a,b) for a,b in zip(p,p[1:]))
def rs(p,st=6):
    p=np.array([p[0]]+[b for a,b in zip(p,p[1:]) if math.dist(a,b)>.3]);s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    k=max(2,int(round(s[-1]/st))+1);u=np.linspace(0,s[-1],k);q=np.stack([np.interp(u,s,p[:,0]),np.interp(u,s,p[:,1])],1)
    for c_ in(0,1):
        e=q[[0,-1],c_].copy();q[:,c_]=gf(q[:,c_],1.1,mode='nearest');q[[0,-1],c_]=e
    return q
def hz(q):return map_coordinates(o,[(q[:,1]+H)/12,(q[:,0]+H)/12],order=1,mode='nearest')
def prof(q,sg=14):
    h=hz(q);e=h.copy();h=gf(h,sg,mode='nearest');return h
ends={k:(way(k)[0],way(k)[-1]) for k in('102769575','864300417','419064290','419064289','419064291','166322201','1273244955','832372417')}
for k,v in ends.items(): print(k,[tuple(round(c) for c in q) for q in v],round(L_(way(k))))
legs={'base':way('102769575')+way('864300417')+way('419064290'),'himkoti':way('419064289'),'hathimatha':way('419064291'),'last':way('166322201'),'bhairon':way('1273244955'),'tara':way('1273243397')}
bp=tr.transform(74.9489,33.0311);J={}
for k,p in legs.items():
    q=rs(p);h=prof(q);J[k]=[[round(float(a),1),round(float(b),1),round(float(c),1)] for (a,b),c in zip(q,h)];print(k,len(q),round(L_(p)),'h',round(float(h[0])),round(float(h.max())),round(float(h[-1])))
J['rope']=[[round(a,1),round(b,1),round(float(hz(np.array([[a,b]]))[0]),1)] for a,b in way('832372417')]
J['rail']=[]
for i,(nn,tg) in W.items():
    if tg.get('railway')=='rail' and nn[0] in N and not tg.get('tunnel') and N[nn[0]][1]<33 and N[nn[0]][0]<74.9455: J['rail'].append([[round(v_,1) for v_ in x] for x in rs(way(i),15).tolist()])
J['plat']=[[[round(c,1) for c in x] for x in way(i)] for i,(nn,tg) in W.items() if tg.get('railway')=='platform']
J['roads']=[[[round(c,1) for c in x] for x in way(i)] for i,(nn,tg) in W.items() if tg.get('highway') in('trunk','secondary','tertiary','residential','unclassified','pedestrian') and i not in('419064289','419064290','419064291','864300417','102769575','1273243397') and all(k in N for k in nn)]
J['bld']=[[[round(c,1) for c in x] for x in way(i)] for i,(nn,tg) in W.items() if 'building' in tg and all(k in N for k in nn)]
J['river']=[[round(c,1) for c in x] for x in way('126906476') if abs(x[0])<H and abs(x[1])<H]
def pt(lo,la):
    x,y=tr.transform(lo,la);x-=cx;y=-(y-cy);return [round(x,1),round(y,1),round(float(hz(np.array([[x,y]]))[0]),1)]
J['pts']=dict(station=pt(74.9343,32.9829),bhawan=pt(74.9489,33.0311),shrine=pt(74.9475,33.0305),bhairon=pt(74.9448,33.0249),ardh=pt(74.9443,33.0078),heli=pt(74.9387,33.0210),heli2=pt(74.9353,33.0186),trek=pt(74.9398,32.9982),peak1=pt(74.9596,33.0276),peak2=pt(74.963,33.03))
print(J['pts'],len(J['rail']),len(J['roads']),len(J['river']))
json.dump(J,open('../out/geo.json','w'),separators=(',',':'))
