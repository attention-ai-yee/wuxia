// 武学的余劲：碎石、墨痕、冲击、气丝。各门武学用同一套笔触，只换颜色和分量
import { T } from '../engine/fx.js';
import { scr } from './combat.js';

const EARTH = [.5, .42, .33], INK = [.09, .07, .08];

/** 重手落地：推尘的冲击圈，崩起碎石，地上留一团墨 */
export function slam(g, x, z, color, k = 1) {
  const y = g.view.ground(x, z), n = Math.round(6 + k * 6);
  g.fx.spawn({ type: T.SHOCK, x, y: y + .1, z, w: 1.6 * k, grow: 3.4, life: .42, color });
  g.fx.spawn({ type: T.INK, x, y: y + .03, z, w: 2.6 * k, life: 2.2, color: INK, a: .42, add: 0 });
  rocks(g, x, z, n, 3.4 * Math.sqrt(k));
}
export function rocks(g, x, z, n, up = 3.4, dir) {
  const y = g.view.ground(x, z), c = g.map?.snow ? [.86, .9, .96] : EARTH;
  g.fx.burst(n, (i, r) => { const a = dir === undefined ? r() * 6.3 : dir + (r() - .5) * 1.5, s = 1.2 + r() * 3; return { type: T.ROCK, x: x + Math.cos(a) * .4, y: y + .15, z: z + Math.sin(a) * .4, w: .1 + r() * .19, h: .08 + r() * .12, up: 1, life: .44 + r() * .32, color: c, add: 0, rot: r() * 6, spin: (r() - .5) * 14, v: [Math.cos(a) * s, up * (.55 + r() * .7), Math.sin(a) * s], g: 11, floor: y + .06 }; });
}
/** 毛笔一扫：贴着出手方向，先重后飞白。墨色衬底，亮色在上 */
export function stroke(g, a, dir, L, h, color, o = {}) {
  const x = a.x + Math.cos(dir) * L * .42, z = a.z + Math.sin(dir) * L * .42, y = (a.gy || 0) + (o.y ?? 1.15), rot = scr(Math.cos(dir), Math.sin(dir)) + (o.tilt || 0), flip = o.flip ? -1 : 1, life = o.life || .3;
  if (o.ink !== false) g.fx.spawn({ type: T.BRUSH, x, y: y - .05, z: z - .02, w: L * 1.08, h: h * 1.35 * flip, up: 1, rot, life: life * 1.35, color: INK, add: 0, a: .62, fade: 'none', seed: o.seed ?? 3 });
  g.fx.spawn({ type: T.BRUSH, x, y, z, w: L, h: h * flip, up: 1, rot, life, color, fade: 'none', seed: o.seed ?? 3, zb: 2 });
}
/** 裂光：打实的那一下 */
export const crackle = (g, x, y, z, w, color, life = .16) => g.fx.spawn({ type: T.FANG, x, y, z, w, up: 1, life, rot: g.fx.random() * 6, color, zb: 5 });
/** 聚过来的气：细尘从四周收进手里 */
export function gather(g, p, color, n, t) {
  for (let i = 0; i < n; i++) { const a = g.fx.random() * 6.3, r = 1.2 + g.fx.random() * 1.1, x = p.x + Math.cos(a) * r, y = p.gy + .5 + g.fx.random() * 1.6, z = p.z + Math.sin(a) * r * .6; g.fx.spawn({ type: T.SPARK, x, y, z, w: .5, h: .07, up: 1, rot: Math.atan2(p.gy + 1.3 - y, p.x - x), life: t, color, v: [(p.x - x) / t * .85, (p.gy + 1.3 - y) / t * .85, (p.z - z) / t * .85], fade: 'in' }); }
}
/** 花瓣、竹叶 */
export function petals(g, x, z, n, color, s = 3) {
  const y = g.view.ground(x, z);
  g.fx.burst(n, (i, r) => ({ type: T.LEAF, x: x + (r() - .5), y: y + .8 + r(), z: z + (r() - .5) * .6, w: .26, h: .2, up: 1, life: .8 + r() * .6, color, add: .25, rot: r() * 6, spin: (r() - .5) * 9, v: [(r() - .5) * s * 2, r() * 2.4, (r() - .5) * s], g: 2.6, drag: 1.6 }));
}
