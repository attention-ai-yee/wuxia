import { JADES, WEAPONS } from '../data/arts.js';
import { QUALITY, STAT_NAME, TIERS } from '../data/gear.js';
import { LOOT_RULE as R, SHINE } from '../data/loot.js';
import { base, gearStats, weaponAtk } from '../game/gear.js';
import { equippable } from '../game/loot.js';

const plain = '#493826', up = '#246041', down = '#993c28';
const face = '"Noto","Microsoft YaHei",sans-serif';

function deltas(after, before) {
  const gains = [], losses = [];
  for (const k in STAT_NAME) {
    const [label, pct] = STAT_NAME[k];
    const diff = (after[k] || 0) - (before[k] || 0);
    const value = Math.round(Math.abs(diff) * (pct ? 1000 : 10)) / 10;
    if (!value) continue;
    const text = label + (diff > 0 ? ' +' : ' −') + value + (pct ? '%' : '');
    (diff > 0 ? gains : losses).push([text, diff > 0 ? up : down]);
  }
  if (!gains.length && !losses.length) return [['属性相同', plain]];
  // 词条放不下时，仍让玩家同时看见一项得失。
  if (losses.length && gains.length) gains.splice(1, 0, losses.shift());
  return gains.concat(losses);
}

function suit(on, old, it) {
  if (old?.tier === it.tier) return [];
  const count = tier => Object.values(on).filter(v => v.tier === tier).length;
  const changes = [];
  if (old?.tier && [2, 4].includes(count(old.tier)))
    changes.push(['失去' + TIERS[old.tier].name + count(old.tier) + '件', down]);
  if (it.tier && [1, 3].includes(count(it.tier)))
    changes.push(['凑齐' + TIERS[it.tier].name + (1 + count(it.tier)) + '件', up]);
  return changes;
}

export function compare(game, d) {
  const s = game.save;
  if (d.gear) {
    const on = s.gear.on, old = on[d.gear.slot];
    const name = old ? base(old).name + (old.plus ? ' +' + old.plus : '') : '空位';
    return { name, changes: suit(on, old, d.gear), rows: deltas(gearStats(d.gear), old ? gearStats(old) : {}) };
  }
  if (d.jade) {
    const old = JADES[s.jade];
    const rows = [[JADES[d.jade].desc, up]];
    if (old) rows.push(['原有　' + old.desc, down]);
    return { name: old?.name || '空位', rows };
  }
  const cur = s.armed ? s.weapon : game.fistWeapon();
  const stat = id => ({ ...WEAPONS[id], atk: weaponAtk(WEAPONS[id], s.weapons[id] || 0) });
  return { name: WEAPONS[cur].name + (s.weapons[cur] ? ' +' + s.weapons[cur] : ''), rows: deltas(stat(d.weapon), stat(cur)) };
}

function lines(c, rows, w) {
  const lines = [[], []];
  let row = 0, x = 0;
  const gap = 12;
  for (let i = 0; i < rows.length; i++) {
    const [str, col] = rows[i], width = Math.min(w, c.measureText(str).width);
    if (x + width > w) { row++; x = 0; }
    if (row >= lines.length) {
      const last = lines.at(-1);
      while (last.length && last.at(-1).end + gap + 28 > w) last.pop();
      last.push({ str: '…', col: plain, x: (last.at(-1)?.end || 0) + gap });
      break;
    }
    lines[row].push({ str, col, x, end: x + width });
    x += width + gap;
  }
  return lines;
}

function position(h, d) {
  const { field: f, u } = h, w = (R.panel + 12) * u, ht = (R.cardHeight + 10) * u;
  const right = f.w - w / 2 - 12 * u, y = f.end - ht / 2 - 6 * u;
  return f.fit(right, y, w, ht, R.cardReach, d) || f.fit(f.w - right, y, w, ht, R.cardReach);
}

export function drawCard(h, game) {
  const { loot } = game, d = loot.card;
  if (!d || game.cine || game.moving || loot.hidden || !equippable(game.save, d)) return;
  const pos = position(h, d);
  if (!pos) return;
  const { g: c, u } = h, w = R.panel, ht = R.cardHeight;
  const { ink } = SHINE[d.q], key = game.controls.name('equip');
  const time = loot.duration;
  const { name, rows, changes } = compare(game, d);
  const put = (s, x, y, size, col, limit = w, align = 'left') => {
    c.textAlign = align;
    c.font = '600 ' + size + 'px ' + face;
    c.fillStyle = col;
    c.fillText(s, x, y, limit);
  };
  c.save();
  c.translate(pos.x - w * u / 2, pos.y - ht * u / 2);
  c.scale(u, u);
  c.globalAlpha = Math.min(1, (time - d.age) / R.fade, .45 + d.age / R.fade);
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#2c201971';
  c.fillRect(0, 3, w + 1, ht);
  const paper = c.createLinearGradient(0, 0, w, ht);
  paper.addColorStop(0, '#fbedcef7');
  paper.addColorStop(.67, '#fff3dbf7');
  paper.addColorStop(1, '#e8d2a8f7');
  c.fillStyle = paper;
  c.fillRect(0, 0, w, ht);
  c.strokeStyle = '#937452a8';
  c.lineWidth = 1;
  c.strokeRect(3, 3, w - 6, ht - 6);
  c.fillStyle = ink;
  c.fillRect(0, 0, 4, ht);
  c.fillRect(0, ht - 3, w * Math.max(0, 1 - d.age / time), 3);
  h.icons.blit(d.icon, 36, 34, 42);
  c.strokeStyle = ink;
  c.strokeRect(15, 13, 42, 42);
  c.font = '700 14px ' + face;
  const keyW = Math.min(76, Math.max(26, c.measureText(key).width + 12));
  const keyX = w - 49 - keyW;
  c.fillStyle = '#3c2a1f';
  c.beginPath(); c.roundRect(keyX, 11, keyW, 23, 4); c.fill();
  put(key, keyX + keyW / 2, 28, 14, '#fff2cf', keyW - 6, 'center');
  put('换上', w - 43, 28, 15, plain);
  put(QUALITY[d.q].name + ' · ' + d.name, 66, 29, 18, ink, keyX - 72);
  let right = w - 12;
  if (loot.cards.length > 1) {
    const n = '余' + (loot.cards.length - 1) + '件';
    put(n, right, 51, 13, ink, 45, 'right');
    right -= 47;
  }
  let left = 66;
  const parts = [['现用 ' + name, plain], ...(changes || [])];
  c.font = '600 13px ' + face;
  const width = parts.reduce((sum, [s]) => sum + c.measureText(s).width, 0);
  const fit = Math.min(1, (right - left - (parts.length - 1) * 9) / width);
  for (const [s, color] of parts) {
    const space = c.measureText(s).width * fit;
    put(s, left, 51, 13, color, space);
    left += space + 9;
  }
  c.fillStyle = '#92795266';
  c.fillRect(14, 60, w - 28, 1);
  c.font = '600 ' + R.font + 'px ' + face;
  const r = lines(c, rows, w - 28);
  for (const [i, row] of r.entries()) {
    for (const { str, col, x } of row) put(str, 14 + x, (r[1].length ? 79 : 89) + i * 20, R.font, col, w - 28 - x);
  }
  c.restore();
}
