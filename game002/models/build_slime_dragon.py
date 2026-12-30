"""Blender boss source. Run: blender -b -t 6 -P build_slime_dragon.py -- OUTPUT_DIRECTORY"""
import bpy, math, sys, random
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
random.seed(44)
out=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path(__file__).resolve().parent
out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene
def mat(name,c,metal=0,rough=.2,coat=.6,trans=0,emit=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;p.inputs['Coat Weight'].default_value=coat;p.inputs['Coat Roughness'].default_value=.12;p.inputs['Transmission Weight'].default_value=trans;p.inputs['IOR'].default_value=1.37
 if emit:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emit
 return m
jade=mat('viscous sapphire jade',(.009,.15,.125),.24,.21,.92,.14)
gloss=mat('translucent teal gel',(.011,.29,.22),.13,.16,.91,.16)
dark=mat('deep green gel',(.009,.09,.12),.2,.3,.7)
belly=mat('belly gel',(.04,.28,.19),.06,.20,.9,.20)
horn=mat('glassy bone',(.32,.81,.71),.21,.16,.85)
mem=mat('stretching wing membrane',(.013,.14,.16),.13,.27,.75,.19)
for m,lo,hi in [(jade,(.002,.032,.035),(.035,.36,.23)),(gloss,(.003,.058,.049),(.045,.48,.29)),(belly,(.01,.085,.077),(.08,.47,.27)),(mem,(.002,.029,.043),(.035,.31,.23))]:
 nodes=m.node_tree.nodes;links=m.node_tree.links;pbr=nodes.get('Principled BSDF')
 tex=nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=3.6;tex.inputs['Detail'].default_value=4;tex.inputs['Roughness'].default_value=.66
 ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.22;ramp.color_ramp.elements[0].color=(*lo,1);ramp.color_ramp.elements[1].position=.78;ramp.color_ramp.elements[1].color=(*hi,1)
 links.new(tex.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs[0],pbr.inputs['Base Color'])
 fine=nodes.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=18;fine.inputs['Detail'].default_value=2
 bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.24;bump.inputs['Distance'].default_value=.045;links.new(fine.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs[0],pbr.inputs['Normal'])
inner=mat('molten yellow iris',(1,.52,.037),.18,.18,.4,0,.45)
pupil=mat('black pupil',(.008,.015,.019),.0,.15,.6)
white=mat('white bloom',(.84,.98,.91),.03,.2,.4,0,.65)
gold=mat('flower heart',(.98,.67,.14),.15,.25,.4,0,.35)
bubble=mat('gel highlights',(.12,.79,.65),.05,.12,.9,.18)
mouth=mat('mouth shadow',(.017,.024,.037),0,.38,.1)
def link(o,m):o.data.materials.append(m);return o
def sphere(name,loc,size,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=loc)
 o=bpy.context.object;o.name=name;o.scale=size;o.rotation_euler=rot
 for f in o.data.polygons:f.use_smooth=True
 return link(o,m)
def sweep(name,points,radii,m,sides=18):
 pts=[Vector(p) for p in points];vs=[];faces=[]
 for j,p in enumerate(pts):
  tangent=(pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)]).normalized()
  ref=Vector((0,1,0)) if abs(tangent.y)<.91 else Vector((1,0,0))
  u=tangent.cross(ref).normalized();v=tangent.cross(u).normalized()
  for k in range(sides):
   a=2*pi*k/sides;vs.append(p+(u*cos(a)+v*sin(a))*radii[j])
 for j in range(len(pts)-1):
  for k in range(sides):a=j*sides+k;b=j*sides+(k+1)%sides;faces.append((a,b,b+sides,a+sides))
 faces.extend([tuple(range(sides-1,-1,-1)),tuple((len(pts)-1)*sides+k for k in range(sides))])
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],faces);mesh.update()
 o=bpy.data.objects.new(name,mesh);sc.collection.objects.link(o);link(o,m)
 for f in mesh.polygons:f.use_smooth=True
 sub=o.modifiers.new('soft gel curves','SUBSURF');sub.levels=2;sub.render_levels=2
 return o
def tapered(name,a,b,r,m):
 a,b=Vector(a),Vector(b);q=a.lerp(b,.52)
 return sweep(name,[a,a.lerp(b,.25),q,a.lerp(b,.8),b],[r,r*.92,r*.67,r*.32,.003],m,14)
def pose_rod(name,a,b,r,m):return sweep(name,[a,Vector(a).lerp(Vector(b),.12),Vector(a).lerp(Vector(b),.88),b],[r*.70,r,r*.84,r*.52],m)
# Voluminous dragon torso; camera is in -Y.
sphere('heart of slime',(0,.24,-.17),(1.02,.78,1.19),jade)
sphere('throat',(0,-.16,.53),(.71,.67,.83),gloss)
sphere('chest gel',(0,-.48,-.34),(.72,.47,.79),belly)
def headloft(name,profiles,m):
 verts=[];faces=[];n=24
 for y,z,w,h in profiles:
  for i in range(n):
   a=2*pi*i/n;verts.append((w*cos(a),y,z+h*sin(a)))
 for j in range(len(profiles)-1):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;faces.append((a,b,b+n,a+n))
 faces.extend([tuple(range(n-1,-1,-1)),tuple((len(profiles)-1)*n+i for i in range(n))])
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 o=bpy.data.objects.new(name,mesh);sc.collection.objects.link(o);link(o,m)
 for f in mesh.polygons:f.use_smooth=True
 sub=o.modifiers.new('sculpted gel','SUBSURF');sub.levels=2;return o
headloft('long predatory skull',[(.17,1.22,.37,.29),(-.22,1.34,.70,.50),(-.63,1.30,.69,.48),(-1.0,1.20,.53,.31),(-1.35,1.10,.42,.22),(-1.80,1.02,.43,.20),(-2.02,1.00,.48,.18),(-2.16,.98,.32,.11)],jade)
headloft('open lower jaw',[(-.45,.91,.39,.22),(-.82,.65,.47,.24),(-1.21,.51,.41,.12),(-1.63,.45,.36,.12),(-1.98,.42,.34,.13),(-2.12,.46,.22,.07)],gloss)
headloft('deep mouth',[(-.49,.93,.41,.23),(-.93,.78,.37,.27),(-1.34,.68,.33,.21),(-1.92,.68,.28,.15),(-2.04,.65,.21,.10)],mouth)
sphere('tongue',(0,-1.73,.51),(.22,.31,.065),dark)
for side in [-1,1]:
 s=side
 sweep('sculpted cheek',[(s*.38,-.13,1.00),(s*.68,-.52,1.08),(s*.56,-.93,.94),(s*.42,-1.29,.91)],[.22,.23,.14,.03],gloss)
 sphere('eye socket',(s*.57,-.88,1.35),(.21,.20,.12),dark,(0,s*.3,s*.31))
 sphere('gold eye',(s*.63,-1.004,1.36),(.165,.106,.081),inner,(0,-s*.35,s*.40))
 sphere('slit eye',(s*.661,-1.073,1.36),(.031,.025,.072),pupil,(0,-s*.27,s*.37))
 sweep('serrated predatory brow',[(s*.29,-1.14,1.37),(s*.54,-1.02,1.49),(s*.73,-.81,1.55),(s*.80,-.61,1.50)],[.055,.105,.12,.035],jade)
 sphere('nostril',(s*.34,-1.98,1.11),(.12,.052,.042),dark,(0,s*.20,s*.25))
 sweep('curving antler horn',[(s*.50,-.10,1.59),(s*.83,.02,1.94),(s*1.12,.22,2.31),(s*1.18,.52,2.57),(s*1.04,.70,2.79)],[.22,.20,.14,.065,.004],horn)
 for k in range(3):
  tapered('cheek spike',(s*(.65+.02*k),-.19+k*.14,1.22-.19*k),(s*(1.03+.13*k),.17+k*.18,1.47-.22*k),.15-k*.025,horn)
 for k in range(6):
  y=-1.94+k*.18;x=s*(.30+.018*k)
  tapered('upper fang',(x,y,.90+.035*k),(x*1.035,y-.035,.70-.035*(k==4)+.018*k),.060 if k!=4 else .098,horn)
 for k in range(5):
  y=-1.90+k*.20;x=s*(.29+.012*k)
  tapered('lower tooth',(x,y,.54+.032*k),(x*1.05,y-.04,.71+.038*k),.047,horn)
 # Thick gel arms and claws.
 sweep('forearm',[(s*.68,-.17,.24),(s*1.07,-.23,-.23),(s*1.24,-.76,-.47),(s*1.14,-1.13,-.69)],[.37,.32,.24,.20],gloss)
 sphere('clawed hand',(s*1.14,-1.13,-.69),(.34,.29,.19),jade)
 for k in range(3):
  x=s*(.97+k*.15)
  sweep('hooked claw',[(x,-1.25,-.66),(x,-1.49,-.68),(x,-1.65,-.78),(x,-1.64,-.89)],[.094,.078,.045,.005],horn)
 sphere('rear haunch',(s*.73,.39,-.92),(.61,.61,.59),jade)
 for k in range(4):
  x=s*(.64+.14*k)
  tapered('rear claws',(x,.02,-1.22),(x,-.32,-1.45),.075,horn)
 for j in range(6):
  z=.57-j*.28;x=s*(.69+.09*sin(j))
  sphere('surface droplets',(x,-.57,z),(.10,.07,.15),bubble)
# Curling muscular tail with a dripping taper.
tailPts=[(0,.53,-.60),(.37,.89,-1.02),(1.05,1.02,-1.37),(1.62,.53,-1.52),(1.96,-.18,-1.60),(1.63,-.85,-1.63),(.93,-.99,-1.69),(.55,-.67,-1.79)]
sweep('serpentine slime tail',tailPts,[.47,.44,.36,.29,.25,.20,.13,.01],gloss)
for i,p in enumerate(tailPts[1:-1]):
 x,y,z=p;tapered('tail ridge',(x,y,z+.19),(x-.16,y+.07,z+.49),.10,horn)
for k in range(6):
 z=1.64-.30*k
 tapered('dorsal fin',(0,.50,z),(0,.88,z+.23),.17,horn)
# Gel droplets hanging from lower body.
for j in range(10):
 a=2*pi*j/10;x=.80*cos(a);y=.23+.54*sin(a);z=-1.07
 sweep('viscous drip',[(x,y,z),(x*1.06,y,z-.20),(x*1.08,y,z-.36),(x*1.06,y,z-.49-random.random()*.15)],[.095,.07,.045,.012],gloss)
# The coveted white herb floats inside a clear bubble embedded in the belly.
sphere('embedded translucent pocket',(0,-.87,-.29),(.31,.11,.35),mat('inner gel window',(.035,.28,.22),.05,.12,.90,.65))
pose_rod('flower stem',(0,-.98,-.50),(0,-1.00,-.23),.022,belly)
sphere('herb leaf',(-.073,-.98,-.40),(.095,.024,.043),bubble,(0,-.48,0))
sphere('herb leaf',(.08,-.98,-.33),(.095,.024,.04),bubble,(0,.52,0))
for k in range(6):
 a=k*pi/3;sphere('suspended white petal',(.095*cos(a),-1.04,-.17+.095*sin(a)),(.067,.036,.067),white)
sphere('magic flower center',(0,-1.08,-.17),(.047,.035,.047),gold)
# Wing membrane mesh and thick ribs; wing objects rotate as a group.
wings=[]
for sign in [-1,1]:
 root=bpy.data.objects.new('wing hinge',None);sc.collection.objects.link(root);root.location=(sign*.61,.49,.54);wings.append(root)
 local=[]
 def P(x,y,z):return (sign*x,y,z)
 # Swept-back irregular, scalloped wing silhouette.
 A=P(0,0,0);B=P(.65,.13,1.10);C=P(1.81,.28,2.05);D=P(2.48,.48,1.06);E=P(1.82,.28,.73);F=P(2.00,.58,.10);G=P(1.34,.30,.32);H=P(1.21,.55,-.65);I=P(.57,.30,-.13)
 outline=[A,B,C,D,E,F,G,H,I]
 hub=P(.94,.02,.66)
 verts=[hub]+outline
 faces=[(0,i+1,(i+1)%len(outline)+1) for i in range(len(outline))]
 me=bpy.data.meshes.new('wing membrane');me.from_pydata(verts,[],faces);me.update()
 o=bpy.data.objects.new('wing membrane',me);sc.collection.objects.link(o);link(o,mem)
 solid=o.modifiers.new('gel membrane thickness','SOLIDIFY');solid.thickness=.026
 bevel=o.modifiers.new('soft edges','BEVEL');bevel.width=.045;bevel.segments=3
 for f in me.polygons:f.use_smooth=True
 local.append(o)
 for j in range(len(outline)-1):local.append(sweep('wing edge',[outline[j],Vector(outline[j]).lerp(Vector(outline[j+1]),.43)+Vector((0,-.13,.04)),outline[j+1]],[.079 if j<3 else .052,.057 if j<3 else .033,.045 if j<3 else .025],gloss))
 for endpoint in [C,D,F,H]:local.append(sweep('veined membrane',[A,Vector(A).lerp(Vector(endpoint),.44)+Vector((0,-.20,.13)),endpoint],[.10,.065,.012],gloss))
 local.append(tapered('wing claw',C,P(1.88,.42,1.87),.082,horn))
 for o in local:o.parent=root
# Camera and dramatic lighting
bpy.ops.object.camera_add(location=(4.1,-12,3.2));cam=bpy.context.object;sc.camera=cam
cam.rotation_euler=(Vector((0,0,.36))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=6.55
def area(name,loc,energy,color,size):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.color=color;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area('bright key',(-4,-5,7),490,(.76,.94,1),3.0)
area('emerald rim',(4,2,5),1350,(.32,1,.7),2.7)
area('violet bounce',(3,-4,-3),160,(.43,.48,1),3.0)
sc.world=bpy.data.worlds.new('Cave reflection');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.14,.23,.24,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.32
sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.use_denoising=False;sc.cycles.max_bounces=4
sc.render.film_transparent=True;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_x=480;sc.render.resolution_y=480;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.exposure=.20
bpy.ops.wm.save_as_mainfile(filepath=str(out/'slime_dragon.blend'))
for j,d in enumerate([-.23,-.11,0,.11,.23]):
 for i,w in enumerate(wings):w.rotation_euler.z=d*(-1 if i==0 else 1)
 sc.render.filepath=str(out/f'dragon_{j}.png');bpy.ops.render.render(write_still=True)
