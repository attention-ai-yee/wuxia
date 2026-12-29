// 套路：内功、各格武学和兵器合成一组。改动总是记在当前这一组里，切换时整组换上
import { INNER, SKILLS } from '../data/arts.js';

/** 开局六格，第 10 重、第 18 重各多开一格 */
export const SLOT_OPEN = [1, 1, 1, 1, 1, 1, 10, 18], SET_NAMES = ['套路一', '套路二', '套路三'];

const snapshot = s => ({ inner: s.inner, slots: [...s.slots], weapon: s.weapon, armed: s.armed });

export const slotCount = lv => SLOT_OPEN.filter(n => lv >= n).length;
const fit = (s, list) => Array.from({ length: slotCount(s.lv) }, (_, i) => s.skills[list[i]] ? list[i] : null);
/** 按境界备齐格子，返回新开了几格 */
export function fitSlots(s) { const n = s.slots.length; s.slots = fit(s, s.slots); return s.slots.length - n; }

export function prepareSets(s) {
  fitSlots(s);
  s.sets ??= { at: 0, list: SET_NAMES.map(() => null) };
  stashSet(s);
}
/** 换内功要先脱离战斗 */
export const fighting = g => !!g.rematch || !g.guide.active && g.foes.some(f => f.aggro && !f.dead);
export function canChange(g) {
  if (!g.arena && !g.escort && !g.quests.duel && !fighting(g)) return true;
  g.toast(g.arena ? '下台后再换内功和套路' : '交手和护镖时不能换内功', 'tip');
  g.audio.play('deny');
  return false;
}
export function stashSet(s) { s.sets.list[s.sets.at] = snapshot(s); }

/** 换到第 to 组；不写就换到下一组存过的。没存过的组先照抄现在这一组 */
export function switchSet(g, to) {
  const s = g.save, S = s.sets, n = S.list.length, quick = to === undefined;
  if (quick) {
    to = [1, 2].map(i => (S.at + i) % n).find(i => S.list[i]);
    if (to === undefined) { g.toast('只有一套武学。在武学窗口点「套路二」再配一套', 'tip'); return false; }
    if (!g.canAct()) return false;
  }
  if (to === S.at) return false;
  // 论剑临时借来的内功不得写回江湖套路。
  if (g.arena) return canChange(g);
  if (S.list[to] && S.list[to].inner !== s.inner && !canChange(g)) return false;
  stashSet(s);
  S.at = to;
  const t = S.list[to];
  if (t) {
    if (s.inners[t.inner] && s.inner !== t.inner) { s.inner = t.inner; g.flow.reset(); }
    s.slots = fit(s, t.slots);
    if (t.weapon in s.weapons) { s.weapon = t.weapon; s.armed = t.armed; }
  }
  stashSet(s);
  g.want = null;
  g.calc();
  g.audio.play('draw', g.player);
  g.toast(`${SET_NAMES[to]}：${INNER[s.inner].name}，${s.slots.filter(Boolean).map(id => SKILLS[id].name).join('、')}`, 'gold');
  return true;
}

/** 把一门武学放进第 i 格。已在栏里就和那一格对调；从外面放进来时，原来那门挪去空格，没有空格才换下 */
export function putArt(s, id, i) {
  if (!s.skills[id] || !Number.isInteger(i) || i<0 || i>=s.slots.length) return false;
  const old = s.slots[i], from = s.slots.indexOf(id);
  if (from === i) return;
  s.slots[i] = id;
  if (from >= 0) s.slots[from] = old;
  else if (old) { const free = s.slots.indexOf(null); if (free >= 0) s.slots[free] = old; }
}
