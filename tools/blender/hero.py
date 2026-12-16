"""Shen Xingzhou, original rigged character. Rebuild only in an art working copy."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
coll=setup()
navy=material("InkSilk","182939",.62)
coat=material("Brocade","264155",.62,texture="robe.jpg")
crane=material("CraneEmbroidery","16303d",.68,texture="crane.jpg")
piping=material("Piping","6b9893",.57)
ivory=material("Cotton","dbcca6",.82)
leather=material("Oxhide","4b261d",.61)
ebony=material("DyedLeather","181920",.45)
gold=material("GoldLeaf","e6ad56",.33,.61)
bright=material("BrightGold","fbda90",.28,.41)
bronze=material("Bronze","986534",.46,.48)
jade=material("HetianJade","3a9283",.26,.1)
satin=material("Satin","bb241e",.57,texture="satin.jpg")
scarlet=material("Cinnabar","c8241d",.52)
wine=material("DeepCrimson","802223",.51)
hair=material("Hair","171722",.43)
shine=material("HairHighlight","34303b",.49)
skin=material("Skin","edb38a",.71)
rouge=material("SkinShadow","c38361",.72)
lips=material("LowerLip","bf6e59",.61)
dark=material("Lash","23171a",.69)
white=material("Eyes","fff2d5",.24)
iris=material("Iris","653d23",.28)
glint=material("Light","fffae9",.22,0,.8)
straw=material("BambooPlait","9b652f",.78,texture="straw.jpg")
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
    bone('Silk'+str(j),'Chest' if not j else 'Silk'+str(j-1),(.08+j*.152,1.505-j*.058,.154+j*.105),(.08+(j+1)*.152,1.505-(j+1)*.058,.154+(j+1)*.105))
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
    face=Form('Face','Head')
    # Individual cross sections guide the lower jaw, cheekbones, eyes and temples.
    rows=[(1.533,.012,.028,-.072),(1.54,.032,.05,-.058),(1.552,.053,.075,-.038),(1.563,.064,.087,-.028),(1.58,.077,.098,-.019),(1.603,.089,.108,-.011),(1.619,.094,.115,-.006),(1.637,.096,.12,-.001),(1.648,.097,.121,.001),(1.659,.097,.124,.002),(1.671,.099,.126,.003),(1.69,.102,.124,.004),(1.721,.104,.122,.009),(1.746,.097,.109,.01),(1.766,.081,.091,.01),(1.781,.057,.068,.011),(1.795,.033,.034,.012),(1.797,.002,.002,.014)]
    def layer(u,v):
        y,w,d,z=rows[round(v*(len(rows)-1))];a=tau*u
        x=sin(a)*w
        if cos(a)<0:
            q=abs(x)
            cheek=.006*exp(-((q-.054)/.035)**2-((y-1.623)/.023)**2)
            brow=.006*exp(-((q-.04)/.038)**2-((y-1.668)/.012)**2)
            bridge=.016*exp(-(q/.013)**2-((y-1.622)/.037)**2)
            z-=(cheek+brow+bridge)*(-cos(a))
        return x,y,z+cos(a)*d
    face.grid(skin,64,len(rows)-1,layer,uv=lambda u,v:(u,v))
    face.profile(skin,[(1.591,.006,.005,-.12),(1.598,.012,.009,-.127),(1.604,.014,.012,-.135),(1.61,.012,.011,-.135),(1.625,.009,.008,-.131),(1.652,.008,.006,-.118)],24)
    face.orb(lips,(0,1.575,-.115),(.019,.0042,.004),24,8)
    for s in [-1,1]:
        face.orb(skin,(s*.098,1.619,-.003),(.018,.032,.022),16,12)
        face.orb(rouge,(s*.106,1.622,-.018),(.008,.017,.009),10,8)
        face.orb(skin,(.011*s,1.6,-.128),(.008,.006,.008))
        face.orb(rouge,(.009*s,1.598,-.134),(.004,.0016,.0026))
        face.line(dark,[(0,1.5778,-.1191),(.009*s,1.5786,-.1186),(.023*s,1.578,-.114)],(.001,.0003),7)
        def eye(x,y=0,d=0):
            return (s*x,1.642+y+(x-.04)*.112,-.122+.71*x*x/.095-d)
        face.grid(white,20,5,lambda u,v:eye(.017+.052*u,(v-.41)*.015*sin(pi*u)**.71,.0026+.001*sin(pi*u)),flip=s==1)
        face.orb(iris,eye(.041,0,.005),(.008,.0077,.0026),21,10,rot=(0,-s*.515,.09*s))
        face.orb(dark,eye(.041,.001,.006),(.0053,.006,.0024),16,9,rot=(0,-s*.51,0))
        face.orb(glint,eye(.038,.004,.0082),.00187,10,6)
        face.line(dark,[eye(.017+.057*j/20,.009*sin(pi*j/21)**.7,.004) for j in range(21)],[.0009+.00175*sin(pi*j/20)**.6 for j in range(21)])
        face.line(rouge,[eye(.024+.043*j/13,-.005*sin(pi*j/13)-.002,.0031) for j in range(14)],.00082,5)
        face.line(hair,[(s*.014,1.661,-.127),(s*.027,1.666,-.124),(s*.046,1.674,-.114),(s*.064,1.678,-.101),(s*.082,1.676,-.081)],[.003,.0056,.005,.0037,.0008])
    face.make(rig)
    h=Form('Hair','Head')
    def scalp(u,v):
        a=u*tau; b=mix(-.33-.71*cos(a)+.046*sin(5*a),1.57,v)
        return .114*cos(b)*sin(a),1.68+.141*sin(b),.017+.152*cos(b)*cos(a)
    h.grid(hair,56,19,scalp)
    for i in range(32):
        pts=[scalp(i/32+.03*(j/11),.88*j/11) for j in range(12)]
        h.line(shine if i%4==0 else hair,pts,(.0024,.0005),4)
    for s in [-1,1]:
        for j in range(6):
            h.line(hair if j%2 else shine,[(.036*s,1.772,-.095),(.072*s,1.72,-.098+j*.004),(.091*s,1.668,-.071+j*.004),(.095*s,1.574,-.055+j*.004),((.082+j*.003)*s,1.485-j*.013,-.083+j*.007)],[.012,.011,.006,.0032,.00023],6)
        for j in range(8):
            x=(.014+.01*j)*s
            h.line(shine if j%5==0 else hair,[(x*.47,1.76,.102),(x,1.659,.142-j*.003),(x*.9,1.55,.144-j*.004),(x*.78,1.446,.212),(x*.91,1.307+.045*sin(j*3.1),.249)],[.021,.017,.012,.009,.00056],7)
    h.make(rig)
    bun=Form('Topknot','Head')
    bun.orb(hair,(0,1.818,.068),(.068,.08,.067),24,14)
    bun.line(gold,[(0,1.817,.068),(0,1.839,.068)],.07,24)
    bun.line(bright,[(-.136,1.869,.063),(.129,1.826,.066)],(.006,.004))
    bun.orb(jade,(-.137,1.869,.063),.011)
    bun.make(rig)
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
    hat.make(rig)
make_head()

def coat_and_belt():
    t=Form('CrossCollar','Chest')
    t.profile(skin,[(1.445,.082,.073),(1.556,.062,.065),(1.613,.072,.079)],30,lambda u,v:blend('Chest','Neck',v))
    t.profile(coat,[(.936,.194,.141,0,0,.048),(1.016,.17,.123),(1.1,.155,.118,0,0,.044),(1.147,.175,.124,0,0,.035),(1.241,.198,.133,0,0,.038),(1.317,.219,.15,-.01,0,.027),(1.387,.243,.146,0,0,.02),(1.434,.253,.134),(1.469,.213,.119),(1.495,.108,.09)],64,robe_weight,10)
    for s in [-1,1]:
        def collar(u,v):
            x=s*(.089-.27*v+(u-.5)*.059)
            y=1.447-.34*v+.038*u+s*.034*v
            return (x,y,-.103-.068*sin(v*pi)-.019*v+.012*u-.006*s)
        t.grid(navy,5,17,collar,flip=s<0)
        for u,m,r in [(.015,bronze,.002),(.78,ivory,.006),(.932,gold,.0026)]:
            t.line(m,[collar(u,j/23) for j in range(24)],r)
        for j in range(2):
            t.line(navy,[(.159*s,1.105+.022*j,-.011),(.077*s,1.112+.023*j,-.128),(-.032*s,1.198+.034*j,-.152)],(.0083,.0018),6,'Spine')
    t.make(rig)
    belt=Form('Waistband','Pelvis')
    belt.profile(satin,[(.936,.212,.165,0,0,.037),(.976,.204,.153,0,0,.025),(1.04,.186,.148,0,0,.025),(1.092,.191,.145,0,0,.032)],56,folds=8)
    belt.profile(leather,[(.965,.213,.166),(.986,.212,.162),(1.047,.202,.153),(1.064,.199,.156)])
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
    tr.orb(gold,(-.253,.768,-.21),.014)
    for j in range(9):
        tr.line(wine if j%2 else scarlet,[(-.253,.76,-.21),(-.264+.015*sin(j*2),.635+.024*cos(j*3),-.256)],(.003,.005),5)
    tr.make(rig)
    scarf=Form('CollarScarf','Chest')
    for j in range(6):
        scarf.orb(scarlet if j%3 else wine,(0,1.443+j*.017,-.006),(.164-j*.012,.046,.156-j*.008),24,8,rot=(.073*cos(j),0,.164*sin(j)))
    scarf.orb(satin,(.083,1.476,.159),(.059,.045,.056))
    scarf.make(rig)
coat_and_belt()

def skirts():
    p=Form('SplitRobe','Pelvis')
    for j in range(12):
        a=tau*j/12+.2618
        side='R' if sin(a)>0 else 'L'
        def skirt(u,v):
            t=a+(u-.5)*.57+.078*v*v
            r=.208+.188*v+.062*v*v+(.026*v+.008)*cos(t*19+2*v)
            h=.766+.094*cos(a)+.023*sin(3*a)-.016*cos(u*pi)
            return (r*sin(t),.962-v*h,r*.84*cos(t)+.085*v*v)
        def weights(u,v):
            if cos(a)>.02:
                return blend('Pelvis','Train',smooth(v*2.25))
            amt=clamp(v*2.65)*(.92 if cos(a)<-.4 else .69)
            lower=smooth((v-.48)/.34)
            return {'Pelvis':1-amt,'Flap'+side:amt*(1-lower),'Hem'+side:amt*lower}
        p.grid(coat if j%3 else navy,9,13,skirt,weights,uv=lambda u,v:((u+j%3)/3,1-v),flip=True)
        for y,m,r in [(.953,bronze,.003),(.997,gold,.004)]:
            p.line(m,[skirt(i/10,y) for i in range(11)],r,5,lambda u,v:weights(v,y))
    p.make(rig)
    cape=Form('Mantle','Cape')
    def drape(u,v):
        a=(u-.5)*2.41
        w=.322+.121*v+.081*v*v
        x=w*sin(a)+.075*v*v
        y=1.497-v*(.763+.191*cos(a)+.037*sin(7*u)+.025*cos(u*11))-.038*(1-cos(a))
        z=(.123+.245*v+.22*v*v)*cos(a)+.041+(.014+v*.033)*cos(u*44+v*1.97)
        return x,y,z
    def mantle(u,v):
        if v<.43:return blend('Chest','Cape',smooth(v/.44))
        return blend('Cape','Tail',smooth((v-.39)/.47))
    cape.grid(crane,52,26,drape,mantle,flip=True)
    for d,m,r in [(.011,bronze,.0038),(.995,gold,.0038)]:
        cape.line(m,[drape(j/60,d) for j in range(61)],r,5,lambda u,v:mantle(v,d))
    for i in [0,1]:
        cape.line(gold,[drape(i,j/27) for j in range(28)],.003,5,lambda u,v:mantle(i,v))
    cape.make(rig)
    ribbon=Form('Scarf','Silk0')
    for i in range(2):
        def strand(u,v):
            r=v*(1-i*.13)
            return (.086+.917*r+.062*sin(8*v)*v,.149e1-r*(.274+.24*i)+.049*sin(9*v)+(.5-u)*(.108-.036*i)*cos(v*6)-.049*v**10*abs(2*u-1),.178+r*.688+.119*v*sin(v*5)+(.5-u)*.108*sin(v*6))
        def weight(u,v):
            t=v*5;i=min(4,int(t))
            return blend('Silk'+str(i),'Silk'+str(i+1),t-i)
        ribbon.grid(satin,4,32,strand,weight)
        if not i:
            ribbon.line(gold,[strand(.03,j/31) for j in range(32)],.0017,4,weight)
    ribbon.make(rig)
skirts()
def arms_and_legs():
    for s,side in [(1,'R'),(-1,'L')]:
        U='Upper'+side;L='Fore'+side;H='Hand'+side
        sleeve=Form('Sleeve'+side,U)
        def skinning(u,v):
            return blend(L,U,smooth((v-.057)/.356)) if v<.6 else blend(U,'Clavicle'+side,smooth((v-.61)/.57))
        sleeve.profile(coat,[(1.024,.101,.122,0,.319*s,.04),(1.096,.108,.136,.006,.31*s,.043),(1.15,.086,.116,.015,.302*s,.071),(1.193,.092,.102,.014,.289*s,.084),(1.286,.089,.111,.007,.265*s,.028),(1.339,.094,.113,0,.24*s,.09),(1.411,.112,.128,0,.21*s,.038),(1.459,.098,.106,0,.21*s),(1.489,.043,.057,0,.207*s),(1.49,.001,.001,0,.202*s)],36,skinning,7)
        for j in range(3):
            y=1.366+j*.039
            x=s*(.251-j*.01)
            sleeve.profile(navy if j!=1 else leather,[(y-.072,.119,.143,0,x),(y-.048,.118,.142,0,x),(y+.004,.113,.127,0,x),(y+.03,.087,.112,0,x),(y+.061,.029,.062,0,x),(y+.064,.001,.001,0,x)],32)
            sleeve.hoop(gold,(x,y-.071,0),1,.0045,32,(.12,.144))
            for k in range(8):
                a=k*pi/7
                sleeve.orb(bronze,(x+s*.12*sin(a),y-.049,.143*cos(a)),.0066,7,5)
        sleeve.profile(ebony,[(.804,.053,.067,-.047,.366*s),(.917,.065,.072,-.024,.351*s),(.991,.082,.087,-.012,.33*s),(1.075,.081,.093,.01,.319*s)],32,L)
        for i in range(8):
            y=.829+i*.029;x=s*(.367-i*.006)
            sleeve.hoop(gold if i in (0,6) else leather,(x,y,-.039+i*.007),1,.008,24,(.056+i*.0039,.071+i*.0028),L)
        sleeve.make(rig)
        hand=Form('Fist'+side,H)
        hand.orb(ebony,(s*.374,.79,-.064),(.047,.071,.048),18,12)
        for j in range(4):
            hand.orb(leather,(s*.363,.752,-.106+j*.026),(.038,.033,.016),12,8)
        hand.orb(leather,(s*.343,.783,-.101),(.021,.035,.022),14,8,rot=(.32,0,-.3*s))
        hand.make(rig)
        A='Thigh'+side;B='Shin'+side;F='Foot'+side
        boot=Form('Leg'+side,A)
        def leg_weight(u,v):return blend(B,A,smooth((v-.046)/.328))
        boot.profile(navy,[(.424,.077,.076,-.016,.129*s),(.503,.089,.099,-.043,.122*s),(.568,.103,.1,-.034,.118*s),(.735,.095,.109,-.011,.109*s,.06),(.848,.11,.106,0,.102*s,.033),(.945,.092,.098,0,.096*s)],28,leg_weight,8)
        boot.profile(ebony,[(.05,.063,.088,-.007,.141*s),(.172,.061,.076,0,.149*s),(.32,.087,.091,-.012,.138*s),(.463,.083,.089,-.038,.127*s)],28,B)
        for j in range(6):
            boot.hoop(bronze if j==5 else leather,((.144-j*.003)*s,.191+j*.049,-.005-j*.006),1,.009,24,(.073+j*.003,.079+j*.003),B)
        boot.orb(ebony,(.142*s,.072,-.052),(.075,.079,.149),20,12,F)
        boot.profile(leather,[(.006,.073,.146,-.064,.142*s),(.024,.08,.159,-.065,.142*s),(.041,.074,.147,-.061,.142*s)],28,F)
        boot.orb(ebony,(.142*s,.032,-.061),(.076,.031,.15),16,7,F)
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
def keypose(name,k,frame):
    run=1 if name=='Run' else .54 if name=='Walk' else .43 if name=='Sneak' else 0
    idle=name=='Idle'
    st=name=='Sneak'
    jump=name in ('Jump','DoubleJump','Glide')
    dive=name=='Glide'
    fly=name=='DoubleJump'
    hit=name=='Hurt'
    roll=name=='Dodge'
    guard=name in ('Guard','Parry')
    fish=name=='Fish'
    heavy=name=='Heavy'
    ult=name=='Ultimate'
    atk=name.startswith('Light') or heavy or ult
    sign=-1 if name=='Light2' else 1
    wind=name=='Wind'
    t=tau*k
    # align the world-space sword pass with the damage time
    mid=.51 if heavy else .405
    env=sin(pi*k)**.65 if atk else smooth(k) if wind else 0
    swing=(2*smooth((k-mid+.21)/.42)-1)*sign
    if name=='Light3':swing=2*smooth((k-mid+.17)/.34)-1
    breath=sin(t)
    fall=sin(k*pi) if name=='Land' else 0
    bend=(.174 if st else .024)+run*.215+(.55 if roll else 0)+.215*fall+.12*env+(.29 if dive else 0)
    twist=(-.956*swing if atk else -.88)*env if not guard else -.39
    h= .003*breath-.028*run+.052*run*abs(cos(t))-.124*st-.09*env-.146*roll-.05*guard-.17*fall
    if jump:h=.05
    rot={'Pelvis':Q(0,twist*.39-.105*sin(t)*run,0),'Spine':Q(-bend*.52,twist*.22,-run*.033*cos(t)),
         'Chest':Q(-bend*.48+.29*hit+.009*breath,twist*.39+.074*sin(t)*run-.059,.038*env),
         'Neck':Q(bend*.245,0,0),'Head':Q(bend*.31+.03*breath-.083*fish,-.58*twist-.033*breath,.021),
         'Train':Q(-.067-.688*run-.19*jump-.17*roll-.025*breath),
         'Cape':Q(.076-.105*run-.064*jump-.043*sin(t),-.12*twist,.043*sin(t)),
         'Tail':Q(-.067-.088*run-.065*sin(t-1),.13*sin(t-.3),.034*breath),
         'Jade':Q(-.12-.33*run+.067*sin(t),-.17,.079*cos(t))}
    if fly:rot['Root']=Q(0,t,0)
    if ult:rot['Root']=Q(0,-tau*smooth(k),0)
    for j in range(6):
        rot['Silk'+str(j)]=Q(.077*sin(t-j*.91),.097*sin(t-j*.62)-.072*run,.105*cos(t-j*.79)+.087*run)
    for s,side in [(1,'R'),(-1,'L')]:
        stride=sin(t)*s
        thigh=.079+.074*s+run*stride*.72+.44*st+fall*.52+.39*roll+.15*env*s
        knee=-.17-.89*st-.64*fall-.68*roll-run*max(0,cos(t)*s)*.98
        if jump:
            thigh=(.81 if s==1 else -.34)+.075*breath
            knee=-.91 if not dive else -.65
        rot['Thigh'+side]=Q(thigh,-s*.07,s*(.117+.21*env+.12*guard))
        rot['Shin'+side]=Q(knee)
        rot['Foot'+side]=Q(-thigh-knee-.14*run if not jump else -.43)
        rot['Flap'+side]=Q(max(.03,thigh)*.89,-.03*s,s*(.085+.136*env))
        rot['Hem'+side]=Q(.08*breath-.088*run,.037*breath,.03*s)
        rot['Clavicle'+side]=Q(0,0,s*(.009*breath))
        shoulder=-.143-.36*run*stride
        elbow=.28+.46*run
        lift=.046
        if s>0:
            shoulder+=1.34*env;elbow+=.19*env;lift+=.38*env
            if heavy:shoulder+=.48*env*(1-swing)
        else:
            shoulder-=.63*env;lift+=.87*env
        if guard or fish:
            shoulder=.55+.21*s;elbow=1.21-.13*s;lift=.046
        if dive:shoulder=-.28;elbow=.27;lift=1.11
        if hit:shoulder=-.29;elbow=.47;lift=.47
        rot['Upper'+side]=Q(shoulder,0,lift*s)
        rot['Fore'+side]=Q(elbow,.17*s if guard else 0,0)
        rot['Hand'+side]=Q(-.09,0,0)
        if s>0:
            q=Q()
            for b in ['Pelvis','Spine','Chest','ClavicleR','UpperR','ForeR']:q=q@rot[b]
            blade=Q(-.46+.046*breath,-1.32-.41*run,-.017)
            if atk or wind:
                goal=Q((-.93*swing if heavy else -.24*swing)+.05,.89*swing if atk else -.83,1.03*env)
                blade=blade.slerp(goal,env)
            if guard:blade=Q(.67,1.16,.8)
            if dive:blade=Q(-.36,-1.67,.47)
            if fish:blade=Q(.46,.03,0)
            rot['Grip']=rot['HandR'].inverted()@q.inverted()@blade
    for b in rig.pose.bones:
        b.rotation_mode='QUATERNION'
        q=basis[b.name]
        value=q@rot.get(b.name,Q())@q.inverted()
        
        if frame>1 and value.dot(b.rotation_quaternion)<0:value.negate()
        b.rotation_quaternion=value
        b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
        if b.name=='Pelvis':
            b.location=q@V((0,h,0))
            b.keyframe_insert(data_path='location',frame=frame,group=b.name)
def actions():
    rig.animation_data_create()
    for name,n in [('Idle',84),('Walk',26),('Run',16),('Sneak',32),('Jump',23),('DoubleJump',19),('Glide',36),('Land',8),('Dodge',10),('Wind',17),('Light1',14),('Light2',15),('Light3',19),('Heavy',23),('Guard',22),('Parry',9),('Ultimate',27),('Hurt',11),('Fish',48)]:
        action=bpy.data.actions.new(name);action.use_fake_user=True
        rig.animation_data.action=action
        for f in range(0,n+1):keypose(name,f/n,f+1)
    rig.animation_data.action=bpy.data.actions['Idle']
    bpy.context.scene.frame_start=1
    bpy.context.scene.frame_end=85
    bpy.context.scene.frame_set(1)
actions()
save('hero/shen_xingzhou.blend')
