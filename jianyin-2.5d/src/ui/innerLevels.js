import { INNER } from '../data/arts.js';
import { capOf, NUM, RANKS } from '../data/training.js';
import { innerHp, innerRegen, burnTime, burnPower, freezeTime, forcePoise, borrowedPower, drainScale } from '../data/innerLevels.js';
import { worn } from '../game/gear.js';
import { mealEffect } from '../game/fishing.js';

export function layerTable(game, id, all=false) {
  const s = game.save, current = s.inners[id], inner = INNER[id];
  const gear = worn(s), meal = mealEffect(s, game.buffs);
  const cap=capOf(id), start=all || !(current>5) ? 0 : cap-5;
  const cells = (render, header = false) => RANKS.slice(start,all?cap:start+5).map((need, i) => {
    const level = start+i + 1, tag = header ? 'th' : 'td';
    const mark = level === current ? ' class="current"' : '';
    const scope = header ? ' scope="col"' : '';
    return `<${tag}${scope}${mark}>${render(level, need)}</${tag}>`;
  }).join('');
  const rows = [];
  const row = (name, values) => rows.push(`<tr><th scope="row">${name}</th>${cells(values)}</tr>`);

  row('气血上限', n => innerHp(s.lv, inner, n, gear));
  if (inner.regen !== 0) row('每息回气', n => Number(innerRegen(inner, n, gear, meal).toFixed(2)));
  if (id === 'yijin') row('额外削韧', n => '+' + forcePoise(n));
  if (id === 'jiuyin') row('冻结时长', n => freezeTime(n).toFixed(2) + '息');
  if (id === 'zixia') {
    row('灼烧时长', n => burnTime(n).toFixed(1) + '息');
    row('每息灼伤', n => (burnPower(n) * 100).toFixed(1) + '%');
  }
  if (id==='taijixin') row('借势威力',n=>Number(borrowedPower(n).toFixed(2))+'倍');
  if (id==='beiming') row('吸气加成',n=>Math.round((drainScale(n)-1)*100)+'%');
  row('所需境界', (n, need) => n === 1 ? '初学' : need + '重');
  row('所需修为', n => n === 1 ? '—' : n - 1);
  return `<table class="layers dim" aria-label="${inner.name}各层效果">
    <thead><tr><th scope="col">层数</th>${cells(n => NUM[n - 1] + '层', true)}</tr></thead>
    <tbody>${rows.join('')}</tbody>
  </table>`;
}
