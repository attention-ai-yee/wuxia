import { PRESSURE } from '../data/rules.js';
import { forbidden } from '../game/challenge.js';
import { pressure, readyToCounter, pursuing, healingBlocked } from '../game/pressure.js';

// 只占首领气血条下的一行。余时用短线表示，不盖住地面的预警。
export function drawPressure(hud, game, center, u) {
  const f = game.boss, n = pressure(game, f);
  if (!n && !readyToCounter(game, f)) return;
  const g = hud.g, x = center - 96 * u, y = 72 * u, w = 192 * u;
  const chase = pursuing(game, f);
  const color = !chase && n < PRESSURE.max ? '#ffd189' : '#ff9673';
  hud.field.keep(x, y, w, 28 * u);
  g.save();
  g.fillStyle = 'rgba(32,20,16,.82)';
  g.fillRect(x, y, w, 26 * u);
  g.fillStyle = color;
  const left = f.pressUntil > game.time ? (f.pressUntil - game.time) / PRESSURE.seconds : 1;
  g.fillRect(x, y + 25 * u, w * left, 2 * u);
  const label = chase ? '追击 ' : '攻势 ';
  hud.text(n ? label + n + '/' + PRESSURE.max : '将反扑', center - 50 * u, y + 19 * u, 16 * u, color, { al: 'center' });
  hud.text(!forbidden(game) && healingBlocked(game) ? '退开再服药' : '挡闪可破', center + 43 * u, y + 19 * u, 16 * u, '#fff2d3', { al: 'center' });
  g.restore();
}
