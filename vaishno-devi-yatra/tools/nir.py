import rasterio,numpy as np,os
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
from concurrent.futures import ThreadPoolExecutor as T
B="https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/43/S/DS/"
cx,cy,H,m=494395.5554550087,3652175.4238677067,6144,2048
b=(cx-H,cy-H,cx+H,cy+H)
def g(s):
    with rasterio.open(B+s+'/B08.tif') as r:
        o=np.zeros((m,m),'f4');w=r.window(b[0]-200,b[1]-200,b[2]+200,b[3]+200)
        reproject(r.read(1,window=w).astype('f4'),o,src_transform=r.window_transform(w),src_crs=r.crs,dst_transform=from_bounds(*b,m,m),dst_crs='EPSG:32643',resampling=Resampling.cubic);return o
with T(4) as e: np.save('nir.npy',np.stack(list(e.map(g,['2026/11/S2B_43SDS_20261107_0_L2A','2025/11/S2B_43SDS_20251102_0_L2A','2026/4/S2C_43SDS_20260426_0_L2A']))))
