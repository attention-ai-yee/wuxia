import { HEARTS, SCHOOLS } from '../data/schools.js';
import { PULL, JOINT, JOINT_LEVEL } from '../data/summit.js';
import { T } from '../engine/fx.js';
import { brand } from './combos.js';
import { heartLock, rank, wornHearts } from './heartRoad.js';

export function jointLock(s, school) {
  const { id } = JOINT[school];
  if (s.lv < JOINT_LEVEL) return JOINT_LEVEL + ' 重开启';
  if (rank(s, school) < 3) return SCHOOLS[school].name + '待练至大成';
  return heartLock(s, school, id) || (wornHearts(s, school).includes(id) ? '' : '尚未装入');
}

function gather(g, e, x, z, q) {
  const d = Math.hypot(x - e.x, z - e.z);
  if (d < PULL.near || e.dummy || e.friendly) return;
  const force = Math.min(q.drag, d * PULL.settle) / d * (e.boss ? PULL.heavy : 1);
  e.kx = (x - e.x) * force;
  e.kz = (z - e.z) * force;
}

function burst(g, x, z, range, color, inward = false) {
  const y = g.view.ground(x, z) + .15;
  g.fx.spawn({ type: T.RING, x, z, y, life: .33, w: inward ? range * 2 : .4,
    grow: inward ? .2 / range : range * 5, color, a: .85 });
  g.fx.burst(12, (i, rand) => {
    const a = Math.PI * 2 * (i + rand() * .33) / 12, dx = Math.cos(a), dz = Math.sin(a);
    const d = inward ? range : .16, v = (inward ? -1 : 1) * (range - .16) / .35;
    return { type: T.SPARK, x: x + d * dx, z: z + d * dz, y, color, w: .85, h: .1,
      rot: a, v: [dx * v, 1 + rand() * 3, dz * v], life: .35 };
  });
}

function path(g, x, z, a, q, fn) {
  for (let i = 1; i <= q.n; i++) {
    const u = x + Math.cos(a) * q.gap * i, v = z + Math.sin(a) * q.gap * i;
    if (!g.walkable(u, v) || g.solidAt(u, v)) break;
    g.after(i * q.delay, () => fn(u, v));
  }
}

const moves = {
  chunyang(g, f, q, a, color) {
    const hit = new Set();
    const rift = (x, z) => {
      g.fx.spawn({ type: T.CRACK, x, z, y: g.view.ground(x, z) + .11,
        w: q.range * 2.5, life: .72, rot: a, color });
      burst(g, x, z, q.range, color);
      g.area(x, z, q.range, e => {
        if (hit.has(e) || e.friendly) return;
        hit.add(e);
        g.hitFoe(e, { type: 'fist', echo: true, el: null, mul: q.mul, poise: q.poise, kb: 0, dir: a });
      });
    };
    path(g, f.x - Math.cos(a) * q.gap, f.z - Math.sin(a) * q.gap, a, q, rift);
  },

  yijin(g, f, q, a, color) {
    const { x, z } = g.player;
    const u = x + q.stand * Math.cos(a), v = z + q.stand * Math.sin(a);
    // 等开碑的震退先落地，免得两次受力相互覆盖。
    g.after(q.delay, () => {
      burst(g, x, z, q.range, color, true);
      g.area(x, z, q.range, e => {
        if (e.friendly || e.dummy) return;
        gather(g, e, u, v, q);
        if (!e.boss) e.slow = Math.max(e.slow || 0, q.pause);
        brand(g, e, 'off');
      });
    });
  },

  taijixin(g, f, q, a, color) {
    const { x, z } = f;
    g.flow.frost(x, z);
    if (!f.dead) g.applyEl(f, 'chill', { elx: q.cold });
    for (const side of [-1, 1]) path(g, x, z, a + side * Math.PI / 2, q, (u, v) => {
      g.flow.frost(u, v);
      g.fx.spawn({ type: T.LOTUS, x: u, y: g.view.ground(u, v) + .09, z: v,
        life: .68, w: .65, grow: 1.7, color, a: .92 });
    });
  },

  jiuyin(g, f, q, a, color) {
    const { x, z } = f, y = g.view.ground(x, z) + .11, flame = SCHOOLS.zixia.color;
    burst(g, x, z, q.range, color);
    g.zone({ x, z, id: 'iceflame', life: q.life, every: q.every, acc: q.every,
      tick: () => g.area(x, z, q.range, e => {
        if (e.friendly) return;
        e.slow = Math.max(e.slow || 0, q.slow);
        if (e.boss && e.thawAt > g.time) e.thawAt = Math.max(g.time, e.thawAt - q.trim);
        g.applyEl(e, 'burn', {});
        g.hitFoe(e, { mul: q.mul, type: 'dot', echo: true, el: null });
      }),
      draw(s, fx) {
        const k = Math.min(1, (q.life - s.t) * 2);
        fx.put(T.RING, x, y, z, q.range * 2, q.range * 2, { color, a: .7 * k });
        fx.put(T.LOTUS, x, y, z, q.range * 2, q.range * 2, { color, a: .48 * k, rot: s.t * .4 });
        for (let i = 0; i < 6; i++) {
          const t = i * Math.PI / 3 - s.t * .6;
          fx.put(T.FLAME, x + Math.cos(t) * q.range * .72, y + .31, z + Math.sin(t) * q.range * .72,
            .75, .94 + .21 * Math.sin(s.t * 10 + i), { up: 1, color: flame, a: .86 * k });
        }
      } });
  },

  zixia(g, f, q, a, color) {
    const { x, z } = f;
    burst(g, x, z, q.range, color, true);
    g.after(q.gather, () => g.area(x, z, q.range, e => gather(g, e, x, z, q)));
    g.after(q.delay, () => {
      burst(g, x, z, q.burst, color);
      g.area(x, z, q.burst, e => {
        if (!e.friendly) g.hitFoe(e, { type: 'hidden', echo: true, el: 'burn', mul: q.mul,
          poise: q.poise, kb: 0, dir: Math.atan2(e.z - z, e.x - x) });
      });
    });
  },

  beiming(g, f, q, a, color) {
    const { x, z } = g.player;
    burst(g, x, z, q.range, color);
    for (const s of g.shots) {
      if (s.team !== 'e' || s.dead || Math.hypot(x - s.x, z - s.z) > q.range) continue;
      s.dead = true;
      g.fx.spawn({ type: T.STAR, x: s.x, y: s.wy ?? g.view.ground(s.x, s.z) + 1, z: s.z,
        w: 1.45, life: .25, color, up: 1 });
    }
    for (const side of [-1, 1]) {
      const dir = a + side * q.spread;
      g.shoot({ team: 'p', x, z, vx: Math.cos(dir) * q.speed, vz: Math.sin(dir) * q.speed,
        life: q.life, r: q.width, pierce: true, color,
        o: { type: 'fist', echo: true, el: null, mul: q.mul, poise: q.poise },
        draw(s, fx) {
          fx.put(T.PALM, s.x, s.wy, s.z, 1.6, 1.9, { up: 1, color, rot: -side * .45, a: .8 });
          fx.put(T.SPARK, s.x, s.wy, s.z, 3.3, .53, { rot: dir, color });
        } });
    }
  },
};

export function joint(g, school, f) {
  const { flow, save: s, player: p } = g;
  if (school !== s.inner || school !== p.inner || !flow.road.ready(f) ||
      flow.jointAt > g.time || jointLock(s, school)) return;
  const q = JOINT[school], def = SCHOOLS[school], src = g.src;
  flow.jointAt = g.time + q.wait;
  s.flags['joint_' + school] = 1;
  g.text(p.x, p.gy + 4.3, p.z, q.name, { c: def.c });
  g.audio.play('qi_mid', p, { v: -5, rate: 1.15 });
  const a = Math.atan2(f.z - p.z, f.x - p.x);
  // 余波不重复吃开碑、借势和满劲的加成，也不计作下一招。
  g.src = null;
  try { moves[school](g, f, q, a, def.color); } finally { g.src = src; }
}
