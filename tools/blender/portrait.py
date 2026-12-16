"""Head sculpture, eyelid shape key and groom in the rig's unposed space.
Head landmarks here are millimetres. Authoring space and rig outputs are metres.
"""
from studio import *


def spline(points, steps=5):
    p=[V(x) for x in points]
    for j in range(len(p)-1):
        a,b,c,d=p[max(j-1,0)],p[j],p[j+1],p[min(j+2,len(p)-1)]
        for i in range(steps):
            t=i/steps
            yield .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*(b-c)+d-a)*t*t*t)
    yield p[-1]


def pinched(f,m,points,widths,n=6,k=4):
    samples=list(spline(points,k))
    widths=[max(.00010,v.x) for v in spline([(q,0,0) for q in widths],k)]
    f.line(m,samples,widths,n)


def mix_profile(rows,y):
    for j in range(len(rows)-1):
        if y<=rows[j+1][0]:
            a,b,c,d=[rows[x] for x in [max(0,j-1),j,j+1,min(j+2,len(rows)-1)]]
            k=clamp((y-b[0])/(c[0]-b[0]))
            def component(i):
                slope1=(c[i]-a[i])/(c[0]-a[0])*(c[0]-b[0])
                slope2=(d[i]-b[i])/(d[0]-b[0])*(c[0]-b[0])
                return mix(b[i],c[i],smooth(k))+k*(1-k)*((1-k)*slope1-k*slope2)
            return [component(i) for i in range(1,len(b))]
    return rows[-1][1:]


def sculpt(rig):
    skin=material('Complexion','e2a782',.77,texture='complexion.jpg')
    ear=material('Skin','d99e7a',.74)
    fold=material('SkinShadow','ad684e',.79)
    lip=material('LowerLip','ba6b57',.54)
    lip_top=material('UpperLip','9e4f43',.66)
    rim=material('Lash','21131c',.63)
    dark=material('Brow','231a22',.76)
    white=material('Eyes','f6e5cb',.41)
    iris=material('Iris','764222',.38)
    honey=material('Amber','c78538',.31,.17)
    glint=material('Light','fff2d6',.33,0,.44)
    f=Form('Face','Head')
    # Half widths, half depths and the depth of the middle of each section.
    rows=[
        (1528,2,6,-86),(1533,22,24,-78),(1538,35,43,-68),(1547,49,64,-51.4),
        (1556,61,77,-38.4),(1569,75,89,-25.8),(1587,84,101,-15.6),
        (1603,87.5,106,-11),(1620,92.5,111,-7.4),(1638,94,115,-4.4),
        (1652,93.4,118,-2),(1667,94.7,123.8,1),(1690,100,124.2,2),
        (1714,102,119,6),(1736,97,112,8),(1758,86,97,10),
        (1779,62,75,12),(1791,37,43,14),(1797,2,2,14)]
    def bump(v,width):
        return exp(-((v/width)**2))
    def depth(x,y,ext=None):
        w,d,z=ext or mix_profile(rows,y)
        c=sqrt(max(0,1-(x/w)**2))
        a=abs(x)
        # Flatten the facial plane, build eye sockets, zygoma and glabella.
        vol=6.3*bump(a-52,33)*bump(y-1617,24)
        vol+=6.4*bump(a-43,32)*bump(y-1663,11)
        vol-=5.2*bump(a-40,23)*bump(y-1642,12)
        vol+=3.4*bump(a-33,33)*bump(y-1641,6)
        vol+=4.55*bump(a-6,29)*bump(y-1579,15)
        vol+=1.4*bump(a-4,2.8)*bump(y-1588,7)
        vol+=3.1*bump(a,23)*bump(y-1553,7)
        vol-=2.4*bump(a,21)*bump(y-1565,4)
        # The nose is part of the facial surface, with a continuous alar profile.
        vol+=(11.6*bump(y-1627,31)+5.8*bump(y-1614,17))*bump(a,11.6)
        vol+=13.2*bump(y-1607,8.8)*bump(a,10.3)
        vol+=6.2*bump(y-1599,5.2)*bump(a,4.2)
        vol+=12.5*bump(y-1603,6.25)*bump(a-12.8,5.58)
        return z-d*(c**.742)-vol*c
    def mm(x,y,raise_=0):
        return (x*.001,y*.001,(depth(x,y)-raise_)*.001)
    # Denser sampling in the mid-face, thinner under the hair.
    levels=[1528,1531,1534,1537,1541,1546,1550,1554,1559,1563]+list(range(1566,1668,2))+[1669,1672,1676,1682,1690,1700,1712,1726,1742,1759,1775,1787,1794,1797]
    def point(u,v):
        y=levels[round(v*(len(levels)-1))]
        w,d,z=mix_profile(rows,y)
        # The front gets 72% of the vertices.
        b=(u-.5)*2
        a=pi+pi*(.59*b+.41*b**3)
        x=w*sin(a)
        return (x/1000.,y/1000.,(depth(x,y,(w,d,z)) if cos(a)<0 else z+d*cos(a))/1000.)
    def projection(u,v):
        x,y,_=point(u,v)
        return .5+x/.24,(y-1.52)/.28
    f.grid(skin,112,len(levels)-1,point,uv=projection)
    blink={}
    tracking=[{},{}]
    brows=[]
    lips=[]
    def stroke(m,coords,widths,count=6):
        f.line(m,[mm(*c) for c in coords],widths,count)
    def cosine(u):
        return max(.0,sin(pi*u))
    # Cupid's bow and shadow attached to the same curved surface as the chin.
    for b in [1,-1]:
        def mouth(u,v):
            t=u*2-1; x=t*26.6
            q=1577.9-.73*bump(t,.23)-.92*t*t+.61*abs(t)**8+.38*t
            upper=4.1+1.42*bump(abs(t)-.29,.21)
            w=(upper if b>0 else -5.46)*(1-abs(t)**1.64)
            return mm(x,q+v*w,(1-t*t)*(2.1+sin(pi*v)*1.53-v*1.3)+.68)
        start_lip=len(f.v)
        f.grid(lip_top if b>0 else lip,28,6,mouth,flip=b>0)
        lips.extend(range(start_lip,len(f.v)))
    line_start=len(f.v)
    f.line(rim,[mouth(j/28,0) for j in range(29)],[.00019+.00056*abs(cos(j*pi/28))+.00018*sin(pi*j/28) for j in range(29)],5)
    lips.extend(range(line_start,len(f.v)))
    for s in [-1,1]:
        f.orb(ear,(s*.0923,1.617,-.002),(.0158,.031,.019),16,10,rot=(-.18,0,-s*.22))
        f.orb(fold,(s*.0991,1.619,-.013),(.0093,.018,.005),12,7)
        pinched(f,ear,[(.102*s,1.598,-.014),(.113*s,1.629,-.012),(.106*s,1.646,-.009),(.093*s,1.637,-.017),(.097*s,1.624,-.021),(.101*s,1.617,-.017)],[.0014,.0034,.0038,.0042,.0031,.0012])
        stroke(lip_top,[(s*(6+i),1599+1.15*sin(i*pi/8),.79) for i in range(9)],[.00032+.00115*sin(pi*i/8) for i in range(9)])
        # The iris and sclera are clipped to the same almond. Blink morph
        # collapses them onto the lower lid and leaves the lash visible.
        def ex(t):return (17.8+48.8*t)*s
        def edge(t,upper):
            b=1638.5+4.32*t
            if upper:return b+6.96*cosine(t)**.84+.91*sin(2*pi*t)
            return b-5.17*cosine(t)**.8
        def eye(t,v,lift=0):
            return mm(ex(t),mix(edge(t,False),edge(t,True),v),1.64+2.09*cosine(t)*sin(pi*v)+lift)
        def fold_vertices(begin,lash=False):
            for i in range(begin,len(f.v)):
                x,_,y=f.v[i]
                t=clamp((abs(x)*1000-17.8)/48.8)
                h=edge(t,False)+.85+((y*1000-edge(t,True))*.61 if lash else 0)
                blink[i]=xyz(mm(x*1000,h,2.83 if lash else .63))
        here=len(f.v)
        f.grid(white,32,7,lambda u,v:eye(u,v),flip=s==1)
        start_iris=len(f.v)
        def pupil(m,r,up,dz):
            def mapping(u,v):
                dx=(u*2-1)*r
                ext=sqrt(max(.001,r*r-dx*dx))
                t=(41+dx-17.8)/48.8
                a,b=edge(t,False),edge(t,True)
                y=mix(max(a+.13,1641.3+up-ext),min(b-.22,1641.3+up+ext),v)
                return eye(t,clamp((y-a)/(b-a)),dz)
            f.grid(m,21,7,mapping,flip=s==1)
        pupil(dark,7.94,1.2,.39)
        pupil(iris,6.88,.15,.68)
        pupil(rim,4.42,1.2,1.01)
        for offset,alt,radius,col in [(-2.4,1644.5,.00158,glint),(3.2,1638.2,.00074,honey)]:
            t=(41+offset*s-17.8)/48.8
            f.orb(col,eye(t,(alt-edge(t,False))/(edge(t,True)-edge(t,False)),1.36),radius,8,5)
        for i in range(start_iris,len(f.v)):
            x,deep,y=f.v[i]
            x*=1000
            h=y*1000
            t=clamp((abs(x)-17.8)/48.8)
            v=clamp((h-edge(t,False))/(edge(t,True)-edge(t,False)))
            extra=deep+eye(t,v)[2]
            for j in [0,1]:
                u=t+(j-.5)*s*.158
                pt=eye(u,v)
                tracking[j][i]=xyz((pt[0],pt[1],pt[2]-extra))
        fold_vertices(here)
        here=len(f.v)
        f.line(rim,[eye(j/32,1,.78) for j in range(33)]+[mm(s*70.4,1644.7,1.44),mm(s*73.8,1646.3,.72)],[.00034+.00118*cosine(j/34)**.62+.00067*j/32 for j in range(33)]+[.00097,.00014],6)
        fold_vertices(here,True)
        stroke(fold,[(ex(j/28),edge(j/28,True)+3.3+cosine(j/28)*.64,1.02) for j in range(2,27)],[.00018+.00037*cosine(j/28) for j in range(2,27)],5)
        f.line(fold,[eye(j/24,0,.21) for j in range(25)],[.00017+.00047*cosine(j/24)**.56 for j in range(25)],5)
        f.line(dark,[eye(j/24,0,.33) for j in range(16,25)],(.00033,.00066),4)
        # Soft tapered brow with a fan of short hairs at the inside corner.
        brow_start=len(f.v)
        def brow(t,v):
            a=13+t*64+v*1.46
            y=1658.2+11.57*sin(t*1.99)-1.13*t+v*(6.41+3.73*sin(pi*t))*(1-t**3.16)
            return mm(a*s,y,1.12+.71*sin(pi*v))
        f.grid(dark,26,4,brow,flip=s==1)
        for j in range(6):
            t=j/32
            f.line(dark,[brow(t,.09),brow(t+.046,.554),brow(t+.056,1.18)],(.00055,.00019),4)
        for j in range(15):
            t=.039+j*.056
            pts=[brow(t,.245),brow(t+.034,.646),brow(t+.097,1.091)]
            f.line(dark,pts,(.00048,.00014),4)
        brows.extend(range(brow_start,len(f.v)))
    face=f.make(rig)
    face.shape_key_add(name='Basis')
    eyelids=face.shape_key_add(name='Blink')
    for i,v in blink.items():eyelids.data[i].co=v
    eyelids.value=0.
    for name,points in zip(['GlanceL','GlanceR'],tracking):
        key=face.shape_key_add(name=name)
        for i,v in points.items():
            key.data[i].co=v
    focus=face.shape_key_add(name='Resolve')
    wince=face.shape_key_add(name='Wince')
    for i in brows:
        x,z,h=f.v[i]
        a=abs(x)*1000
        t=clamp((a-14)/64.)
        def raise_brow(delta):
            old=depth(x*1000,h*1000)
            new_z=z+(old-depth(x*1000,h*1000+delta))*.001
            return (x,new_z,h+.001*delta)
        focus.data[i].co=raise_brow(-7.06+7.28*smooth(t))
        wince.data[i].co=raise_brow(6.27-8.92*smooth(t))
    for i in lips:
        x,z,h=f.v[i]
        k=clamp(abs(x)/.0266)
        focus.data[i].co=(x*1.014,z,h-.00133*k)
        wince.data[i].co=(x*1.044,z,h-.0025*k+.0005*sin(x*98))
    return face

def groom(rig):
    hair=material("Hair","191620",.57,texture="hairgrain.jpg")
    ink=material("BlackSilk","15141d",.53)
    shine=material("HairHighlight","352d37",.48)
    gold=material("GoldLeaf","d3a35c",.35,.59)
    bright=material("BrightGold","f1cb7e",.3,.55)
    jade=material("HetianJade","329989",.26,.1)
    bronze=material('Bronze','866537',.51,.46)
    red=material('DeepCrimson','831927',.68)

    def strand(f,mat,controls,ws,normal,depth=.44,k=4,sides=8,bone=None):
        # Wide roots flatten onto the scalp, ends taper to narrow blades.
        pts=list(spline(controls,k))
        widths=[max(v.x,.00018) for v in spline([(t,0,0) for t in ws],k)]
        axes=[]
        for i,pos in enumerate(pts):
            tangent=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
            direction=(pos-V((0,1.683,.015))).normalized() if not normal else V(normal)
            across=direction.cross(tangent).normalized()
            outward=tangent.cross(across)
            axes.append((across,outward))
        def pt(u,v):
            i=round(v*(len(pts)-1))
            a,b=axes[i]
            return pts[i]+(a*sin(tau*u)+b*cos(tau*u)*depth)*widths[i]
        f.grid(mat,sides,len(pts)-1,pt,bone)

    h=Form('Hair','Head')
    def scalp(u,v):
        a=u*tau
        b0=-1.16+.78*(1-cos(a))+.066*sin(4*a)-.021*cos(9*a)+.023*sin(a*13)
        b=mix(b0,1.571,v)
        return .109*cos(b)*sin(a),1.678+.142*sin(b),.015+.151*cos(b)*cos(a)

    h.grid(hair,64,18,scalp,uv=lambda u,v:(8*u,v))
    for i in range(26):
        pts=[scalp(i/26+.06*sin(j/6*pi)*cos(2.7+i/26*tau),.013+.9*j/6) for j in range(7)]
        strand(h,hair if i%4 else ink,pts,[.008,.019,.024,.024,.022,.013,.002],None,.31,k=2,sides=6)
    for s in [-1,1]:
        def mirror(pts):
            return [(s*x,y,z) for x,y,z in pts]
        # Parted fringe: an arched sweep, with overlapping temple strands.
        for j in range(5):
            d=j*.008
            a=-.016 if s==1 else .014
            points=mirror([(a+j*.004,1.723+d*.14,-.114+d*.41),
                 (.044+d*.54,1.747+d*.62,-.124+d*.49),(.084+d*.43,1.715+d*.85,-.095+d*.57),
                 (.111,1.685+d,-.041+d*.72),(.111-d*.42,1.687+d,.051+d),
                 (.054-d*.3,1.756+d*.7,.109),(.006,1.807,.062)])
            strand(h,ink if j==1 else hair,points,[.012,.022,.025,.019,.018,.011,.005],None,.425,k=5,sides=6)
        for j in range(4):
            d=j*.006
            end=1.465+(.005 if s==1 else -.013)+j*.018
            points=mirror([(.051,1.762,-.11+d),(.087+d*.49,1.716,-.092+d*.64),
               (.094+d*.63,1.671,-.07+d),(.093+d*.62,1.624,-.066+d*.77),
               (.087+d,1.563+j*.006,-.064+d),(.081+d,end+.036,-.094+d),(.076+d,end,-.129+d)])
            strand(h,hair if j!=1 else ink,points,[.003,.015,.012,.011,.006,.003,.0002],(s*.7,0,-.7),.39,k=3,sides=6)
        pinched(h,ink,mirror([(.061,1.737,-.119),(.098,1.684,-.087),(.112,1.619,-.051),(.117,1.573,-.052),(.109,1.505,-.066)]),[.0014,.0025,.0016,.00082,.00017],5,4)
        strand(h,hair,mirror([(.095,1.679,.032),(.104,1.625,.044),(.088,1.578,.064),(.088,1.54,.083),(.078,1.481,.111)]),[.023,.018,.018,.008,.0004],(s,0,-.24),.59,k=4)
        for j in range(5):
            x=(.008+.016*j)*s
            pts=[(x*.61,1.798,.074),(x*.93,1.714,.152-.005*j),(x,1.625,.151-.006*j),
                 (x*.69,1.571,.165),(x*.78,1.508,.196),(x*1.06+.014,1.437,.234),
                 (x*.94+.038,1.349,.245),(x*.84+.032,1.187+.024*sin(j*2.21)+.024*j,.321)]
            def we(u,v):
                amt=smooth((v-.41)/.24)
                return {'Head':1-amt,'Queue':amt}
            strand(h,ink if j%3==0 else hair,pts,[.016,.024,.025,.021,.017,.019,.016,.00038],(0,.05,1),.74,k=3,sides=7,bone=we)
        # Loose temple strands and broken specular ribbons catch the key light.
        for j in range(8):
            q=j/7.
            offset=(j%3)*.0026
            ends=1.481+.091*q+.005*cos(6*j)
            pts=mirror([(.045+.014*q,1.748,-.127+.017*q),(.092+.014*q,1.699,-.081+.012*q),
                 (.099+.017*q,1.659,-.059+.016*q),(.094+.021*q,1.608,-.064+.021*q),
                 (.099+.022*q,1.575+.019*q,-.068+.02*q),(.077+.034*q+offset,ends,-.127+.062*q)])
            pinched(h,shine if j%3==2 else ink,pts,[.00044,.00087,.00082,.00062,.00047,.00015],4,4)
        # Flyaways around the low tie do not stay welded to the main clump.
        for j in range(6):
            q=.013*j
            pts=mirror([(.016+q,1.685,.146-q*.3),(.014+q*.82,1.573,.188),
                    (.03+q,1.479,.223),(.024+q,1.392,.265),
                    (.068+q*.8,1.297,.289),(.064+q*.76,1.138+q*2.29,.366)])
            strand(h,shine if j%2 else hair,pts,[.001,.0031,.004,.003,.002,.00014],(0,0,1),.62,k=3,sides=5,bone=we)
    # Wisps cross the brow on one side only.
    for j in range(3):
        s=j*.0064
        strand(h,hair if j==1 else ink,[(.054,1.784,-.083),(.024-s,1.757,-.131),(-.028-s,1.718,-.136),(-.064-s,1.691,-.109),(-.076-s,1.659-.018*j,-.093),(-.071-s,1.625-.027*j,-.103)],[.006,.016,.011,.006,.003,.00016],(-.23,0,-1),.35,k=4)
    for j in range(6):
        d=j*.0029
        p=[(.062,1.777,-.085),(.021-d,1.731+d,-.141),(-.031-d,1.708+d,-.133),
           (-.056-d,1.687,-.119+d*.41),(-.071-d,1.648-d,-.103),(-.066-d,1.619-d*3,-.113)]
        pinched(h,ink if j%2 else shine,p,[.00032,.00091,.00086,.00056,.00042,.00013],4,5)
    h.line(red,[(0,1.586,.157),(0,1.567,.167)],.058,28)
    for off in (0,.014):
        h.hoop(gold,(0,1.569+off,.166-.53*off),.059,.0028)
    h.orb(jade,(0,1.577,.224),(.008,.012,.004),9,6)
    h.make(rig)
    bun=Form('Topknot','Head')
    bun.profile(hair,[(1.784,.043,.055,.063),(1.828,.058,.057,.065),(1.877,.064,.055,.064),
           (1.902,.042,.036,.064),(1.908,.009,.011,.063),(1.909,.001,.001,.065)],32)
    for j in range(11):
        a=tau*j/11
        pinched(bun,hair,[(.045*sin(a),1.79,.064+.03*cos(a)),(.058*sin(a+.64),1.86,.064+.052*cos(a+.64)),(.041*sin(a+1.2),1.901,.064+.03*cos(a+1.2)),(.003,1.906,.061)],[.013,.018,.012,.006],6,3)
    bun.profile(red,[(1.799,.065,.066,.064),(1.815,.062,.068,.064),(1.836,.068,.072,.064)],32)
    for y in [1.811,1.833]:
        bun.hoop(bronze,(0,y,.064),.071,.0052)
    for j in range(12):
        a=tau*j/12
        bun.line(bright,[(.072*sin(a-.219),1.813,.064+.072*cos(a-.219)),(.074*sin(a),1.829,.064+.074*cos(a)),(.072*sin(a+.219),1.813,.064+.072*cos(a+.219))],.0025,5)
    bun.line(gold,[(-.129,1.865,.067),(.131,1.837,.067)],(.0067,.0027),9)
    for j in [0,1]:
        bun.hoop(bright,(-.116,1.864,.067+.008*j),.02-.006*j,.0027,16,vertical=True)
    bun.orb(jade,(-.115,1.865,.067),(.013,.011,.009),14,8)
    bun.orb(jade,(0,1.822,-.009),(.012,.011,.006),14,8)
    # A thin spiral and a jade crescent cap the pin.
    for j in range(2):
        spiral=[]
        for i in range(25):
            a=i*pi/12
            spiral.append((-.109+.017*sin(a),1.864+.014*cos(a),.063+j*.011))
        bun.line(gold,spiral,.0014,4)
    pinched(bun,gold,[(-.115,1.845,.068),(-.132,1.834,.079),
          (-.139,1.791,.076),(-.134,1.768,.082)],[.0019,.0014,.0015,.0019],5,4)
    bun.orb(jade,(-.134,1.757,.082),(.007,.014,.006),10,7)
    for k in range(3):
        bun.line(red,[(-.134+.003*k,1.745,.082),(-.143+.004*k,1.688-k*.009,.101)],(.0018,.00048),5)
    bun.make(rig)
