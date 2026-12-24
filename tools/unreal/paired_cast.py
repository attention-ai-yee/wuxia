"""Save the two playable rigs and actions as an editable, self-contained fitting scene."""
from pathlib import Path
from math import pi
import sys
import bpy
from mathutils import Vector, Quaternion

sys.path.insert(0,str(Path(__file__).resolve().parent))
from sword_art import HERO, COSTUME, ROOT, PALETTE, CLIPS, bake_gait, travel_library, linear
from proportions import fit, fit_mesh, at_rest, recover_standing, select_clip
from stride_links import LINKS, prepare_actions, bake_transfer
out=ROOT/'dist/unreal/Blender'
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.open_mainfile(filepath=str(HERO),load_ui=False,use_scripts=False)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
cast=bpy.data.collections['EXPORT']
hero=bpy.data.objects['ShenRig']
bpy.data.objects.remove(bpy.data.objects['RainHat'],do_unlink=True)
for key in bpy.data.objects['Face'].data.shape_keys.key_blocks[1:]:
    key.value=0.
parts=[p for p in cast.all_objects if p.type=='MESH']
fit(hero,list(bpy.data.actions),parts)
at_rest(hero)
recover_standing(hero)
travel_library(hero)
for name in CLIPS:
    bake_gait(hero,name)
for name in LINKS:
    bake_transfer(hero,name)
prepare_actions(hero)
select_clip(hero,None)
cast.name='沈行舟'
rival=bpy.data.collections.new('谢孤鸿')
scene.collection.children.link(rival)
xie=hero.copy()
xie.data=hero.data.copy()
xie.name='XieRig'
rival.objects.link(xie)
dyes={}
for p in parts:
    if p.name in ('Topknot','EpauletteL','EpauletteR'):continue
    q=p.copy()
    q.data=p.data.copy()
    q.name='Xie_'+p.name
    q.parent=xie
    for mod in q.modifiers:
        if mod.type=='ARMATURE': mod.object=xie
    for slot in q.material_slots:
        name=slot.name
        if name not in PALETTE: continue
        if name not in dyes:
            mat=slot.material.copy()
            mat.name='Xie_'+name
            tree=mat.node_tree
            colour=tree.nodes['Principled BSDF'].inputs['Base Color']
            for link in list(colour.links): tree.links.remove(link)
            colour.default_value=linear(PALETTE[name])
            mat.diffuse_color=colour.default_value
            dyes[name]=mat
        slot.material=dyes[name]
    rival.objects.link(q)
with bpy.data.libraries.load(str(COSTUME),link=False) as (_,loaded):
    loaded.objects=['MoonComb','CloudStole']
for q,bone in zip(loaded.objects,('Head','Chest')):
    rival.objects.link(q)
    fit_mesh(q)
    q.vertex_groups.new(name=bone).add(list(range(len(q.data.vertices))),1.,'REPLACE')
    q.parent=xie
    q.modifiers.new('Rig','ARMATURE').object=xie

# Present the two ready poses with the actual difference in game height.
for character,position,yaw,action in [(hero,.68,.205,'Idle'),(xie,-.68,-.272,'Ready')]:
    character.location.x=position
    character.rotation_euler.z=yaw
    character.show_in_front=False
    character.hide_render=True
    select_clip(character,bpy.data.actions[action])
xie.scale=(1.035,)*3
scene.frame_start=0
scene.frame_end=84
scene.frame_set(0)

# Neutral studio lights for checking the face, shoulder line and boot contact.
studio=bpy.data.collections.new('校形棚')
scene.collection.children.link(studio)
for coll in scene.collection.children:
    if coll not in (studio,cast,rival):
        coll.hide_render=True
        coll.hide_viewport=True
for obj in list(scene.objects):
    if obj.type in ('CAMERA','LIGHT'):obj.hide_render=True
def place(asset,position,target=(0,0,1.08)):
    obj=bpy.data.objects.new(asset.name,asset)
    studio.objects.link(obj)
    obj.location=position
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
    return obj
camera=bpy.data.cameras.new('双人全身')
camera.lens=64.
scene.camera=place(camera,(0,5.77,1.29))
for i,(pt,power,colour) in enumerate([((3,4,5),445,(1.,.86,.7)),((-3.,1.8,3.1),320,(.69,.83,1.)),((0,-2.6,4.1),610,(1.,.88,.7))]):
    light=bpy.data.lights.new('Softbox'+str(i),'AREA')
    light.energy=power
    light.color=colour
    light.shape='DISK'
    light.size=3.1
    place(light,pt)
bpy.ops.mesh.primitive_plane_add(size=250,location=(0,0,0))
ground=bpy.context.object
ground.name='摄影棚地面'
for owner in list(ground.users_collection):owner.objects.unlink(ground)
studio.objects.link(ground)
base=bpy.data.materials.new('浅灰纸')
base.diffuse_color=(.25,.279,.275,1.)
ground.data.materials.append(base)
scene.world=bpy.data.worlds.new('棚内天光')
scene.world.color=(.254,.285,.28)
scene.render.engine='CYCLES'
scene.cycles.samples=7
scene.cycles.use_denoising=True
scene.render.resolution_x=1200
scene.render.resolution_y=960
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(out/'Qingxi-Swordsmen.png')
scene.render.film_transparent=False
scene.render.fps=30
scene.view_settings.view_transform='AgX'
scene.view_settings.exposure=0.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.overlay.show_overlays=False
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.shading.type='SOLID'
            area.spaces.active.shading.color_type='MATERIAL'
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=hero
bpy.ops.file.pack_all()
dest=out/'Qingxi-Swordsmen.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(dest),load_ui=False,use_scripts=False)
assert bpy.data.objects.get('RainHat') is None
for n in ('ShenRig','XieRig'):
    obj=bpy.data.objects[n]
    assert len(obj.data.bones)==37
    assert obj.pose.bones['Head'].head.z>1.71
assert len(bpy.data.actions)>=54
print('BOTH STANDING',len(bpy.data.actions),dest.stat().st_size,flush=True)
if '--render' in sys.argv:
    bpy.ops.render.render(write_still=True)
