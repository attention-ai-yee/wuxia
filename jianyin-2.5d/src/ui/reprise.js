import { MAP_META } from '../data/deeds.js';
import { ATLAS } from '../data/maps.js';
import { END } from '../data/story.js';
import { CHALLENGE, DUEL, JOINT, REPRISE } from '../data/summit.js';
import { FOES } from '../data/foes.js';
import { SCHOOLS } from '../data/schools.js';
import { repriseLock, reprisePay, reprisePoint, startReprise, victories } from '../game/reprise.js';

const node = (tag, text, cls = '') => {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
};

export function showReprise(ui) {
  const g = ui.G, point = reprisePoint(g);
  if (!point) return;
  if (g.foes.some(f => f.aggro && !f.dead)) { g.toast('身边尚有敌人'); return; }
  const { kind } = point, story = DUEL[kind];
  const box = node('div', '', 'old-fight'), sub = node('div', '', 'old-fight-lead');
  sub.append(node('b', FOES[kind].name), node('span', story.note));
  box.append(sub);
  REPRISE.forEach((q, i) => {
    const lock = repriseLock(g.save, kind, i), pay = reprisePay(g.save, kind, i);
    const row = node('button', '', 'ghost');
    const info = node('span', q.how);
    info.append(node('small', pay ? '初胜得 ' + pay.silver + ' 两' +
      (pay.xp ? '　历练 ' + pay.xp : '') : '已过此阵，可再练火候。'));
    row.dataset.reprise = i;
    row.disabled = !!lock;
    row.append(node('b', q.name), info, node('strong', lock || (pay ? '出招' : '再战')));
    row.onclick = () => {
      if (!startReprise(g, i)) g.toast('收招后站到双剑下再试');
    };
    box.append(row);
  });
  box.append(node('p', '交手时气血内力全满。收招后回到原处，药品照旧。每一档只领奖一次。', 'dim'));
  ui.frame(point.name, box);
  ui.kind = 'reprise';
}

export function addRecords(g, list) {
  const s = g.save;
  const marks = Object.entries(s.arenaRecords).filter(([k]) => k.includes('+'));
  if (s.main >= END) {
    const total = Object.keys(DUEL).reduce((n, k) => n + victories(s, k), 0);
    const skills = Object.keys(JOINT).filter(k => s.flags['joint_' + k]).length;
    list.append(node('h3', '旧战　' + total + ' / ' + Object.keys(DUEL).length * REPRISE.length +
      '　　合招　' + skills + ' / ' + Object.keys(JOINT).length));
    list.append(node('p', '重回守关地，打开舆图，点旧战指路。三十重起，在心诀页看各派合招。', 'dim'));
    for (const [id, { boss }] of Object.entries(MAP_META)) {
      if (!DUEL[boss]) continue;
      const n = victories(s, boss), row = node('div', '');
      row.append(node('b', ATLAS[id][2]), node('span', DUEL[boss].title),
        node('span', REPRISE[n] ? '待过' + REPRISE[n].name : '四战皆胜'));
      list.append(row);
    }
  }
  if (!marks.length) return;
  list.append(node('h3', '论剑加试'));
  for (const [key, best] of marks) {
    const [school, ...keys] = key.split('+');
    const row = node('div', '');
    row.append(node('b', SCHOOLS[school].name), node('span', keys.map(k => CHALLENGE[k].name).join('、')),
      node('span', best + ' 阵'));
    list.append(row);
  }
}
