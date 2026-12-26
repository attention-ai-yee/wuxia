import { LEVEL } from '../data/rules.js';
import { MAIN } from '../data/story.js';
import { xpNeed } from '../data/arts.js';
import { REVIEW } from '../data/summit.js';

const key = (kind, i) => 'study_' + kind + '_' + i;

export function reviewOf(g, f) {
  const s = g.save, m = MAIN[s.main];
  if (!f?.boss || m?.type !== 'boss' || m.to !== f.kind || m.map !== g.map.id ||
      g.rematch || g.arena || g.escort || g.quests.duel) return null;
  const left = Math.max(0, Math.min(f.hp, f.lowest ?? f.hp));
  const n = REVIEW.points.filter(k => left <= k * f.maxHp).length;
  const level = LEVEL.stage[s.main];
  let xp = 0;
  if (!s.cycle) {
    for (let i = 0; i < n; i++) if (!s.flags[key(f.kind, i)]) xp += Math.round(xpNeed(level) * REVIEW.xp);
    // 把走主线的角色带到此地的重数，已经靠支线练上来就不再追补。
    let gap = -s.xp;
    for (let lv = s.lv; lv <= level; lv++) gap += xpNeed(lv);
    xp = Math.max(0, Math.min(xp, gap));
  }
  return { kind: f.kind, name: f.name, n, xp, hp: Math.ceil(left / f.maxHp * 100), level: f.lv };
}

export function collectReview(g, q) {
  if (!q || !q.n || g.save.cycle) return;
  let fresh = false;
  for (let i = 0; i < q.n; i++) {
    const id = key(q.kind, i);
    if (!g.save.flags[id]) { g.save.flags[id] = 1; fresh = true; }
  }
  if (!fresh || !q.xp) return;
  g.gainXp(q.xp);
  g.toast('拆招所得　历练 +' + q.xp, 'gold');
}
