// 格挡的样子：身前一道竖着的气墙，挨打时一沉一震。弹反的判定在 combat.js
import { T } from '../engine/fx.js';
import { COL } from '../data/arts.js';

/** 架住期间：地上的扇面标出挡得住的方向，身前立一道弧光；弹反那一瞬是金色 */
export function drawGuard(g, p) {
  const { fx } = g, sharp = p.parry > 0 || !!p.impact?.parried, z = p.z + Math.sin(p.aim) * .5, k = p.impact?.kind==='block' ? 1-p.impact.age/p.impact.time : 0, color = sharp ? COL.gold : [.72, .9, 1];
  fx.put(T.CONE, p.x, p.gy + .08, p.z, 2.6, 2.6, { rot: p.aim, color, a: sharp ? .9 : .4 + k * .3, t: 1 });
  fx.put(T.WARD, p.x, p.gy + 1.05, z, 2.02 + k * .36, 2.02 + k * .36, { up: 1, ground: p.gy, rot: Math.cos(p.aim) < 0 ? Math.PI : 0, color, a: sharp ? .78 : .38 + k * .44, zb: 2 });
}

/** 挡下一击：手臂一沉，人往后滑半步，火花四溅 */
export function blocked(g, p, dir) {
  const { fx } = g, x = p.x + Math.cos(p.aim) * .6, y = p.gy + 1.4, z = p.z + Math.sin(p.aim) * .5;
  p.jolt = .2; p.kx = Math.cos(dir) * 5; p.kz = Math.sin(dir) * 5; g.audio.play('block', p); g.view.shake = Math.max(g.view.shake, .22);
  fx.spawn({ type: T.STAR, x, y, z, w: 2, life: .2, up: 1, color: COL.white, zb: 3 }); fx.spawn({ type: T.RING, x, y, z, w: .6, grow: 1.8, life: .22, up: 1, color: [.72, .9, 1], zb: 3 });
  for (let i = 0; i < 6; i++) { const a = dir + Math.PI + (fx.random() - .5) * 2; fx.spawn({ type: T.SPARK, x, y, z, w: .3, h: .07, up: 1, life: .25 + fx.random() * .15, color: [1, .86, .5], v: [Math.cos(a) * 5, 1 + fx.random() * 3, Math.sin(a) * 3], zb: 3 }); }
  g.text(p.x, p.gy + 2.8, p.z, '挡', { c: '#cfe6f2' });
}
