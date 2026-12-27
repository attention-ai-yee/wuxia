import { LABELS } from '../data/labels.js';
import { STRETCH, clamp } from '../engine/common.js';

const NO = '"Noto","Microsoft YaHei",sans-serif', BRUSH = '"Brush","KaiTi",serif';
const range = LABELS.reach;

export function say(h, s, x, y, alpha, foe = false) {
  const { field, u, g } = h, font = (foe ? 16 : 13.5) * u;
  g.font = `${font}px ${NO}`;
  const w = g.measureText(s).width + 24 * u, height = (foe ? 32 : 26) * u;
  const at = field.fit(x, y, w + 6 * u, height + 6 * u, foe ? range.line : range.prompt);
  if (!at) return;
  g.globalAlpha = alpha;
  g.fillStyle = foe ? 'rgba(247,237,212,.94)' : 'rgba(248,240,220,.88)';
  g.strokeStyle = 'rgba(70,50,34,.8)';
  g.lineWidth = 1.4 * u;
  g.beginPath();
  g.roundRect(at.x - w / 2, at.y - height / 2, w, height, 5 * u);
  g.fill(); g.stroke();
  h.text(s, at.x, at.y, font, '#3a2a1e', { al: 'center', bl: 'middle', st: 0 });
  g.globalAlpha = 1;
}

export function enemyBars(h, game, dt) {
  const { field, g, u, o } = h, lines = [];
  for (const f of game.foes) {
    if (f.dead || f.hidden || f.dummy || (f.alpha ?? 1) < .3) continue;
    const speaks = f.say && f.say.t < 4.5;
    const bar = !f.boss && !f.practice && (f.aggro || f.hp < f.maxHp);
    if (!speaks && !bar && !f.practice) continue;
    const y = f.gy + 2.25 * (f.scale || 1) * STRETCH + (f.air || 0);
    game.view.project(f.x, y, f.z, o);
    if (speaks) {
      f.say.t += dt;
      lines.push({ say: f.say, x: o.x, y: o.y });
    }
    if (f.practice) {
      const at = field.fit(o.x, o.y - 14 * u, 122 * u, 24 * u, range.prompt);
      if (at) h.text(f.cued ? '现在弹反' : f.name, at.x, at.y, 17 * u, f.cued ? '#ffdb78' : '#fff4dc',
        { al: 'center', bl: 'middle', w: 650 });
    }
    if (!bar) continue;
    const k = f.hp / f.maxHp;
    let w = 58 * u;
    f.hs = f.hs === undefined ? k : Math.max(k, f.hs - dt * .7);
    let at = field.fit(o.x, o.y + 4 * u, w + 5 * u, 16 * u, range.bar);
    if (!at) {
      w = 44 * u;
      at = field.fit(o.x, o.y + 4 * u, w + 5 * u, 14 * u, range.crowded);
    }
    if (!at) continue;
    const x = at.x - w / 2, top = at.y - 4 * u;
    g.fillStyle = 'rgba(24,18,14,.75)';
    g.fillRect(x - 1, top - 1, w + 2, 6 * u + 2);
    g.fillStyle = '#f4dfae'; g.fillRect(x, top, w * f.hs, 6 * u);
    g.fillStyle = f.spare ? '#c9953a' : '#b8372b'; g.fillRect(x, top, w * k, 6 * u);
    if (f.poise > 40) {
      g.fillStyle = '#e8c97a';
      g.fillRect(x, top + 7.5 * u, w * clamp(f.poiseV / f.poise, 0, 1), 2 * u);
    }
    if (f.elite) {
      g.font = `650 ${15 * u}px ${NO}`;
      const spot = field.fit(at.x, top - 16 * u, g.measureText(f.name).width + 6 * u, 22 * u, range.name);
      if (spot) h.text(f.name, spot.x, spot.y, 15 * u, '#ffe2a0', { al: 'center', bl: 'middle', w: 650 });
    }
  }
  for (const row of lines) {
    say(h, row.say.s, row.x, row.y - 32 * u, clamp((4.5 - row.say.t) * 2, 0, 1), true);
  }
}

export function floating(h, game) {
  const { field, g, u, o } = h;
  for (const t of game.texts) {
    const number = typeof t.s === 'number';
    if (t.input || (number && !game.ui.set.numbers)) continue;
    const k = t.t, y = t.y + (t.slow ? k * .5 : (1 - (1 - k) ** 3) * LABELS.rise);
    game.view.project(t.x, y, t.z, o);
    if (o.x < 0 || o.x > field.w || o.y < 0 || o.y > field.h) continue;
    const pop = game.texts.length > LABELS.crowd ? LABELS.soft : LABELS.beat;
    const size = (number ? (t.big ? 30 : 21) : t.big ? 27 : 17) * u *
      (1 + Math.max(0, 1 - k / LABELS.pop) * pop);
    const f = number ? '"Georgia",serif' : BRUSH, w = number ? 'bold' : '';
    g.font = `${w} ${size}px ${f}`;
    const width = g.measureText(t.s).width + 7 * u;
    const at = field.fit(o.x, o.y - size * .35, width, size * 1.1 + 4 * u, range.float, t);
    if (!at) continue;
    g.globalAlpha = clamp((1 - k) * 3, 0, 1);
    h.text(t.s, at.x, at.y, size, t.c || '#fff', { al: 'center', bl: 'middle', f, w, st: 4 * u });
  }
  g.globalAlpha = 1;
}
