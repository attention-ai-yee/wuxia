"""Animation curves for the battle set in hero.py. Times are fractions of a
clip. The five columns of each moving curve are start, anticipation, contact,
follow-through and return. Contact frames also live in the gameplay tests.
"""
from studio import *
from portrait import mix_profile


def Q(x=0,y=0,z=0):
    return Quaternion((0,1,0),y)@Quaternion((1,0,0),x)@Quaternion((0,0,1),z)


BATTLE_CLIPS=[
    ('Ready',53),('Dodge',13),('Wind',18),('WindHeavy',24),('WindSpin',23),
    ('Light1',20),('Light2',20),('Light3',25),('Heavy',30),
    ('Pursuit',20),('Finisher',32),('Guard',32),('Parry',14),('Ultimate',40),
    ('Hurt',13),('Broken',26)]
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


def battle_pose(name,k):
    t=tau*k
    breath=sin(t)
    wind=name.startswith('Wind')
    attack=name in ARC
    quick=name in ('Pursuit','Light2')
    grave=name in ('Heavy','Finisher')
    middle=.51 if grave else .405
    power=0.
    if attack:
        times=[0.,.257 if grave else .16 if not quick else .115,middle,.683 if grave else .625,1.]
        vals=mix_profile([(ts,*row) for ts,row in zip(times,ARC[name])],k)
        power=sin(pi*k)**.75
    elif wind:
        end={'Wind':COIL,'WindHeavy':RAISE,'WindSpin':TURN}[name]
        vals=[mix(a,b,smooth(k*1.52)) for a,b in zip(READY,end)]
        power=smooth(k)
    elif name=='Parry':
        vals=mix_profile([(0.,*BRACE),(.34,-.355,.04,.43,1.302,.643,.836,.58,-.91,.53,.768,-.17),
                          (1.,*READY)],k)
        power=sin(k*pi)
    elif name=='Guard':
        vals=list(BRACE)
    elif name=='Dodge':
        vals=[-.31,.331,.48,.045,.597,.35,-.281,-1.36,1.0,1.04,.122]
        power=sin(pi*k)
        vals[0]+=.844*power
        vals[1]+=.292*power
        vals[2]+=.36*power
        vals[-1]-=.295*power
    elif name=='Broken':
        vals=[-.32,.621,.895,.725,.35,.21,-.377,-.71,.322,.623,.17]
        vals[1]+=.08*breath
    elif name=='Hurt':
        power=sin(pi*k)**.69
        vals=[mix(a,b,power) for a,b in zip(READY,(-.44,-.382,.57,-.45,.68,.557,-.123,-1.844,.73,.82,-.25))]
    else:
        vals=list(READY)
    twist,bow,knee,shoulder,spread,elbow,tilt,yaw,plane,left,roll=vals
    slow=.44 if wind else .19 if attack else 1.
    is_low=name in ('Broken','Dodge')
    recoil=sin(pi*k)**2 if name=='Hurt' else 0.
    # Pelvis height follows both knees, with a wider stance when weight shifts.
    wide=.186+.214*knee
    if name=='Dodge':
        wide+=.224*power
    h=.866*(cos(.62*knee)*cos(wide)-1)+.009*breath*slow
    lean=.427*power if attack else .027
    advance=.108*power if attack else 0.
    rot={'Pelvis':Q(0,twist*.234,-roll*.083),
         'Spine':Q(-bow*.53,twist*.272,roll*.26),
         'Chest':Q(-bow*.47+.023*breath*slow,twist*.494,roll*.72),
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
    for s,side in [(1,'R'),(-1,'L')]:
        bend=.547*knee+.02+(.126+lean*.491)*s
        ankle=-knee*1.166
        if name=='Dodge':
            bend+=.421*power*s
            ankle-=max(0.,s)*.43*power
        opening=s*(wide-.04)
        rot['Thigh'+side]=Q(bend,-s*.16,opening)
        rot['Shin'+side]=Q(ankle)
        rot['Foot'+side]=Q(-bend-ankle,0,-.68*opening)
        rot['Flap'+side]=Q(.933*max(.01,bend),-.08*s-.22*twist,s*wide)
        rot['Hem'+side]=Q(-.192*knee+.079*breath,.092*breath-.14*twist,.037*s)
        rot['Clavicle'+side]=Q(0,.067*power*s,.022*breath*slow*s)
    rot['UpperR']=Q(shoulder+.016*breath*slow,.013*power,spread)
    rot['ForeR']=Q(elbow,.164 if name=='Guard' else .017,0.)
    rot['HandR']=Q(-.066,.02,.017)
    rot['UpperL']=Q(.52 if name=='Guard' else .11-.726*power+.025*breath*slow,-.113,-left)
    rot['ForeL']=Q(1.18 if name=='Guard' else .799-.461*power,-.23,0)
    rot['HandL']=Q(-.189,0,.16)
    q=Q()
    for b in ['Pelvis','Spine','Chest','ClavicleR','UpperR','ForeR','HandR']:q=q@rot[b]
    rot['Grip']=q.inverted()@Q(tilt+.03*breath*slow,yaw,plane)
    return rot,(.04*roll,h,-advance+.065*recoil)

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
