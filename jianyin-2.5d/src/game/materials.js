// 药材与锻材的收支。save.herbs 是药材总数，save.herb 记各味的数目；
// 两者的差额是「寻常草药」，来自旧行迹和赠礼，可以抵任意一味，雪莲也可以。
import { HERBS, HERB_MAP, ORES, ORE_DROP, SMELT, forgeNeed } from '../data/materials.js';

const kinds = s => (s.herb ??= {});
export const oreOf = (s, id) => s.ore?.[id] || 0;
export const herbOf = (s, id) => s.herb?.[id] || 0;
export const loose = s => Math.max(0, s.herbs - Object.values(kinds(s)).reduce((a, b) => a + b, 0));
export const herbAt = (map, i) => HERB_MAP[map][i % HERB_MAP[map].length];

export function addHerb(s, id, n = 1) { kinds(s)[id] = herbOf(s, id) + n; s.herbs += n; }
export function addOre(s, id, n = 1) { (s.ore ??= {})[id] = oreOf(s, id) + n; }

/** 方子缺几株：先用对的药，不够的拿寻常草药和雪莲补 */
export function lacking(s, need) {
  let gap = 0; for (const [id, n] of Object.entries(need)) gap += Math.max(0, n - herbOf(s, id));
  return Math.max(0, gap - loose(s) - (need.xuelian ? 0 : herbOf(s, 'xuelian')));
}
export function useHerbs(s, need) {
  if (lacking(s, need)) return false;
  let gap = 0;
  for (const [id, n] of Object.entries(need)) { const k = Math.min(n, herbOf(s, id)); kinds(s)[id] = herbOf(s, id) - k; s.herbs -= k; gap += n - k; }
  const l = Math.min(gap, loose(s)); s.herbs -= l; gap -= l;
  if (gap) { s.herb.xuelian -= gap; s.herbs -= gap; }
  return true;
}
/** 只问株数的差事：先交寻常草药，再从便宜的交起 */
export function takeAny(s, n) {
  if (s.herbs < n) return false;
  const l = Math.min(n, loose(s)); s.herbs -= l; n -= l;
  for (const id of Object.keys(HERBS).sort((a, b) => HERBS[a].price - HERBS[b].price)) { const k = Math.min(n, herbOf(s, id)); if (k) { s.herb[id] -= k; s.herbs -= k; n -= k; } }
  return true;
}
export function sellHerbs(s) {
  let sum = loose(s) * 12; for (const id in HERBS) sum += herbOf(s, id) * Math.round(HERBS[id].price * .7);
  s.herbs = 0; s.herb = {}; return sum;
}

export function smelt(s) {
  if (s.silver < SMELT.silver || Object.entries(SMELT.need).some(([id, n]) => oreOf(s, id) < n)) return false;
  for (const [id, n] of Object.entries(SMELT.need)) s.ore[id] -= n;
  s.silver -= SMELT.silver; addOre(s, SMELT.out); return true;
}
export const canForge = (s, kind, plus) => oreOf(s, forgeNeed(kind, plus)) > 0;
export function payForge(s, kind, plus) { if (!canForge(s, kind, plus)) return false; s.ore[forgeNeed(kind, plus)]--; return true; }

export function dropOre(g, f) {
  const [low, fine] = ORE_DROP.maps[g.map.id], n = f.boss ? ORE_DROP.boss : Math.random() < ORE_DROP.chance * (f.elite ? 3 : 1) ? 1 : 0; if (!n) return;
  const id = f.boss || Math.random() < ORE_DROP.fine ? fine : low; addOre(g.save, id, n); g.text(f.x, f.gy + 2.4, f.z, `${ORES[id].name} +${n}`, { c: '#d8c49a' });
}
