import { pressure, stealRate } from '../game/pressure.js';
import { portrait } from './portrait.js';
import { INNER, JADES, normalPower, xpNeed } from '../data/arts.js';
import { LIMIT } from '../data/summit.js';
import { SCHOOLS } from '../data/schools.js';

const num = n => String(+n.toFixed(2));
const pct = n => num(n * 100) + '%';
const seconds = n => num(n) + ' 息';

function state(g) {
  const p = g.player, flow = g.flow, items = [];
  for (const buff of Object.values(g.buffs)) {
    if (buff.t > 0) items.push([buff.name, buff.t]);
  }
  if (g.statParts.low) items.push([JADES[g.save.jade].name]);
  if (flow.is('chunyang') && p.qi >= g.stats.maxQi * SCHOOLS.chunyang.threshold) items.push(['满劲']);
  if (flow.n > 0) items.push([flow.school.name + ' ' + flow.n + '/' + flow.max, flow.t]);
  if (p.guard) items.push(['格挡']);
  if (pressure(g, g.boss)) {
    const rate = pct(g.stats.leech * stealRate(g, g.boss));
    items.push(['首领攻势 ' + g.boss.pressure + ' · 对其吸血 ' + rate, g.boss.pressUntil - g.time, true]);
  }
  for (const [id, name] of Object.entries({
    inv: '免伤', riposte: '反击', hurt: '受击', poison: '中毒', burn: '灼烧', chill: '寒气', snare: '缠足',
  })) {
    if (p[id] > 0) items.push([name, p[id], ['hurt', 'poison', 'burn', 'chill', 'snare'].includes(id)]);
  }
  return items;
}

export function profile(ui) {
  const g = ui.G, s = g.save, p = g.player;
  const st = g.stats, { base, weapon, w, ref, q, ml, wine } = g.statParts;
  const panel = document.createElement('div');
  panel.className = 'profile';
  const row = (key, name, value) => '<div><span>' + name + '</span><b data-stat="' + key + '">' + value + '</b></div>';
  const meter = (key, name, value, max) => row(key, name, Math.ceil(value) + ' / ' + max) +
    '<i class="' + key + '"><i style="width:' + pct(Math.min(1, Math.max(0, value / max))) + '"></i></i>';
  const stats = [
    ['atk', '攻击', num(st.atk)], ['def', '减伤', pct(st.def)],
    ['crit', '会心', pct(st.crit)], ['leech', '吸血', pct(st.leech)],
    ['dmg', '伤害加成', pct(st.dmg - 1)], ['cdr', '冷却缩短', pct(1 - st.cdr)],
    ['regen', '回气 / 息', num(g.qiRegen())], ['hpRegen', '回血 / 息', pct(st.hpRegen)],
    ['speed', '步速', num(g.walkSpeed())], ['dash', '闪避调息', seconds(st.dash)],
    ['parry', '弹反时限', seconds(st.parry)], ['shield', '护盾', num(p.shield || 0)],
  ];
  const bonus = ['根基 ' + num(base), '兵器 +' + num(weapon), '护具 +' + num(q.atk)];
  if (q.atkMul) bonus.push('套装 +' + pct(q.atkMul));
  const added = (JADES[s.jade]?.dmg || 0) + q.dmg;
  if (added) bonus.push('装备增伤 ' + pct(added));
  const normal = normalPower(w.kind, s.lv);
  const values = state(g);
  panel.innerHTML = '<section class="profile-id"><div class="profile-face"><div><h3></h3>' +
    '<b>第 ' + s.lv + ' 重</b><p>' + INNER[s.inner].name + ' · ' + s.inners[s.inner] + ' 层</p>' +
    w.name + (ref ? ' +' + ref : '') + '<br>' + (JADES[s.jade]?.name || '未佩玉') + '</div></div>' +
    '<div class="profile-pool">' + meter('hp', '气血', p.hp, st.maxHp) + meter('qi', '内力', p.qi, st.maxQi) +
    (g.hasUlt() ? meter('rage', '怒气', p.rage, 100) : '') +
    row('dashes', '闪避', p.dashN + ' / ' + st.dashes) +
    row('xp', '历练', s.lv >= LIMIT ? '圆满' : s.xp + ' / ' + xpNeed(s.lv)) +
    row('sp', '修为', s.sp) + '</div></section>' +
    '<section class="profile-main"><h3>身手 <small>' + g.mode.name +
    (normal < 1 ? '　' + w.name + '普攻 ' + pct(normal) + '，八重全力' : '') + '</small></h3>' +
    '<div class="profile-stats">' + stats.map(a => row(...a)).join('') + '</div>' +
    '<p class="profile-source">攻击　' + bonus.join('　') + '</p>' +
    '<h3>当前状态 <small>' + (p.combatT > 0 ? '交手中' : '休整') + '</small></h3>' +
    '<div class="profile-state"></div></section>';
  panel.querySelector('.profile-face').prepend(portrait('me', p.dye));
  panel.querySelector('h3').textContent = s.name;
  const list = panel.querySelector('.profile-state');
  if (!values.length) list.textContent = '无增减益';
  for (const [name, time, bad] of values) {
    const item = document.createElement('span');
    const effect = name === g.buffs.wine?.name ? ' +' + pct(wine - 1) : name === g.buffs.meal?.name && ml.dmg ? ' +' + pct(ml.dmg) : '';
    item.textContent = name + effect + (time > 0 ? ' ' + Math.ceil(time * 10) / 10 + ' 息' : '');
    if (bad) item.className = 'bad';
    list.append(item);
  }
  const frame = ui.frame('人物', panel, 'wide');
  ui.kind = 'profile';
  const back = document.createElement('button');
  back.className = 'ghost profile-back';
  back.textContent = '返回菜单';
  back.onclick = () => ui.menu();
  frame.querySelector('.x').before(back);
}
