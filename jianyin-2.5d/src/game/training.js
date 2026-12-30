import { NINTH, perfect } from '../data/ninth.js';
import { INNER, SKILLS, ULT_RULE, RESO } from '../data/arts.js';
import { capOf, manualArt, rankPrice, studyPrice } from '../data/training.js';
import { ORES, HERBS } from '../data/materials.js';
import { oreOf, herbOf } from './materials.js';

const scroll=id=>'manual_'+id;
export const ultimateKnown=s=>!!(s?.flags?.studiedUlt && (s.cycle || s.main>=ULT_RULE.main));
export function waiting(s,id) {
  if (!id) return false;
  if (id==='ult') return !s.flags.studiedUlt && !!(s.cycle || s.main>=ULT_RULE.main);
  return !!s.flags[scroll(id)] && !s.skills[id] && !s.inners[id];
}

export function receiveManual(g,id) {
  if (!manualArt(id)) return false;
  const s=g.save;
  if (waiting(s,id)) return true;
  s.flags[scroll(id)]=true;
  g.audio.play('page');
  const name=(INNER[id]||SKILLS[id]).name;
  const partners=INNER[id]?Object.keys(RESO).filter(k=>k.startsWith(id+'+')).map(k=>SKILLS[k.split('+')[1]].name):[];
  g.ui.scroll('获得秘籍',name,id,'已解锁研习，尚未学会。'+(partners.length?'可搭配'+partners.join('、')+'。':''),
    '按 '+g.controls.name('arts')+' 打开武学，选中秘籍研习');
  return true;
}

// 所需与实扣使用同一份清单。突破要指定的真药材，不能拿炼药用的替补重复抵扣。
function bill(g,price) {
  const s=g.save;
  const goods=Object.entries(price.items).map(([id,n])=>{
    const ore=Object.hasOwn(ORES,id);
    return {id,n,ore,name:(ore?ORES:HERBS)[id].name,have:ore?oreOf(s,id):herbOf(s,id)};
  });
  const blocked=!!(g.arena || g.escort || g.rematch || g.quests.duel || g.moving || g.cine || g.player.hp<=0);
  const herbs=goods.reduce((n,item)=>n+(item.ore?0:item.n),0);
  return {...price,goods,blocked,ready:!blocked && s.lv>=price.need && s.sp>=price.cost &&
    s.silver>=price.silver && s.herbs>=herbs && goods.every(q=>q.have>=q.n)};
}

export function training(g,kind,id) {
  const inner=kind==='inner', s=g.save;
  const levels=inner?s.inners:s.skills;
  const valid=(inner||kind==='skill') && Object.hasOwn(inner?INNER:SKILLS,id);
  const level=valid?levels[id]||0:0, cap=capOf(id), max=level>=cap;
  const info={levels,level,cap,max};
  if (!level || max) return {...info,ready:false,cost:0,need:0,silver:0,goods:[]};
  return {...info,...bill(g,rankPrice(kind,id,level+1))};
}

export function studyOffer(g,id) {
  if (!waiting(g.save,id) || (id!=='ult' && !manualArt(id))) return null;
  return bill(g,studyPrice(id));
}

function pay(s,plan) {
  s.sp-=plan.cost;
  s.silver-=plan.silver;
  for(const {id,n,ore} of plan.goods) {
    if(ore) s.ore[id]-=n;
    else {s.herb[id]-=n;s.herbs-=n;}
  }
}

function finish(g,label) {
  g.calc();
  g.audio.play('learn');
  g.persist(true);
  g.toast(label,'gold');
  return true;
}

export function improve(g,kind,id,expected) {
  const plan=training(g,kind,id);
  if (!plan.ready || (expected!==undefined && expected!==plan.level)) return false;
  pay(g.save,plan);
  plan.levels[id]=plan.level+1;
  const extra=perfect(id,plan.level+1)?' · '+NINTH[id].name:'';
  return finish(g,(INNER[id]||SKILLS[id]).name+' · '+(plan.level+1)+' 层'+extra);
}

export function studyManual(g,id) {
  const plan=studyOffer(g,id);
  if (!plan?.ready) return false;
  const s=g.save;
  pay(s,plan);
  if (id==='ult') {
    s.flags.studiedUlt=true;
    g.player.rage=0;
  } else {
    (INNER[id]?s.inners:s.skills)[id]=1;
    delete s.flags[scroll(id)];
  }
  return finish(g,'习得'+plan.name+(id==='ult'?'，蓄满怒气后施展':INNER[id]?'，可在武学中运转':'，可放入招式栏'));
}
