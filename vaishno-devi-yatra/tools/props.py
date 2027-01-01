# CC0 scans -> one atlas + light meshes
import json,numpy as np,trimesh,base64
from PIL import Image
import fast_simplification as fs
L='plastic_crate_01:500 wicker_basket_01:700 food_apple_01:160 food_pomegranate_01:200 bananas:500 lemon:120 brass_pot_01:500 brass_pot_02:400 brass_vase_01:500 brass_vase_02:450 brass_goblets:600 tea_set_01:1200 plastic_monobloc_chair_01:900 cardboard_box_01:250 exterior_aircon_unit:700 security_camera_01:500 metal_trash_can:500 wheelchair_01:2600 plastic_bottle_gallon:350 CashRegister_01:700 medical_box:300 painted_wooden_bench:630 small_lpg_tank:400 fishermans_hat:350 ceiling_fan:600 carved_wooden_elephant:500 WoodenTable_03:500 plastic_thermos:400 electric_stove:900 metal_stool_01:500 rollershutter_door:500 covered_car:2600'.split()
CT={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5120:'i1',5122:'<i2'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
W=2048;cell=256;A=Image.new('RGB',(W,W));out={};cur=[0]
big={'covered_car','exterior_aircon_unit','wheelchair_01','rollershutter_door','tea_set_01','painted_wooden_bench','WoodenTable_03'}
free=[(x,y) for y in range(0,W,256) for x in range(0,W,256)]
def slot(s):
    if s==256:return free.pop(0)
    for(x,y)in list(free):
        q=[(x,y),(x+256,y),(x,y+256),(x+256,y+256)]
        if all(k in free for k in q):
            for k in q:free.remove(k)
            return x,y
L.sort(key=lambda k:k.split(':')[0] not in big)
for it in L:
    a,t=it.split(':');t=int(t);D=f'ph/m/{a}/';g=json.load(open(D+a+'.gltf'));bf=[open(D+b['uri'],'rb').read() for b in g['buffers']]
    def acc(i):
        c=g['accessors'][i];v=g['bufferViews'][c['bufferView']];n=NC[c['type']];o=v.get('byteOffset',0)+c.get('byteOffset',0);dt=np.dtype(CT[c['componentType']]);return np.frombuffer(bf[v['buffer']],dt,c['count']*n,o).reshape(-1,n)
    ws=[]
    def walk(i,M):
        n=g['nodes'][i];m=np.eye(4)
        if 'matrix' in n:m=np.array(n['matrix']).reshape(4,4).T
        else:
            if 'rotation' in n:
                x,y,z,w=n['rotation'];m=trimesh.transformations.quaternion_matrix([w,x,y,z])
            if 'scale' in n:m=m@np.diag(n['scale']+[1])
            if 'translation' in n:m[:3,3]=n['translation']
        M=M@m
        if 'mesh' in n and not any(k in n['name'] for k in('rusted','rust','graffiti')):ws.append((n['mesh'],M))
        for c in n.get('children',[]):walk(c,M)
    for r in g['scenes'][0]['nodes']:walk(r,np.eye(4))
    P=[];U=[];I=[];slots={};total=sum(g['accessors'][p['indices']]['count']//3 for m,_ in ws for p in g['meshes'][m]['primitives'])
    off=0
    mats=sorted({p['material'] for m,_ in ws for p in g['meshes'][m]['primitives']})
    for mi in mats:
        b=g['materials'][mi].get('pbrMetallicRoughness',{}).get('baseColorTexture');s=512 if a in big and mi==mats[0] else 256
        xy=slot(s);im=Image.open(D+g['images'][g['textures'][b['index']]['source']]['uri']).convert('RGB').resize((s,s),Image.LANCZOS) if b else Image.new('RGB',(s,s),(90,90,90));A.paste(im,xy);slots[mi]=(*xy,s)
    for m,M in ws:
        for p in g['meshes'][m]['primitives']:
            v=acc(p['attributes']['POSITION']).astype('f8');v=v@M[:3,:3].T+M[:3,3];u=acc(p['attributes']['TEXCOORD_0']).astype('f4');i=acc(p['indices']).reshape(-1,3).astype('i8')
            x,y,s=slots[p['material']];u=np.stack([(x+1+np.clip(u[:,0]%1.00001,0,1)*(s-2))/W,(y+1+np.clip(u[:,1]%1.00001,0,1)*(s-2))/W],1)
            # split by uv islands preserved: simplify geometry welded, then re-project uv by nearest vertex
            tt=max(12,int(t*len(i)/total))
            if len(i)>tt*1.1:
                nv,ni=fs.simplify(v.astype('f4'),i.astype('i4'),target_count=tt,agg=3)
                from scipy.spatial import cKDTree
                # per-corner uv from closest source triangle centroid region keeps seams tidy
                c=nv[ni];cen=c.mean(1,keepdims=True);q=(c*.94+cen*.06).reshape(-1,3);_,k=cKDTree(v).query(q);uu=u[k].reshape(-1,3,2)
                # fix seam-crossing triangles
                _,kc=cKDTree(v).query(cen[:,0]);uc=u[kc];bad=(np.ptp(uu,axis=1).max(1)>.045*(s/256));uu[bad]=uc[bad][:,None]
                P.append(c.reshape(-1,3));U.append(uu.reshape(-1,2));n=len(ni)*3;I.append(np.arange(n).reshape(-1,3)+off);off+=n
            else:P.append(v);U.append(u);I.append(i+off);off+=len(v)
    P=np.concatenate(P).astype('f4');U=np.concatenate(U);I=np.concatenate(I);lo,hi=P.min(0),P.max(0);P-=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
    # smooth normals by position
    fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);key=np.round(P*2000).astype('i4');_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();N=np.zeros((inv.max()+1,3))
    for k in range(3):np.add.at(N,inv[I[:,k]],fn)
    N=N[inv];fl=np.repeat(fn,3,0) if len(I)*3==len(P) else N;N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;fl=fl/(np.linalg.norm(fl,axis=1,keepdims=True)+1e-12)
    if len(I)*3==len(P):h=(N*fl).sum(1)<.55;N[h]=fl[h]
    q=lambda a,d:base64.b64encode(a.astype(d).tobytes()).decode();sc=32000/np.abs(P).max()
    out[a]=dict(s=float(1/sc),P=q(np.round(P*sc),'<i2'),N=q(np.round(N*127),'i1'),U=q(np.round(U*65535),'<u2'),I=q(I.ravel(),'<u2'),b=(hi-lo).round(3).tolist());print(a,len(P),len(I),out[a]['b'])
json.dump(out,open('out2/props.json','w'),separators=(',',':'));A.save('out2/props.webp',quality=84);print(len(free))
