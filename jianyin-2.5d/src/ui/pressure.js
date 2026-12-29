import { guarded, aboutToGuard } from '../game/counterplay.js';
import { PRESSURE } from '../data/rules.js';
import { forbidden } from '../game/challenge.js';
import { pressure, readyToCounter, pursuing, healingBlocked } from '../game/pressure.js';

// 只占首领气血条下的一行。余时用短线表示，不盖住地面的预警。
export function drawPressure(hud, game, center, u) {
  const f = game.boss, n = pressure(game, f);
  const closed=guarded(game,f), soon=aboutToGuard(game,f);
  if (!n && !closed && !soon && !readyToCounter(game, f)) return;
  const g = hud.g, w = ((closed || soon) && n ? 268 : 204) * u;
  const x = center - w/2, y = 72 * u;
  const chase = pursuing(game, f);
  const color = !chase && n < PRESSURE.max && !(closed && f.overreach) ? '#ffd189' : '#ff9673';
  hud.field.keep(x, y, w, 28 * u);
  g.save();
  g.fillStyle = 'rgba(32,20,16,.82)';
  g.fillRect(x, y, w, 26 * u);
  g.fillStyle = color;
  const left = f.pressUntil > game.time ? (f.pressUntil - game.time) / PRESSURE.seconds : 1;
  g.fillRect(x, y + 25 * u, w * left, 2 * u);
  const pressureText=n ? (chase?'追击 ':'攻势 ')+n+'/'+PRESSURE.max : '';
  const stance=closed?'守势':soon?'将转守':'';
  const label=[pressureText,stance].filter(Boolean).join(' · ') || '将反扑';
  const advice=!forbidden(game) && healingBlocked(game)?'退开再服药':
    closed && f.overreach?'先挡闪再出刀':closed && game.kind()==='bow'?'退开远射':'挡闪可破';
  hud.text(label, x+12*u, y+19*u, 16*u, color);
  hud.text(advice, x+w-12*u, y+19*u, 16*u, '#fff2d3', {al:'right'});
  g.restore();
}
