import { MODE } from '../data/rules.js';
import { COUNTERPLAY as R } from '../data/counterplay.js';

const active=(g,f)=>f && !f.dead && !f.dummy && !f.practice && !f.duel && !f.courier &&
  !g.guide?.active && g.mode!==MODE[0];

// 每次出招对同一人只记一次，连针、剑圈和火场不能把一次出手算成一串。
function direct(g,f,o) {
  if (o.type==='dot'||o.echo||o.payoff||o.ult) return false;
  if (o.normal) return true;
  const src=g.src;
  if (!src?.id) return false;
  const seen=src.confronted??=new Set();
  if (seen.has(f.id)) return false;
  seen.add(f.id);
  return true;
}

export function resetGuard(f) {
  f.reckless=0; f.frontUntil=0; f.closed=false; f.overreach=false; f.counterUntil=0;
}

export function answerMove(g,f,blocked) {
  if (!active(g,f)) return;
  resetGuard(f);
  f.counterUntil=g.time+(blocked?R.block:R.opening);
}

export function guarded(g,f) {
  return !!(active(g,f) && f.closed && !(f.stagger>0 || f.frozen>0 || f.bind>0 || f.counterUntil>g.time || f.openUntil>g.time));
}

function limit(g,f) {
  return R.boss[f.kind]-(g.mode===MODE[2]?R.master:0);
}

export function aboutToGuard(g,f) {
  return !!(active(g,f) && f.boss && !f.closed && f.reckless===limit(g,f)-1);
}

export function answerAttack(g,f,o) {
  if (!active(g,f)) return 1;
  const threshold=R.boss[f.kind];
  if (f.boss ? !threshold : f.lv<R.mobLevel) return 1;
  const directHit=direct(g,f,o);
  if (f.counterUntil>g.time || f.openUntil>g.time) return f.boss && g.src?.lent ? R.repay : 1;
  if (f.boss) {
    if (directHit && !f.closed) {
      f.reckless=(f.reckless||0)+1;
      if (f.reckless>=limit(g,f)) {
        f.closed=true;
        g.text(f.x,f.gy+3.3,f.z,'守势',{c:'#ffd387'});
      }
    }
    if (!guarded(g,f)) return 1;
    // 以开碑蓄劲砸重招，或借势反击。远射则靠保持距离减少正面损耗。
    if (g.src?.lent) return R.repay;
    const blade=g.kind()==='saber';
    if (g.src?.open && (o.poise||0)>=R.heavy && !blade) {
      resetGuard(f);
      f.counterUntil=g.time+R.breakTime;
      g.text(f.x,f.gy+3.3,f.z,'开碑破守',{c:'#ffe5a1'});
      return R.breakPower;
    }
    if (blade) {
      // 重刀迎着守势硬拼，下一招被反击。挡住、弹开、闪过或换兵破守都能解除。
      if (directHit) f.overreach=true;
      return R.bladeGuard;
    }
    const range=Math.hypot(f.x-g.player.x,f.z-g.player.z);
    if (g.kind()==='bow') {
      if (range<R.bowReach) return R.closeBow;
      if (range>=R.range) return o.type==='bow' ? R.fullDraw : 1;
    }
    if (range>=R.range) return o.normal ? R.distance : R.aimed;
    return f.pressure>0 && f.pressUntil>g.time ? R.pressed : R.guard;
  }
  // 熟手只架正面的连砍。横移到背后或换武学都可以拆开。
  if (!o.normal || f.stagger>0 || f.frozen>0 || f.stun>0 || f.bind>0 ||
      (g.player.x-f.x)*f.face < -R.step) {
    if (directHit) resetGuard(f);
    return 1;
  }
  const was=f.frontUntil>g.time;
  f.reckless=was ? (f.reckless||0)+1 : 1;
  f.frontUntil=g.time+R.pause;
  if (f.reckless<(f.elite?R.elite:R.repeat)) {f.closed=false;return 1;}
  if (!f.closed || !was) g.text(f.x,f.gy+2.9,f.z,'架刀',{c:'#ffe1a0'});
  f.closed=true;
  if (!f.act && Math.hypot(g.player.x-f.x,g.player.z-f.z)<R.reach) {
    f.hurt=0;
    f.rest=0;
    f.press=g.time+R.step;
  }
  return R.mobGuard;
}
