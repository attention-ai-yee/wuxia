// 江湖名录（见闻录子页）：只读存档，列出六处营地、六位守关强敌与六派留空页。
// 等 wilds.js 与 schools.js 合入 main 后，可直接传入或挂接数据，当前回退使用 heart_lore.js 的同源清单。
import { ATLAS } from '../data/maps.js';
import { CAMP_LORE, GUARD_LORE } from '../data/heart_lore.js';

const node = (tag, text = '', cls = '') => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.textContent = text;
  return el;
};

/** 收集营地与守关条目：优先读 wilds.js（若已合入并传入/挂出），否则回退 heart_lore.js */
export function rosterItems(wilds = globalThis.__jy?.WILDS) {
  const camps = [], guards = [];
  if (wilds) {
    for (const [map, data] of Object.entries(wilds)) {
      for (const c of data.camps || []) camps.push({ id: c.id, name: c.name, map });
      for (const g of data.guards || []) guards.push({ id: g.id, name: g.name, map });
    }
  } else {
    for (const [id, c] of Object.entries(CAMP_LORE)) camps.push({ id, name: c.name, map: c.map });
    for (const [id, g] of Object.entries(GUARD_LORE)) guards.push({ id, name: g.name, map: g.map });
  }
  return { camps, guards };
}

/** 统计当前存档已清营地与已胜守关数量（只读，不改存档） */
export function rosterCount(s, wilds) {
  const { camps, guards } = rosterItems(wilds);
  const campDone = camps.filter(c => !!s.sites?.camp?.[c.id]).length;
  const guardDone = guards.filter(g => !!s.sites?.guard?.[g.id]).length;
  return { done: campDone + guardDone, total: camps.length + guards.length };
}

function isHeard(s, kind, item) {
  if (kind === 'camp' && s.sites?.camp?.[item.id]) return true;
  if (kind === 'guard' && s.sites?.guard?.[item.id]) return true;
  if (s.sites?.seen?.[item.id]) return true;
  return (s.seen || []).includes(item.map);
}

/** 渲染见闻录「名录」左栏目录 */
export function fillRosterIndex(ui, index, page, wilds, schools) {
  const s = ui.G.save;
  const { camps, guards } = rosterItems(wilds);
  const addRow = (key, label) => {
    const q = node('button', label);
    q.dataset.note = key;
    const open = () => {
      if (q.getAttribute('aria-pressed') === 'true') return;
      for (const row of index.children) row.setAttribute('aria-pressed', String(row === q));
      showRoster(ui, page, key, wilds, schools);
    };
    q.onclick = q.onfocus = open;
    index.append(q);
  };

  addRow('summary', '营地与守关总览');
  for (const c of camps) {
    const cleared = !!s.sites?.camp?.[c.id];
    const heard = isHeard(s, 'camp', c);
    const mapName = ATLAS[c.map]?.[2] || c.map;
    addRow('camp:' + c.id, heard ? `${c.name} · ${mapName}${cleared ? '（已清）' : ''}` : `尚未听说 · ${mapName}`);
  }
  for (const g of guards) {
    const beaten = !!s.sites?.guard?.[g.id];
    const heard = isHeard(s, 'guard', g);
    const mapName = ATLAS[g.map]?.[2] || g.map;
    addRow('guard:' + g.id, heard ? `${g.name} · ${mapName}${beaten ? '（已胜）' : ''}` : `尚未听说 · ${mapName}`);
  }
  addRow('schools', '六派名录');

  index.scrollTop = 0;
  index.firstChild?.onclick();
}

/** 渲染见闻录「名录」右栏详情（只读存档） */
export function showRoster(ui, box, key, wilds, schools = globalThis.__jy?.SCHOOLS) {
  const s = ui.G.save;
  const { camps, guards } = rosterItems(wilds);
  box.replaceChildren();
  box.dataset.entry = key;

  if (key === 'summary') {
    const { done, total } = rosterCount(s, wilds);
    box.append(node('div', `已破营地与守关 ${done} / ${total}`, 'note-caption'));
    box.append(node('h3', '江湖名录'));
    const tbl = node('div', '', 'roster-list');
    for (const c of camps) {
      const cleared = !!s.sites?.camp?.[c.id], heard = isHeard(s, 'camp', c);
      const row = node('div', '', 'roster-row' + (cleared ? ' done' : ''));
      row.append(
        node('b', heard ? c.name : '尚未听说'),
        node('span', `${ATLAS[c.map]?.[2] || c.map} · 营地`),
        node('em', cleared ? '已清' : heard ? '未清' : '未闻'),
      );
      tbl.append(row);
    }
    for (const g of guards) {
      const beaten = !!s.sites?.guard?.[g.id], heard = isHeard(s, 'guard', g);
      const row = node('div', '', 'roster-row' + (beaten ? ' done' : ''));
      row.append(
        node('b', heard ? g.name : '尚未听说'),
        node('span', `${ATLAS[g.map]?.[2] || g.map} · 守关`),
        node('em', beaten ? '已胜' : heard ? '未胜' : '未闻'),
      );
      tbl.append(row);
    }
    box.append(tbl);
  } else if (key.startsWith('camp:')) {
    const id = key.slice(5), item = camps.find(c => c.id === id);
    if (!item) return;
    const cleared = !!s.sites?.camp?.[id], heard = isHeard(s, 'camp', item), lore = CAMP_LORE[id];
    const mapName = ATLAS[item.map]?.[2] || item.map;
    if (!heard) {
      box.append(node('div', `${mapName} · 营地`, 'note-caption'), node('h3', '尚未听说'), node('p', '尚未踏足此境，暂不知晓此处营地底细。', 'dim'));
    } else {
      box.append(node('div', `${mapName} · 营地　${cleared ? '已清剿' : '未清剿'}`, 'note-caption'), node('h3', item.name));
      const lines = lore?.lines || [];
      if (lines[0]) box.append(node('p', lines[0]));
      if (cleared && lines[1]) box.append(node('p', lines[1]));
      else if (!cleared) box.append(node('p', '清剿此营后可补全其余来历。', 'dim'));
    }
  } else if (key.startsWith('guard:')) {
    const id = key.slice(6), item = guards.find(g => g.id === id);
    if (!item) return;
    const beaten = !!s.sites?.guard?.[id], heard = isHeard(s, 'guard', item), lore = GUARD_LORE[id];
    const mapName = ATLAS[item.map]?.[2] || item.map;
    if (!heard) {
      box.append(node('div', `${mapName} · 守关强敌`, 'note-caption'), node('h3', '尚未听说'), node('p', '尚未踏足此境，暂不知晓守关之人名号。', 'dim'));
    } else {
      box.append(node('div', `${mapName} · 守关强敌　${beaten ? '已胜过' : '未胜过'}`, 'note-caption'), node('h3', item.name));
      const origin = lore?.origin || [];
      if (origin[0]) box.append(node('p', origin[0]));
      if (beaten) {
        for (const line of origin.slice(1)) box.append(node('p', line));
        if (lore?.after) box.append(node('p', lore.after, 'note-tip'));
      } else {
        box.append(node('p', '胜过此人后可记下完整来历与后话。', 'dim'));
      }
    }
  } else if (key === 'schools') {
    box.append(node('div', '六派名录', 'note-caption'), node('h3', '六派心法'));
    if (!schools) {
      box.append(node('p', '流派心法尚未接入，此处暂留空页，待六派合入后自动显现各派打法与习得情况。', 'dim'));
    } else {
      const tbl = node('div', '', 'roster-list');
      for (const [id, sc] of Object.entries(schools)) {
        const own = !!s.inners?.[id];
        const row = node('div', '', 'roster-row' + (own ? ' done' : ''));
        row.append(node('b', sc.name || id), node('span', sc.play || sc.desc || ''), node('em', own ? '已会' : '未会'));
        tbl.append(row);
      }
      box.append(tbl);
    }
  }
  box.scrollTop = 0;
}
