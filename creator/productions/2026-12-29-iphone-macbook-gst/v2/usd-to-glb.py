import bpy,sys
from mathutils import Vector
src,dst=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.usd_import(filepath=src,import_usd_preview=True)
mn=[1e9]*3;mx=[-1e9]*3;n=0
for o in bpy.data.objects:
    if o.type=='MESH':
        n+=len(o.data.polygons)
        for c in o.bound_box:
            w=o.matrix_world@Vector(c)
            for i in range(3): mn[i]=min(mn[i],w[i]);mx[i]=max(mx[i],w[i])
print(src,'polys',n,'min',[round(x,4) for x in mn],'max',[round(x,4) for x in mx])
def tree(o,d=0):
    if d<5: print('  '*d,o.name,o.type,o.animation_data is not None,[m.name for m in (o.data.materials if o.type=='MESH' else [])][:2])
    for c in o.children: tree(c,d+1)
for o in bpy.context.scene.objects:
    if not o.parent: tree(o)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_image_format='AUTO',export_animations=False)
