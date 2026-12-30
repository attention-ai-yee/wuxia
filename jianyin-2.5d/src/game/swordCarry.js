import { heroFrame } from './heroFrames.js';
import { TRAIL as T, STRIDE, HOLD, LOW_SWORD } from '../data/hero-motion.js';
import { clamp, lerp } from '../engine/common.js';

// 对手先动手也要拔剑，练功木桩不触发戒备。
export function watchSword(g, dt) {
  const p = g.player;
  if (g.kind() !== 'sword') { p.readyFor=0; return; }
  const close=g.foes.some(f=>!f.dead && !f.dummy && !f.hidden && f.aggro &&
    Math.hypot(p.x-f.x,p.z-f.z)<T.watch);
  p.readyFor=close ? T.linger : Math.max(0,(p.readyFor||0)-dt);
}

// 侧身越肩取剑。主动出剑用实际前摇，不延迟判定。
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

const releaseFrames = [
  T.draw+2, T.draw+3, T.draw+4, HOLD.side+4, HOLD.side+3, HOLD.side+2, LOW_SWORD.frame,
];

export function waistPose(sheet, p, dir, face, u, walking, oblique=walking?.oblique) {
  const side = dir === 'side';
  const rest = walking || {
    face, dir, drive:0, hem:.006*Math.sin((p.animT||0)*2.1+p.x), rest:true,
  };
  const mounted = u < T.reach;
  let f = mounted ? T[dir] : HOLD[dir];
  if (walking) f = walking.f + (mounted ? T.stride-STRIDE.side[0] : 0);
  else if (side && u>0) f = T.draw + Math.round((T.count-1)*u);

  if (mounted) {
    // 与衣服共用每帧腰带和躯干中轴，避免摆臂带着鞘口上下跳。
    const [x,y,lean]=heroFrame(sheet,f,walking||{oblique})?.spine??sheet.spine[f];
    const view=oblique||dir;
    const [dx,dy]=T.mount[view];
    const c=Math.cos(lean), s=Math.sin(lean);
    const mount=[x+dx*c+dy*s, y+dy*c-dx*s];
    const sway=walking ? Math.sin(p.gait*2*Math.PI)*T.sway : 0;
    return { ...rest, f, oblique, trailing:true, mount, behind:dir!=='back' && oblique!=='away',
      carry:T.angle[view]+lean+sway, extension:T.projection[view] };
  }

  const t = (u-T.reach)/(1-T.reach);
  const target=oblique ? (oblique==='toward'?'front':'back') : dir;
  const start = T.angle[oblique||dir] + (target==='front' ? 0 : 2*Math.PI);
  let carry = lerp(start,LOW_SWORD.angle[target],t);
  let extension = lerp(T.minimum,LOW_SWORD.projection[target],t);
  // 主动进招用实际前摇，不能套用完整的落腕动作。
  if (side && !walking && !p.act?.motion) {
    const angles=LOW_SWORD.drawAngles;
    const at=t*(releaseFrames.length-1);
    const i=Math.min(Math.floor(at),releaseFrames.length-2);
    f=releaseFrames[Math.round(at)];
    carry=lerp(angles[i],angles[i+1],at-i);
    extension=lerp(T.minimum,LOW_SWORD.projection.side,Math.min(1,at/2));
  }
  return { ...rest, f, trailing:true, behind:dir==='back'||f===T.draw+3,
    carry, extension };
}
