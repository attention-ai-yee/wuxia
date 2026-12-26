// 这些心诀有独立的命中范围。余波带 echo，不能再攒一层劲或触发另一波反击。
import { HEARTS } from '../data/schools.js';
import { COL } from '../data/arts.js';
import { T } from '../engine/fx.js';

export function fissure(g, f) {
  const q = HEARTS.kaishan, p = g.player, { x, z } = f;
  const a = Math.atan2(z - p.z, x - p.x), dx = Math.cos(a), dz = Math.sin(a);
  const hit = new Set([f]);
  for (let i = 1; i <= 4; i++) {
    const u = x + dx * q.length * i / 4, v = z + dz * q.length * i / 4;
    if (!g.walkable(u, v) || g.solidAt(u, v)) break;
    g.after(i * .047, () => {
      g.fx.spawn({ type: T.CRACK, x: u, z: v, y: g.view.ground(u, v) + .08, w: 3.1, life: .68, color: COL.gold });
      g.area(u, v, q.width, e => {
        if (hit.has(e) || e.friendly) return;
        hit.add(e);
        g.hitFoe(e, { mul: q.mul, dir: a, type: 'fist', poise: q.poise, color: COL.gold, el: null, echo: true });
      });
    });
  }
}

export function stomp(g) {
  const q = HEARTS.qianjin, { x, z } = g.player;
  g.fx.spawn({ type: T.RING, x, y: g.view.ground(x, z) + .12, z, w: .7, grow: q.range * 2, color: COL.gold, life: .26 });
  g.area(x, z, q.range, f => {
    if (f.friendly) return;
    g.hitFoe(f, { type: 'fist', dir: Math.atan2(f.z - z, f.x - x), mul: q.mul, kb: q.kb, poise: q.poise, color: COL.gold, echo: true, el: null });
  });
}

export function returnBlow(g, from, damage) {
  const q = HEARTS.boqian, p = g.player, mul = Math.min(q.cap, q.power * damage / g.stats.atk);
  g.after(.055, () => {
    if (from.dead || !g.foes.includes(from)) return;
    g.hitFoe(from, { type: 'fist', dir: Math.atan2(from.z - p.z, from.x - p.x), mul, poise: 0, color: COL.cyan, echo: true, el: null });
  });
}

export function guideShot(g, s) {
  const q = HEARTS.yuanrong;
  let nearest = q.reach;
  s.target = null;
  for (const f of g.foes) {
    if (f.dead || f.hidden || f.friendly) continue;
    const d = Math.hypot(f.x - s.x, f.z - s.z);
    if (d < nearest) { nearest = d; s.target = f; }
  }
  s.homing = q.turn;
  s.life = Math.max(s.life, q.life);
}

export function iceShade(flow) {
  const g = flow.g, q = HEARTS.bingying, p = g.player;
  if (flow.shadeAt > g.time) return;
  flow.shadeAt = g.time + q.wait;
  const { x, z, gy, face, dir, dist, gait } = p;
  const shade = flow.shade = { x, z, gy, face, dir, dist, gait, pose: 'block', t: 0, animT: 0 };
  g.zone({
    id: 'iceShade', x, z, life: q.life, step(s) { shade.t = shade.animT = s.t; },
    onEnd() {
      if (flow.shade !== shade) return;
      flow.shade = null;
      g.fx.burst(9, (i, rand) => ({
        type: T.SPARK, x, y: gy + 1.1, z, color: COL.ice, w: .67, h: .16, up: 1,
        v: [Math.cos(i * 2.4) * 5, rand() * 5, Math.sin(i * 2.4) * 5], g: 12, life: .4,
      }));
      g.area(x, z, q.burst, f => { if (!f.friendly && !f.hidden) g.applyEl(f, 'chill', { elx: q.chill }); });
    },
  });
}
