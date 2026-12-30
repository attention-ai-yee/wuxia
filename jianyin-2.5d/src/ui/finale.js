import { FINALE } from '../data/finale.js';
import { healingBlocked } from '../game/pressure.js';

// 交手时只留一行。收掌前优先报圈和第二击，散功后显示抢攻余时。
export function drawFinale(hud,game,f,x,y,w,u,label,color) {
  const s=f.sea, g=hud.g, t=game.time, a=s.channel;
  const phase=FINALE.phases[s.phase];
  let tip='挡闪后还击', left=0, ink='#ecd5ff';
  if (a) {
    left=1-a.t/a.wind;
    ink=a.second?'#ffbe78':'#e1bcff';
    tip=a.second?'回潮 · 再闪':a.m.stage===2?'双掌 · 退圈':'收尾或退圈';
  } else if (s.open>t) {
    ink='#a1efe3';
    left=(s.open-t)/s.window;
    tip='抢攻 '+(s.open-t).toFixed(1)+'息';
  } else if (s.reply>t) {
    ink='#a1efe3';
    left=(s.reply-t)/(s.reply-s.start);
    tip=s.stored?'还击夺回内力':s.restedUntil>t?'趁势收尾':'还击调息';
  } else if (healingBlocked(game)) tip='退开再服药';
  else if (f.overreach) tip='将反击，挡闪';
  else if (s.stored) tip='收尾夺回内力';
  const title=phase.name+(s.stored?' 吸气'+s.stored:'');
  hud.text(title,x+8*u,y+19*u,15*u,ink);
  if (label) hud.text(label,x+w*.49,y+19*u,15*u,color,{al:'center'});
  hud.text(tip,x+w-8*u,y+19*u,15*u,ink,{al:'right'});
  g.fillStyle=ink;
  if (left>0) g.fillRect(x,y+25*u,w*Math.min(1,left),2*u);
}
