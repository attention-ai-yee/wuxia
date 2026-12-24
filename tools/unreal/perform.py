"""Bake a continuous 30 Hz demonstration from the original authored actions.
Keep locomotion on the actor transform so Sequencer remains editable.
"""

from pathlib import Path
import sys
import bpy
from mathutils import Quaternion

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "unreal/Qingxi/Content/Python"))
from qx_shots import FPS, END, CLIPS, ease


def stitch(rig):
    scene = bpy.context.scene
    assert scene.render.fps == FPS
    poses = []
    data = rig.animation_data
    bones = list(rig.pose.bones)
    for a, b, name, repeat in CLIPS:
        orig = bpy.data.actions[name]
        data.action = orig
        data.action_slot = orig.slots[0]
        for bone in bones:
            bone.location = (0.0, 0.0, 0.0)
            bone.rotation_quaternion = Quaternion()
        for frame in range(a, b):
            phase = repeat * (frame - a) / (b - a)
            sub = orig.frame_range.x + (orig.frame_range.y - orig.frame_range.x) * (phase % 1.0)
            scene.frame_set(int(sub), subframe=sub - int(sub))
            sampled = [(bone.location.copy(), bone.rotation_quaternion.normalized()) for bone in bones]
            if a and frame - a < 4:
                weight = ease(frame - a + 1, 0, 5)
                last = poses[a - 1]
                sampled = [(p.lerp(v, weight), r.slerp(q, weight)) for (v, q), (p, r) in zip(sampled, last)]
            poses.append(sampled)
    assert len(poses) == END
    data.action = None
    merged = bpy.data.actions.new("QingxiDemo")
    merged.use_fake_user = True
    data.action = merged
    for i, pose in enumerate(poses + [poses[-1]]):
        for bone, (p, q) in zip(bones, pose):
            if i and q.dot(bone.rotation_quaternion) < 0:
                q.negate()
            bone.rotation_mode = "QUATERNION"
            bone.rotation_quaternion = q
            bone.keyframe_insert(data_path="rotation_quaternion", frame=i, group=bone.name)
            if bone.name in ("Pelvis", "FootL", "FootR", "FlapL", "FlapR", "Train"):
                bone.location = p
                bone.keyframe_insert(data_path="location", frame=i, group=bone.name)
    scene.frame_start = 0
    scene.frame_end = END - 1
    scene.frame_set(0)
    print("Baked demonstration", END, FPS, len(bones), flush=True)
    return merged
