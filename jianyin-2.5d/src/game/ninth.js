import { NINTH, perfect } from '../data/ninth.js';
import { COL } from '../data/arts.js';
import { T } from '../engine/fx.js';
import { resetGuard } from './counterplay.js';

// 论剑台可以试运转其他内功，临时借来的层数不能替代练成九层。
function inner(g,id) {
  const levels=g.arena?.back?.inners ?? g.save.inners;
  return g.player.inner===id && perfect(id,levels[id]);
}

function signal(g,at,id,color,radius) {
  g.text(at.x,at.gy+3.7,at.z,NINTH[id].name,{c:'#ffe2a2',big:true});
  g.fx.spawn({type:T.RING,x:at.x,y:at.gy+.16,z:at.z,w:.6,grow:radius*2,
    life:.34,color,a:.85,zb:3});
}

const target=f=>!f.dead && !f.friendly && !f.hidden && !f.dummy && !f.practice && !f.courier;

export function returnStep(g,f,src) {
  if (!src?.lent || src.ninthStep || f.dummy || !inner(g,'taijixin')) return;
  src.ninthStep=true;
  const p=g.player;
  if (p.dashN>=g.stats.dashes) return;
  p.dashN++;
  if (p.dashN===g.stats.dashes) p.dashCd=0;
  signal(g,p,'taijixin',COL.cyan,1.6);
}

export function iceSeal(g,f,brand) {
  if (!inner(g,'jiuyin') || !target(f) || f.hp<=0) return;
  const m=f.mark;
  // 不抢走已排好的中段，也不让旧的飞行物覆盖后来那一招。
  if (m?.cast>g.src.n || (m?.follow && m.t>0 && !m.spent)) return;
  f.mark=null;
  brand(g,f,'seal',true);
  signal(g,f,'jiuyin',COL.ice,1.8);
}

export function gatherTide(g,f) {
  if (!inner(g,'beiming')) return;
  const q=NINTH.beiming;
  f.sunder=Math.max(f.sunder||0,q.armor);
  signal(g,f,'beiming',COL.purple,q.radius);
  g.area(f.x,f.z,q.radius,e=>{
    if (e===f || e.boss || !target(e)) return;
    const dx=f.x-e.x, dz=f.z-e.z;
    const force=q.pull/Math.max(1,Math.hypot(dx,dz));
    e.kx=dx*force;
    e.kz=dz*force;
  });
}

export function swordReturn(g) {
  const p=g.player;
  if (!perfect('taiji',p.skills.taiji)) return;
  const circle=g.zones.find(z=>z.id==='taiji' && z.follow===p && !z.dead && z.t<z.life);
  if (!circle || circle.answered || circle.src?.ninthSword) return;
  circle.answered=true;
  if (circle.src) circle.src.ninthSword=true;
  const q=NINTH.taiji;
  signal(g,p,'taiji',COL.cyan,circle.R);
  g.after(q.delay,()=>{
    if (p.hp<=0 || g.player!==p) return;
    g.fx.spawn({type:T.YINYANG,x:p.x,y:p.gy+.14,z:p.z,w:circle.R*2,life:.32,color:COL.cyan,a:.65});
    g.audio.play('swing_sword',p,{v:-4});
    g.area(p.x,p.z,circle.R,f=>{
      if (!target(f)) return;
      g.hitFoe(f,{type:'sword',mul:q.mul,dir:Math.atan2(f.z-p.z,f.x-p.x),
        color:COL.cyan,poise:q.poise,kb:q.push,echo:true,el:null});
    });
  });
}

// 收尾只在实际吃掉破绽时触发，连剑和三道掌风共用一次结算。
export function finalMove(g,f,id) {
  if (!perfect(id,g.save.skills[id]) || !target(f)) return;
  if (id==='dugu') {
    resetGuard(f);
    f.openUntil=Math.max(f.openUntil||0,g.time+NINTH.dugu.open);
    signal(g,f,id,COL.cyan,2);
  } else if (id==='xianglong') {
    const q=NINTH.xianglong;
    signal(g,f,id,COL.gold,q.radius);
    for (const shot of g.shots) {
      if (shot.team==='p' || shot.dead || shot.big) continue;
      if (Math.hypot(shot.x-f.x,shot.z-f.z)<=q.radius) shot.dead=true;
    }
    g.area(f.x,f.z,q.radius,e=>{
      if (e===f || e.boss || !target(e)) return;
      const a=Math.atan2(e.z-f.z,e.x-f.x);
      e.kx=Math.cos(a)*q.push;
      e.kz=Math.sin(a)*q.push;
      e.stun=Math.max(e.stun||0,q.stun);
    });
  }
}

export function throughSeal(g,f,shot,hit) {
  if (shot.crossed) {
    shot.pierce=false;
    return;
  }
  const src=shot.src;
  if (!hit || !perfect('liumai',g.save.skills.liumai) || !src?.links?.has(f)) return;
  shot.crossed=shot.pierce=true;
  shot.homing=0;
  if (!src.ninthRay) {
    src.ninthRay=true;
    signal(g,f,'liumai',COL.cyan,1.6);
  }
}
