"""Short full-body weight transfers and the right-hand sword constraint.

Author in the fitted rig's X-right, Y-up, -Z-forward frame, then bake ordinary
FBX bone transforms. Gameplay scales the poses by speed, turn sign and contact.
"""
from math import cos, sin, pi, sqrt, atan2, radians, degrees
import bpy
from mathutils import Quaternion, Vector as V
from choreography import Q, record_pose
from studio import smooth
from proportions import select_clip
import footwork

LINKS = {stem+side: frames for stem, frames in [('Depart',9), ('Gather',11), ('Pivot',10)] for side in 'LR'}


def pulse(k,lo,hi):
    return sin(pi*min(1.,max(0.,(k-lo)/(hi-lo))))**2


def transfer_pose(name,k,rest):
    s=1 if name[-1]=='R' else -1
    start=name.startswith('Depart')
    stop=name.startswith('Gather')
    turn=name.startswith('Pivot')
    load=pulse(k,0.,.84) if start else pulse(k,-.16,.69) if stop else pulse(k,-.04,.93)
    drive=smooth((k-.16)/.73) if start else 1.-smooth((k-.04)/.9) if stop else pulse(k,.14,1.04)
    follow=pulse(k,.16,1.24)
    coil=-s*(.45*load+.19*drive) if turn else s*(.063*load+.124*drive)
    pitch=(.197*load+.091*drive) if start else .134*drive-.085*follow if stop else .128*load
    roll=-s*(.15 if turn else .036)*load
    side=(-.032*s*load if start else s*.025*load if stop else -.034*s*load)
    center=V((side,-.009-.042*load-.021*drive,.017*load if stop else -.038*load))
    rot={'Pelvis':Q(-.023*drive,-.054+coil*.29,roll*.18),
         'Spine':Q(-pitch*.47,coil*.37,roll*.33),
         'Chest':Q(-pitch*.53,-.114+coil*.34,roll*.49),
         'Neck':Q(.368*pitch,.033-coil*.19,-roll*.34),
         'Head':Q(-.041+.407*pitch,.132-coil*.69,-roll*.53),
         'Cape':Q(-.09*drive+.058*follow,-.18*coil,.021*s*follow),
         'Tail':Q(-.09-.262*drive+.085*follow,-.305*coil,.072*s*follow),
         'Train':Q(-.111-.338*drive-.116*follow,-.22*coil,.06*follow*s),
         'Queue':Q(-.079-.21*drive+.041*follow,-.308*coil,.079*s*follow),
         'Jade':Q(-.111-.19*drive+.166*follow,-.13-.14*coil,.092*s*follow)}
    for j in range(6):
        lag=pulse(k,-.067+j*.044,.926+j*.044)
        rot['Silk'+str(j)]=Q(.079*lag-.054*drive,(-.148*s if turn else -.048)*lag,.053*drive+.056*lag)
    goals=[]
    for sign,side in [(1.,'R'),(-1.,'L')]:
        leading=s==sign
        arm=(.27 if sign<0 else .116)*s*sign*drive
        rot['Clavicle'+side]=Q(.013*load,-.18*arm,-.038*sign)
        rot['Upper'+side]=Q(-.13-arm-.088*drive,.012*sign,sign*(.062+.088*load+.075*turn*drive))
        rot['Fore'+side]=Q(.279+(.319 if sign<0 else .174)*drive+.083*load-.11*arm,.023*sign,-.046*sign)
        rot['Hand'+side]=Q(-.062,.012,.018*sign)
        a,b,c='Thigh'+side,'Shin'+side,'Foot'+side
        hip=rest['Pelvis']+rot['Pelvis']@(rest[a]-rest['Pelvis'])
        upper,lower=rest[b]-rest[a],rest[c]-rest[b]
        advance=.019*sign
        width=.119
        lift=toe=0.
        if start:
            if leading:
                lift=.088*pulse(k,.109,.999)
                advance+=.235*smooth((k-.14)/.81)
                toe=-.204*pulse(k,.13,.73)+.091*pulse(k,.62,1.35)
            else:
                advance-=.286*smooth((k-.046)/1.06)
                toe=-.253*smooth((k-.50)/.5)
        elif stop:
            if leading:
                advance+=.231*(1.-min(1.,k/.51))**1.68
                toe=.133*(1.-smooth(k/.29))
            else:
                advance-=.246*(1.-smooth((k-.16)/.64))
                lift=.067*pulse(k,.13,.794)
                toe=-.269*(1.-smooth(k/.68))
            width+=.025*drive
        else:
            # Plant the outside boot and lift the inside heel across the turn.
            advance+=(-.157 if leading else .127)*load
            lift=.126*pulse(k,.025,.75) if leading else .065*pulse(k,.526,1.07)
            toe=-.25*load if leading else -.154*drive
            width+=.087*load
        ankle_y=.002+.105*cos(toe)+(.066 if toe>0 else -.159)*sin(toe)+lift
        ankle=V((sign*width,ankle_y,-advance))
        offset=ankle-hip-center
        reach=upper.length+lower.length-.0007
        center.y=min(center.y,ankle_y-hip.y+sqrt(max(.01,reach**2-offset.x**2-offset.z**2)))
        goals.append((sign,side,a,b,c,upper,lower,hip,ankle,toe))
    for sign,side,a,b,c,upper,lower,hip,ankle,toe in goals:
        delta=ankle-hip-center
        n=delta.normalized()
        length=(upper.length_squared-lower.length_squared+delta.length_squared)/(2.*delta.length)
        pole=V((.099*sign+.29*turn*load*s,0.,-1.))
        pole=(pole-n*n.dot(pole)).normalized()
        knee=n*length+pole*sqrt(max(0.,upper.length_squared-length*length))
        high,low=upper.rotation_difference(knee),lower.rotation_difference(delta-knee)
        rot[a]=rot['Pelvis'].inverted()@high
        rot[b]=high.inverted()@low
        rot[c]=low.inverted()@Q(toe,-sign*.088+.66*coil,0.)
        rot['Flap'+side]=Q(max(.038,-knee.z*1.67),-.062*sign,.086*sign)
        rot['Hem'+side]=Q(-.07*drive+.034*follow,-.17*coil,.026*sign)
    hand=Quaternion()
    for n in ['Pelvis','Spine','Chest','ClavicleR','UpperR','ForeR','HandR']:
        hand=hand@rot[n]
    rot['Grip']=hand.inverted()@Q(-.52+.081*drive-.064*follow,-.42-.242*drive+.173*coil,-.063)
    return rot,center


def bake_transfer(rig,name):
    select_clip(rig,None)
    basis=Quaternion((1.,0.,0.),pi/2)
    axes={b.name:b.matrix_local.to_quaternion().inverted()@basis for b in rig.data.bones}
    coords={b.name:basis.inverted()@b.head_local for b in rig.data.bones}
    count=LINKS[name]
    clip=bpy.data.actions.new('JY_'+name)
    clip.use_fake_user=True
    rig.animation_data.action=clip
    for i in range(count+1):
        rot,center=transfer_pose(name,i/count,coords)
        record_pose(rig,axes,name,rot,center,i)
    # Seat each heel independently. The other boot must be able to lift.
    adjustments=[]
    for frame in range(count+1):
        bpy.context.scene.frame_set(frame)
        graph=bpy.context.evaluated_depsgraph_get()
        updates={}
        for side in 'LR':
            bone=rig.pose.bones['Foot'+side]
            height=footwork.low('Leg'+side,graph)
            updates[bone.name]=footwork.local_up(bone)*max(-.004,.002-height)
            updates['Flap'+side]=footwork.billow(rig.pose.bones,side)
        adjustments.append(updates)
    for frame,updates in enumerate(adjustments):
        for n,val in updates.items():
            b=rig.pose.bones[n]
            b.location=val
            b.keyframe_insert(data_path='location',frame=frame,group=n)
    return clip


def bind_hilt(rig, clips):
    """Keep the grip axis inside the fist, even on a crossfade.

    Preserve the existing blade direction in space. Distribute pronation
    over the forearm and wrist, then bind the hilt to the hand with a
    constant local transform. The sword cannot spin through the palm.
    """
    bones=rig.pose.bones
    rest={b.name:b.matrix_local.to_quaternion() for b in rig.data.bones}
    axis=V((0.,1.,0.))
    for clip in clips:
        select_clip(rig,clip)
        start,end=map(int,clip.frame_range)
        frames=[]
        for frame in range(start,end+1):
            bpy.context.scene.frame_set(frame)
            world={key:bones[key].matrix.to_quaternion()@rest[key].inverted()
                   for key in ('UpperR','ForeR','HandR','Grip')}
            fore=(bones['HandR'].head-bones['ForeR'].head).normalized()
            desired=(world['Grip']@axis).normalized()
            original=(world['HandR']@axis).normalized()
            # With the thumb along the blade, keep the turn around the arm
            # limited near a thrust where the projected direction vanishes.
            twist=.63*fore.dot(original.cross(desired))
            roll=Quaternion(fore,twist)
            new_fore=roll@world['ForeR']
            palm=roll@world['HandR']
            aligned=(palm@axis).rotation_difference(desired)@palm
            updates={}
            for child,a,b in [('ForeR',world['UpperR'],new_fore),('HandR',new_fore,aligned)]:
                q=rest[child]
                updates[child]=(q.inverted()@a.inverted()@b@q).normalized()
            updates['Grip']=Quaternion()
            frames.append((frame,updates))
        previous={}
        for frame,values in frames:
            for n,q in values.items():
                b=bones[n]
                if n in previous and q.dot(previous[n])<0: q.negate()
                previous[n]=q
                b.rotation_quaternion=q
                b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=n)
    select_clip(rig,None)



def prepare_actions(rig):
    """Lead with the shoulder on entry and let the wrist follow on recovery.
    Keep all frames around each contact and the combo cancellation windows.
    """
    bones=rig.pose.bones
    order=('Pelvis','Spine','Chest','Neck','Head','ClavicleL','ClavicleR',
           'UpperL','UpperR','ForeL','ForeR','HandL','HandR','Grip','Queue','Cape','Tail','Train',
           'ThighL','ThighR','ShinL','ShinR','FootL','FootR','FlapL','FlapR','HemL','HemR')
    def snapshot():
        return {n:(bones[n].location.copy(),bones[n].rotation_quaternion.normalized()) for n in order}
    select_clip(rig,bpy.data.actions['Idle'])
    bpy.context.scene.frame_set(0)
    quiet=snapshot()
    for clip in list(bpy.data.actions):
        name=clip.name
        wind=name.startswith('Wind')
        if not (wind or name.startswith('Light') or name in ('Heavy','Pursuit','Ultimate','Finisher','Parry')):
            continue
        select_clip(rig,clip)
        start,end=map(int,clip.frame_range)
        frames=[]
        for i in range(start,end+1):
            bpy.context.scene.frame_set(i)
            k=(i-start)/(end-start)
            values=snapshot()
            enter=0. if name in ('Light2','Light3','Parry') else .25 if wind or name=='Heavy' else .209
            for n,(p,q) in values.items():
                hand=n in ('HandL','HandR','Grip','ForeL','ForeR')
                leading=n in ('Head','Neck','Spine','Chest','Pelvis')
                if enter and k<enter:
                    amount=1.-smooth(k/enter*(1.17 if leading else 1. if hand else 1.07))
                elif not wind and k>.62:
                    # A link at .70 goes directly into the next cut. When the
                    # input ends the wrist relaxes after the chest unwinds.
                    begin=.679 if hand else .621 if leading else .651
                    amount=smooth((k-begin)/(1.-begin))
                else: amount=0.
                if name in ('Light1','Wind') and (hand or n in ('UpperR','UpperL','Chest','Spine')):
                    # Make the quick draw a compact low-to-high sweep. The
                    # wind-up of an opponent ends on exactly the same coil.
                    small=.35*(1.-smooth((k-.16)/.17)) if name=='Light1' else .38*smooth((k-.49)/.51)
                    amount+=small*(1.-amount)
                if amount>0.:
                    d,r=quiet[n]
                    values[n]=(p.lerp(d,amount),q.slerp(r,amount))
            frames.append((i,values))
        prev={}
        for i,values in frames:
            for n,(pos,q) in values.items():
                if n in prev and q.dot(prev[n])<0: q.negate()
                prev[n]=q
                b=bones[n]
                b.rotation_quaternion=q
                b.keyframe_insert(data_path='rotation_quaternion',frame=i,group=n)
                if n in ('Pelvis','FootL','FootR','FlapL','FlapR','Train'):
                    b.location=pos
                    b.keyframe_insert(data_path='location',frame=i,group=n)
    bind_hilt(rig,list(bpy.data.actions))

