"""An original pentatonic cue, with plucked strings, flute, wind and Foley."""
from pathlib import Path
import subprocess, wave
import numpy as np
from scipy.signal import butter, sosfilt
from math import pi

DEST=Path(__file__).resolve().parents[1]/'game/assets/audio'
TEMP=DEST.parents[2]/'dist/work'
DEST.mkdir(exist_ok=True,parents=True)
TEMP.mkdir(exist_ok=True,parents=True)
R=32000
rng=np.random.default_rng(310)
def clock(sec): return np.arange(round(sec*R))/R
def bell(t,rate):return np.exp(-t*rate)*(1-np.exp(-t*220))
def wind(t,lo,hi):
    r=sosfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))
    return r/np.std(r)
def note(n):return 440*2**((n-69)/12)
def pluck(n):
    t=clock(3.6)
    f=note(n)
    a=t*2*pi*f+.292*(1-np.exp(-t*32))
    sound=sum(k**(-1.18)*np.sin(a*k*(1+.00025*k*k)+.12)*bell(t,1.43+.34*k) for k in range(1,11))
    sound+=wind(t,760,3270)*.068*bell(t,26)
    return sound
def flute(n,d):
    t=clock(d)
    a=2*pi*note(n)*t-.31*np.sin(t*31)-2.5*(1-np.exp(-t*16))
    x=np.sin(a)+.173*np.sin(2*a)+.1*np.sin(a*3)+.066*wind(t,812,2901)
    return x*np.sin(pi*t/d)**.68
def hit(t,f):
    return np.sin(2*pi*f*(t-.053*np.exp(-t*28)))*bell(t,9)
def write(name,a,level=.8,loop=False):
    a=np.nan_to_num(a)
    a=a/(np.max(np.abs(a))+.00001)*level
    a[-600:]*=np.linspace(1,0,600)
    a[:102]*=np.linspace(0,1,102)
    target=(TEMP if loop else DEST)/(name+'.wav')
    with wave.open(str(target),'w') as f:
        f.setparams((1,2,R,0,'NONE','not compressed'))
        f.writeframes((a*32766).astype('<i2').tobytes())
    if loop:
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(target),'-c:a','libvorbis','-q:a','5',str(DEST/(name+'.ogg'))],check=True)
def music(battle=False):
    beat=.417 if battle else .61
    total=clock(128*beat)
    song=np.zeros_like(total)
    def add(sound,start,g):
        start=round(start*R*beat)
        if start>=len(song):return
        sz=min(len(song)-start,len(sound))
        song[start:start+sz]+=sound[:sz]*g
    melodies=[[62,66,69,71,69,66,64,62,57],[71,74,76,74,71,69,66],[69,71,69,66,64,66,57,62],[64,66,71,69,66,64,62,54],[62,64,66,69,66,74,71,69],[78,76,74,71,69,71,66],[69,66,64,62,59,57,59,62],[59,62,66,64,62]]
    for i,melody in enumerate(melodies):
        base=16*i
        for j,tone in enumerate(melody):
            delta=[0,1.5,2,3.5,5,7,9,10.5,12][j]
            add(pluck(tone),base+delta,rng.uniform(.26,.43))
            if j%3==0 and i%2:
                add(pluck(tone-12),base+delta+.027,.19)
        for j in range(4):
            bass=[38,43,35,33][i%4]
            add(pluck(bass+[0,7,12,7][j]),base+j*4,.234)
            if battle:
                add(hit(clock(.79),60),base+j*4,.334)
                add(hit(clock(.56),78),base+j*4+2.5,.18)
                add(pluck(bass+12),base+j*4+1.5,.18)
        if i in (1,2,4,5,6):
            for j,tone in enumerate(melody[1:5]):add(flute(tone,beat*[2.1,1.38,3.,2.4][j]),base+6+[0,2.3,4,7.5][j],.105)
    echoes=np.zeros_like(song)
    for delay in [.094,.268,.421,.576,.761,.916,1.143,1.749]:echoes+=np.roll(song,int(R*delay))*(.18*np.exp(-delay*.81))
    return song+echoes+.009*wind(total,136,726)
def duelling_cues():
    """Attack transients with short tails, leaving gaps for repeated inputs."""
    global rng
    rng=np.random.default_rng(8920)
    t=clock(1.1)
    def ring(frequencies,release):
        return sum(np.sin(2*pi*t*f+.13*np.sin(64*t))*bell(t,release+i*.95)*w
                   for i,(f,w) in enumerate(frequencies))
    def air(center,width,low,high):
        return wind(t,low,high)*np.exp(-((t-center)/width)**2)
    warn=ring([(1174,.58),(1760,.26),(3499,.083)],16)+air(.024,.017,3100,6600)*.106
    write('cue',warn,.51)
    dry=wind(t,2470,8100)*bell(t,64)
    wood=wind(t,257,877)*bell(t,32)
    clash=ring([(684,.41),(956,.45),(1976,.51),(3088,.25),(4894,.14),(6048,.041)],6.8)
    write('deflect',clash+.69*dry+.26*hit(t,124)+np.roll(clash,2554)*.18,.92)
    write('brace',wood*.74+dry*.47+ring([(380,.69),(453,.21),(1238,.29)],18),.71)
    swing=air(.062,.048,820,2950)+.63*air(.093,.063,240,759)
    write('pursuit',swing+.11*np.sin((1063*t-1080*t*t)*2*pi)*bell(t,6),.73)
    after=ring([(659,.379),(987,.23),(1479,.13),(2960,.07)],5.41)
    write('evade',.66*air(.144,.118,252,1120)+after+.53*np.roll(after,3644),.66)
    crush=hit(t,58)+.71*hit(t,94)+.62*dry+.62*wood+.45*clash
    write('weight',np.tanh(1.4*crush)+.13*np.roll(crush,2900),.9)
    write('final',np.tanh(crush)+np.roll(.55*clash,1250)+np.roll(.33*crush,3840)+.16*air(.241,.19,89,1200),.95)
    sweep=np.sin(2*pi*t*(155+775*t))
    write('gather',.42*air(.202,.14,284,1251)+.29*sweep*np.exp(-((t-.249)/.094)**2)+after*.5,.74)


if __name__ == '__main__':
    import sys
    duelling_cues()
    if '--duel-only' in sys.argv:
        sys.exit(0)
    rng=np.random.default_rng(310)
    write("valley",music(),.78,True)
    write("encounter",music(True),.76,True)
    t=clock(.54)
    write('step',wind(t,95,558)*bell(t,29)+.37*wind(t,1650,4260)*bell(t,23)+hit(t,92)*.91)
    write('wood',hit(t,119)+.5*hit(t,192)+.23*wind(t,700,2811)*bell(t,22))
    write('water',wind(t,458,4378)*bell(t,7)+np.sin(t*2*pi*(483+t*811))*bell(t,14))
    write('strike',hit(t,87)+wind(t,224,870)*bell(t,19)+1.25*wind(t,1475,8121)*bell(t,28))
    write('dash',wind(t,394,1414)*np.exp(-((t-.103)/.084)**2))
    write('slash',wind(t,1179,4896)*np.exp(-((t-.072)/.063)**2)+wind(t,303,1608)*np.exp(-((t-.133)/.088)**2))
    t=clock(1.39)
    write('chime',sum(np.sin(2*pi*t*f)*bell(t,3+f/723) for f in [788,1194,1813,3113,3885])+wind(t,5500,12030)*bell(t,28))
    write('wind',np.sin((171+211*t)*t*2*pi)*bell(t,5)+wind(t,478,2541)*bell(t,9)*.37)
    write('bird',np.sin(t*2*pi*(2814-1650*t)+2.2*np.sin(316*t))*(bell(t,16)+.46*bell(np.maximum(0,t-.18),25)))
    write('ui',pluck(74)[:R]+pluck(81)[:R]*.44)
    write('good',pluck(62)+.87*np.roll(pluck(69),4333)+.71*np.roll(pluck(74),8760))
    for i in range(3):write('string'+str(i+1),pluck([62,66,69][i]))
    write('ultimate',wind(t,400,3881)*bell(t,5)+sum(.25*np.sin(2*pi*t*f)*bell(t,2.4) for f in [293,587,882,1322,2644]))

