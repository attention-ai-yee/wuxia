import { forbidden } from './challenge.js';
import { healingBlocked } from './pressure.js';
import { sipped } from './wit.js';
import { breakOrder } from './orders.js';
import { lacking, useHerbs } from './materials.js';
import { T } from '../engine/fx.js';
import { MEDICINE_RULE as RULE, REMEDIES, HEALS, pickHeal, readyRecipe, stock } from '../data/medicine.js';

export function brew(g,id) {
  const s=g.save, m=REMEDIES[id];
  if (!readyRecipe(s,id) || lacking(s,m.need) || s.silver<m.price || g.escort || g.arena || g.quests.duel) return false;
  useHerbs(s,m.need);
  s.silver-=m.price;
  addMedicine(s,id);
  if (!REMEDIES[id].heal) {
    if (!s.secondary || !stock(s,s.secondary)) s.secondary=id;
  }
  g.audio.play('heal',g.player);
  g.persist(true);
  return true;
}

export function addMedicine(s,id,n=1) {
  if (id==='pill') s.pill+=n;
  else { s.meds ??= {}; s.meds[id]=stock(s,id)+n; }
}

/** 敌人越强，身上带的药越好 */
export function dropMedicine(g,f) {
  if (Math.random()>=RULE.drop) return;
  const id=HEALS.filter(k=>f.lv>=(REMEDIES[k].lv || 0)).at(-1);
  addMedicine(g.save,id);
  g.text(f.x,f.gy+2,f.z,REMEDIES[id].name+' +1',{ c:'#a8ec8f' });
}

export function useMedicine(g,id) {
  if (forbidden(g)) { g.toast('此战不能服药'); return false; }
  const p=g.player,s=g.save;
  id ??= pickHeal(s,g.stats.maxHp-p.hp);
  const m=REMEDIES[id];
  if (!m || g.paused || p.hp<=0 || p.pillCd>0 || !g.canAct()) return false;
  if (!stock(s,id)) {
    g.toast('没有'+m.name+'了'); g.audio.play('deny'); return false;
  }
  if (m.heal && p.hp>=g.stats.maxHp) return false;
  if (m.heal && healingBlocked(g)) {
    g.text(p.x,p.gy+2.6,p.z,'先停手或退开再疗伤',{ c:'#ffd189' });
    return false;
  }
  if (m.qi && p.qi>=g.stats.maxQi) return false;
  breakOrder(g,'dry');
  g.school.drink();
  if (id==='pill') s.pill--;
  else s.meds[id]--;
  p.pillCd=RULE.cooldown;
  g.act({ dur:RULE.action, wind:RULE.wind, walk:RULE.walk, dose:true });
  if (m.heal) { g.heal(m.heal); sipped(g); }
  if (m.qi) p.qi=Math.min(g.stats.maxQi,p.qi+g.stats.maxQi*m.qi);
  if (id==='clear' || m.heal) p.poison=p.burn=0;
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
