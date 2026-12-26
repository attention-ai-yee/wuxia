import { COL, RESONANCE as R } from '../data/arts.js';
import { T } from '../engine/fx.js';

export function restoreQi(g, amount) {
  const p = g.player;
  p.qi = Math.min(g.stats.maxQi, p.qi + amount);
}

function pull(g, f, x, z, step) {
  if (f.boss || f.dead || f.hidden || f.friendly) return;
  const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz);
  if (d < .15) return;
  const k = Math.min(1, step / d);
  g.move(f, dx * k, dz * k);
}

export function dragonWake(g, shot, dt) {
  const r = R.dragon;
  const speed = Math.hypot(shot.vx, shot.vz);
  if (!speed) return;
  const x = shot.vx / speed, z = shot.vz / speed;
  for (const f of g.foes) {
    const ahead = (f.x - shot.x) * x + (f.z - shot.z) * z;
    if (ahead < 0 || ahead > r.ahead || shot.hit.has(f)) continue;
    const px = shot.x + ahead * x, pz = shot.z + ahead * z;
    if (Math.hypot(f.x - px, f.z - pz) < r.width) pull(g, f, px, pz, dt * r.speed);
  }
}

export function aftershock(g, x, z, mul) {
  const r = R.drop, y = g.view.ground(x, z);
  g.zone({ x, z, id: 'gather', life: r.delay,
    step(_, dt) { g.area(x, z, r.radius, f => pull(g, f, x, z, r.speed * dt)); },
    draw(q, fx) {
      const d = r.radius * 2 * (1 - q.t / r.delay);
      fx.put(T.RING, x, y + .09, z, d, d, { a: .58, color: COL.cyan });
    },
  });
  g.after(r.delay, () => {
    g.audio.play('burst', { x, z }, { v: -6 });
    g.fx.spawn({ type: T.RING, x, y: y + .11, z, w: 1.5, grow: 6, life: .32, color: COL.cyan });
    g.area(x, z, 3.5, f => g.hitFoe(f, { mul: mul * r.mul, type: 'saber', color: COL.fire,
      dir: Math.atan2(f.z - z, f.x - x), kb: 4, poise: 16, pierce: true }));
  });
}

export function spinningGuard(g, p, zone, dt) {
  if (zone.t < .16) return;
  const r = R.spin;
  g.area(p.x, p.z, r.radius, f => pull(g, f, p.x, p.z, r.speed * dt));
  for (const s of g.shots) {
    if (s.dead || s.team === 'p' || s.big || Math.hypot(s.x - p.x, s.z - p.z) > r.radius) continue;
    s.dead = true;
    g.audio.play('deflect', s);
    g.fx.spawn({ type: T.RING, x: s.x, y: s.wy, z: s.z, w: .5, grow: 2, up: 1, life: .22, color: COL.cyan });
  }
}

export function snowTrail(g, p, step) {
  const r = R.trail;
  if ((step.lastSnow ?? -1) + r.gap > step.t) return;
  step.lastSnow = step.t;
  const { x, z, gy } = p;
  g.zone({ x, z, id: 'trail', life: r.life, every: .12,
    tick() {
      g.area(x, z, r.radius, f => {
        if (!f.boss && !f.hidden) f.slow = Math.max(f.slow || 0, r.slow);
      });
    },
    draw(q, fx) {
      const d = 2 * r.radius;
      fx.put(T.SOFT, x, gy + .07, z, d, d, { color: COL.ice, a: .45 * (1 - q.t / r.life) });
    },
  });
}

export function lineTargets(g, x, z, dir) {
  const dx = Math.cos(dir), dz = Math.sin(dir);
  const along = f => (f.x - x) * dx + (f.z - z) * dz;
  return g.foes.filter(f => !f.dead && !f.friendly && !f.hidden && along(f) >= -.85 &&
    along(f) <= R.ray.length && Math.abs((f.x - x) * dz - (f.z - z) * dx) <= R.ray.width + f.rad)
    .sort((a, b) => along(a) - along(b));
}
