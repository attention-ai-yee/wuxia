import { clamp } from '../engine/common.js';

const NO = '"Noto","Microsoft YaHei",sans-serif';
const MENU = [['bag', '行囊'], ['arts', '武学'], ['journal', '任务簿'], ['map', '舆图'], ['menu', '菜单']];

export function menuKeys(h, game, width) {
  const { g, u } = h, rows = [];
  let line = '';
  g.font = `${13 * u}px ${NO}`;
  for (const [id, label] of MENU) {
    const item = game.controls.name(id) + ' ' + label;
    const next = line ? line + '　' + item : item;
    if (line && g.measureText(next).width > width) {
      rows.push(line);
      line = item;
    } else line = next;
  }
  rows.push(line);
  rows.forEach((s, i) => h.text(s, 18 * u, h.field.h - (22 + (rows.length - i - 1) * 19) * u,
    13 * u, 'rgba(245,233,205,.96)', { st: 3 * u }));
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
    rows.forEach((s, j) => h.text(s, x, y + (j * 22 + 6) * u, size, color, { w: 600, st: 4 * u }));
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
  g.fillStyle = 'rgba(28,22,17,.78)';
  g.beginPath(); g.roundRect(x, y, w, 34 * u, 4 * u); g.fill();
  g.fillStyle = '#e8cf93';
  g.beginPath(); g.roundRect(x + 8 * u, y + 6 * u, space, 22 * u, 3 * u); g.fill();
  h.text(key, x + 8 * u + space / 2, y + 22.5 * u, 14 * u, '#2c211a', { al: 'center', w: 700, st: 0 });
  h.text(game.near.label, x + space + 16 * u, y + 23 * u, 15 * u, '#fbf1d8', { st: 0 });
}
