import { T } from '../engine/fx.js';
import { clamp, STRETCH } from '../engine/common.js';
import { COL } from '../data/arts.js';
import { BELL } from '../data/effects.js';

export function drawBell(g, p) {
  const k = p.bellWide ? BELL.wide : 1;
  // 护体计时随战斗暂停。受击时从钟沿向上响一圈，护体余量只控制花纹的浓淡。
  const ring = clamp(((p.bellStrike ?? 0) - p.shieldT) / BELL.ring, 0, 1);
  const left = clamp(p.shield / (p.bellStart || p.shield), 0, 1);
  const y = p.gy + (p.air || 0) * STRETCH + BELL.center * k;
  g.fx.put(T.BELL, p.x, y, p.z, BELL.w * k, BELL.h * k, {
    up: 1, ground: p.gy, color: COL.gold, a: g.fx.dim ? BELL.dim : BELL.alpha, add: .64, z: 2,
    t: ring, seed: left,
  });
  g.view.lamp(p.x, p.z, 4, COL.gold, .5);
}

export function strikeBell(g, p) {
  p.bellStrike = p.shieldT;
  g.fx.spawn({ type: T.WAKE, x: p.x, y: p.gy + 1.13, z: p.z, w: 1.45, h: 1.52,
    up: 1, ground: p.gy, grow: 2.47, life: BELL.ring, color: COL.gold, a: .64 });
}
