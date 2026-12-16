import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
setup()
red=material('Vermilion paper','ec361b',.76,0,.74)
warm=material('Amber rice paper','ffae42',.65,0,1.06)
dark=material('Carved rosewood','421c18',.49)
gold=material('Ormolu','efac4a',.34,.58)
silk=material('Crimson silk','b91618',.55)
p=Form('Silk')
def sphere(a,b,r=1):
    return .365*r*cos(b)*sin(a),.462*sin(b),.365*r*cos(b)*cos(a)
p.grid(red,96,40,lambda u,v:sphere(tau*u,(v-.5)*2.42,1+.009*cos(32*u*pi)-.008*sin(v*tau*25)))
for h in [-.84,.84]:
    p.grid(warm,96,3,lambda u,v:sphere(tau*u,h+(v-.5)*.094,1.024))
p.make()
f=Form('Frame')
for i in range(16):
    f.line(dark,[sphere(tau*i/16,m/12*1.17,1.016) for m in range(-12,13)],.0043,5)
for s in (-1,1):
    f.profile(dark,sorted([(s*h,r,r) for h,r in [( .396,.197),(.411,.218),(.423,.207),(.437,.159),(.46,.173),(.478,.163),(.491,.081),(.5,.002)]]))
    for h,r in [(.357,.24),(.405,.219),(.462,.175)]:f.hoop(gold,(0,s*h,0),r,.007)
    for i in range(24):
        a=i*tau/24
        f.orb(gold,(.183*sin(a),s*.432,.183*cos(a)),(.009,.013,.009),6,4)
for i in range(8):
    a=tau*(i+.5)/8
    for j in range(2):
        f.line(gold,[sphere(a+(.107-.023*j)*sin(tau*k/24),(.156-.03*j)*cos(tau*k/24),1.024) for k in range(25)],.0046,5)
    f.orb(warm,sphere(a,0,1.029),.021,8,5)
f.line(dark,[(0,.46,0),(0,.715,0)],.009)
f.make()
t=Form('Tassel')
t.line(silk,[(0,-.46,0),(0,-.621,0)],.014)
for y,r,m in [(-.51,.023,gold),(-.555,.043,silk),(-.603,.027,gold)]:t.orb(m,(0,y,0),r)
for i in range(23):
    a=tau*i/23
    t.line(silk if i%5 else gold,[(.012*sin(a),-.607,.012*cos(a)),(.021*sin(a),-.72,.021*cos(a)),(.048*sin(a)+.023,-.94+sin(i)*.018,.048*cos(a))],(.006,.004),5)
t.make()
save('props/lantern.blend')
