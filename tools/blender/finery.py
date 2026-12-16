"""Interchangeable adornments in the character's rest coordinates."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
from portrait import pinched

setup()
ink=material("WroughtIron","212332",.33,.51)
deep=material("Midnight","131628",.78)
copper=material("RuddyBrass","ac5f37",.39,.59)
gold=material("WarmGilt","edbd6f",.28,.58)
lilac=material("AshSilk","a8c5d5",.67)
white=material("Snow","deded1",.68)
turquoise=material("RainJade","38beab",.28,.22)
silver=material("Sterling","b5d0d6",.3,.68)
teal=material("PinePatina","1b6466",.42,.4)
wine=material("Vermillon","802631",.53)
red=material("Plume","c03520",.8)
gem=material("Carnelian","cc412f",.27,.12)


def garrison():
    f=Form("Sentinel")
    f.profile(ink,[(1.65,.116,.142,.016),(1.687,.134,.169,.012),
        (1.709,.135,.174,.011),(1.762,.119,.151,.016),(1.813,.092,.122,.024),
        (1.85,.057,.061,.023),(1.86,.001,.001,.021)],40)
    for j,(h,w,d) in enumerate([(1.676,.133,.167),(1.692,.139,.18),(1.716,.134,.175),(1.838,.075,.081)]):
        f.hoop(copper if j%2 else gold,(0,h,.014),1,.0042,40,(w,d))
    for j in range(9):
        a=tau*j/9
        pinched(f,copper,[(.136*sin(a),1.713,.014+.174*cos(a)),
            (.119*sin(a),1.767,.016+.152*cos(a)),(.09*sin(a),1.819,.019+.116*cos(a)),
            (0,1.856,.02)],[.005,.005,.004,.002],5,3)
    for s in [-1,1]:
        def cheek(u,v):
            a=.51+u*2.42
            y=1.693-.184*v+.057*v*cos(a*2)
            return s*(.124+.021*v)*sin(a),y,.013-(.151+.036*v)*cos(a)
        f.grid(ink,16,5,cheek,flip=s==1)
        for v in [.15,.45,.75,1.]:
            f.line(copper,[cheek(j/16,v) for j in range(17)],.005,6)
        for u in [0,1]:
            f.line(gold,[cheek(u,j/5) for j in range(6)],.0035,5)
        f.line(copper,[(.095*s,1.681,-.106),(.061*s,1.66,-.134),(0,1.634,-.163),(0,1.601,-.161)],(.009,.004))
        f.line(gold,[(.079*s,1.704,-.134),(.029*s,1.692,-.165),(0,1.671,-.168),(.026*s,1.741,-.161)],.0045)
        for j in range(6):
            f.orb(gold,cheek(.12+j*.149,.32),.005,7,4)
    f.orb(gem,(0,1.704,-.167),(.015,.027,.01))
    f.profile(copper,[(1.831,.053,.053,.02),(1.862,.031,.031,.02),(1.891,.023,.023,.02)],18)
    for j in range(11):
        x=sin(j*3.7)*.035
        pinched(f,red if j%3 else wine,[(0,1.865,.023),(x,1.943,.063),
            (x*1.21,1.982+.028*sin(j*3.2),.18),(x*.68,1.904+.024*sin(j),.318),
            (x*.54,1.784+.041*sin(j*3.1),.402+.038*cos(j))],[.008,.021,.019,.013,.001],5,4)
    f.make()
    f=Form("Gorget")
    for j in range(3):
        y=1.196+.068*j
        def brig(u,v):
            a=(u-.5)*2.64
            return (.238+j*.009)*sin(a),y+.11*v+.042*(1-cos(a)),(-.181-j*.006-.013*sin(pi*v))*cos(a)
        f.grid(ink,30,5,brig,flip=True)
        f.line(copper,[brig(k/30,0) for k in range(31)],.007,6)
        for k in range(15):
            f.orb(gold,brig((k+.5)/15,.22),.0058,6,4)
    f.orb(copper,(0,1.29,-.215),(.055,.063,.015),16,8)
    for j in range(10):
        a=tau*j/10
        f.line(gold,[(.026*sin(a),1.29+.026*cos(a),-.229),
                     (.054*sin(a+.18),1.29+.054*cos(a+.18),-.228)],(.007,.002),6)
    f.orb(gem,(0,1.29,-.231),(.024,.024,.012),12,7)
    f.make()


def rain():
    f=Form("RainFringe")
    # A drape at the back, feather-shaped jade drops and a silver brim.
    def pt(u,v):
        a=(u-.5)*3.68
        r=.406-.074*sin(pi*v)+.021*v+.01*cos(a*24)
        return r*sin(a),1.724-.023*cos(a)-v*(.343+.126*cos(a)+.029*sin(9*a)),r*cos(a)
    f.grid(deep,58,8,pt,flip=True)
    for v in [.06,.88,.982]:
        f.line(teal if v==.88 else silver,[pt(i/58,v) for i in range(59)],.0041,5)
    for i in range(17):
        f.line(teal,[pt(i/16,j/6) for j in range(7)],.0028,5)
    for j in range(3):
        f.line(silver if j==0 else teal,[(.427*sin(k*tau/68),1.707+.02*j-.029*cos(k*tau/68),.427*cos(k*tau/68)) for k in range(69)],.0065 if not j else .0041,6)
    for s in [-1,1]:
        for j in range(5):
            a=1.883+j*.092
            x=.414*s*sin(a);z=.414*cos(a)
            h=1.701-.041*(5-j)
            f.line(silver,[(x,1.721,z),(x*.961,h,z)],.0021,5)
            f.orb(turquoise if j%2 else silver,(x*.96,h,z),(.009,.023,.01),8,6)
            f.orb(turquoise,(x*.983,mix(h,1.712,.5),z),.0067,7,5)
    f.orb(teal,(0,1.882,0),(.092,.043,.092),22,8)
    f.orb(turquoise,(0,1.927,0),.026,12,8)
    f.make()
    f=Form("RainLace")
    for s in [-1,1]:
        for j in range(3):
            pts=[(.171*s,1.427,-.116),(.124*s,1.328-j*.037,-.167),
                 (.057*s,1.278-j*.044,-.196),(0,1.276-j*.051,-.208)]
            f.line(silver,pts,.0036,6)
            for k in range(2):
                for i in range(4):
                    f.orb(turquoise if i%2 else silver,V(pts[k+1]).lerp(V(pts[k+2]),i/4),.008,7,5)
    f.orb(teal,(0,1.194,-.211),(.027,.054,.013))
    f.orb(turquoise,(0,1.19,-.222),(.015,.03,.009))
    f.make()


def snow():
    f=Form("MoonComb")
    f.profile(ink,[(1.79,.081,.085,.067),(1.837,.084,.095,.066),
              (1.867,.068,.075,.068),(1.893,.046,.05,.064)],24)
    for j in range(3):
        f.hoop(gold,(0,1.799+.021*j,.067),1,.0042,32,(.087,.098))
    for s in [-1,1]:
        for j in range(5):
            x=.021*j
            angle=sin(j*.71)
            pinched(f,white if j%2 else gold,[(x*s,1.824,-.024+.01*j),
                 ((x+.006)*s,1.882+.032*angle,-.032+.009*j),
                 ((x+.028)*s,1.956+.021*angle,.015),
                 ((x+.048)*s,1.99-.018*j,.094)],[.016,.014,.009,.0003],6,4)
        for j in range(3):
            x=.077+j*.023
            pinched(f,silver,[(.063*s,1.835,.03),(x*s,1.859,.051),((x+.039)*s,1.897,.119)], [.009,.014,.0005])
    f.orb(teal,(0,1.852,-.041),(.02,.042,.009))
    f.make()
    f=Form("CloudStole")
    # Alternating plates of pale, rounded feathers form two swept shoulders.
    for s in [-1,1]:
        for j in range(11):
            angle=(j-5)*.37
            a=V((.153*s,1.47,-.006))
            b=V(((.256+.097*cos(angle))*s,1.49-.032*abs(angle),.154*sin(angle)))
            c=V(((.273+.139*cos(angle))*s,1.411+.028*cos(angle*2),.195*sin(angle)))
            d=V(((.311+.159*cos(angle))*s,1.34+.064*cos(angle*3),.232*sin(angle)))
            pinched(f,white if j%2 else lilac,[a,b,c,d],[.035,.047,.026,.0012],7,3)
            pinched(f,silver if j%3 else gold,[a+V((0,.028,0)),b+V((.019*s,.034,0)),c+V((.026*s,.024,0)),d],[.003,.005,.003,.001],4,3)
        for j in range(2):
            pinched(f,gold,[(.17*s,1.433,-.119),(.119*s,1.386-j*.031,-.172),(.043*s,1.331-j*.037,-.193),(0,1.323-j*.038,-.197)],[.0034,.0031,.003,.0025])
        f.orb(teal,(s*.181,1.43,-.164),.021)
    f.orb(gold,(0,1.297,-.202),(.026,.033,.008))
    f.orb(teal,(0,1.298,-.212),(.014,.022,.007))
    f.make()


garrison()
rain()
snow()
save('qingxi/finery.blend')
