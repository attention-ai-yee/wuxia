import { FAVOR as F, relations, owing, hasAid } from '../data/favor.js';
import { news } from './roadState.js';
import { makeFoe } from './foe.js';

export function canTake(g) {
  const s=g.save;
  return s.road.started && relations(s).escort>=F.contract && !s.flags.waybill &&
    !g.arena && !g.rematch && !g.escort && !g.boss && !g.guide.active && !g.quests.duel &&
    !g.foes.some(f=>!f.dead && f.aggro);
}

export function takeBill(g) {
  if(!canTake(g)) return false;
  const s=g.save;
  s.flags.waybill=s.road.serial+1;
  news(s.road,'你应下了镖局的托付，须亲自护住第'+s.flags.waybill+'趟药车。');
  g.persist(true);
  return true;
}

export function closeBill(g,id,aided) {
  const s=g.save,f=s.flags;
  if(f.waybill!==id) return;
  delete f.waybill;
  if(aided) {
    f.waybillPaid=(f.waybillPaid||0)+1;
    news(s.road,'亲护委托已结清，沈镖头另付 '+F.pay+' 两。');
    g.give({silver:F.pay});
  } else {
    news(s.road,'这趟没能亲自护车，委托已过期。下次仍可接取。');
  }
}

export function takeMedicine(g) {
  const s=g.save;
  if(g.map.id!=='town' || !owing(s)) return;
  s.flags.giftsTaken=(s.flags.giftsTaken||0)+1;
  g.give({pill:F.pills});
  news(s.road,'白老郎中将药行留给你的金创药交到了你手里。');
  g.persist(true);
}

export function dispatch(s,c) {
  if (hasAid(s)) {
    c.help=true;
    news(s.road,'沈镖头念及旧情，派了两名镖师赶来接应。');
  }
}

export function hunterDown(g) {
  const s=g.save,f=s.flags;
  if (!f.huntStarted) return;
  f.huntersBeaten=(f.huntersBeaten||0)+1;
  endHunt(g,'追兵已退，赤沙寨的旧怨暂时平息。');
  g.persist(true);
}

function endHunt(g,line) {
  const s=g.save,f=s.flags;
  delete f.huntStarted;
  delete f.huntWarned;
  delete f.hunterHealth;
  f.huntRest=s.road.time+F.cooldown;
  news(s.road,line);
  g.toast(line,'gold');
}

function spawn(g) {
  const p=g.player,s=g.save;
  const h=makeFoe('blade',p.x,p.z,g.foeLv(),{
    name:'赤沙追兵',hunter:true,aggro:true,seen:8,leashless:true,rest:.65,
  });
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    if(!g.place(h,p.x+Math.cos(a)*F.spawnAt,p.z+Math.sin(a)*F.spawnAt)) continue;
    const d=Math.hypot(h.x-p.x,h.z-p.z);
    if(d<F.spawnAt*.68 || d>F.spawnAt*1.4) continue;
    h.hx0=h.x; h.hz0=h.z;
    h.hp=Math.max(1,Math.ceil(h.maxHp*(s.flags.hunterHealth??1)));
    g.foes.push(h);
    return h;
  }
}

// 追兵只找欠有旧怨的人。先给预告，主线开战、镖车遇袭与追赃时让路。
export function stepHunt(g) {
  const s=g.save,f=s.flags,w=s.road;
  if (!w.started || s.main<F.chapter || w.time<(f.huntRest||0)) return;
  const fighter=g.foes.find(e=>e.hunter&&!e.dead);
  if (fighter) f.hunterHealth=fighter.hp/fighter.maxHp;
  if (f.huntStarted && w.time-f.huntStarted>=F.chase) {
    if(fighter && (fighter.act || Math.hypot(fighter.x-g.player.x,fighter.z-g.player.z)<F.faceOff)) return;
    if(fighter) {
      g.foes=g.foes.filter(e=>e!==fighter);
      if(g.player.lock?.f===fighter)g.player.lock=null;
      if(g.player.autoTarget===fighter)g.player.autoTarget=null;
      if(g.player.comboFoe===fighter)g.player.comboFoe=null;
    }
    endHunt(g,'追兵失去了你的踪迹，赤沙寨仍记着这笔账。');
    return;
  }
  if(fighter) return;
  if(!F.pursuitMaps.includes(g.map.id) || f.stolenLoad || w.cart ||
      relations(s).heat<F.vendetta || g.foes.some(e=>!e.dead&&e.aggro)) {
    // 城内和别的遭遇不消耗预警时间，回到可交手的位置重新报信。
    delete f.huntWarned;
    return;
  }
  if (!f.huntWarned) {
    f.huntWarned=w.time;
    const text='赤沙寨派了追兵，留神身后！';
    news(w,text);
    g.toast(text,'gold');
    return;
  }
  if(w.time-f.huntWarned<F.warn) return;
  if (!spawn(g)) return;
  f.huntStarted ||= w.time;
  g.toast('赤沙追兵现身！','gold');
}
