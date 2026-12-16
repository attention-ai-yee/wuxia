"""Modular Jiangnan timberwork. Each building is an editable Blender file."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
def start():
    global wood,rose,ink,gilt,stone,tile,wall,rice,cream,slab,rust,twig,lacquer,blue,red,green
    setup()
    wood=material("Cedar","804329",.64,texture="cedar.jpg")
    rose=material("Lacquer","792719",.49)
    ink=material("Ebon","2c2020",.76)
    gilt=material("Foil","c68d46",.4,.45)
    stone=material("CarvedStone","777872",.89)
    tile=material("Tile","465461",.78,texture="slate.jpg")
    slab=material("Ceramic","253641",.57)
    wall=material("Lime","f1dfc0",.8,texture="stucco.jpg")
    rice=material("Paper","ffc477",.77,0,.32)
    cream=material("Tea","edd8a3",.65)
    rust=material("Russet","a54528",.58)
    twig=material("Branch","49332a",.78)
    lacquer=material("Glaze","526f6c",.34)
    blue=material("Indigo","21455a",.81)
    red=material("Wax","ae3324",.77)
    green=material("Green","407159",.78)
def beam(f,m,a,b,r,sides=8):f.line(m,[a,b],r,sides)
def post(f,x,z,y,h,k=1):
    f.profile(stone,[(y,.258*k,.258*k,z,x),(y+.09,.258*k,.258*k,z,x),(y+.118,.218*k,.218*k,z,x),(y+.23,.252*k,.252*k,z,x),(y+.285,.216*k,.216*k,z,x),(y+.33,.178*k,.178*k,z,x)],12)
    beam(f,wood,(x,y+.3,z),(x,y+h,z),(.151*k,.121*k),16)
    for dy in [.335,.377,h-.49,h-.21]:
        f.hoop(ink,(x,y+dy,z),.153*k,.016,16)
def roof(f,y,w,d,h,mid=0):
    # Both sweeps use the same analytic eave, seams follow the tiles.
    for s in [-1,1]:
        def pt(u,v,bias=0):
            a=u*2-1
            return (a*w*(1-.085*v),y+h*(.41*v+.59*v*v)+.51*a**6*(1-v)+bias,s*d*(1-v)+mid)
        f.grid(tile,38,10,pt,uv=lambda u,v:(u*6,v*2),flip=s==1)
        for j in range(2):
            f.grid(wood,38,1,lambda u,v:pt(u,.015+j*.014,-v*.156))
        count=int(w*10)
        for j in range(count+1):
            u=j/count
            f.line(slab if j%4 else tile,[pt(u,i/8,.031) for i in range(9)],.054,7)
            x,b,z=pt(u,0)
            f.line(slab,[(x,b,z-.088*s),(x,b,z+s*.068)],.078,9)
            if j%2==0:f.line(gilt,[(x,b,z+.071*s),(x,b,z+.077*s)],.025,7)
        for j in range(1,11):
            f.line(slab,[pt(i/30,j/11,.019) for i in range(31)],.012,4)
        for j in [0,1]:
            p=[pt(j,i/10,.05) for i in range(11)]
            f.line(slab,p,.114,8)
            x,b,z=p[0]
            f.line(slab,[(x*1.074,b+.377,z+.24*s),(x*1.04,b+.122,z+.177*s),p[0],p[1]],[.006,.084,.114,.068],8)
            f.line(gilt,[pt(j,i/10,.142) for i in range(11)],.027,6)
            f.grid(ink,1,10,lambda u,v:(pt(j,v)[0],pt(j,v)[1]-.211*u,pt(j,v)[2]))
    beam(f,slab,(-w*.959,y+h,mid),(w*.959,y+h,mid),.136,12)
    for s in [-1,1]:
        f.line(slab,[(s*w*.84,y+h,mid),(s*w*.92,y+h+.192,mid),(s*w*.96,y+h+.49,mid)],[.16,.126,.032],10)
        f.orb(gilt,(s*w*.93,y+h+.181,mid),(.072,.054,.133))
        for j in range(3):f.orb(slab,(s*(w*.91-.21*j),y+h+.151,mid),(.084,.131,.079),8,5)
def brackets(f,x,y,z):
    for j in range(3):
        k=.12*j
        f.block(rose,(x,y+k,z),(.44+k*3.13,.117,.38+k*2.32))
        for s in [-1,1]:
            f.block(wood,(x+s*(.146+k),y+k+.068,z),(.115,.132,.59+k*2.57))
            f.block(gilt,(x+s*(.146+k),y+k+.068,z+.3+k*1.27),(.073,.062,.018))
    for s in [-1,1]:
        beam(f,wood,(x,y-.441,z),(x+s*.691,y+.205,z),.073,6)
        beam(f,wood,(x,y-.441,z),(x,y+.223,z+s*.66),.074,6)
def window(f,x,y,z,width,level=0):
    f.block(ink,(x,y,z),(width+.226,1.777,.136))
    f.block(rice,(x,y,z+.078),(width,1.556,.036))
    for j in range(5):
        f.block(wood,(x+width*(j/4-.5),y,z+.131),(.047,1.645,.068))
    for j in range(7):f.block(wood,(x,y+.254*(j-3),z+.119),(width+.115,.044,.052))
    for s in [-1,1]:
        f.block(rose,(x,y+s*.847,z+.132),(width+.251,.106,.13))
        for a in [-1,1]:
            f.block(gilt,(x+width*.5*s,y+.766*a,z+.176),(.084,.079,.041))
    f.block(wood,(x,y-.96,z+.109),(width+.33,.113,.307))
    for j in [-1,1]:
        f.block(wood,(x+width*.25*j,y,z+.162),(.53,.53,.044),(0,0,.785))
        f.block(lacquer,(x+width*.25*j,y,z+.196),(.426,.426,.026),(0,0,.785))
        f.block(gilt,(x+width*.25*j,y,z+.213),(.164,.164,.023),(0,0,.785))
def inn(levels):
    start()
    f=Form("Masonry")
    f.block(stone,(0,-.254,0),(8.44,.894,6.51))
    for j in range(3):f.block(stone,(0,.131-.076*j,3.44+.31*j),(3.41,.144,.41))
    for s in [-1,1]:
        for j in range(9):f.block(stone,(s*4.12,.087,(j-4)*.712),(.242,.233,.701))
    f.make()
    for level in range(levels):
        y=.193+level*3.39
        f=Form('Hall'+str(level))
        f.block(wall,(0,y+1.55,-.34),(7.77,3.22,4.86),tile=3)
        for s in [-1,1]:
            for z in [-2.73,2.076]:
                for x in [-3.851,-1.652,1.652,3.851]:
                    f.block(wood,(x,y+1.499,z),(.156,3.017,.225))
                for dy in [.24,.51,2.66,2.92]:
                    f.block(wood,(0,y+dy,z),(7.86,.123,.168))
            for t in range(5):
                f.block(wood,(3.91*s,y+1.577,-2.65+t*1.167),(.13,3.11,.144))
            for dy in [.33,.71,2.28,2.84]:
                f.block(wood,(3.891*s,y+dy,-.339),(.169,.142,4.93))
            for a in [-1,1]:
                f.block(ink,(3.928*s,y+1.51,a*1.2-.36),(.147,1.21,1.76))
                f.block(rice,(4.023*s,y+1.51,a*1.2-.36),(.04,1.099,1.56))
                for b in range(7):
                    f.block(wood,(4.07*s,y+1.51,a*1.2-.36+(b-3)*.241),(.066,1.135,.04))
                for b in [-1,0,1]:f.block(wood,(4.076*s,y+1.51+b*.368,a*1.2-.36),(.066,.048,1.716))
            window(f,s*2.762,y+1.576,2.171,1.65)
            for i in range(2):
                x=s*(.38+.731*i)
                f.block(wood,(x,y+1.295,2.173),(.717,2.59,.127))
                f.block(ink,(x,y+.627,2.269),(.602,.898,.081))
                f.block(rose,(x,y+.627,2.32),(.516,.826,.055))
                f.block(rice,(x,y+1.827,2.271),(.602,1.179,.059))
                for j in range(4):f.block(wood,(x+.14*(j-1.5),y+1.827,2.317),(.025,1.224,.044))
                for j in range(5):f.block(wood,(x,y+1.827+.221*(j-2),2.318),(.644,.033,.049))
            f.hoop(gilt,(s*.211,y+1.024,2.352),.075,.015,18,vertical=True)
            f.orb(gilt,(s*.211,y+1.102,2.345),.037)
        for x in [-3.836,-1.692,1.692,3.836]:
            post(f,x,3.04,y,3.09,.84)
            brackets(f,x,y+2.711,3.04)
        f.block(wood,(0,y+2.738,3.014),(8.46,.184,.238))
        f.block(rose,(0,y+2.893,3.055),(8.52,.143,.195))
        for i in range(26):f.block(wood,((i-12.5)*.327,y+3.05,0),(.121,.164,7.21))
        if level:
            f.block(wood,(0,y-.077,.048),(8.53,.25,6.802))
            for i in range(25):
                x=(i-12)*.332
                f.block(rose,(x,y+.438,3.348),(.068,.813,.068))
                f.block(wood,(x,y+.414,3.354),(.29,.29,.048),(0,0,.785))
            for dy in [.119,.733,.897]:f.block(wood,(0,y+dy,3.36),(8.28,.096,.131))
        f.make()
        roof_part=Form('GlazedRoof'+str(level))
        roof(roof_part,y+3.193,4.86,3.976,1.463 if level==levels-1 else .892)
        roof_part.make()
    save('qingxi/'+('inn' if levels==2 else 'shop')+'.blend')
def archway():
    start()
    base=Form('StoneGate')
    for s in [-1,1]:
        for j in range(2):
            x=(2.84+2.77*j)*s
            h=6.5-j*1.33
            base.block(stone,(x,.28,0),(.911,.674,1.05))
            post(base,x,0,.56,h-.56,1.69)
            brackets(base,x,h-.57,0)
            for t in [-1,1]:
                beam(base,rose,(x,h-1.82,0),(x+t*.886,h-.52,0),.115)
                beam(base,wood,(x,h-1.1,0),(x,h-.31,t*1.22),.096)
                base.block(gilt,(x,h-1.21,t*.264),(.184,.242,.041))
    for j in [-1,0,1]:
        x=j*4.29;h=6.5-abs(j)*1.33
        w=2.971 if not j else 1.455
        base.block(rose,(x,h-.89,0),(w*2.08,1.007,.384))
        for dy in [h-.42,h-1.41]:
            base.block(wood,(x,dy,0),(w*2.45,.144,.535))
            for s in [-1,1]:base.block(gilt,(x,dy+.047,s*.281),(w*2.394,.029,.029))
        for i in range(-4,5):
            base.block(lacquer,(x+i*w*.189,h-.92,.212),(.359,.359,.049),(0,0,.785))
            base.block(gilt,(x+i*w*.189,h-.92,.253),(.147,.147,.038),(0,0,.785))
        if not j:
            base.block(ink,(0,h-.903,.323),(2.751,1.078,.128))
            for y in [-1,1]:base.block(gilt,(0,h-.903+y*.482,.414),(2.7,.035,.042))
        for i in range(-6,7):base.block(wood,(x+i*w*.16,h-.19,0),(.108,.139,2.731))
        part=Form("Canopy"+str(j))
        roof(part,h,w*1.28,1.57,1.098 if not j else .727)
        part.make().location.x=x
    base.make()
    save('qingxi/gate.blend')
def footbridge():
    start()
    f=Form("BridgeDeck")
    for i in range(56):
        x=(i-27.5)*25.3/56
        f.block(wood,(x,-.093,0),(.446,.175,5.042))
        for s in [-1,1]:
            beam(f,ink,(x,-.04,s*1.988),(x,.008,s*1.988),.023,6)
            if i%4==0:
                f.block(ink,(x,-.363,0),(.214,.39,5.59))
                for j in [-1,1]:
                    f.block(gilt,(x,-.363,j*2.806),(.172,.216,.025))
    f.make()
    for s in [-1,1]:
        f=Form('Balustrade'+str(s))
        for j in range(15):
            x=(j-7)*1.775
            y=.973 if j%2 else 1.183
            f.block(rose,(x,.48,s*2.437),(.192,y+.17,.191))
            f.block(wood,(x,y+.072,s*2.437),(.248,.09,.25))
            f.block(gilt,(x,y+.029,s*2.437),(.231,.041,.23))
            f.orb(stone,(x,y+.198,s*2.437),(.126,.116,.126))
            if j not in (0,14) and j%2:
                f.block(wood,(x,-10.11,s*2.043),(.29,19.29,.29))
                for t in [-1,1]:
                    beam(f,wood,(x,-1.86,2.043*s),(x+t*1.383,-.49,2.043*s),.138)
            if j<14:
                for n in range(5):
                    f.block(wood,(x+.291*(n+1),.481,s*2.435),(.048,.54,.069))
                for h in [.192,.729,.936]:f.block(wood,(x+.886,h,s*2.43),(1.776,.102,.115))
                f.block(ink,(x+.886,-.312,2.215*s),(1.811,.32,.333))
        f.make()
    save('qingxi/bridge.blend')
if __name__=='__main__':
    inn(2);inn(1);archway();footbridge()
