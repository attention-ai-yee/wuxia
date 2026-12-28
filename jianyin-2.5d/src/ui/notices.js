import { clamp } from '../engine/common.js';
import { wash, LINE } from './ink.js';

const NO = '"Noto","Microsoft YaHei",sans-serif';
const MENU = [['bag', '行囊'], ['arts', '武学'], ['journal', '任务簿'], ['map', '舆图'], ['menu', '菜单']];

export function menuKeys(h, game, width) {
  const { g, u } = h, rows = [[]];
  let x = 0;
  for (const [id, label] of MENU) {
    const key = game.controls.name(id);
    g.font = `700 ${11 * u}px ${NO}`;
    const cap = Math.max(17 * u, g.measureText(key).width + 9 * u);
    g.font = `${13 * u}px ${NO}`;
    const w = cap + 5 * u + g.measureText(label).width;
    if (x && x + w > width) { rows.push([]); x = 0; }
    rows.at(-1).push({ key, label, cap, x });
    x += w + 12 * u;
  }
  rows.forEach((row, i) => {
    const y = h.field.h - (22 + (rows.length - i - 1) * 21) * u;
    for (const it of row) {
      const l = 18 * u + it.x;
      g.fillStyle = 'rgba(26,20,15,.78)'; g.strokeStyle = LINE; g.lineWidth = 1;
      g.beginPath(); g.roundRect(l, y - 13 * u, it.cap, 17 * u, 3 * u); g.fill(); g.stroke();
      h.text(it.key, l + it.cap / 2, y - .5 * u, 11 * u, '#f0d9a2', { al: 'center', w: 700, st: 0 });
      h.text(it.label, l + it.cap + 5 * u, y, 13 * u, '#f5e9cd', { st: 3 * u });
    }
  });
}

// 任务下方留给见闻和掉落，场地中央留给出招和受击。
export function notices(h, game) {
  const { g, field, u } = h;
  if (!game.toasts.length) return;
  let y = field.h - 167 * u;
  for (let i = game.toasts.length - 1; i >= 0; i--) {
    const t = game.toasts[i], tip = t.c === 'tip';
    const size = (t.c ? 17 : 16) * u;
    g.font = `600 ${size}px ${NO}`;
    const rows = [];
    let line = t.s;
    if (g.measureText(line).width > 348 * u) {
      line = '';
      for (const ch of t.s) {
        if (g.measureText(line + ch).width > 346 * u && !'，。、；：）」'.includes(ch)) {
          rows.push(line);
          line = '';
        }
        line += ch;
      }
    }
    rows.push(line);
    const alpha = clamp(((tip ? 7 : 3.6) - t.t) * 2, 0, 1) * clamp(t.t * 6, 0, 1);
    const w = Math.max(...rows.map(s => g.measureText(s).width));
    const centerY = y - (rows.length - 1) * 11 * u;
    const pos = field.fit(24 * u + w / 2, centerY, w + 12 * u, rows.length * 22 * u, 160);
    const x = pos ? pos.x - w / 2 : 24 * u;
    y = (pos?.y ?? centerY) - (rows.length - 1) * 11 * u;
    g.globalAlpha = alpha;
    const color = t.c === 'gold' ? '#ffd76a' : tip ? '#c9f0e6' : '#fbf1d8';
    wash(g, x - 12 * u, y - 13 * u, w * 1.25 + 60 * u, (rows.length * 22 + 4) * u, .7);
    rows.forEach((s, j) => h.text(s, x, y + (j * 22 + 6) * u, size, color, { w: 600, st: 2.5 * u }));
    y -= 27 * u;
  }
  g.globalAlpha = 1;
}

export function interact(h, game) {
  if (!game.near || game.ui.busy || (game.near.t === 'npc' && game.foes.some(f => f.aggro && !f.dead))) return;
  const { field, g, u } = h, key = game.controls.name('use');
  g.font = `700 ${14 * u}px ${NO}`;
  const space = Math.max(32 * u, g.measureText(key).width + 14 * u);
  g.font = `${15 * u}px ${NO}`;
  const w = space + 31 * u + g.measureText(game.near.label).width;
  const cx = field.w / 2, cy = field.h - 148 * u;
  const pos = field.fit(cx, cy, w + 8 * u, 42 * u, 180);
  const x = (pos?.x ?? cx) - w / 2, y = (pos?.y ?? cy) - 17 * u;
  g.fillStyle = 'rgba(26,20,15,.84)';
  g.beginPath(); g.roundRect(x, y, w, 34 * u, 4 * u); g.fill();
  g.strokeStyle = LINE; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#e8cf93';
  g.beginPath(); g.roundRect(x + 8 * u, y + 6 * u, space, 22 * u, 3 * u); g.fill();
  h.text(key, x + 8 * u + space / 2, y + 22.5 * u, 14 * u, '#2c211a', { al: 'center', w: 700, st: 0 });
  h.text(game.near.label, x + space + 16 * u, y + 23 * u, 15 * u, '#fbf1d8', { st: 0 });
}
