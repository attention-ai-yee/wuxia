"""Grounded gait cycles for the roaming character, authored at 30 Hz."""
from studio import *
from portrait import mix_profile
from choreography import Q

# frames, travel per second, planted part of a stride, athletic effort
GAITS={'Walk':(24,2.18,.51,.13),'Sneak':(18,3.09,.467,.29),
       'Jog':(16,5.95,.292,.69),'Run':(14,10.64,.193,1.)}


def target_foot(phase,distance,plant,pace):
    extent=distance*plant*.5
    if phase < plant:
        u=phase/plant
        return mix(-extent,extent,u),.107+.018*(2*u-1)**4,.106-.239*u
    u=(phase-plant)/(1.-plant)
    # Tuck, pass the planted leg, extend, bring the heel back under the body.
    rows=[(.0,extent,.125,-.133),
          (.129,extent+.139*pace,.158+.162*pace,-.42-.548*pace),
          (.306,.291+.117*pace,.193+.326*pace,-.36-.612*pace),
          (.514,-.136,.173+.159*pace,-.096-.47*pace),
          (.743,-.382-.104*pace,.148+.119*pace,.082+.044*pace),
          (.897,-extent-.054*pace,.127+.063*pace,.144),
          (1.,-extent,.125,.106)]
    return mix_profile(rows,u)


def gait(name,k):
    frames,velocity,plant,effort=GAITS[name]
    crouch=name=='Sneak'
    t=tau*k
    stride=cos(t-plant*pi+.97)
    load=cos(2*t-2*plant*pi)
    bend=(.332 if crouch else .059)+effort*.304
    hip_y=(-.198 if crouch else -.094)-.031*load+.033*effort
    centre=V((.022*cos(t-.76),hip_y,.009*stride))
    roll=.052*sin(t-.43)
    rot={'Pelvis':Q(0,-.142*stride,roll*.59),
         'Spine':Q(-.48*bend,.123*stride,-roll*.69),
         'Chest':Q(-.52*bend,.197*stride,roll*.77),
         'Neck':Q(.251*bend,-.064*stride,0),
         'Head':Q(.601*bend,-.091*stride,-roll*.56),
         'Train':Q(-.23-.652*effort+.067*sin(t),-.15*stride,.064*cos(t)),
         'Cape':Q(.038-.11*effort-.042*sin(2*t),-.083*stride,-roll*.58),
         'Tail':Q(-.13-.28*effort-.052*cos(2*t-.84),.132*sin(t),roll*.74),
         'Queue':Q(-.079-.249*effort+.059*sin(t*2-.7),-.064*stride,.099*sin(t)),
         'Jade':Q(-.153-.31*effort+.147*sin(t),-.122,.131*cos(t))}
    for i in range(6):
        rot['Silk'+str(i)]=Q(.051*sin(t-i*.714),
            .069*sin(t-i*.61)-.068*effort,.054*cos(t-i*.681)+.05*effort)
    targets=[]
    for s,side in [(1,'R'),(-1,'L')]:
        z,y,pitch=target_foot((k+(.5 if s<0 else 0))%1.,frames/30.*velocity,plant,effort)
        hip=rot['Pelvis']@V((s*.103,.001,0))+V((0,.942,0))
        ankle=V(((.147-.061*effort)*s,y,z))
        targets.append((s,side,hip,ankle,pitch))
        vec=ankle-hip-centre
        limit=sqrt(max(.025,.837**2-vec.x**2-vec.z**2))
        if vec.y < -limit:
            centre.y+=vec.y+limit
    for s,side,hip,ankle,pitch in targets:
        vec=ankle-hip-centre
        thigh=V((.018*s,-.412,-.041))
        shin=V((.021*s,-.426,.041))
        n=vec.normalized()
        a=(thigh.length_squared-shin.length_squared+vec.length_squared)/(2*vec.length)
        preferred=V((.061*s,0,-1))
        pole=(preferred-n*preferred.dot(n)).normalized()
        knee=n*a+pole*sqrt(max(.0,thigh.length_squared-a*a))
        upper=thigh.rotation_difference(knee)
        lower=shin.rotation_difference(vec-knee)
        rot['Thigh'+side]=rot['Pelvis'].inverted()@upper
        rot['Shin'+side]=upper.inverted()@lower
        rot['Foot'+side]=lower.inverted()@Q(pitch,-s*.07,0)
        rot['Flap'+side]=Q(max(.04,-knee.z*1.92),-.096*s,.137*s)
        rot['Hem'+side]=Q(-.117*effort+.114*sin(t)*s,.084*stride,.031*s)
        # Shoulder swing opposes the leading knee. Keep the prop clear of the
        # gait while the off hand opens and closes the silhouette.
        arm=(.247+.487*effort)*cos(t-.32)*s
        rot['Clavicle'+side]=Q(0,-arm*.086,.019*arm)
        rot['Upper'+side]=Q(-.217-arm,0.,s*(.081+.064*effort))
        rot['Fore'+side]=Q((.49 if s>0 else .58)+.456*effort-.12*arm,0,.026*s)
        rot['Hand'+side]=Q(-.061,0,0)
    q=Q()
    for b in ['Pelvis','Spine','Chest','ClavicleR','UpperR','ForeR','HandR']:
        q=q@rot[b]
    rot['Grip']=q.inverted()@Q(-.336+.124*effort+.109*sin(t),-1.36-.848*effort-.124*stride,-.152)
    return rot,centre


def airborne(name,k):
    """Gather on ascent, open at the apex and reach before touch-down."""
    t=sin(pi*k)
    swing=sin(tau*k)
    spin=name=='DoubleJump'
    bend=.22+.168*t
    rot={'Root':Q(0,tau*smooth(k) if spin else 0,0),
        'Pelvis':Q(0,-.173*swing,.109*t),
        'Spine':Q(-.48*bend,.183*t,-.089*t),
        'Chest':Q(-.52*bend,.115*swing,.061*t),
        'Neck':Q(.15*bend,0,0),'Head':Q(.536*bend,-.157*t,-.13*t),
        'Cape':Q(-.23-.18*t,0,.087*t),'Tail':Q(-.33-.149*t,.228*swing),
        'Jade':Q(-.44*t,.13*swing),'Queue':Q(-.252*t,.189*swing),
        'Train':Q(-.562*t-.209,.076*swing,0)}
    for j in range(6):
        rot['Silk'+str(j)]=Q(-.058*t,.083*sin(tau*k-j*.9),.124*t)
    for side,s in [('R',1),('L',-1)]:
        lead=(s>0) != spin
        thigh=(.18 if lead else .033)+t*(1.11 if lead else -.243)+swing*.122
        knee=-.256-t*(1.29 if lead else .94)
        rot['Thigh'+side]=Q(thigh,-.06*s,s*(.195+.135*t))
        rot['Shin'+side]=Q(knee)
        rot['Foot'+side]=Q(-.63*(thigh+knee)-.737*t)
        rot['Flap'+side]=Q(max(.109,thigh*.826),0,s*.228)
        rot['Hem'+side]=Q(-.145+.179*swing,-.059*s)
        rot['Upper'+side]=Q(-.211+s*.416*swing,.128*t,s*(.253+.644*t))
        rot['Fore'+side]=Q(.297+.324*(1.-t))
    q=Q()
    for b in ['Pelvis','Spine','Chest','UpperR','ForeR']:q=q@rot[b]
    rot['Grip']=q.inverted()@Q(-.356+.211*t,-1.233-.744*t,-.281*t)
    return rot,(0,-.075+.124*t,0)
