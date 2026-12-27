import { LOOT_RULE as R, SHINE } from '../data/loot.js';
import { QUALITY } from '../data/gear.js';
import { lerp } from '../engine/common.js';

function ellipse(c, x, y, r, h, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, r, h, 0, 0, 2 * Math.PI);
  c.fill();
}

function wash(c, x, y, w, h, col) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const ink = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  ink.addColorStop(0, col);
  ink.addColorStop(1, col.slice(0, 7) + '00');
  ellipse(c, 0, 0, 1, 1, ink);
  c.restore();
}

// 上挑的一笔。两翼各有收锋，绝品的两撇在尖端分开。
function stroke(c, h, foot, tip, w, ink) {
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(foot - w, 0);
  c.quadraticCurveTo(foot - w * .6, -h * .63, tip, -h);
  c.quadraticCurveTo(foot + w * .32, -h * .7, foot + w, 0);
  c.closePath();
  c.fill();
}

function plume(c, d, light, dim) {
  const { ink, edge, height } = light;
  const t = d.t - R.fly, bloom = Math.max(0, 1 - t / R.bloom);
  const pulse = Math.sin(t * 4 + d.x), top = d.q === R.best;
  const bright = d.q >= R.rare;
  c.save();
  c.globalAlpha *= dim ? .68 : 1;
  const r = R.icon * (d.q === 1 ? .79 : .67) + pulse + (dim ? 0 : 7 * bloom);
  wash(c, 0, 0, r * 1.6, r * .72, edge + (bright ? 'fc' : 'ad'));
  c.beginPath();
  c.ellipse(0, 0, r, r * .39, -.05, .15, 6.2);
  c.strokeStyle = ink + 'bf';
  c.lineWidth = 2;
  c.stroke();
  c.strokeStyle = edge;
  c.lineWidth = 1;
  c.stroke();
  if (height) {
    const h = height * (1 + .02 * pulse) * (1 - .58 * bloom ** 3);
    const color = c.createLinearGradient(0, 0, 0, -h);
    color.addColorStop(0, ink + 'af');
    color.addColorStop(.48, edge + 'e2');
    color.addColorStop(1, edge + '40');
    wash(c, 0, -h * .39, 20, h * .68, edge + 'c8');
    if (top) {
      stroke(c, h * .8, -2, -19, 9, color);
      stroke(c, h * .73, 1, 17, 8, color);
      stroke(c, h * .84, 0, -19, 2, '#ffecafcb');
      stroke(c, h * .77, 0, 17, 2, '#fff1b9bf');
    }
    stroke(c, h, 0, 0, 12, color);
    stroke(c, h, 0, 0, 4, '#fffbeae6');
    if (bright) {
      wash(c, 0, -h, 12, 15, edge);
      c.fillStyle = ink;
      c.strokeStyle = '#fff4d9';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(0, -h - 7);
      c.lineTo(4, -h);
      c.lineTo(0, -h + 7);
      c.lineTo(-4, -h);
      c.closePath();
      c.fill(); c.stroke();
      if (top) ellipse(c, 0, -h, 1.3, 2.3, '#ffeab6');
    }
    if (!dim) {
      const count = R.motes[d.q], alpha = c.globalAlpha;
      for (let i = 0; i < count; i++) {
        const f = (t / R.sparkle + i / count) % 1;
        const x = Math.sin(i * 3.7 + d.z + f * 3) * (10 + 10 * f);
        const y = -h * f;
        c.globalAlpha = alpha * Math.sin(f * Math.PI);
        c.translate(x, y);
        stroke(c, 6 + i % 5, 0, x * .12, 1.5, i % 2 ? edge : '#ffffec');
        c.translate(-x, -y);
      }
    }
  }
  c.restore();
}

function mark(h, d, o, dim) {
  const { g: c, u } = h, t = d.t - R.fly;
  const light = SHINE[d.q], landed = t >= 0;
  const bounce = landed ? 5 * Math.sin(Math.min(1, t / R.bounce) * Math.PI) : 0;
  const y = -R.icon * .47 - bounce - o.air;
  c.save();
  c.translate(o.x, o.y);
  c.scale(u, u);
  ellipse(c, 1, 1, R.icon * .54, R.icon * .2, '#2e1b1466');
  if (landed && d.q) plume(c, d, light, dim);
  c.translate(0, y);
  if (!landed) c.rotate(-.46 * Math.sin(d.t / R.fly * Math.PI) * (d.x < d.x0 ? 1 : -1));
  const half = R.icon / 2;
  c.beginPath();
  c.roundRect(-half, -half, R.icon, R.icon, 5);
  c.fillStyle = '#efdcb9';
  c.fill();
  c.strokeStyle = light.ink;
  c.lineWidth = 3;
  c.stroke();
  h.icons.blit(d.icon, 0, 0, R.icon);
  c.strokeStyle = light.edge;
  c.lineWidth = .85;
  c.stroke();
  c.restore();
  return y * u;
}

export function drawFloor(h, game) {
  const list = game.loot.ground;
  if (!list.length || game.loot.hidden) return;
  const { u, field } = h, v = game.view, o = {}, loft = {};
  const pad = R.icon * u;
  for (const d of list) {
    const f = Math.min(d.t / R.fly, 1), x = lerp(d.x0, d.x, f), z = lerp(d.z0, d.z, f);
    const y = lerp(d.y0, d.gy, f);
    v.project(x, y, z, o);
    if (o.x < -pad || o.x > field.w + pad || o.y < 0 || o.y > field.h + SHINE[d.q].height * u + pad) continue;
    o.air = 0;
    if (f < 1) {
      v.project(x, y + (1 - f) * (R.lift + 4 * R.arc * f), z, loft);
      o.air = (o.y - loft.y) / u;
    }
    const dy = mark(h, d, o, game.ui.set.dim);
    if (f >= 1 && d.q >= R.fine) field.keep(o.x - pad * .6, o.y + dy - pad * .6, pad * 1.2, pad * 1.2);
  }
}

// 先让出交手提示和气血条。名签挪远时，用引线指回实物。
export function drawNames(h, game) {
  const list = game.loot.ground;
  if (!list.length || game.loot.hidden) return;
  const { u, field, g: c } = h, o = {};
  for (const d of list) {
    if (d.q < R.fine || d.t < R.fly) continue;
    game.view.project(d.x, d.gy, d.z, o);
    if (o.x < 0 || o.y < 0 || o.x > field.w || o.y > field.end) continue;
    const text = QUALITY[d.q].name + ' · ' + d.name;
    const w = ((text.length - 1) * R.font + 16) * u, ht = 24 * u;
    const pos = field.fit(o.x, o.y + ht, w + 6 * u, ht + 6 * u, R.nameReach, d);
    if (!pos) continue;
    const { ink, edge } = SHINE[d.q];
    c.save();
    c.globalAlpha = Math.min(1, (d.t - R.fly) / R.fade);
    c.lineWidth = 1.3 * u;
    c.strokeStyle = ink;
    if (Math.abs(pos.x - o.x) > 10 * u || Math.abs(pos.y - o.y - ht) > 8 * u) {
      const foot = o.y + (pos.y < o.y ? -R.icon : 3) * u;
      c.beginPath(); c.moveTo(o.x, foot); c.lineTo(pos.x, pos.y);
      c.strokeStyle = edge;
      c.stroke();
    }
    c.fillStyle = '#f9eccff5';
    c.strokeStyle = ink;
    c.beginPath(); c.roundRect(pos.x - w / 2, pos.y - ht / 2, w, ht, 3 * u);
    c.fill(); c.stroke();
    h.text(text, pos.x, pos.y + 5 * u, R.font * u, ink, { al: 'center', w: 600, st: 0 });
    c.restore();
  }
}
