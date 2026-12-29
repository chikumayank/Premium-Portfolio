import bpy,bmesh,sys,time,math,os
from mathutils import Vector,Matrix
a=sys.argv[sys.argv.index('--')+1:];usd,out,spp,pct=a[0],a[1],int(a[2]),int(a[3]);frames=eval(a[4])
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=S.collection
bpy.ops.wm.usd_import(filepath=usd,import_usd_preview=True);bpy.context.view_layer.update()
CUT=-.7485+1.498*.1525   # 15.25% of the height = GST share of an 18%-inclusive price
X=Matrix.Rotation(math.pi,4,'Z')@Matrix.Scale(10,4)@Matrix.Translation((-.0186,.0101,0))  # source z-up: screen faces +/-y
top=bpy.data.objects.new('top',None);bot=bpy.data.objects.new('bot',None);C.objects.link(top);C.objects.link(bot)
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for q,v in k.items(): b.inputs[q.replace('_',' ')].default_value=v
    return m
GST=mat('gst',Base_Color=(1,.13,.012,1),Roughness=.12,Coat_Weight=1.,Subsurface_Weight=.5,Subsurface_Radius=(.25,.06,.02),Subsurface_Scale=.5,Emission_Color=(1,.12,.01,1),Emission_Strength=.55)
INN=mat('in',Base_Color=(.02,.02,.022,1),Roughness=.35,Metallic=.8)
src=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.endswith('.001') and not o.name.startswith('xsuxta')]
allm=[o for o in bpy.data.objects if o.type=='MESH']
for o in src:
    me=o.data.copy();me.transform(X@o.matrix_world)
    zs=[v.co.z for v in me.vertices];lo,hi=min(zs),max(zs)
    for part in('t','b'):
        if part=='t' and hi<CUT or part=='b' and lo>CUT: continue
        m2=me.copy()
        if lo<CUT<hi:
            bm=bmesh.new();bm.from_mesh(m2);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,CUT),plane_no=(0,0,1),clear_inner=part=='t',clear_outer=part=='b');bm.to_mesh(m2);bm.free()
        n=bpy.data.objects.new(o.name+part,m2);C.objects.link(n);n.parent=top if part=='t' else bot
        if part=='b': m2.materials.clear();m2.materials.append(GST)
for o in allm: bpy.data.objects.remove(o)
def plate(z,par,m,t):  # solid face where the phone is cut
    s=bpy.data.curves.new('p','CURVE');s.dimensions='2D';s.fill_mode='BOTH';s.extrude=t;w,h,r=.352,.0445,.03;pts=[]
    for cx,cy,a0 in((w-r,h-r,0),(-w+r,h-r,90),(-w+r,-h+r,180),(w-r,-h+r,270)):
        for i in range(9): q=math.radians(a0+i*11.25);pts.append((cx+r*math.cos(q),cy+r*math.sin(q)))
    sp=s.splines.new('POLY');sp.points.add(len(pts)-1);sp.use_cyclic_u=True
    for p,q in zip(sp.points,pts): p.co=(*q,0,1)
    s.materials.append(m);o=bpy.data.objects.new('p',s);C.objects.link(o);o.location=(0,0,z);o.parent=par
plate(CUT+.004,top,INN,.004);plate(CUT-.004,bot,GST,.004)
fl=bpy.data.meshes.new('f');fl.from_pydata([(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)],[],[(0,1,2,3)]);f=bpy.data.objects.new('f',fl);C.objects.link(f);f.location.z=-.752
fm=mat('floor',Base_Color=(.018,.016,.017,1),Roughness=.2);nt=fm.node_tree;nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=2.2;nz.inputs['Detail'].default_value=8;mr=nt.nodes.new('ShaderNodeMapRange');mr.inputs['To Min'].default_value=.08;mr.inputs['To Max'].default_value=.38;tc=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tc.outputs['Object'],nz.inputs['Vector']);nt.links.new(nz.outputs['Fac'],mr.inputs['Value']);nt.links.new(mr.outputs[0],nt.nodes['Principled BSDF'].inputs['Roughness']);fl.materials.append(fm)
# the amount stands in the set, so it is lit, blurred and reflected with the phone
t=bpy.data.curves.new('t','FONT');t.body='₹25,154';t.font=bpy.data.fonts.load('/usr/share/fonts/opentype/inter/InterDisplay-Black.otf');t.size=.60;t.align_x='CENTER';t.extrude=.03;t.space_character=.94
tm=mat('t',Base_Color=(1,.15,.02,1),Emission_Color=(1,.86,.70,1),Emission_Strength=2.2);t.materials.append(tm);T=bpy.data.objects.new('t',t);C.objects.link(T);T.rotation_euler=(math.pi/2,0,0);T.location=(.02,.62,-.46)
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.006,.006,.008,1)
def area(loc,to,sx,sy,e,c=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.energy=e;l.color=c;l.shape='RECTANGLE';l.size=sx;l.size_y=sy;o=bpy.data.objects.new('a',l);C.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o
key=area((-2.0,-1.8,1.6),(0,0,.1),.5,2.6,75,(1,.97,.93));area((1.9,.6,.9),(0,0,.1),.25,2.4,60,(.75,.85,1));area((0,-1.2,2.8),(0,0,0),2.2,.8,40);area((-1.6,1.6,.4),(0,0,.1),.3,1.8,35,(1,.6,.4))
c=bpy.data.cameras.new('c');c.lens=70;c.sensor_fit='VERTICAL';c.sensor_height=36;c.dof.use_dof=True;c.dof.aperture_fstop=1.4;co=bpy.data.objects.new('c',c);C.objects.link(co);S.camera=co
e=lambda x:x*x*(3-2*x);cl=lambda x:max(0,min(1,x))
for fr in range(0,100):
    s=fr/24;up=e(cl((s-.45)/1.25))*.52+.012*max(0,s-1.7);top.location.z=up;top.rotation_euler=(0,0,math.radians(-14+3.5*s));bot.rotation_euler=(0,0,math.radians(-14+3.5*min(s,.45)+1.2*max(0,s-.45)))
    co.location=(-.55+.10*s,-5.6+.16*s,.12+.03*s);co.rotation_euler=(Vector((0,0,.08))-co.location).to_track_quat('-Z','Y').to_euler();c.dof.focus_distance=5.5-.16*s;GST.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    key.location.x=-2.3+.35*s
    for q,p in((top,'location'),(top,'rotation_euler'),(bot,'rotation_euler'),(co,'location'),(co,'rotation_euler'),(key,'location')): q.keyframe_insert(p,frame=fr)
    c.dof.keyframe_insert('focus_distance',frame=fr);k=cl((s-.5)/.7)
    for m,v in((GST,.28*k),(tm,1.5*cl((s-.95)/.35))): i=m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'];i.default_value=v;i.keyframe_insert('default_value',frame=fr)
    i=GST.node_tree.nodes['Principled BSDF'].inputs['Base Color'];h=cl((s-.2)/.3);i.default_value=(.07+.93*h,.018+.09*h,.024-.014*h,1);i.keyframe_insert('default_value',frame=fr);T.hide_render=s<.9;T.keyframe_insert('hide_render',frame=fr)
    i=tm.node_tree.nodes['Principled BSDF'].inputs['Base Color'];i.default_value=(.02+.6*k,.02+.55*k,.02+.5*k,1);i.keyframe_insert('default_value',frame=fr)
S.render.engine='CYCLES';Y=S.cycles;Y.samples=spp;Y.use_denoising=True;Y.denoiser='OPENIMAGEDENOISE';Y.max_bounces=6;Y.diffuse_bounces=2;Y.glossy_bounces=4;Y.transmission_bounces=3;Y.caustics_reflective=False;Y.caustics_refractive=False;Y.sample_clamp_indirect=4;S.render.use_persistent_data=True;S.render.use_motion_blur=True;S.render.motion_blur_shutter=.5
S.render.resolution_x=1080;S.render.resolution_y=1920;S.render.resolution_percentage=pct;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.55
for fr in frames:
    q=time.time();S.frame_set(fr);S.render.filepath=f'{out}{fr:04d}.png';bpy.ops.render.render(write_still=True);print('SECS',fr,round(time.time()-q,1),flush=True)
