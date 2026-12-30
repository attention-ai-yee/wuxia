import { SKILLS, skillFactor, deflections, bellRatio, rayHeal } from '../data/arts.js';
import { glideTime } from '../data/innerLevels.js';
import { capOf, NUM } from '../data/training.js';

const pct = value => Number((value * 100).toFixed(2)) + '%';

export function skillEffects(id) {
  if (id === 'lingbo') return [['疾行', '疾行时长', n => Number(glideTime(n).toFixed(1)) + '息']];
  if (id === 'jinzhong') return [['护盾', '护盾占气血上限', n => pct(bellRatio(n))]];
  const rows = [['威力', '每击威力为初学的', n => pct(skillFactor(id, n))]];
  if (id === 'taiji') rows.push(['挡箭', '可挡飞矢', n => deflections(n) + '枚']);
  if (id === 'luohan') rows.push(['拳数', '基础拳数', n => SKILLS[id].levels[n - 1].hits + '拳']);
  if (id === 'yiyang') rows.push(['疗伤', '回复气血上限的', n => pct(rayHeal(n))]);
  return rows;
}

// 武学还有连招、共鸣和装配栏。横排层数，列头也是用料入口。
export function skillTable(game, id) {
  const current = game.save.skills[id], cap = capOf(id);
  const levels = Array.from({length:cap}, (_, i) => i + 1);
  const mark = n => n === current ? ' class="current"' : '';
  const heads = levels.map(n => `<th scope="col" data-level="${n}"${mark(n)}><button aria-label="查看${NUM[n-1]}层效果与用料">${NUM[n-1]}</button></th>`).join('');
  const body = skillEffects(id).map(([key, label, value]) => {
    const cells = levels.map(n => {
      const raw = value(n);
      const text = key === '威力' || key === '挡箭' ? raw.slice(0,-1) : raw;
      return `<td data-level="${n}"${mark(n)} aria-label="${NUM[n-1]}层${label} ${raw}">${text}</td>`;
    }).join('');
    return `<tr><th scope="row" title="${label}">${key === '威力' ? '威力%' : key}</th>${cells}</tr>`;
  }).join('');
  return `<table class="layers skill-levels" aria-label="${SKILLS[id].name}各层效果">
    <thead><tr><th scope="col">层数</th>${heads}</tr></thead><tbody>${body}</tbody>
  </table>`;
}
