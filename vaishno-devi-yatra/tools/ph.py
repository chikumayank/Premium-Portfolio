import json,urllib.request,sys,os
from concurrent.futures import ThreadPoolExecutor as T
H={'User-Agent':'VirtualYatra/1.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60).read()
def files(a): return json.loads(get('https://api.polyhaven.com/files/'+a))
tx=['cliff_side','rock_face','rock_face_03','forest_ground_04','aerial_grass_rock','precast_stone_paving','rock_wall_08','marble_01','white_plaster_02','rocky_terrain_02','river_small_rocks','corrugated_iron_02']
J=[]
def t(a):
    f=files(a);r=[]
    for k,n in (('Diffuse','d'),('nor_gl','n'),('Rough','r'),('Displacement','h')):
        if k in f: r.append((f[k]['1k']['jpg']['url'],f'{a}_{n}.jpg'))
    return r
def m(a):
    f=files(a)['gltf'];k='1k'
    g=f[k]['gltf'];r=[(g['url'],f'm/{a}/{a}.gltf')]
    for p,i in g['include'].items(): r.append((i['url'],f'm/{a}/{p}'))
    return r
md=['pine_tree_01','island_tree_02','tree_small_02','jacaranda_tree','shrub_04','fir_tree_01','boulder_01','brass_diya_lantern','street_lamp_01']
def d(j):
    u,p=j;os.makedirs(os.path.dirname(p) or '.',exist_ok=True)
    if not os.path.exists(p): open(p,'wb').write(get(u))
with T(8) as e:
    for f,L in((t,tx),(m,md)):
        for a,r in zip(L,e.map(lambda a:(lambda:f(a))(),L)): J+=r
    list(e.map(d,J))
