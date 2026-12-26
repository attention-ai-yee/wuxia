import { PRACTICE as P, READ } from '../data/fieldnotes.js';
import { FOES } from '../data/foes.js';
import { NPC } from '../data/story.js';
import { makeFoe } from './foe.js';
import { lessonStrip } from '../ui/practice.js';

export class Guide {
  constructor(g) { this.g=g; }
  get active() { return !!this.trainer; }
  get plain() { return this.active && this.stage!=='echo'; }
  get lessonArt() {
    if (!this.active || !['skill', 'pair', 'echo'].includes(this.stage)) return;
    if (!this.g.save.slots.includes('luohan')) return 'luohan';
    if (this.stage === 'pair') return 'chunyang';
  }
  reset() {
    this.strip?.remove();
    this.strip=null;
    this.trainer=null;
    this.stage=null;
    this.landed=false;
  }
  begin(stage='walk') {
    const g=this.g,s=g.save,p=g.player;
    if(this.active || s.cycle || s.main!==0 || g.map.id!=='town' || !P.stages.includes(stage)) return;
    const mentor=NPC.escortmaster;
    this.villagers=g.npcs;
    g.npcs=g.npcs.filter(n=>n.talk!=='escortmaster');
    s.book.people.escortmaster=g.map.id;
    const f=this.trainer=makeFoe('thug',p.x+P.offset,p.z,1,{
      name:mentor.name,sheet:mentor.sheet,wpn:null,spare:true,practice:true,
      aggro:true,leashless:true,face:-1,silver:0,xp:0,
      moves:[{...FOES.thug.moves[0],wind:P.wind}],
    });
    g.place(f,f.x,f.z);
    g.initCombat();
    g.foes=[f];g.banner=null;g.near=null;
    this.strip=lessonStrip(g.ui);
    this.advance(stage);
  }
  advance(stage) {
    const g=this.g;
    this.stage=g.save.guide=stage;
    this.wait=P.wait;
    this.trainer.cued=false;
    this.landed=false;
    if(stage==='skill' || stage==='echo') {
      g.player.cds.luohan=0;
      g.player.qi=g.stats.maxQi;
    }
    this.render();
    g.persist(true);
  }
  render(force=false) {
    const g=this.g;
    const i = g.save.slots.indexOf('luohan');
    const slot = i < 0 ? '' : g.controls.name('art' + (i + 1));
    this.strip.show(this.stage,slot,!!this.trainer.cued,force);
  }
  // 只替换陪练的走位与选招。预兆、判定和格挡都沿用平常的交手流程。
  ready(f,dt,d,ang) {
    const g=this.g;
    f.dir='side';f.face=Math.cos(ang)>=0?1:-1;
    f.pose='idle';f.cued=false;
    if(this.stage==='walk') return false;
    if(d>P.reach || d<P.reach*.55) {
      const v=(d>P.reach?1:-1)*P.step*dt;
      g.move(f,Math.cos(ang)*v,Math.sin(ang)*v);
      f.pose='walk';f.dist+=Math.abs(v);
    }
    if(this.stage!=='guard' && this.stage!=='parry') return false;
    this.wait-=dt;
    if(d>READ.close || this.wait>0 || g.player.dashT>0) return false;
    this.wait=P.wait;
    return true;
  }
  defend(parry) {
    if(this.stage==='guard' && !parry) this.advance('parry');
    else if(this.stage==='parry' && parry) this.advance('skill');
    else this.g.toast(parry?'这一招是弹反，试试提前按住。':'松开格挡，见亮光再按。');
  }
  trainHit(skill,paired) {
    if(this.stage==='hit' && !skill) this.advance('dash');
    else if(this.stage==='skill' && skill && !paired) this.landed=true;
    else if(this.stage==='echo' && skill && paired) this.landed=true;
  }
  pair(k) {
    if(this.stage!=='pair' || k!=='chunyang') return false;
    this.advance('echo');
    this.g.ui.close();
    return true;
  }
  update() {
    if(!this.active) return;
    const g=this.g,p=g.player,f=this.trainer;
    if(f.cued && (!f.act || f.act.hit || f.act.n)) f.cued=false;
    if(this.stage==='walk' && g.input().l && Math.hypot(p.x-f.x,p.z-f.z)<READ.close) this.advance('hit');
    else if(this.stage==='dash' && p.dashT>0) this.advance('guard');
    else if(this.stage==='parry' && f.act && !f.act.n && f.act.wind-f.act.t<P.cue && !f.cued) {
      f.cued=true;g.slow=P.pause;
    } else if(this.landed && !p.act) {
      if(this.stage==='skill') this.advance('pair');
      else if(this.stage==='echo') return this.finish(true);
    }
    this.render();
  }
  finish(done) {
    if(!this.active) return;
    const g=this.g,p=g.player;
    g.npcs=this.villagers;g.foes=[];g.near=null;g.want=null;
    g.controls.reset();g.initCombat();
    Object.assign(p,{guard:false,gHeld:false,parry:0,inv:0,riposte:0,dashN:g.stats.dashes,parryCd:0,dashT:0,dashCd:0,
      rage:0,combo:0,comboT:0,step:0,kx:0,kz:0,act:null,cds:{},qi:g.stats.maxQi});
    g.save.guide=done?'done':'skipped';
    this.reset();
    if(done) g.toast('童子功 · 出拳回气。按 '+g.controls.name('notebook')+' 查见闻录。','gold');
    g.toast('到青溪酒肆找顾掌柜。');
    g.persist(true);
  }
}
