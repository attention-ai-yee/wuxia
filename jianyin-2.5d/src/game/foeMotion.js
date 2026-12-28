import { clamp, PITCH } from '../engine/common.js';
import { GAIT } from '../data/rules.js';
import { REACH } from '../data/effects.js';
import { STRIDE, CUT, HOLD } from '../data/hero-motion.js';
import { PURSUIT as P, BOUT as B } from '../data/foe-motion.js';

const loop = v => v-Math.floor(v);
const ease = v => {
  const k = clamp(v,0,1);
  return k*k*(3-2*k);
};
const tau = 2*Math.PI;
const mix = (a,b,u) => a + Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;

// 敌人追击时会侧移、后退或被挡。只量两次绘制之间的真实位移，不拿意图速度当步速。
function travel(a,m,prev,dt,k,tall) {
  const dir = a.dir || 'side', side = dir === 'side', own = m.bout;
  const run = +(a.pose === 'run'), kind = run ? 'run' : 'walk';
  const spec = own ? P : STRIDE;
  const face = side ? a.face : !own ? 1 : prev?.dir === dir ? prev.face : a.face;
  const moving = prev?.moving, turn = moving && (prev.face !== face || prev.dir !== dir);
  const age = moving && !turn ? prev.age+dt : 0;
  const dx = a.x-(prev?.x ?? a.x), dz = a.z-(prev?.z ?? a.z);
  const distance = Math.hypot(dx,dz);
  const backwards = side && dx*face<0;
  const signed = backwards ? -distance : distance;
  const len = side || own ? spec[kind] : STRIDE.depthCycle[run], count = P.steps;
  let phase = moving || prev?.brake ? prev.phase : 2/count;
  // 瞬移和换图没有中途落脚，停帧也不多走一步。
  if (dt>0 && distance && moving) {
    const cycle = Math.max(len*k,distance/dt/GAIT[kind]);
    phase = loop(phase+signed/cycle);
  }
  const at = phase*count, frame = Math.round(at), i = frame%count;
  const f = (own || STRIDE)[dir][run]+i;
  const ph = phase*tau, beat = 2*ph-.18, t = ease(age/P.entry);
  const support = spec.support[run], foot = i%(count/2);
  const contact = foot<=support, along = support/2-foot;
  const stride = len/count;
  const rise = side ? 0 : (own ? P.depth[run] : STRIDE.rise[run]);
  // 以支撑脚修正两格之间的小数步。斜行在屏幕纵轴上的分量由俯角换算。
  const slope = Math.sin(PITCH)/tall;
  const across = distance ? Math.abs(dx/distance) : 1;
  const deep = distance ? dz/signed : 0;
  const lead = (along+frame-at)*stride;
  const toe = contact && side ? (lead*across-along*stride)*t : 0;
  const floor = !contact ? 0 : side ? -lead*deep*slope*t :
    -(frame-at)*stride*slope*(dir==='back' ? -1 : 1);
  const bob = (Math.sin(2*frame*tau/count-.18)-Math.sin(beat)) * (run ? 11 : 5);
  const belt = !rise ? bob : bob + (own ? -rise*.29 : STRIDE.height[run]-rise);
  const lean = side ? -(1-t*across)*spec.lean[run] : 0;
  const hem = side ? -(run ? .035 : .015)-.009*Math.sin(beat) : .017*Math.sin(ph);
  const w = a.wpn;
  let carry = w ? P.rest[w]+P.sway[w]*Math.cos(ph-.45) : undefined;
  if (w && !side && !own) carry = dir === 'front' ? Math.PI*1.25 : 2.15;
  if (w && prev?.angle != null && prev.face === face && !turn && a.sheet!=='raider')
    carry = mix(prev.angle,carry,1-Math.exp(-dt/P.shift));
  return {
    f, face, dir, age, moving:true, phase, carry, angle:carry,
    behind: !side && !own && dir === 'back', drive:0, hem,
    pace:[toe,floor-rise,belt,lean],
  };
}

function locate(times,u) {
  const n = times.findIndex(v => v>u);
  if (n<0) return times.length-1;
  if (n===0) return 0;
  return n-1+(u-times[n-1])/(times[n]-times[n-1]);
}

function clipOf(a,type,part) {
  const w = a.wpn || 'fist', group = B.swings[w];
  if (a.sheet==='lady' && (type==='slash' || type==='combo')) return 'palm';
  switch (type) {
    case 'combo': case 'slash': return group[part%group.length];
    case 'shoot': return 'shoot';
    case 'charge': return 'pierce';
    case 'spin': return part%2 ? 'rise' : 'sweep';
    case 'blink': return w==='dagger' ? 'stab' : w==='fist' ? 'palm' : 'pierce';
    case 'slam': return 'smash';
    case 'fan': case 'snare': return 'cast';
    case 'palm': return 'palm';
    default: return 'invoke';
  }
}

// 锁步跟随战斗动作的时钟。闪身现身后才蓄第二段，冲刺期间保持送剑，剑雨随落点分批收指。
function moment(act,phase) {
  const { t, m, wind } = act, type = m.t, q = t-wind;
  let part = 0, elapsed = q, load = t/wind;
  let span = B.recovery[type];
  if (type === 'slash' || type === 'combo') {
    const step = REACH.follow;
    part = Math.max(0,Math.floor(q/step));
    let start = wind+part*step;
    if (part+1<m.n && t>=start+step-B.windBack) {
      start += step;
      part++;
    }
    // 出刀不等于判定。等这一刀自己的延时回调，停帧、减速和落空也能对齐。
    const cut = act.cutAt;
    const struck = cut >= start;
    const from = part ? start-B.windBack : 0;
    load = (t-from)/(start+B.swing-from);
    elapsed = struck ? t-cut : Math.min(t-start-B.swing,-.001);
    span = step-(part+1<m.n ? B.windBack : 0)-(struck ? cut-start : B.swing);
  } else if (type === 'blink') {
    load = q<0 ? t/wind*.48 : q/REACH.blinkWind;
    elapsed = q-REACH.blinkWind;
    span -= REACH.blinkWind;
  } else if (type === 'charge') {
    if (q>0) elapsed = q<B.charge ? q*.21 : B.charge*.21+(q-B.charge)*.84;
  } else if (type === 'spin' && q>=0) {
    part = Math.max(0,act.n-1);
    elapsed = q-part*B.spin;
    span = B.spin-B.spinBack;
    if (elapsed>=span) {
      load = (elapsed-span)/B.spinBack;
      elapsed -= B.spin;
      part++;
    }
  } else if (type === 'rain' && q>=0) {
    const last = act.pts.at(-1).d;
    elapsed = q<last ? .055*(1-Math.cos(tau*q/B.pulse)) : q-last;
  } else if (type === 'nova' && phase && q>=0) {
    elapsed = q*.38;
  } else if (type === 'heal') {
    load = Math.sin(Math.min(1,t/wind)*Math.PI)*.78;
  }
  return { part, elapsed, load, span };
}

function strike(a,m,prev) {
  const { m:move } = a.act, type = move.t;
  const { part, elapsed, load, span } = moment(a.act,a.phase);
  const clip = clipOf(a,type,part), shared = !m.bout;
  const hit = elapsed>=0, u = clamp(hit ? elapsed/span : load,0,1);
  const before = shared ? CUT.before : B.before, after = shared ? CUT.after : B.after;
  const first = shared ? CUT.first+B.shared[clip]*CUT.count : m.bout[clip];
  // 临时借招没有合适的手势时，沿用立绘原本的蓄势和挥招，不借用别人的手位。
  if (!Number.isInteger(first)) return;
  const position = hit ? before.length+locate(after,u) : locate(before,u);
  const index = Math.round(position), f = first+index;
  // 回旋每一刀过身后换步。半途来回镜像会让整个人在挥砍中跳边。
  const face = type==='spin' && a.act.n ? (part%2 ? -1 : 1) : a.face;
  const w = a.wpn;
  const carryIn = prev?.action===a.act && prev.part===part ? prev.carryIn : a.sWa;
  let carry;
  if (w) {
    const i = Math.floor(position);
    const angle = n => {
      const h = m.hand[first+n];
      return h[2]+h[3];
    };
    carry = mix(angle(i),angle(Math.ceil(position)),position-i);
    if (shared && w==='staff') carry += hit ? .14 : -.13;
    if (w==='bow' && clip!=='shoot') carry = hit ? .34+u*.22 : .55-u*.35;
    if (!hit && carryIn!==undefined && clip!=='shoot' && a.sheet!=='raider')
      carry = mix(carryIn,carry,ease(u/.52));
  }
  const push = hit ? 1-ease(u/.68) : 0;
  const drive = hit ? B.push*push : B.load*Math.sin(u*Math.PI);
  const hem = hit ? -.041*Math.sin(u*Math.PI) : .014*Math.sin(u*Math.PI);
  const form = B.strikes[clip];
  const pull = clip==='shoot' && !hit ? B.bowPull[index] : 0;
  return {
    f, index, face, angle:carry, carry, carryIn, action:a.act, part, clip, drive, hem,
    form, elapsed, pull, nock:pull>0,
    blade: hit && form!==undefined && !!w && elapsed<CUT.blur,
    tint: B.ink[w], tip: B.edge[w],
  };
}

function pose(a,m,prev,dt,k,tall) {
  if (a.dead || a.pose==='dead' || a.pose==='hurt' || a.stagger>0 || a.stun>0) return;
  if (prev && (dt===0 || a.frozen>0)) return prev;
  if (a.act?.m) return strike(a,m,prev);
  if (a.pose==='walk' || a.pose==='run') return travel(a,m,prev,dt,k,tall);
  if (prev?.moving || prev?.brake) {
    const time = (prev.time||0)+dt;
    if (time<P.brake) {
      const u = ease(time/P.brake);
      const run = m.bout || STRIDE;
      const f = run[prev.dir][0]+(prev.phase<.5 ? 0 : 8)+(u<.48 ? 3 : 4);
      const rise = prev.dir==='side' ? 0 : (m.bout ? P.depth[0] : STRIDE.rise[0]);
      return { ...prev, brake:true, moving:false, time, f, hem:prev.hem*(1-u),
        pace:[0,-rise,m.bout ? -rise*.29 : rise ? STRIDE.height[0]-rise : 0,0] };
    }
  }
  const f = m.bout ? (a.aggro ? m.bout.ready : m.bout.idle) :
    (a.aggro ? HOLD.side+3 : HOLD.side);
  if (!Number.isInteger(f)) return;
  const ph = (a.animT || 0)*2+a.x;
  const angle = (a.aggro ? P.rest : P.peace)[a.wpn];
  let carry = a.wpn ? angle+Math.sin(ph)*.026 : undefined;
  if(carry!==undefined && prev?.angle!=null && !prev.action && !prev.settle)
    carry=mix(prev.angle,carry,1-Math.exp(-dt/P.shift));
  if (prev?.action || prev?.settle) {
    const time = (prev.time||0)+dt;
    if (time<B.release) {
      const from = prev.from ?? a.sWa;
      if (carry!==undefined && from!==undefined) carry = mix(from,carry,ease(time/B.release));
      const still = time<B.release*.45;
      return { f:still ? prev.f : f, face:a.face, time, settle:true, from, carry, angle:carry,
        drive:prev.drive*.42, hem:prev.hem*.65 };
    }
  }
  return { f, face:a.face, drive:0, hem:.01*Math.sin(ph), carry, angle:carry };
}

export function foeMotion(a,m,dt,k,tall) {
  const prev = a.motion;
  const now = pose(a,m,prev,dt,k,tall);
  if (now) {
    now.x = a.x;
    now.z = a.z;
  }
  a.motion = now;
  return now;
}
