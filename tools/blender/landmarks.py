"""Landscape landmarks and stalls using the same local craft palette."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
import village as v

def pagoda():
    v.start()
    f=Form("Terraces")
    f.profile(v.stone,[(-2,3.81,3.81),(.14,3.81,3.81),(.24,3.64,3.64),(.35,3.72,3.72),(.53,3.32,3.32),(.65,3.29,3.29)],8)
    f.make()
    for j in range(5):
        g=Form("Level_"+str(j))
        r=2.58-j*.24
        y=.64+j*2.69
        g.profile(v.ink,[(y,r,r),(y+2.35,r,r)],8)
        for h,m,t in [(0,v.rose,.112),(.23,v.wood,.062),(1.93,v.gilt,.04),(2,v.rose,.149),(2.22,v.wood,.13)]:
            g.profile(m,[(y+h,r+.166,r+.166),(y+h+t,r+.166,r+.166)],8)
        for i in range(8):
            a=(i+.5)*tau/8
            def point(rad,h,off=0):return (rad*sin(a)+off*cos(a),h+y,rad*cos(a)-off*sin(a))
            v.beam(g,v.rose,point(r+.043,0),point(r+.043,2.28),.108)
            g.block(v.rice,point(r*.925+.011,1.114),(r*.51,1.38,.091),(0,a,0))
            for k in range(-2,3):
                g.block(v.wood,point(r*.925+.074,1.114,k*r*.099),(.047,1.456,.041),(0,a,0))
            for h in [.563,1.505]:
                g.block(v.wood,point(r*.925+.061,h),(r*.59,.052,.08),(0,a,0))
            for u in [-1,1]:
                v.beam(g,v.rose,point(r+.075,1.443),point(r+.553,2.163,.431*u),.068)
        g.make()
        slope=Form("Tiles_"+str(j))
        for i in range(8):
            a=tau*i/8
            def point(u,w,dy=0):
                q=mix(r+.986,(r-.21) if j<4 else .02,w)
                y_top=y+2.236+(1.255 if j==4 else .69)*w*w+.462*abs(u*2-1)**5*(1-w)
                return (q*mix(sin(a),sin(a+pi/4),u),y_top+dy,q*mix(cos(a),cos(a+pi/4),u))
            slope.grid(v.tile,12,6,point,uv=lambda u,w:(u*2,w*2))
            for n in range(12):
                slope.line(v.slab,[point(n/12,k/6,.027) for k in range(7)],.051 if n==0 else .026,5)
            slope.line(v.wood,[point(k/12,0,-.06) for k in range(13)],.078,6)
            x,t,z=point(0,0)
            slope.line(v.gilt,[point(0,.22,.053),point(0,.0,.046),(x*1.052,t+.181,z*1.052)],[.042,.038,.005],6)
        slope.make()
    top=Form("Spire")
    top.profile(v.gilt,[(14.72,.025,.025),(14.94,.166,.166),(15.17,.21,.21),(15.46,.13,.13),(17.047,.026,.026)],20)
    for i in range(7):
        top.orb(v.gilt,(0,15.02+i*.204,0),(.442-i*.049,.089,.442-i*.049),18,6)
    top.make()
    save('qingxi/pagoda.blend')

def stall():
    v.start()
    m=Form("Stall")
    for s in [-1,1]:
        for q in [-1,1]:
            x=s*1.435;z=q*.754
            v.beam(m,v.wood,(x,-.26,z),(x,2.559-.193*q,z),.065)
            m.block(v.ink,(x,.136,z),(.151,.137,.151))
            v.beam(m,v.wood,(x,1.837,z),(s*.94,2.37-.158*q,z),.043)
        v.beam(m,v.wood,(-1.88,2.43-.169*s,.987*s),(1.88,2.43-.169*s,.987*s),.064)
    m.block(v.wood,(0,.89,0),(3.173,.101,1.57))
    for j in range(15):
        x=(j-7)*.2011
        m.block(v.wood,(x,.455,.667),(.186,.827,.094))
    for h in [.157,.776]:
        m.block(v.ink,(0,h,.723),(3.17,.064,.051))
        m.block(v.gilt,(0,h+.06,.735),(3.081,.019,.024))
    m.make()
    canopy=Form("Awning")
    for i in range(12):
        x=(i-6)*.306
        def pt(u,r):
            return (x+.306*u,2.71-.389*r-.151*sin(r*pi)-.043*sin(pi*u),-1.207+2.53*r)
        c=v.red if i%2==0 else v.cream
        canopy.grid(c,7,11,pt)
        canopy.grid(c,8,3,lambda u,w:(x+u*.306,pt(u,1)[1]-w*(.22+.049*sin(pi*u)),1.323+w*.045))
        canopy.line(v.gilt,[(x+u*.0306,pt(u*.1,1)[1]-.178-.049*sin(pi*.1*u),1.376) for u in range(11)],.008,5)
    canopy.make()
    fruits=Form('Harvest')
    dyes=[material("Persimmon","f89a25",.69),material("Plum","ab2a24",.44),material("Pear","a3ba45",.64)]
    for i in range(3):
        x=(i-1)*.962
        fruits.profile(v.wood,[(.95,.342,.412,0,x),(1.16,.441,.526,0,x),(1.2,.428,.52,0,x)],16)
        for j in range(4):
            fruits.hoop(v.ink,(x,.962+j*.063,0),1,.012,20,(.36+j*.03,.438+j*.031))
        for j in range(28):
            a=j*2.4;r=sqrt(j/28.)*.337
            px=x+r*sin(a);pz=r*cos(a)*1.22;py=1.154+.166*(1-j/28)
            fruits.orb(dyes[i],(px,py,pz),(.087,.081,.087),8,5)
            fruits.orb(v.green,(px+.012,py+.08,pz),(.042,.015,.025),6,4)
    fruits.make()
    save('qingxi/stall.blend')

def apothecary():
    v.start()
    c=Form('RemedyCabinet')
    c.block(v.wood,(0,.752,0),(2.4,1.52,.61))
    for i in range(6):
        for j in range(5):
            x=(i-2.5)*.375;y=.221+j*.276
            c.block(v.ink,(x,y,.305),(.367,.267,.107))
            c.block(v.rose,(x,y,.361),(.331,.232,.05))
            c.block(v.cream,(x,y+.044,.392),(.124,.057,.008))
            c.orb(v.gilt,(x,y-.023,.408),.028)
    c.block(v.ink,(0,1.553,0),(2.54,.116,.746))
    for x in [-.96,-.56,-.156,.28,.813]:
        c.profile(v.lacquer,[(1.61,.112,.112,0,x),(1.818,.158,.158,0,x),(1.912,.126,.126,0,x),(1.948,.073,.073,0,x)],18)
        v.beam(c,v.red,(x,1.948,0),(x,1.984,0),.091,18)
        c.block(v.cream,(x,1.797,.157),(.067,.153,.011))
    c.make()
    save('qingxi/herbs.blend')
pagoda();stall();apothecary()
