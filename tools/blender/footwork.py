"""Refine contact height using the deformed mesh, then bake ordinary keys.
This happens once in Blender. There is no per-vertex CPU solver in Godot.
"""
import bpy
import numpy as np
from mathutils import Vector


def low(name, graph):
    mesh=bpy.data.objects[name].evaluated_get(graph).data
    xyz=np.empty(len(mesh.vertices)*3,dtype=np.float32)
    mesh.vertices.foreach_get("co",xyz)
    return float(xyz[2::3].min())


def local_up(b):
    basis=b.bone.matrix_local
    if b.parent:
        basis=b.parent.matrix @ b.parent.bone.matrix_local.inverted() @ basis
    return basis.to_3x3().inverted() @ Vector((0,0,1))


def billow(bones,side):
    # Measure the shin joint relative to its own hip in pelvis space. Stretch
    # only the approaching panel outward. The other leaf hangs under gravity.
    pelvis=bones['Pelvis']
    to_local=pelvis.bone.matrix_local.to_3x3() @ pelvis.matrix.to_3x3().inverted()
    knee=to_local @ (bones['Shin'+side].head-bones['Thigh'+side].head)
    s=-1 if side=='L' else 1
    front=max(0.,knee.y-.136)*1.053
    lateral=max(0.,knee.x*s-.046)*1.047
    arch=max(0.,knee.z+.252)*.476
    b=bones['Flap'+side]
    return b.bone.matrix_local.to_3x3().inverted() @ Vector((s*lateral,front,arch))


def adjust(rig, action):
    airborne=action.name in ('Jump','DoubleJump','Glide')
    bones=rig.pose.bones
    start,end=(int(n) for n in action.frame_range)
    action_keys=[]
    # Calculate all corrections before changing any F-curves.
    for frame in range(start,end+1):
        bpy.context.scene.frame_set(frame)
        dg=bpy.context.evaluated_depsgraph_get()
        left,right=(low("Leg"+j,dg) for j in "LR")
        sole=min(left,right)
        ground=.002
        if action.name in ('Run','Jog') or action.name.startswith('Dodge'):
            # Keep the flight portion of a running stride or a burst step.
            ground+=max(0.,sole-.061)*(.28 if action.name=='Run' else .22 if action.name=='Jog' else .81)
        offset=0. if airborne else ground-sole
        below=low('SplitRobe',dg)+offset
        lift=0. if airborne else max(0.,.016-below)
        updates={'Pelvis':bones['Pelvis'].location.copy()+local_up(bones['Pelvis'])*offset}
        for side,height in [('L',left),('R',right)]:
            foot=bones['Foot'+side]
            planted=action.name in ('Idle','Guard','Fish','Ready','Wind','WindSpin','WindHeavy')
            correction=min(height-sole,.051) if planted else 0.
            updates[foot.name]=-local_up(foot)*correction
        for name in ['FlapL','FlapR','Train']:
            updates[name]=local_up(bones[name])*lift
            if name.startswith("Flap"):
                updates[name]+=billow(bones,name[-1])
        action_keys.append((frame,updates))
    for frame,updates in action_keys:
        for name,delta in updates.items():
            b=bones[name]
            b.location=delta
            b.keyframe_insert(data_path='location',frame=frame,group=b.name)


def assess(rig):
    for act in bpy.data.actions:
        if act.name in ('Jump','DoubleJump','Glide'):
            continue
        rig.animation_data.action=act
        samples=[]
        for frame in range(int(act.frame_range[0]),int(act.frame_range[1])+1):
            bpy.context.scene.frame_set(frame)
            dg=bpy.context.evaluated_depsgraph_get()
            samples.append([low(n,dg) for n in ['LegL','LegR','SplitRobe','Mantle']])
        v=np.array(samples)
        foot=np.min(v[:,:2],axis=1)
        worst=round(1000*np.max(foot),2)
        skirt=round(1000*np.min(v[:,2:]),2)
        print('CONTACT',act.name,'frames',len(samples),'max lifted sole mm',worst,'min cloth mm',skirt)
        assert worst<=(80. if act.name in ('Run','Jog') or act.name.startswith('Dodge') else 6.), act.name
        assert skirt>=-.6, act.name
        assert np.min(foot)>-.001, act.name


if __name__=='__main__':
    from pathlib import Path
    scene=Path(__file__).resolve().parents[2]/"art/blender/hero/shen_xingzhou.blend"
    bpy.ops.wm.open_mainfile(filepath=str(scene),load_ui=False)
    assess(bpy.data.objects['ShenRig'])
