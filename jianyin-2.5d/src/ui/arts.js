// 武学窗口：所有武学和内功摆成一屏图标。悬停看详情，点一下固定，右侧按钮只作用于固定的那一门；另备「搭配」页一键装入组合
import { SKILLS, INNER, RESO, INNER_SRC } from '../data/arts.js';
import { SET_NAMES, switchSet, putArt, stashSet } from '../game/sets.js';
import { MARKS, MAKE, FINISH, PAIRS, roleOf } from '../data/combos.js';
import { pairs } from './hotbar.js';
import { iconHtml } from './icons.js';

const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const NEED = { sword: '需剑', saber: '需刀', blade: '需刀剑' };
const TYPE = { fist: '拳掌', finger: '指法', sword: '剑法', saber: '刀法', hidden: '暗器', blade: '兵器', move: '身法', guard: '护体' };

/** 按住图标拖动。松手落在格子上就放进那一格；从格子拖到栏外就卸下。只点不拖交给 click 处理 */
function draggable(node, id, ui, from) {
  node.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('.bs')) return;
    const x0 = e.clientX, y0 = e.clientY, win = ui.win;
    let ghost;
    const over = q => document.elementFromPoint(q.clientX, q.clientY)?.closest?.('.sl');
    const move = q => {
      if (!ghost) {
        if (Math.hypot(q.clientX - x0, q.clientY - y0) < 6) return;
        ghost = el(`<div class="drag">${iconHtml(id)}</div>`); ui.root.append(ghost); win.classList.add('dragging');
      }
      ghost.style.left = q.clientX + 'px'; ghost.style.top = q.clientY + 'px';
      const hit = over(q);
      win.querySelectorAll('.sl').forEach(b => b.classList.toggle('drop', b === hit));
    };
    const stop = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', stop); removeEventListener('blur', stop);
      ghost?.remove(); win.classList.remove('dragging'); win.querySelectorAll('.drop').forEach(b => b.classList.remove('drop'));
    };
    const up = q => {
      const hit = ghost && over(q), out = ghost && !hit && from !== undefined && !document.elementFromPoint(q.clientX, q.clientY)?.closest?.('.bar');
      const moved = !!ghost; stop();
      if (ui.win !== win) return;
      if (hit) { putArt(ui.G.save, id, +hit.dataset.i); ui.sel = null; }
      else if (out) ui.G.save.slots[from] = null;
      if (moved) { node.dataset.moved = 1; setTimeout(() => delete node.dataset.moved); }
      if (hit || out) { ui.audio.play('click'); ui.redo('arts'); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', stop); addEventListener('blur', stop);
  });
}

/** 筛选。同时只选一种，不合的变淡，位置不动，免得每次都要重新找 */
const FILTERS = [
  ['all', '全部', () => true],
  ['make', '铺垫', id => roleOf(id)?.kind === '铺垫'], ['finish', '收尾', id => roleOf(id)?.kind === '收尾'],
  ...Object.entries(MARKS).map(([k, m]) => [k, m.name, id => roleOf(id)?.mark === k, k]),
  ['fist', '拳掌', id => SKILLS[id].type === 'fist'], ['finger', '指法', id => SKILLS[id].type === 'finger'],
  ['blade', '刀剑', id => !!SKILLS[id].need], ['hidden', '暗器', id => SKILLS[id].type === 'hidden'],
  ['body', '身法护体', id => ['move', 'guard'].includes(SKILLS[id].type)],
];
const BACK = 160;   // 鼠标离开图标多少毫秒后，详情回到固定的那一门。扫过图标间的空隙时不闪

/** 能和它搭上的：武学看破绽和共鸣，内功看共鸣 */
function matesOf(k) {
  const echo = Object.keys(RESO).map(q => q.split('+'));
  return INNER[k] ? echo.filter(q => q[0] === k).map(q => q[1]) : [...pairs(k), ...echo.filter(q => q[1] === k).map(q => q[0])];
}

function tile(k, s, on) {
  const d = SKILLS[k] || INNER[k], lv = SKILLS[k] ? s.skills[k] : s.inners[k], role = SKILLS[k] && roleOf(k);
  return el(`<button class="tile ${lv ? '' : 'off'} ${on ? 'on' : ''}" data-k="${k}">${iconHtml(k)}${role ? `<i class="dot ${role.mark || ''} ${role.kind === '收尾' ? 'end' : ''}"></i>` : ''}<span>${d.name}</span>${on ? `<em>${SKILLS[k] ? s.slots.indexOf(k) + 1 : '运'}</em>` : ''}</button>`);
}

/** 右侧详情 */
function detail(ui, k, act) {
  const G = ui.G, s = G.save, skill = SKILLS[k], d = skill || INNER[k], lv = skill ? s.skills[k] : s.inners[k];
  const have = q => (SKILLS[q] ? s.skills[q] : s.inners[q]), at = s.slots.indexOf(k), role = skill && roleOf(k);
  const box = el(`<div class="info-in" data-show="${k}"><div class="top">${iconHtml(k)}<div><b>${d.name}</b><small>${skill ? TYPE[d.type] : '内功'}${skill && d.need ? '，' + NEED[d.need] : ''}　${lv ? lv + ' 层' : '未学会'}</small>${skill ? `<small>内力 ${d.cost}　调息 ${d.cd} 息</small>` : ''}</div></div><p>${d.desc}</p></div>`);
  const add = h => { const n = el(h); box.append(n); return n; };
  if (!lv) add(`<p class="dim">来历：${(skill ? d.src : INNER_SRC[k]) || '自幼所学'}</p>`);
  if (role) add(`<p class="rs role"><b class="${role.mark || ''}">${role.kind}</b>${role.text}</p>`);
  const row = (name, ids) => {
    if (!ids.length) return;
    const n = add(`<div class="mates"><span>${name}</span></div>`);
    for (const q of ids) { const c = el(`<button data-go="${q}" class="${have(q) ? '' : 'off'}" title="${(SKILLS[q] || INNER[q]).name}">${iconHtml(q)}${(SKILLS[q] || INNER[q]).name}</button>`); c.onclick = () => act.pin(q); n.append(c); }
  };
  const echo = Object.keys(RESO).map(q => q.split('+')).filter(q => q[skill ? 1 : 0] === k).map(q => q[skill ? 0 : 1]);
  if (skill) row('能接', pairs(k));
  row('共鸣', echo);
  // 没施展过的共鸣只说能共鸣，不说效果
  const link = skill && `${s.inner}+${k}`;
  if (link && RESO[link] && s.book.links[link]) add(`<p class="rs hot">共鸣「${RESO[link][0]}」：${RESO[link][1]}</p>`);
  if (!lv) return box;
  const bs = add('<div class="bs"></div>');
  if (skill) {
    const q = el(`<button>${at >= 0 ? '卸下' : '放入'}</button>`); q.onclick = () => act.toggle(k);
    bs.append(q, ui.up('skill', k, lv));
    const to = add('<div class="to"><span>放到</span></div>');
    s.slots.forEach((_, i) => { const n = el(`<button class="ghost ${i === at ? 'on' : ''}" data-to="${i}">${i + 1}</button>`); n.onclick = () => { putArt(s, k, i); act.done(); }; to.append(n); });
  } else {
    const on = act.running === k, q = el(`<button ${on ? 'disabled' : ''}>${on ? '运转中' : '运转'}</button>`);
    q.onclick = () => { s.inner = k; G.calc(); ui.audio.play('bell', null, { v: -5 }); if (!G.guide.pair(k)) ui.redo('arts'); };
    bs.append(q, ui.up('inner', k, lv));
  }
  return box;
}

/** 把一组武学装入当前套路（已有则保留，优先填空位，满了替掉靠后的非本组合格） */
function equipPair(G, ids) {
  const s = G.save, keep = new Set(ids);
  for (const id of ids) {
    if (!s.skills[id] || s.slots.includes(id)) continue;
    let at = s.slots.indexOf(null);
    if (at < 0) {
      for (let i = s.slots.length - 1; i >= 0; i--) {
        if (!keep.has(s.slots[i])) { at = i; break; }
      }
    }
    if (at >= 0) putArt(s, id, at);
  }
  stashSet(s);
}

/** 搭配页：列出已学武学能连成的铺垫→收尾，以及两门武学互相接应变化 */
function comboPage(ui, wrap) {
  const G = ui.G, s = G.save, learned = id => !!s.skills[id];
  const sec = (heading, empty) => {
    const box = el(`<div class="combo-sec"><h3>${heading}</h3><div class="combo-list"></div></div>`);
    wrap.append(box);
    return { box, list: box.lastChild, empty };
  };
  const addRow = (list, a, b, badge, title, desc) => {
    const on = s.slots.includes(a) && s.slots.includes(b);
    const c = el(`<div class="card combo-card ${on ? 'on' : ''}"><span class="pair-ic">${iconHtml(a)}<i>→</i>${iconHtml(b)}</span><div><b>${SKILLS[a].name} → ${SKILLS[b].name}　${badge}</b><p>${title ? `<em>${title}</em>　` : ''}${desc}</p></div></div>`);
    const btn = el(`<button class="equip-pair">${on ? '已在套路中' : '装入套路'}</button>`);
    btn.disabled = on;
    btn.onclick = () => {
      equipPair(G, [a, b]);
      ui.audio.play('click');
      G.toast(`已装入「${SKILLS[a].name}」与「${SKILLS[b].name}」`);
      ui.redo('arts');
    };
    c.append(btn);
    list.append(c);
  };

  const s1 = sec('破绽铺垫与收尾', '再多学一门铺垫或收尾武学，这里便会列出可连成的招式。');
  for (const mark of Object.keys(MARKS)) {
    const makers = Object.keys(MAKE).filter(id => MAKE[id] === mark && learned(id));
    const finishers = Object.keys(FINISH).filter(id => FINISH[id].mark === mark && learned(id));
    for (const a of makers) for (const b of finishers) {
      const F = FINISH[b];
      addRow(s1.list, a, b, `<span class="tag ${mark}">${MARKS[mark].name}</span>`, F.name, F.desc);
    }
  }
  if (!s1.list.childElementCount) s1.list.append(el(`<p class="dim">${s1.empty}</p>`));

  const s2 = sec('招式互相接应', '习得相接的两门基础武学后，可在此一键装入套路。');
  for (const P of Object.values(PAIRS)) {
    if (!learned(P.first) || !learned(P.second)) continue;
    addRow(s2.list, P.first, P.second, `<span class="tag pair">接应</span>`, P.name, P.desc);
  }
  if (!s2.list.childElementCount) s2.list.append(el(`<p class="dim">${s2.empty}</p>`));
}

export function artsPanel(ui) {
  const G = ui.G, s = G.save, practice = G.guide.stage === 'pair', running = practice ? null : s.inner;
  const tab = practice ? 'list' : (ui.artsTab || 'list');
  const b = el('<div class="arts"><div class="sets-row"></div><div class="bar"></div></div>');
  const row = b.querySelector('.sets-row'), bar = b.querySelector('.bar');
  stashSet(s);
  if (practice) ui.art = 'chunyang';
  if (!SKILLS[ui.art] && !INNER[ui.art]) ui.art = s.slots.find(Boolean) || s.inner;
  if (s.slots[ui.sel]) ui.sel = null;

  let back, info;
  const show = k => {
    clearTimeout(back);
    if (!info) return;
    if (info.firstChild?.dataset.show !== k) info.replaceChildren(detail(ui, k, act));
    const mates = matesOf(k);
    b.querySelectorAll('.tile, .sl').forEach(t => { t.classList.toggle('mate', mates.includes(t.dataset.k)); t.classList.toggle('held', t.dataset.k === ui.art); });
  };
  const done = () => { ui.sel = null; ui.audio.play('click'); ui.redo('arts'); if (G.controls.device === 'pad') ui.win.querySelector('.info .bs button')?.focus(); };
  const act = {
    running, done,
    pin(k) { ui.art = k; show(k); },
    // 先放进选中的空格，再找别的空格；都满了就换下最后一格
    toggle(k) {
      const at = s.slots.indexOf(k), free = s.slots.indexOf(null);
      if (at >= 0) s.slots[at] = null; else putArt(s, k, ui.sel ?? (free >= 0 ? free : s.slots.length - 1));
      ui.art = k; done();
    },
  };

  SET_NAMES.forEach((name, i) => {
    const t = s.sets.list[i], on = s.sets.at === i;
    const q = el(`<button class="set-tab ${on ? 'on' : ''}"><b>${name}</b>${t ? `<span>${[t.inner, ...t.slots.filter(Boolean)].map(k => `<u data-k="${k}">${iconHtml(k)}</u>`).join('')}</span>` : '<small>空，点此新建</small>'}</button>`);
    q.onclick = () => { if (switchSet(G, i)) { ui.sel = null; ui.redo('arts'); } };
    row.append(q);
  });
  row.append(el(`<p class="dim">内功、六格武学和兵器一起存。平时按 <kbd data-hint="set">${G.controls.name('set')}</kbd> 切换。</p>`));

  const mountTabs = w => {
    if (practice) return;
    const tabRow = el('<div class="arts-tabs"></div>');
    for (const [k, label] of [['list', '武学与内功'], ['combo', '搭配']]) {
      const tb = el(`<button class="${tab === k ? '' : 'ghost'}" data-art-tab="${k}">${label}</button>`);
      tb.onclick = () => { ui.artsTab = k; ui.redo('arts'); };
      tabRow.append(tb);
    }
    w.querySelector('header').insertBefore(tabRow, w.querySelector('.x'));
  };

  s.slots.forEach((id, i) => {
    const d = SKILLS[id], q = el(`<button class="sl ${!d && ui.sel === i ? 'on' : ''}" data-i="${i}" ${d ? `data-k="${id}"` : ''}><kbd data-hint="art${i + 1}">${G.controls.name('art' + (i + 1))}</kbd>${d ? iconHtml(id) : '<span class="ic none"></span>'}${d?.name || '空'}</button>`);
    q.onclick = () => {
      if (q.dataset.moved) return;
      if (d) act.pin(id); else { ui.sel = ui.sel === i ? null : i; ui.redo('arts'); }
    };
    if (d) { q.ondblclick = () => act.toggle(id); draggable(q, id, ui, i); }
    bar.append(q);
  });
  bar.append(el(`<p class="dim">${practice ? '点右侧的「运转」，再使一招罗汉拳。' : '悬停看详情，点一下固定。<br>拖动换位，双击放入或卸下。'}<br>修为 <b>${s.sp}</b></p>`));

  if (tab === 'combo') {
    const wrap = el('<div class="combo-wrap"></div>');
    comboPage(ui, wrap);
    b.append(wrap);
    mountTabs(ui.frame('武学', b, 'wide'));
    return;
  }

  const cols = el('<div class="cols"><div class="pool"><h3>内功</h3><div class="tiles inners"></div><h3>武学</h3><div class="picks"></div><div class="tiles skills"></div></div><div class="info"></div></div>');
  b.append(cols);
  info = cols.querySelector('.info');
  const inners = cols.querySelector('.inners'), skills = cols.querySelector('.skills'), picks = cols.querySelector('.picks');

  for (const k in INNER) { const t = tile(k, s, running === k); t.onclick = () => act.pin(k); inners.append(t); }
  for (const k in SKILLS) {
    const t = tile(k, s, s.slots.includes(k)); skills.append(t);
    t.onclick = () => { if (!t.dataset.moved) act.pin(k); };
    if (s.skills[k]) { t.ondblclick = () => act.toggle(k); draggable(t, k, ui); }
  }
  const sift = () => {
    const f = FILTERS.find(q => q[0] === ui.artFilter) || FILTERS[0];
    picks.querySelectorAll('button').forEach(q => q.classList.toggle('on', q.dataset.f === f[0]));
    skills.querySelectorAll('.tile').forEach(t => t.classList.toggle('fade', !f[2](t.dataset.k)));
  };
  for (const [k, name, , mark] of FILTERS) { const q = el(`<button data-f="${k}">${mark ? `<i class="dot end ${mark}"></i>` : ''}${name}</button>`); q.onclick = () => { ui.artFilter = ui.artFilter === k ? 'all' : k; sift(); }; picks.append(q); }
  sift();

  const peek = e => {
    if (ui.win?.classList.contains('dragging')) return;
    const t = e.target.closest('[data-k]');
    if (t) show(t.dataset.k);
    else if (info.contains(e.target)) show(ui.art);
    else { clearTimeout(back); back = setTimeout(() => b.isConnected && show(ui.art), BACK); }
  };
  b.addEventListener('pointerover', peek); b.addEventListener('focusin', peek);
  b.addEventListener('pointerleave', () => { clearTimeout(back); show(ui.art); });
  show(ui.art);
  mountTabs(ui.frame('武学', b, 'wide'));
}
