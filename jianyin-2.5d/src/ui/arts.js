// 武学窗口：上面是三组套路和六格快捷栏，按住图标可以拖动换位；下面左边内功、右边武学
import { SKILLS, INNER, RESO, INNER_SRC } from '../data/arts.js';
import { SET_NAMES, switchSet, putArt, stashSet } from '../game/sets.js';
import { roleOf } from '../data/combos.js';
import { iconHtml } from './icons.js';

const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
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

export function artsPanel(ui) {
  const G = ui.G, s = G.save, practice = G.guide.stage === 'pair';
  const b = el('<div class="arts"><div class="sets-row"></div><div class="bar"></div><div class="cols"><div class="l"><h3>内功</h3></div><div class="r"><h3>武学</h3></div></div></div>');
  const row = b.querySelector('.sets-row'), bar = b.querySelector('.bar'), l = b.querySelector('.l'), r = b.querySelector('.r');
  stashSet(s);
  SET_NAMES.forEach((name, i) => {
    const t = s.sets.list[i], on = s.sets.at === i;
    const q = el(`<button class="set-tab ${on ? 'on' : ''}"><b>${name}</b>${t ? `<span>${[t.inner, ...t.slots.filter(Boolean)].map(iconHtml).join('')}</span>` : '<small>空，点此新建</small>'}</button>`);
    q.onclick = () => { if (switchSet(G, i)) { ui.sel = null; ui.redo('arts'); } };
    row.append(q);
  });
  row.append(el(`<p class="dim">内功、六格武学和兵器一起存。平时按 <kbd data-hint="set">${G.controls.name('set')}</kbd> 切换。</p>`));

  s.slots.forEach((id, i) => {
    const d = SKILLS[id], q = el(`<button class="sl ${ui.sel === i ? 'on' : ''}" data-i="${i}"><kbd data-hint="art${i + 1}">${G.controls.name('art' + (i + 1))}</kbd>${d ? iconHtml(id) : '<span class="ic none"></span>'}${d?.name || '空'}</button>`);
    // 点一格选中，再点另一格，两格对调
    q.onclick = () => {
      if (q.dataset.moved) return;
      const a = ui.sel;
      if (a == null) ui.sel = i;
      else { if (a !== i) [s.slots[a], s.slots[i]] = [s.slots[i], s.slots[a]]; ui.sel = null; }
      ui.redo('arts');
    };
    if (d) draggable(q, id, ui, i);
    bar.append(q);
  });
  bar.append(el(`<p class="dim">${practice ? '点纯阳功旁的「运转」，再使一招罗汉拳。' : '按住图标拖到别的格子就换位，拖出栏外是卸下。'}<br>修为 <b>${s.sp}</b></p>`));

  for (const k in INNER) {
    const d = INNER[k], lv = s.inners[k], on = s.inner === k && !practice;
    if (!lv) { if (INNER_SRC[k]) l.append(el(`<div class="card off">${iconHtml(k)}<div><b>${d.name}</b><p>来历：${INNER_SRC[k]}</p></div></div>`)); continue; }
    const c = ui.card(k, d.color, `${d.name}　${lv} 层`, d.desc, on), rs = Object.keys(RESO).filter(q => q.startsWith(k + '+'));
    c.lastChild.append(el(`<p class="rs">共鸣：${rs.map(q => { const id = q.split('+')[1]; return `<span class="${s.skills[id] ? '' : 'no'}">${SKILLS[id].name}</span>`; }).join('、')}</p>`));
    const bs = el('<div class="bs"></div>'), q = el(`<button ${on ? 'disabled' : ''}>${on ? '运转中' : '运转'}</button>`);
    q.onclick = () => { s.inner = k; G.calc(); ui.audio.play('bell', null, { v: -5 }); if (!G.guide.pair(k)) ui.redo('arts'); };
    bs.append(q, ui.up('inner', k, lv)); c.append(bs); l.append(c);
  }
  for (const k in SKILLS) {
    const d = SKILLS[k], lv = s.skills[k], at = s.slots.indexOf(k);
    if (!lv) { r.append(el(`<div class="card off">${iconHtml(k)}<div><b>${d.name}</b><p>${d.src ? '来历：' + d.src : ''}</p></div></div>`)); continue; }
    const rs = s.book.links[s.inner + '+' + k] && RESO[s.inner + '+' + k];
    const c = ui.card(k, d.color, `${d.name}　${lv} 层`, `<i>${TYPE[d.type]}${d.need ? { sword: '·需剑', saber: '·需刀', blade: '·需刀剑' }[d.need] : ''}　内力 ${d.cost}　调息 ${d.cd} 息</i>${d.desc}`, at >= 0);
    const role = roleOf(k); if (role) c.querySelector('div').append(el(`<p class="rs role"><b class="${role.mark || ''}">${role.kind}</b>${role.text}</p>`));
    if (rs) c.querySelector('div').append(el(`<p class="rs hot">共鸣「${rs[0]}」：${rs[1]}</p>`));
    const bs = el('<div class="bs"></div>'), q = el(`<button>${at >= 0 ? '卸下' : '放入'}</button>`);
    // 先放空格；满了就放进选中的那一格，没选过便换下最后一格
    q.onclick = () => {
      if (at >= 0) s.slots[at] = null;
      else { const free = s.slots.indexOf(null); putArt(s, k, ui.sel ?? (free >= 0 ? free : s.slots.length - 1)); }
      ui.sel = null; ui.redo('arts');
    };
    bs.append(q, ui.up('skill', k, lv)); c.append(bs); draggable(c, k, ui); r.append(c);
  }
  ui.frame('武学', b, 'wide');
}
