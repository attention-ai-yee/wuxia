import { FINALE as R } from '../data/finale.js';
import { FOE_RULE, MODE } from '../data/rules.js';
import { T } from '../engine/fx.js';

// 气海只留在本次寒山交锋里。旧战、试炼、闲游不叠加这套规则。
function enabled(g,f) {
  return f?.kind==='master' && f.boss && !f.dead && (f.aggro || g.boss===f) &&
    g.map?.id==='snow' && !g.arena && !g.rematch && !g.escort && !g.guide.active &&
    !f.duel && !f.dummy && !f.practice && g.mode!==MODE[0];
}

export function seaState(g,f) {
  if (!enabled(g,f)) return null;
  const sea=f.sea??={phase:0,next:g.time+R.first,open:0,reply:0,stored:0,healed:0};
  // 吸到内力后可以疗伤，但不能退回上个阶段再过一遍。
  const old=sea.phase;
  while (sea.phase+1<R.phases.length && f.hp<=f.maxHp*R.phases[sea.phase+1].hp) {
    sea.phase++;
  }
  if (old!==sea.phase) {
    sea.next=Math.min(sea.next,g.time+R.closing);
    g.text(f.x,f.gy+3.6,f.z,'北冥 · '+R.phases[sea.phase].name,{big:true,c:'#e0c4ff'});
  }
  return sea;
}

export function stepSea(g,f) {
  const sea=seaState(g,f);
  if (!sea) {
    if (f.act?.m.t==='tide') f.act=null;
    f.sea=null;
    return;
  }
  // 狮子吼、破韧等在别处打断了起手。被打断的掌不能继续结算。
  if (sea.channel && sea.channel!==f.act) {
    sea.channel=null;
    emptySea(g,f,sea,true);
  }
}

function startTide(g,f,sea,m,second) {
  const wind=second?R.followWind:m.wind;
  const move={m,t:0,wind:Math.max(wind,FOE_RULE.wind),super:true,second,
    ang:Math.atan2(g.player.z-f.z,g.player.x-f.x),n:0};
  f.face=g.player.x>=f.x?1:-1;
  f.act=sea.channel=move;
  g.audio.play('qi_mid',f);
  g.text(f.x,f.gy+3,f.z,second?'回潮 · 再闪':'北冥吸功',{c:second?'#ffaf84':'#dec2ff'});
}

export function tryTide(g,f,d) {
  const sea=f.sea;
  if (!sea || g.time<sea.next || g.time<sea.open || f.chained || f.link) return false;
  const phase=R.phases[sea.phase];
  if (d>phase.radius) return false;
  sea.next=g.time+phase.wait;
  startTide(g,f,sea,{t:'tide',wind:phase.wind,dmg:phase.damage,r:phase.radius,
    draw:phase.draw,range:phase.radius,stage:sea.phase},false);
  return true;
}

// 每一招只吸一次，只认可实际扣到气血的命中。飞刃和剑雨都追溯到原招。
export function takeQi(g,f,move) {
  if (!move || move.drained || move.read || !enabled(g,f)) return;
  const sea=seaState(g,f), p=g.player;
  move.drained=true;
  const need=move.m?.t==='tide'?R.drain:R.phases[sea.phase].steal;
  const amount=Math.max(0,Math.min(Math.floor(p.qi),need,R.maxStore-sea.stored));
  if (!amount) return;
  p.qi-=amount;
  sea.stored+=amount;
  g.text(p.x,p.gy+3.1,p.z,'内力 −'+amount,{c:'#deb9ff'});
}

export function seaReply(g,f,seconds) {
  if (!enabled(g,f)) return;
  const sea=seaState(g,f);
  sea.start=g.time;
  sea.reply=g.time+seconds;
}

function emptySea(g,f,sea,broken) {
  sea.window=broken?R.opening:R.escape;
  sea.open=g.time+sea.window;
  if (broken) {
    f.openUntil=Math.max(f.openUntil||0,sea.open);
    g.audio.play('stagger',f);
  }
  g.fx.spawn({type:T.RING,x:f.x,y:f.gy+.7,z:f.z,w:1,grow:6,life:.38,color:[.64,.95,.89],zb:3});
  g.text(f.x,f.gy+3.2,f.z,broken?'逆转 · 散功':'掌落空',{big:true,c:'#a5ffdb'});
}

export function seaDefense(g,f,o,interrupt) {
  if (f.kind!=='master') return 1;
  const sea=seaState(g,f);
  if (!sea) return 1;
  const a=sea.channel;
  // 连剑和飞针在收尾期间都能截掌，但同一招不能又截回潮，补伤和余毒不算。
  const finisher=g.src?.id && f.mark?.t>0 && f.mark.spent && f.mark.spent===g.src.n &&
    !o.echo && !o.payoff && o.type!=='dot';
  const cut=a && f.act===a && a.t<a.wind && finisher && !g.src.cutTide;
  if (cut) {
    g.src.cutTide=true;
    f.act=null;
    f.rest=R.interruptRest;
    sea.channel=null;
    interrupt(g,f,a);
    emptySea(g,f,sea,true);
  }
  const direct=!o.echo && !o.ult && !o.payoff && o.type!=='dot' &&
    (o.normal?o.swing?.started>=sea.start:g.src?.id && g.src.started>=sea.start && !g.src.seaReply);
  const answer=sea.reply>g.time && (cut || direct);
  // 收尾能夺回被吸的内力。只有接住再反击，或直接打断吸功，才能调息回血。
  if (sea.stored && (answer || (finisher && !g.src.struck?.has(f)))) {
    const gain=Math.max(0,Math.min(g.stats.maxQi-g.player.qi,sea.stored));
    g.player.qi+=gain;
    sea.stored=0;
    if (gain>=1) g.text(g.player.x,g.player.gy+3,g.player.z,'夺回内力 +'+Math.floor(gain),{c:'#b4f9e2'});
  }
  if (answer) {
    if (g.src?.id) g.src.seaReply=true;
    sea.reply=0;
    // 连段可以次次夺气。在空门中准确收尾时，可以抢在调息结束前回一次血。
    if (finisher || !(sea.restedUntil>g.time)) {
      g.heal(g.stats.maxHp*R.phases[sea.phase].breath,true);
      sea.restedUntil=g.time+R.breathWait;
    }
    if (sea.open<=g.time) return R.counter;
  }
  if (sea.open>g.time) return R.exposed;
  if (g.src?.links?.has(f) && !o.echo && o.type!=='dot') return R.link;
  return R.guard;
}

function feed(g,f,sea) {
  const n=Math.max(0,Math.min(Math.floor(f.maxHp*R.restoreRate*sea.stored),
    Math.floor(f.maxHp*R.maxHeal)-sea.healed,f.maxHp-f.hp));
  if (!n) return;
  sea.healed+=n;
  sea.stored=0;
  f.hp+=n;
  g.text(f.x,f.gy+3,f.z,'吸功 +'+n,{c:'#f9b2cf'});
}

export function tideStep(g,f,a,dt,dmg,connects,end) {
  const p=g.player, sea=f.sea, m=a.m, color=R.colors[m.stage], y=f.gy+.06;
  if (a.t<a.wind) {
    const t=a.t/a.wind;
    g.fx.put(T.CIRCLEFILL,f.x,y,f.z,2*m.r,2*m.r,{t,color,a:.72,add:.18});
    g.fx.put(T.RING,f.x,y+.05,f.z,2*m.r,2*m.r,{color,a:.55,add:.18,t:.78});
    // 逆流从外朝里走，保留最外圈的命中边界和手上闪光。
    if (m.draw) {
      for (let i=0;i<6;i++) {
        const k=(t*1.6+i*.36)%1, angle=i*Math.PI/3+t*.65;
        const r=(1-k*.72)*m.r;
        g.fx.put(T.WISP,f.x+Math.cos(angle)*r,y+.18,f.z+Math.sin(angle)*r,1.25,.38,
          {color:R.currents[m.stage],rot:angle+Math.PI,seed:i,t:k,a:.86*Math.sin(k*Math.PI),add:.08});
      }
    }
    g.fx.put(T.LOTUS,f.x,y+.08,f.z,3,3,{t,color,a:.74});
    const distance=Math.hypot(f.x-p.x,f.z-p.z);
    if (m.draw && distance>R.drawStop && distance<m.r && !p.guard && !(p.dashT>0) && !p.leap && !p.act?.hide) {
      const pull=m.draw*dt/distance;
      g.move(p,(f.x-p.x)*pull,(f.z-p.z)*pull);
    }
    return;
  }
  f.pose='strike';
  if (!a.n) {
    a.n=1;
    sea.channel=null;
    g.audio.play('burst',f,{v:-3});
    g.fx.spawn({type:T.SHOCK,x:f.x,y,z:f.z,w:.8,grow:m.r*2,life:.36,color});
    const inside=connects(f,m.r);
    if (inside) g.hurtPlayer(dmg,f);
    if (!enabled(g,f) || p.hp<=0 || f.act!==a) return;
    if (a.drained) feed(g,f,sea);
    if (m.stage===2 && !a.second) {
      startTide(g,f,sea,{...m,dmg:R.followDamage},true);
      return;
    }
    if (a.read || !inside) emptySea(g,f,sea,!!a.read);
  }
  if (a.t>a.wind+R.recovery) end(g,f);
}
