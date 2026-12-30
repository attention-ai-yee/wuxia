import { NINTH, perfect } from '../data/ninth.js';
import { studyLink, trainingRoom } from './training.js';
import { waiting } from '../game/training.js';
import { capOf, NUM } from '../data/training.js';
// 武学和内功只在选定后更换详情。操作按钮始终对应正在阅读的条目。
import { SKILLS, INNER, RESO, INNER_SRC } from '../data/arts.js';
import { layerTable } from './innerLevels.js';
import { skillTable } from './skillLevels.js';
import { SET_NAMES, switchSet, putArt, stashSet, canChange, SLOT_OPEN } from '../game/sets.js';
import { MARKS, roleOf, ROUTES } from '../data/combos.js';
import { routes } from '../game/routes.js';
import { pairs, linksOf } from './hotbar.js';
import { iconHtml } from './icons.js';

const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const NEED = { sword: '需剑', saber: '需刀', blade: '需刀剑', bow: '需弓' };
const TYPE = { fist: '拳掌', finger: '指法', sword: '剑法', saber: '刀法', hidden: '暗器', bow: '箭术', blade: '兵器', move: '身法', guard: '护体' };

// 拖动和点选共用一次手势。滚动后浏览器可能补发 click，键盘确认仍要能用。
function tileInput(node, id, ui, from) {
  const canDrag = from !== undefined || !!ui.G.save.skills[id];
  let moved = false;
  const ignoreDrag = e => {
    if (moved && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  node.addEventListener('click', ignoreDrag, true);
  node.addEventListener('dblclick', ignoreDrag, true);
  node.addEventListener('pointerdown', e => {
    if (e.button || (e.isTrusted && !e.isPrimary)) return;
    moved = false;
    const x0 = e.clientX, y0 = e.clientY, win = ui.win, pool = node.closest('.pool');
    const top = pool.scrollTop;
    let ghost;
    const over = q => document.elementFromPoint(q.clientX, q.clientY)?.closest?.('.sl');
    const move = q => {
      if (q.pointerId !== e.pointerId || (moved && !ghost)) return;
      if (!ghost) {
        const dx = q.clientX - x0, dy = q.clientY - y0;
        if (Math.hypot(dx, dy) < 6) return;
        moved = true;
        // 列表上纵向滑动交给浏览器。横拖仍能装入招式栏。
        if (!canDrag || (from === undefined && e.pointerType === 'touch' && Math.abs(dy) >= Math.abs(dx))) return;
        ghost = el(`<div class="drag">${iconHtml(id)}</div>`); ui.root.append(ghost); win.classList.add('dragging');
      }
      ghost.style.left = q.clientX + 'px'; ghost.style.top = q.clientY + 'px';
      const hit = over(q);
      win.querySelectorAll('.sl').forEach(b => b.classList.toggle('drop', b === hit));
    };
    const stop = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); removeEventListener('blur', cancel);
      ghost?.remove(); win.classList.remove('dragging'); win.querySelectorAll('.drop').forEach(b => b.classList.remove('drop'));
    };
    const cancel = q => {
      if (q.type === 'pointercancel' && q.pointerId !== e.pointerId) return;
      moved = true; stop();
    };
    const up = q => {
      if (q.pointerId !== e.pointerId) return;
      moved ||= pool.scrollTop !== top || Math.hypot(q.clientX - x0, q.clientY - y0) >= 6;
      const hit = ghost && over(q), out = ghost && !hit && from !== undefined && !document.elementFromPoint(q.clientX, q.clientY)?.closest?.('.bar');
      stop();
      if (ui.win !== win) return;
      if (hit) { putArt(ui.G.save, id, +hit.dataset.i); ui.sel = null; }
      else if (out) ui.G.save.slots[from] = null;
      if (hit || out) { ui.audio.play('click'); ui.redo('arts'); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel); addEventListener('blur', cancel);
  });
}

// 方向键只移焦点。两列各自滚动，不重建正在阅读的详情。
function browse(pool, controls) {
  pool.addEventListener('keydown', e => {
    const tile = e.target.closest('.tile');
    if (!tile || e.altKey || e.ctrlKey || e.metaKey) return;
    const action = controls.action(e.code);
    if (action === 'use' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) tile.click();
      return;
    }
    if (!['left', 'right', 'up', 'down'].includes(action)) return;
    e.preventDefault(); e.stopPropagation();
    const items = [...pool.querySelectorAll('.tile')], i = items.indexOf(tile);
    let next;
    if (action === 'left' || action === 'right') next = items[i + (action === 'left' ? -1 : 1)];
    else {
      const rows = [...new Set(items.map(t => t.offsetTop))];
      const y = rows[rows.indexOf(tile.offsetTop) + (action === 'up' ? -1 : 1)];
      next = items.filter(t => t.offsetTop === y)
        .sort((a, b) => Math.abs(a.offsetLeft - tile.offsetLeft) - Math.abs(b.offsetLeft - tile.offsetLeft))[0];
    }
    if (next) { next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' }); }
  });
}

/** 筛选。同时只选一种，不合的变淡，位置不动，免得每次都要重新找 */
const FILTERS = [
  ['all', '全部', () => true],
  ['make', '铺垫', id => roleOf(id)?.kind === '铺垫'], ['finish', '收尾', id => roleOf(id)?.kind === '收尾'],
  ...Object.entries(MARKS).map(([k, m]) => [k, m.name, id => roleOf(id)?.mark === k, k]),
  ['fist', '拳掌', id => SKILLS[id].type === 'fist'], ['finger', '指法', id => SKILLS[id].type === 'finger'],
  ['blade', '刀剑', id => !!SKILLS[id].need && SKILLS[id].need !== 'bow'], ['hidden', '弓与暗器', id => ['hidden', 'bow'].includes(SKILLS[id].type)],
  ['body', '身法护体', id => ['move', 'guard'].includes(SKILLS[id].type)],
];

/** 能和它搭上的：武学看破绽和共鸣，内功看共鸣 */
function matesOf(k) {
  const echo = Object.keys(RESO).map(q => q.split('+'));
  return INNER[k] ? echo.filter(q => q[0] === k).map(q => q[1]) : [...pairs(k), ...echo.filter(q => q[1] === k).map(q => q[0])];
}

function tile(k, s, on) {
  const d = SKILLS[k] || INNER[k], lv = SKILLS[k] ? s.skills[k] : s.inners[k], role = SKILLS[k] && roleOf(k);
  return el(`<button class="tile ${lv ? '' : waiting(s,k)?'unlocked':'off'} ${on ? 'on' : ''}" data-k="${k}">${iconHtml(k)}${role ? `<i class="dot ${role.mark || ''} ${role.kind === '收尾' ? 'end' : ''}"></i>` : ''}<span${d.name.length > 4 ? ' class="long-name"' : ''}>${d.name}</span>${on ? `<em>${SKILLS[k] ? s.slots.indexOf(k) + 1 : '运'}</em>` : waiting(s,k)?'<em>研</em>':''}</button>`);
}

/** 右侧详情 */
function detail(ui, k, act) {
  const G = ui.G, s = G.save, skill = SKILLS[k], d = skill || INNER[k], lv = skill ? s.skills[k] : s.inners[k];
  const have = q => (SKILLS[q] ? s.skills[q] : s.inners[q]), at = s.slots.indexOf(k), role = skill && roleOf(k);
  const box = el(`<div class="info-in ${skill ? 'skill' : 'inner'}" data-show="${k}"><div class="top">${iconHtml(k)}<div><b>${d.name}</b><small>${skill ? TYPE[d.type] : '内功'}${skill && d.need ? '，' + NEED[d.need] : ''}　${lv ? lv+' 层 / '+capOf(k) : (waiting(s,k)?'可研习':'未学会')+' · 上限'+NUM[capOf(k)-1]+'层'}</small>${skill ? `<small>内力 ${d.cost}　调息 ${d.cd} 息</small>` : ''}</div></div><p>${d.desc}</p></div>`);
  const add = h => { const n = el(h); box.append(n); return n; };
  if (!lv) {
    add(`<p class="dim">${waiting(s,k)?'功谱已到手，研习后方可使用。':(skill ? d.src : INNER_SRC[k]) || '自幼所学'}</p>`);
    if (waiting(s,k)) box.append(studyLink(ui,k));
  }
  const open=el('<button class="rank-link">各层效果与用料</button>');
  open.onclick=()=>trainingRoom(ui,k);
  box.querySelector('.top b').after(open);
  const table=add(skill?skillTable(G,k):layerTable(G,k));
  table.onclick=e=>{
    const target=e.target.closest('[data-level]');
    if (target) trainingRoom(ui,k,+target.dataset.level);
  };
  const last=NINTH[k];
  if (last) {
    const gain=add(`<button class="ninth${perfect(k,lv)?' learned':''}" data-ninth="${k}" title="${last.desc}"><b>九层 · ${last.name}</b> ${last.hint}</button>`);
    gain.onclick=()=>trainingRoom(ui,k,capOf(k));
  }
  if (role) add(`<p class="rs role"><b class="${role.mark || ''}">${role.kind}</b>${role.text}</p>`);
  const row = (name, ids) => {
    if (!ids.length) return;
    const n = add(`<div class="mates"><span>${name}</span></div>`);
    for (const q of ids) { const c = el(`<button data-go="${q}" class="${have(q) ? '' : 'off'}" title="${(SKILLS[q] || INNER[q]).name}">${iconHtml(q)}${(SKILLS[q] || INNER[q]).name}</button>`); c.onclick = () => act.pin(q); n.append(c); }
  };
  const echo = Object.keys(RESO).map(q => q.split('+')).filter(q => q[skill ? 1 : 0] === k).map(q => q[skill ? 0 : 1]);
  if (skill && ROUTES[k]) {
    const opts = routes(s, k);
    const label = opts.length
      ? opts.map(o => o.path.map(id => SKILLS[id].name).join('→')).join(' / ')
      : ROUTES[k][0].map(id => SKILLS[id].name).join('→');
    add(`<p class="rs link"><b>${opts.length ? '连招' : '可配'}</b>${label}</p>`);
  }
  if (skill) for (const P of linksOf(k)) add(`<p class="rs link"><b>接应</b>${SKILLS[P.first].name}接${SKILLS[P.second].name}，「${P.name}」：${P.desc}</p>`);
  if (skill) row('搭配', pairs(k));
  row('共鸣', echo);
  // 没施展过的共鸣只说能共鸣，不说效果
  const link = skill && `${s.inner}+${k}`;
  if (link && RESO[link] && s.book.links[link]) add(`<p class="rs hot">共鸣「${RESO[link][0]}」：${RESO[link][1]}</p>`);
  if (!lv) return box;
  const bs = add('<div class="bs"></div>');
  if (skill) {
    const q = el(`<button>${at >= 0 ? '卸下' : '放入'}</button>`); q.onclick = () => act.toggle(k);
    bs.append(q, ui.up('skill', k));
    const to = add('<div class="to"><span>放到</span></div>');
    s.slots.forEach((_, i) => { const n = el(`<button class="ghost ${i === at ? 'on' : ''}" data-to="${i}">${i + 1}</button>`); n.onclick = () => { putArt(s, k, i); act.done(); }; to.append(n); });
  } else {
    const on = act.running === k, q = el(`<button ${on ? 'disabled' : ''}>${on ? '运转中' : '运转'}</button>`);
    q.onclick = () => { if (!canChange(G)) return; s.inner = k; G.flow.reset(); G.calc(); ui.audio.play('bell', null, { v: -5 }); if (!G.guide.pair(k)) ui.redo('arts'); };
    const hearts = el('<button class="ghost" data-to-hearts="' + k + '">心诀</button>');
    hearts.onclick = () => ui.hearts(null, k);
    const up = ui.up('inner', k);
    if (G.arena) {
      q.disabled = up.disabled = true;
      up.textContent = '下台再练';
    }
    bs.classList.add('inner-actions');
    bs.append(q, up, hearts);
  }
  return box;
}

export function artsPanel(ui) {
  const G = ui.G, s = G.save, practice = G.guide.stage === 'pair', running = practice ? null : s.inner;
  const b = el('<div class="arts"><div class="cols"><div class="pool"><div class="sets-row"></div><div class="bar"></div><h3>内功</h3><div class="tiles inners"></div><h3>武学</h3><div class="picks"></div><div class="tiles skills"></div></div><div class="info"></div></div></div>');
  const row = b.querySelector('.sets-row'), bar = b.querySelector('.bar'), info = b.querySelector('.info'), inners = b.querySelector('.inners'), skills = b.querySelector('.skills'), picks = b.querySelector('.picks');
  stashSet(s);
  const lesson = G.guide.lessonArt;
  if (lesson) ui.art = lesson;
  if (!SKILLS[ui.art] && !INNER[ui.art]) ui.art = s.slots.find(Boolean) || s.inner;
  if (s.slots[ui.sel]) ui.sel = null;

  const show = k => {
    if (info.firstChild?.dataset.show !== k) {
      info.replaceChildren(detail(ui, k, act));
      info.scrollTop = 0;
    }
    if (lesson === k) info.querySelector('.bs button')?.classList.add('lesson-action');
    const mates = matesOf(k);
    b.querySelectorAll('.tile, .sl').forEach(t => {
      t.classList.toggle('mate', mates.includes(t.dataset.k));
      t.classList.toggle('held', t.dataset.k === ui.art);
      if (t.matches('.tile')) t.setAttribute('aria-pressed', String(t.dataset.k === ui.art));
    });
  };
  const done = () => { ui.sel = null; ui.audio.play('click'); ui.redo('arts'); if (G.controls.device === 'pad') ui.win.querySelector('.info .bs button').focus(); };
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
    const q = el(`<button class="set-tab ${on ? 'on' : ''}"><b>${name}</b>${on ? `<kbd data-hint="set" title="换套路">${G.controls.name('set')}</kbd>` : ''}${t ? `<span>${[t.inner, ...t.slots.filter(Boolean)].map(k => `<u data-k="${k}">${iconHtml(k)}</u>`).join('')}</span>` : '<small>新建</small>'}</button>`);
    q.onclick = () => { if (switchSet(G, i)) { ui.sel = null; ui.redo('arts'); } };
    row.append(q);
  });

  s.slots.forEach((id, i) => {
    const d = SKILLS[id], q = el(`<button class="sl ${!d && ui.sel === i ? 'on' : ''}" data-i="${i}" ${d ? `data-k="${id}"` : ''}><kbd data-hint="art${i + 1}">${G.controls.name('art' + (i + 1))}</kbd>${d ? iconHtml(id) : '<span class="ic none"></span>'}${d?.name || '空'}</button>`);
    q.onclick = () => {
      if (d) act.pin(id); else { ui.sel = ui.sel === i ? null : i; ui.redo('arts'); }
    };
    if (d) { q.ondblclick = () => act.toggle(id); tileInput(q, id, ui, i); }
    bar.append(q);
  });
  SLOT_OPEN.slice(s.slots.length).forEach(lv => bar.append(el(`<span class="sl lock"><kbd>${lv} 重</kbd><span class="ic none"></span>未开</span>`)));
  const tip = lesson === 'luohan' ? '点罗汉拳，再点右侧的「放入」。'
    : practice ? '点纯阳功，再点右侧的「运转」。' : '';

  for (const k in INNER) { const t = tile(k, s, running === k); t.onclick = () => act.pin(k); tileInput(t, k, ui); inners.append(t); }
  for (const k in SKILLS) {
    const t = tile(k, s, s.slots.includes(k)); skills.append(t);
    t.onclick = () => act.pin(k);
    tileInput(t, k, ui);
    if (s.skills[k]) t.ondblclick = () => act.toggle(k);
  }
  const sift = () => {
    const f = FILTERS.find(q => q[0] === ui.artFilter) || FILTERS[0];
    picks.querySelectorAll('button').forEach(q => q.classList.toggle('on', q.dataset.f === f[0]));
    skills.querySelectorAll('.tile').forEach(t => t.classList.toggle('fade', !f[2](t.dataset.k)));
  };
  for (const [k, name, , mark] of FILTERS) { const q = el(`<button data-f="${k}">${mark ? `<i class="dot end ${mark}"></i>` : ''}${name}</button>`); q.onclick = () => { ui.artFilter = ui.artFilter === k ? 'all' : k; sift(); }; picks.append(q); }
  sift();

  browse(b.querySelector('.pool'), G.controls);
  show(ui.art);
  const header = ui.frame('武学', b, 'wide').querySelector('header');
  header.querySelector('.arts-summary')?.remove();
  const summary = el(`<div class="arts-summary"><span>修为 <b>${s.sp}</b></span><span>银两 <b>${s.silver}</b></span>${tip}</div>`);
  const pending=Object.keys({...INNER,...SKILLS}).filter(id=>waiting(s,id));
  if (pending.length && !lesson) {
    const next=el(`<button class="ghost" data-manual>待研习 ${pending.length}</button>`);
    next.onclick=()=>{
      const id=pending[(pending.indexOf(ui.art)+1)%pending.length];
      act.pin(id);
      const target=b.querySelector('.tile[data-k="'+id+'"]');
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'nearest'});
    };
    summary.append(next);
  }
  if (waiting(s,'ult') && !lesson) summary.append(studyLink(ui,'ult'));
  header.querySelector('h2').after(summary);
  if (G.controls.device !== 'pad') b.querySelector('.tile.held')?.focus({ preventScroll: true });
  if (lesson && G.controls.device === 'pad') info.querySelector('.lesson-action')?.focus();
}
