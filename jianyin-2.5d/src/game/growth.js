import { SKILL_MAX, INNER_OPEN } from '../data/arts.js';
import { foeScale } from '../data/foes.js';
import { LEVEL, xpFade } from '../data/rules.js';

// 开局把一部分历练留到交手后。拔寨、守关和首领有各自的结算。
export function taleRate(s, step, stage) {
  if (step?.type === 'boss') return LEVEL.tale.boss;
  const opening = !s.cycle && stage === 1 && step?.map === 'town' && step.type === 'talk';
  return LEVEL.tale.talk * (opening ? LEVEL.opening : 1);
}

export function foeXp(g, foe) {
  if (foe.boss) return foe.xp;
  const base = foe.xp * foeScale(foe.lv).xp;
  if (g.arena) return base;
  const opening = !g.save.cycle && !g.escort && g.map.id === 'grove';
  return base * xpFade(foe.lv, g.save.lv) * (opening ? LEVEL.opening : 1);
}

// 只限制下一层。已经练成的内功和新学内功继承的层数都保留。
export function training(g, kind, id) {
  const inner = kind === 'inner', s = g.save;
  const levels = inner ? s.inners : s.skills;
  const cost = levels[id], max = cost >= SKILL_MAX;
  const need = inner && !max ? INNER_OPEN[cost] : 0;
  const ready = !!cost && !max && s.sp >= cost && (!inner || (!g.arena && s.lv >= need));
  return { levels, cost, max, need, ready };
}
