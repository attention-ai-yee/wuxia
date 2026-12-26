import { HEARTS, SCHOOLS, heartsOf, TRIAL } from '../data/schools.js';
import { HEART_LORE, GUARD_LORE } from '../data/heart_lore.js';
import { ATLAS } from '../data/maps.js';
import { STONES, GUARD_HEARTS, LESSONS, RANK, PRACTICE } from '../data/pilgrimage.js';
import { slots, rank, wear, wornHearts, heartLock } from '../game/heartRoad.js';
import { pinZone } from '../game/directions.js';
import { available } from '../game/challenge.js';
import { JOINT } from '../data/summit.js';
import { jointLock } from '../game/joint.js';
import { iconHtml } from './icons.js';

const node = (tag, text, cls = '') => {
  const el = document.createElement(tag);
  el.className = cls;
  if (text) el.textContent = text;
  return el;
};

function origin(g, id) {
  const stone = STONES.find(s => s.ids.includes(id));
  if (stone) return { ...stone, id: 'stone-' + stone.ids[0] };
  const guard = Object.keys(GUARD_HEARTS).find(k => GUARD_HEARTS[k].includes(id));
  const { name, map } = GUARD_LORE[guard];
  return { ...g.map.guards?.find(q => q.id === guard), name, map, id: 'guard-' + guard };
}

export function fillHearts(ui, index, page, target, manual) {
  const g = ui.G, s = g.save, own = s.hearts.own;
  const temporary = g.arena || g.rematch || g.escort || g.quests.duel || g.guide.active;
  const plan = manual || (g.arena?.back.inner ?? s.inner);
  let school = HEARTS[target]?.school || plan;
  let chosen = target || null, at = 0;
  const buttons = new Map();
  const vacant = () => {
    const list = wornHearts(s, plan);
    const free = PRACTICE.slots.findIndex((lv, i) => s.lv >= lv && !list[i]);
    return free >= 0 ? free : 0;
  };
  const initial = target ? wornHearts(s, plan).indexOf(target) : -1;
  at = initial < 0 ? vacant() : initial;

  function draw() {
    const def = SCHOOLS[school], h = rank(s, school), ids = heartsOf(school);
    const equipped = wornHearts(s, plan);
    for (const [k, button] of buttons) button.setAttribute('aria-pressed', String(k === school));
    page.replaceChildren();
    page.scrollTop = 0;
    const top = node('div', null, 'heart-top');
    top.append(node('b', '装给' + SCHOOLS[plan].name));
    PRACTICE.slots.forEach((lv, i) => {
      const id = equipped[i];
      const btn = node('button', s.lv < lv ? lv + ' 重开' : id ? HEARTS[id].name : '空位', 'ghost');
      btn.dataset.socket = i;
      btn.setAttribute('aria-pressed', String(i === at));
      btn.disabled = i >= slots(s);
      btn.onclick = () => {
        at = i;
        if (id) { chosen = id; school = HEARTS[id].school; }
        draw();
      };
      top.append(btn);
    });
    page.append(top);
    const lesson = node('div', null, 'heart-lesson');
    lesson.append(node('b', def.name + ' · ' + RANK[h]),
      node('span', h === LESSONS[school].length ? '三关已过，可随意兼修。' :
        '练到' + RANK[h + 1] + '　' + LESSONS[school][h]));
    page.append(lesson);

    const list = node('div', null, 'heart-list');
    for (const id of ids) {
      const slot = equipped.indexOf(id);
      const btn = node('button', HEARTS[id].name, 'ghost');
      btn.dataset.verse = id;
      btn.setAttribute('aria-pressed', String(chosen === id));
      btn.append(node('small', slot >= 0 ? '第' + (slot + 1) + '格' : own[id] ? '已悟' : '寻访'));
      btn.onclick = () => { chosen = id; if (slot >= 0) at = slot; draw(); };
      list.append(btn);
    }
    page.append(list);

    if (!chosen) {
      const record = s.arenaRecords[school];
      if (available(s)) {
        const q = JOINT[school], link = HEARTS[q.id], need = jointLock(s, school);
        const row = node('div', null, 'heart-detail'), side = node('div');
        side.append(node('b', '合招 · ' + q.name + (s.flags['joint_' + school] ? '　已使出' : '')),
          node('small', q.how + '　间隔 ' + q.wait + ' 息'),
          node('small', def.name + '大成，兼修' + SCHOOLS[link.school].name + '「' + link.name + '」　' +
            (need || (temporary ? '江湖交手时可用' : '已配好')), need ? 'red' : ''));
        const find = node('button', '看' + link.name);
        find.dataset.joint = school;
        find.onclick = () => { chosen = q.id; school = link.school; draw(); };
        row.append(side, find);
        page.append(row);
      }
      page.append(node('p', def.how), node('p', def.cost, 'dim'),
        node('p', record ? '此派论剑最好成绩　' + record + ' 阵' : '此派尚无论剑战绩。'),
        node('p', '点心诀看出处。小成以后，可把这一派的心诀带到别派。各派共用内功层数。', 'dim'));
      return;
    }
    const q = HEARTS[chosen], where = origin(g, chosen);
    const desc = node('div', null, 'heart-detail'), side = node('div');
    side.append(node('b', q.name + '　' + q.desc),
      node('small', ATLAS[where.map][2] + ' · ' + where.name + (own[chosen] ? '　已参悟' : '')));
    desc.append(side);
    const locked = temporary ? '此时不能调换心诀' : heartLock(s, plan, chosen);
    const here = !own[chosen] && where.map === g.map.id && where.x !== undefined && !temporary;
    if (here) {
      const route = node('button', g.pin?.id === where.id ? '收路标' : '指路');
      route.dataset.find = chosen;
      route.onclick = () => { pinZone(g, where); ui.close(); };
      desc.append(route);
    } else if (!locked) {
      const slot = equipped.indexOf(chosen);
      const apply = node('button', slot >= 0 ? '卸下' : (equipped[at] ? '替换' : '装入') + (at + 1) + '格');
      apply.dataset.wear = chosen;
      apply.onclick = () => {
        if (!wear(g, plan, slot >= 0 ? null : chosen, slot >= 0 ? slot : at)) return;
        at = vacant();
        draw();
      };
      desc.append(apply);
    } else if (own[chosen]) side.append(node('small', locked, 'red'));
    page.append(desc);
    if (own[chosen]) {
      const lore = HEART_LORE[q.name];
      page.append(node('p', '「' + lore.stone + '」'), node('p', lore.from, 'dim'));
    }
    page.append(node('p', '先点上方的格子，再选心诀。小成后可跨派装入。', 'dim'));
  }

  for (const k of TRIAL.schools) {
    const btn = node('button', null, 'heart-index');
    btn.dataset.schoolBook = k;
    const n = heartsOf(k).filter(id => own[id]).length;
    const seal = node('span');
    seal.innerHTML = iconHtml(k);
    btn.append(seal, node('b', SCHOOLS[k].name), node('small', RANK[rank(s, k)] + '　' + n + '/6'));
    btn.onclick = () => { school = k; chosen = null; draw(); };
    buttons.set(k, btn);
    index.append(btn);
  }
  draw();
}
