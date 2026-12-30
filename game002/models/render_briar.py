# Run after build_briar.py with blender -b -t 6 -P render_briar.py
import bpy, random, math
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
root=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'briar.blend'))
sc=bpy.context.scene
models={c.name:c for c in sc.collection.children}
for m in models.values():
    sc.collection.children.unlink(m);m.use_fake_user=True
    for o in m.objects:
        if not o.parent:o.location=(0,0,0)
sc.render.engine='CYCLES';sc.cycles.samples=6;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3
sc.render.resolution_x=800;sc.render.resolution_y=1120;sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new('Sky');sc.world.use_nodes=True
sc.view_settings.view_transform='AgX'
sc.render.image_settings.file_format='WEBP';sc.render.image_settings.quality=92
bpy.ops.object.camera_add();cam=bpy.context.object;sc.camera=cam
cam.data.lens=37;cam.data.clip_end=500
bpy.ops.object.light_add(type='SUN');sun=bpy.context.object;sun.rotation_euler=(.65,-.44,-.8);sun.data.angle=.13
def aim(a,b):
    cam.location=a;cam.rotation_euler=(Vector(b)-Vector(a)).to_track_quat('-Z','Y').to_euler()
def add(name,xyz,scale=1,yaw=0):
    o=bpy.data.objects.new(name,None);sc.collection.objects.link(o);o.location=xyz;o.instance_type='COLLECTION';o.instance_collection=models[name]
    o.scale=(scale,)*3 if type(scale) in [float,int] else scale;o.rotation_euler.z=yaw
def shape(xyz,s,c,sphere=False,rot=0):
    if sphere:bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,location=xyz)
    else:bpy.ops.mesh.primitive_cube_add(size=2,location=xyz)
    o=bpy.context.object;o.scale=s;o.rotation_euler.z=rot
    m=bpy.data.materials.get(c)
    if not m:
        m=bpy.data.materials.new(c);m.diffuse_color=(*[(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)],1)
    o.data.materials.append(m)
def render(k):
    sc.render.filepath=str(root.parent/'img'/('briar_'+k+'.webp'));bpy.ops.render.render(write_still=True)
def reset(cave=False):
    for ob in list(sc.objects):
        if ob!=cam and ob!=sun:bpy.data.objects.remove(ob,do_unlink=True)
    sky=sc.world.node_tree.nodes.get('Background')
    sky.inputs[0].default_value=(.09,.14,.34,1) if cave else (.49,.71,1,1)
    sky.inputs[1].default_value=.58 if cave else 1.02
    sun.data.energy=.65 if cave else 3.5;sun.data.color=(.54,.67,1) if cave else (1,.84,.65)
    random.seed(47)
R=random.uniform
def tree(x,y,z,s):
    add('elder'+str(random.randrange(3)),(x,y,z),s,R(-pi,pi))
reset();aim((0,-23,5.7),(0,6,2.8))
sun.rotation_euler=(.72,.35,.34);sun.data.energy=5;sc.view_settings.exposure=.75
shape((0,6,-.36),(90,100,.35),'619349')
for i in range(22):
    shape((R(-44,44),R(23,60),R(-5,-2)),(R(8,20),R(15,22),R(7,15)),random.choice(['72984f','558065','859948']),True)
for i in range(7):
    shape((R(-48,48),66,R(11,23)),(R(9,20),5,R(1.3,3.7)),'eef4fa',True)
add('chapel',(.6,7,.3),1.12,-.24)
verts=[]
for i in range(56):
    y=-22+.54*i
    for side in [-1,1]:verts.append((1.12*sin(y*.27)+side*(2.4-.021*i),y,.036))
path=bpy.data.meshes.new('Footpath');path.from_pydata(verts,[],[(i,i+1,i+3,i+2) for i in range(0,len(verts)-2,2)])
ob=bpy.data.objects.new('Footpath',path);sc.collection.objects.link(ob)
sand=bpy.data.materials.new('sand');sand.diffuse_color=(.64,.46,.27,1);ob.data.materials.append(sand)
for i in range(24):
    y=-19+1.06*i;x=sin(y*.27)*1.12

    for side in [-1,1]:
        for j in range(3):
            xx=x+side*R(2.57,5.8)
            shape((xx,y+R(-.4,.4),.13),(.25,.25,R(.18,.39)),random.choice(['617f40','437940','96ac53']),True)
            for k in range(2):shape((xx+R(-.24,.24),y+R(-.35,.35),.42),(.075,.08,.12),random.choice(['fff4af','a185db','e9c8cc']),True)
        if i%3==0:
            xx=x+side*(2.64-i*.036);shape((xx,y,.48),(.11,.13,.56),'78503d')
            for z in [.29,.71]:shape((xx,y+1.5,z),(.08,1.66,.075),'85664b',False,-.27*cos((y+1.5)*.27))
for side in [-1,1]:
    for j in range(6):
        add('cottage',(side*R(5.6,9.6),-5+j*5.85,.01),R(.85,1.3),-side*R(.35,1.06))
    for j in range(48):
        tree(side*R(8,25),R(-15,34),0,R(.77,2.0))
    for j in range(6):tree(side*R(5.3,7),R(-16,-8),0,R(.9,1.4))
render('village')
sc.view_settings.exposure=0
reset();aim((0,-16,11),(0,7,6))
shape((0,18,-.4),(90,100,.4),'22493d')
for j in range(225):
    x=R(-34,34);y=R(-10,70)
    tree(x,y,0,R(.73,1.32) if abs(x)>4 else R(.71,.88))
render('wood')
for i in range(19):
    y=R(-3,19);x=R(-.32,.32)*(y+16)
    add(random.choice(['moth','wasp']),(x,y,R(8,12.4)),R(.32,.84),R(-.65,.65))
render('forest')
reset(True);sc.view_settings.exposure=1.25;sc.cycles.samples=5;aim((0,-14,6.8),(0,12,5.4))
shape((0,25,-.22),(35,65,.2),'171b3c')
for i in range(22):
    y=-12+i*2.35
    for side in [-1,1]:
        for z in [0,7,14]:
            add('crag',(side*R(8.6,11.6),y,z),(1.65,1.82,R(1.6,3.3)),-side*1.28+R(-.45,.45))
        add('crag',(side*R(1,6),y,15),(1.6,1.8,-1.25),R(-pi,pi))
        if i%4==0:
            bpy.ops.object.light_add(type='POINT',location=(side*1.6,y,5+sin(i)*2))
            lamp=bpy.context.object;lamp.data.energy=1300;lamp.data.color=(.1,.7,1) if side>0 else (.64,.24,1);lamp.data.shadow_soft_size=1.15
for i in range(12):add('crag',(R(-7,7),29,R(0,12)),2)
for y in [-12,-4,6,16]:
    bpy.ops.object.light_add(type='AREA',location=(0,y,9))
    beam=bpy.context.object;beam.data.energy=480;beam.data.color=(.45,.78,1);beam.data.size=4
render('cave')
for i in range(17):
    y=R(-5,12);x=R(-.29,.29)*(y+14)
    add(random.choice(['iris','bat']),(x,y,R(3.5,10.7)),R(.4,1.12),R(-.7,.7))
render('swarm')
