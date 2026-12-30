"""Render ADV creature flap frames from the existing Blender enemy models."""
import bpy,math,sys
from pathlib import Path
from mathutils import Matrix,Vector
src,dst=map(Path,sys.argv[sys.argv.index('--')+1:])
dst.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(src))
sc=bpy.context.scene
models={c.name:c for c in sc.collection.children}
for m in models.values():
    sc.collection.children.unlink(m)
    for o in m.objects:
        if not o.parent:o.location=(0,0,0)
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False
sc.render.resolution_x=192;sc.render.resolution_y=192;sc.render.resolution_percentage=100
sc.render.film_transparent=True
sc.world=bpy.data.worlds.new('Light');sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.67,.79,.93,1)
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.8
bpy.ops.object.camera_add(location=(0,-7,1.1))
cam=bpy.context.object;sc.camera=cam
cam.rotation_euler=(Vector((0,0,0))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=2.9
bpy.ops.object.light_add(type='AREA',location=(1,-4,5));lamp=bpy.context.object
lamp.data.energy=300;lamp.data.shape='DISK';lamp.data.size=4
lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
for name in ['moth','wasp','bat']:
    group=models[name];sc.collection.children.link(group)
    parts=[(o,o.matrix_local.copy(),1 if o.name.startswith('right') else -1) for o in group.objects if o.name.startswith(('left','right'))]
    for i,angle in enumerate([-1.03,-.52,0,.52,1.03]):
        for o,orig,side in parts:
            pivot=Vector((side*.18,.08,.13))
            o.matrix_local=Matrix.Translation(pivot)@Matrix.Rotation(angle*side,4,'Z')@Matrix.Translation(-pivot)@orig
        sc.render.filepath=str(dst/f'{name}_{i}.png')
        bpy.ops.render.render(write_still=True)
    sc.collection.children.unlink(group)
