// 套路：内功、六格武学和兵器合成一组。改动总是记在当前这一组里，切换时整组换上
import { INNER, SKILLS } from '../data/arts.js';

export const SLOT_COUNT = 6, SET_NAMES = ['套路一', '套路二', '套路三'];

const snapshot = s => ({ inner: s.inner, slots: [...s.slots], weapon: s.weapon, armed: s.armed });

export function prepareSets(s) {
  s.slots = Array.from({ length: SLOT_COUNT }, (_, i) => s.slots[i] || null);
  s.sets ??= { at: 0, list: SET_NAMES.map(() => null) };
  stashSet(s);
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
  stashSet(s);
  S.at = to;
  const t = S.list[to];
  if (t) {
    if (s.inners[t.inner]) s.inner = t.inner;
    s.slots = t.slots.map(id => (s.skills[id] ? id : null));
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
  const old = s.slots[i], from = s.slots.indexOf(id);
  if (from === i) return;
  s.slots[i] = id;
  if (from >= 0) s.slots[from] = old;
  else if (old) { const free = s.slots.indexOf(null); if (free >= 0) s.slots[free] = old; }
}
