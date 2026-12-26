import { breakOrder } from './orders.js';
import { T } from '../engine/fx.js';
import { MEDICINE_RULE as RULE, REMEDIES, readyRecipe, stock } from '../data/medicine.js';

export function brew(g,id) {
  const s=g.save, m=REMEDIES[id];
  if (!readyRecipe(s,id) || s.herbs<m.need || s.silver<m.price || g.escort || g.arena || g.quests.duel) return false;
  s.herbs-=m.need;
  s.silver-=m.price;
  if (id==='pill') s.pill++;
  else {
    s.meds ??= {};
    s.meds[id]=stock(s,id)+1;
    if (!s.secondary || !stock(s,s.secondary)) s.secondary=id;
  }
  g.audio.play('heal',g.player);
  g.persist(true);
  return true;
}

export function useMedicine(g,id='pill') {
  const p=g.player,s=g.save,m=REMEDIES[id];
  if (!m || g.paused || p.hp<=0 || p.pillCd>0 || !g.canAct()) return false;
  if (!stock(s,id)) {
    g.toast('没有'+m.name+'了'); g.audio.play('deny'); return false;
  }
  if (id==='pill' && p.hp>=g.stats.maxHp) return false;
  if (m.qi && p.qi>=g.stats.maxQi) return false;
  breakOrder(g,'dry');
  g.school.drink();
  if (id==='pill') s.pill--;
  else s.meds[id]--;
  p.pillCd=RULE.cooldown;
  g.act({ dur:RULE.action, wind:RULE.wind, walk:RULE.walk, dose:true });
  if (m.heal) g.heal(g.stats.maxHp*m.heal);
  if (m.qi) p.qi=Math.min(g.stats.maxQi,p.qi+g.stats.maxQi*m.qi);
  if (id==='clear' || id==='pill') p.poison=p.burn=0;
  if (id==='clear') p.chill=0;
  if (m.life) g.buff(id,m.life,m.name);
  g.audio.play('heal',p);
  g.text(p.x,p.gy+2.6,p.z,m.name,{ c:'#c3efc8' });
  g.fx.burst(8, (i,r)=>({ type:T.SOFT,x:p.x+r()-.5,y:p.gy+r(),z:p.z+.1,w:.3,up:1,life:.9,color:m.color,v:[0,1.6,0] }));
  return true;
}

export function regrow(herbs,dt) {
  for (const h of herbs) if (!h.on && h.wait>0) {
    h.wait-=dt;
    if (h.wait<=0) h.on=true;
  }
}
