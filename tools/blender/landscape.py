"""Editable scenery kit. Repeated detail uses MultiMesh placements in Godot."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *


def rocks():
    setup()
    shale=material('Granite','7d837a',.9,texture="granite.jpg")
    bark=material('Bark','694934',.86,texture="bark.jpg")
    def slab(f,base,width,height,depth,n,rows):
        # Each profile has the same angular ridges with a small fault near
        # the summit. Only the top is closed. The lower seam stays in soil.
        phase=random.uniform(.1,3.)
        def sp(x,e):
            return math.copysign(abs(x)**e,x)
        details=[]
        for j in range(n):
            a=tau*j/n
            details.append((.96+.071*cos(3*a+phase)+.036*sin(5*a+phase)+random.uniform(-.07,.076),
                .061*sin(a+phase*2)+random.uniform(-.037,.041),random.uniform(-.032,.032)))
        def shape(u,v):
            i=round(u*n)%n
            radial,tilt,veer=details[i]
            y,sz=rows[round(v*(len(rows)-1))]
            a=tau*u+veer+v*.095
            r=radial*sz*(1+.028*sin(6*a+19*v+phase))
            h=y+tilt*sz+.041*sin(2*a+phase)*sz
            x=width*(sp(sin(a),.64)*r+.12*h+.037*cos(11*y))
            z=depth*(sp(cos(a),.72)*r-.147*h)
            return V(base)+V((x,h*height,z))
        f.grid(shale,n,len(rows)-1,shape,uv=lambda u,v:(2.*u,v),sm=False)
    low=[(-.93,.5),(-.17,1.),(.186,.92),(.49,.73),(.567,.682),(.748,.38),(.775,0.)]
    high=[(-1.02,.76),(-.59,1.06),(-.27,.988),(.048,.982),(.13,.939),
          (.163,.911),(.312,.935),(.544,.809),(.601,.837),(.722,.776),
          (.819,.802),(.949,.627),(.984,.544),(1.,.227),(1.,0.)]
    b=Form("Boulder")
    slab(b,(0,0,0),.82,1.08,.86,14,low)
    slab(b,(.571,-.023,.446),.52,.655,.491,11,low)
    slab(b,(-.326,-.031,.546),.45,.379,.496,10,low)
    b.make()
    crag=Form("Crag")
    slab(crag,(0,0,0),.94,.976,.854,21,high)
    for j in range(6):
        a=j*tau/6
        slab(crag,(.76*sin(a),-.016,.698*cos(a)),.321+.109*sin(j),.527+.245*cos(j*1.78),.422,12,high)
    crag.make()
    f=Form("Twig")
    f.grid(bark,10,4,lambda u,v:((1-.34*v)*sin(tau*u)+v*.05*sin(v*6.),v-.5,(1.-.34*v)*cos(tau*u)),uv=lambda u,v:(u,v))
    f.make()
    f=Form("BambooStem")
    def node(u,v):
        y=v-.5
        radius=(1.025 if round(v*24)%3==1 else .879)*(1-.268*v)
        return radius*sin(tau*u),y,radius*cos(tau*u)
    f.grid(bark,7,24,node)
    f.make()
    # Small sprays of grass and flowers, entirely modeled for the foreground.
    for label,flower in [('Sedge',False),('Meadow',True)]:
        tuft=Form(label)
        green=material("BladeGreen","90a552",.9)
        leaf=material("MossOlive","63834b",.79)
        pale=material("Fragrance","f1c985",.81)
        for i in range(15 if not flower else 11):
            a=i*2.397
            rx=random.uniform(.12,.54)
            curve=random.uniform(.17,.74)
            height=random.uniform(.38,1.08)
            width=random.uniform(.016,.034)
            def strand(u,v):
                r=rx+curve*v*v
                h=height*v-.23*curve*v*v-.041
                side=(u*2-1)*width*(1.-.89*v*v)
                return (sin(a)*r+cos(a)*side,h,cos(a)*r-sin(a)*side)
            tuft.grid(leaf if i%3 else green,1,3,strand)
            if flower and i%3==1:
                c=V(strand(.5,1.))
                for j in range(5):
                    b=j*tau/5
                    def petal(u,v):
                        r=v*.084
                        offset=(u-.5)*(.08*sin(v*pi)+.013)
                        return c+V((r*sin(b)+offset*cos(b),.021*v+.014*v*v,r*cos(b)-offset*sin(b)))
                    tuft.grid(pale,1,2,petal)
        obj=tuft.make()
        for m in obj.data.materials:m.use_backface_culling=False
    save("qingxi/outcrops.blend")


def camp():
    setup()
    cedar=material("RoughTimber","7b4131",.84,texture="cedar.jpg")
    bark=material("Bark","553023",.79,texture="bark.jpg")
    bronze=material('GildedStud','c29249',.4,.51)
    iron=material("Ironwork","37313a",.44,.58)
    rope=material("StrawCord","c49458",.83)
    seal=material("Banner","841f23",.81,texture="redsilk.jpg")
    ash=material("Black","1c2129",.73)
    for j in range(2):
        f=Form("Stockade" if j==0 else "StockadeFlag")
        for i in range(5):
            a=i*.34-.68
            k=.192 if i!=2 else .247
            y=2.6+.28*sin(i*5+j)+(i==2)*.58
            shift=sin(j+i*3.628)*.047
            rows=[(-.45,k,k,a,0),(.116,k,k,a,0),(y*.652,k*.936,k*.922,a,shift),
                  (y-.345,k*.914,k*.906,a,shift),(y-.071,k*.382,k*.413,a,shift),(y,.016,.016,a,shift)]
            f.profile(bark if i%2==0 else cedar,rows,10)
            for w in range(2):
                h=.51+w*1.4
                f.profile(iron,[(h-.069,k+.018,k+.016,a,shift*.48),(h+.068,k+.013,k+.016,a,shift*.57)],12)
                if i in (0,2,4):
                    for q in [-1,0,1]:
                        f.hoop(rope,(shift*.5,h+q*.041,a),k+.031,.012,12)
        for side in [-1,1]:
            for y in [.67,1.786]:
                f.block(cedar,(side*.239,y,0),(.134,.168,1.716))
                for j2 in [-1,0,1]:
                    f.orb(bronze,(side*.311,y,.61*j2),(.026,.035,.035),7,5)
            if j:
                def cloth(u,v):
                    return (.339+.044*cos(u*11+v*6))*side,2.786-1.846*v+.191*v**4*abs(2*u-1),(u-.5)*.823+.051*sin(v*4)
                f.grid(seal,12,12,cloth,flip=side<0)
                for u in [.051,.949]:
                    f.line(bronze,[cloth(u,v/12) for v in range(13)],.007,4)
                def point(x,y):
                    p=V(cloth(.5+x,.426+y))
                    return p+V((.018*side,0,0))
                f.line(rope,[point(.26*sin(tau*k/18),.133*cos(tau*k/18)) for k in range(19)],.014,6)
                for h in [-1,1]:
                    f.line(bronze,[point(-.162,.066*h),point(0,0),point(.162,-.066*h)],.016,5)
        f.make()
    f=Form('TravelBales')
    for i in range(3):
        x=.42*(i-1)
        f.block(cedar,(x,.274,-.08),(.421,.534,.731))
        for k in [-1,1]:
            f.block(iron,(x,.276,.253*k),(.441,.557,.042))
            f.block(bark,(x,.271,.282*k),(.052,.562,.041))
    for i in range(2):
        x=-.322+i*.628
        f.profile(seal if i else rope,[(.56,.02,.02,.0,x),(.577,.223,.274,0,x),(.72,.282,.315,0,x),
            (.876,.239,.287,0,x),(.919,.078,.087,0,x),(.937,.016,.02,.02,x)],20,folds=6)
        for k in [-1,1]:
            f.hoop(ash,(x+.122*k,.713,0),1,.017,23,(.312,.184),vertical=True)
    f.make()
    save("qingxi/stockade.blend")


rocks()
camp()
