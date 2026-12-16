"""Shen Xingzhou, original rigged character. Rebuild only in an art working copy."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
import tailor
import footwork
from travel import GAITS, gait, airborne
from choreography import battle_pose, BATTLE, BATTLE_CLIPS, stride_pose, STEP_CLIPS
coll=setup()
navy=material("InkSilk","182939",.62)
coat=material("Brocade","264155",.62,texture="damask.jpg")
crane=material("CraneEmbroidery","16303d",.68,texture="mantle.jpg")
piping=material("Piping","6b9893",.57)
ivory=material("Cotton","dbcca6",.82)
leather=material("Oxhide","4b261d",.61)
ebony=material("DyedLeather","181920",.45)
gold=material("GoldLeaf","e6ad56",.33,.61)
bright=material("BrightGold","fbda90",.28,.41)
bronze=material("Bronze","986534",.46,.48)
jade=material("HetianJade","3a9283",.26,.1)
satin=material("Satin","bb241e",.57,texture="redsilk.jpg")
scarlet=material("Cinnabar","c8241d",.52)
wine=material("DeepCrimson","802223",.51)
hair=material("Hair","171722",.69,texture="hairgrain.jpg")
shine=material("HairHighlight","34303b",.49)
skin=material("Skin","edb38a",.71)
rouge=material("SkinShadow","c38361",.72)
lips=material("LowerLip","bf6e59",.61)
dark=material("Lash","23171a",.69)
white=material("Eyes","fff2d5",.24)
iris=material("Iris","653d23",.28)
glint=material("Light","fffae9",.22,0,.8)
straw=material("BambooPlait","9b652f",.78,texture="rattan.jpg")
bamboo=material("Lacquer","70472d",.63)
steel=material("Silver","b1d1d8",.27,.79)
edge=material("BladeLight","d2ebed",.18,.48)
arm_data=bpy.data.armatures.new("ShenArmature")
rig=bpy.data.objects.new("ShenRig",arm_data);coll.objects.link(rig)
rig.show_in_front=True;arm_data.display_type='STICK'
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
def bone(name,parent,head,tail):
    b=arm_data.edit_bones.new(name)
    b.head=xyz(head);b.tail=xyz(tail)
    if parent:b.parent=arm_data.edit_bones[parent]
    return b
bone('Root',None,(0,0,0),(0,.18,0))
bone('Pelvis','Root',(0,.942,0),(0,1.076,0))
bone('Spine','Pelvis',(0,1.076,0),(0,1.25,0))
bone('Chest','Spine',(0,1.25,0),(0,1.48,0))
bone('Neck','Chest',(0,1.48,0),(0,1.572,0))
bone('Head','Neck',(0,1.572,0),(0,1.78,0))
for s,side in [(1,'R'),(-1,'L')]:
    bone('Clavicle'+side,'Chest',(0,1.43,0),(s*.214,1.436,0))
    bone('Upper'+side,'Clavicle'+side,(s*.214,1.436,0),(s*.306,1.125,.018))
    bone('Fore'+side,'Upper'+side,(s*.306,1.125,.018),(s*.365,.84,-.045))
    bone('Hand'+side,'Fore'+side,(s*.365,.84,-.045),(s*.378,.731,-.067))
    bone('Thigh'+side,'Pelvis',(s*.103,.943,0),(s*.121,.531,-.041))
    bone('Shin'+side,'Thigh'+side,(s*.121,.531,-.041),(s*.142,.105,0))
    bone('Foot'+side,'Shin'+side,(s*.142,.105,0),(s*.142,.044,-.169))
    bone('Flap'+side,'Pelvis',(s*.14,.95,-.16),(s*.21,.508,-.258))
    bone('Hem'+side,'Flap'+side,(s*.21,.508,-.258),(s*.225,.203,-.32))
bone('Train','Pelvis',(0,.948,.13),(0,.24,.45))
bone('Cape','Chest',(0,1.44,.147),(0,1.019,.224))
bone('Tail','Cape',(0,1.019,.224),(0,.55,.415))
for j in range(6):
    bone('Silk'+str(j),'Chest' if not j else 'Silk'+str(j-1),(.092+j*.106,1.46-j*.09,.178+j*.118),(.092+(j+1)*.106,1.46-(j+1)*.09,.178+(j+1)*.118))
bone('Queue','Head',(0,1.566,.17),(0,1.257,.275))
bone('Grip','HandR',(.377,.77,-.067),(.377,.77,-.253))
bone('BladeTip','Grip',(.377,.77,-1.278),(.377,.77,-1.326))
bone('Jade','Pelvis',(-.164,1.023,-.107),(-.18,.707,-.184))
bpy.ops.object.mode_set(mode='OBJECT')
def blend(a,b,t):
    t=clamp(t)
    return {a:1-t,b:t}
def robe_weight(u,v):
    return blend('Pelvis','Spine',smooth((v-.02)/.42)) if v<.5 else blend('Spine','Chest',smooth((v-.48)/.36))
def make_head():
    from portrait import sculpt, groom
    sculpt(rig)
    groom(rig)
    hat=Form('RainHat','Head')
    def straw_pt(u,v):
        r=.013+v*.411
        return r*sin(u*tau),1.893-.437*r+.015*sin(v*pi)-.07*r*cos(u*tau),r*cos(u*tau)
    hat.grid(straw,92,14,straw_pt,uv=lambda u,v:(u*2,v),flip=False)
    for i in range(19):
        v=.072+.926*i/18
        hat.line(bamboo if i%5 else bronze,[straw_pt(j/64,v) for j in range(65)],.0017 if i<17 else .005,4,caps=False)
    for i in range(44):
        hat.line(bamboo,[straw_pt(i/44,k/8) for k in range(1,9)],(.0013,.004),4)
    hat.profile(bamboo,[(1.852,.091,.091),(1.878,.063,.063),(1.895,.033,.033),(1.897,.002,.002)],44)
    hat.hoop(bronze,(0,1.881,0),.06,.004)
    for s in [-1,1]:
        hat.line(leather,[(s*.189,1.784,0),(s*.109,1.646,-.048),(s*.064,1.542,-.081),(0,1.517,-.09)],.0035)
    # Wrapped edge, split bamboo stays, crown and red cords.
    for j,v in enumerate([.902,.931,.984,.998]):
        hat.line([bronze,bamboo,gold,bamboo][j],[straw_pt(i/92,v) for i in range(93)],.0029 if j!=3 else .0057,6,caps=False)
    for i in range(32):
        a=i/32
        hat.line(wine,[V(straw_pt(a-.003,.927))+V((0,.003,0)),V(straw_pt(a,.997))+V((0,.005,0)),V(straw_pt(a+.003,.927))+V((0,.003,0))],.0026,4)
    hat.hoop(gold,(0,1.893,0),.041,.0039)
    hat.orb(jade,(0,1.899,0),(.023,.011,.023),12,5)
    for s in [-1,1]:
        for j in range(3):
            hat.orb(gold if j!=1 else jade,(s*(.108-j*.005),1.646-j*.012,-.05-j*.004),.006+j%2*.002,8,5)
    hat.make(rig)
make_head()

def coat_and_belt():
    tailor.doublet(rig)
    belt=Form('Waistband','Pelvis')
    belt.profile(satin,[(.956,.207,.158,0,0,.021),(.982,.203,.153,0,0,.02),(1.04,.186,.148,0,0,.025),(1.092,.191,.145,0,0,.032)],56,folds=8)
    belt.profile(leather,[(.946,.214,.17),(.986,.212,.162),(1.047,.202,.153),(1.064,.199,.156)])
    for j in range(3):
        belt.hoop(bronze,(0,.978+j*.039,0),1,.004,52,(.215-j*.006,.167-j*.004))
    for j in range(18):
        a=tau*j/18
        belt.block(bronze,(.207*sin(a),1.015,.164*cos(a)),(.043,.049,.009),(0,a,0))
        belt.orb(gold,(.214*sin(a),1.015,.169*cos(a)),.006,8,5)
    for s in [-1,1]:
        belt.hoop(gold,(0,1.015,s*.175),.047,.008,36,vertical=True)
        belt.orb(jade,(0,1.015,s*.177),(.036,.036,.017),18,9)
        for i in range(6):
            a=i*tau/6
            belt.orb(bright,(.022*sin(a),1.015+.022*cos(a),s*.191),(.004,.011,.004),8,6,rot=(0,0,-a))
    belt.make(rig)
    tr=Form('Pendant','Jade')
    tr.line(scarlet,[(-.173,1.036,-.097),(-.213,.912,-.119),(-.234,.889,-.16),(-.244,.841,-.172)],.0055)
    tr.hoop(jade,(-.244,.822,-.191),.035,.012,36,vertical=True)
    for j in range(11):
        a=j*tau/11
        tr.orb(bright if j%4==0 else gold,(-.244+.035*sin(a),.822+.035*cos(a),-.203),.00295,7,4)
    for j in [0,1]:
        tr.line(bronze,[(-.249+j*.006,.794,-.201),(-.253,.768,-.21)],.0024,5)
    tr.orb(gold,(-.253,.768,-.21),.014)
    for j in range(9):
        tr.line(wine if j%2 else scarlet,[(-.253,.76,-.21),(-.264+.015*sin(j*2),.635+.024*cos(j*3),-.256)],(.003,.005),5)
    tr.make(rig)
    tailor.sash_detail(rig)

coat_and_belt()

def skirts():
    p=Form('SplitRobe','Pelvis')
    for j in range(12):
        a=tau*j/12+.2618
        side='R' if sin(a)>0 else 'L'
        def skirt(u,v):
            t=a+(u-.5)*.57+.078*v*v
            r=.191+.163*v+.057*v*v+(.019*v+.004)*cos(t*19+2*v)
            h=.766+.094*cos(a)+.023*sin(3*a)-.016*cos(u*pi)
            return (r*sin(t),.977-v*h,r*.802*cos(t)+.085*v*v)
        def weights(u,v):
            if cos(a)>.02:
                return blend('Pelvis','Train',smooth(v*2.25))
            amt=smooth(v*7.85)*(.995 if cos(a)<-.4 else .912)
            lower=smooth((v-.48)/.34)
            return {'Pelvis':1-amt,'Flap'+side:amt*(1-lower),'Hem'+side:amt*lower}
        p.grid(coat if j%3 else navy,9,13,skirt,weights,uv=lambda u,v:((u+j%3)/3,1-v),flip=True)
        for y,m,r in [(.953,bronze,.003),(.997,gold,.004)]:
            p.line(m,[skirt(i/10,y) for i in range(11)],r,5,lambda u,v:weights(v,y))
    p.make(rig)
    cape=Form('Mantle','Cape')
    def drape(u,v):
        a=(u-.5)*2.41
        w=.287+.097*v+.069*v*v
        x=w*sin(a)+.075*v*v
        y=1.497-v*(.744+.183*cos(a)+.037*sin(7*u)+.025*cos(u*11))-.038*(1-cos(a))
        z=(.123+.245*v+.22*v*v)*cos(a)+.041+(.009+v*.027)*cos(u*44+v*1.97)
        return x,y,z
    def mantle(u,v):
        if v<.43:return blend('Chest','Cape',smooth(v/.44))
        return blend('Cape','Tail',smooth((v-.39)/.47))
    cape.grid(crane,68,39,drape,mantle,flip=True)
    for d,m,r in [(.011,bronze,.0038),(.995,gold,.0038)]:
        cape.line(m,[drape(j/60,d) for j in range(61)],r,5,lambda u,v:mantle(v,d))
    for i in [0,1]:
        cape.line(gold,[drape(i,j/27) for j in range(28)],.003,5,lambda u,v:mantle(i,v))
    for s in [0,1]:
        def edge_tassel(v):
            return mantle(s,v)
        for q in [.748,.883,.957]:
            v=V(drape(s,q))
            cape.orb(bronze,v,.009,8,5,edge_tassel(q))
            cape.orb(jade,v+V((0,0,.006)),.006,8,4,edge_tassel(q))
    cape.make(rig)
    ribbon=Form('Scarf','Silk0')
    for i in range(2):
        def strand(u,v):
            r=v*(1-i*.13)
            return (.092+.623*r+.082*sin(8*v)*v,.146e1-r*(.539+.24*i)+.061*sin(8.5*v)+(.5-u)*(.105-.036*i)*cos(v*6)-.067*v**10*abs(2*u-1),.178+r*.705+.104*v*sin(v*5)+(.5-u)*.103*sin(v*6))
        def weight(u,v):
            t=v*5;i=min(4,int(t))
            return blend('Silk'+str(i),'Silk'+str(i+1),t-i)
        ribbon.grid(satin,4,32,strand,weight)
        if not i:
            ribbon.line(gold,[strand(.03,j/31) for j in range(32)],.0017,4,lambda u,v:weight(0,v))
    ribbon.make(rig)
skirts()
def arms_and_legs():
    for s,side in [(1,'R'),(-1,'L')]:
        tailor.sleeve(rig,s,side)
        tailor.gauntlet(rig,s,side)
        A='Thigh'+side;B='Shin'+side;F='Foot'+side
        boot=Form('Leg'+side,A)
        def leg_weight(u,v):return blend(B,A,smooth((v-.046)/.328))
        boot.profile(navy,[(.424,.077,.076,-.016,.129*s),(.503,.08,.085,-.043,.122*s),(.568,.082,.085,-.034,.118*s),(.735,.082,.078,-.011,.109*s,.05),(.848,.076,.077,0,.102*s,.031),(.945,.062,.052,0,.096*s)],28,leg_weight,8)
        boot.profile(ebony,[(.05,.063,.088,-.007,.141*s),(.172,.061,.076,0,.149*s),(.32,.087,.091,-.012,.138*s),(.463,.083,.089,-.038,.127*s)],28,B)
        for j in range(6):
            boot.hoop(bronze if j==5 else leather,((.144-j*.003)*s,.191+j*.049,-.005-j*.006),1,.009,24,(.073+j*.003,.079+j*.003),B)
        tailor.shoes(boot,s,F)
        boot.make(rig)
arms_and_legs()

def sword():
    g=Form('Qingfeng','Grip')
    x=.377;y=.77;z=-.067
    def p(a,b,d):return (x+a,y+b,z-d)
    for s in [-1,1]:
        g.grid(steel if s>0 else edge,2,4,lambda u,v:p((u*2-1)*[.037,.033,.029,.021,0][round(v*4)],s*(.011 if u==.5 and v!=1 else .0004),[.123,.24,.928,1.067,1.21][round(v*4)]),sm=False)
        g.line(edge,[p(s*.034,0,.214),p(s*.021,0,1.066),p(0,0,1.21)],(.002,.0004),4)
        g.line(gold,[p(0,0,.126),p(s*.058,0,.113),p(s*.092,0,.144),p(s*.132,0,.147)],[.023,.016,.009,.004],10)
        g.orb(jade,p(s*.092,0,.139),(.019,.011,.016))
    g.line(ebony,[p(0,0,-.173),p(0,0,.12)],.019,18)
    for j in range(17):
        g.line(gold if j%4==0 else leather,[p(0,0,.111-j*.017),p(0,0,.104-j*.017)],.021,14)
    for d in [.148,-.17]:
        g.orb(bronze,p(0,0,d),(.044,.028,.052))
        g.orb(jade,p(0,0,d),(.023,.031,.031))
    g.line(scarlet,[p(0,0,-.188),p(.014,-.072,-.236),p(.021,-.122,-.26)],.005)
    g.orb(gold,p(.021,-.122,-.26),.013)
    for j in range(9):g.line(satin,[p(.021,-.133,-.26),p(.034+.019*cos(j),-.281+.019*sin(j),-.297)],(.004,.006),5)
    g.make(rig)
sword()

# Author the animation in the character's standing space. Convert each local
# delta into the axes of the matching edit bone, keeping the weighted bind pose.
axis=Quaternion((1,0,0),pi/2)
basis={b.name:b.matrix_local.to_quaternion().inverted()@axis for b in arm_data.bones}
def Q(x=0,y=0,z=0):
    return Quaternion((0,1,0),y)@Quaternion((1,0,0),x)@Quaternion((0,0,1),z)
def locomotion(name,k):
    run=1 if name=='Run' else .54 if name=='Walk' else .43 if name=='Sneak' else 0
    st=name=='Sneak'
    jump=name in ('Jump','DoubleJump','Glide')
    dive=name=='Glide'
    fly=name=='DoubleJump'
    fish=name=='Fish'
    t=tau*k
    breath=sin(t)
    fall=sin(k*pi) if name=='Land' else 0
    bend=(.174 if st else .024)+run*.215+.215*fall+(.29 if dive else 0)
    h=.003*breath-.028*run+.052*run*abs(cos(t))-.124*st-.17*fall
    if jump:h=.05
    rot={'Pelvis':Q(0,-.105*sin(t)*run,0),'Spine':Q(-bend*.52,0,-run*.033*cos(t)),
         'Chest':Q(-bend*.48+.009*breath,.074*sin(t)*run-.059,0),
         'Neck':Q(bend*.245,0,0),'Head':Q(bend*.31+.03*breath-.083*fish,-.033*breath,.021),
         'Train':Q(-.067-.688*run-.19*jump-.025*breath),
         'Cape':Q(.076-.105*run-.064*jump-.043*sin(t),0,.043*sin(t)),
         'Tail':Q(-.067-.088*run-.065*sin(t-1),.13*sin(t-.3),.034*breath),
         'Queue':Q(-.037-.37*run+.049*sin(t),0,.065*cos(t)),
         'Jade':Q(-.12-.33*run+.067*sin(t),-.17,.079*cos(t))}
    if fly:rot['Root']=Q(0,t,0)
    for j in range(6):
        rot['Silk'+str(j)]=Q(.077*sin(t-j*.91),.097*sin(t-j*.62)-.072*run,.105*cos(t-j*.79)+.087*run)
    for s,side in [(1,'R'),(-1,'L')]:
        stride=sin(t)*s
        thigh=.079+.074*s+run*stride*.72+.44*st+fall*.52
        knee=-.17-.89*st-.64*fall-run*max(0,cos(t)*s)*.98
        if jump:
            thigh=(.81 if s==1 else -.34)+.075*breath
            knee=-.91 if not dive else -.65
        rot['Thigh'+side]=Q(thigh,-s*.07,s*(.117))
        rot['Shin'+side]=Q(knee)
        rot['Foot'+side]=Q(-thigh-knee-.14*run if not jump else -.43)
        rot['Flap'+side]=Q(max(.03,thigh)*.89,-.03*s,s*(.085))
        rot['Hem'+side]=Q(.08*breath-.088*run,.037*breath,.03*s)
        rot['Clavicle'+side]=Q(0,0,s*(.009*breath))
        shoulder=-.127-.463*run*stride
        elbow=.28+.46*run
        lift=.028
        if name=='Idle':
            shoulder += -.091 if s>0 else -.201
            elbow += .067 if s>0 else .314
            lift += s*.011+.019*cos(t)
            rot['Pelvis']=Q(.013,-.063,.025+.006*breath)
            rot['Spine']=Q(-.017,.017,-.024)
            rot['Chest']=Q(-.025+.017*breath,-.137+.018*sin(t),.031)
            rot['Head']=Q(-.014+.018*breath,.161+.044*cos(t),-.054)
        if fish:
            shoulder=.55+.21*s;elbow=1.21-.13*s;lift=.046
        if dive:shoulder=-.28;elbow=.27;lift=1.11
        rot['Upper'+side]=Q(shoulder,0,lift*s)
        rot['Fore'+side]=Q(elbow,0,0)
        rot['Hand'+side]=Q(-.09,0,0)
        if s>0:
            q=Q()
            for b in ['Pelvis','Spine','Chest','ClavicleR','UpperR','ForeR']:q=q@rot[b]
            blade=Q(-.46+.046*breath,-1.32-.41*run,-.017)
            if dive:blade=Q(-.36,-1.67,.47)
            if fish:blade=Q(.46,.03,0)
            rot['Grip']=rot['HandR'].inverted()@q.inverted()@blade
    return rot,(-.023 if name=='Idle' else 0,h,0)


def keypose(name,k,frame):
    if name in GAITS:
        rot,centre=gait(name,k)
    elif name in ("Jump","DoubleJump"):
        rot,centre=airborne(name,k)
    elif name in BATTLE:
        rot,centre=battle_pose(name,k)
    elif name.startswith(('Guard','Step')):
        rot,centre=stride_pose(name,k)
    else:
        rot,centre=locomotion(name,k)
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
def actions():
    rig.animation_data_create()
    for name,n in [('Idle',84),('Jump',23),('DoubleJump',19),('Glide',36),('Land',8),('Fish',48)]+BATTLE_CLIPS+STEP_CLIPS+[(k,v[0]) for k,v in GAITS.items()]:
        action=bpy.data.actions.new(name);action.use_fake_user=True
        rig.animation_data.action=action
        for f in range(n+1):keypose(name,f/n,f)
    # All pose actions exist before helper translations are introduced.
    for action in list(bpy.data.actions):
        for b in rig.pose.bones:
            b.location=(0,0,0)
        rig.animation_data.action=action
        footwork.adjust(rig,action)
    for bone in rig.pose.bones:
        bone.location=(0,0,0)
    rig.animation_data.action=bpy.data.actions['Idle']
    bpy.context.scene.frame_start=0
    bpy.context.scene.frame_end=84
    bpy.context.scene.frame_set(0)
actions()
save('hero/shen_xingzhou.blend')
