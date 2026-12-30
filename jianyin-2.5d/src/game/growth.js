import { TRAINING_XP } from '../data/training.js';
export { training } from './training.js';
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
  const over=Math.max(0,g.save.lv-foe.lv-LEVEL.slack);
  const rate=foe.lv<TRAINING_XP.first || foe.elite || foe.site || foe.wanted ? 1 :
    TRAINING_XP.crowd*(over>0?TRAINING_XP.oldFoe:1);
  const opening = !g.save.cycle && !g.escort && g.map.id === 'grove';
  return rate * base * xpFade(foe.lv, g.save.lv) * (opening ? LEVEL.opening : 1);
}
