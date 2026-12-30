import { capOf } from '../data/training.js';
import { challengePay, challengeWave, countdown } from './challenge.js';
import { ARENA as A, LESSONS } from '../data/lessons.js';
import { seasoned } from './legacy.js';
import { makeFoe } from './foe.js';
import { T } from '../engine/fx.js';
import { COL } from '../data/arts.js';
import { HEARTS, TRIAL, heartsOf } from '../data/schools.js';

const qi=(g,n)=>{ g.player.qi=Math.min(g.stats.maxQi,g.player.qi+n); };

export class Arena {
  constructor(g) { this.g=g; }
  has(id) { return !!this.g.arena?.learned.includes(id); }
  start() {
    const g=this.g;
    if(g.arena || g.rematch || g.escort || g.quests.duel || g.boss || g.map.id!=='wudang') return;
    g.persist(true);
    g.foes=[];
    g.near = g.pin = g.trail = null;
    g.initCombat();
    g.arena={rules:[],wave:0,rest:A.firstPause,learned:[],choices:[],free:false,last:false,hearts:[],ask:'school',back:{inner:g.save.inner,inners:{...g.save.inners}}};
    g.place(g.player,13,-3);
    g.audio.music('encounter');
    g.toast('论剑开始','gold');
  }
  leave() {
    const g=this.g;
    if(!g.arena) return;
    Object.assign(g.save,g.arena.back);
    g.buffs={};
    g.initCombat();
    g.ultT=g.want=null;
    g.calc();
    g.keys.clear();g.mouse.l=g.mouse.r=false;
    Object.assign(g.player,{inv:0,shield:0,act:null,air:0,leap:null,hide:false,poison:0,burn:0,chill:0,
      kx:0,kz:0,dashT:0,dashN:g.stats.dashes,dashCd:0,parryCd:0,riposte:0,parry:0,guard:false,gHeld:false,
      step:0,combo:0,comboT:0,rage:0,ghosts:[],hurt:0,bellWarm:false,cds:{},hp:g.stats.maxHp,qi:g.stats.maxQi});
    g.enter('wudang',[8,-3.6]);
    g.persist(true);
  }
  /** 开场选流派。没学过的也能试，层数照自己练得最深的那门内功 */
  choose(id) {
    const g=this.g,a=g.arena,s=g.save;
    if(a?.ask!=='school') return;
    if(id && TRIAL.schools.includes(id)) {
      s.inners={...s.inners,[id]:Math.min(capOf(id),Math.max(...Object.values(s.inners)))};
      s.inner=id; g.flow.reset();
      g.calc();
      a.school=id;
    }
    g.ui.close();
    a.ask=a.school?'heart':null;
  }
  /** 可以再装的心诀 */
  hearts() {
    const a = this.g.arena;
    if (!a?.school) return [];
    if (a.hand) return a.hand;
    // 在本次选择结束前保持三张牌不变，避免刷新窗口或验证点击时重抽。
    const pool = heartsOf(a.school).filter(k => !a.hearts.includes(k));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    a.hand = pool.slice(0, TRIAL.choices);
    return a.hand;
  }
  take(id) {
    const g=this.g,a=g.arena;
    if(a?.ask!=='heart' || !this.hearts().includes(id)) return;
    a.hearts.push(id);
    a.hand = null;
    a.ask=null;
    g.ui.close();
    g.toast('心诀「'+HEARTS[id].name+'」','gold');
  }
  pick(id) {
    const a=this.g.arena;
    if(!a?.choices.includes(id)) return;
    if(a.learned.includes(id)) qi(this.g,A.openingQi);
    else a.learned.push(id);
    a.choices=[];
    this.g.ui.close();
    this.g.toast('悟得「'+LESSONS[id][0]+'」','gold');
    this.wave();
  }
  update(dt) {
    const g=this.g,a=g.arena;
    if(!a || g.player.hp<=0 || a.choices.length) return;
    if(a.ask) { if(!g.ui.win && !g.ui.dlg) g.ui.school(a.ask); return; }
    if(this.has('return') && g.player.hp<g.stats.maxHp*A.critHealth) {
      for(const k in g.player.cds) g.player.cds[k]=Math.max(0,g.player.cds[k]-dt*A.cooldownBonus);
    }
    if(g.foes.some(f=>!f.dead)) {
      countdown(g,dt);
      return;
    }
    a.left = null;
    a.rest-=dt;
    if(a.rest>0) return;
    if(a.wave && a.paid!==a.wave) {
      a.paid=a.wave;
      const s=g.save;
      s.arenaBest=Math.max(s.arenaBest,a.wave);
      challengePay(g);
      if(a.wave%A.cycle===0){
        s.sp+=A.milestones;
        g.toast('修为 +'+A.milestones,'gold');
        g.heal(g.stats.maxHp*A.heal);
        const order=Object.keys(LESSONS).filter(k=>!this.has(k) && (k!=='storm' || this.g.hasUlt())).map(id=>({
          id, score:Math.random()+(LESSONS[id][2]===s.inner ? A.affinity : 0),
        })).sort((x,y)=>y.score-x.score);
        // 已经学过的心得不叠加。余下不足三份时，可以重温并回气。
        if(order.length<A.choices) {
          for(const id of a.learned) {
            if (order.length>=A.choices) break;
            order.push({id});
          }
        }
        if(order.length) {
          a.choices=order.slice(0,A.choices).map(e=>e.id);
          g.ui.lessons(a.choices);
          return;
        }
      }
      if(TRIAL.more.includes(a.wave) && this.hearts().length) { a.ask='heart'; return; }
    }
    this.wave();
  }
  wave() {
    const g=this.g,a=g.arena,p=g.player;
    a.wave++; a.rest=A.wavePause; a.last=false;
    if(this.has('opening')) { qi(g,A.openingQi); p.dashN=g.stats.dashes; }
    const boss=a.wave%A.cycle===0;
    g.banner={name:'第 '+a.wave+' 阵',sub:boss?'高手压阵':'论剑台',t:0};
    g.audio.play('rage',null,{v:-3});
    const level=Math.round(A.minWave+a.wave*A.growth);
    const put=(kind,i,n)=>{
      const ang=i/n*2*Math.PI;
      const f=makeFoe(kind,16+Math.cos(ang)*7,-5+Math.sin(ang)*4.5,level,{aggro:true,seen:99,leashless:true,base:10,grow:A.bossGrow});
      seasoned(g.save,f);
      g.place(f,f.x,f.z);
      g.foes.push(f);
      if(f.boss){f.silver=0;g.boss=f;}
    };
    if(boss) {
      const i=a.wave/A.cycle-1;
      put(A.bossOrder[i%A.bossOrder.length],0,1);
      if(i>=A.bossOrder.length) put(A.bossOrder[(i+1)%A.bossOrder.length],1,2);
    } else {
      const n=Math.min(A.maxFoes,3+(a.wave>>1));
      for(let i=0;i<n;i++) put(A.kinds[Math.floor(Math.random()*Math.min(A.kinds.length,2+a.wave))],i,n);
    }
    challengeWave(a,boss,put);
  }
  parry() {
    const g=this.g;
    if(this.has('borrow')) {g.arena.free=true; g.toast('借力 · 下一招不耗内力');}
    if(this.has('feather')) g.player.dashN=g.stats.dashes;
  }
  spend() { if(this.g.arena) this.g.arena.free=false; }
  frozen(f) {
    if(!this.has('frost')) return;
    const g=this.g;
    g.fx.spawn({type:T.RING,x:f.x,y:f.gy+.1,z:f.z,w:1,grow:A.range*2,life:.5,color:COL.ice});
    g.area(f.x,f.z,A.range,q=>{if(q!==f)g.hitFoe(q,{mul:A.ice,type:'dot',tc:'#b1e3f1'});});
  }
  dodge() {
    if(this.has('cleanse')) Object.assign(this.g.player,{chill:0,poison:0,burn:0});
  }
  dash() {
    const g=this.g,p=g.player;
    if(this.has('snow')) g.area(p.x,p.z,A.range,f=>g.applyEl(f,'chill',{elx:A.chill}));
  }
  broken() {
    const p=this.g.player;
    if(this.has('lion')) p.rage=Math.min(100,p.rage+A.breakRage);
  }
  kill(f) {
    const g=this.g,p=g.player;
    if(this.has('spring')) qi(g,A.killQi);
    if(this.has('recover')) {
      const k=Object.keys(p.cds).sort((i,j)=>p.cds[j]-p.cds[i])[0];
      if(k) p.cds[k]=Math.max(0,p.cds[k]-A.trim);
    }
    if(this.has('spark') && f.burn>0) g.area(f.x,f.z,A.range,q=>g.applyEl(q,'burn',{}));
  }
  drink() { if(this.has('remedy')) qi(this.g,A.healQi); }
  ultimate() { if(this.has('storm')) this.g.player.cds={}; }
  expose(f) { if(this.has('edge')) f.sunder=A.sunder; }
  survive() {
    const g=this.g;
    if(!this.has('last') || g.arena.last) return false;
    g.arena.last=true;g.player.hp=1;g.player.inv=A.lastInv;
    g.toast('背水 · 尚有一息');
    return true;
  }
}
