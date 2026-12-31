# Photoreal shots for the 70s film (Blender Cycles). film.py -- SCENE outprefix spp pct "[frames]"
import bpy,bmesh,sys,time,math,os
from mathutils import Vector,Matrix
H=os.path.dirname(os.path.abspath(__file__));a=sys.argv[sys.argv.index('--')+1:];sc,out,spp,pct=a[0],a[1],int(a[2]),int(a[3]);frames=eval(a[4])
USD={'iphone':os.environ.get('IPHONE_USD'),'mac':os.environ.get('MAC_USD')}
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=S.collection;e=lambda x:x*x*(3-2*x);cl=lambda x:max(0,min(1,x))
def link(o): C.objects.link(o);return o
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for q,v in k.items(): b.inputs[q.replace('_',' ')].default_value=v
    return m
def tex(m,path,sock,data=False,scale=None):
    nt=m.node_tree;i=nt.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(path,check_existing=True);b=nt.nodes['Principled BSDF']
    if data:i.image.colorspace_settings.name='Non-Color'
    if scale:
        c=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3;mp.inputs['Rotation'].default_value=(0,0,math.radians(90));nt.links.new(c.outputs['Object'],mp.inputs[0]);nt.links.new(mp.outputs[0],i.inputs[0])
    if sock=='Normal':
        n=nt.nodes.new('ShaderNodeNormalMap');n.inputs[0].default_value=.6;nt.links.new(i.outputs[0],n.inputs[1]);nt.links.new(n.outputs[0],b.inputs['Normal'])
    else: nt.links.new(i.outputs[0],b.inputs[sock])
def area(loc,to,sx,sy,w,c=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.energy=w;l.color=c;l.shape='RECTANGLE';l.size=sx;l.size_y=sy;o=link(bpy.data.objects.new('a',l));o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o
def world(s,col=None):
    W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;n=W.node_tree;b=n.nodes['Background'];b.inputs[1].default_value=s
    if col: b.inputs[0].default_value=(*col,1)
    else:
        i=n.nodes.new('ShaderNodeTexEnvironment');i.image=bpy.data.images.load(H+'/ph/s.hdr');n.links.new(i.outputs[0],b.inputs[0])
def plane(n,sx,sy,z,m,x=0,y=0,rz=0):
    me=bpy.data.meshes.new(n);me.from_pydata([(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)],[],[(0,1,2,3)]);uv=me.uv_layers.new();[setattr(uv.data[i],'uv',q) for i,q in enumerate(((0,0),(1,0),(1,1),(0,1)))];me.materials.append(m);o=link(bpy.data.objects.new(n,me));o.location=(x,y,z);o.rotation_euler.z=rz;return o
def desk(z=0):
    m=mat('desk',Roughness=.4);tex(m,H+'/ph/diff.jpg','Base Color',scale=.22);tex(m,H+'/ph/rough.jpg','Roughness',True,.22);tex(m,H+'/ph/nor.jpg','Normal',True,.22);plane('desk',30,30,z,m)
def hlmat():
    m=bpy.data.materials.new('hl');m.use_nodes=True;n=m.node_tree;n.nodes.clear();t=n.nodes.new('ShaderNodeBsdfTransparent');t.inputs[0].default_value=(1,.42,.05,1);o=n.nodes.new('ShaderNodeOutputMaterial');n.links.new(t.outputs[0],o.inputs[0]);return m
def marker(x,y,w,h,z,t0,d,m,par=None):  # highlighter stroke, grows left to right
    me=bpy.data.meshes.new('h');me.from_pydata([(0,-h/2,0),(w,-h/2,0),(w,h/2,0),(0,h/2,0)],[],[(0,1,2,3)]);me.materials.append(m);o=link(bpy.data.objects.new('h',me));o.location=(x,y,z);o.visible_shadow=False;o.parent=par
    for t,s in((0,0.0001),(t0,.0001),(t0+d,1)): o.scale.x=s;o.keyframe_insert('scale',index=0,frame=round(t*24))
cam=bpy.data.cameras.new('c');cam.sensor_fit='VERTICAL';cam.sensor_height=36;cam.dof.use_dof=True;co=link(bpy.data.objects.new('c',cam));S.camera=co
def fly(P,L,dur,lens,fs,roll=0,foc=None):  # P,L = camera and look-at start/end
    cam.lens=lens;cam.dof.aperture_fstop=fs
    for fr in range(0,int(dur*24)+2,4):
        q=cl(fr/24/dur);q=q*.6+e(q)*.4;p=Vector(P[0]).lerp(Vector(P[1]),q);l=Vector(L[0]).lerp(Vector(L[1]),q);co.location=p;co.rotation_euler=((l-p).to_track_quat('-Z','Y')@Matrix.Rotation(math.radians(roll),3,'Z').to_quaternion()).to_euler();cam.dof.focus_distance=(l-p).length;co.keyframe_insert('location',frame=fr);co.keyframe_insert('rotation_euler',frame=fr);cam.dof.keyframe_insert('focus_distance',frame=fr)
def load(which,X,skip):
    bpy.ops.wm.usd_import(filepath=USD[which],import_usd_preview=True);bpy.context.view_layer.update();r=[]
    al=[o for o in bpy.data.objects if o.type=='MESH' and o.name!='desk' and not o.name.startswith('h')or o.type=='MESH' and o.parent]
    for o in al:
        if not skip(o): me=o.data.copy();me.transform(X@o.matrix_world);r.append((o.name,o.parent.name if o.parent else '',me))
    for o in al:bpy.data.objects.remove(o)
    return r
PX=lambda x:(x-909)/1000;PY=lambda y:(1286-y)/1000
PAPER={'r5':('n40-040',[(217+369,1348,1397-586,38,.7,.9)],(900,1230),(920,1340),1.5,3.6),'l4':('a49-079',[(866,1346,440,42,.5,.35),(217,1409,650,42,1.2,.5)],(900,1250),(900,1370),1.5,3.4),'b1':('rule-036',[(296,1346,1290,42,.8,.8)],(900,1180),(910,1330),1.5,3.4),'b2':('act-046',[(912,1791,697,42,.6,.45),(210,1854,195,42,1.05,.15),(1170,1854,438,42,1.2,.3),(210,1918,108,42,1.5,.1),(990,1981,322,42,2.5,.4)],(900,1760),(910,1900),1.5,4.4),
 # page, highlight boxes (220 dpi page pixels, start, length), look from -> to, visible width, seconds
'r0':('ntf-01',[(390,838,790,38,.9,.6)],(860,420),(820,800),1.55,2.6),'r1':('ntf-67',[(196,929,560,38,.5,.45)],(640,860),(660,930),1.15,2.2),'r2':('ntf-64',[(222,1425,1290,34,.4,.6)],(860,1340),(900,1430),1.5,2.4),
'a1':('act-039',[(858,596,750,42,1.0,.5),(905,660,700,42,1.5,.4),(212,723,640,42,1.9,.45)],(900,520),(910,680),1.5,4.6),
'a2':('act-044',[(320,1240,1005,42,.7,.6)],(860,1180),(820,1250),1.4,2.6),'a3':('act-041',[(1004,451,602,42,.5,.4),(212,578,895,42,1.0,.55)],(900,470),(900,560),1.5,2.8),
'a4':('act-040',[(930,1284,676,42,.6,.5),(480,1411,996,42,2.0,.7)],(900,1290),(910,1380),1.5,4.6)}
if sc in PAPER:
    pg,hs,l0,l1,vw,dur=PAPER[sc];world(.55);desk();area((-2.4,2.2,1.7),(0,0,0),.6,1.6,42,(1,.93,.84));area((2.6,-1,2),(0,0,0),1,1,8,(.8,.88,1))
    m=mat('paper',Roughness=.62,Specular_IOR_Level=.3);tex(m,f'{H}/pg/{pg}.png','Base Color');b=m.node_tree;mx=b.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;mx.inputs[7].default_value=(.86,.845,.815,1);im=[n for n in b.nodes if n.type=='TEX_IMAGE'][0];b.links.new(im.outputs[0],mx.inputs[6]);b.links.new(mx.outputs[2],b.nodes['Principled BSDF'].inputs['Base Color'])
    nx,ny=48,64;f=lambda x,y:.006+.010*math.sin(1.7*x+1.1*y+.4)+.010+.075*max(0,(x*.8+y*.55-1.15))**1.7;vs=[];fc=[]
    for j in range(ny+1):
        for i in range(nx+1): x=(i/nx-.5)*1.818;y=(j/ny-.5)*2.573;vs.append((x,y,f(x,y)))
    for j in range(ny):
        for i in range(nx): q=j*(nx+1)+i;fc.append((q,q+1,q+nx+2,q+nx+1))
    me=bpy.data.meshes.new('p');me.from_pydata(vs,[],fc);uv=me.uv_layers.new()
    for l in me.loops: v=me.vertices[l.vertex_index].co;uv.data[l.index].uv=(v.x/1.818+.5,v.y/2.573+.5)
    for p in me.polygons:p.use_smooth=True
    me.materials.append(m);link(bpy.data.objects.new('p',me));w=mat('under',Base_Color=(.8,.79,.76,1),Roughness=.7);plane('u',1.818,2.573,.004,w,.06,-.05,math.radians(3.2));plane('u2',1.818,2.573,.002,w,-.05,.03,math.radians(-2.1))
    hm=hlmat()
    for x,y,ww,h,t0,d in hs:
        x0=PX(x);yy=PY(y+h/2+(15 if sc=="pn" else 0));marker(x0,yy,ww/1000,h/1000,max(f(x0+k*ww/8000,yy) for k in range(9))+.0012,t0,d,hm)
    # a pen, out of focus at the edge
    pm=mat('pen',Base_Color=(.01,.01,.012,1),Roughness=.18,Metallic=.3);bpy.ops.mesh.primitive_cylinder_add(radius=.028,depth=1.3,vertices=40,location=(PX(l1[0])+.62,PY(l1[1])-.95,.07));p=bpy.context.object;p.rotation_euler=(math.radians(90),0,math.radians(-38));p.data.materials.append(pm)
    for q in p.data.polygons:q.use_smooth=True
    D=vw*16/9*50/36;f0=(PX(l0[0]),PY(l0[1]),.01);f1=(PX(l1[0]),PY(l1[1]),.01);T=Vector((.10,-.50,.86)).normalized()
    fly([Vector(f0)+T*D*1.06,Vector(f1)+T*D*.96],[f0,f1],dur,50,.9 if vw<1.3 else 1.1,-3)
if sc in('pb','pn'):
    X=Matrix.Rotation(-math.pi/2,4,'X')@Matrix.Rotation(math.pi,4,'Z')@Matrix.Scale(10,4)@Matrix.Translation((-.0186,.0101,0))
    ms=load('iphone',X,lambda o:o.name.endswith('.001') or o.name.startswith('xsuxta'));lo=min(v.co.z for _,_,m in ms for v in m.vertices);sz=0
    img=H+('/pg/s_buy.png' if sc=='pb' else '/pg/s_note.png')
    for n,p,me in ms:
        o=link(bpy.data.objects.new('q',me))
        if n.startswith('oGFItx'):
            sz=max(v.co.z for v in me.vertices);m=mat('scr',Base_Color=(0,0,0,1),Roughness=.04,Emission_Strength=1.05);tex(m,img,'Emission Color');me.materials.clear();me.materials.append(m)
    world(.42);desk(lo);area((-2.2,2.4,1.6),(0,0,0),.5,1.4,30,(1,.92,.82));area((2.4,.6,1.6),(0,0,0),.4,1.4,9,(.75,.86,1))
    Q=lambda x,y:((x/1206-.5)*.667,(.5-y/2613)*1.445);hm=hlmat();U=.667/1206
    B=[(553,1061,282,60,1.2,.4)] if sc=='pb' else [(437,1267,580,42,.8,.35),(48,1315,331,42,1.15,.2),(771,1728,306,42,2.3,.25),(48,1776,529,42,2.55,.3)]
    for x,y,w,h,t0,d in B: qx,qy=Q(x-8,y+h/2+(15 if sc=="pn" else 0));marker(qx,qy,(w+16)*U,(h+(2 if sc=="pn" else 10))*U,sz+.0145,t0,d,hm)
    if sc=='pb': c0,c1=(603,1250),(640,1010);v0,v1,dur=1.05,.60,3.4
    else: c0,c1=(603,1330),(603,1660);v0,v1,dur=.80,.72,5.2
    T=Vector((.16,-.46,.87)).normalized();k=16/9*60/36;f0=(*Q(*c0),sz);f1=(*Q(*c1),sz)
    fly([Vector(f0)+T*v0*k,Vector(f1)+T*v1*k],[f0,f1],dur,60,1.6,-4)
if sc=='ms':
    CUT=1.5185-3.037*.1525;X=Matrix.Scale(10,4);ms=load('mac',X,lambda o:bool(o.parent and o.parent.name.startswith('OqxrmK')))
    hinge=Matrix.Translation((0,1.072,-.02))@Matrix.Rotation(1.915,4,'X')@Matrix.Translation((0,-1.072,.02));A=link(bpy.data.objects.new('A',None));Z=link(bpy.data.objects.new('Z',None));R=link(bpy.data.objects.new('R',None));A.parent=Z.parent=R
    GST=mat('gst',Base_Color=(1,.108,.01,1),Roughness=.12,Coat_Weight=1.,Subsurface_Weight=.5,Subsurface_Radius=(.25,.06,.02),Subsurface_Scale=.5,Emission_Color=(1,.12,.01,1),Emission_Strength=.28);lo=9;hi=-9
    for n,p,me in ms:
        if p[:5] in('PuFNZ','GyyZC','QWSqh'):me.transform(hinge)
        xs=[v.co.x for v in me.vertices];lo=min(lo,min(v.co.z for v in me.vertices));hi=max(hi,max(v.co.z for v in me.vertices))
        for part in'az':
            if part=='a' and min(xs)>CUT or part=='z' and max(xs)<CUT:continue
            m2=me.copy()
            if min(xs)<CUT<max(xs):
                bm=bmesh.new();bm.from_mesh(m2);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(CUT,0,0),plane_no=(1,0,0),clear_inner=part=='z',clear_outer=part=='a');bm.to_mesh(m2);bm.free()
            o=link(bpy.data.objects.new(part,m2));o.parent=A if part=='a' else Z
            if part=='z':m2.materials.clear();m2.materials.append(GST)
    print('mac z',lo,hi)
    dk=mat('in',Base_Color=(.02,.02,.022,1),Roughness=.4,Metallic=.8)
    for par,m,dx in((A,dk,-.003),(Z,GST,.003)):
        me=bpy.data.meshes.new('c');y0,y1,z0,z1=-1.045,1.045,lo+.022,hi-.012;me.from_pydata([(CUT+dx,y0,z0),(CUT+dx,y1,z0),(CUT+dx,y1,z1),(CUT+dx,y0,z1)],[],[(0,1,2,3)]);me.materials.append(m);o=link(bpy.data.objects.new('c',me));o.parent=par
    world(1,(.0012,.0012,.0015));fm=mat('floor',Base_Color=(.018,.016,.017,1),Roughness=.2);nt=fm.node_tree;nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=2.2;nz.inputs['Detail'].default_value=8;mr=nt.nodes.new('ShaderNodeMapRange');mr.inputs['To Min'].default_value=.22;mr.inputs['To Max'].default_value=.5;tc=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tc.outputs['Object'],nz.inputs['Vector']);nt.links.new(nz.outputs[0],mr.inputs[0]);nt.links.new(mr.outputs[0],nt.nodes['Principled BSDF'].inputs['Roughness']);plane('f',40,40,lo-.002,fm)
    t=bpy.data.curves.new('t','FONT');t.body='₹22,866';t.font=bpy.data.fonts.load('/usr/share/fonts/opentype/inter/InterDisplay-Black.otf');t.size=1.02;t.align_x='CENTER';t.extrude=.04;t.space_character=.94;tm=mat('t',Base_Color=(.6,.55,.5,1),Emission_Color=(1,.86,.70,1),Emission_Strength=0);t.materials.append(tm);T=link(bpy.data.objects.new('t',t));T.rotation_euler=(math.pi/2,0,0);T.location=(.1,1.75,lo+.02)
    area((-2.4,3.2,2.6),(0,0,0),.6,3,150,(1,.97,.93));area((3.2,-1.2,2.4),(0,0,0),.4,2.6,60,(.75,.85,1));area((0,-2.5,3.4),(0,0,0),3,.8,60)
    for fr in range(0,100):
        s=fr/24;u=e(cl((s-.35)/1.2));Z.location.x=.36*u+.012*max(0,s-1.5);R.rotation_euler.z=math.radians(-22+4.5*s);R.location.x=-.2
        for q,p in((Z,'location'),(R,'rotation_euler')):q.keyframe_insert(p,frame=fr)
        i=tm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'];i.default_value=1.5*cl((s-.85)/.35);i.keyframe_insert('default_value',frame=fr)
    fly([(-.2,-7.6,3.5),(.1,-7.2,3.1)],[(.24,.25,.35),(.28,.3,.35)],3.5,50,2.0)
if sc=='q5':  # the phone as 20 quarters: orange = GST credit still "alive", one slab goes dark per quarter
    NQ=20;Z0,Z1=-.749,.749;st=(Z1-Z0)/NQ;gap=.011;X=Matrix.Rotation(math.pi,4,'Z')@Matrix.Scale(10,4)@Matrix.Translation((-.0186,.0101,0));R=link(bpy.data.objects.new('R',None))
    ms=load('iphone',X,lambda o:o.name.endswith('.001') or o.name.startswith('xsuxta'))
    MT=[mat(f'g{k}',Base_Color=(1,.13,.012,1),Roughness=.14,Coat_Weight=1.,Subsurface_Weight=.4,Subsurface_Radius=(.25,.06,.02),Subsurface_Scale=.5,Emission_Color=(1,.12,.01,1),Emission_Strength=.28) for k in range(NQ)];SL=[];OB=[]
    for k in range(NQ):  # k=0 is the top slab
        hi=Z1-k*st;lo=hi-st;E=link(bpy.data.objects.new('E',None));E.parent=R;E.location.z=(NQ-1-k)*gap;SL.append(E)
        for n,p,me in ms:
            zs=[v.co.z for v in me.vertices]
            if not zs or max(zs)<=lo or min(zs)>=hi:continue
            bm=bmesh.new();bm.from_mesh(me)
            for z,ci,co_ in((lo,True,False),(hi,False,True)):
                if bm.verts:bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,z),plane_no=(0,0,1),clear_inner=ci,clear_outer=co_)
            m2=bpy.data.meshes.new('s');bm.to_mesh(m2);bm.free()
            if not m2.polygons:continue
            m2.materials.clear()
            for real in(0,1):
                m3=m2.copy() if real else m2
                if real: [m3.materials.append(x) for x in me.materials]
                else: m3.materials.clear();m3.materials.append(MT[k])
                o=link(bpy.data.objects.new('s',m3));o.parent=E;OB.append((o,real,k))
        for z in(lo+.003,hi-.003):
            if k==0 and z>lo+.01 or k==NQ-1 and z<hi-.01:continue
            cu=bpy.data.curves.new('p','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=.003;w,h,r=.352,.0445,.03;pts=[]
            for cx,cy,a0 in((w-r,h-r,0),(-w+r,h-r,90),(-w+r,-h+r,180),(w-r,-h+r,270)):
                for i in range(9): q=math.radians(a0+i*11.25);pts.append((cx+r*math.cos(q),cy+r*math.sin(q)))
            sp=cu.splines.new('POLY');sp.points.add(len(pts)-1);sp.use_cyclic_u=True
            for p_,q in zip(sp.points,pts): p_.co=(*q,0,1)
            cu.materials.append(MT[k]);o=link(bpy.data.objects.new('p',cu));o.location.z=z;o.parent=E
    world(1,(.006,.006,.008));fm=mat('floor',Base_Color=(.018,.016,.017,1),Roughness=.22);plane('f',40,40,-.752,fm)
    area((-2.0,-1.8,1.6),(0,0,.1),.5,2.6,75,(1,.97,.93));area((1.9,.6,.9),(0,0,.1),.25,2.4,60,(.75,.85,1));area((0,-1.2,2.8),(0,0,0),2.2,.8,40);area((-1.6,1.6,.4),(0,0,.1),.3,1.8,35,(1,.6,.4))
    TQ=[1.2+.42*k for k in range(8)]+[6.9+.17*k for k in range(12)]  # when each quarter ends
    for k,t0 in enumerate(TQ):
        b=MT[k].node_tree.nodes['Principled BSDF'];E=SL[k]
        for s,c,em in((0,(1,.13,.012,1),.28),(t0,(1,.13,.012,1),.28),(t0+.05,(1,.45,.2,1),1.4),(t0+.3,(.035,.034,.038,1),0)):
            for nm,v in(('Base Color',c),('Emission Strength',em),('Subsurface Weight',.4 if s<=t0+.05 else 0)): i=b.inputs[nm];i.default_value=v;i.keyframe_insert('default_value',frame=round(s*24))
        for s,x in((0,0),(t0,0),(t0+.08,.03),(t0+.34,0)): E.location.x=x;E.keyframe_insert('location',index=0,frame=round(s*24))
    for o,real,k in OB:
        f0=round((TQ[k]+.12)*24)
        for fr,h in((0,real),(f0-1,real),(f0,not real)): o.scale=(1e-4,)*3 if h else (1,1,1);o.keyframe_insert('scale',frame=fr)
    for fr in(0,245): R.rotation_euler.z=math.radians(158+34*fr/245);R.keyframe_insert('rotation_euler',frame=fr)
    fly([(-.35,-6.5,.25),(.15,-6.0,.35)],[(0,0,-.30),(0,0,-.28)],10.2,70,2.0)
S.render.engine='CYCLES';Y=S.cycles;Y.samples=spp;Y.use_denoising=True;Y.denoiser='OPENIMAGEDENOISE';Y.max_bounces=6;Y.diffuse_bounces=2;Y.glossy_bounces=3;Y.transmission_bounces=3;Y.transparent_max_bounces=6;Y.caustics_reflective=False;Y.caustics_refractive=False;Y.sample_clamp_indirect=4;S.render.use_persistent_data=True;S.render.use_motion_blur=sc in('ms','q5')
S.render.resolution_x=1080;S.render.resolution_y=1920;S.render.resolution_percentage=pct;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.55 if sc in('ms','q5') else .35
for fr in frames:
    if os.path.exists(f'{out}{fr:04d}.png'):continue
    q=time.time();S.frame_set(fr);S.render.filepath=f'{out}{fr:04d}.png';bpy.ops.render.render(write_still=True);print('SECS',sc,fr,round(time.time()-q,1),flush=True)
