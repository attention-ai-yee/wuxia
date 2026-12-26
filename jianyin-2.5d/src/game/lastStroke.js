import { T } from '../engine/fx.js';
import { rng } from '../engine/common.js';
import { FINISH, TECHNIQUE, REACTION, BEARING } from '../data/effects.js';

export function lastStroke(g, f, o) {
  if (f.spare || f.practice || f.friendly || f.dummy || !o.type) return null;
  // 一人可同时中毒、着火。先认本次命中，碎冰、引火也在清除状态的这一帧留下痕迹。
  if (o.el === 'poison' || o.el === 'burn' || o.el === 'chill') return o.el;
  if (f.shatteredAt === g.time || f.frozen > 0 || f.bind > 0) return 'chill';
  if (o.detonated || f.burn > 0) return 'burn';
  if (f.poison > 0) return 'poison';
  if (f.chillT > 0 && f.chill > 0) return 'chill';
  return ['sword', 'saber', 'blade', 'hidden', 'bow'].includes(o.type) ? 'steel' : 'palm';
}

export function bearing(g, incoming, kind, size) {
  const p = g.player, q = BEARING;
  const color = kind === 'block' ? REACTION.ward : kind === 'parry' ? REACTION.parry
    : kind === 'break' ? q.broken : q.hit;
  const heavy = size === 'heavy' || kind === 'break';
  // 飞矢可能穿过身体才被检出。方向取入射速度，位置随人，闪避后不把墨迹留在原地。
  const rot = incoming + Math.PI;
  g.fx.spawn({ type: T.BEARING, x: p.x, y: p.gy + 1.18, z: p.z,
    follow: p, oy: 1.18, up: 1, zb: 4, rot, w: heavy ? q.strong : q.width,
    life: heavy ? q.heavy : kind === 'hit' ? q.light : q.block,
    add: .52, color, a: g.fx.dim ? q.dim : .98, seed: 0, cue: true });
}

export function landStroke(g, f, at) {
  const { finish, dx, dz } = f.fall;
  if (!finish) return;
  const { x, y, z } = at, q = FINISH[finish];
  const rnd = rng(Math.floor(65536 * (f.id + x * .71 - z * .31)));
  const cracked = finish === 'chill' || finish === 'palm';
  const count = Math.ceil((q.count + (f.boss ? FINISH.extra : 0)) * (g.fx.dim ? FINISH.quiet : 1));
  const n = g.fx.allowance(count + Number(cracked), TECHNIQUE.budget) - Number(cracked);
  if (n <= 0) return;
  const k = f.scale || 1;
  const a = g.fx.dim ? FINISH.quiet : 1;
  const dir = Math.atan2(dz, dx);
  if (cracked) {
    g.fx.spawn({ ...at, type: T.CRACK, w: 2.45 * k, h: 1.45 * k, rot: dir,
      life: FINISH.trace, a: .83 * a, color: q.color, seed: rnd() * 8,
      add: finish === 'chill' ? .6 : 0, grow: 1.27 });
  }
  for (let i = 0; i < n; i++) {
    const ang = dir + (finish === 'steel' ? (rnd() - .5) * 1.85 : i * 2.4);
    const d = (rnd() - .5) * k * 1.6, speed = 1.9 + rnd() * 4;
    const vx = Math.cos(ang) * speed, vz = Math.sin(ang) * speed;
    const base = {
      x: x + dx * d, z: z + dz * d, y: y + .12, up: 1, zb: 2,
      a, color: i % 3 === 1 ? q.edge : q.color,
      seed: rnd() * 9, delay: rnd() * .062, grow: .28, floor: y,
    };
    let bit;
    if (finish === 'chill') {
      bit = { type: T.CRYSTAL, w: k * (.33 + rnd() * .38), h: k * (.105 + rnd() * .14),
        rot: ang, spin: (rnd() - .5) * 15, add: .55, life: .39 + rnd() * .26,
        v: [vx, 2.4 + rnd() * 4.1, vz], drag: 2, g: 23 };
    } else if (finish === 'burn') {
      bit = i % 3 === 0 ? { type: T.EMBER, w: (1.17 + rnd() * .6) * k,
        h: (1.25 + rnd() * 1.1) * k, y: y + .47, rot: -.4 * dx,
        x: x + dx * (i / n - .48) * k * 1.98, delay: i * .014,
        a: a * .74, grow: .72, life: .54 + rnd() * .13,
        v: [vx * .08 + dx * .68, 1.34, vz * .08 + dz * .68] }
        : { type: T.SPARK, w: .17 + rnd() * .2, h: .08, align: true,
          life: .46 + rnd() * .31, v: [vx * .5, 1.8 + rnd() * 3, vz * .5], drag: 1.9 };
    } else if (finish === 'poison') {
      bit = i % 2 ? { type: T.SOFT, w: .19, life: .51, v: [vx * .45, 2 + rnd(), vz * .45] }
        : { type: T.SMOKE, w: .7 * k, h: 1.13 * k, a: a * .75, add: 0, grow: 1.76,
          life: .74, v: [vx * .27, .88 + rnd() * .88, vz * .27] };
    } else if (finish === 'steel') {
      bit = { type: T.SPARK, w: .54 + rnd() * .55, h: .065 + rnd() * .052, align: true,
        life: FINISH.ring + rnd() * .14, v: [vx * 1.66, 1.3 + rnd() * 3.6, vz * 1.66], drag: 2.3, g: 17 };
    } else {
      bit = { type: T.ROCK, w: .12 + rnd() * .19, spin: rnd() * 13, add: 0,
        life: .34 + rnd() * .17, v: [vx, 1.5 + rnd() * 2, vz], g: 17, drag: 2.8 };
    }
    g.fx.spawn({ ...base, ...bit });
  }
}
