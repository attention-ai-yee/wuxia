import { clamp, lerp, rng } from '../engine/common.js';
import { CUT, HOLD, LOW_SWORD } from '../data/hero-motion.js';

const tau = 2 * Math.PI;
const stable = (dir, weapon) => weapon === 'sword' ? LOW_SWORD.angle[dir] : HOLD.carry[weapon][dir];
const idle = (face, dir, f, carry, hem) => ({
  face, dir, f, carry, hem, drive: 0, rest: true, behind: dir === 'back',
});

// 静立和走跑共用左右手约定。正背面转腕的角度是投影后的角度，不能按缩短的小臂硬推。
export function carrying(weapon, dir, run, ph) {
  if (!weapon) return;
  const wave = (dir === 'side' ? Math.cos(ph - .45) : Math.sin(ph - 1.2)) * HOLD.sway[dir];
  if (weapon === 'sword') {
    const lift = LOW_SWORD.lift[dir==='side' ? 'side' : 'depth'][+run];
    return stable(dir,weapon) + (dir==='front' ? lift : -lift) + LOW_SWORD.swing*Math.sin(ph);
  }
  if (weapon === 'bow') return stable(dir, weapon) - wave - (run ? .19 : 0);
  const raise = dir === 'side' ? (run ? .28 : .12) : (run ? .13 : .055);
  return stable(dir, weapon) + (dir === 'front' ? raise : -raise) + wave;
}

export function restAngle(weapon, dir) {
  return weapon && stable(dir, weapon);
}

export function restPose(a, prev, dt) {
  const dir = a.dir || 'side', face = dir === 'side' ? a.face : 1;
  const ph = (a.animT || 0)*2.1 + a.x, breath = Math.sin(ph - .58);
  const carry = restAngle(a.wpn, dir) + breath * HOLD.breathe;
  const hem = .012 * Math.sin(ph - 1.1);
  if (dir === 'side' && a.wpn !== 'bow' && prev?.face === face &&
      (prev?.form !== undefined || prev?.lower !== undefined)) {
    const lower = (prev.lower || 0) + dt;
    const u = lower / HOLD.lower;
    if (u < 1) {
      const t = u*u*(3-2*u);
      if (a.wpn==='sword') {
        const from=prev.from ?? a.sWa ?? carry;
        const f=LOW_SWORD.frame + Math.round(2*(1-t));
        return { ...idle(face,dir,f,lerp(from,carry,t),hem), lower, from };
      }
      const f = HOLD.side + Math.round((HOLD.raise.length-1)*(1-t));
      return { ...idle(face, dir, f, lerp(HOLD.raise.at(-1), carry, t), hem), lower };
    }
  }
  if (a.wpn==='sword' && dir==='side') return idle(face,dir,LOW_SWORD.frame,carry,hem);
  const ready = dir==='side' && a.wpn!=='bow' && (a.combatT>0 || a.readyFor>0);
  return idle(face,dir,HOLD[dir]+(ready ? 2 : 0),carry,hem);
}

export function archeryPose(a) {
  const { t, dur, looseAt, wind } = a.act;
  const fire = looseAt ?? wind, draw = t < fire;
  const time = draw ? t / fire : (t - fire) / (dur - fire);
  const curve = draw ? 1 - (1-time)**2 : time*time*(3-2*time);
  const k = draw ? curve*6 : 7 + curve*(HOLD.count-8);
  const i = Math.floor(k);
  const carry = lerp(HOLD.aim[i], HOLD.aim[Math.min(i+1, HOLD.count-1)], k-i);
  return { f: HOLD.bow + Math.round(k), face: a.face, carry, bow: true,
    pull: draw ? HOLD.string.draw * time : 0,
    drive: draw ? -.023 * curve : .029 * (1-curve), hem: -.018 * Math.sin(time*Math.PI) };
}

// 握点随画格，腕角在相邻格之间转动。挥砍时的手腕活动范围沿用所有持刀角色的限制。
export function motionAngle(m, pose, arm, limits) {
  if (pose.carry !== undefined) {
    if (pose.trailing || pose.oblique || pose.dir !== 'side' || arm === undefined) return pose.carry;
    if (arm < 0) arm += tau;
    return clamp(pose.carry, arm + limits.back, arm + limits.on);
  }
  const h = m.hand[pose.f];
  if (h?.[3] === undefined || arm === undefined) return;
  let angle = h[2] + h[3];
  if (pose.position !== undefined) {
    const index = Math.floor(pose.position), a = m.hand[pose.first + index];
    const b = m.hand[pose.first + Math.min(index + 1, CUT.count - 1)];
    angle = lerp(a[2] + a[3], b[2] + b[3], pose.position-index);
  }
  if (pose.carryIn !== undefined) angle = lerp(pose.carryIn, angle, pose.raised);
  return arm + clamp(angle - arm, limits.back, limits.on);
}

// 以每帧的真实掌高限制下垂角。刀剑量到刃尖，弓从正中量到两端。
export function aboveGround(w, height, length, grip, angle) {
  const reach = length * (1-grip);
  const limit = Math.acos(clamp((HOLD.clearance-height) / reach, -1, 0));
  const wrapped = Math.atan2(Math.sin(angle), Math.cos(angle));
  let safe = clamp(wrapped, -limit, limit);
  if (w === 'bow' && Math.abs(safe) < Math.PI-limit) safe = Math.sign(safe || 1)*(Math.PI-limit);
  return angle + (safe - wrapped);
}

// 和街景一样，新增的闲时绘制不能抢走敌招和掉落的随机数。
// 交手批次建立前只需一把随身兵器。此后与同类兵器合绘，换图由视图统一释放。
const objectRandom = rng(23061);
export function weaponBatch(view, w, tex, idle) {
  const key = 'wpn_' + w;
  if (!idle || view.dyn?.[key]) return view.batch(key, { tex, cap: 32 });
  const carry = key + '_carry';
  if (view.dyn?.[carry]) return view.dyn[carry];
  const saved = Math.random;
  try {
    Math.random = objectRandom;
    return view.batch(carry, { tex, cap: 1 });
  } finally {
    Math.random = saved;
  }
}
