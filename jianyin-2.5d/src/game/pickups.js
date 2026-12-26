import { EMIT } from '../data/effects.js';
// 地上能捡的和会亮的：药材、木匣、篝火
import { A } from '../engine/assets.js';
import { T } from '../engine/fx.js';
import { COL } from '../data/arts.js';
import { HERBS } from '../data/materials.js';

/** 各物件在画面上的高度（米）；宽度按图的比例算 */
const TALL = { p_chest: .95, p_campfire: .92, herb_gancao: 1.15, herb_fuling: .78, herb_zirantong: .66, herb_shizhi: .7, herb_xuelian: .85, herb_xuduan: 1.15 }, HERB_TALL = .98;
function put(g, key, o, more) { const [w, h] = A.meta.world[key], H = TALL[key] || HERB_TALL; g.view.sprite(key, { x: o.x, y: o.gy, ground: o.gy, z: o.z, w: H * w / h, h: H, ...more }); return H; }

export function drawPickups(g, t) {
  const { fx, view: v } = g;
  for (const h of g.herbs) if (h.on) {
    const top = put(g, 'herb_' + h.kind, h, { sway: HERBS[h.kind].ore ? 0 : .5 });
    fx.put(T.STAR, h.x, h.gy + top + .1 + Math.sin(t * 2 + h.x) * .1, h.z, .7, .7, { up: 1, color: COL.jade, a: .5 + .3 * Math.sin(t * 3 + h.x) }); v.lamp(h.x, h.z, 1.8, COL.jade, .4);
  }
  for (const c of g.chests) if (!c.open) {
    put(g, 'p_chest', c); fx.put(T.STAR, c.x + Math.sin(t + c.x) * .3, c.gy + 1.15, c.z, .8, .8, { up: 1, color: COL.gold, a: .5 + .4 * Math.sin(t * 2.4) }); v.lamp(c.x, c.z, 2.2, COL.gold, .45);
  }
}

/** 石圈里架着柴，火苗从柴堆中间窜起来 */
export function drawFires(g, t, dt) {
  const { fx, view: v, map: m } = g, c = m.snow ? [1, .42, .1] : [1, .5, .15], add = m.snow ? .25 : undefined;
  for (const [x, z] of m.fires || []) {
    const y = v.ground(x, z); put(g, 'p_campfire', { x, z, gy: y });
    for (let i = 0; i < 3; i++) { const k = i === 1 ? 1 : .68; fx.put(T.FLAME, x + (i - 1) * .27, y + .42 + .55 * k, z + .06, .95 * k, (1.35 + Math.sin(t * 5 + i * 2) * .08) * k, { up: 1, color: c, add, seed: i * 2.7 + x }); }
    fx.put(T.SOFT, x, y + .7, z, 2.4, 2.2, { up: 1, color: [1, .5, .2], a: .26 });
    if (dt && fx.random() < EMIT.fire * dt) fx.spawn({ type: T.SPARK, x, y: y + 1, z, w: .12, h: .1, up: 1, life: 1.2, color: COL.fire, v: [fx.random() - .5, 2, 0] });
  }
}
