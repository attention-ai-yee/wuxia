"""Generate the dedicated, self-contained Shen turntable project from the
approved .blend. This script never alters the game rig or its exported GLB.
"""
import math
import random
import sys
from pathlib import Path
import bpy
from mathutils import Vector as V

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import linear

src=ROOT/'art/blender/hero/shen_xingzhou.blend'
out=ROOT/'art/showcase'
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False)
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene
rig=bpy.data.objects['ShenRig']
rig.show_in_front=False
# Soft threads and inked leather for the neutral studio lighting.
for name in ["Satin","DeepCrimson","Brocade","Damascene","InkSilk","CraneEmbroidery"]:
    cloth=bpy.data.materials[name].node_tree.nodes.get('Principled BSDF')
    cloth.inputs['Specular IOR Level'].default_value=.238
    cloth.inputs['Roughness'].default_value=.751
    cloth.inputs['Sheen Weight'].default_value=.154
stage=bpy.data.collections.new('展示台 · 云海')
sc.collection.children.link(stage)
lights=bpy.data.collections.new('灯光与取景')
sc.collection.children.link(lights)
rng=random.Random(524)

def item(coll,name,data):
    obj=bpy.data.objects.new(name,data)
    coll.objects.link(obj)
    return obj

def color(name,hex,rough=.55,metal=0.,power=0.):
    m=bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes=True
    m.diffuse_color=linear(hex)
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=linear(hex)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    if power:
        bs.inputs['Emission Color'].default_value=linear(hex)
        bs.inputs['Emission Strength'].default_value=power
    return m

def geometry(name,mat,v,f):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],f)
    mesh.materials.append(mat)
    mesh.update()
    return item(stage,name,mesh)

def radial(name,mat,loops,segments=128,cap=False):
    points=[];faces=[]
    for j,(r,y) in enumerate(loops):
        for i in range(segments):
            a=math.tau*i/segments
            points.append((r*math.sin(a),r*math.cos(a),y))
            if j:
                v=(j-1)*segments+i
                w=(j-1)*segments+(i+1)%segments
                faces.append((v,v+segments,w+segments,w))
    if cap:
        faces.append(tuple(reversed(range((len(loops)-1)*segments,len(loops)*segments))))
    return geometry(name,mat,points,faces)

unglazed=color("青石","253b41",.54,.2)
rune=color("暗金","c59b51",.344,.68,.156)
gilt=color("金粉","f3b45f",.41,.11,1.69)
matte=color("浮云","243647",.99)
ground=color("墨色","132935",.963,.0,.69)
radial("远地",ground,[(10.4,-2.48),(10.4,-1.652)],cap=True)
radial("试剑台",unglazed,[(1.47,-.32),(1.43,-.221),(1.34,-.212),(1.348,-.16),(1.394,-.137),(1.413,-.045),(1.398,-.021),(1.369,0.)],cap=True)
for i,r in enumerate([.954,.971,1.179,1.245,1.332]):
    radial("嵌金弦纹",rune,[(r,.0005),(r+.004+(i%2)*.004,.0005)])
for z in [-.047,-.143,-.196]:
    radial("金箍",rune,[(1.415,z-.011),(1.416,z)])
# Continuous wall, with a submerged horizon and layered mountain contours.
def horizon(name,rad,hex,wave,alt,base):
    mat=color(name,hex,.98,0,1.35)
    v=[];f=[]
    for j in range(641):
        a=math.tau*j/640
        h=alt+wave*(math.sin(13*a+rad)+.61*math.sin(23*a)+.21*math.sin(47*a+rad)+.084*math.sin(143*a))
        x=rad*math.cos(a);y=rad*math.sin(a)
        v.extend([(x,y,base),(x,y,h)])
        if j:f.append((2*j-2,2*j-1,2*j+1,2*j))
    return geometry(name,mat,v,f)
horizon("远山",10.19,"384856",.609,1.265,-2.7)
horizon("中景",9.13,"253d47",.482,.927,-2.7)
horizon("近岭",8.04,"182e32",.283,.516,-2.7)
sky=radial("天幕",matte,[(11.1,-1.),(11.1,13.)])
nodes=matte.node_tree.nodes
links=matte.node_tree.links
tex=nodes.new('ShaderNodeTexCoord')
z=nodes.new('ShaderNodeSeparateXYZ')
ramp=nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color=linear('82534b')
ramp.color_ramp.elements[1].position=.46
ramp.color_ramp.elements[1].color=linear('0b1922')
for t,c in [(.132,'b17357'),(.18,'5e5762'),(.27,'294354')]:
    ramp.color_ramp.elements.new(t).color=linear(c)
em=nodes.new('ShaderNodeEmission')
em.inputs[1].default_value=1.26
links.new(tex.outputs['Generated'],z.inputs[0])
links.new(z.outputs['Z'],ramp.inputs[0])
links.new(ramp.outputs[0],em.inputs[0])
links.new(em.outputs[0],nodes.get("Material Output").inputs[0])
tex.location=(-965,226);z.location=(-765,226);ramp.location=(-581,226);em.location=(31,312)
for obj in stage.objects:
    if obj.name in ["远山","中景","近岭","天幕"]:
        obj.visible_shadow=False
# A distant disk behind the highest peak, on the far side of the studio.
moon=color("秋月","ffb971",.84,.0,1.83)
shine=color("月轮","ed9c59",.87,.0,.92)
for mat,label,r in [(moon,"秋月",.791),(shine,"月轮",.833)]:
    orb=radial(label,mat,[(r-.012,0.),(r,0.)],cap=mat==moon)
    orb.rotation_euler.x=math.pi*.5
    orb.location=(-2.13,-10.357,1.746)
    orb.visible_shadow=False
# Hand-shaped falling ginkgo leaves, outside the space occupied by the rig.
for j,tint in enumerate(['a8351e','df9737','ad672e']):
    m=color("落叶",tint,.756,.07,.23)
    verts=[];faces=[]
    for i in range(36):
        a=rng.random()*math.tau
        r=rng.uniform(1.94,5.05)
        z0=rng.uniform(.152,3.74)
        if i<14:
            r=rng.uniform(.61,1.34)
            z0=.003
        v0=V((r*math.cos(a),r*math.sin(a),z0))
        if i>=14 and v0.y>.03:
            continue
        size=rng.uniform(.026,.069)
        u0=rng.uniform(0,math.tau)
        v1=V((math.sin(u0),math.cos(u0),.0))
        v2=V((math.cos(u0),-math.sin(u0),.0 if i<14 else rng.uniform(-1.8,1.8))).normalized()
        off=len(verts)
        verts.append(v0)
        for t in range(12):
            b=(t/11.-.5)*2.32
            h=1.-.22*(t in [5,6])+.046*math.cos(t*2)
            verts.append(v0+size*(v1*math.cos(b)+v2*math.sin(b))*h+V((0,0,size*.11*abs(math.cos(b)))))
            if t:faces.append((off,off+t,off+t+1))
    geometry("金叶",m,verts,faces)

def face_towards(obj,target):
    obj.rotation_euler=(V(target)-obj.location).to_track_quat('-Z','Y').to_euler()

def lamp(name,loc,target,hue,watts,width):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=watts
    data.shape='DISK'
    data.size=width
    data.color=linear(hue)[:3]
    obj=item(lights,name,data)
    obj.location=loc
    face_towards(obj,target)

lamp("暖光",(-2.7,3.26,3.25),(0,0,1.26),"ffddbc",371,2.2)
lamp("柔光",(2.6,1.47,2.54),(0,0,1.23),"a6d7fb",174,2.92)
lamp("逆光",(1.7,-2.46,3.55),(0,0,1.32),"ffb866",537,1.97)
lamp("披风",(-2.3,-2.79,2.16),(0,0,1.03),"d8f2ff",217,2.04)
lamp("眼神光",(.1,1.67,1.46),(0,0,1.603),"ffe6cb",23,1.17)
world=bpy.data.worlds.new("暮云")
sc.world=world
world.color=linear('253840')[:3]
if not world.node_tree: world.use_nodes=True
world.node_tree.nodes.get("Background").inputs["Color"].default_value=linear('526b81')
world.node_tree.nodes.get("Background").inputs["Strength"].default_value=.42
# One rig, original action datablocks, non-destructive NLA playback.
rig.animation_data.action=None
track=rig.animation_data.nla_tracks.new()
track.name="沈行舟 · 预览"
at=1
entries=[]
for key,span in [('Idle',66),('Idle',67),('Idle',68),('Ready',21),
                 ('Light1',19),('Light2',21),('Light3',25),('Guard',19),('Parry',13),
                 ('Pursuit',21),('Finisher',26),('Ready',31)]:
    clip=bpy.data.actions[key]
    strip=track.strips.new(key,at,clip)
    strip.frame_end=at+span
    strip.extrapolation='NOTHING'
    strip.blend_type='REPLACE'
    entries.append((key,at))
    at+=span
sc.frame_start=1
sc.frame_end=at-1
sc.render.fps=30
sc.render.fps_base=1
for name in ["Topknot","RainHat"]:
    o=bpy.data.objects[name]
    for t,hat in [(1,True),(66,True),(67,False),(133,False),(134,True)]:
        o.hide_render=(name=="RainHat")!=hat
        o.hide_viewport=o.hide_render
        o.keyframe_insert(data_path="hide_render",frame=t)
        o.keyframe_insert(data_path="hide_viewport",frame=t)
face=bpy.data.objects['Face'].data.shape_keys
for key,keys in {
    'Blink': [(1,0),(31,0),(33,1),(36,0),(77,0),(79,1),(82,0),(116,0),(118,1),(121,0)],
    'GlanceL': [(1,0),(67,0),(83,.28),(98,0.),(129,0.)],
    'Resolve':[(1,.0),(142,.0),(206,.86),(337,.74),(380,0.)]
}.items():
    for frame,value in keys:
        shape=face.key_blocks[key]
        shape.value=value
        shape.keyframe_insert(data_path='value',frame=frame)
# Cameras use Blender +Y as the front view (game forward is -Z).
def camera(label,start,location,look,mm,aperture,distance):
    cam=bpy.data.cameras.new(label)
    cam.lens=mm
    cam.clip_end=70.
    cam.dof.use_dof=True
    cam.dof.focus_distance=distance
    cam.dof.aperture_fstop=aperture
    cam.dof.aperture_blades=9
    obj=item(lights,label,cam)
    obj.location=location
    face_towards(obj,look)
    if not distance:
        cam.dof.focus_distance=(V(look)-V(location)).length
    marker=sc.timeline_markers.new(label,frame=start)
    marker.camera=obj
    return obj
whole=camera("01 · 远游",1,(3.25,5.56,1.57),(.22,.03,.996),74,5.2,6.34)
close=camera("02 · 面容",67,(.708,1.679,1.627),(.019,.03,1.583),69,4.8,1.715)
back=camera("03 · 鹤纹",134,(-.924,-3.675,1.495),(-.036,-.225,1.119),58,5.8,3.358)
action=camera("04 · 演武",202,(-3.674,5.183,1.254),(.013,.37,1.016),61,7.1,6.1)
sc.camera=whole
sc.render.engine='CYCLES'
sc.cycles.samples=64
sc.cycles.use_denoising=True
sc.cycles.max_bounces=5
sc.cycles.transparent_max_bounces=8
sc.cycles.use_adaptive_sampling=True
sc.cycles.adaptive_threshold=.018
sc.render.resolution_x=2048
sc.render.resolution_y=1536
sc.render.resolution_percentage=100
sc.render.film_transparent=False
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.render.filepath="//frames/沈行舟-"
sc.view_settings.view_transform="AgX"
sc.view_settings.exposure=-.163
sc.view_settings.look='AgX - Medium High Contrast'
sc.frame_set(14)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=rig
for area in bpy.context.screen.areas:
    if area.type=="VIEW_3D":
        space=area.spaces.active
        space.region_3d.view_perspective='CAMERA'
        space.region_3d.view_camera_zoom=5
        space.overlay.show_overlays=False
        space.shading.type='MATERIAL'
        space.shading.use_scene_world=True
        space.shading.use_scene_lights=True
        space.shading.studiolight_background_alpha=1.
readme=bpy.data.texts.new("从这里开始 · 沈行舟")
readme.write("""剑隐千山 · 沈行舟
空格播放时间线。第 1 帧是全身，67 帧看面部，134 帧看鹤纹，202 帧开始演武。
小键盘 0 切换相机视角。可从视图右上角重新启用叠加层。
角色、骨架与内嵌贴图和游戏共用，试剑台与灯光为展示专用。
动作编辑器提供 34 段动作，时间线用非线性动画轨道按顺序展示其中一部分。
正式模型请编辑 art/blender/hero/shen_xingzhou.blend，只从该母版导出 GLB。
""")
bpy.ops.file.pack_all()
# Use local GPU compute when available. The saved project is still portable.
def workers():
    addon=bpy.context.preferences.addons.get("cycles")
    if not addon:return False
    settings=addon.preferences
    for api in ('OPTIX','CUDA','HIP','ONEAPI','METAL'):
        try:
            settings.compute_device_type=api
            settings.refresh_devices()
            cards=[d for d in settings.devices if d.type==api]
            if not cards:continue
            for d in settings.devices:d.use=d.type==api
            print("RENDER DEVICE",api,[d.name for d in cards])
            return True
        except (TypeError,ValueError,RuntimeError):
            continue
    return False
sc.cycles.device='GPU' if workers() else 'CPU'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'shen_xingzhou_studio.blend'),compress=True)
print("SHOWCASE",len(bpy.data.actions),"actions",len(track.strips),"strips",entries)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if '--render' in args or '--test' in args:
    if '--test' in args:
        sc.cycles.samples=9
        sc.render.resolution_percentage=48
    for label,frame in [('full',14),('portrait',97),('mantle',155),('action',231)]:
        sc.frame_set(frame)
        sc.render.filepath=str((ROOT/'dist/work' if '--test' in args else out)/('shen_'+label+'.png'))
        print('FRAME',frame,sc.camera.name,sc.render.filepath)
        bpy.ops.render.render(write_still=True)
