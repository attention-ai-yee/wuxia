import { CLOSER, CLOSE_KEYS } from '../data/combos.js';
import { clamp } from '../engine/common.js';

// 等候与借力放在连招记录旁边，暂停时随预输入一起停住。
export function drawWaiting(h, game, u, width, y) {
  const w = game.want, pending = w?.k === 'close' && !game.guide.active;
  const free = game.arena?.free;
  const notice = !pending && game.texts.findLast(t => t.input);
  if (!pending && !free && !notice) return;
  const parts = [];
  if (pending) parts.push(game.controls.name(CLOSE_KEYS[w.idx || 0]) + '  待接招');
  if (notice) parts.push(notice.s);
  if (free) parts.push('借力 · 下招免耗');
  const label = parts.join('　'), g = h.g;
  g.save();
  g.font = `700 ${15 * u}px "Noto","Microsoft YaHei",sans-serif`;
  const bw = g.measureText(label).width + 22 * u;
  const x = h.trailBox ? Math.max(6 * u, h.trailBox.x - bw - 10 * u) : (width - bw) / 2;
  const top = y - 56 * u;
  h.field.keep(x - 3 * u, top - 3 * u, bw + 6 * u, 38 * u);
  if (notice && !free) g.globalAlpha = clamp((1 - notice.t) * 4, 0, 1);
  g.fillStyle = 'rgba(26,20,15,.82)';
  g.beginPath();
  g.roundRect(x, top, bw, 32 * u, 5 * u);
  g.fill();
  h.text(label, x + bw / 2, top + 19 * u, 15 * u, notice && !free ? notice.c : '#ffe6a3', { al: 'center', w: 700 });
  if (pending) {
    g.fillStyle = '#ffd76a';
    g.fillRect(x + 6 * u, top + 26 * u, (bw - 12 * u) * clamp(w.t / CLOSER.wait, 0, 1), 2 * u);
  }
  g.restore();
}
