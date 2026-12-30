import { respond, bindStroke, recoverStride } from './exchange.js';
import { passBlade, waistPose } from './swordCarry.js';
import { T } from '../engine/fx.js';
import { clamp, lerp, PITCH, STRETCH } from '../engine/common.js';
import { GAIT } from '../data/rules.js';
import { HEM } from '../data/timing.js';
import { CUT, STRIDE, HOLD, TRAIL, LOW_SWORD, DETAIL } from '../data/hero-motion.js';
import { archeryPose, carrying, restAngle, restPose } from './heroGrip.js';

const tau = 2 * Math.PI;
const loop = n => n - Math.floor(n);
function ease(value) {
  const u = clamp(value, 0, 1);
  return u*u*(3-2*u);
}

function strideSample(frame) {
  const exact = Math.round(frame * DETAIL.parts) / DETAIL.parts;
  const whole = Math.round(exact);
  return {
    i: whole % STRIDE.count,
    part: (exact - whole) * DETAIL.parts + DETAIL.parts / 2,
    sample: exact,
  };
}

function facingView(dir,z,prev) {
  if (dir!=='side' || Math.abs(z)<(prev?.oblique?DETAIL.turnOut:DETAIL.turnIn)) return;
  return z>0?'toward':'away';
}

const carryView=pose=>pose.oblique ? (pose.oblique==='toward'?'front':'back') : pose.dir;

// 一步只换一次支撑脚。地面位移推动相位，剩下不足一帧的距离交给脚下。
// 折返与急停的受力过程沿用移动系统已经算好的速度，不挪角色的世界坐标。
function travel(a, prev, dt, distance, k, tall) {
  // 攻击结束后战斗面向会保留片刻。脚步跟随实际速度，不让人物倒滑。
  const angle = a.ma ?? (a.face < 0 ? Math.PI : 0);
  const z = Math.sin(angle), x = Math.cos(angle);
  // 锁定刚结束时，逻辑朝向可能还留在上一拍。纵行不能把侧面双腿压到一起。
  const free = (a.faceHold>0 || (a.dir==='side' && Math.abs(z)>.82)) && !a.shade && !(a.dashT>0);
  const dir = free ? (Math.abs(z) < .78 ? 'side' : z > 0 ? 'front' : 'back') : a.dir || 'side';
  const side = dir === 'side', run = +(a.pose === 'run');
  const face = side ? (free ? Math.sign(x) : a.face) : 1;
  const kind = run ? 'run' : 'walk';
  const oblique=facingView(dir,z,prev);
  const len=DETAIL.length[run], speed=dt ? Math.abs(distance)/dt : 0;
  const cycle = Math.max(len, speed / k / GAIT[kind]);
  const start = !prev?.moving;
  const turning = !start && (prev.dir !== dir || prev.face !== face);
  const age = start || turning ? 0 : prev.age + dt;
  const ramp = start ? STRIDE.start : turning ? STRIDE.steer : prev.ramp;
  const gain = a.shade || a.dashT > 0 ? 1 : ease(age / ramp);
  if (!a.shade && dt > 0) {
    // 起步从屈膝承重处开始。半途折返或闪避保留已经走过的相位。
    const plant = prev?.reverse ? STRIDE.count/2 - DETAIL.stop.side : DETAIL.stop.side;
    const from = start && !a.dashT && !prev?.brake ? (side && !oblique ? plant : DETAIL.stop.depth) / STRIDE.count :
      start && prev?.brake && prev.sample !== undefined ? prev.sample / STRIDE.count : a.gait || 0;
    a.gait = from + distance / (cycle * k);
  }
  // 只取当前位置的一张完整画格。以四分之一格校正支撑脚，不混合前后帧。
  const phase=loop(a.gait||0);
  const { i, part, sample:exact } = strideSample(phase * STRIDE.count);
  const ph = phase*tau, beat = 2*ph+DETAIL.beat[run];
  const poseBeat=exact*2*tau/STRIDE.count+DETAIL.beat[run];
  const y=(Math.sin(poseBeat)-Math.sin(beat))*DETAIL.bob[run];
  const moving=!a.shade && !(a.dashT>0);
  const changing=prev?.moving && prev.run!==undefined && prev.run!==run;
  const changeFor=changing ? DETAIL.transfer.duration : Math.max(0,(prev?.changeFor||0)-dt);
  let transfer;
  if (moving && changeFor>0) transfer={change:i};
  else if (moving && !run && start && !prev?.brake) {
    const stop=side && !oblique && prev?.reverse ? 1 : 0;
    transfer={stop,part:1};
  }
  const reach=moving ? Math.min(len*STRIDE.extend,cycle) : len;
  const slope=Math.sin(PITCH)/tall;
  const residual=moving ? (exact-phase*STRIDE.count)*reach/STRIDE.count : 0;
  const expand=reach/len;
  const across=Math.abs(x);
  const dx=side ? residual*across : 0;
  const dy=-residual*slope*(side ? z : dir==='back' ? -1 : 1);
  const lean=side ? -(1-gain)*STRIDE.lean[run]*(oblique?Math.SQRT1_2:1) : 0;
  // 斜向画格已按四十五度落好脚。只补转向中间的角差，以及冲刺多走的距离。
  const forward=oblique ? Math.SQRT1_2 : 1;
  const depth=oblique ? Math.sign(z)*Math.SQRT1_2 : 0;
  const step=!moving ? null : side ?
    [across*expand/forward-1,(depth-z*expand)*slope/forward,0] : [0,0,expand-1];
  const hem = side ? -(run ? HEM.trail : .02) - HEM.flutter * Math.sin(beat) :
    (run ? HEM.run : HEM.walk) * Math.sin(ph);
  const recover = prev?.drop ?? prev?.recover ?? 0;
  const belt = y-recover*(1-gain);
  // 背面握把在身前。正面换臂时握把跟随同一只手穿过远侧肩线。
  // 执剑手在近侧。手送到膝前才让剑首转入袖后，握把不会被衣摆吞掉。
  const pastSleeve = a.wpn === 'sword' && oblique!=='toward' ? Math.cos(ph) < -.82 : Math.cos(ph) > .82;
  const behind = dir === 'back' || (side ? pastSleeve : Math.cos(ph + .45) < 0);
  const carryDir=a.wpn==='sword' ? carryView({dir,oblique}) : dir;
  return {
    moving:true, dir, face, oblique, part, step, sample:exact, age, ramp, hem, recover, drive:0,
    f:STRIDE[dir][run]+i, run, changeFor, transfer,
    pace:[dx,dy,belt,lean], carry:carrying(a.wpn,carryDir,run,ph), behind,
  };
}

function keyAt(times, t) {
  const next = times.findIndex(v => v > t);
  if (next < 0) return times.length - 1;
  if (!next) return 0;
  return next - 1 + (t - times[next-1]) / (times[next]-times[next-1]);
}

// 队列从入队当拍就扣时间。只在真正出手的回调中给这一次动作记点。
// 即便动作被取消，旧回调也不能改动随后的起手。
export function strikeCue(action, form, blade = false) {
  const pose = action.motion = { form, blade, at: Infinity };
  return (repeat = false) => {
    pose.at = action.t;
    pose.repeat = repeat;
  };
}

// 普攻刚按下仍可能挂着上一式的 pose。以动作本身和这一次判定为准。
// 起手与交锋后的时间各自归一，刀、剑、拳的攻速和停帧均不由绘制层决定。
function attack(a, prev) {
  const { t, wind, dur, motion } = a.act;
  const { form, at, repeat } = motion;
  const hit = t >= at;
  const follow = repeat ? a.act.flurry * 1.55 : dur-at;
  const u = hit ? (t-at)/follow : Math.min(1, t/wind);
  const position = hit ? CUT.before.length + keyAt(CUT.after, u) : keyAt(CUT.before, u);
  const i = Math.round(position), first = CUT.first + form * CUT.count;
  const drive = hit ? CUT.push * (1-ease(u/.65)) : CUT.load * Math.sin(u * Math.PI);
  const hem = hit ? -.038 * Math.sin(ease(u/.86) * Math.PI) : .014 * Math.sin(u*Math.PI);
  const drop = hit ? CUT.drop[form] * (1-ease(u)) : 0;
  const fromRest = prev?.rest || prev?.moving || prev?.brake;
  const carryIn = prev?.trailing ? undefined : fromRest && prev.dir === 'side' && prev.face === a.face ? a.sWa : prev?.carryIn;
  if (!t && !hit && (prev?.moving || prev?.brace) && prev.face === a.face) return { ...prev, moving: false, carryIn };
  if (!t && !hit && a.wpn && form === 0 && prev?.form === undefined) {
    return { f: HOLD.side+1, face: a.face, drive: 0, hem: 0, carry: HOLD.raise[1],
      carryIn: carryIn ?? HOLD.raise[1] };
  }
  const f = first + i;
  return bindStroke({
    form, f, first, position, drive, hem, drop, face: a.face,
    elapsed: t-at, blade: motion.blade, tint: motion.tint, index: i,
    free: !motion.blade && !a.act.normal,
    carryIn: hit ? undefined : carryIn, raised: ease(u / .73),
  },motion);
}

// 先把当下的摆动脚放回身下，再循这一侧的前后脚收手、松肩。
function land(a, prev, dt) {
  if (!(prev?.moving || prev?.brake) || prev.sample === undefined ||
      prev.dir !== a.dir || (prev.dir === 'side' && prev.face !== a.face)) return;
  const {dir, face} = prev;
  const side = dir === 'side', half = STRIDE.count/2;
  const stop = DETAIL.stop;
  const time = (prev.time || 0) + dt;
  if (time >= stop.duration) return;
  const from = prev.stopFrom ?? prev.sample;
  const offset = from >= half ? half : 0;
  const at = from - offset;
  const goal = side && !prev.oblique ? (at <= half/2 ? stop.side : half-stop.side) : stop.depth;
  const relax=DETAIL.transfer.relax;
  const t=ease(time/(stop.duration-relax));
  const {i,sample,part}=strideSample(lerp(from,offset+goal,t));
  const track=side && !prev.oblique ? (offset?2:0)+(at>half/2?1:0) : +(offset>0);
  const reverse=side && !prev.oblique && (track===1 || track===2);
  const closing=(time-stop.duration+relax)/relax;
  const transfer=closing>0 ? {stop:track,part:Math.floor(closing*DETAIL.transfer.parts)} : undefined;
  const projection = prev.projection ?? prev.step;
  const step=projection?.map(value=>value*(1-t));
  const lower = restAngle(a.wpn, a.wpn==='sword'?carryView(prev):dir), carryFrom = prev.carryFrom ?? prev.carry ?? lower;
  return {
    dir, face, oblique:prev.oblique, f:STRIDE[dir][0]+i, sample, part, step, reverse, projection, transfer,
    stopFrom:from, brake:true, time, drive:0, hem:prev.hem*(1-t),
    carryFrom, carry:a.wpn ? lerp(carryFrom,lower,t) : undefined, behind:dir==='back',
  };
}

function planted(pose, prev, a) {
  if (pose.rest && !pose.lower) {
    pose.oblique=facingView(pose.dir,Math.sin(a.facing||0),prev);
    if (pose.oblique && a.wpn==='sword' && !pose.trailing) {
      pose.carry+=LOW_SWORD.angle[carryView(pose)]-LOW_SWORD.angle.side;
    }
  }
  if (!pose.oblique && prev?.reverse && pose.dir==='side' && (pose.f===TRAIL.side || pose.f===LOW_SWORD.frame)) {
    pose.part=1;
    pose.reverse=true;
  }
  return pose;
}

function settle(a, prev, dt) {
  if (!prev) return;
  // 走位取消后摇的那一拍还带着出手姿势。保留支撑脚，下拍就能迈步。
  if (a.pose === 'strike' && prev.index !== undefined) return { ...prev, blade: false };
  if (prev.bow && prev.face === a.face && a.wpn === 'bow') {
    const time = (prev.time || 0) + dt;
    if (time < STRIDE.settle) {
      const u = time/STRIDE.settle;
      return { f: HOLD.side+(u < .5 ? 2 : 1), bow: true, time, face: a.face,
        carry: lerp(HOLD.aim.at(-1), HOLD.carry.bow.side, u), drive: 0, hem: .01*(1-u) };
    }
  }
  if (prev.form !== undefined && prev.form < 3 && prev.face === a.face) {
    const time = (prev.time || 0) + dt;
    if (time < CUT.release) {
      const u = time/CUT.release;
      const f = u < .2 ? prev.first + CUT.count - 1 : CUT.exit + 2*prev.form + +(u > .57);
      return { f, first: prev.first, form: prev.form, face: a.face, time, hem: .012*(1-u), drive: 0 };
    }
  } else if (prev.moving || prev.brake) {
    if (a.wpn==='sword' || !a.wpn) return land(a,prev,dt);
    const time = (prev.time || 0) + dt;
    if (time < STRIDE.settle && prev.dir === a.dir && (!prev.brake || prev.face === a.face || prev.dir !== 'side')) {
      const u = time/STRIDE.settle;
      const { face, dir } = prev;
      const side = dir === 'side', rear = loop(a.gait || 0) >= .5;
      const f = side ? STRIDE.brake + +(u > .48) : STRIDE[dir][0] + (rear ? 8 : 0) + (u > .48 ? 4 : 3);
      const lower = restAngle(a.wpn, dir), from = prev.from ?? prev.carry ?? lower;
      const carry = a.wpn ? lerp(from, lower, ease(u)) : undefined;
      return { f, brake: true, face, dir, time, drive: 0, hem: prev.hem*(1-u),
        from, carry, behind: dir === 'back' };
    }
  }
}

export function heroMotion(a, dt, distance, k, tall, sheet) {
  const prev = a.motion;
  if (dt === 0 && prev && a.sWpn === a.wpn) return prev;
  const ready=passBlade(a,dt);
  const defence=respond(a,prev,dt,distance);
  if (defence) return defence;
  const quiet=ready!==undefined && ready<1;
  if(quiet && a.act?.motion && !(a.dashT>0)) {
    const sweep=waistPose(sheet,a,'side',a.face,ready);
    const wind=attack(a,prev);
    if(ready<TRAIL.reach) return {...sweep,drive:wind.drive};
    return {...wind,carry:sweep.carry,extension:sweep.extension,trailing:true};
  }
  if (a.act?.nock && a.wpn === 'bow' && !a.dashT) return archeryPose(a);
  if (a.act?.motion && !a.dashT && a.pose !== 'dead') return attack(a, prev);
  if (a.pose === 'walk' || a.pose === 'run') {
    const step=travel(a,prev,dt,distance,k,tall);
    if (!a.wpn) step.relaxed=true;
    return quiet ? waistPose(sheet,a,step.dir,step.face,ready,step) : recoverStride(a,prev,step,dt);
  }
  if (a.act || (a.pose !== 'idle' && a.pose !== 'strike')) return;
  if(quiet) {
    const dir=a.dir||'side';
    const feet=land(a,prev,dt);
    const oblique=feet?.oblique ?? (ready===0 ? facingView(dir,Math.sin(a.facing||0),prev) : undefined);
    const stance=waistPose(sheet,a,dir,dir==='side'?a.face:1,ready,feet,oblique);
    return feet || ready>0 ? stance : planted(stance,prev,a);
  }
  const end = settle(a, prev, dt);
  if (end) {
    if (!a.wpn && end.brake) end.relaxed=true;
    return end;
  }
  if (a.wpn) return planted(restPose(a, prev, dt),prev,a);
  // 空手与背剑共用双臂放松的行装，武器由实际装备单独绘制。
  const dir = a.dir || 'front';
  return planted({ f: TRAIL[dir], dir, rest:true,
    face: dir==='side' ? a.face : 1, drive:0, hem:.01*Math.sin((a.animT||0)*2) },prev,a);
}

// 画面里的刃光与地面的命中弧分工。按这帧已经落下的手、剑尖和朝向画，停帧不追加粒子。
export function bladeEdge(fx, pose, sp, weapon, handX, handY, angle, length, grip, scale) {
  const t = pose.elapsed / CUT.blur, color = pose.tint ?? CUT.edge[weapon], tip = pose.tip ?? CUT.tip[weapon];
  if (!tip || !color || t < 0 || t >= 1) return;
  const reach = length * (1 - grip - tip[1]);
  const offset = length * tip[0], c = Math.cos(angle), s = Math.sin(angle);
  const dx = sp.face * (s * reach + c * offset), dy = c * reach - s * offset;
  const edge = { up: 1, ground: sp.ground, color, t, a: .67*(1-t), z: .28 };
  const arc = CUT.span[pose.form];
  if (!arc) {
    fx.put(T.EDGE, handX + dx*.43, handY + dy*STRETCH*.43, sp.z,
      reach*1.4, scale*.32, { ...edge, rot: Math.atan2(dy,dx) });
    return;
  }
  const x = sp.x + sp.face*.14*scale, y = sp.y + 1.17*scale*STRETCH;
  const u = handX + dx - x, v = (handY-y)/STRETCH + dy;
  const width = 2*Math.hypot(u,v)/.92;
  fx.put(T.EDGE, x, y, sp.z, width, width, {
    ...edge, rot: Math.atan2(v,u), seed: sp.face * arc * (1-.63*t),
  });
}
