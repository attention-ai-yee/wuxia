import { ROUTES, RELAY } from '../data/combos.js';
import { SKILLS, WEAPONS } from '../data/arts.js';
import { weaponFor } from './readiness.js';

// 同一种破绽可以来自近战和远战。只沿着这次命中的路数往下走。
export function route(save, first) {
  const options = ROUTES[first];
  if (!options) return null;
  const blade = first === 'chaoshui' && WEAPONS[weaponFor(save, 'blade')]?.kind;
  let best = [], priority = -1;
  for (const line of options) {
    const ids = line.filter(id => save.slots.includes(id) && (!SKILLS[id].need || weaponFor(save, SKILLS[id].need)));
    if (!ids.length) continue;
    // 抄水先沿用刀剑，再看可换的兵器，最后才用拳脚。其余路数先选完整三招，同长按表中顺序。
    const need = SKILLS[ids[0]].need;
    const rank = !blade || !need ? 0 : need === blade ? 2 : 1;
    if (rank < priority || (rank === priority && ids.length <= best.length)) continue;
    priority = rank;
    best = ids;
  }
  return best;
}

// 罗汉拳和铁山靠的收尾与满劲同速成长。先挡下敌招的太极借力仍按反击算。
export function relayGrowth(lv, src) {
  const { early, first, full } = RELAY;
  if (!early[src.id] || src.lent) return 1;
  return Math.max(0, Math.min(1, (lv - first) / (full - first)));
}

export function partners(id) {
  const mates = new Set();
  for (const [first, options] of Object.entries(ROUTES)) {
    if (!SKILLS[first]) continue;
    for (const path of options) {
      const line = [first, ...path];
      if (line.includes(id)) for (const k of line) if (k !== id) mates.add(k);
    }
  }
  return [...mates];
}
