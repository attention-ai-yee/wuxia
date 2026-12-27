import { LOOT_RULE as R } from '../data/loot.js';
import { LABELS } from '../data/labels.js';

const edges = [[R.clear, 0], [-R.clear, 0], [0, R.clear], [0, -R.clear]];

function clear(g, x, z, y) {
  if (!g.walkable(x, z, y) || g.solidAt(x, z)) return false;
  const [px, pz] = g.tryPos(g.player, x, z);
  if (Math.hypot(px - x, pz - z) > R.tolerance) return false;
  for (const [dx, dz] of edges) if (!g.walkable(x + dx, z + dz, y)) return false;
  return true;
}

// 俯视下，远处坡脚会和近处坡顶叠在一起。地面间距、屏幕间距都要够。
function separate(list, screen, x, z, at, size) {
  for (let i = 0; i < list.length; i++) {
    if (Math.hypot(list[i].x - x, (list[i].z - z) * R.depth) < R.gap) return false;
    if (Math.max(Math.abs(at.x - screen[i].x), Math.abs(at.y - screen[i].y)) < size) return false;
  }
  return true;
}

// 先避开主角站位和下方的武学栏。窄桥仍以能走过去为先。
function visibility(v, z, at, hero, u, p) {
  const margin = u * R.icon;
  if (at.x < margin || at.x > v.w - margin || at.y < margin || at.y > v.h - LABELS.bottom * u) return 3;
  if (Math.abs(at.x - hero.x) < margin * 1.5 && at.y < hero.y + margin && at.y > hero.y - 3 * margin) return 2;
  if (at.y > v.h - LABELS.bottom * u - margin || z > p.z + R.nearRows) return 1;
  return 0;
}

export function landing(g, from, list, fine) {
  const p = g.player, origin = { rad: p.rad }, v = g.view;
  if (!g.place(origin, from.x, from.z)) return null;
  const a = Math.atan2(p.z - from.z, p.x - from.x);
  const u = Math.min(v.w / 1130, v.h / 690), size = u * (R.icon + R.padding);
  const screen = list.map(d => v.project(d.x, d.gy, d.z));
  const hero = v.project(p.x, p.gy, p.z);
  let fallback = null, best = Infinity;
  for (const radius of R.rings) {
    if (fallback && radius > R.favor) return fallback;
    for (let i = 0; i < R.spokes; i++) {
      // 从朝向人物的一侧向两边试，不消耗战斗或特效的随机数。
      const angle = a + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (2 * Math.PI / R.spokes);
      const x = origin.x + radius * Math.cos(angle), z = origin.z + radius * Math.sin(angle);
      if (fine && Math.hypot(x - p.x, z - p.z) < R.clearFromPlayer + R.clear) continue;
      const gy = v.ground(x, z), at = v.project(x, gy, z);
      const bias = fine ? visibility(v, z, at, hero, u, p) : 0;
      if (bias >= best || !separate(list, screen, x, z, at, size) || !clear(g, x, z, gy)) continue;
      // 由来源出发，按真实人物的半径、步长和坡度试走。
      const foot = { ...origin };
      g.move(foot, x - origin.x, z - origin.z);
      if (Math.hypot(foot.x - x, foot.z - z) > R.tolerance) continue;
      if (!bias) return { x, z, gy };
      best = bias;
      fallback = { x, z, gy };
    }
  }
  return fallback;
}
