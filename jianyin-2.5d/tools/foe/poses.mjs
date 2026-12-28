import { arms, step } from '../hero/gait.mjs';
import { swordKeys } from '../hero/strokes.mjs';
import { rad, lerp, clamp, polar } from '../hero/parts.mjs';
import { PURSUIT as P, BOUT as B } from '../../src/data/foe-motion.js';
import { STRIDE } from '../../src/data/hero-motion.js';
import { PITCH } from '../../src/engine/common.js';

const staff = (angle, span) => hand => polar(hand,span,angle);
const isHeavy = key => key === 'chief' || key === 'raider';
const weapon = { scout: 'bow', raider: 'staff', lady: 'fist', xie: 'sword', youth: 'dagger' };

export function walk(key,dir,run,i) {
  const depth = dir !== 'side', heavy = isHeavy(key);
  const j = (i+8)%16, t = i/8*Math.PI;
  const wave = Math.cos(t), sway = Math.sin(2*t-.18);
  const pace = run ? 'run' : 'walk', len = P[pace];
  const lift = depth ? P.depth[run] : 0;
  const foot = (n,s) => {
    const [dx,dy,angle] = step(n,!!run);
    const x = dx*len/STRIDE[pace];
    if (depth) {
      const z = (dir === 'front' ? 1 : -1)*x*Math.sin(PITCH)/.93;
      return [s*29+x*.012,492-lift+z-dy*.24,angle*.08];
    }
    const pitch = angle*.59;
    return [x,495-dy*.7-(pitch>0 ? Math.sin(pitch*rad)*49 : -pitch*.9),pitch];
  };
  const arm = n => {
    const [a,b] = arms[run][n];
    const amount = depth ? .26 : heavy ? .42 : .64;
    return [lerp(177,a,amount),lerp(run ? 112 : 143,b,amount)];
  };
  const [upper,lower] = arm(i), [counter,fold] = arm(j);
  const lean = depth ? .55*Math.sin(t) : run ? 8.4+1.95*Math.sin(2*t+.46) : 3.3+Math.sin(2*t+.36);
  const ang = P.rest[weapon[key] || 'saber'] || 0;
  const v = {
    x: depth ? 2.7*Math.sin(t) : 2*Math.sin(2*t),
    y: (run ? 226 : 219)+(run ? 10 : 4)*sway-lift*.16,
    turn: (run ? -.55 : -.3)*wave, lean,
    front: foot(i,-1), back: foot(j,1),
    tail: (run ? 14 : 5)+5*Math.sin(2*t-1.07)-wave*3,
    scarf: (run ? 8 : 0)+6*Math.sin(2*t-1.23), depth: lift*.78,
    upper,lower,wrist: ang/rad-lower,counter,fold: fold-(run ? 19 : 9),
  };
  if (key === 'raider') {
    v.upper = 164+9*wave;
    v.lower = 111+6*wave;
    v.two = staff((ang+P.sway.staff*Math.cos(t-.45))/rad,49);
  }
  return v;
}

// 关键点依次是腰的横纵、前压、转肩、两脚、提脚量、两节持械臂、刃角和辅助手臂。
// 站定时重心在两脚之间；戒备只把前脚探出半步，不拿蓄力帧充当待机。
export function stance(key,ready) {
  const heavy=isHeavy(key);
  const shade=key==='lady' || key==='xie';
  const spread=(heavy ? 55 : shade ? 37 : 42)+(ready ? 11 : 0);
  const hand=key==='scout' ? [154,123] : key==='raider' ? [158,110] :
    ready ? [164,108] : [170,144];
  const v={
    x:0, y:(heavy ? 216 : 215)+(ready ? 5 : 0), lean:ready ? 2.1 : .55, turn:.1,
    upper:hand[0],lower:hand[1], counter:ready ? 175 : 170, fold:ready ? 150 : 173,
    front:[spread,495], back:[-spread,483], tail:0, scarf:-6, wrist:0, still:true,
  };
  if(key==='raider') v.two=staff((ready ? P.rest.staff : P.peace.staff)/rad,52);
  return v;
}
const ready = [0,214,2,.15,57,-51,0,0,161,113,79,189,141];
const raised = [-13,247,-3,-.3,82,-88,12,0,112,26,-33,146,95];
const crouch = [-17,258,3,-.52,92,-110,0,0,207,119,114,146,88];
const reach = [21,251,14,.89,132,-105,0,0,98,86,88,230,169];
const fold = [9,245,8,.35,105,-92,0,7,147,118,121,205,161];
const curves = {
  stab: [
    [0,ready],[3,crouch],[5,[-5,269,6,-.6,121,-107,14,0,202,78,85,138,67]],
    [6,[27,276,20,.97,162,-137,0,0,106,101,94,246,182]],
    [7,[32,275,21,1,155,-147,0,0,109,102,97,250,188]],
    [9,[12,257,12,.42,119,-117,0,15,154,88,86,225,142]],[11,fold],[13,ready],
  ],
  flick: [
    [0,ready],[3,crouch],[5,[1,272,8,0,115,-108,8,0,170,139,146,157,88]],
    [6,[20,260,17,.93,133,-131,0,0,119,96,90,219,172]],
    [8,[16,230,9,.78,118,-120,0,7,79,47,21,237,157]],
    [10,[7,221,5,.46,103,-87,0,13,105,50,24,216,148]],[13,ready],
  ],
  shoot: [
    [0,[0,225,1,.4,63,-59,0,0,147,133,31,180,147]],
    [2,[-4,233,1,.61,87,-79,11,0,126,99,13,188,98]],
    [4,[-9,235,-2,.96,107,-94,0,0,98,76,4,204,63]],
    [5,[-11,232,-3,1,108,-97,0,0,94,77,2,216,55]],
    [6,[-4,234,1,1,108,-97,0,0,90,80,1,226,37]],
    [8,[0,239,4,.85,103,-87,0,0,101,85,7,230,58]],
    [13,[0,225,1,.4,63,-59,0,0,147,133,31,180,147]],
  ],
  shove: [[0,ready],[4,crouch],[6,reach], [8,fold],[13,ready]],
  pole: [
    [0,[0,229,3,.1,66,-68,0,0,163,110,28,183,120]],
    [3,[-12,256,-3,-.46,85,-102,10,0,194,61,39,166,92]],
    [5,[4,262,8,.07,134,-119,10,0,148,93,74,178,102]],
    [6,[18,268,14,.46,142,-125,0,0,131,99,91,200,134]],
    [8,[21,270,16,.6,138,-128,0,0,140,120,112,201,136]],
    [11,[9,252,9,.44,110,-102,0,11,152,108,79,210,144]],[13,ready],
  ],
  smash: [
    [0,ready],[2,[-14,260,5,-.47,87,-106,0,0,184,92,46,137,100]],
    [4,[-4,225,-4,-.26,118,-94,49,30,86,18,-39,133,81]],
    [5,[7,244,8,.04,135,-107,22,17,98,52,34,179,98]],
    [6,[19,280,18,.48,159,-135,0,0,132,116,117,221,137]],
    [7,[25,285,20,.56,163,-143,0,0,139,123,127,227,155]],
    [9,[22,277,17,.57,153,-137,0,0,146,121,125,219,148]],[11,fold],[13,ready],
  ],
  cast: [
    [0,ready],[2,[-6,239,2,-.45,75,-73,7,0,193,81,43,125,88]],
    [4,[-12,244,-4,-.67,90,-88,0,0,211,54,-19,128,95]],
    [5,[1,244,3,.04,109,-96,10,0,151,64,10,169,123]],[6,reach],
    [8,[23,249,13,1,127,-114,0,0,106,115,121,249,200]],[11,fold],[13,ready],
  ],
  palm: [
    [0,ready],[4,[-12,253,-2,-.48,84,-95,0,0,194,67,53,163,81]],
    [5,[1,253,5,.25,103,-96,13,0,144,72,55,169,79]],[6,reach],
    [8,[24,258,16,1,137,-112,0,0,99,90,92,178,71]],[11,fold],[13,ready],
  ],
  invoke: [
    [0,ready],[2,[-8,245,3,-.22,82,-85,0,0,183,67,31,157,94]],
    [4,raised],[6,[3,221,1,.62,102,-95,0,0,69,38,9,214,169]],
    [8,[7,226,4,.76,101,-94,0,0,87,51,26,234,174]],
    [10,[9,236,9,.7,95,-84,0,0,121,79,70,213,135]],[13,ready],
  ],
};

function rowAt(curve,i) {
  const [j,a] = curve.findLast(([k]) => k<=i), next = curve.find(([k]) => k>i);
  return next ? a.map((v,n)=>lerp(v,next[1][n],(i-j)/(next[0]-j))) : a;
}

export function attack(key,clip,i) {
  const use = curves[clip];
  // 长剑沿用主角练剑时的四式。刀锋更重，二式反撩，匕首先收至肋下。
  const keyAt = n => use ? rowAt(use,n) : swordKeys(B.shared[clip], n<6 ? n*.85 : 5+(n-6)*8/7);
  const [x,y,lean,turn,fx,bx,up,rear,upper,lower,blade,counter,fold] = keyAt(i);
  const last = keyAt(Math.max(0,i-2));
  const speed = x-last[0], wake = last[2]*.68+speed*.29;
  const v = {
    x,y:215+(y-215)*.74,lean,turn,front:[fx*.94,495-up*.72,-up*.42],back:[bx*.94,495-rear,rear*.43],
    upper,lower,counter,fold,tail:clamp(wake,-5,20),scarf:clamp(wake*1.4,-12,30),
    wrist: use ? blade-lower : blade,
  };
  if (key === 'raider') v.two = staff(lower+v.wrist,clip === 'pole' ? 54 : clip === 'rise' ? -47 : 46);
  if (clip === 'shoot' && i<6) {
    const back = (.272+(B.bowPull[i]||0))/.004;
    v.two = hand => polar(hand,-back,90+blade);
    v.draw = true;
  }
  if (clip === 'shove') v.wrist = 27-lower;
  return v;
}
