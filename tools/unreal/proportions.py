"""Fit both Qingxi fighters at bind time and retarget their planted actions.
Input .blend files remain the original Godot masters. Blender Z points up.
"""
import math
import bpy
import numpy as np
from mathutils import Vector as V, Matrix, Quaternion

HIP = .943
LEG = 1.13
LIFT = (HIP-.105)*(LEG-1.)
WIDTH = .896
TORSO = 1.044
SHOULDER = LIFT+(1.43-HIP)*(TORSO-1.)
NECK = LIFT+(1.572-HIP)*(TORSO-1.)+.013
HAND = SHOULDER+(.77-1.43)*.060
SWORD = V((.377*(WIDTH-1),-.067*.08,HAND))
LEGS = ('ThighL','ShinL','FootL','ThighR','ShinR','FootR')
CHANNELS = ('Pelvis',*LEGS)
HEADS = ('Head','Face','Hair','Topknot','MoonComb','Queue')


def points(values, name):
    """Alter the cut of the garment separately from the limbs and head."""
    x,y,z = values[:,0],values[:,1],values[:,2]
    if name in ('Qingfeng','Grip','BladeTip'):
        values += np.array(SWORD)
        return
    if name=='Root':
        return
    if name in HEADS:
        x *= .919
        y *= .931
        z[:] = 1.572+NECK+(z-1.572)*.938
        return
    if name.startswith(('Fist','Hand')):
        x[:] = np.sign(x)*(.377*WIDTH)+(x-np.sign(x)*.377)*.94
        y[:] = .067*.92+(y-.067)*.94
        z[:] += HAND
        return
    if name.startswith(('Upper','Sleeve','Fore','Epaulette','Clavicle')):
        x *= WIDTH
        y *= .92
        z[:] = 1.43+SHOULDER+(z-1.43)*1.060
        return
    if name.startswith(('Silk','Scarf')):
        x *= .947
        z[:] += SHOULDER
        return
    x *= .841 if name=='CloudStole' else .874 if name=='Waistband' else WIDTH
    if name.startswith(('Leg','Thigh','Foot','Shin')):
        # Keep boot contact vertices and toe length intact.
        y[:] *= 1.-.08*np.clip((z-.13)/.23,0.,1.)
    else:
        y *= .904
    add = np.clip(z-.105,0.,HIP-.105)*(LEG-1.)+np.maximum(z-HIP,0.)*(TORSO-1.)
    add += .013*np.clip((z-1.47)/.102,0.,1.)
    if name in ('SplitRobe','HemL','HemR'):
        add += .073*np.clip((.81-z)/.55,0.,1.)
    if name in ('Cape','Tail','Mantle'):
        add = np.full_like(z,SHOULDER)
    z[:] += add


def position(v,name):
    data=np.array([list(v)],dtype=np.float64)
    points(data,name)
    return V(data[0])


def fit_mesh(piece):
    if piece.type!='MESH':
        return
    geo=piece.data
    groups = [b.data for b in geo.shape_keys.key_blocks] if geo.shape_keys else [geo.vertices]
    for group in groups:
        co=np.empty(len(group)*3,dtype=np.float32)
        group.foreach_get('co',co)
        points(co.reshape((-1,3)),piece.name)
        group.foreach_set('co',co)
    if geo.shape_keys:
        geo.shape_keys.key_blocks[0].data.foreach_get('co',co)
        geo.vertices.foreach_set('co',co)
    geo.update()


def select_clip(rig, clip):
    rig.animation_data.action=clip
    if clip:
        rig.animation_data.action_slot=clip.slots[0]
    for bone in rig.pose.bones:
        bone.matrix_basis=Matrix.Identity(4)
    bpy.context.view_layer.update()


def readiness(name,k):
    # Neutral and guard keep a soft knee bend. Preserve the deeper body
    # transfer at contact. A committed attack still uses its full excursion.
    if name=='Ready': return .059
    if name=='Guard': return .048
    if name.startswith('Wind'): return .052*(1.-k)
    if name.startswith('Light') or name in ('Pursuit','Heavy','Finisher','Ultimate'):
        return .042*math.cos(math.pi*k)**4
    return 0.


def solve(frame, rest, new, name, k):
    """Two-link inverse kinematics with the source knee's bend plane.
    Preserve the authored foot transforms rather than scaling a world-space
    foot path along with the legs. Only translations change in the bind rig.
    """
    q = {n:frame[n].to_quaternion() @ rest[n].to_quaternion().inverted() for n in CHANNELS}
    pelvis = frame['Pelvis'].translation + V((0.,0.,LIFT+readiness(name,k)))
    targets=[]
    for s in 'LR':
        a,b,c = ['Thigh'+s,'Shin'+s,'Foot'+s]
        leg1,leg2 = new[b]-new[a],new[c]-new[b]
        hip = q['Pelvis'] @ (new[a]-new['Pelvis'])
        target = frame[c].translation.copy()
        if name in ('Guard','Ready'):
            target.x*=.936
        vec=target-pelvis-hip
        reach=leg1.length+leg2.length-.0012
        if vec.z < 0.:
            pelvis.z=min(pelvis.z,target.z-hip.z+math.sqrt(max(0.,reach*reach-vec.x*vec.x-vec.y*vec.y)))
        targets.append((a,b,c,leg1,leg2,hip,target))
    delta=pelvis-frame['Pelvis'].translation-V((0.,0.,LIFT))
    # Root motion of all clips is yaw-only, including the airborne spin.
    offset=rest['Pelvis'].to_quaternion().inverted() @ delta
    out={}
    for a,b,c,leg1,leg2,hip,target in targets:
        axis=target-pelvis-hip
        n=axis.normalized()
        span=(leg1.length_squared-leg2.length_squared+axis.length_squared)/(2.*axis.length)
        pole=frame[b].translation-(frame[a].translation+frame[c].translation)*.5
        pole-=n*pole.dot(n)
        if pole.length<1.e-5:
            pole=V((0,1,0))
            pole-=n*n.dot(pole)
        knee=n*span+pole.normalized()*math.sqrt(max(0.,leg1.length_squared-span*span))
        for key,base,goal in ((a,leg1,knee),(b,leg2,axis-knee)):
            q[key]=(q[key] @ base).rotation_difference(goal) @ q[key]
        for parent,key in [('Pelvis',a),(a,b),(b,c)]:
            bind=rest[key].to_quaternion()
            out[key]=(bind.inverted() @ q[parent].inverted() @ q[key] @ bind).normalized()
    return offset,out


def fit(rig, clips, geometry):
    """Change the armature and every action once, in an unsaved working scene."""
    clips=list(clips)
    if rig.get('qingxi_fitted'):
        raise RuntimeError('Rig was already fitted')
    rig['qingxi_fitted']=True
    rest={b.name:b.matrix_local.copy() for b in rig.data.bones}
    new={key:position(mat.translation,key) for key,mat in rest.items()}
    select_clip(rig,None)
    for piece in geometry:
        fit_mesh(piece)
    print('FIT',len(clips),'clips. Pelvis',new['Pelvis'].z,'neck',new['Head'].z,flush=True)
    for clip in clips:
        select_clip(rig,clip)
        start,end=map(int,clip.frame_range)
        samples=[]
        for i in range(start,end+1):
            bpy.context.scene.frame_set(i)
            p=rig.pose.bones
            f={n:p[n].matrix.copy() for n in CHANNELS}
            offset,rotations=solve(f,rest,new,clip.name,(i-start)/(end-start))
            samples.append((i,p['Pelvis'].location.copy()+offset,rotations))
        prior={}
        for i,centre,rotations in samples:
            for n,rot in rotations.items():
                bone=rig.pose.bones[n]
                bone.rotation_mode='QUATERNION'
                if n in prior and prior[n].dot(rot)<0:
                    rot.negate()
                prior[n]=rot
                bone.rotation_quaternion=rot
                bone.keyframe_insert(data_path='rotation_quaternion',frame=i,group=n)
            for key in ('Pelvis','FootL','FootR'):
                bone=rig.pose.bones[key]
                bone.location=centre if key=='Pelvis' else (0.,0.,0.)
                bone.keyframe_insert(data_path='location',frame=i,group=key)
    select_clip(rig,None)
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    # The bones are disconnected. Translate both ends to preserve each
    # original local axis and roll, including the grip and all facial curves.
    for b in rig.data.edit_bones:
        assert not b.use_connect
        delta=new[b.name]-b.head
        b.translate(delta)
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.view_layer.update()
    assert max((b.head_local-new[b.name]).length for b in rig.data.bones)<.0001
    assert (rig.data.bones['Grip'].head_local-rig.data.bones['BladeTip'].head_local).length>1.21
    print('FIT DONE',len(geometry),'parts',flush=True)


def at_rest(rig):
    """Two upright, grounded stances. Y is up in the authoring frame.
    All rotations are authored for these fighters. No root bob or running in place.
    """
    from math import pi,sin,cos,tau,sqrt
    axis=Quaternion((1.,0.,0.),pi/2)
    basis={b.name:b.matrix_local.to_quaternion().inverted()@axis for b in rig.data.bones}
    r={b.name:axis.inverted()@b.head_local for b in rig.data.bones}

    def turn(x=0.,y=0.,z=0.):
        return Quaternion((0,1,0),y)@Quaternion((1,0,0),x)@Quaternion((0,0,1),z)

    for name in ('Idle','Ready'):
        watch=name=='Ready'
        old=bpy.data.actions[name]
        count=int(old.frame_range[1]-old.frame_range[0])
        select_clip(rig,None)
        bpy.data.actions.remove(old,do_unlink=True)
        clip=bpy.data.actions.new(name)
        clip.use_fake_user=True
        rig.animation_data.action=clip
        prev={}
        for frame in range(count+1):
            t=tau*frame/count
            breath=sin(t)
            # Shoulder line turns independently of the gaze. The pelvis and
            # spine remain vertical, shoulders low, chin slightly tucked.
            yaw=.24 if watch else -.185
            rot={'Pelvis':turn(0.,yaw*.36,0.),
                 'Spine':turn(.008,yaw*.28,0.),
                 'Chest':turn(-.009+.009*breath,yaw*.36+.012*sin(t-.5),.002),
                 'Neck':turn(.012,-yaw*.29,0.),
                 'Head':turn(-.045+.008*cos(t),-yaw*.71+.019*sin(t+.44),-.005),
                 'Cape':turn(.018+.014*sin(t+.42),-.012*sin(t)),
                 'Tail':turn(-.06-.039*sin(t-.9),.045*sin(t-.56),.023*cos(t-.7)),
                 'Train':turn(-.071+.018*sin(t),.044*sin(t-.6),.018*cos(t)),
                 'Queue':turn(-.067+.017*sin(t-.7),.02*sin(t),.049*cos(t-.15)),
                 'Jade':turn(-.087+.042*sin(t),-.095,.049*cos(t))}
            for j in range(6):
                rot['Silk'+str(j)]=turn(.052*sin(t*2-j*.81),.055*sin(t-j*.55),.067*cos(t*2-j*.719))
            for s,side in [(1,'R'),(-1,'L')]:
                rot['Clavicle'+side]=turn(.004*breath,.009*s,-s*(.045-.008*breath))
            rot['UpperR']=turn((.043 if watch else -.129)+.022*sin(t-.72),.006,.055)
            rot['ForeR']=turn((.307 if watch else .289)+.018*breath,-.044,-.045)
            rot['HandR']=turn(-.068,.009,.014)
            rot['UpperL']=turn((-.234 if watch else -.119)+.019*sin(t+.2),.048,-.008)
            rot['ForeL']=turn(.261+.035*breath,.06,.063)
            rot['HandL']=turn(-.087,.016,.042)
            wrist=Quaternion()
            for n in ['Pelvis','Spine','Chest','ClavicleR','UpperR','ForeR','HandR']:
                wrist=wrist@rot[n]
            # Both hands close around a forward-facing hilt. The blade
            # clears the outside of the leading boot without a grip change.
            blade=turn((-.51 if watch else -.545)+.021*breath,-.322 if watch else -.435,-.047)
            rot['Grip']=wrist.inverted()@blade
            # Use the same support plane for two equal-length chains. Solve
            # the hip height from the ankle positions, with no crouch offset.
            # There is no bend pole at full extension: aim both links along
            # the same axis to avoid the IK singularity and knee flipping.
            center=V((0.,0.,0.))
            legs=[]
            hip_levels=[]
            for s,side in [(1,'R'),(-1,'L')]:
                a,b,c='Thigh'+side,'Shin'+side,'Foot'+side
                hip=r['Pelvis']+rot['Pelvis']@(r[a]-r['Pelvis'])
                ankle=V((s*(.131 if watch else .119),.107,-s*(.041 if watch else .019)))
                upper,lower=r[b]-r[a],r[c]-r[b]
                diff=ankle-hip
                reach=upper.length+lower.length
                hip_levels.append(diff.y+sqrt(reach*reach-diff.x**2-diff.z**2))
                legs.append((s,side,a,b,c,upper,lower,hip,ankle))
            assert abs(hip_levels[0]-hip_levels[1]) < .00001
            center.y=sum(hip_levels)*.5
            for s,side,a,b,c,upper,lower,hip,ankle in legs:
                goal=ankle-hip-center
                high,low=upper.rotation_difference(goal),lower.rotation_difference(goal)
                rot[a]=rot['Pelvis'].inverted()@high
                rot[b]=high.inverted()@low
                rot[c]=low.inverted()@turn(0.,-s*.113+.058*yaw,0.)
                rot['Flap'+side]=turn(.026+.007*breath,-.019*s,.024*s)
                rot['Hem'+side]=turn(-.017+.019*sin(t-.4),.018*breath,.014*s)
            for bone in rig.pose.bones:
                n=bone.name
                q=basis[n]
                val=q@rot.get(n,Quaternion())@q.inverted()
                if n in prev and val.dot(prev[n])<0: val.negate()
                prev[n]=val
                bone.rotation_mode='QUATERNION'
                bone.rotation_quaternion=val
                bone.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=n)
                if n=='Pelvis':
                    bone.location=q@center
                    bone.keyframe_insert(data_path='location',frame=frame,group=n)
        pose=rig.pose.bones
        knee=angle=0.
        for frame in range(count+1):
            bpy.context.scene.frame_set(frame)
            for side in 'LR':
                a,b,c=[pose[j+side].head for j in ('Thigh','Shin','Foot')]
                u,v=b-a,c-b
                knee=max(knee,math.degrees(math.atan2(u.cross(v).length,u.dot(v))))
                assert abs(c.z-.107)<.0001
            head=pose['Head'].head-pose['Pelvis'].head
            angle=max(angle,math.degrees(head.angle(V((0,0,1)))))
        print('Standing',name,'knee flex',knee,'trunk angle',angle,'neck',pose['Head'].head.z,
              'blade tip',pose['BladeTip'].head.z,flush=True)
        assert knee<.01 and angle<1.5 and pose['BladeTip'].head.z>.07
        select_clip(rig,None)


def recover_standing(rig):
    """Let each cut resolve above the boots instead of holding a crouch
    until the animation ends. Keep the keys at anticipation and contact."""
    joints=('Pelvis', *LEGS, 'FlapL','FlapR','HemL','HemR','Train')
    bones=rig.pose.bones
    def snapshot():
        return {n:(bones[n].location.copy(),bones[n].rotation_quaternion.normalized()) for n in joints}

    select_clip(rig,bpy.data.actions['Ready'])
    bpy.context.scene.frame_set(0)
    standing=snapshot()
    for action in list(bpy.data.actions):
        name=action.name
        # Only the lower body is changed. The blade, wrist, eyes and upper
        # guard still follow the authored motion, including held defence.
        if name not in ('Guard','Heavy','Pursuit','Finisher','Ultimate','Hurt','Parry','Land') and not name.startswith(('Light','Dodge')):
            continue
        select_clip(rig,action)
        start,end=map(int,action.frame_range)
        samples=[]
        for frame in range(start,end+1):
            bpy.context.scene.frame_set(frame)
            v=(frame-start)/max(1,end-start)
            k=.59 if name in ('Hurt','Parry','Land') else .67 if name.startswith('Dodge') else .69
            f=min(1.,max(0.,(v-k)/(.965-k)))
            weight=1. if name=='Guard' else f*f*(3.-2.*f)
            samples.append((frame,weight,snapshot()))
        previous={}
        for frame,w,pose in samples:
            for n,(p,q) in pose.items():
                dest,rot=standing[n]
                final=q.slerp(rot,w)
                if n in previous and previous[n].dot(final)<0:
                    final.negate()
                previous[n]=final
                if w<=0.: continue
                bone=bones[n]
                bone.rotation_quaternion=final
                bone.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=n)
                if n in ('Pelvis','FootL','FootR','Train','FlapL','FlapR'):
                    bone.location=p.lerp(dest,w)
                    bone.keyframe_insert(data_path='location',frame=frame,group=n)
    select_clip(rig,None)
