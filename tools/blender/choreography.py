"""Animation curves for the battle set in hero.py. Times are fractions of a
clip. The five columns of each moving curve are start, anticipation, contact,
follow-through and return. Contact frames also live in the gameplay tests.
"""
from studio import *
from portrait import mix_profile


def Q(x=0,y=0,z=0):
    return Quaternion((0,1,0),y)@Quaternion((1,0,0),x)@Quaternion((0,0,1),z)


BATTLE_CLIPS=[
    ('Ready',64),('Dodge',24),('DodgeForward',24),('DodgeLeft',24),('DodgeRight',24),
    ('Wind',32),('WindHeavy',38),('WindSpin',40),
    ('Light1',32),('Light2',32),('Light3',40),('Heavy',46),
    ('Pursuit',33),('Finisher',48),('Guard',52),('Parry',23),('Ultimate',56),
    ('Hurt',23),('Broken',52)]
BATTLE={key for key,_ in BATTLE_CLIPS}
# pose: waist turn, bend, weight transfer, arm elevation, spread, elbow, tip pitch,
#       tip yaw, blade plane, trailing arm spread, torso roll
READY=(.27,.125,.31,.38,.14,.624,.15,-.66,.49,.24,-.04)
LOW=(.36,.258,.48,.375,.11,.44,-.26,.53,.32,.57,-.095)
COIL=(-.857,.109,.52,.83,.6,.644,.227,-1.315,.62,.49,-.124)
RAISE=(-.34,-.165,.49,1.99,.24,.81,1.068,-1.01,-.097,.41,.025)
TURN=(-1.04,.28,.73,.376,.833,.635,-.437,-1.783,1.05,.772,-.16)
BRACE=(.35,.136,.52,.84,.073,1.048,.976,.663,.71,.181,-.12)
# Curve sets. The centre pose travels through a common vertical plane so the
# contact frame remains legible even when action speed changes.
ARC={
    'Light1':(READY,COIL,(.35,.24,.57,1.21,.025,.283,.009,.093,.76,.69,.06),
         (1.08,.271,.47,1.13,.015,.373,-.334,1.26,.64,1.06,.176),LOW),
    'Light2':(LOW,(.79,.353,.69,.694,-.12,.625,-.388,1.46,.78,.987,.25),
         (.426,.159,.52,1.13,.11,.394,-.043,.137,-.91,.88,-.08),
         (-.75,.02,.27,1.46,.691,.665,.524,-1.45,-.734,.36,-.2),COIL),
    'Light3':(COIL,TURN,(.39,.33,.77,1.34,.037,.255,-.05,.133,1.51,.92,.115),
         (1.354,.238,.636,1.5,.35,.58,.146,1.681,1.649,1.22,.183),READY),
    'Heavy':(READY,RAISE,(.449,.268,.785,1.235,.1,.28,.007,.108,.076,.66,.156),
         (.83,.406,.77,.925,.026,.195,-.453,.534,.047,.681,.36),READY),
    'Pursuit':(LOW,(-.495,.508,.94,.421,.333,.419,-.216,-1.282,-.631,1.091,.283),
         (.546,.218,.614,1.219,.089,.234,.028,.104,-.474,1.033,-.131),
         (1.038,-.126,.313,1.715,.24,.451,.591,1.116,-.69,.579,-.227),READY),
    'Finisher':(READY,(-.916,-.16,.767,1.845,.481,.82,.936,-1.329,.763,.842,-.172),
         (.547,.319,.942,1.267,.116,.227,-.056,.096,.496,.912,.156),
         (1.073,.461,.85,.78,.078,.479,-.339,1.058,.522,.675,.375),READY),
    'Ultimate':(READY,(-.58,.016,.333,1.549,.694,.783,.413,-1.127,1.21,1.282,-.183),
         (.41,.072,.329,1.183,.051,.215,.051,.086,1.41,1.18,.092),
         (.884,.153,.38,1.387,1.195,.227,-.052,1.603,1.33,1.163,.06),READY)
}


def toe_sweep(k, start, end):
    return sin(pi*clamp((k-start)/(end-start)))**2


def stance(name,k,rot,knee,power,roll,advance):
    """Articulate hips around a planted ankle. The advancing boot moves
    only during its two transfer arcs. All units are metres."""
    sweep=name in ARC
    heavy=name in ("Heavy","Finisher")
    dodge=name.startswith("Dodge")
    direction={"Dodge":(0.,1.),"DodgeForward":(0.,-1.),"DodgeLeft":(-1.,0.),"DodgeRight":(1.,0.)}.get(name,(0.,0.))
    dx,dz=direction
    sign=-1. if name in ("Light2","DodgeLeft","Dodge") else 1.
    load=sin(pi*k)**2
    reach={"Pursuit":.289,"Finisher":.263,"Heavy":.217,"Light3":.191,"Light2":.127,"Light1":.153}.get(name,.0)
    takeoff=.108 if heavy else .028
    plant=.433 if heavy else .333
    shift=smooth((k-takeoff)/(plant-takeoff))-smooth((k-.707)/.255)
    transfer=toe_sweep(k,takeoff,plant)
    return_step=toe_sweep(k,.707,.962)
    height=-.058-.158*knee+.012*sin(tau*k)
    x=.015*sin(tau*k)+.048*roll
    z=-advance
    if sweep:
        onset=toe_sweep(k,.0,.31)
        x+=sign*(.055*shift-.041*onset)
        z+=.052*onset-.042*shift
        height+=.037*transfer-.032*toe_sweep(k,.294,.706)
    if name=="Hurt":
        z=.126*power
        x=-.093*power
    if name=="Parry":
        z=.094*toe_sweep(k,.0,.46)-.062*toe_sweep(k,.32,1.)
        x=.093*toe_sweep(k,.06,.702)
    if name=="Broken":
        x=-.102*smooth(k*5.)
        height-=.143*smooth(k*4.7)
        z=.117*toe_sweep(k,0.,.34)-.051*smooth(k*5.4)
    if dodge:
        push=sin(pi*k)**.83
        x=.142*dx*push+.026*sign*sin(tau*k)
        z=.137*dz*push
        height=-.098-.184*push+.103*toe_sweep(k,.11,.672)
    if name=="Ultimate":
        x*=.32
        z*=.59
    centre=V((x,height,z))
    feet=[]
    for s,side in [(1.,'R'),(-1.,'L')]:
        lead=s==sign
        ankle=V((s*.203,.107,-s*.145))
        lift=0.
        toe=.0
        turn=-s*.156
        if sweep:
            if lead:
                lift=.093*transfer+.068*return_step
                ankle.x+=s*shift*(.045 if not heavy else .078)
                ankle.z+=(-1. if s>0 else 1.)*reach*shift
                toe=-.19*transfer+.11*return_step
            else:
                toe=-.134*toe_sweep(k,.23,.74)
                lift=max(0.,-toe)*.129
            turn-=.142*s*shift
        if name=="Ultimate":
            lift=.118*toe_sweep(k,.0 if s<0 else .172,.259 if s<0 else .47)
            ankle.x*=1.-.37*toe_sweep(k,.0,.46)
        if name=="Hurt" and s<0:
            ankle.z+=.209*power
            lift=.085*toe_sweep(k,.0,.36)+.052*toe_sweep(k,.64,1.)
        if name=="Broken":
            ankle.z+=.125*smooth(k*4.)*(-1. if s>0 else .5)
            lift=.071*toe_sweep(k,.038,.356) if s>0 else .0
            turn-=.19*s
        if dodge:
            lift=.19*toe_sweep(k,.014,.59) if lead else .139*toe_sweep(k,.334,.946)
            travel=(.308 if lead else -.216)*power
            ankle.x+=travel*dx
            ankle.z+=travel*dz
            toe=-.21*power if lead else -.366*power
            turn+=-.347*dx*power
        ankle.y+=lift
        hip=rot["Pelvis"]@V((s*.103,.001,0.))+V((0.,.942,0.))
        v=ankle-hip-centre
        limit=sqrt(max(.015,.831**2-v.x*v.x-v.z*v.z))
        if v.y < -limit:centre.y+=v.y+limit
        feet.append((s,side,hip,ankle,toe,turn,lift))
    for s,side,hip,ankle,toe,turn,lift in feet:
        upper=V((.018*s,-.412,-.041))
        lower=V((.021*s,-.426,.041))
        goal=ankle-hip-centre
        n=goal.normalized()
        span=(upper.length_squared-lower.length_squared+goal.length_squared)/(2.*goal.length)
        pole=V((s*(.186+.111*knee)+.28*dx*power,0.,-1.))
        pole=(pole-n*pole.dot(n)).normalized()
        joint=n*span+pole*sqrt(max(.0,upper.length_squared-span*span))
        a=upper.rotation_difference(joint)
        b=lower.rotation_difference(goal-joint)
        rot["Thigh"+side]=rot["Pelvis"].inverted()@a
        rot["Shin"+side]=a.inverted()@b
        rot["Foot"+side]=b.inverted()@Q(toe,turn,.026*s*lift)
        rot["Flap"+side]=Q(max(.087,-joint.z*1.79),-.094*s+.074*sin(tau*k),s*(.11+clamp(abs(joint.x)*2.8)*.382))
        rot["Hem"+side]=Q(-.157*knee+.08*sin(tau*k-.66),.047*sin(tau*k),.051*s)
    return centre


def battle_pose(name,k):
    t=tau*k
    breath=sin(t)
    wind=name.startswith('Wind')
    attack=name in ARC
    quick=name in ('Pursuit','Light2')
    grave=name in ('Heavy','Finisher')
    middle=.51 if grave else .405
    dodge=name.startswith("Dodge")
    dx={"DodgeRight":1.,"DodgeLeft":-1.}.get(name,0.)
    dz={"Dodge":1.,"DodgeForward":-1.}.get(name,0.)
    power=0.
    if attack:
        times=[0.,.257 if grave else .16 if not quick else .115,middle,.683 if grave else .625,1.]
        curve=[(ts,*row) for ts,row in zip(times,ARC[name])]
        vals=mix_profile(curve,k)
        # The hips turn first, the sword finishes the stroke. The edge keeps
        # its authored contact frame, rather than retiming damage on a blend.
        send=sin(pi*k)**1.36
        hips=mix_profile(curve,clamp(k+.061*send))
        ribs=mix_profile(curve,clamp(k+.022*send))
        arm=mix_profile(curve,clamp(k-.014*send))
        follow=mix_profile(curve,clamp(k-.061*send))
        vals[1],vals[2],vals[10]=ribs[1],hips[2],ribs[10]
        vals[3:6]=arm[3:6]
        vals[9]=follow[9]
        power=sin(pi*k)**.75
    elif wind:
        end={'Wind':COIL,'WindHeavy':RAISE,'WindSpin':TURN}[name]
        name_target={"Wind":'Light1',"WindHeavy":'Heavy',"WindSpin":'Light3'}[name]
        lead=.257 if name_target=='Heavy' else .16
        if k>=.9999:return battle_pose(name_target,lead)
        vals=[mix(a,b,smooth(k*1.16)) for a,b in zip(READY,end)]
        preload=toe_sweep(k,.24,1.)
        vals[2]+=.161*preload
        vals[1]+=.094*preload
        vals[6]+=.134*sin(k*pi)
        vals[7]-=.14*preload
        power=smooth(k)
    elif name=='Parry':
        vals=mix_profile([(0.,*BRACE),(.34,-.355,.04,.43,1.302,.643,.836,.58,-.91,.53,.768,-.17),
                          (1.,*READY)],k)
        power=sin(k*pi)
    elif name=='Guard':
        vals=list(BRACE)
        vals[0]+=.062*breath
        vals[3]+=.034*sin(t-.71)
        vals[6]+=.05*sin(t-.81)
        vals[7]+=.058*breath
    elif dodge:
        power=sin(pi*k)**.85
        side=1. if dx>=0 else -1.
        low=(-.54*side+.41*dz,.546-.251*dz,.922,.23+.12*dx,.57,.42,-.226,-1.43+dx*.381,1.063,1.11,-.418*dx)
        vals=[mix(a,b,power) for a,b in zip(READY,low)]
        vals[0]+=.24*side*sin(t)
        vals[3]+=.176*sin(t-.32)
        vals[7]+=side*.51*sin(t)
        vals[8]-=.43*power*dz
    elif name=='Broken':
        collapse=(-.32,.71,.913,.595,.31,.326,-.315,-.68,.242,.57,.183)
        recoil=(-.56,-.31,.51,.634,.87,.42,.327,-1.287,.838,1.14,-.17)
        vals=mix_profile([(0.,*READY),(.104,*recoil),(.346,*collapse),(.72,*collapse),(1.,*collapse)],k)
        vals[1]+=.06*sin(t*1.73)
        vals[6]+=.051*sin(t*1.832)
    elif name=='Hurt':
        power=sin(pi*k)**.69
        vals=[mix(a,b,power) for a,b in zip(READY,(-.44,-.382,.57,-.45,.68,.557,-.123,-1.844,.73,.82,-.25))]
    else:
        vals=list(READY)
    twist,bow,knee,shoulder,spread,elbow,tilt,yaw,plane,left,roll=vals
    hip_turn=hips[0] if attack else twist
    rib_turn=ribs[0] if attack else twist
    if name=="Ready":
        twist+=.039*breath
        tilt+=.061*sin(t-.39)
        yaw+=.064*sin(t-.51)
        shoulder+=.041*sin(t-.42)
        left+=.053*sin(t-.65)
    slow=.44 if wind else .19 if attack else 1.
    # Pelvis height follows both knees, with a wider stance when weight shifts.
    advance=.118*power if attack else 0.
    rot={'Pelvis':Q(.026*power,hip_turn*.268,-roll*.16),
         'Spine':Q(-bow*.53,rib_turn*.29,roll*.31),
         'Chest':Q(-bow*.47+.023*breath*slow,twist*.442,roll*.69),
         'Neck':Q(bow*.27,-.16*twist,-.211*roll),
         'Head':Q(bow*.45+.024*breath*slow,-.62*twist,-.53*roll),
         'Cape':Q(.046-.146*power-.037*sin(t),-.28*twist,-.13*roll+.02*breath),
         'Tail':Q(-.112-.179*power-.065*sin(t-1),.158*sin(t-.3)-.29*twist,.091*breath),
         'Train':Q(-.167-.265*power,-.14*twist,.058*breath),
         'Jade':Q(-.126-.278*power+.094*breath,.223*twist,-.094*cos(t)),
         'Queue':Q(-.117-.246*power+.083*breath,-.127*twist,.081*cos(t)-.178*twist)}
    # The spin starts behind the normal attack plane and arrives just as the
    # circular burst is emitted, with no extra rotation while recovering.
    if name=='Ultimate':
        rot['Root']=Q(0,tau*smooth((k-.01)/.388),0)
    for j in range(6):
        rot['Silk'+str(j)]=Q(.088*sin(t-j*.91)-.067*power,
            .079*sin(t-j*.62)-.133*twist,.095*cos(t-j*.79)+.136*power)
    centre=stance(name,k,rot,knee,power,roll,advance)
    for s,side in [(1,'R'),(-1,'L')]:
        rot['Clavicle'+side]=Q(.037*breath,.109*power*s,.045*breath*slow*s)
    rot['UpperR']=Q(shoulder+.016*breath*slow,.013*power,spread)
    rot['ForeR']=Q(elbow,.164 if name=='Guard' else .017,0.)
    rot['HandR']=Q(-.066,.02,.017)
    counter=.431*toe_sweep(k,.0,.434) if attack else .0
    rot['UpperL']=Q(.52 if name=='Guard' else .166-.72*power+.081*breath*slow+counter,-.113-.16*twist,-left)
    rot['ForeL']=Q(1.18 if name=='Guard' else .844-.436*power+.22*counter,-.23-.083*sin(t),-.12*power)
    rot['HandL']=Q(-.189,0,.16)
    q=Q()
    for b in ['Pelvis','Spine','Chest','ClavicleR','UpperR','ForeR','HandR']:q=q@rot[b]
    rot['Grip']=q.inverted()@Q(tilt+.03*breath*slow,yaw,plane)
    if wind and k>.788:
        end_rot,end_p=battle_pose(name_target,lead)
        w=smooth((k-.788)/.212)
        for key in rot:rot[key]=rot[key].slerp(end_rot.get(key,Q()),w)
        centre=centre.lerp(V(end_p),w)
    return rot,centre

# Locomotion with a fixed look direction. The feet travel along the contact
# line, while the ribcage remains oriented toward the other participant.
STEPS={'Forward':(0,-1),'Back':(0,1),'Left':(-1,0),'Right':(1,0)}
STEP_CLIPS=[(prefix+step,20) for prefix in ('Step','Guard') for step in STEPS]


def stride_pose(name,k):
    braced=name.startswith('Guard')
    dx,dz=STEPS[name[5 if braced else 4:]]
    rot,_=battle_pose('Guard' if braced else 'Ready',k)
    t=k*tau
    r=1 if not braced else .828
    rot['Pelvis']=Q(.018,.063+.073*sin(t),.018*sin(t))
    rot['Chest']=rot['Chest']@Q(.013*cos(t*2),-.058*sin(t),-.037*dx)
    rot['Head']=rot['Head']@Q(-.018*cos(t*2),.061*dx,.028*dx)
    rot['Cape']=rot['Cape']@Q(-.089,.05*dx)
    rot['Tail']=rot['Tail']@Q(-.14,.172*dx,.063*dx)
    rot['Train']=rot['Train']@Q(-.088,.055*dx)
    rot['Queue']=rot['Queue']@Q(-.108,.09*dx)
    # Solve both chains from their ankle goals in the character frame.
    centre=V((.024*sin(t)-.031*dx, -.127-.042*braced+.024*cos(t*2-pi),.018*dz))
    ankle_targets=[]
    for sign,side in [(1,'R'),(-1,'L')]:
        phase=(k+(.5 if sign<0 else 0))%1.
        grounded=phase<.5
        travel=1.-4*phase if grounded else 2*smooth((phase-.5)*2)-1.
        swing=0. if grounded else sin((phase-.5)*tau)**1.35
        ankle=V((sign*(.211+.061*abs(dx))+r*.193*dx*travel+.032*swing*sign,
               .107+.117*r*swing,-.086*sign+r*.311*dz*travel+.033*swing))
        hip=rot['Pelvis']@V((sign*.103,.001,0))+V((0,.942,0))
        ankle_targets.append((sign,side,hip,ankle,swing))
    for s,side,hip,ankle,swing in ankle_targets:
        vec=ankle-hip-centre
        limit=sqrt(max(.01,.835**2-vec.x**2-vec.z**2))
        if vec.y < -limit:
            centre.y+=vec.y+limit
    for s,side,hip,ankle,swing in ankle_targets:
        thigh=V((.018*s,-.412,-.041))
        shin=V((.021*s,-.426,.041))
        vec=ankle-hip-centre
        n=vec.normalized()
        a=(thigh.length_squared-shin.length_squared+vec.length_squared)/(2*vec.length)
        pole=V((.158*s,0,-1.))
        pole=(pole-n*pole.dot(n)).normalized()
        knee=n*a+pole*sqrt(max(.0,thigh.length_squared-a*a))
        qa=thigh.rotation_difference(knee)
        qb=shin.rotation_difference(vec-knee)
        rot['Thigh'+side]=rot['Pelvis'].inverted()@qa
        rot['Shin'+side]=qa.inverted()@qb
        rot['Foot'+side]=qb.inverted()@Q(-.209*swing,-.141*s-.116*dx,.02*s*swing)
        spread=clamp(abs(knee.x)*2.82)
        rot['Flap'+side]=Q(max(.11,-knee.z*1.92),-.09*s-.15*dx,s*(.106+.407*spread))
        rot['Hem'+side]=Q(-.16*swing+.026*sin(t),.055*sin(t),.019*s)
    return rot,centre


def record_pose(rig,basis,name,rot,centre,frame):
    for side in ['L','R']:
        knee=rot['Thigh'+side]@V(((.018 if side=='R' else -.018),-.412,-.041))
        # A flexed hip lifts the front fold. Let the distal hem hang back down
        # instead of carrying the whole garment out as a rigid triangle.
        if name not in ('Glide','Fish','Idle'):
            rise=smooth((-knee.z-.11)/.32)
            rot['Hem'+side]=rot.get('Hem'+side,Q())@Q(-.418*rise)
    for b in rig.pose.bones:
        b.rotation_mode='QUATERNION'
        q=basis[b.name]
        value=q@rot.get(b.name,Q())@q.inverted()

        if frame>0 and value.dot(b.rotation_quaternion)<0:value.negate()
        b.rotation_quaternion=value
        b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
        if b.name=='Pelvis':
            b.location=q@V(centre)
            b.keyframe_insert(data_path='location',frame=frame,group=b.name)
