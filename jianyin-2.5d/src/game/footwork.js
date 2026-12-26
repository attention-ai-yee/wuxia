import { INPUT } from '../data/timing.js';
import { PARRY } from '../data/rules.js';

// 用两个分量收放脚步。掉头时沿原路收脚，避免角度插值让人横着绕半圈。
export function walk(g, p, m, speed, dt) {
  const go = !!m.l && !g.cine, a = p.ma ?? m.a, v = p.vel || 0;
  const ux = Math.cos(m.a), uz = Math.sin(m.a);
  let vx = v * Math.cos(a), vz = v * Math.sin(a), dx = 0, dz = 0;
  // 掉头会从减速切到起步。固定细分，保证低帧率和高帧率下落脚的位置相同。
  const n = Math.ceil(dt / INPUT.slice), slice = dt / n;
  for (let i = 0; i < n; i++) {
    const len = Math.hypot(vx, vz), dot = len ? (vx * ux + vz * uz) / len : 1;
    const rate = !go ? INPUT.stop : dot > .85 ? INPUT.start : dot < -.65 ? INPUT.reverse : INPUT.steer;
    const keep = Math.exp(-slice * rate), gain = go ? speed * (1 - keep) : 0;
    vx = vx * keep + gain * ux;
    vz = vz * keep + gain * uz;
    if (!go && Math.hypot(vx, vz) <= INPUT.idle) { vx = vz = 0; break; }
    dx += vx * slice;
    dz += vz * slice;
  }
  p.vel = Math.hypot(vx, vz);
  if (p.vel) p.ma = Math.atan2(vz, vx);
  const x = p.x, z = p.z;
  if (dx || dz) g.move(p, dx, dz);
  const moved = Math.hypot(p.x - x, p.z - z);
  p.dist += moved;
  p.pose = !p.vel || moved <= .001 ? 'idle' : p.vel > INPUT.run ? 'run' : 'walk';
}

export function tapGuard(g) {
  const p = g.player;
  if (!p || p.hp <= 0 || g.cine || g.paused) return;
  p.guardTap = INPUT.guard;
  p.gHeld = false;
}

export function guard(g, p) {
  p.guard = !!(g.mouse.r || p.guardTap > 0);
  if (p.guard && !p.gHeld) {
    if (p.parryCd > 0) p.parryCd = Math.max(p.parryCd, PARRY.rash);
    else { p.parry = g.stats.parry; p.parryCd = PARRY.rest; }
  }
  p.guardTap = 0;
  p.gHeld = g.mouse.r;
}
