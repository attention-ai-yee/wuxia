"""Original layered garments for Shen's armature. Coordinates are at bind pose."""
from studio import *
from portrait import mix_profile, pinched


def blend(a,b,t):
    t=clamp(t)
    return {a:1-t,b:t}


def cloth():
    global navy,coat,light,brass,bright,gold,hide,iron,sash,verm,black,jade,brogue,collar,lining,tan
    navy=material("InkSilk","182939",.72)
    coat=material("Brocade","264155",.68,texture='damask.jpg')
    light=material("Cotton","dbcca6",.82)
    brass=material("Bronze","986534",.48,.48)
    bright=material("BrightGold","e4bd77",.38,.44)
    gold=material("GoldLeaf","c6904d",.38,.51)
    hide=material("Oxhide","442322",.71)
    iron=material("Armor","1d2c3e",.39,.44,texture="patina.jpg")
    black=material("DyedLeather","171722",.61)
    sash=material("Satin","a91221",.66,texture="redsilk.jpg")
    verm=material("DeepCrimson","721924",.65)
    jade=material("HetianJade","39958a",.3,.16)
    brogue=material("Damascene","213244",.74,texture="placket.jpg")
    collar=material("GuardSilk","112430",.73)
    lining=material("Lining","e2d4b9",.86,texture='silkgrey.jpg')
    tan=material("Stitch","c68a51",.65)


def doublet(rig):
    cloth()
    f=Form('CrossCollar','Chest')
    skin=material("Skin","e2a579",.77)
    f.profile(skin,[(1.406,.085,.071),(1.496,.071,.077),(1.55,.062,.067),(1.611,.077,.076)],32,lambda u,v:blend('Chest','Neck',v))
    seam=[(.928,.181,.135,.005),(.976,.179,.131,0),(1.037,.168,.124,0),
          (1.089,.165,.123,0),(1.141,.177,.124,-.003),(1.213,.192,.133,-.003),
          (1.27,.205,.142,-.006),(1.343,.224,.152,-.007),(1.395,.24,.146,-.002),
          (1.435,.247,.135,0),(1.467,.208,.104,0),(1.497,.104,.081,0)]
    def we(y):
        return blend('Pelvis','Spine',smooth((y-.96)/.205)) if y < 1.19 else blend('Spine','Chest',smooth((y-1.19)/.184))
    def point(u,v):
        a=tau*u
        y=.928+.569*v
        w,d,z=mix_profile(seam,y)
        fold=.014*sin(a*9+y*11)*sin(v*pi)+.031*sin(a*4-y*46)*sin(v*pi)**3
        return (w*sin(a)*(1+fold),y,z+d*cos(a)*(1+fold))
    f.grid(brogue,52,29,point,lambda u,v:we(.928+.569*v),uv=lambda u,v:(u*2,v))
    # Jacquard lapels lie directly on the front of the doublet. One ends beneath
    # the crossing, the longer leaf wraps down to the opposite hip.
    def front(x,y,z_out=0.):
        w,d,z=mix_profile(seam,y)
        return x,y,z-d*sqrt(max(.04,1-(x/w)**2))-.009-z_out
    for long in [False,True]:
        sign=1 if long else -1
        def placket(u,v):
            progress=.231+(.769 if long else .249)*v
            x=sign*(.116-.275*progress+(u-.5)*.074)
            y=1.467-.371*progress-.014*cos(progress*pi*2)+.029*(.5-u)
            return front(x,y,(.021 if long else .004)+.006*sin(pi*u))
        def colw(u,v):
            return we(placket(u,v)[1])
        f.grid(collar,7,19,placket,colw,flip=not long)
        for u,m,r in [(.044,gold,.0025),(.181,lining,.0072),(.328,brass,.0019),(.895,gold,.00245)]:
            f.line(m,[placket(u,j/22) for j in range(23)],r,6,lambda a,v:colw(u,v))
        for j in range(8 if long else 4):
            q=(j+.54)/(8 if long else 4)
            f.line(brass,[placket(.48,q),placket(.62,q-.024),placket(.77,q),placket(.62,q+.024),placket(.48,q)],.00124,4,lambda a,v:colw(.61,q))
    for j in range(3):
        def tuck(k):
            x=mix(.144,.056-j*.026,k)
            y=1.109+.024*j+.035*k+.012*sin(k*pi)
            return front(x,y,.0015)
        f.line(navy,[tuck(i/12) for i in range(13)],(.0063,.0022),6,lambda u,v:we(tuck(v)[1]))
    for j in range(2):
        y=1.236-.048*j
        x=-.133-.018*j
        f.line(gold,[front(x+.036*i/8,y-.016*sin(pi*i/8),.006) for i in range(9)],.0027,6,we(y))
        f.orb(jade,front(x+.012,y-.007,.012),(.009,.01,.006),10,6,we(y))
    f.make(rig)

    # Cross-wrapped cloth collar, with actual hem folds and embroidered selvedge.
    f=Form("CollarScarf","Chest")
    # Underscarf closes the gaps between the offset wraps on the shoulder.
    f.profile(verm,[(1.363,.163,.162,-.005),(1.399,.183,.191,-.009),
         (1.462,.138,.156,-.006),(1.493,.118,.132,-.004),(1.524,.089,.091,-.004)],56)
    for j in range(3):
        def pt(u,v):
            a=u*tau
            t=v-.52
            height=1.378+.039*j+.078*v-.042*cos(a+pi)*(.64-.1*j)
            height+=.012*sin(2*a+j*.88)+.012*cos(3*a-j)+.005*sin(a-.333)*j+.012*sin(4.56*j+v)*cos(a+.32)
            r=.193-j*.034-.031*v+.016*sin(pi*v)+.008*sin(2*a+j)*cos(v*6)
            z=.196-.021*j-.022*v+.019*sin(pi*v)+.007*sin(3*a+j+v)
            gathers=.0049*sin(v*14.+3*sin(a*3.+j))*sin(v*pi)+.0036*cos(8*a+v*4)*sin(v*pi)
            return (r+gathers)*sin(a),height,(z+gathers)*cos(a)-.006
        f.grid(sash,84,13,pt,uv=lambda u,v:(.08+.84*v,2*u+.375*j))
        for v in [0,1]:
            f.line(verm if j!=1 else sash,[pt(i/56,v) for i in range(57)],.0035,5,caps=False)
        if j==0:
            for v in [.081,.139]:
                f.line(brass,[pt(i/84,v) for i in range(85)],.0013,4,caps=False)
        if j==2:
            # Rolled-over lip returns inward so the weave has a visibly thick edge.
            def turned(u,v):
                px,py,pz=pt(u,1.)
                return px*(1.-v*.347),py+.004*sin(pi*v)-.017*v,(pz+.006)*(1.-v*.37)-.006
            f.grid(verm,84,4,turned)
            f.line(gold,[pt(i/84,.973) for i in range(85)],.00135,4,caps=False)
    f.orb(sash,(.097,1.456,.153),(.056,.044,.046),20,9,rot=(.28,.4,.31))
    for s in [-1,1]:
        f.orb(brass,(s*.165,1.405,-.135),(.031,.031,.014),12,8,rot=(0,-s*.54,0))
        f.orb(jade,(s*.171,1.405,-.151),(.017,.019,.011),12,7,rot=(0,-s*.54,0))
        for j in range(2):
            pinched(f,gold,[(.164*s,1.404,-.151),(.165*s,1.365-j*.022,-.156),(.213*s,1.338-j*.026,-.169),(.276*s,1.381,-.139)],[.0035,.0032,.0024,.0031],5,5)
    f.make(rig)


def sleeve(rig,s,side):
    upper,fore,hand='Upper'+side,'Fore'+side,'Hand'+side
    f=Form('Sleeve'+side,upper)
    def sleeve_weight(u,v):
        return blend(fore,upper,smooth((v-.14)/.31)) if v<.62 else blend(upper,'Clavicle'+side,smooth((v-.78)/.38))
    def hanging(u,v):
        a=u*tau
        y=1.048+v*.445+.019*cos(a)*sin(.85*v*pi+.53)
        w,d,x=mix_profile([(1.02,.097,.099,.324),(1.08,.113,.127,.318),
             (1.135,.114,.127,.306),(1.184,.088,.102,.294),(1.242,.083,.098,.279),
             (1.314,.087,.111,.25),(1.42,.097,.107,.208),(1.458,.081,.094,.202),
             (1.501,.008,.024,.201)],y)
        fold=1+.04*sin(a*7+v*6)+.032*sin(a*3-v*16)+.044*sin(v*27+.7*cos(a*4))
        return s*x+w*sin(a)*fold,y,.012+d*cos(a)*fold
    f.grid(coat,38,21,hanging,sleeve_weight,uv=lambda u,v:(u,v))
    for v,m,r in [(.012,navy,.008),(.033,gold,.0025),(.091,brass,.0028)]:
        f.line(m,[hanging(i/38,v) for i in range(39)],r,5,lambda u,_:sleeve_weight(u,v))
    # Tapered, engraved forearm wraps, stitched diagonal trim and fastening.
    def cuff(u,v):
        a=u*tau+.29
        k=1+.027*cos(6*a)
        return (s*(.364-.049*v)+(.052+.028*v)*sin(a)*k,
            .815+.267*v+.014*cos(a)*sin(v*pi),-.042+.05*v+(.064+.034*v)*cos(a)*k)
    f.grid(black,30,8,cuff,fore)
    for j in range(4):
        def panel(u,v):
            a=2*pi*u
            v=.04+j*.208+v*.211+.085*abs(sin(a-.49))
            x,y,z=cuff(u,v)
            return x+sin(a+.29)*.008,y,z+cos(a+.29)*.008
        f.grid(iron if j%2 else hide,30,4,panel,fore)
        f.line(gold if j in (0,3) else brass,[panel(i/30,.11) for i in range(31)],.0032,5,fore)
    def face_plate(u,v):
        a=(u-.5)*1.95
        q=.25*s+a/tau-.046
        w=.098+.764*v+.119*cos(2.1*a)*(v-.54)
        x,y,z=cuff(q,w)
        return x+.015*s*cos(a),y,z-.015*s*sin(a)
    f.grid(iron,13,8,face_plate,fore)
    for v in [0.,1.]:
        f.line(brass,[face_plate(i/13,v) for i in range(14)],.004,5,fore)
    for u in [0.,1.]:
        f.line(gold,[face_plate(u,i/7) for i in range(8)],.0035,5,fore)
    for j in range(3):
        v=.19+.26*j
        f.line(gold,[face_plate(.5,v-.12),face_plate(.27,v),face_plate(.5,v+.12),face_plate(.73,v),face_plate(.5,v-.12)],.0033,5,fore)
        f.orb(jade if j==1 else brass,face_plate(.5,v),(.008,.015,.009),8,5,fore)
    f.make(rig)
    # Three feather-shaped overlapping plates arranged around the deltoid,
    # tapered sides keep the opening near the armpit free.
    f=Form('Epaulette'+side,upper)
    for j in range(3):
        def shell(u,v):
            a=(u-.5)*(3.96-.29*v)
            t=cos(a)
            w=.103+.008*j+.018*sin(pi*v)-(.016+.02*j)*v*v
            d=.127+.006*j+.012*sin(pi*v)-(.016+.031*j)*v*v
            x=.253-.017*j-.017*v+w*t
            y=1.265+.056*j+(.103+.016*j)*v-.031*t+.03*cos(2*a)*v+.026*abs(sin(a*2.5))*(1-v)
            z=d*sin(a)
            return s*x,y,z
        f.grid(iron,28,8,shell,flip=s==1)
        for h,r,m in [(0,.0052,brass),(.101,.0023,bright),(.924,.0031,brass)]:
            f.line(m,[shell(i/28,h) for i in range(29)],r,6)
        for u in [0,1]:
            f.line(brass,[shell(u,i/8) for i in range(9)],.0032,5)
        for i in range(1,10):
            f.orb(gold,shell(i/10,.202),.005,7,4)
    # The last plate curves back to the neckline.
    def crown(u,v):
        x,y,z=shell(u,1.)
        return mix(x,.167*s,v),mix(y,1.447,v)+.029*sin(v*pi),mix(z,z*.82,v)
    f.grid(iron,28,6,crown,flip=s==1)
    for j in range(3):
        f.line(gold,[shell(.5-.079*(j+1),.56),shell(.5,.31-j*.074),shell(.5+.079*(j+1),.56)],.0029,6)
    f.orb(brass,shell(.5,.53),(.012,.026,.022),12,6)
    center=V(shell(.5,.53))+V((s*.008,0,0))
    f.orb(jade,center,(.011,.018,.014),10,6)
    f.make(rig)

def gauntlet(rig,s,side):
    f=Form("Fist"+side,"Hand"+side)
    f.profile(black,[(.729,.023,.038,-.062,.374*s),(.752,.038,.055,-.064,.377*s),
        (.786,.045,.056,-.064,.378*s),(.817,.043,.049,-.049,.369*s),(.843,.039,.043,-.045,.365*s)],20)
    # Articulated seam around the knuckles and bent finger sections.
    for i in range(4):
        z=-.106+i*.025
        v=.009*(i/3)**2
        j=.005*sin(pi*i/3)
        pts=[(.401*s,.779+v,z),(.406*s,.76+v,z),(.394*s,.738+v,z),
             (.366*s,.731+v+j,z+.003),(.347*s,.747+v+j,z+.003),(.348*s,.769+v,z+.002)]
        pinched(f,hide if i%2==0 else black,pts,[.015,.014,.013,.013,.012,.011],7,2)
        f.line(tan,[(.411*s,.766+v,z-.009),(.418*s,.756+v,z),(.411*s,.758+v,z+.008)],.0015,4)
    pinched(f,hide,[(.349*s,.792,-.069),(.338*s,.79,-.093),(.348*s,.782,-.112),(.368*s,.774,-.122),(.379*s,.77,-.116)],[.023,.018,.017,.014,.009],8,3)
    f.orb(iron,(.418*s,.792,-.061),(.008,.026,.04),12,6)
    f.orb(brass,(.426*s,.792,-.061),(.004,.009,.011),8,6)
    f.make(rig)


def shoes(f,s,foot):
    x=.142*s
    # Rounded instep and raised toe, flat stacked sole, piped fabric quarters.
    def upper(u,v):
        a=tau*u
        w=.074*(1-.28*v**4)
        heel=.083-.014*v
        z=(.146+.014*sin(pi*v)-.091*v**3)*cos(a)+heel-.142+.079*v**2
        top=.038+.108*v+.014*v*cos(a)+.021*pow(max(0,-cos(a)),6)*(1-v)
        return x+w*sin(a),top,z
    f.grid(black,32,8,upper,foot)
    for k in (0.,.356,.892):
        f.line(brass if k==.356 else hide,[upper(i/32,k) for i in range(33)],.0024 if k==.356 else .005,5,foot)
    def sole(u,v):
        a=tau*u
        y=.006+.033*v+.021*max(0,-cos(a))**6
        return x+(.074+.004*sin(pi*v))*sin(a),y,(.148+.007*sin(pi*v))*cos(a)-.059
    f.grid(hide,32,3,sole,foot)
    f.orb(black,(x,.013,-.047),(.074,.013,.137),20,7,foot)
    for i in range(3):
        for j in [-1,1]:
            f.line(brass if i==0 else hide,[(x+.058*j,.099+.011*i,-.123+.023*i),(x,.113+i*.014,-.139+.023*i),(x-.059*j,.117+i*.011,-.114+.023*i)],.0035,5,foot)


def sash_detail(rig):
    """A folded front skirt panel, a hip satchel and a jade cloud clasp."""
    f=Form("TravelSash","Pelvis")
    for s,side in [(1,"R"),(-1,"L")]:
        def we(u,v):
            b=smooth(v*6.84)*.999
            k=smooth((v-.48)/.41)
            return {"Pelvis":1-b,"Flap"+side:b*(1-k),"Hem"+side:b*k}
        def hanging(u,v):
            x=s*(.003+.145*u+.077*v+.058*v*u)
            y=.964-v*(.541-.091*u+.062*sin(u*pi)+.061*(s>0))
            z=-.177-.093*v-.034*v*v+.069*u*u-.012*sin(pi*u)+.011*cos(9*u+v*4)*v
            return (x,y,z)
        f.grid(collar,12,17,hanging,we,flip=s<0)
        for u,m in [(.018,gold),(.067,brass),(.907,gold)]:
            f.line(m,[hanging(u,j/19) for j in range(20)],.0023,5,lambda a,v:we(u,v))
        for v in [.919,.963,.998]:
            f.line(brass if v<.94 else gold,[hanging(i/16,v) for i in range(17)],.0027,5,lambda a,u:we(u,v))
        def embroidery(u,v):
            x,y,z=hanging(u,v)
            return (x,y,z-.0048)
        for j in range(3):
            v=.58+.112*j
            pts=[(.179,v+.047),(.227,v-.004),(.374,v-.028),(.514,v),
                 (.48,v+.022),(.37,v+.018),(.32,v+.009)]
            for k in range(2):
                shape=[(u,t) if k==0 else (.813-u*.66,t-.079) for u,t in pts]
                f.line(gold if k==0 else brass,[embroidery(u,t) for u,t in shape],(.00235,.00142),5,
                    lambda a,b:we(*shape[round(b*(len(shape)-1))]))
    # Two draped cord loops along the left hip.
    for i in range(2):
        points=[]
        for j in range(29):
            k=j/28
            points.append((.097+.159*k,.995-.17*sin(pi*k)-.049*i*sin(pi*k),
                           -.165+.164*k**3-.062*sin(k*pi)))
        f.line(brass if i==0 else verm,points,.0043,6)
        for j in range(1,7):
            f.orb(gold if j%3 else jade,points[j*4],.0074,7,5)
    # A weathered leather packet and stamped clasp at the hip.
    f.profile(hide,[(.812,.014,.024,.026,.235),(.832,.048,.084,.027,.239),
        (.906,.051,.092,.024,.234),(.968,.037,.088,.022,.222),(.997,.009,.074,.015,.213)],26)
    def flap(u,v):
        return .224+.059*sin(pi*(v*.71+.069))+.005*cos(u*7),1.003-.127*v+.021*v*cos(u*tau),.025+.185*(u-.5)
    f.grid(black,16,7,flap,flip=True)
    for v in [.912,.998]:
        f.line(brass,[flap(i/20,v) for i in range(21)],.0025,5)
    f.orb(brass,(.293,.914,.026),(.008,.02,.022),12,6)
    f.orb(jade,(.3,.914,.026),(.007,.014,.014),10,6)
    # Braided, two-tone loops tighten around the centre stone.
    for k in range(2):
        def knot(a):
            x=.063*sin(a)
            y=.038*sin(2*a+.17*k)
            return x,1.012+y,-.192+.003*cos(5*a+k*pi)
        f.line(brass if k else bright,[knot(j*tau/55) for j in range(56)],.0021,5,caps=False)
    f.make(rig)
