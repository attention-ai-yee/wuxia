"""Check production inputs, outcomes, and foot travel in a standalone UE run."""
import json
import math
import re
import sys
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / 'dist/work/ue5/duel'
EVENT = re.compile(r'\[Sword\] EVENT (\d+) what=(\d+) amount=(\d+) HP=(\d+):(\d+)')
CODES = ('swing','hit','clash','counter','guard','wound','break','dash','evade','chase','finish',
         'wind','cue','riposte','enrage','charge','charged','ultimate','tonic','low_qi','low_focus',
         'win','loss','cover','empty','full')


def assess_knees(log, route, rows):
    angles={int(row[0]):tuple(map(float,row[1:])) for row in
            (line.split() for line in re.findall(r'\[Sword\] KNEE (.+)',log))}
    assert len(angles)>=len(rows)-2, 'Skeletal pose samples missing'
    report={}

    def straight(label,frames):
        samples=[angles[i] for i in frames if i in angles]
        assert samples, (label,'no frames')
        worst=max(max(sample) for sample in samples)
        assert worst<.15,(label,worst)
        report[label]={'frames':len(samples),'max_bend_deg':round(worst,4)}

    straight('initial', range(9,19))
    if route=='Stance':
        assert len(rows)>264 and 'Light1' in {row[2] for row in rows}
        straight('after_stopping',range(42,102))
        straight('after_cut',range(121,156))
        straight('holding_guard',range(161,164))
        straight('after_guard',range(173,215))
        straight('face_off',range(222,229))
        straight('return',range(254,len(rows)-1))
    # Both fighters must stand again on the score screen, including the
    # player who lost. Allow the short bow and blend before taking samples.
    result=[i for i in range(15,len(rows)-1) if all(r[1] in ('3','4') for r in rows[i-14:i+1])]
    if result: straight('score_screen',result)
    if route=='Walk':
        for name,begin,end,threshold in [('walk',49,110,12.),('trot',130,165,19.),('sprint',188,220,25.)]:
            angles_now=[min(angles[i][:2]) for i in range(begin,end+1)]
            assert median(angles_now)<threshold,(name,angles_now)
            assert min(angles_now)<10.,(name,angles_now)
            report[name]={'frames':len(angles_now),'straighter_leg_median_deg':round(median(angles_now),2),
                          'min_bend_deg':round(min(angles_now),2)}
        if len(rows)>350: straight('after_run',range(342,len(rows)-1))
    return report


def assess_flow(log,events):
    # Post-animation world-space samples taken after movement, at 30 Hz.
    # Keep the contact frames from the previous release and verify the hilt
    # against the actor's changing facing rather than a fixed world axis.
    frames=[line.split('[Sword] MOTION ')[1].split() for line in log.splitlines() if '[Sword] MOTION ' in line]
    assert len(frames)>=435 and all(int(r[0])==i and len(r)==37 for i,r in enumerate(frames))
    yaw=[float(r[2]) for r in frames]
    root=[tuple(map(float,r[4:7])) for r in frames]
    speed=[0.]+[math.dist(a[:2],b[:2])*.30 for a,b in zip(root,root[1:])]
    blade=[tuple(float(row[j+3])-float(row[j]) for j in range(28,31)) for row in frames]
    assert all(abs(math.hypot(*v)-121.1)<.12 for v in blade)
    carry={}
    for phase,a,b in [('standing',20,30),('slow',46,63),('jog',101,119),('sprint',164,179),('stop',222,232)]:
        forward=[blade[i][0]*math.cos(math.radians(yaw[i]))+blade[i][1]*math.sin(math.radians(yaw[i]))
                 for i in range(a,b)]
        down=[-blade[i][2] for i in range(a,b)]
        assert min(forward)>45 and min(down)>22, (phase,forward,down)
        carry[phase]=[round(min(forward),1),round(min(down),1)]
    for first,stop in [(30,65),(87,210),(234,277)]:
        assert 0 < speed[first] < speed[first+2] < speed[first+7]
        assert speed[stop] > speed[stop+2] and max(speed[stop+8:stop+10])<.04
    turn=[(yaw[i]-yaw[i-1]+180.)%360.-180. for i in range(180,194)]
    assert abs(abs(sum(turn))-180.)<2 and max(map(abs,turn))<24.5
    assert abs(turn[0])<abs(turn[5]) and abs(turn[-1])<2.
    assert min(speed[180:191])<1. and max(speed[197:206])>6.75
    swings=[i for i,name,*_ in events if name=='swing']
    assert swings==[255,317,369,381],swings
    assert speed[251]>3.0 and min(speed[251:261])>1.15
    assert speed[365]>6.0 and min(speed[365:374])>2.2
    assert speed[306]>3.0 and max(speed[312:318])<.12
    return dict(swing_frames=swings,forward_and_drop_cm=carry,
                turn_degrees=round(abs(sum(turn)),2),max_yaw_step=round(max(map(abs,turn)),2),
                cut_entry_m_s=round(speed[251],2),sprint_cut_entry_m_s=round(speed[365],2))


def check(path):
    log = (path / 'game.log').read_text(encoding='utf-8',errors='replace')
    route = re.search(r'-JianTest=(\w+)',log)[1]
    assert not any(word in log for word in ('Fatal error:', 'Assertion failed:', 'Ensure condition failed',
                                              'LogAudioMixer: Error:', '[Sword] Missing sound',
                                              'Error: Failed to load')), path
    assert '[Sword] READY' in log and 'LogExit: Exiting.' in log
    rows = [line.split('[Sword] FRAME ')[1].split() for line in log.splitlines() if '[Sword] FRAME ' in line]
    assert rows and all(len(row)==28 and int(row[0])==n for n,row in enumerate(rows)), path
    assert all(0<=int(row[4])<=150 and 0<=int(row[5])<=970 and all(0<=float(row[n])<=100.001 for n in (6,7,8)) for row in rows)
    events = [(int(n),CODES[int(k)],int(d),int(h),int(r)) for n,k,d,h,r in EVENT.findall(log)]
    kinds = {e[1] for e in events}
    records = dict(frames=len(rows),day='SparNight' not in log.split('[Sword] READY')[1].splitlines()[0],
                   route=route,hit_events=len([e for e in events if e[1]=='hit']),events=sorted(kinds))
    records['knees']=assess_knees(log,route,rows)
    if route=='Flow':
        records['flow']=assess_flow(log,events)
    if route=='Footwork':
        assert '[Sword] START' in log and '[Sword] ROAM' in log and rows[-1][1]=='0'
        assert any(e[1]=='hit' and e[0]>280 for e in events)
    if route in ('Practice','Loadout','Master'):
        assert 'VICTORY' in log and {'win','counter','evade','chase','break','finish','ultimate'}<=kinds, kinds
        records['result'] = log.split('[Sword] VICTORY ')[1].splitlines()[0]
        if route=='Master':
            assert rows[45][5]=='970' and 'enrage' in kinds
        if route=='Loadout':
            assert 'inner=1 sword=1' in log and rows[45][4]=='120'
        if route=='Practice' and len(rows)>487:
            assert log.count('[Sword] START ')==2 and '[Sword] ROAM' in log
            assert rows[450][4:9]==['150','310','100','100.0','0'] and rows[488][1]=='0'
    if route=='Lose':
        assert 'DEFEAT' in log and rows[-1][4]=='0' and rows[-1][1]=='4'
    if route=='Charge':
        assert {'charged','break','finish'}<=kinds
        assert [e[2] for e in events if e[1]=='hit'][:2]==[59,93]
    if route=='Guard':
        assert [e[2] for e in events if e[1]=='guard'][:2]==[4,4]
        assert 'tonic' in kinds and 'counter' not in kinds
    if route=='Light':
        assert {'hit','wound','dash','ultimate','tonic'}<=kinds
        assert any(n>=263 and d==112 for n,kind,d,*_ in events if kind=='hit')
    if route=='Keys':
        assert '[Sword] ROAM' in log and {'Light1','Light2','Light3','Heavy','Guard'}<={r[2] for r in rows}
    if route in ('Inn','Roof','Hop'):
        base = float(rows[84][14])
        height = (float(rows[-1][14])-base)*.01
        top = (max(float(row[14]) for row in rows)-base)*.01
        assert rows[-1][2]=='Idle' and {'DoubleJump','Jump'}<={r[2] for r in rows}
        assert abs(float(rows[-1][14])-float(rows[-22][14]))<.2
        if route=='Hop': assert abs(height)<.08 and 2.1<top<2.9
        if route=='Roof': assert 3.3<height<5.1 and float(rows[-1][12])>700
        if route=='Inn': assert 6.5<height<8.8 and float(rows[-1][12])< -700
        records.update(land_m=round(height,2),apex_m=round(top,2))
    if route=='Walk':
        assert {'Travel','Trot','Sprint'}<={r[2] for r in rows}
        # Ankle sample from the previous completed skeletal evaluation. Measure
        # only flat mid-stance. The toe and heel intentionally pivot at the ends.
        steps={}
        for name,start,end,plant in [('walk',46,110,.542),('trot',130,167,.292),('sprint',184,221,.174)]:
            residual=[]; speeds=[]
            for i in range(start,end):
                a,b=rows[i],rows[i+1]
                speeds.append(abs(float(a[13])-float(b[13]))*.3)
                for index,offset in [(18,.5),(21,0)]:
                    cycle=(float(rows[i-1][27])+offset)%1.
                    if .022<cycle<plant-.062:
                        residual.append(math.hypot(float(a[index])-float(b[index]),float(a[index+1])-float(b[index+1])))
            assert residual and median(residual)<1.25,(name,residual)
            steps[name]={'forward_m_s':round(median(speeds),3),'stance_samples':len(residual),
                         'median_ankle_drift_cm_per_frame':round(median(residual),3)}
        records['stride']=steps
    (path/'check.json').write_text(json.dumps(records,indent=2),encoding='utf8')
    return records


if __name__=='__main__':
    results = {}
    for name in sys.argv[1:]:
        results[name]=check(LAB/name)
        print(name,results[name])
    if not results:
        raise SystemExit("Pass one or more labels from spar_check.ps1")
