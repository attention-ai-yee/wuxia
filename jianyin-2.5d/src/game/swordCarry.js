import { TRAIL as T, STRIDE } from '../data/hero-motion.js';
import { clamp, lerp } from '../engine/common.js';

// 对手先动手也要拔剑，练功木桩不触发戒备。
export function watchSword(g, dt) {
  const p = g.player;
  if (g.kind() !== 'sword') { p.readyFor=0; return; }
  const close=g.foes.some(f=>!f.dead && !f.dummy && !f.hidden && f.aggro &&
    Math.hypot(p.x-f.x,p.z-f.z)<T.watch);
  p.readyFor=close ? T.linger : Math.max(0,(p.readyFor||0)-dt);
}

// 右手从后腰绕外胯移到身前。主动出剑用实际前摇，不延迟判定。
export function passBlade(p,dt) {
  if (p.wpn!=='sword') {p.drawAmount=undefined;return;}
  const ready=p.combatT>0 || p.guard || p.readyFor>0 || !!p.act || p.hurt>0;
  const from=p.drawAmount ?? (ready ? 1 : 0);
  const attack=p.act?.motion;
  if (dt===0) return from;
  if (attack && from<1) {
    const u=clamp(p.act.t/Math.max(.01,p.act.wind*T.wind),0,1);
    p.drawAmount=Math.max(from,u);
  } else if(p.guard || p.act || p.hurt>0) p.drawAmount=1;
  else p.drawAmount=clamp(from+dt*(ready ? 1/T.drawTime : -1/T.returnTime),0,1);
  return p.drawAmount;
}

export function waistPose(p,dir,face,u,walking) {
  const ph=(p.animT||0)*2.1+p.x;
  const side=dir==='side', rear=dir==='back';
  const t=u*u*(3-2*u);
  const atRest=T.angle[dir]+(walking ? Math.sin(2*Math.PI*p.gait-.5)*T.sway : Math.sin(ph)*.032);
  const forward=side ? T.low : rear ? 2.01 : -2;
  const angle=lerp(atRest,side ? forward-Math.PI*2 : forward,t);
  const f=walking ? walking.f+(u<.55 ? T.stride-STRIDE.side[0] : 0) :
    side && u>0 ? T.draw+Math.round((T.count-1)*t) : T[dir];
  // 剑尖沿身侧转过视线，投影缩短，护手仍随同一帧的手心。
  return {
    ...(walking || {face,dir,drive:0,hem:.006*Math.sin(ph),rest:true}),
    f, trailing:true, extension:side ? 1-(1-T.minimum)*Math.sin(t*Math.PI)**2 : 1,
    carry:angle, behind:dir==='front',
  };
}
