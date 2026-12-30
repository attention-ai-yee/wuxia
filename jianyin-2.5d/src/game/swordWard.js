import { SWORD_WARD as W } from '../data/counterplay.js';
import { MODE } from '../data/rules.js';
import { COL } from '../data/arts.js';
import { T } from '../engine/fx.js';

// 只在云台与谢孤鸿的正式交锋使用。独立试炼、旧战和剧情演练不叠难度。
function enabled(g,f) {
  return f.kind==='xie' && f.boss && f.aggro && !f.dead && g.map?.id==='wudang' &&
    !f.duel && !f.dummy && !f.practice && !g.guide?.active && !g.arena &&
    !g.rematch && !g.escort && g.mode!==MODE[0];
}

export function swordWard(g,f) {
  if (!enabled(g,f)) return null;
  const phase=f.phase?1:0;
  let w=f.swordWard;
  if (!w || w.phase!==phase || (!w.left && w.until<=g.time)) {
    const max=W.layers[phase];
    f.swordWard=w={phase,max,left:max,until:0,answer:0};
  }
  return w;
}

export function readyReply(g,f,seconds) {
  if (f.kind!=='xie') return;
  const w=swordWard(g,f);
  if (!w?.left) return;
  w.start=g.time;
  w.answer=g.time+seconds;
}

function show(g,f,broken) {
  g.text(f.x,f.gy+3.8,f.z,broken?'剑罡已破':'破罡一层',{c:'#bcecdf',big:broken});
  g.audio.play(broken?'stagger':'deflect',f,{v:-4});
  g.fx.spawn({type:T.RING,x:f.x,y:f.gy+1.2,z:f.z,w:1.1,grow:broken?5:2.5,
    color:COL.cyan,life:.32,zb:3,a:.9});
}

export function swordDefense(g,f,o) {
  if (f.kind!=='xie') return 1;
  const w=swordWard(g,f);
  if (!w?.left) return 1;
  const direct=o.type!=='dot' && !o.echo && !o.payoff && !o.ult &&
    (o.normal ? o.swing?.started>=w.start : g.src?.id && g.src.started>=w.start && !g.src.brokeWard);
  if (w.answer>g.time && direct) {
    if (g.src?.id) g.src.brokeWard=true;
    w.answer=0;
    w.left--;
    g.heal(g.stats.maxHp*W.breather);
    if (!w.left) w.until=g.time+W.broken;
    show(g,f,!w.left);
    return w.left ? W.returnHit : 1;
  }
  return W.take;
}

// 第二阶段漏接冲锋或闪身剑，下一招有独立闪光，不能接成无尽连斩。
export function rushes(g,f,move) {
  return !!(f.phase && !move.read && W.rush.includes(move.m.t) && enabled(g,f));
}
