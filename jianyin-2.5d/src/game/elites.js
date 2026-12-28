import { ELITE as R, TRAITS } from '../data/contracts.js';
import { T } from '../engine/fx.js';
import { COL } from '../data/arts.js';
import { FOE_RULE } from '../data/rules.js';

export function promote(f,id,alias) {
  if (f.boss || f.elite || f.minion || f.ambush || !TRAITS[id]) return;
  f.elite=id;
  f.epithet=alias || f.name;
  f.name=TRAITS[id].name+' · '+f.epithet;
  f.maxHp=Math.round(f.maxHp*R.hp);
  f.hp=f.maxHp;
  f.silver=R.silver*f.silver+R.bonus;
  f.xp*=R.xp;
  f.orbitCd=0;
}

export function eliteGuard(g,f,o) {
  if (f.elite!=='armour' || o.type==='dot' || f.stagger>0) return 1;
  const dir=o.dir ?? Math.atan2(f.z-g.player.z,f.x-g.player.x);
  return Math.cos(dir)*f.face<0 ? R.front : 1;
}

export function struck(g,f,o) {
  if (f.hp<=0) return;
  if (f.elite==='quick' && o.type!=='dot' && f.orbitCd<=0 && !f.act && !(f.frozen>0 || f.stagger>0)) {
    const a=o.dir ?? 0;
    f.orbitCd=R.cooldown;
    f.sideStep={ time:R.strafeTime, dx:-Math.sin(a)*f.orbit, dz:Math.cos(a)*f.orbit };
    g.audio.play('dash',f,{v:-6});
  }
  if (f.elite==='stand' && !f.usedGrit && f.hp<=f.maxHp*R.low) {
    f.usedGrit=true;
    f.grit=R.grit;
    g.text(f.x,f.gy+3,f.z,'不屈',{c:'#ffda9d'});
  }
  if (f.grit>0) {
    f.stagger=f.stun=f.frozen=f.hurt=f.kx=f.kz=0;
    f.poiseV=f.poise;
  }
}

export function eliteStep(g,f,dt) {
  if (f.elite==='quick') {
    f.orbitCd-=dt;
    const step=f.sideStep;
    if (step && step.time>0 && !f.act && !(f.frozen>0 || f.stun>0 || f.stagger>0)) {
      const d=R.strafe*Math.min(step.time,dt)/R.strafeTime;
      step.time-=dt;
      g.move(f,step.dx*d,step.dz*d);
    }
  }
  if (f.grit>0) f.grit-=dt;
  if (f.elite==='lead' && f.aggro) {
    for (const other of g.foes) {
      if (other===f || other.boss || other.dead || other.act || !other.aggro) continue;
      if (Math.hypot(f.x-other.x,f.z-other.z)<R.command) {
        other.rest=(other.rest || 0)-dt*R.haste;
        for(const k in other.cds) other.cds[k]-=dt*R.haste;
      }
    }
  }
}

export function eliteDraw(g,f) {
  if (f.dead || f.hidden) return;
  const trait=TRAITS[f.elite], y=f.gy+.06;
  g.fx.put(T.RING,f.x,y,f.z,2.5,2.5,{color:trait.color,a:f.grit>0 ? .83 : .39,t:.5});
  if (f.grit>0) g.fx.put(T.SHELL,f.x,y+1.24,f.z,2.8,2.7,{up:1,ground:f.gy,color:trait.color,a:.52});
  if (f.aggro && !f.warnedTrait) {
    f.warnedTrait=true;
    g.toast(f.name+'　'+trait.tip,'gold');
  }
}

export function ash(g,f) {
  if (f.elite!=='fire') return;
  const {x,z}=f, diameter=2*R.fireRadius;
  const y=g.view.ground(x,z)+.07;
  const warn=[1,.2,.1];
  g.zone({x,z,id:'ashes',life:R.wind+R.fireLife,next:R.wind,
    step(q) {
      if (!q.warned && q.t>=R.wind-FOE_RULE.flash) {
        q.warned=true;
        g.audio.play('cue',q);
        g.fx.spawn({type:T.STAR,x,y:y+.5,z,w:1.5,up:1,color:COL.fire,life:FOE_RULE.flash});
      }
      if (q.t<q.next) return;
      q.next+=R.pulse;
      const p=g.player;
      if (Math.hypot(p.x-x,p.z-z)<R.fireRadius && !(p.air>1)) g.hurtPlayer(f.atkV*R.fireDamage,q,{el:'burn',unblock:true});
    },
    draw(q,fx) {
      fx.put(T.CIRCLEFILL,x,y,z,diameter,diameter,{t:Math.min(1,q.t/R.wind),color:warn,a:q.t<R.wind ? .76 : .38,add:.25});
      if (q.t<R.wind) return;
      for(const i of [-1,0,1]) fx.put(T.FLAME,x+i,y+.52,z,1.7,1.45,{up:1,color:COL.fire,seed:i+x});
    }
  });
}
