// 流派的界面：脚边的劲与势、敌人身上的寒、论剑台选流派和心诀
import { challengeBar } from './summit.js';
import { HEART_LORE } from '../data/heart_lore.js';
import { FORCE, INNER } from '../data/arts.js';
import { LABELS } from '../data/labels.js';
import { heat } from '../game/embers.js';
import { HEARTS, SCHOOLS, TRIAL } from '../data/schools.js';

const at = {};
/** 脚边几枚小点加一个字，攒满时亮起；九阴改在敌人脚边画积了几重寒 */
export function drawFlow(hud, G, u) {
  const F = G.flow, S = F.school, g = hud.g, p = G.player, v = G.view; if (!S || p.hp <= 0 || (G.near && !(p.combatT > 0))) return;
  const lamp = (x, y, on, r, color = S.c) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = on ? color : 'rgba(28,22,17,.55)'; g.fill(); g.lineWidth = 1.5 * u; g.strokeStyle = 'rgba(28,22,17,.85)'; g.stroke(); };
  if (F.max && F.n) {
    v.project(p.x, p.gy, p.z, at); const y = at.y + 18 * u, x0 = at.x - (F.max - 1) * 8 * u, beat = F.full ? 1 + Math.sin(G.time * 9) * .14 : 1;
    hud.field.keep(x0 - 20 * u, y - 12 * u, (F.max * 16 + 24) * u, 24 * u);
    for (let i = 0; i < F.max; i++) lamp(x0 + (i * 16 + 8) * u, y, i < F.n, 6 * u * (i < F.n ? beat : 1));
    hud.text(S.short, x0 - 10 * u, y + 6 * u, 17 * u, F.full ? '#fff3c8' : S.c, { al: 'center' });
  }
  if (F.is('chunyang') || F.is('beiming')) {
    const solar = F.is('chunyang');
    const full = solar ? p.qi >= G.stats.maxQi * S.threshold : p.hp <= G.stats.maxHp * S.blood;
    if (full || p.combatT > 0) {
      v.project(p.x, p.gy, p.z, at);
      const ready = solar ? full : F.drainAt > G.time;
      const y = at.y + 18 * u;
      hud.field.keep(at.x - 20 * u, y - 12 * u, (solar ? 42 : 66) * u, 24 * u);
      if (solar) lamp(at.x + 12 * u, y, ready, (full ? 7 : 5) * u);
      else for (let i = 0; i < S.surge.charges; i++) lamp(at.x + (10 + i * 12) * u, y, i < F.sips, 5 * u);
      hud.text(solar && !full ? '聚' : S.short, at.x - 8 * u, y + 6 * u, 17 * u,
        full ? '#fff3c8' : S.c, { al: 'center' });
    }
  }
  const fire = F.trained('zixia'), frost = F.trained('jiuyin');
  if (!fire && !frost) return;
  for (const f of G.foes) {
    if (f.dead || f.hidden || (f.alpha ?? 1) < .3) continue;
    const hot = fire && f.burn > 0 && f.embers > 0;
    const cold = frost && (f.chill > 0 || f.frozen > 0 || f.bind > 0);
    if (!hot && !cold) continue;
    v.project(f.x, f.gy, f.z, at);
    // 兼修时，火种和积寒可同时留在身上。两边各用本派的颜色。
    const both = hot && cold;
    const pos = hud.field.fit(at.x, at.y + 18 * u, (both ? 76 : 50) * u, 34 * u, LABELS.reach.status);
    if (!pos) continue;
    const y = pos.y - 9 * u;
    if (hot) {
      const x = pos.x - (both ? 18 * u : 0), color = heat(p, f) >= 1 ? '#ffe391' : SCHOOLS.zixia.c;
      for (let i = 0; i < f.embers; i++) lamp(x + (i - (f.embers - 1) / 2) * 11 * u, y + 2 * u, true, 4.7 * u, color);
      hud.text('火', x, y + 22 * u, 15 * u, color, { al: 'center' });
    }
    if (cold) {
      const w = (both ? 30 : 44) * u, x = pos.x + (both ? 19 * u : 0) - w / 2;
      const k = f.frozen > 0 || f.bind > 0 ? 1 : Math.min(1, f.chill / FORCE.freeze);
      g.fillStyle = 'rgba(28,22,17,.6)';
      g.fillRect(x - 1, y - 1, w + 2, 6 * u + 2);
      g.fillStyle = k === 1 ? '#e8fbff' : SCHOOLS.jiuyin.c;
      g.fillRect(x, y, w * k, 6 * u);
      if (k === 1) hud.text('碎', x + w / 2, y + 22 * u, 15 * u, '#e8fbff', { al: 'center' });
    }
  }
}

const make = (tag, text, cls = '') => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
function cards(ui, title, hint, list) {
  const row = make('div', '', 'lesson-row');
  for (const c of list) { const b = make('button', '', 'lesson'); b.dataset[c.k] = c.id; b.append(c.record || make('small', c.small), make('b', c.name), make('span', c.text)); if (c.more) b.append(make('small', c.more)); b.onclick = c.go; row.append(b); }
  const box = [list.hint || make('p', hint, 'dim'), row]; if (list.after) box.push(list.after);
  const win = ui.frame(title, box, 'wide'); win.querySelector('.x').remove(); win.onpointerdown = null; ui.kind = 'lessons';
}
export function chooseSchool(ui) {
  const g = ui.G, s = g.save;
  const list = TRIAL.schools.map(id => ({ k: 'school', id, small: INNER[id].name + (id === s.inner ? ' · 正在运转' : s.inners[id] ? '' : ' · 尚未学过'), name: SCHOOLS[id].name, text: SCHOOLS[id].how, more: SCHOOLS[id].cost, go: () => g.school.choose(id) }));
  const keep = make('button', `照旧用${INNER[s.inner].name}`, 'ghost'); keep.dataset.school = ''; keep.onclick = () => g.school.choose(null); list.after = make('div', '', 'bar'); list.after.append(keep);
  challengeBar(g, list);
  cards(ui, '选一门流派', '没学过的也能在台上试，下台后换回原来的内功。', list);
}
export function chooseHeart(ui) {
  const g = ui.G, a = g.arena;
  cards(ui, '选一条心诀', a.hearts.length ? `已得${a.hearts.map(k => `「${HEARTS[k].name}」`).join('')}，再添一条。` : '心诀改的是打法。先选一条，过了第二阵、第四阵再各选一条。', g.school.hearts().map(id => ({ k: 'heart', id, small: SCHOOLS[a.school].name, name: HEARTS[id].name, text: HEARTS[id].desc, more: '「' + HEART_LORE[HEARTS[id].name].say + '」', go: () => g.school.take(id) })));
}
