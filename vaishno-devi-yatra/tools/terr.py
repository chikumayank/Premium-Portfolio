import rasterio,numpy as np
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
from rasterio.windows import from_bounds as wb
from rasterio.crs import CRS
from concurrent.futures import ThreadPoolExecutor as T
from PIL import Image
import os
os.environ['AWS_NO_SIGN_REQUEST']='YES'
# local metric frame: UTM43N; centre
from pyproj import Transformer
tr=Transformer.from_crs(4326,32643,always_xy=True)
cx,cy=tr.transform(74.9400,33.0080); print('centre',cx,cy)
H=6144  # half size m => 12.288 km square
b=(cx-H,cy-H,cx+H,cy+H)
n=1025
T_=from_bounds(b[0]-6,b[1]-6,b[2]+6,b[3]+6,n,n)
out=np.zeros((n,n),'f4');acc=np.full((n,n),np.nan,'f4')
for f in('dem32.tif','dem33.tif'):
    with rasterio.open(f) as s:
        o=np.full((n,n),np.nan,'f4')
        reproject(rasterio.band(s,1),o,dst_transform=T_,dst_crs='EPSG:32643',resampling=Resampling.cubic_spline,dst_nodata=np.nan)
        acc=np.where(np.isnan(acc),o,acc)
print('dem',np.nanmin(acc),np.nanmax(acc),np.isnan(acc).sum())
if np.isnan(acc).any():
    from scipy.ndimage import distance_transform_edt as d
    i=d(np.isnan(acc),return_distances=False,return_indices=True);acc=acc[tuple(i)]
np.save('dem.npy',acc)
B="https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/43/S/DS/"
sc=['2026/10/S2B_43SDS_20261031_0_L2A','2026/11/S2C_43SDS_20261125_0_L2A','2026/11/S2B_43SDS_20261107_0_L2A','2026/11/S2B_43SDS_20261117_0_L2A','2026/10/S2A_43SDS_20261028_1_L2A','2026/10/S2B_43SDS_20261021_0_L2A','2025/11/S2C_43SDS_20251117_0_L2A','2025/10/S2B_43SDS_20251016_0_L2A','2025/11/S2B_43SDS_20251102_0_L2A','2026/4/S2C_43SDS_20260426_0_L2A']
m=2048
Ts=from_bounds(*b,m,m)
def g(a):
    s,bd=a
    try:
        with rasterio.open(B+s+'/'+bd+'.tif') as r:
            o=np.zeros((m,m),'f4')
            w=r.window(b[0]-200,b[1]-200,b[2]+200,b[3]+200)
            d=r.read(1,window=w,boundless=True).astype('f4')
            reproject(d,o,src_transform=r.window_transform(w),src_crs=r.crs,dst_transform=Ts,dst_crs='EPSG:32643',resampling=Resampling.cubic)
            return o
    except Exception as e: print(s,bd,e);return None
J=[(s,b_) for s in sc for b_ in('B04','B03','B02')]
with T(16) as e: r=list(e.map(g,J))
st=[]
for i in range(len(sc)):
    q=r[3*i:3*i+3]
    if all(x is not None for x in q):
        q=np.stack(q,-1);print(sc[i],q.mean((0,1)),(q==0).mean());st.append(q)
np.save('s2.npy',np.stack(st).astype('f4'))
