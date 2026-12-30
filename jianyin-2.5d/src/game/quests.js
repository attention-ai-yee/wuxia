import { STUDY_REWARDS, materialReward } from '../data/training.js';
import { waiting } from './training.js';
import { seasoned } from './legacy.js';
import { LEVEL, duelLevel } from '../data/rules.js';
import { ATLAS } from '../data/maps.js';
import { SIDE, SIDE_RULE } from '../data/side.js';
import { WEAPONS } from '../data/arts.js';
import { takeAny, herbOf, addHerb, addOre } from './materials.js';
import { addMedicine } from './medicine.js';
import { HERBS, ORES } from '../data/materials.js';
import { makeFoe } from './foe.js';

const pages = (who, lines) => lines.map(say => ({ who, say }));
const leave = ['告辞', null];

export class Quests {
  constructor(g) { this.g = g; }
  get s() { return this.g.save; }
  get blocked() {
    const g = this.g;
    return !!(g.guide.active || g.rematch || g.arena || g.escort || g.moving || this.duel || g.cine || g.player.hp <= 0);
  }
  stepsOf(id) {
    const q = SIDE[id], st = this.s.side?.[id];
    if (!q) return [];
    return q.alt && st?.branch === 'spare' ? q.alt : q.steps;
  }
  step(id) { return this.stepsOf(id)[this.s.side?.[id]?.step]; }
  available(id) {
    const q = SIDE[id], s = this.s;
    if (waiting(s,q.reward.inner||q.reward.learn)) return false;
    if (q.reward.inner && s.inners[q.reward.inner] || q.reward.learn && !q.reward.sp && s.skills[q.reward.learn]) return false;
    return !s.side?.[id] && s.main >= q.gate && (!q.escort || s.escorts > 0);
  }
  // 只认当前交付人。任务途中可能改由别人收信，或因已用掉药材而暂时不能交。
  ready(id) {
    const s=this.s, state=s.side[id];
    if (!state || state.done || this.blocked) return false;
    const step=this.objective(id);
    if (!step?.npc) return false;
    if (step.type==='herbs') {
      return step.need ? Object.entries(step.need).every(([k,n])=>herbOf(s,k)>=n) : s.herbs>=step.n;
    }
    if (step.type!=='talk') return false;
    if (step.choice==='forge' && !Object.keys(s.weapons).some(k=>k!=='fist' && s.weapons[k]<SIDE_RULE.forgeMax)) return false;
    return state.step===this.stepsOf(id).length-1 || (state.step>0 && SIDE[id].npc===step.npc);
  }
  handIns() {
    const names=new Set();
    if (this.blocked) return names;
    for (const id of Object.keys(this.s.side)) if (this.ready(id)) names.add(this.objective(id).npc);
    const b=this.s.bounty;
    if (b && !b.failed && b.k>=b.n) names.add('board');
    return names;
  }
  offer(npc) {
    return !this.blocked && ((npc === 'granny' && !this.s.flags.granny && !this.s.side.granny) ||
      Object.keys(SIDE).some(id => SIDE[id].npc === npc && this.available(id)));
  }
  save() { this.g.persist(true); }
  accept(id) {
    if (this.blocked || !this.available(id)) return;
    const state = { step: 0, count: 0 };
    if (SIDE[id]?.alt) state.branch = this.s.flags.spare ? 'spare' : 'jail';
    this.s.side[id] = state;
    this.s.tracked ||= id;
    this.g.toast('接下「' + SIDE[id].title + '」', 'gold');
    this.save();
  }
  advance(id) {
    const q = SIDE[id], state = this.s.side[id], list = this.stepsOf(id);
    if (!state || state.done) return;
    state.step++;
    state.count = 0;
    if (state.step >= list.length) {
      state.done = true;
      if (this.s.tracked === id) this.s.tracked = null;
      const r = q.reward;
      this.grant(r);
      this.grant(STUDY_REWARDS[id]);
      this.g.toast('了结「'+ q.title +'」', 'gold');
      this.g.audio.play('good');
    } else this.g.toast('「'+ q.title +'」' + this.step(id).text);
    this.save();
  }
  grant(r) {
    if (!r) return;
    if (r.silver) this.g.give({ silver: r.silver });
    if (r.herbs) this.g.give({ herbs: r.herbs });
    if (r.item) this.g.give({ item: r.item });
    if (r.weapon) this.g.giveWeapon(r.weapon);
    if (r.learn) this.g.learn(r.learn);
    if (r.inner) this.g.learnInner(r.inner);
    if (r.sp) { this.s.sp += r.sp; this.g.toast('修为 +' + r.sp, 'gold'); }
    if (r.ore) for (const [k, n] of Object.entries(r.ore)) { addOre(this.s, k, n); this.g.toast((ORES[k]?.name || k) + ' +' + n); }
    if (r.herb) for (const [k,n] of Object.entries(r.herb)) {
      addHerb(this.s,k,n); this.g.toast(HERBS[k].name+' +'+n);
    }
    if (r.meds) for (const [k, n] of Object.entries(r.meds)) addMedicine(this.s, k, n);
    if (r.recipes) this.g.toast('学会铁骨膏和火油的方子', 'gold');
  }
  kill(f) {
    if (this.blocked || f.minion || f.ambush || f.duel) return;
    for (const id of Object.keys(this.s.side)) {
      const step = this.step(id);
      if (step?.type !== 'kill' || step.map !== this.g.map.id || step.kind !== f.kind) continue;
      if (++this.s.side[id].count >= step.n) this.advance(id);
    }
  }
  decorate(npc, speech) {
    if (this.blocked) return speech;
    const add = [], ready=[];
    const g=this.g, s=this.s;
    if (npc==='granny' && !s.flags.granny && !s.side.granny) {
      s.side.granny={step:0,count:0};
      this.save();
    }
    for (const [id,q] of Object.entries(SIDE)) {
      if (q.npc===npc && this.available(id)) {
        const reward=materialReward(STUDY_REWARDS[id]);
        add.push(['接下 · '+q.title, () => g.ui.dialogue(pages(npc,q.intro),
          [['应下此事'+(reward?'　可得'+reward:''),()=>this.accept(id)],leave])]);
      }
      const step=this.step(id);
      if (step?.npc===npc) {
        const deliver=this.ready(id);
        (deliver?ready:add).push(['续谈 · '+q.title,()=>this.meet(id,npc),deliver?'handIn':null]);
      }
    }
    if (!add.length && !ready.length) return speech;
    return { ...speech, choices:[...ready,...add,...(speech.choices || [leave])] };
  }
  meet(id,npc) {
    const step=this.step(id), s=this.s, g=this.g;
    if (!step || step.npc!==npc || this.blocked) return;
    const words=pages(npc, step.lines);
    if (step.type==='herbs') {
      if (step.need) {
        const miss = Object.entries(step.need).filter(([k, n]) => herbOf(s, k) < n).map(([k]) => HERBS[k].name);
        if (miss.length) return g.toast('还缺真药材：' + miss.join('、'));
        g.ui.dialogue(words, [['交出三味真药材', () => {
          if (step !== this.step(id) || Object.entries(step.need).some(([k, n]) => herbOf(s, k) < n)) return;
          for (const [k, n] of Object.entries(step.need)) { s.herb[k] -= n; s.herbs = Math.max(0, s.herbs - n); }
          this.advance(id);
        }], leave]);
      } else {
        if (s.herbs<step.n) return g.toast('还缺 '+(step.n-s.herbs)+' 株草药');
        g.ui.dialogue(words,[['交出草药',()=>{
          if (s.herbs<step.n || step!==this.step(id)) return;
          takeAny(s,step.n);
          this.advance(id);
        }],leave]);
      }
    } else if (step.type==='duel') {
      g.ui.dialogue(words,[['与'+step.name+'过招',()=>this.challenge(id)],leave]);
    } else if (step.choice==='letter') {
      g.ui.dialogue(words,[
        ['把信送去回春谷',()=>{ s.side[id].choice='deliver'; this.advance(id); }],
        ['不送，还是留在这里',()=>{
          g.ui.dialogue(pages(npc,SIDE[id].withheld),null,()=>{
            s.side[id].choice='keep';
            s.side[id].step=SIDE[id].steps.length-1;
            this.advance(id);
          });
        }],leave]);
    } else if (step.choice==='forge') {
      const weapons=Object.keys(s.weapons).filter(k=>k!=='fist' && s.weapons[k]<SIDE_RULE.forgeMax);
      if (!weapons.length) return g.toast('眼下没有可重铸的兵器，换一件再来');
      const choices=weapons.map(k=>[WEAPONS[k].name+' +'+(s.weapons[k]+1),()=>{
        if (step!==this.step(id) || s.weapons[k]>=SIDE_RULE.forgeMax) return;
        s.weapons[k]++;
        s.side[id].choice=k;
        g.calc(); g.audio.play('forge'); this.advance(id);
      }]);
      g.ui.dialogue(words,[...choices,leave]);
    } else if (step.pick) {
      const choices = step.pick.map(opt => [opt.text, () => {
        if (step !== this.step(id)) return;
        s.side[id].choice = opt.key;
        const done = () => { this.grant(opt.bonus); this.advance(id); };
        if (opt.say?.length) g.ui.dialogue(opt.say.map(say => ({ who: '', say })), null, done);
        else done();
      }]);
      g.ui.dialogue(words, [...choices, leave]);
    } else g.ui.dialogue(words,null,()=>this.advance(id));
  }
  challenge(id) {
    const g=this.g, step=this.step(id), p=g.player;
    if (this.blocked || step?.type!=='duel' || g.boss) return;
    const rival=makeFoe(step.kind,p.x+SIDE_RULE.duelOffset,p.z,g.save.cycle ? g.foeLv()+LEVEL.top : duelLevel(SIDE[id].gate),{
      name:step.name, dye:step.dye, spare:true, aggro:true, seen:99, leashless:true,
      duel:id, xp:0, silver:0, rest:1,
    });
    seasoned(g.save,rival);
    g.place(rival,rival.x,rival.z);
    rival.maxHp=rival.hp=Math.round(rival.hp*step.hp);
    this.duel={ id, step, reserve:g.foes, hp:p.hp, qi:p.qi };
    // 临时切磋的飞矢、伤害和掉落不得带到原场地。
    g.initCombat(); g.foes=[rival]; g.near=null;
    g.toast(step.text,'gold'); g.audio.music('encounter');
  }
  allow(type) {
    const allowed=this.duel?.step.allow;
    if (!allowed || allowed.includes(type)) return true;
    if (!this.duel.warned) { this.duel.warned=true; this.g.toast(this.duel.step.text); }
    return false;
  }
  settle(won) {
    const g=this.g, p=g.player, duel=this.duel;
    if (!duel || duel.finishing) return;
    duel.finishing=true;
    p.hp=Math.max(1,p.hp);
    p.inv=1;
    // 等本轮命中判定走完再换回原敌人列表。
    g.after(.1,()=>{
      if (this.duel!==duel) return;
      this.duel=null;
      g.foes=duel.reserve;
      g.shots=[]; g.zones=[]; g.queue=[]; g.want=null;
      Object.assign(p,{hp:duel.hp,qi:duel.qi,act:null,leap:null,air:0,hide:false,hurt:0,kx:0,kz:0});
      g.audio.music(g.map.music);
      if (won) this.advance(duel.id);
      else g.toast('点到为止，调息后再来');
    });
  }
  update() {
    if (this.blocked) return;
    const g=this.g, here=q=>q?.type==='place' && g.map.id===q.map && Math.hypot(g.player.x-q.x,g.player.z-q.z)<=SIDE_RULE.reach;
    const id=Object.keys(this.s.side).find(k=>here(this.step(k))), q=id && this.step(id);
    if (!q) return;
    if (g.foes.some(f=>f.aggro && !f.dead && Math.hypot(f.x-q.x,f.z-q.z)<10)) return;
    g.ui.dialogue(pages('me',[q.say]),null,()=>this.advance(id));
  }
  objective(id=this.s.tracked) {
    if (!id) return null;
    if (id==='granny') return this.s.flags.granny ? null : { npc:'granny', text:'带四株草药给阿婆', type:'herbs', n:SIDE_RULE.granny };
    return this.step(id);
  }
  destination(step) {
    return step.map || ({doctor:'valley',duan:'valley',monk:'temple',abbot:'temple',taoist:'wudang'}[step.npc] || 'town');
  }
  target() {
    const g=this.g, step=this.objective();
    if (!step || this.blocked) return null;
    const map=this.destination(step);
    if (map!==g.map.id) return g.map.exits.find(e=>e.to===g.route(g.map.id,map));
    if (step.type==='place') return step;
    if (step.type==='kill') {
      const p=g.player;
      let nearest=null,range=Infinity;
      for(const f of g.foes) {
        if(f.dead || f.kind!==step.kind || f.minion || f.ambush || f.duel) continue;
        const d=Math.hypot(f.x-p.x,f.z-p.z);
        if(d<range) {range=d;nearest=f;}
      }
      return nearest;
    }
    return g.npcs.find(n=>n.talk===step.npc);
  }
  detail(id=this.s.tracked) {
    const step=this.objective(id);
    if (!step) return '';
    const count = step.type === 'herbs'
      ? (step.need ? Object.entries(step.need).filter(([k, n]) => herbOf(this.s, k) >= n).length : this.s.herbs)
      : (this.s.side[id]?.count ?? 0);
    const map=this.destination(step), where=ATLAS[map][2];
    const route=map!==this.g.map.id && !step.text.includes(where) ? where+' · ' : '';
    return route+step.text+(step.n?'（'+count+'/'+step.n+'）':'');
  }
}
