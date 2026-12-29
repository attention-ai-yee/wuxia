import { EXCHANGE as E } from '../data/exchange.js';
import { LOW_SWORD } from '../data/hero-motion.js';
import { clamp, lerp } from '../engine/common.js';
import { T } from '../engine/fx.js';
import { REACTION } from '../data/effects.js';

const unit = x => clamp(x,0,1);
const ease = t => t*t*(3-2*t);
const angle = f => E.angle[f-E.raise];

// 动画只读格挡判定。架剑过程中被打中就切到接触帧，不等动画播完。
function guardPose(p, f, progress, lift) {
  return { f, dir:'side', face:p.face, brace:true, lift, carry:angle(f),
    drive:0, hem:.012*Math.sin(progress*Math.PI), extension:1 };
}

function follow(p, first, keys, t) {
  const i = keys.findLastIndex(k=>t>=k);
  const f = first+i, pose = guardPose(p,f,t,1);
  const next = i+1<keys.length ? f+1 : first===E.hurt ? f : E.brace-1;
  const u = unit((t-keys[i])/((keys[i+1]??1)-keys[i]));
  pose.carry = lerp(angle(f),angle(next),ease(u));
  return pose;
}

export function respond(p, prev, dt, distance) {
  if (p.act || p.dashT>0 || p.pose==='dead' || p.wpn==='bow') return;
  const hit = p.impact;
  if (p.pose==='hurt' && p.hurt>0) {
    const t = unit(1-p.hurt/E.hurtTime);
    const pose = follow(p,E.hurt,E.hurtKeys,t);
    pose.brace=false;
    pose.wounded=true;
    pose.extension=lerp(1,LOW_SWORD.projection.side,t);
    return pose;
  }
  if (p.hurt>0) return;
  if (hit?.kind==='block' && hit.parried && hit.age<hit.time) {
    const pose = follow(p,E.parry,E.parryKeys,hit.age/hit.time);
    pose.deflect=true;
    return pose;
  }
  if (p.guard) {
    if (hit?.kind==='block') return follow(p,E.brace,E.braceKeys,hit.age/hit.time);
    // 姿势从格挡高度收放。途中重新按下，从当前角度折返。
    const lift = unit((prev?.brace ? prev.lift : 0)+dt/E.lift);
    if (lift===1 && p.pose==='shuffle') {
      const step = (((prev?.foot??0)+distance/E.slide)%1+1)%1;
      const pose = guardPose(p,E.step+Math.floor(step*4),step,1);
      pose.foot=step;
      return pose;
    }
    return raise(p,lift);
  }
  if (prev?.brace && prev.face===p.face && p.pose==='idle' && p.dir==='side') {
    const lift=unit(prev.lift-dt/E.lower);
    if (lift>0) return raise(p,lift);
  }
}

function raise(p,lift) {
  const at=ease(lift)*(E.brace-E.raise-1);
  const first=E.raise+Math.floor(at);
  const pose=guardPose(p,E.raise+Math.round(at),lift,lift);
  pose.carry=lerp(angle(first),angle(Math.min(E.brace-1,first+1)),at%1);
  pose.extension=lerp(LOW_SWORD.projection.side,1,unit(lift*2));
  return pose;
}

// 只在本次普攻确实打中时回震，群攻沿用同一拍，取最重的一次。
export function catchStroke(player, o, crit) {
  const cue=o.swing?.cue;
  if (!cue || cue!==player.act?.motion) return;
  cue.contact=true;
  cue.hard ||= crit || o.mul>REACTION.hard || cue.counter;
}

export function bindStroke(pose,cue) {
  if (!cue.contact || pose.elapsed<0) return pose;
  const t=unit(pose.elapsed/(cue.hard ? E.heavyPulse : E.hitPulse));
  const weight=(1-t)*(1-t);
  pose.drive-=(cue.hard ? E.hardRecoil : E.recoil)*weight;
  pose.bind=weight;
  return pose;
}

// 格挡火星跟随兵刃，不因摄像机平移而留在空中。
export function bladeGlint(fx,p,pose,x,y,z,ang,length,face,stretch) {
  if (!pose.brace || p.impact?.kind!=='block') return;
  const h=p.impact, t=unit(h.age/h.time), parry=!!h.parried;
  const r=length*(.42+.25*t);
  const size=(parry ? 1.15 : .68)*(1-t)*(fx.dim ? .55 : 1);
  fx.put(T.STAR,x+Math.sin(ang)*face*r,y+Math.cos(ang)*r*stretch,z,size,size,{
    up:1, color:parry ? REACTION.parry : REACTION.ward,
    a:(1-t)*.87, rot:ang+t, ground:p.gy, zb:4,
  });
}

// 从末招回到步态时，先让上身跟回脚下重心，位移保持原速度。
export function recoverStride(p,prev,step,dt) {
  if (!prev || p.dashT>0 || step.dir!=='side' || prev.face!==step.face) return step;
  const returning=prev.form!==undefined || prev.brace || prev.wounded;
  if (!returning && !prev.release) return step;
  const time=(prev.release?.time??0)+dt;
  if (time>=E.recoverWalk) return step;
  const u=ease(time/E.recoverWalk);
  const from=prev.release?.from ?? p.sWa;
  const hem=prev.release?.hem ?? prev.hem ?? 0;
  const drive=prev.release?.drive ?? prev.drive ?? 0;
  if (Number.isFinite(from) && step.carry!==undefined) {
    const delta=from-step.carry;
    step.carry+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-u);
  }
  step.hem=lerp(hem,step.hem,u);
  step.drive=lerp(drive,0,u);
  step.release={time,from,hem,drive};
  return step;
}
