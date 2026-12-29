import { SKILLS, WEAPONS, fits } from '../data/arts.js';

// 先沿用手上的兵器。需要换兵器时，和出招一样挑攻击最高的一件，等值取先入手的。
export function weaponFor(save, need) {
  if (!need || (Object.hasOwn(save.weapons, save.weapon) && fits(WEAPONS[save.weapon].kind, need))) return save.weapon;
  let best;
  for (const id in save.weapons) {
    const w = WEAPONS[id];
    if (fits(w.kind, need) && (!best || w.atk > WEAPONS[best].atk)) best = id;
  }
  return best;
}

export function artCost(g, skill) {
  return g.arena?.free || g.flow.free() ? 0 : skill.cost;
}

// 自动收尾不花气血。手动出招能走逆脉时，先把这一刻会扣的气血标清楚。
export function readiness(g, id) {
  const p = g.player, d = SKILLS[id];
  const weapon = weaponFor(g.save, d.need);
  const need = d.need && !weapon ? d.need : null;
  const cost = artCost(g, d);
  const cd = Math.max(0, p.cds[id] || 0);
  const gap = Math.max(0, Math.ceil(cost - p.qi));
  const blood = g.flow.blood(cost);
  const ready = !!g.save.skills[id] && !need && !cd && blood !== null;
  return { need, weapon, cost, cd, gap, blood, ready };
}

export function cooldown(cd) {
  return cd > 1 ? String(Math.ceil(cd)) : (Math.ceil(cd * 10) / 10).toFixed(1);
}
