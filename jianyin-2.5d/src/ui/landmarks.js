import { LABELS } from '../data/labels.js';
import { TOWN_STALLS } from '../data/town.js';
import { STRETCH, clamp } from '../engine/common.js';
import { say } from './battleText.js';

// 箭头和步数一起让开小地图、任务和招式栏。仍按目标的方向旋转。
export function direction(h, game, mark) {
  if (!mark || game.boss) return;
  const { field, o, u, g } = h, { player: p, view: v } = game;
  v.project(mark.x, v.ground(mark.x, mark.z) + 2.9, mark.z, o);
  if (o.x >= 60 * u && o.x <= field.w - 60 * u && o.y >= 70 * u && o.y <= field.end) return;
  const cx = field.w / 2, cy = field.h / 2, a = Math.atan2(o.y - cy, o.x - cx);
  const dx = Math.cos(a), dy = Math.sin(a);
  const d = Math.min((cx - 90 * u) / Math.abs(dx || 1e-6), (cy - 215 * u) / Math.abs(dy || 1e-6));
  const gap = 20 * u;
  const pos = field.fit(cx + dx * (d - gap), cy + dy * (d - gap),
    (57 + Math.abs(dx) * 40) * u, (34 + Math.abs(dy) * 40) * u, LABELS.reach.line);
  if (!pos) return;
  g.save();
  g.translate(pos.x + dx * gap, pos.y + dy * gap);
  g.rotate(a);
  g.fillStyle = '#ffd26a';
  g.strokeStyle = 'rgba(40,28,16,.85)';
  g.lineWidth = 3 * u;
  g.beginPath();
  g.moveTo(16 * u, 0); g.lineTo(-8 * u, -10 * u);
  g.lineTo(-3 * u, 0); g.lineTo(-8 * u, 10 * u);
  g.closePath(); g.stroke(); g.fill();
  g.restore();
  h.text(Math.round(Math.hypot(mark.x - p.x, mark.z - p.z)) + ' 步',
    pos.x - dx * gap, pos.y - dy * gap, 13 * u, '#ffe2a0', { al: 'center', bl: 'middle' });
}

export function landmarks(h, game, deliveries) {
  const { field, g, u, o } = h, p = game.player, v = game.view;
  const distance = n => Math.hypot(n.x - p.x, n.z - p.z);
  const visible = () => o.x >= 0 && o.x <= field.w && o.y >= 0 && o.y <= field.end;
  function name(s, color, alpha, mark, exit = false) {
    if (!visible()) return;
    const size = (exit ? 21 : mark ? 15 : 14) * u, dy = mark ? 11 * u : 0;
    const y = o.y - (exit ? 6 : 11) * u - dy;
    const delivery=mark==='可交';
    const at = field.fit(o.x, y, Math.max(size*s.length+8*u,delivery?52*u:0),size+dy*2+6*u,LABELS.reach.name);
    if (!at) return;
    g.globalAlpha = alpha;
    if (delivery) {
      g.save();
      g.translate(at.x,at.y-dy);
      g.scale(u,u);
      g.lineWidth=1.5;
      g.fillStyle='#553414';
      g.strokeStyle='#ffdc80';
      g.beginPath();
      g.moveTo(-24,0); g.lineTo(-18,-10); g.lineTo(18,-10);
      g.lineTo(24,0); g.lineTo(18,10); g.lineTo(-18,10);
      g.closePath(); g.fill(); g.stroke(); g.restore();
      h.text(mark,at.x,at.y-dy,14*u,'#ffea98',{al:'center',bl:'middle',w:700,st:1});
    } else if (mark) h.text(mark, at.x, at.y - dy, 20 * u, mark === '!' ? '#8dfada' : '#ffd76a',
      { al: 'center', bl: 'middle', w: 700 });
    h.text(s, at.x, at.y + dy, size, color, { al: 'center', bl: 'middle',
      w: exit ? '' : 600, f: exit ? '"Brush","KaiTi",serif' : undefined });
    g.globalAlpha = 1;
  }
  // 先给能交付的委托留位置，避免名字被路人的闲聊挤掉。
  for (const n of game.npcs) {
    if (!deliveries.has(n.talk) || distance(n)>=15) continue;
    v.projectActor(n,2.15,o);
    name(n.name,'#fff3ce',clamp((15-distance(n))/4,0,1),'可交');
  }
  for (const n of game.npcs) {
    const selected=!!n.folkId && game.pin?.folkId===n.folkId;
    if (!n.talk && !n.chat && !n.errand && !selected && !n.folkId) continue;
    const d = distance(n);
    if ((n.errand||selected||n.folkId&&d<4) && d<15 && !n.chat) {
      v.projectActor(n,2.15,o);
      name(n.name+' · '+n.job,n.errand?'#ffdf8c':'#fff2d3',clamp((15-d)/4,0,1),n.errand?'？':null);
    }
    if (n.talk && !deliveries.has(n.talk) && d < 15) {
      v.projectActor(n, 2.15, o);
      name(n.name, '#fbf1d8', clamp((15 - d) / 4, 0, 1), game.quests.offer(n.talk) ? '!' : null);
    }
    if (n.chat && n.chat.t < 3.6 && d < 18) {
      v.projectActor(n, 2.25, o);
      const a = clamp(n.chat.t * 4, 0, 1) * clamp((3.6 - n.chat.t) * 2.5, 0, 1);
      if (visible()) say(h, n.chat.s, o.x, o.y - 25 * u, a * clamp((18 - d) / 4, 0, 1));
    }
  }
  for (const e of game.encounters || []) {
    if (e.resolved || e.fighting) continue;
    const d = distance(e);
    if (d >= 15) continue;
    v.projectActor(e, 2.15, o);
    name(e.name, '#fbf1d8', clamp((15 - d) / 4, 0, 1), '？');
  }
  for (const e of game.map.exits) {
    if (distance(e) >= 18) continue;
    v.project(e.x, v.ground(e.x, e.z) + 1.9, e.z, o);
    name(e.label, '#f6ead0', 1, null, true);
  }
  function place(n, height, color) {
    const d = distance(n);
    if (d >= 14) return;
    if (n.dummy) v.projectActor(n, height, o);
    else v.project(n.x, (n.gy ?? v.ground(n.x, n.z)) + height * STRETCH, n.z, o);
    name(n.name, color, clamp((14 - d) / 4, 0, 1));
  }
  if (game.map.id === 'town') for (const n of TOWN_STALLS) place(n, 2.05, '#f3dfab');
  for (const n of game.fishSpots || []) place(n, 1.8, '#96f1da');
  for (const f of game.foes) {
    if (f.dummy && !f.dead && !f.hidden && (f.alpha ?? 1) >= .3) place(f, 2.25, '#f3dfab');
  }
}
