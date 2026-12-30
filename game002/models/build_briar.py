"""Blender 4.3: blender -b -t 4 -P build_briar.py. Editable originals and lossless topology table for the browser."""
import bpy, math, os, random, json
from mathutils import Vector, Euler
from math import sin, cos, pi
from pathlib import Path
out=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
rnd=random.Random(379)
R=rnd.uniform
scene=bpy.context.scene
meshes={}; models={}; colors={}
def prototype(key,op,**kw):
    op(**kw); o=bpy.context.object; m=o.data; m.name=key;meshes[key]=m
    bpy.data.objects.remove(o,do_unlink=True)
prototype('ball',bpy.ops.mesh.primitive_uv_sphere_add,segments=12,ring_count=8)
prototype('bud',bpy.ops.mesh.primitive_ico_sphere_add,subdivisions=2)
prototype('chip',bpy.ops.mesh.primitive_ico_sphere_add,subdivisions=1)
prototype('beam',bpy.ops.mesh.primitive_cube_add,size=2)
prototype('taper',bpy.ops.mesh.primitive_cone_add,vertices=9,radius1=1,radius2=.6,depth=2)
prototype('spire',bpy.ops.mesh.primitive_cone_add,vertices=7,radius1=1,radius2=0,depth=2)
prototype('cap',bpy.ops.mesh.primitive_cone_add,vertices=4,radius1=1,radius2=0,depth=2)
prototype('ring',bpy.ops.mesh.primitive_torus_add,major_segments=24,minor_segments=6,major_radius=.88,minor_radius=.12)
def mesh(k,v,f):
    m=bpy.data.meshes.new(k);m.from_pydata(v,[],f);m.update();meshes[k]=m
mesh('roof',[(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0),(0,-1,1),(0,1,1)],[(0,1,4),(2,3,5),(0,4,5,3),(4,1,2,5),(0,3,2,1)])
mesh('wing',[(0,0,0),(.43,0,.81),(1,0,1.02),(.84,0,.55),(.86,0,.06),(.55,0,.25),(.36,0,-.08),(.3,-.1,.42)],[(0,7,1),(1,7,2),(2,7,3),(3,7,4),(4,7,5),(5,7,6),(6,7,0)])
def start(k):
    global group,base,part
    group=bpy.data.collections.new(k);scene.collection.children.link(group)
    base=bpy.data.objects.new(k,None);group.objects.link(base);base.location=((len(models)%4)*16,(len(models)//4)*18,0)
    models[k]=[];part=''
def obj(k,p,s,col,rot=(0,0,0)):
    if col not in colors:
        mat=bpy.data.materials.new(col);rgb=[(int(col[i:i+2],16)/255)**2.2 for i in (0,2,4)]
        mat.diffuse_color=(*rgb,1);mat.use_nodes=True
        bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1)
        if col in ['fff6ae','ffce4b','76fff3','ff56ae','eafbff']:
            bs.inputs['Emission Color'].default_value=(*rgb,1);bs.inputs['Emission Strength'].default_value=1.8
        if col in ['24c4c2','54ebde','41cdd7','2066af']:
            bs.inputs['Roughness'].default_value=.15;bs.inputs['Coat Weight'].default_value=.56
        colors[col]=mat
    o=bpy.data.objects.new(part or k,meshes[k]);group.objects.link(o);o.parent=base;o.location=p;o.scale=s;o.rotation_euler=rot
    if not o.data.materials:o.data.materials.append(colors[col])
    o.material_slots[0].link='OBJECT';o.material_slots[0].material=colors[col]
    models[group.name].append([k,col,part,*[round(x,4) for x in list(o.location)+list(o.scale)+list(o.rotation_euler)]])
def rod(a,b,r,col,tip=False):
    a,b=Vector(a),Vector(b);v=b-a
    obj('spire' if tip else 'taper',(a+b)/2,(r,r,v.length/2),col,v.to_track_quat('Z','Y').to_euler())
def eye(x,y,z,r,col='ffce4b'):
    obj('ball',(x,y,z),(r,.55*r,r*1.12),col)
    obj('ball',(x,y-r*.5,z),(.26*r,.18*r,.82*r),'21132d')
    obj('bud',(x+r*.32,y-r*.62,z+r*.42),(.21*r,)*3,'eafbff')
for index in range(3):
    start('elder'+str(index))
    bark=['452b39','5b3640','352c40'][index]
    p=(0,0,0)
    for i in range(5):
        q=(.39*sin(i*1.9+index),.25*cos(i+index),1.13*(i+1))
        rod(p,q,.77-i*.1,bark);p=q
    for i in range(7):
        a=i*2.4
        rod((0,0,.88),(1.76*cos(a),1.76*sin(a),-.1),.36,bark,True)
        part='bough'
        b=(1.7*cos(a),1.7*sin(a),3.4+i*.32)
        end=(2.55*cos(a+.22),2.55*sin(a+.22),b[2]+R(.5,2.1))
        rod((0,0,b[2]-.84),b,.28,bark);rod(b,end,.18,bark)
        rod(b,(b[0]*1.56,b[1]*1.55,b[2]+.37),.15,bark,True)
        for j in range(3):
            k=rnd.choice(['184846','246354','35805d','639654','96b951'] if index!=2 else ['234349','31615c','386e6c','628654'])
            obj('bud',(end[0]+R(-.7,.7),end[1]+R(-.7,.7),end[2]+j*.47),(R(1,1.6),R(.92,1.44),.88),k,(R(-.3,.3),R(-.3,.3),a))
        if i%2==0:
            rod(end,(end[0],end[1],end[2]-2),.045,'63794c')
            obj('bud',(end[0],end[1],end[2]-2),(.13,.13,.24),'fff6ae')
        part=''
    for side in [-1,1]:
        obj('bud',(side*.21,-.52,2.76),(.13,.075,.24),'ffce4b',(0,-side*.42,0))
        rod((side*.05,-.58,2.92),(side*.53,-.5,3.22),.095,bark)
    obj('ball',(0,-.51,2.17),(.21,.1,.39),'1f1526')
start('crag')
for j in range(8):
    x=R(-1.7,1.7);y=R(-1.95,1.95);h=R(.8,3.6)
    obj('bud',(x,y,h*.35),(R(.9,1.85),R(.8,1.6),h),rnd.choice(['302846','41345e','182942','474169']),(R(-.32,.32),R(-.27,.27),R(0,4)))
for i in range(6):
    x=R(-1.35,1.35);h=R(.6,3.5);a=(x,-1.76,0);b=(x*1.7,-1.95,h)
    rod(a,b,.23,'228c99');rod(b,(b[0]+x*.1,-1.95,h+.42),.136,'76fff3',True)
start('herb')
for j in range(7):
    a=j*2.4
    obj('bud',(.37*cos(a),.37*sin(a),.36),(.16,.13,.59),'4eaa79',(.0,.84,a))
rod((0,0,0),(0,0,1.1),.047,'7ccc65')
for j in range(6):
    a=j*pi/3
    obj('ball',(.26*cos(a),.26*sin(a),1.06),(.26,.15,.13),'eafbff',(0,-.28,a))
obj('ball',(0,0,1.12),(.18,)*3,'ffce4b')
for church in [False,True]:
    start('chapel' if church else 'cottage')
    wall='b7a688' if church else 'e7d6b7'
    obj('beam',(0,0,1.38),(1.9,2.55,1.38),wall)
    obj('roof',(0,0,2.7),(2.17,2.88,1.87),'48506a' if church else '824833')
    if church:
        obj('beam',(0,-2.29,2.78),(1.04,.94,2.78),'c6b89d')
        obj('cap',(0,-2.29,7.56),(1.73,1.73,2.12),'344558',(0,0,pi/4))
        rod((0,-2.29,9.5),(0,-2.29,10.48),.06,'c49b52')
        rod((-.31,-2.29,10.15),(.31,-2.29,10.15),.055,'c49b52')
        obj('ring',(0,-3.26,4.1),(.64,)*3,'494159',(pi/2,0,0))
        obj('ball',(0,-3.25,4.1),(.5,.08,.5),'fff6ae')
    else:obj('beam',(1.18,1.33,3.6),(.27,.34,.94),'72574b')
    y=-3.25 if church else -2.59
    obj('beam',(0,y,.85),(.48,.08,.85),'493034')
    obj('ball',(0,y,1.66),(.48,.08,.48),'493034')
    for side in [-1,1]:
        for i in range(3):
            xx=side*1.93
            obj('beam',(xx,i*1.72-1.72,1.54),(.06,.36,.61),'50425b')
            obj('beam',(xx*1.025,i*1.72-1.72,1.54),(.05,.26,.51),'ffe6a6')
        obj('beam',(side*1.41,-2.58,1.54),(.26,.06,.51),'ffe6a6')
        obj('beam',(side*1.8,-2.58,1.37),(.09,.09,1.39),'806c57')
start('hill')
obj('bud',(0,0,-.5),(1,1,1),'71924f')
start('floor')
obj('beam',(0,0,-.15),(1,1,.15),'ffffff')
# The native meshes face -Y. Wing groups pivot around the back of each creature.
for name,shell,wing,gem in [('moth','523062','ed80bf','ffce4b'),('wasp','5b2836','ffbb3e','ff56ae'),('bat','34235a','9f65ed','76fff3'),('dragon','2066af','24c4c2','ffce4b')]:
    start(name);dragon=name=='dragon'
    if dragon:
        for i in range(14):
            u=i/13;r=.29-.21*u
            obj('ball',(.63*sin(4.7*u),.46*u,-.4-.42*sin(u*3.7)),(r,r,r),'24c4c2')
        obj('ball',(0,0,-.17),(.53,.43,.59),'2066af')
        for i in range(5):
            obj('ball',(0,-.28-.017*i,-.52+i*.12),(.29+i*.024,.16,.105),'54ebde')
        for i in range(9):
            a=i*2.4
            obj('ball',(.58*cos(a),.25*sin(a),-.13+.58*sin(a)),(.069,.069,.127),'54ebde')
        for side in [-1,1]:
            rod((side*.24,0,.41),(side*.53,.1,1.0),.136,'ffce4b',True)
            rod((side*.33,.01,.35),(side*.64,.07,.58),.125,'54ebde',True)
            obj('ball',(side*.44,-.2,-.3),(.18,.2,.27),'24c4c2',(0,side*-.4,0))
            for k in range(3):
                rod((side*(.36+k*.08),-.32,-.42),(side*(.38+k*.091),-.49,-.56),.06,'eafbff',True)
        obj('ball',(0,-.16,.27),(.455,.4,.432),'24c4c2')
        obj('ball',(0,-.46,.114),(.37,.27,.207),'54ebde')
        obj('ball',(0,-.662,.079),(.29,.076,.079),'231736')
        for side in [-1,1]:
            rod((side*.208,-.708,.13),(side*.191,-.746,.014),.04,'eafbff',True)
            eye(.214*side,-.506,.368,.117)
            obj('ball',(side*.133,-.697,.184),(.037,.018,.021),'205274')
        obj('bud',(0,-.54,.545),(.069,.044,.102),'ff56ae')
        obj('ball',(-.092,-.502,.587),(.063,.02,.021),'eafbff')
    else:
        obj('ball',(0,0,-.14),(.26,.28,.56),shell)
        obj('ball',(0,-.11,.21),(.34,.33,.33),shell)
        for side in [-1,1]:
            eye(.154*side,-.406,.237,.105,gem)
            rod((side*.127,0,.38),(side*.38,.02,.8),.059,wing,True)
        for j in range(3):
            obj('ball',(0,-.044,-.18-j*.14),(.246-j*.024,.25-j*.02,.043),wing)
        rod((0,0,-.51),(0,0,-.98),.12,gem,True)
    for side in [-1,1]:
        part='right' if side>0 else 'left'
        if name in ['dragon','bat']:
            obj('wing',(side*.15,.13,-.12),(side*1.12,1,.87),wing)
            for x,z in [(1,1.02),(.86,.06),(.36,-.08)]:
                rod((side*.5,.03,.26),(side*(.15+x*1.12),.114,-.12+.87*z),.055,shell,True)
            rod((side*.12,0,0),(side*.63,.11,.58),.087,shell)
            rod((side*.63,.11,.58),(side*1.3,.12,.79),.066,shell,True)
        else:
            for j in [0,1]:
                x=side*(.68-.12*j);z=.28-.62*j
                obj('ball',(x,.06,z),(.66-.23*j,.064,.32-.10*j),wing,(0,side*(-.65+j*1.35),0))
                obj('ball',(x*1.12,-.012,z),(.23,.024,.14),shell,(0,side*(-.65+j*1.35),0))
                obj('ball',(x*1.15,-.04,z),(.112,.02,.088),gem)
        part=''
start('iris')
obj('bud',(0,0,0),(.55,.48,.55),'442345')
eye(0,-.396,0,.34,'ff56ae')
for i in range(9):
    a=i*2*pi/9
    rod((.38*cos(a),0,.38*sin(a)),(cos(a),-.25,sin(a)),.18,'cb405f',True)
    obj('bud',(.56*cos(a),-.15,.56*sin(a)),(.085,)*3,'ffce4b')
for k,m in meshes.items():m.calc_loop_triangles()
data={'meshes':{k:[[round(a,5) for v in m.vertices for a in v.co],[i for t in m.loop_triangles for i in t.vertices]] for k,m in meshes.items()},'models':models}
(out/'briar.json').write_text(json.dumps(data,separators=(',',':')))
bpy.ops.wm.save_as_mainfile(filepath=str(out/'briar.blend'))
# Transparent portrait and a contact sheet for silhouette checks.
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=False
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG'
scene.world=bpy.data.worlds.new('World');scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.5,.66,.85,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.58
scene.view_settings.view_transform='AgX'
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=2.92
bpy.ops.object.light_add(type='AREA');lamp=bpy.context.object;lamp.data.energy=390;lamp.data.shape='DISK';lamp.data.size=3
bpy.ops.object.light_add(type='AREA');rim=bpy.context.object;rim.data.energy=470;rim.data.color=(.35,.82,1);rim.data.size=2
for key in ['dragon','moth','wasp','bat','iris','elder0','chapel','crag','herb']:
    root=bpy.data.objects[key];target=root.location.copy()
    for collection in scene.collection.children:collection.hide_render=collection.name!=key
    size={'elder0':10,'chapel':13,'crag':8,'herb':2.3}.get(key,2.95)
    target.z+=dict(elder0=4,chapel=5,crag=2,herb=.6).get(key,0)
    cam.data.ortho_scale=size
    for o,d in [(cam,(.18,-3,.87)),(lamp,(-.72,-.82,1.18)),(rim,(.74,.46,.63))]:
        o.location=target+Vector(d)*size;o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
    for o in [lamp,rim]:o.data.energy=41*size**2;o.data.size=size
    scene.render.resolution_x=scene.render.resolution_y=768 if key=='dragon' else 288
    scene.render.resolution_percentage=100
    scene.render.filepath=str(out/(key+'.png'));bpy.ops.render.render(write_still=True)
