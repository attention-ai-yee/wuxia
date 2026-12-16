"""Additional role-specific wearable meshes sharing the Shen character rest space."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *

setup()
dark=material('DarkCloth','1a242e',.83)
ivory=material('Cotton','eed7ad',.78)
gem=material('Jade','4fb9a1',.29,.083)
gold=material('Filigree','efc678',.38,.51)
red=material('PetalPink','f6888a',.6)
moss=material('Moss','738a48',.78)
tea=material('Basket','8e5a31',.88)
fawn=material('Rattan','d39b59',.74)
hair=material("SilkHair","191820",.52)
tint=material('Hairline','372b31',.42)
steel=material('SilverWire','bfdae1',.38,.49)
face=material('CedarSkin','efbb93',.725)
grey=material('Grey','bebdc1',.53)
cloth=material('CottonCream','c2b395',.86)
def lock(f,m,pts,rs):
    pp=[V(a) for a in pts]
    result=[]
    for i in range(len(pp)-1):
        a,b,c,d=pp[max(0,i-1)],pp[i],pp[i+1],pp[min(len(pp)-1,i+2)]
        for q in range(5):
            u=q/5
            result.append((b*2+(c-a)*u+(2*a-5*b+4*c-d)*(u*u)+(-a+3*b-3*c+d)*(u**3))*.5)
    result.append(pp[-1])
    f.line(m,result,rs,6)

def scholar():
    f=Form("Scholar")
    f.profile(dark,[(1.715,.109,.134,.021),(1.77,.119,.139,.022),(1.841,.114,.136,.031),(1.924,.111,.077,.031),(1.939,.001,.001,.036)],32)
    f.hoop(gold,(0,1.775,.029),1,.0043,32,(.118,.138))
    f.block(tea,(0,1.784,-.116),(.039,.052,.011))
    f.orb(gem,(0,1.782,-.124),(.014,.016,.009))
    for s in [-1,1]:
        f.line(dark,[(s*.046,1.771,.117),(s*.093,1.645,.157),(s*.103,1.462,.211)],(.017,.007))
    f.make()
def flower():
    f=Form("Flower")
    for j in [-1,1]:
        for i in range(8):
            x=j*(.054+i*.009)
            lock(f,hair if i%3 else tint,[(x*.82,1.77,.084),(x,1.647,.097),(x*1.22,1.529,.085),(x*1.25,1.42,.182),(x*1.31,1.217+sin(i*3)*.075,.214)],(.017,.0017))
        f.orb(hair,(j*.091,1.786,.036),(.064,.059,.066),20,11)
        for i in range(5):
            a=i*tau/5
            f.orb(red,(j*(.123+.025*sin(a)),1.788+.026*cos(a),-.021),(.014,.022,.012),10,8,rot=(0,0,-a*j))
        f.orb(gold,(j*.123,1.79,-.037),.013)
        f.line(gold,[(j*.089,1.777,.052),(j*.174,1.838,.077)],(.004,.006))
        f.orb(gem,(j*.179,1.842,.076),(.017,.012,.013))
        f.line(gold,[(j*.172,1.838,.071),(j*.176,1.689,.071)],.0018)
        for i in range(3):f.orb(ivory if i%2 else gem,(j*.176,1.695+i*.014,.071),(.005,.009,.005))
    f.make()
def ascetic():
    f=Form("Monk")
    f.orb(face,(0,1.704,.016),(.108,.111,.119),32,21)
    f.make()
    beads=Form("Beads")
    for j in range(37):
        a=tau*j/37
        beads.orb(tea if j%9 else gold,(.151*sin(a),1.396+.119*cos(a),.181*cos(a)-.03),.021,10,7)
    beads.line(tea,[(0,1.284,-.202),(0,1.185,-.16)],.009)
    beads.orb(gold,(0,1.184,-.159),.016)
    beads.make()
def basket():
    f=Form("Basket")
    f.profile(tea,[(1.083,.137,.12,.268),(1.423,.199,.182,.317),(1.506,.183,.162,.326)],28)
    for j in range(16):
        u=j/16
        f.hoop(fawn if j%4 else tea,(0,1.087+u*.394,.268+.056*u),1,.011,28,(.141+.064*u,.122+.065*u))
    for j in range(18):
        a=tau*j/18
        f.line(tea,[(.141*sin(a),1.091,.268+.123*cos(a)),(.203*sin(a),1.489,.324+.183*cos(a))],.009,6)
    for s in [-1,1]:
        lock(f,tea,[(s*.106,1.101,-.123),(s*.176,1.434,-.115),(s*.163,1.482,.055),(s*.134,1.302,.256)],(.017,.019))
    for j in range(23):
        a=tau*j/23
        f.orb(moss if j%3 else ivory,(.137*sin(a),1.517+.09*sin(4*a),.315+.116*cos(a)),(.028,.161,.043),8,5,rot=(.348*cos(a),0,.49*sin(a)))
    f.make()
def beard():
    f=Form('Beard')
    for s in [-1,1]:
        for i in range(8):
            x=s*(.006+.006*i)
            lock(f,grey if i%3 else ivory,[(x,1.557,-.113+i*.002),(x*.91,1.498,-.143),(x*.55,1.392+.009*i,-.174)],(.009,.0004))
        lock(f,grey,[(s*.003,1.591,-.126),(s*.038,1.58,-.111),(s*.05,1.532,-.125)],(.009,.003))
    f.make()
def mask():
    f=Form('Veil')
    f.profile(dark,[(1.511,.082,.12,-.008),(1.587,.098,.147,-.007),(1.624,.105,.154,0)],36)
    f.hoop(tea,(0,1.622,0),1,.003,32,(.106,.155))
    f.make()
    f=Form('Crown')
    for s in [-1,1]:
        f.line(gold,[(s*.057,1.8,.04),(s*.094,1.871,.074),(s*.097,1.968,.123)],[.017,.026,.001])
        f.line(steel,[(s*.046,1.8,.062),(s*.019,1.912,.09),(0,1.986,.108)],[.018,.014,.003])
    f.orb(gem,(0,1.89,.064),(.023,.04,.017))
    f.make()
scholar();flower();ascetic();basket();beard();mask()
save("qingxi/costumes.blend")
