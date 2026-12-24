"""Bake the original master's outfit and grounded strides on the shared 37-bone rig.
Run headless in Blender 5.3. The authored .blend files are read-only inputs.
"""
from pathlib import Path
from math import cos, sin, tau, pi, sqrt
import sys
import math
import json
import bpy
from mathutils import Matrix, Quaternion, Vector as V

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / 'tools/blender')]
from export_scene import export, only, set_action, digest, sample
from choreography import Q, battle_pose, record_pose
from studio import linear, smooth
import footwork
from proportions import fit, fit_mesh
from stride_links import LINKS, bake_transfer, bind_hilt

OUT = ROOT / 'unreal/Qingxi/SourceArt/Duel'
OUT.mkdir(exist_ok=True, parents=True)
HERO = ROOT / 'art/blender/hero/shen_xingzhou.blend'
COSTUME = ROOT / 'art/blender/qingxi/finery.blend'
PALETTE = {
    'Brocade': 'f1e2c4', 'Damascene': 'e4d4af', 'InkSilk': '587284',
    'CraneEmbroidery': '3b596c', 'GuardSilk': '526375', 'Satin': '4c7178',
    'DeepCrimson': '1e414f', 'Cinnabar': '527773', 'Armor': 'efe6d4',
    'Hair': 'ccced0', 'BlackSilk': '727681', 'Brow': '484244', 'HairHighlight': 'f8f8ec'
}
# Number of frames per cycle, metres per second, stance duty, effort and direction.
CLIPS = {'Travel': (24, 1.65, .542, .10, 0., -1.),
         'Trot': (20, 3.42, .292, .43, 0., -1.),
         'Sprint': (16, 6.84, .174, .87, 0., -1.)}
for stem, cfg in [('Circle', (18, 4.36, .203, .53)), ('Brace', (22, 2.48, .307, .31))]:
    for end, side, back in [('F', 0., -1.), ('B', 0., 1.), ('L', -1., 0.), ('R', 1., 0.)]:
        count,speed,duty,effort=cfg
        CLIPS[stem+end] = (count,speed,(.158 if stem=='Circle' else .245) if side else duty,effort,side,back)


def ankle(phase, distance, contact, pace, combat, axis):
    # Metres relative to the body. A flat sole moves at minus the exact root
    # velocity. Continue that derivative into toe-off and into heel strike.
    edge = distance * contact * .5
    p = phase / contact
    if phase <= contact:
        x = edge * (1.-2.*p)
        pitch = .112*(1.-smooth(p/.21))-(.255+.21*pace)*smooth((p-.72)/.28)
        height = 0.
        side = 0.
    else:
        u = (phase-contact)/(1.-contact)
        slope = distance * (1.-contact)
        x = -edge + 2*edge*smooth(u) - slope*u*(1.-u)*(1.-2.*u)*(.97-.72*sin(pi*u))
        pitch = (-.255-.21*pace)*(1.-smooth(u/.72))-(.10+.27*pace)*sin(pi*u*1.35)*sin(pi*u)+.112*smooth((u-.61)/.39)
        height = (.049+.205*pace)*sin(pi*u)**1.65*(1.34-.64*u)
        side = (.012+.028*combat)*sin(pi*u)**2
    pitch *= -axis if combat else 1.
    base = .105*cos(pitch)+(.066 if pitch>0 else -.159)*sin(pitch)
    return x, base+height+.002, pitch, side


def upper_body(name, k):
    frames, speed, plant, pace, dx, dz = CLIPS[name]
    combat = name.startswith(('Brace','Circle'))
    guard = name.startswith('Brace')
    t = k*tau
    swing = cos(t + pi*(.49-plant))
    step = cos(t*2.-plant*pi)
    roll = .018*sin(t-.6)
    lean = .021+.164*pace
    if combat:
        rot, _ = battle_pose('Guard' if guard else 'Ready',k)
        if not guard:
            rot.update({'Spine':Q(-.018,.061*swing), 'Chest':Q(-.024,.147,-.018*dx),
                        'Neck':Q(.009,-.068), 'Head':Q(-.017,-.149),
                        'UpperR':Q(.068+.045*swing,.025,.058),
                        'ForeR':Q(.398-.022*step), 'UpperL':Q(-.149+.116*swing,-.048,-.044),
                        'ForeL':Q(.318,.067,.035)})
        rot['Pelvis'] = Q(.019,.067-.062*swing,roll)
        rot['Chest'] = rot['Chest'] @ Q(.02*step,.05*swing,-.054*dx)
        rot['Head'] = rot['Head'] @ Q(-.015*step,0.,.042*dx)
        rot['ForeR'] = rot['ForeR'] @ Q(-.031*step)
        if not guard:
            wrist = Q()
            for n in ['Pelvis','Spine','Chest','ClavicleR','UpperR','ForeR','HandR']:
                wrist = wrist @ rot[n]
            rot['Grip'] = wrist.inverted() @ Q(-.477+.039*swing,-.392-.041*swing,-.047)
    else:
        rot = {'Pelvis': Q(0.,.081*swing,roll*.6),
               'Spine': Q(-lean*.52,-.078*swing,-roll*.34),
               'Chest': Q(-lean*.48+.008*step,-.083*swing,-roll*.27),
               'Neck': Q(.32*lean,.033*swing,0.),
               'Head': Q(.52*lean,.043*swing,.003*sin(t))}
        for s, side in [(1,'R'),(-1,'L')]:
            # Asymmetric pendulum. The sword hand is steadier and further
            # from the flank, the free arm counters the opposite knee.
            arm = cos(t-.21)*s*(.233+.44*pace)*(.355 if s>0 else 1.)
            rot['Clavicle'+side] = Q(0.,-.05*arm,.011*arm)
            rot['Upper'+side] = Q(-.152-.163*pace-arm,.029*s,s*(.026+.035*pace+(.067 if s>0 else .0)))
            rot['Fore'+side] = Q(.302+(.387 if s>0 else .676)*pace-.22*arm+(.071 if s<0 else 0.),0.,-.055*s)
            rot['Hand'+side] = Q(-.082,0,0)
        orient = Q()
        for n in ['Pelvis','Spine','Chest','ClavicleR','UpperR','ForeR','HandR']:
            orient = orient @ rot[n]
        # Low outside carry. Leave a small delay between arm and tip.
        rot['Grip'] = orient.inverted() @ Q(-.513+.101*pace-.063*cos(t-.46),
                                            -.454-.269*pace-.052*sin(t-.19),-.096)
    lift = .34+.39*pace if combat else .432+.354*pace
    rot.update({'Train':Q(-lift+.062*sin(2*t-.67),-.102*swing,.055*cos(t-.55)),
                'Cape':Q(.024-.107*pace-.026*sin(2*t),-.04*swing,-roll),
                'Tail':Q(-.106-.255*pace-.051*cos(2*t-.84),.106*sin(t-.41),roll*1.5),
                'Queue':Q(-.089-.294*pace+.041*sin(2*t-.71),-.046*swing,.087*sin(t)),
                'Jade':Q(-.12-.36*pace+.114*sin(t),-.178,.097*cos(t))})
    for i in range(6):
        rot['Silk'+str(i)] = Q(.048*sin(t-i*.71),.049*sin(t-i*.61)-.048*pace,.046*cos(t-i*.65)+.053*pace)

    return rot


def gait_frame(name, k, coords):
    # Construct the stride in the FINAL skeleton. A second retarget of
    # already planted feet shortens the effective span and squats both legs.
    frames,speed,plant,pace,dx,dz = CLIPS[name]
    t=tau*k
    walk=name=='Travel'
    guard=name.startswith('Brace')
    combat=guard or name.startswith('Circle')
    rot=upper_body(name,k)
    sway=.018*sin(t) if walk else .012*sin(t-.4)
    lateral=V((sway-.011*dx,0.,0.))
    segments=[]
    floor_limits=[]
    for s,side in [(1,'R'),(-1,'L')]:
        phase=(k+(.5 if s<0 else 0.))%1.
        x,h,pitch,slip=ankle(phase,frames/30.*speed,plant,pace,combat,dz)
        if not walk and not combat:
            x-=.054
        hip_rest=coords['Thigh'+side]
        upper=coords['Shin'+side]-hip_rest
        lower=coords['Foot'+side]-coords['Shin'+side]
        hip=rot['Pelvis']@(hip_rest-coords['Pelvis'])+coords['Pelvis']
        width=(.155 if guard else .146)+.022*abs(dx) if combat else .107-.025*pace
        goal=V((s*(width+slip)+x*dx,h,x*dz-(.042*s if combat else 0.)))
        offset=goal-hip-lateral
        full=upper.length+lower.length
        dist2=offset.x**2+offset.z**2
        if phase<=plant:
            # A long support leg passes through extension and flexes only
            # during load acceptance or toe-off, without hyperextension.
            u=phase/plant
            if walk:
                bend=1.2+12.*math.exp(-((u-.20)/.147)**2)+8.*smooth((u-.66)/.34)
            else:
                bend=3.+(5. if combat else 4.)*sin(pi*u)**2
            reach2=upper.length_squared+lower.length_squared+2*upper.length*lower.length*cos(math.radians(bend))
            floor_limits.append(offset.y+sqrt(max(.01,reach2-dist2)))
        segments.append((s,side,phase,upper,lower,hip,goal,pitch,full))

    # Ballistic rise between contacts for quicker strides. A limit from a
    # recovering ankle must never force the whole character downward.
    if walk:
        # Start transferring weight before the next heel strikes. This avoids
        # a vertical snap when the leading leg becomes the support leg.
        heel=-.055+.031*(1.-cos(2*t))+.0075*(1.-cos(4*t))
        height=min(heel,*floor_limits)
    else:
        wave=cos(2.*t-plant*tau)
        compression,amplitude=(.018,.012) if combat else (.025,.021) if name=='Trot' else (.034,.028)
        height=-compression+amplitude*(1.-wave)
        if floor_limits: height=min(height,*floor_limits)
    center=lateral+V((0.,height,0.))
    for s,side,phase,upper,lower,hip,goal,pitch,full in segments:
        delta=goal-hip-center
        if phase>plant:
            # A recovering toe first rises behind the heel, then the
            # leading foot extends as it approaches the stone path.
            release=(phase-plant)/(1.-plant)
            clearance=(.158+.163*pace)*sin(pi*release)**1.5*(1.-release)**2
            limit=sqrt(max(.01,(full-clearance)**2-delta.x**2-delta.z**2))
            delta.y=max(delta.y,-limit)
        n=delta.normalized()
        along=(upper.length_squared-lower.length_squared+delta.length_squared)/(2.*delta.length)
        pole=V((.077*s+.066*dx,0.,-1.))
        pole=(pole-n*n.dot(pole)).normalized()
        knee=n*along+pole*sqrt(max(0.,upper.length_squared-along*along))
        high=upper.rotation_difference(knee)
        low=lower.rotation_difference(delta-knee)
        rot['Thigh'+side]=rot['Pelvis'].inverted()@high
        rot['Shin'+side]=high.inverted()@low
        rot['Foot'+side]=low.inverted()@Q(pitch,-s*(.114 if combat else .063)-.126*dx,0.)
        rot['Flap'+side]=Q(max(.04,-knee.z*1.76),-.064*s-.1*dx,s*(.068+.64*abs(knee.x)))
        rot['Hem'+side]=Q(-.097*pace+.07*sin(t)*s,.043*sin(t-.15),.023*s)
    return rot,center


def bake_gait(rig, name, key=None):
    axis=Quaternion((1,0,0),pi/2)
    basis={b.name:b.matrix_local.to_quaternion().inverted()@axis for b in rig.data.bones}
    coords={b.name:axis.inverted()@b.head_local for b in rig.data.bones}
    set_action(rig,None)
    key=key or 'JY_'+name
    old=bpy.data.actions.get(key)
    if old: bpy.data.actions.remove(old,do_unlink=True)
    clip=bpy.data.actions.new(key)
    clip.use_fake_user=True
    rig.animation_data.action=clip
    count=CLIPS[name][0]
    for i in range(count+1):
        rot,center=gait_frame(name,i/count,coords)
        record_pose(rig,basis,name,rot,center,i)
    feet_and_cloth(rig,name)
    return clip


def travel_library(rig):
    for key,name in [('Walk','Travel'),('Jog','Trot'),('Run','Sprint')]:
        bake_gait(rig,name,key)
    set_action(rig,None)


def feet_and_cloth(rig, name):
    frames,speed,plant,pace,dx,dz = CLIPS[name]
    bones = rig.pose.bones
    keys = []
    for i in range(frames+1):
        bpy.context.scene.frame_set(i)
        graph=bpy.context.evaluated_depsgraph_get()
        adjust={}
        for side in 'LR':
            phase=(i/frames+(.5 if side=='L' else 0.))%1.
            bone=bones['Foot'+side]
            gap=footwork.low('Leg'+side,graph)
            # Preserve the flight phase and correct only the small sole offset
            # from boot thickness as the foot rolls between heel and toe.
            release=max(0., (phase-plant)/(1.-plant))
            touch=1.-smooth(min(release,1.-release)*6.0)
            correction=max(.002-gap,(.002-gap)*touch)
            adjust[bone.name]=footwork.local_up(bone)*correction
        lift=max(0.,.034-footwork.low('SplitRobe',graph))
        for joint in ('FlapL','FlapR','Train'):
            adjust[joint]=footwork.local_up(bones[joint])*lift
            if joint.startswith('Flap'):
                adjust[joint]+=footwork.billow(bones,joint[-1])
        keys.append(adjust)
    for frame,corrections in enumerate(keys):
        for n,value in corrections.items():
            bone=bones[n]
            bone.location=value
            bone.keyframe_insert(data_path='location',frame=frame,group=n)


def master(rig, report):
    # Assemble Xie Guhong from the same parts used by appearance.gd.
    collection = bpy.data.collections['EXPORT']
    skip = {'RainHat','Topknot','EpauletteL','EpauletteR'}
    pieces = [o for o in collection.all_objects if o.type=='MESH' and o.name not in skip]
    with bpy.data.libraries.load(str(COSTUME),link=False) as (_, loaded):
        loaded.objects = ['MoonComb','CloudStole']
    for obj, bone in zip(loaded.objects, ['Head','Chest']):
        collection.objects.link(obj)
        fit_mesh(obj)
        obj.vertex_groups.new(name=bone).add(list(range(len(obj.data.vertices))),1.,'REPLACE')
        obj.parent = rig
        obj.modifiers.new('Binding','ARMATURE').object = rig
        pieces.append(obj)
    for key in bpy.data.objects['Face'].data.shape_keys.key_blocks[1:]:
        key.value = 0.
    only(pieces)
    bpy.ops.object.join()
    combined = bpy.context.view_layer.objects.active
    combined.name = 'SK_XieGuhong'
    combined.data.name = combined.name
    combined.data.transform(Matrix.Scale(100.,4),shape_keys=True)
    assert all(v.groups for v in combined.data.vertices)
    spec = {}
    for slot in combined.material_slots:
        name = slot.name
        node = slot.material.node_tree.nodes.get('Principled BSDF')
        if name in PALETTE or name in {'WroughtIron','WarmGilt','AshSilk','Snow','Sterling','PinePatina'}:
            spec[name] = {'shade': linear(PALETTE[name]) if name in PALETTE else list(node.inputs['Base Color'].default_value),
                          'roughness': node.inputs['Roughness'].default_value,
                          'metal': node.inputs['Metallic'].default_value}
    output = OUT / 'SK_XieGuhong.fbx'
    export(output,[combined,rig])
    report['master'] = {'file':output.name,'sha256':digest(output),'overrides':spec,
                        'triangles':sum(len(p.vertices)-2 for p in combined.data.polygons)}


def export_duel():
    bpy.ops.wm.open_mainfile(filepath=str(HERO),load_ui=False,use_scripts=False)
    scene = bpy.context.scene
    rig = bpy.data.objects['ShenRig']
    report = {'actions':{},'transitions':{},'hero':digest(HERO),'costume':digest(COSTUME)}
    fit(rig,[],[piece for piece in bpy.data.collections['EXPORT'].all_objects
                if piece.type=='MESH' and piece.name!='RainHat'])
    clips=[(key,bake_gait(rig,key)) for key in CLIPS]
    clips.extend((key,bake_transfer(rig,key)) for key in LINKS)
    bind_hilt(rig,[clip for _,clip in clips])
    for name,clip in clips:
        set_action(rig,clip)
        if name in LINKS:
            count=LINKS[name]
            poses=[sample(rig,i) for i in range(count+1)]
            assert all(1.20<(p['BladeTip']-p['Grip']).length<1.22 for p in poses)
            assert min(p['BladeTip'].z for p in poses)>.06,name
            report['transitions'][name]={'frames':count}
            continue
        count,speed,plant,pace,dx,dz=CLIPS[name]
        height,drift,cloth,head = [],[],[],[]
        for i in range(count+1):
            pt = sample(rig,i)
            head.append(pt['Head'].z)
            if not i:
                zero = pt
            graph = bpy.context.evaluated_depsgraph_get()
            height.append(min(footwork.low('Leg'+s,graph) for s in 'RL'))
            cloth.append(footwork.low('SplitRobe',graph))
            if i/count<=plant:
                drift.append(pt['FootR']+V((dx,-dz,0.))*(speed*i/30.))
        error = max((pt[key]-zero[key]).length for key in zero)
        slip = max((v-drift[0]).xy.length for v in drift)
        print('Stride', name,'bob cm',round((max(head)-min(head))*100,2), 'seam mm',round(error*1000,2),'slide mm',round(slip*1000,2),
              'height mm', [round(h*1000,1) for h in height],flush=True)
        assert error<.0005 and slip<.006 and min(height)>-.001
        report['actions'][name]={'frames':count,'speed':speed,'plant':plant,'stride':count*speed/30.,
                                 'head_travel_cm':round((max(head)-min(head))*100,2),'hem_mm':round(min(cloth)*1000,2),'seam_mm':round(error*1000,3),'slip_mm':round(slip*1000,3)}
    set_action(rig,None)
    rig.name = 'Armature'
    scene.unit_settings.scale_length = .01
    rig.data.transform(Matrix.Scale(100.,4))
    master(rig,report)
    for name,clip in clips:
        for layer in clip.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        if curve.data_path.endswith('.location'):
                            for point in curve.keyframe_points:
                                point.co.y *= 100.
                                point.handle_left.y *= 100.
                                point.handle_right.y *= 100.
                            curve.update()
        set_action(rig,clip)
        scene.frame_start,scene.frame_end = map(int,clip.frame_range)
        scene.frame_set(0)
        out = OUT / ('A_'+name+'.fbx')
        export(out,[rig],True)
        report['transitions' if name in LINKS else 'actions'][name].update(file=out.name,sha256=digest(out))
    (OUT/'duel.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    print('SWORD ART READY',report['master']['triangles'],len(clips),flush=True)


if __name__=='__main__':
    export_duel()
