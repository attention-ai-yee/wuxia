import { drawActor } from './actor.js';
import { raidShift } from './realm.js';
import { closeBill, dispatch, stepHunt } from './favor.js';
import { hasAid, FAVOR } from '../data/favor.js';
import { retreat, signal, stepPursuit } from './pursuit.js';
import { shift, news, market } from './roadState.js';
import { ROAD as R } from '../data/roads.js';
import { ESCORT } from '../data/escort.js';
import { clamp } from '../engine/common.js';
import { makeFoe } from './foe.js';
import { drawEscort } from './escort.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function depart(g,w) {
  const [x,z]=R.path[0];
  const [guard,bandits]=w.power;
  w.serial++;
  const max=clamp(50+guard,R.minLife,R.maxLife);
  // 每次发车独立确定局势，离开或重读行迹不重掷，也不消耗战斗随机数。
  const relief=clamp(guard-bandits+R.relief.base,R.relief.min,R.relief.max);
  const count=Math.max(1,(bandits>=R.hard ? 3 : bandits<=R.weak ? 1 : 2)+raidShift(g.save));
  w.cart={id:w.serial,x,z,i:1,phase:'travel',hp:max,max,dist:0,age:0,
    help:guard-bandits>=R.relief.guaranteed || (w.serial>1 && (w.serial*37+23)%100<relief), lives:Array(count).fill(1),kills:0};
  if(g.save.flags.messageCart===w.serial) {
    w.cart.help=true;
    news(w,'东街的口信已经送到，镖师随车接应。');
  }
  dispatch(g.save,w.cart);
  news(w,'第'+w.serial+'趟药车从青溪镇发往听竹林，赤沙寨在西路集结。');
  if (g.map.id===R.map) g.toast('药车进了听竹林，西路有劫匪出没。','gold');
}

function clearRaid(g,id) {
  g.foes=g.foes.filter(f=>f.raid!==id || f.dead);
  g.shots=g.shots.filter(s=>s.sender?.raid!==id);
  const p=g.player;
  if (p.lock?.f?.raid===id) p.lock=null;
  if (p.autoTarget?.raid===id) p.autoTarget=null;
  if (p.comboFoe?.raid===id) p.comboFoe=null;
}

function finish(g,w,won) {
  const c=w.cart;
  const aided=won && c.kills>0;
  clearRaid(g,c.id);
  if (g.pin?.id==='road-cart') g.pin=g.trail=null;
  const old=market(g.save);
  if (won) {
    shift(w,[aided?R.protect:R.victory,-R.patrol,R.supply]);
    w.passed++;
    if (aided) {
      w.rescued++;
      g.give({silver:R.silver});
    }
  } else {
    shift(w,[-R.patrol,R.protect,-R.supply]);
    w.lost++;
    retreat(g,w,c);
  }
  const text=won ? (aided ? '你护住了药车，威远镖局送来谢银。' : '镖师护住了药车，青溪药行已补货。')
    : '药车被劫，追上携药逃匪可夺回失药！';
  news(w,text);
  if (market(g.save)!==old) news(w,['青溪镇药材短缺，金创药涨价。','药行供需平衡，金创药恢复原价。','药材充足，金创药降价。'][market(g.save)]);
  closeBill(g,c.id,aided);
  w.next=w.time+R.interval;
  w.cart=null;
  g.roadView=null;
  if (aided || g.map.id===R.map || g.map.id==='town') g.toast(text,won?'gold':undefined);
  g.persist(true);
}

function moveCart(g,w,c,dt) {
  const [x,z]=R.path[c.i], left=Math.hypot(x-c.x,z-c.z);
  const step=Math.min(left,dt*(c.phase==='safe'?R.exitPace:R.pace));
  if (left>0) {
    c.x+=(x-c.x)*step/left;
    c.z+=(z-c.z)*step/left;
    c.dist+=step;
  }
  if (step<left) return;
  if(c.i++===R.ambush) {
    c.phase='raid';
    news(w,'竹林西路药车受困，镖师正在苦撑。');
    if (!g.player.act) g.toast('竹林西路药车遇袭，打开舆图查看江湖风闻。','gold');
  } else if (c.i===R.path.length) finish(g,w,true);
}

function placeRaid(g,c) {
  for(let i=0;i<c.lives.length;i++) {
    if (!c.lives[i] || g.foes.some(f=>f.raid===c.id && f.roadIndex===i)) continue;
    const [dx,dz]=R.raiders[i];
    const f=makeFoe('thug',c.x+dx,c.z+dz,g.foeLv(),{
      raid:c.id,roadIndex:i,name:'劫车刀客',rest:.65+i*.23,
    });
    g.place(f,f.x,f.z);
    f.hx0=f.x; f.hz0=f.z;
    f.hp=Math.max(1,Math.ceil(f.maxHp*c.lives[i]));
    g.foes.push(f);
  }
}

export function raidFall(g,f) {
  const c=g.save.road.cart;
  if (!c || f.raid!==c.id || !c.lives[f.roadIndex]) return;
  c.lives[f.roadIndex]=0;
  c.kills++;
}

function fight(g,w,c,dt) {
  const nearby=g.map.id===R.map && distance(g.player,c)<R.radius;
  if (nearby) placeRaid(g,c);
  let engaged=0;
  for(const f of g.foes) if(f.raid===c.id && !f.dead) {
    c.lives[f.roadIndex]=f.hp/f.maxHp;
    if (f.aggro && distance(f,g.player)<R.lure) engaged++;
  }
  const n=c.lives.filter(Boolean).length;
  const relief=hasAid(g.save);
  if (!n || ((c.help || relief) && c.age>=(relief ? FAVOR.aid : R.helpAfter))) {
    if (n) {
      g.save.flags.helpedLoad=c.id;
      if (nearby) g.toast('威远镖局的援手到了！','gold');
    }
    clearRaid(g,c.id);
    c.phase='safe';
    news(w,n?'威远镖局的援手赶到，劫匪退走。':'劫匪退尽，药车继续赶路。');
    return;
  }
  const before=Math.floor(c.age/R.round);
  c.age+=dt;
  if (Math.floor(c.age/R.round)>before) {
    c.hp=Math.max(0,c.hp-R.damage*(n-engaged*R.diverted));
    if (g.roadView) g.roadView.flash=1;
    if (c.hp>0) signal(g,c);
    if (c.hp<=0) finish(g,w,false);
  }
}

// 在城中、别处赶路时照常演进。特殊玩法使用自己的战场，不向其中刷人。
export function stepRoad(g,dt,test) {
  const s=g.save,w=s.road;
  if (!dt || g.paused || g.cine || g.moving || g.guide.active || g.rematch || g.escort ||
      g.arena || g.quests.duel || g.player.hp<=0 || g.boss) return;
  if (!w.started) {
    if (s.main<R.unlock || g.map.id!==R.map || g.player.x>R.entry[0] || Math.abs(g.player.z-R.entry[1])>R.entry[2]) return;
    w.started=true; w.next=w.time+R.first;
    news(w,'威远镖局开通了竹林商路。商旅来往，药价随之起落。');
  }
  const prev=Math.floor(w.time/R.day);
  w.time+=dt;
  if (Math.floor(w.time/R.day)>prev) {
    const [guard,bandits,stock]=w.power;
    if (stock<R.stock[0]) {
      shift(w,[R.patrol,0,R.victory]);
      news(w,'回春谷借出药材，镖局加派巡路人手。');
    } else if (bandits>guard) {
      shift(w,[R.victory,-R.patrol,0]);
      news(w,'威远镖局召集乡勇，趁夜扫了竹林的暗哨。');
    } else {
      shift(w,[0,R.patrol,-R.victory]);
      news(w,'赤沙寨招了新刀客，青溪药行收紧了货源。');
    }
  }
  stepPursuit(g,test);
  stepHunt(g);
  const c=w.cart;
  if (!c) {
    if (w.time>=w.next && !g.foes.some(f=>f.hunter&&!f.dead)) depart(g,w);
    return;
  }
  if (g.pin?.id==='road-cart' && g.map.id===R.map && c.phase==='safe') {
    g.pin.x=c.x;
    g.pin.z=c.z;
  }
  if (c.phase==='raid') fight(g,w,c,dt);
  else moveCart(g,w,c,dt);
}

export function drawRoad(g,dt) {
  const c=g.save.road.cart;
  if (g.roadView) g.roadView.visible=false;
  if (!c || g.map.id!==R.map || g.arena || g.rematch || g.escort || g.quests.duel || g.boss ||
      distance(g.player,c)>R.leave) return;
  let v=g.roadView;
  if (v?.id!==c.id) {
    v=g.roadView={id:c.id,hx:c.x+ESCORT.lead,hz:c.z,face:1,flash:0,
      guard:{sheet:'escort',wpn:'saber',face:1,dir:'side',rad:.4,dist:0}};
  }
  const move=c.phase!=='raid';
  Object.assign(v,{visible:true,hp:c.hp,max:c.max,x:c.x,z:c.z,gy:g.view.ground(c.x,c.z),moving:+move,gait:c.dist/ESCORT.stride,
    flash:Math.max(0,v.flash-dt*4)});
  const q=v.guard;
  q.x=c.x+.6; q.z=c.z+1.35; q.gy=g.view.ground(q.x,q.z);
  const parry=!move && c.age%R.round<R.swing;
  q.pose=move?'walk':parry?'strike':'idle'; q.dist=c.dist; q.wa=move?2.3:parry?1.3:.55;
  drawEscort(g,dt,v,q);
  const delay=(hasAid(g.save)?FAVOR.aid:R.helpAfter)-c.age;
  const coming=c.phase==='raid' && c.help && delay<=FAVOR.approach;
  if (!coming && !(c.phase==='safe' && g.save.flags.helpedLoad===c.id)) return;
  // 援手从西路赶来，解围后在车后压阵。离图重读仍按当前车程定位。
  const behind=coming?Math.max(0,delay/FAVOR.approach)*FAVOR.supportGap:0;
  const escorts=v.support??=[-1,1].map(lane=>({
    lane,sheet:'escort',wpn:'saber',face:1,dir:'side',rad:.4,dist:0,
  }));
  for (const a of escorts) {
    a.x=c.x-1.35-behind+(a.lane<0 ? .3 : -.45);
    a.z=c.z+a.lane*1.15-behind*.28;
    a.dist=c.dist+FAVOR.supportGap-behind;
    a.pose=coming?'run':'walk';
    a.wa=coming?1.25:2.1;
    drawActor(g.view,a,dt);
  }
}
