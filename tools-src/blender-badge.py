import bpy, json, math, sys
from mathutils import Vector
N=int(sys.argv[1]) if len(sys.argv)>1 else 48
RES=int(sys.argv[2]) if len(sys.argv)>2 else 360
ONLY=sys.argv[3] if len(sys.argv)>3 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mat(name,rgb,metal=0,rough=.35,emit=0):
  m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
  b.inputs['Base Color'].default_value=(*rgb,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
  if emit:b.inputs['Emission Color'].default_value=(*rgb,1);b.inputs['Emission Strength'].default_value=emit
  return m
def srgb(h):
  h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
  return tuple(((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in c)
ORANGE=mat('o',srgb('#f08c00'),.3,.3);TEAL=mat('t',srgb('#1b6f6a'),.1,.3);TEAL2=mat('t2',srgb('#25a59c'),.1,.25)
WHITE=mat('w',srgb('#ffffff'),0,.25);GOLD=mat('g',srgb('#ffd24a'),1,.18);PINK=mat('p',srgb('#ef476f'),0,.4)
root=bpy.data.objects.new('root',None);sc.collection.objects.link(root)
def add(o,m):
  o.data.materials.append(m);o.parent=root
  for p in getattr(o.data,'polygons',[]):p.use_smooth=True
  return o
# rays: 16 flat triangular prisms
import bmesh
for i in range(16):
  a=i*math.tau/16
  me=bpy.data.meshes.new('ray');bm=bmesh.new()
  tri=[(0,1.12),(-.15,.78),(.15,.78)]
  vs=[bm.verts.new((x,y0,z)) for y0 in (-.035,.035) for (x,z) in tri]
  bm.faces.new(vs[:3]);bm.faces.new(vs[3:][::-1])
  for k in range(3):bm.faces.new((vs[k],vs[(k+1)%3],vs[3+(k+1)%3],vs[3+k])[::-1])
  bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
  o=bpy.data.objects.new('ray',me);sc.collection.objects.link(o);o.rotation_euler=(0,a,0)
  bv=o.modifiers.new('b','BEVEL');bv.width=.012;bv.segments=2
  add(o,ORANGE)
def disc(r,d,y,m,v=96):
  bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d,location=(0,y,0),rotation=(math.pi/2,0,0))
  o=bpy.context.object;bev=o.modifiers.new('b','BEVEL');bev.width=min(.03,d*.4);bev.segments=3
  return add(o,m)
disc(.86,.16,0,WHITE);disc(.79,.2,0,TEAL);disc(.62,.22,0,TEAL2)
# ribbons
for s in (-1,1):
  bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object
  o.scale=(.2,.05,.55);o.location=(s*.26,.09,-.98);o.rotation_euler=(0,-s*.32,0)
  b=o.modifiers.new('b','BEVEL');b.width=.02;b.segments=2;add(o,PINK)
# word
C=json.load(open('allah.json'))
cu=bpy.data.curves.new('allah','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=.045;cu.bevel_depth=.012;cu.bevel_resolution=2
for c in C:
  sp=cu.splines.new('POLY');sp.points.add(len(c)-1)
  for k,(x,y) in enumerate(c):sp.points[k].co=(x,y,0,1)
  sp.use_cyclic_u=True
w=bpy.data.objects.new('allah',cu);sc.collection.objects.link(w)
w.scale=(.86,.86,.86);w.rotation_euler=(math.pi/2,0,0);w.location=(0,-.16,.02)
add(w,GOLD)
# animation: almost still (tiny tilt) + a shine light sweeping across
sc.frame_start=1;sc.frame_end=N
for f in range(1,N+1):
  t=(f-1)/N*math.tau
  root.rotation_euler=(0,0,math.radians(3)*math.sin(t))
  root.keyframe_insert('rotation_euler',frame=f)
# camera & light
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));sc.collection.objects.link(cam)
cam.location=(0,-6,0.25);cam.rotation_euler=(math.radians(88),0,0);cam.data.lens=72;sc.camera=cam
def light(t,loc,e,size=3):
  l=bpy.data.objects.new(t,bpy.data.lights.new(t,'AREA'));l.data.energy=e;l.data.size=size;l.location=loc
  l.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(l)
light('key',(-3,-4,3),520);
sh=bpy.data.objects.new('shine',bpy.data.lights.new('shine','AREA'));sh.data.energy=0;sh.data.size=.25;sc.collection.objects.link(sh)
sh.rotation_euler=(math.radians(90),0,0)
for f in range(1,N+1):
  u=(f-1)/(N*0.5)   # sweep during first half, then rest
  if u<=1:
    sh.location=(-2.2+4.4*u,-2.2,1.6-3.2*u);sh.data.energy=70*math.sin(math.pi*u)
  else:
    sh.location=(2.2,-2.2,-1.6);sh.data.energy=0
  sh.keyframe_insert('location',frame=f);sh.data.keyframe_insert('energy',frame=f)
light('fill',(4,-3,0),160);light('rim',(0,3,3),400)
world=bpy.data.worlds.new('w');sc.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs['Color'].default_value=(1,.96,.88,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35
r=sc.render;r.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.cycles.device='CPU'
r.film_transparent=True;r.resolution_x=RES;r.resolution_y=RES;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA'
sc.view_settings.view_transform='Standard'
r.filepath='/home/claude/b3d/frames/f_'
if ONLY:
  sc.frame_set(int(ONLY));r.filepath='/home/claude/b3d/test.png';bpy.ops.render.render(write_still=True)
else:
  bpy.ops.render.render(animation=True)
