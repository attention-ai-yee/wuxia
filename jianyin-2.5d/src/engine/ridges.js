// 山脚高度的快算。整张高度表有十几万个点，绝大多数离山脚很远，先用外框筛掉。
import { lerp, smooth } from './common.js';

/** 与 maps.js 里 lift 的 rise 逐位相同，只跳过不可能抬高地面的那几段 */
export function ridgeRise(hills) {
  const parts = [];
  for (const [p, t] of hills) for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[1] - a[1];
    // 边线有正负 .9 的起伏，外框多留一点余量。
    const reach = Math.max(a[2], b[2]) / 2 + 1.1 + .91;
    parts.push({
      ax: a[0], az: a[1], aw: a[2], bw: b[2], dx, dz, len: dx * dx + dz * dz, t, i: i - 1, n: p.length - 1,
      x0: Math.min(a[0], b[0]) - reach, x1: Math.max(a[0], b[0]) + reach,
      z0: Math.min(a[1], b[1]) - reach, z1: Math.max(a[1], b[1]) + reach,
    });
  }
  return (x, z) => {
    let h = 0, jag = 0, ready = false;
    for (const s of parts) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      if (!ready) {
        jag = Math.sin(x * .55 + z * .3) * .5 + Math.sin(z * .8 - x * .25) * .4;
        ready = true;
      }
      const k = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.len));
      const w = lerp(s.aw, s.bw, k) / 2;
      const d = Math.hypot(x - s.ax - s.dx * k, z - s.az - s.dz * k) + jag;
      if (d > w + 1.1) continue;
      const along = (s.i + k) / s.n;
      h = Math.max(h, s.t * (1 - along * .35) * smooth(w + 1.1, w - .4, d));
    }
    return h;
  };
}
