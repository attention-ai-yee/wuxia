// 护具：掉落、穿戴、锻造、折价。存档放在 save.gear = { n, bag: [件], on: { 部位: 件 } }
import { GEAR, SLOTS, TIERS, QUALITY, LINES, LOOT, MAP_TIER, GEAR_RULE as R, FINE } from '../data/gear.js';

import { payForge } from './materials.js';

const pick = list => list[Math.floor(Math.random() * list.length)];
export const base = it => GEAR[it.slot][it.tier];
export const emptyGear = () => ({ n: 0, bag: [], on: {} });

export function makeGear(s, tier, q, slot = pick(Object.keys(SLOTS))) {
  const it = { id: ++s.gear.n, slot, tier, q, plus: 0, lines: [] }, left = Object.keys(LINES);
  for (let i = 0; i < QUALITY[q].lines; i++) {
    const k = left.splice(Math.floor(Math.random() * left.length), 1)[0], [, pct, [lo, hi], grow] = LINES[k], v = (lo + Math.random() * (hi - lo)) * (1 + grow * tier);
    it.lines.push([k, pct ? Math.round(v * 1000) / 1000 : Math.round(v * 10) / 10]);
  }
  return it;
}

/** 一件护具加起来给多少 */
export function gearStats(it) {
  const out = {}, k = QUALITY[it.q].mul * (1 + it.plus * R.forge), b = base(it);
  for (const f in b) if (typeof b[f] === 'number') out[f] = b[f] * k;
  for (const [f, v] of it.lines) out[f] = (out[f] || 0) + v;
  return out;
}

/** 全身护具与套装的总和 */
export function worn(s) {
  const sum = { hp: 0, qi: 0, atk: 0, crit: 0, def: 0, regenMul: 0, cdr: 0, leech: 0, speed: 0, dash: 0, hpMul: 0, atkMul: 0, dmg: 0 };
  const add = o => { for (const k in o) sum[k] += o[k]; };
  for (const it of Object.values(s.gear.on)) add(gearStats(it));
  for (const b of setBonus(s)) if (b.on) add(b.give);
  return sum;
}

/** 身上有件数的套装，以及每条效果是否生效 */
export function setBonus(s) {
  const count = TIERS.map(() => 0), out = [];
  for (const it of Object.values(s.gear.on)) count[it.tier]++;
  TIERS.forEach((t, i) => { if (!count[i] || !t.two) return; for (const [need, [text, give]] of [[2, t.two], [4, t.four]]) out.push({ set: t.name, have: count[i], need, text, give, on: count[i] >= need }); });
  return out;
}

const WORTH = { hp: .35, qi: .4, atk: 6, crit: 450, def: 900, regenMul: 60, cdr: 260, leech: 700, speed: 350, dash: 60 };
export const score = it => { const v = gearStats(it); let n = 0; for (const k in v) n += v[k] * (WORTH[k] || 0); return n; };
export const betterGear = (it, now) => !now || score(it) > score(now) + .01;
export const price = it => Math.round((8 + it.tier * 14) * (1 + it.q * .7) * (1 + it.plus * .25));
export const forgeCost = it => Math.round((30 + it.tier * 45) * (1 + it.plus * .6) * (1 + it.q * .15));

export function wear(g, it) {
  const G = g.save.gear, old = G.on[it.slot];
  G.bag = G.bag.filter(q => q !== it);
  if (old) G.bag.push(old);
  G.on[it.slot] = it;
  g.calc();
}
export function takeOff(g, slot) {
  const G = g.save.gear, it = G.on[slot];
  if (!it) return;
  delete G.on[slot]; G.bag.push(it); g.calc();
}
/** 每个部位换上数值最高的一件，返回换了几件 */
export function wearBest(g) {
  let n = 0;
  for (const slot in SLOTS) {
    const best = g.save.gear.bag.filter(q => q.slot === slot).sort((a, b) => score(b) - score(a))[0], now = g.save.gear.on[slot];
    if (best && betterGear(best, now)) { wear(g, best); n++; }
  }
  return n;
}
export function sellGear(g, list) {
  const G = g.save.gear; let sum = 0;
  for (const it of list) if (G.bag.includes(it)) { sum += price(it); G.bag = G.bag.filter(q => q !== it); }
  if (sum) g.give({ silver: sum });
  return sum;
}
export function forgeGear(g, it) {
  const c = forgeCost(it);
  if (it.plus >= R.max || g.save.silver < c || !payForge(g.save, 'gear', it.plus)) return false;
  g.save.silver -= c; it.plus++; g.calc(); return true;
}

/** 地上拾取和读档代收都要按原来的背包上限与折价顺序结算。 */
export function stow(s, it) {
  const bag = s.gear.bag;
  bag.push(it);
  if (bag.length <= R.bag) return 0;
  let low = 0;
  for (let i = 1; i < bag.length; i++) if (score(bag[i]) < score(bag[low])) low = i;
  const silver = price(bag.splice(low, 1)[0]);
  s.silver += silver;
  return silver;
}

export function gain(g, it) {
  const now = g.save.gear.on[it.slot], silver = stow(g.save, it);
  g.toast(`得${QUALITY[it.q].name}「${base(it).name}」${!now || score(it) > score(now) ? '，比身上的好' : ''}`, it.q > 1 ? 'gold' : '');
  if (silver) {
    g.toast(`银两 +${silver}`);
    g.audio.play('coins');
  }
}

/** 按来源掉一件。档次和品质都跟着境界走，早早闯进后面的图也捡不到一步登天的东西。首领优先补上还空着的部位 */
export function drop(g, from, where) {
  const L = LOOT[from], s = g.save;
  if (Math.random() >= L.chance) return;
  let r = Math.random(), q = 0; while (q < L.odds.length - 1 && (r -= L.odds[q]) >= 0) q++;
  if (!s.cycle) while (q > 0 && s.lv < FINE[q]) q--;
  const top = TIERS.filter(t => s.cycle || s.lv >= t.lv - 1).length - 1, tier = Math.min(top, MAP_TIER[g.map.id] + (Math.random() < R.up ? 1 : 0)), bare = Object.keys(SLOTS).filter(k => !s.gear.on[k]);
  const it = makeGear(s, tier, q, from === 'boss' && bare.length ? pick(bare) : undefined);
  if (!where) return gain(g, it);
  g.loot.scatter({ gear: it }, where);
  return it;
}

/** 新行迹给一身合境界的起手护具 */
export function prepareGear(s) {
  if (s.gear) return;
  s.gear = emptyGear();
  let tier = 0; TIERS.forEach((t, i) => { if (s.lv >= t.lv) tier = i; });
  for (const slot in SLOTS) s.gear.on[slot] = makeGear(s, tier, s.lv > 1 ? 1 : 0, slot);
}

/** 兵器锻过 n 次后的攻击，战斗和窗口都用它 */
export const weaponAtk = (w, n) => +(w.atk * (1 + n * R.weapon[0]) + n * R.weapon[1]).toFixed(1);
