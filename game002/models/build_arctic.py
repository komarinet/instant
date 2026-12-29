"""Blender 4.3.2: blender -b -t 4 -P models/build_arctic.py (from game002).
Shapes are drawn in the reference painter's pixel coordinates. Each cross
section is (x, y, half-width, half-depth, center depth). Positive depth
faces the camera. Export the evaluated meshes, their UVs and joint groups.
"""
import bpy, os, math, json, struct, pathlib
from math import sin,cos,pi
root=pathlib.Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
materials={}
for key in ['king','pack']:
    m=bpy.data.materials.new('Glacial enamel • '+key)
    m.use_nodes=True
    tree=m.node_tree
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(root/'img'/('ice_'+key+'.webp')))
    tex.image.pack()
    bs=tree.nodes.get('Principled BSDF')
    tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
    tree.links.new(tex.outputs['Alpha'],bs.inputs['Alpha'])
    bs.inputs['Roughness'].default_value=.28
    bs.inputs['Metallic'].default_value=.21
    materials[key]=m
# Shared packed vertex format x y z u v joint, six signed int16s.
data=bytearray()
manifest={}
def start(name,x,y,r):
    global part,cx,cy,rad,verts,tris,collection
    part,cx,cy,rad=name,x,y,r
    collection=bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    verts=[];tris=[]
def mesh(label,vertices,faces,joint=0):
    m=bpy.data.meshes.new(label)
    m.from_pydata([((x-cx)/rad,-z/rad,(cy-y)/rad) for x,y,z in vertices],[],faces)
    m.update()
    obj=bpy.data.objects.new(label,m)
    collection.objects.link(obj)
    obj.location=(list(manifest.keys()).__len__()*2.4,0,0)
    obj['joint']=joint
    m.materials.append(materials['king' if part=='king' else 'pack'])
    uvs=m.uv_layers.new(name='Paint')
    w,h=(1536,1024) if part=='king' else (1254,1254)
    for loop in m.loops:
        x,y,z=vertices[loop.vertex_index]
        uvs.data[loop.index].uv=(x/w,1-y/h)
    import bmesh
    bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(m);bm.free()
    m.calc_loop_triangles()
    base=len(verts)
    uvmap={loop.vertex_index:m.uv_layers.active.data[loop.index].uv[:] for loop in m.loops}
    for v in m.vertices:
        x,z,y=v.co;u,vv=uvmap[v.index]
        verts.append((x,y,-z,u,1-vv,joint))
    for t in m.loop_triangles:tris.extend([base+i for i in t.vertices])
def tube(label,points,joint=0,sides=10):
    vs=[];fs=[]
    for i,(x,y,w,d,z) in enumerate(points):
        l=points[max(0,i-1)];r=points[min(len(points)-1,i+1)]
        a=math.atan2(r[1]-l[1],r[0]-l[0])
        for k in range(sides):
            b=2*pi*k/sides
            vs.append((x+sin(a)*w*cos(b),y-cos(a)*w*cos(b),z+d*sin(b)))
            if i:
                p=i*sides+k;q=i*sides+(k+1)%sides
                fs.append((p-sides,q-sides,q,p))
    fs.extend([tuple(range(sides)),tuple(range(len(vs)-sides,len(vs)))])
    mesh(label,vs,fs,joint)
def mirror(label,rows,joint=0,sides=8):
    for s in [-1,1]:
        tube(label+('.L' if s<0 else '.R'),[(cx+s*(x-cx),y,w,d,z) for x,y,w,d,z in rows],joint,sides)
def blade(label,a,b,w,z,j=1):
    x,y=a;dx,dy=b[0]-x,b[1]-y
    mirror(label,[(x,y,2,2,z),(x+dx*.32,y+dy*.32,w,w*.48,z+8),(x+dx*.70,y+dy*.70,w*.68,w*.32,z+5),(*b,1,1,z-9)],j,6)
def finish():
    manifest[part]=[len(data),len(verts),len(tris)]
    for v in verts:data.extend(struct.pack('<6h',*[round(x*12000) for x in v[:5]],v[-1]))
    data.extend(struct.pack('<%dH'%len(tris),*tris))
    print(part,len(verts),len(tris)//3)
start('king',768,512,778)
tube('Keel',[(768,120,35,40,10),(768,245,200,115,35),(768,355,193,151,35),(768,485,155,123,13),(768,630,95,76,-4),(768,806,12,6,-30)],0,18)
for i,(x,y) in enumerate([(1060,861),(1010,838),(973,916),(920,902),(886,949),(839,921),(795,960),(768,1021)]):
    blade('Tail fan',(775+12*(7-i),512),(x,y),58,-50-i*2,2)
mirror('Mantle',[(835,353,122,72,18),(968,315,146,85,5),(1114,236,153,75,-20),(1284,193,126,51,-48),(1400,108,12,14,-55)],1,12)
for i,(x,y) in enumerate([(1396,7),(1495,19),(1534,49),(1530,170),(1528,296),(1509,431),(1466,526),(1434,678),(1342,722),(1245,614),(1163,583),(1101,515)]):
    blade('Primary %02d'%i,(1070+min(i,4)*29-max(0,i-4)*22,180+i*22),(x,y),65 if i<7 else 51,-60+i*2)
for i in range(8):
    blade('Covert %02d'%i,(942,273+i*16),(1300-35*i,117+i*59),54,38-i*4)
mirror('Carpal diamond',[(937,302,4,3,70),(1035,244,30,26,88),(1097,146,52,45,79),(1196,64,2,2,50)],1)
for i in range(6):
    blade('Ruff',(795,204+i*20),(958+48*sin(i*.66),93+i*54),47,114,0)
mirror('Hock',[(866,383,28,28,32),(911,459,68,65,70),(960,554,58,60,110),(974,600,38,35,132)],0)
for x,y,tip in [(896,583,690),(958,614,716),(1020,583,693),(1062,551,650)]:
    mirror('Talon',[(960,540,19,21,103),(x,y,36,37,166),(x+6,y+54,25,23,193),(x-12,tip,2,2,170)],0,9)
tube('Head',[(768,82,43,40,110),(768,145,136,95,134),(768,224,123,105,154),(768,299,78,69,138),(768,355,10,22,114)],0,16)
mirror('Crown',[(812,157,25,20,210),(851,107,18,23,186),(870,43,2,2,129)])
tube('Diadem',[(768,1,2,2,125),(768,69,26,18,169),(768,146,14,16,231),(768,183,1,1,235)],0,6)
mirror('Amber eye',[(779,228,1,2,249),(799,215,10,9,252),(819,196,1,2,230)])
tube('Hooked beak',[(768,219,6,5,246),(768,239,25,24,274),(768,271,9,11,294),(768,293,1,1,287)],0,8)
tube('Heart crystal',[(768,311,1,1,167),(768,381,56,42,208),(768,465,1,1,175)],0,6)
finish()
start('fish',302,234,277)
tube('Fusiform body',[(302,117,15,22,0),(302,244,64,69,0),(302,330,93,83,20),(302,390,61,51,50),(302,426,1,2,61)],0,12)
tube('Caudal fin',[(302,233,27,15,-14),(331,130,48,12,-32),(402,65,30,15,-42),(483,28,1,2,-60)],2)
for i,end in enumerate([(465,200),(568,242),(552,332),(492,360),(442,406),(402,439)]):
    blade('Fin ray',(333,304+i*8),end,44,-22)
blade('Crest',(306,321),(355,211),25,73,0)
mirror('Jaw',[(304,411,4,4,76),(339,385,14,15,82),(363,357,3,4,66)])
finish()
start('tern',913,266,333)
tube('Breast',[(913,206,3,4,0),(913,270,67,53,0),(913,340,58,64,31),(913,390,25,32,45),(913,442,1,1,58)],0,12)
blade('Forked tail',(912,274),(988,90),29,-45,2)
mirror('Wing bone',[(934,310,19,25,0),(1025,253,66,31,-9),(1123,216,55,24,-26),(1228,118,1,1,-35)],1)
for i in range(6):
    blade('Feather',(937,290+i*6),(1232-i*23,110+41*i),31,-23)
tube('Head crest',[(913,228,1,1,37),(913,294,31,22,54),(913,375,3,3,90)],0,6)
finish()
start('horn',331,846,385)
tube('Whale',[(331,582,22,22,-26),(331,673,89,78,-10),(331,770,149,124,0),(331,883,163,151,13),(331,967,105,95,39),(331,1010,31,38,81)],0,16)
blade('Flukes',(331,610),(498,477),50,-40,2)
blade('Flippers',(374,846),(627,937),72,-49)
tube('Spiral tusk',[(331,914,19,23,139)]+[(331,952+k*24,44-k*3.6,44-k*3.6,166+k*14) for k in range(12)],0,9)
tube('Crest',[(331,523,2,2,44),(331,760,48,38,134),(331,877,1,1,175)],0,6)
finish()
start('bell',934,821,332)
tube('Bell',[(934,533,5,9,0),(934,567,85,77,0),(934,627,160,129,0),(934,700,203,163,0),(934,734,149,121,0),(934,788,25,29,0)],0,16)
for i in range(6):
    mirror('Tendril',[(934+28*i+sin(k*.94+i)*k*3.3,701+k*(39-3*i),max(2,22-1.7*k),max(1,20-k*1.5),32-i*9) for k in range(12)],3,6)
blade('Streamers',(1029,707),(1195,908),30,10,3)
tube('Bell jewel',[(934,526,1,1,72),(934,650,31,24,164),(934,706,2,1,170)],0,6)
finish()
(root/'models/ice.bin').write_bytes(data)
(root/'models/ice.json').write_text(json.dumps(manifest))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'models/arctic.blend'),compress=True)
