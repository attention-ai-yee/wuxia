// 江湖风声：三家强弱、三处营地在谁手里、这一旬有什么事。放在江湖风闻窗口的头一页。
import { FORCES, FORCE_IDS, CAMPS, CAMP_IDS, EVENTS, SPOTS, REALM, leader } from '../data/realm.js';
import { REGIONS } from '../data/roads.js';
import { FAVOR } from '../data/favor.js';
import { ensureRealm, forceOf, bondOf, grudgeOf, amendsPrice, makeAmends, view, xunLeft, realmBusy } from '../game/realm.js';
import { pinZone } from '../game/directions.js';

const el = (tag, text = '', cls = '') => {
  const q = document.createElement(tag);
  if (cls) q.className = cls;
  q.textContent = text;
  return q;
};
const mood = n => n >= REALM.strong ? '势大' : n >= 55 ? '渐强' : n > 45 ? '平稳' : n > REALM.weak ? '渐弱' : '势微';
const tier = n => FAVOR.tiers[0][n >= FAVOR.relief ? 3 : n >= FAVOR.contract ? 2 : n > 0 ? 1 : 0];
const sour = n => n >= REALM.hostile ? '记仇' : n > 0 ? '不满' : '无怨';

/** 舆图上写给这张图的一句：营地归谁、有没有事 */
export function realmTag(s, map) {
  if (!s.realm) return '';
  const site = CAMP_IDS.find(k => CAMPS[k].map === map), who = site && s.realm.camp[site];
  const e = s.realm.events.find(q => q.map === map);
  return [site && `${CAMPS[site].name}：${who ? FORCES[who].name : '空着'}`, e && `风声：${EVENTS[e.id].title}`].filter(Boolean).join(' · ');
}

function mark(ui, e) {
  const g = ui.G, here = g.map.id === e.map, d = EVENTS[e.id];
  let x, z, name = d.title;
  if (here) {
    if (e.task !== undefined && e.site && !d.clues) ({ x, z } = g.map.camps.find(c => c.id === e.site));
    else if (e.clue !== undefined) ({ x, z } = d.clues[e.clue]);
    else [x, z] = SPOTS[e.map];
  } else {
    const next = g.route(g.map.id, e.map), exit = g.map.exits.find(q => q.to === next);
    if (!exit) return g.toast('此地暂时没有路过去');
    ({ x, z } = exit);
    name = `经${REGIONS[next]}去${REGIONS[e.map]}`;
  }
  ui.close();
  pinZone(g, { id: 'realm-' + e.id, x, z, name });
}

export function showRealm(ui, box) {
  const g = ui.G, s = g.save;
  box.replaceChildren();
  if (s.main < REALM.unlock) {
    box.append(el('p', '江湖上的事还没传到你耳朵里。取回师父的剑以后再来打听。'));
    return;
  }
  const r = ensureRealm(s);
  const head = el('div', '', 'realm-head');
  head.append(el('h3', `江湖第 ${r.xun} 旬`), el('small', r.time >= REALM.xun ? '换张地图，江湖就翻到下一旬' : `约 ${xunLeft(s)} 分钟后翻到下一旬，也可以去酒肆住一晚${r.truce > r.xun ? '　·　各家正在停手' : ''}`));
  box.append(head);

  const list = el('div', '', 'realm-events');
  for (const e of r.events) {
    const d = EVENTS[e.id], w = view(s, e.salt), card = el('article');
    const body = el('div');
    const going = e.task !== undefined;
    body.append(el('small', `${REGIONS[e.map]} · ${d.kind}${going ? ' · 已应下' : ''}`), el('h4', d.title), el('p', d.ask(e, w)),
      el('p', going && e.clue !== undefined ? `去${d.clues[e.clue].name}看看（${e.clue}/${d.clues.length}）` : going ? `去${CAMPS[e.site].name}打退守军` : '不管的话：' + d.stay(e, w), 'realm-stay'));
    const go = el('button', g.pin?.id === 'realm-' + e.id ? '收起路标' : '标出路线');
    go.disabled = realmBusy(g);
    go.onclick = () => mark(ui, e);
    card.append(body, go);
    list.append(card);
  }
  if (!r.events.length) list.append(el('p', r.xun === 1 ? '眼下还算太平。再过些时候，各家就该有动静了。' : '这一旬没有别的事。', 'dim'));
  box.append(list);

  const houses = el('div', '', 'realm-houses');
  for (const id of FORCE_IDS) {
    const f = FORCES[id], n = Math.round(forceOf(s, id)), bond = bondOf(s, id), bad = grudgeOf(s, id), q = el('article');
    q.style.setProperty('--house', f.color);
    const camps = CAMP_IDS.filter(k => r.camp[k] === id).map(k => CAMPS[k].name).join('、');
    const bar = el('i'), fill = el('span'); fill.style.width = n + '%'; bar.append(fill);
    const title = el('h4', f.name); title.append(el('b', mood(n)));
    q.append(title, bar, el('p', `当家的是${leader(s, id)}`), el('p', camps ? '占着' + camps : '手里没有营地'),
      el('p', `交情 ${tier(bond)}（${bond}）　旧怨 ${sour(bad)}（${bad}）`));
    if (bad) {
      const b = el('button', `托人赔礼 ${amendsPrice(s, id)} 两`);
      b.disabled = s.silver < amendsPrice(s, id) || realmBusy(g);
      b.title = `消去 ${REALM.amends.ease} 点旧怨，下回更贵`;
      b.onclick = () => { if (makeAmends(g, id)) showRealm(ui, box); };
      q.append(b);
    }
    houses.append(q);
  }
  box.append(houses);
  const empty = CAMP_IDS.filter(k => !r.camp[k]).map(k => CAMPS[k].name);
  if (empty.length) box.append(el('p', `${empty.join('、')}空着，等人来占。`, 'dim'));
  const log = el('ol');
  for (const n of r.log) { const li = el('li'); li.append(el('span', `第 ${n.xun} 旬`), n.text); log.append(li); }
  if (r.log.length) box.append(el('h4', '江湖旧闻'), log);
}
