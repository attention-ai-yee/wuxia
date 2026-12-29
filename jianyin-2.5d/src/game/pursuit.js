import { FLIGHT, RESCUE as C } from '../data/pursuit.js';
import { ROAD as R } from '../data/roads.js';
import { news, shift } from './roadState.js';
import { makeFoe } from './foe.js';
import { drawActor } from './actor.js';
import { T } from '../engine/fx.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const endpoints = FLIGHT.map(route=>{
  let distance=0;
  const legs=route.points.slice(1).map(([x,z],i)=>{
    const [a,b]=route.points[i];
    const length=Math.hypot(x-a,z-b);
    distance+=length;
    return {x,z,dx:(x-a)/length,dz:(z-b)/length,end:distance};
  });
  return {...route,legs,distance};
});

// 路线从失货时刻推算。换图和重读不需要保存整队临时人物。
export function cargo(s) {
  const id=s.flags.stolenLoad;
  if(!id) return null;
  const route=endpoints[(id-1)%endpoints.length];
  const elapsed=s.road.time-s.flags.robbedAt;
  const dist=Math.max(0,elapsed-C.lead)*C.pace;
  const leg=route.legs.find(k=>k.end>dist);
  const [x,z]=route.points.at(-1);
  const spot=leg ? {
    x:leg.x-leg.dx*(leg.end-dist),z:leg.z-leg.dz*(leg.end-dist),
    face:leg.dx<0?-1:1,dir:Math.abs(leg.dz)>.8 ? 'front':'side',
  } : {x,z};
  return {...spot,id,elapsed,dist,hidden:!leg,route,known:s.flags.cargoTip===id};
}

export function signal(g,c) {
  if (c.hp<=c.max*C.shout && g.save.flags.signalLoad!==c.id) {
    g.save.flags.signalLoad=c.id;
    g.save.flags.signalAt=g.save.road.time;
    const line=c.help?'镖师已发求援信号，援手正沿竹林西路赶来。':'镖师发出求援信号，附近无人应答。';
    news(g.save.road,line);
    if(g.map.id===R.map) g.toast(line,'gold');
  }
  if (c.hp>0 && c.hp<=c.max*C.retreat && g.save.flags.fallbackLoad!==c.id) {
    g.save.flags.fallbackLoad=c.id;
    news(g.save.road,'药车将破，镖师准备西撤。留意劫匪的去向。');
    if(g.map.id===R.map) g.toast('镖师正准备撤退，留意逃匪！');
  }
}

export function retreat(g,w,c) {
  const s=g.save;
  g.retreating=null;
  if (s.flags.stolenLoad) {
    g.foes=g.foes.filter(f=>!f.courier);
    news(w,'上一批药已被转卖，旧线索失效。');
  }
  s.flags.stolenLoad=c.id;
  s.flags.robbedAt=w.time;
  delete s.flags.cargoHealth;
  const place=cargo(s);
  news(w,'劫匪带药逃走，'+place.route.hint+'。镖师正往西口撤退。');
}

export function askKeeper(g) {
  const a=cargo(g.save);
  if (a && a.hidden && !a.known) {
    g.save.flags.cargoTip=a.id;
    news(g.save.road,'顾掌柜听说，失药藏在听竹林的'+a.route.name+'。');
    g.persist(true);
  }
  g.ui.roadNews();
}

export function returnCargo(g,id) {
  const s=g.save,w=s.road;
  if (!id || s.flags.stolenLoad!==id) return;
  const trail=cargo(s);
  delete s.flags.stolenLoad;
  delete s.flags.cargoTip;
  delete s.flags.robbedAt;
  delete s.flags.buriedLoad;
  delete s.flags.cargoHealth;
  s.flags.recoveredLoads=(s.flags.recoveredLoads||0)+1;
  if (g.pin?.id==='lost-load') g.pin=g.trail=null;
  shift(w,[R.victory,-R.patrol,R.supply]);
  news(w,(trail.hidden?'你在'+trail.route.name+'找回了失药。':'你半路截下劫匪，夺回了失药。')+'药行已补货。');
  g.give({silver:C.silver,pill:C.herbs});
  g.toast('追回药材，药行已补货。','gold');
  g.persist(true);
}

export function stepPursuit(g, test) {
  const s=g.save,a=cargo(s);
  if (!a) return;
  if (a.hidden && s.flags.buriedLoad!==a.id) {
    s.flags.buriedLoad=a.id;
    news(s.road,'劫匪弃货遁走。青溪酒肆的顾掌柜或许知道下落。');
    if (g.pin?.id==='lost-load') g.pin=g.trail=null;
    if (g.map.id===R.map) g.toast('劫匪已藏好赃物。可回酒肆打听，也可以在附近找找。');
  }
  if (g.map.id!==R.map) return;
  const f=g.foes.find(o=>o.courier===a.id&&!o.dead);
  if (a.hidden) {
    if(f) {
      g.foes=g.foes.filter(o=>o!==f);
      if(g.player.lock?.f===f) g.player.lock=null;
      if(g.player.autoTarget===f) g.player.autoTarget=null;
      if(g.player.comboFoe===f) g.player.comboFoe=null;
    }
    if (test && gap(g.player,a)<C.stash) test('lost-load',a,.36,'取回失药');
    return;
  }
  if (g.pin?.id==='lost-load') {g.pin.x=a.x;g.pin.z=a.z;}
  if(f) {
    s.flags.cargoHealth=f.hp/f.maxHp;
    f.destination=a;
  } else if (gap(g.player,a)<C.sight) {
    const foe=makeFoe('thug',a.x,a.z,g.foeLv(),{
      courier:a.id, destination:a, name:'携药逃匪', block:0, aggro:true, seen:5, face:a.face,
    });
    foe.hp=Math.max(1,Math.round(foe.maxHp*(s.flags.cargoHealth??C.pursuerHp)));
    g.foes.push(foe);
  }
}

export function drawPursuit(g,dt) {
  if (g.map.id!==R.map || g.boss || g.rematch || g.escort || g.arena || g.quests.duel) return;
  const c=g.save.road.cart;
  if(c?.phase==='raid' && g.save.flags.signalLoad===c.id && gap(g.player,c)<R.leave) {
    const t=(g.save.road.time-g.save.flags.signalAt)/C.signalTime;
    if(t>=0 && t<1) {
      const y=g.view.ground(c.x,c.z)+2.25+2.7*t;
      const color=[1,.76,.29];
      g.fx.put(T.STAR,c.x,y,c.z,.85,.85,{up:1,color,a:.86*(1-t),rot:t});
      g.fx.put(T.RING,c.x,y,c.z,.36+t*2.5,.36+t*2.5,{up:1,color,a:.8*(1-t)});
    }
  }
  const a=cargo(g.save);
  if (!a || gap(g.player,a)>C.sight) return;
  if (a.elapsed<C.retreatSeconds) {
    const [x,z]=R.path[R.ambush];
    const back=a.elapsed*C.pace;
    const actor=g.retreating??={sheet:'escort',name:'撤离的镖师',pose:'run',dir:'side',face:-1,rad:.4};
    Object.assign(actor,{x:x-back,z:z+1.2+back*.3,dist:back});
    drawActor(g.view,actor,dt);
  }
  const f=g.foes.find(o=>o.courier===a.id && !o.dead);
  if(!a.hidden&&!f) return;
  const { x,z }=f||a, y=g.view.ground(x,z);
  if(a.hidden){
    g.view.sprite('p_chest',{x,y,z,ground:y,w:1.26,h:.93,face:1});
    if(a.known || gap(g.player,a)<C.stash)
      g.fx.put(T.LOTUS,x,y+.08,z,1.95,1.95,{color:[1,.84,.45],a:.68});
  } else {
    g.view.sprite('p_baskets',{x:x-.27*f.face,y:y+.87,z,ground:y,w:.78,h:.68,face:1,dz:.08});
    g.fx.put(T.RING,x,y+.06,z,1.5,1.5,{color:[1,.76,.36],a:.76});
  }
}
