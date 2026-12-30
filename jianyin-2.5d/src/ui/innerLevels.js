import { INNER } from '../data/arts.js';
import { capOf, NUM, RANKS } from '../data/training.js';
import { innerHp, innerRegen, burnTime, burnPower, freezeTime, forcePoise, borrowedPower, drainScale } from '../data/innerLevels.js';
import { worn } from '../game/gear.js';
import { mealEffect } from '../game/fishing.js';

// 详情表与单层预览共用同一组数值。回气按每息算，北冥单列吸气加成。
export function innerEffects(game, id) {
  const s = game.save, inner = INNER[id], gear = worn(s), meal = mealEffect(s, game.buffs);
  const columns = [['气血', '气血上限', n => innerHp(s.lv, inner, n, gear)]];
  if (inner.regen !== 0) columns.push(['回气', '每息回气', n => Number(innerRegen(inner, n, gear, meal).toFixed(2))]);
  if (id === 'yijin') columns.push(['削韧', '额外削韧', n => '+' + forcePoise(n)]);
  if (id === 'jiuyin') columns.push(['冻结', '冻结时长', n => freezeTime(n).toFixed(2) + '息']);
  if (id === 'zixia') {
    columns.push(['灼烧', '灼烧时长', n => burnTime(n).toFixed(1) + '息']);
    columns.push(['灼伤', '每息灼伤', n => (burnPower(n) * 100).toFixed(1) + '%']);
  }
  if (id === 'taijixin') columns.push(['借势', '借势威力', n => Number(borrowedPower(n).toFixed(2)) + '倍']);
  if (id === 'beiming') columns.push(['吸气', '吸气加成', n => '+' + Math.round((drainScale(n) - 1) * 100) + '%']);
  return columns;
}

// 逐层往下排，九层也能在窄栏里同时看全。点任意一行只看该层，不扣费。
export function layerTable(game, id) {
  const current = game.save.inners[id], cap = capOf(id);
  const columns = innerEffects(game, id);
  columns.push(['境界', '所需境界', n => n === 1 ? '初学' : RANKS[n - 1] + '重']);
  columns.push(['修为', '所需修为', n => n === 1 ? '—' : n - 1]);
  const titles = columns.map(([title, label]) =>
    `<th scope="col" aria-label="${label}" title="${label}">${title}</th>`).join('');
  const rows = Array.from({length:cap}, (_, i) => {
    const n = i + 1, label = NUM[i] + '层';
    const cells = columns.map(([, , value]) => `<td>${value(n)}</td>`).join('');
    return `<tr data-level="${n}"${n === current ? ' class="current" aria-current="true"' : ''}>
      <th scope="row"><button aria-label="查看${label}效果与用料">${label}</button></th>${cells}</tr>`;
  });
  return `<table class="layers dim" aria-label="${INNER[id].name}各层效果">
    <thead><tr><th scope="col">层数</th>${titles}</tr></thead>
    <tbody>${rows.join('')}</tbody>
  </table>`;
}
