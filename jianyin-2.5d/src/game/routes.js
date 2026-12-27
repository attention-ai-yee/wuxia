import { ROUTES, NEXT_ROUTES, MARK_ROUTES, FINISH, MAKE, STRIKE, ACTION_TAG } from '../data/combos.js';
import { SKILLS } from '../data/arts.js';
import { weaponFor } from './readiness.js';

const usable = (save, id) => save.slots.includes(id) && (!SKILLS[id]?.need || !!weaponFor(save, SKILLS[id].need));

/** 按当前破绽与技能栏，按表中固定顺序返回全部有效接招选项（不按冷却/内力/伤害重排） */
export function routeOptions(save, mark) {
  if (!mark) return [];
  const table = (mark.after && NEXT_ROUTES[mark.after])
    || (mark.from && ROUTES[mark.from])
    || MARK_ROUTES[mark.k];
  if (!table) return [];
  const out = [], seenId = new Set(), seenTag = new Set();
  for (const line of table) {
    const ids = line.filter(id => usable(save, id));
    if (!ids.length) continue;
    const head = ids[0];
    if (seenId.has(head)) continue;
    const isMid = ids.length > 1 || !FINISH[head];
    const tag = ACTION_TAG[head]?.[isMid ? 'mid' : 'end'] || SKILLS[head].name;
    // 同一步骤下作用完全相同的纯收尾招只留排在最前的一个
    if (!isMid && seenTag.has(tag)) continue;
    seenId.add(head);
    if (!isMid) seenTag.add(tag);
    out.push({ id: head, path: ids, isMid, tag });
  }
  return out;
}

/** 供技能栏悬停与武学窗口读取最多三条候选路线 */
export function routes(save, first) {
  const k = MAKE[first] || STRIKE[first];
  if (!k) return [];
  return routeOptions(save, { from: first, k }).slice(0, 3);
}

/** 主路线（E 键），兼容现有调用 */
export function route(save, first) {
  return routes(save, first)[0]?.path || [];
}

/** 与这门武学同处任一路线的搭档 */
export function partners(id) {
  const mates = new Set();
  for (const [first, options] of Object.entries(ROUTES)) {
    if (!SKILLS[first]) continue;
    for (const path of options) {
      const line = [first, ...path];
      if (line.includes(id)) for (const k of line) if (k !== id) mates.add(k);
    }
  }
  for (const [after, options] of Object.entries(NEXT_ROUTES)) {
    if (!SKILLS[after]) continue;
    for (const path of options) {
      const line = [after, ...path];
      if (line.includes(id)) for (const k of line) if (k !== id) mates.add(k);
    }
  }
  return [...mates];
}
