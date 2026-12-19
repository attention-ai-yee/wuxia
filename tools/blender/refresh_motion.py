"""Bake the combat actions from choreography.py on a copy of Shen's original rig.
The scene authoring and gameplay exporter use the same local bases as hero.py.
"""
import sys
from pathlib import Path
import bpy
from math import pi
from mathutils import Quaternion
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from choreography import BATTLE_CLIPS,STEP_CLIPS,BATTLE,battle_pose,stride_pose,record_pose
import footwork

root=HERE.parents[1]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
src=root/'art/blender/hero/shen_xingzhou.blend'
dest=(Path(args[0]) if args else root/'dist/work/motion')/'shen_xingzhou.blend'
dest.parent.mkdir(exist_ok=True,parents=True)
assert src.resolve()!=dest.resolve()
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
bpy.context.preferences.filepaths.save_version=0
rig=bpy.data.objects["ShenRig"]
axis=Quaternion((1,0,0),pi/2)
basis={b.name:b.matrix_local.to_quaternion().inverted()@axis for b in rig.data.bones}
anim=rig.animation_data
anim.action=None
for name,count in BATTLE_CLIPS+STEP_CLIPS:
    old=bpy.data.actions.get(name)
    if old:bpy.data.actions.remove(old,do_unlink=True)
    for bone in rig.pose.bones:
        bone.location=(0.,0.,0.)
        bone.rotation_quaternion=Quaternion()
    action=bpy.data.actions.new(name)
    action.use_fake_user=True
    anim.action=action
    for frame in range(count+1):
        k=frame/count
        rot,cent=(battle_pose if name in BATTLE else stride_pose)(name,k)
        record_pose(rig,basis,name,rot,cent,frame)
    footwork.adjust(rig,action)
    print("BAKED",name,count+1,flush=True)
    anim.action=None
for bone in rig.pose.bones:bone.location=(0.,0.,0.)
anim.action=bpy.data.actions['Idle']
anim.action_slot=anim.action.slots[0]
bpy.context.scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(dest.resolve()),compress=True)
footwork.assess(rig)
print("MOTION VALIDATED",len(bpy.data.actions),flush=True)
