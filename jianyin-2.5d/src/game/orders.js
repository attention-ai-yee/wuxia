import { ORDER_MATS, materialReward } from '../data/training.js';
import { TRAITS, ORDERS as R, ELITE } from '../data/contracts.js';
import { ATLAS, MAP_IDS, makeMap } from '../data/maps.js';
import { DANGER } from '../data/story.js';
import { foeLevel } from '../data/rules.js';
import { FOES } from '../data/foes.js';
import { promote } from './elites.js';

const choose=list=>list[Math.floor(Math.random()*list.length)];
export function offers(s,unlock) {
  const maps=MAP_IDS.filter(id=>id!=='town' && s.main>=unlock[id] && DANGER[id]<=s.lv+2);
  if (!maps.length) return [];
  return ['hunt','rush','limit'].map(type=>{
    const map=choose(maps), data=makeMap(map), lv=foeLevel(data.lv,s.cycle);
    const b={map,type,k:0, silver:R.base+lv*R.pay, xp:36+lv*R.xp};
    if(type==='hunt') {
      b.kind=choose(data.spawns)[0];
      b.trait=choose(Object.keys(TRAITS));
      b.name=choose(R.names);
      b.n=1;
    } else if(type==='rush') {
      b.n=R.rush;
      b.left=R.time;
    } else {
      b.n=R.limit;
      b.limit=choose(Object.keys(R.condition));
    }
    return b;
  });
}

export function describe(b) {
  const where=ATLAS[b.map][2];
  if(b.type==='hunt') return where+' · 缉拿'+TRAITS[b.trait].name+' · '+b.name;
  if(b.type==='rush') return where+' · '+Math.ceil(b.left)+' 息内清剿 '+b.n+' 人';
  if(b.type==='limit') return where+' · '+R.condition[b.limit]+'，击败 '+b.n+' 人';
  return '在'+where+'击败 '+b.n+' 名'+FOES[b.kind].name;
}

export function enterOrder(g) {
  if (!g.foes.length || g.map.safe) return;
  const b=g.save.bounty;
  const group=g.foes.filter(f=>!f.boss && !f.minion && !f.ambush);
  if(!group.length) return;
  const wanted=b?.map===g.map.id && b.type==='hunt' && b.k<b.n && !b.failed;
  if(wanted) {
    const target=group.find(f=>f.kind===b.kind);
    if(target) {
      promote(target,b.trait,b.name);
      target.wanted=true;
      g.toast(target.name+'在此地出没','gold');
    }
  } else {
    // 地图自己的随机数不改变出招、会心和掉落的顺序。
    g.visit=(g.visit || 0)+1;
    const chance=(g.map.r()+g.visit*.618033989)%1;
    if(chance<ELITE.chance) {
      const candidates=group.filter(f=>f.maxHp>=group.reduce((m,e)=>Math.max(m,e.maxHp),0)*.75);
      const roll=list=>list[Math.floor(g.map.r()*list.length)];
      promote(roll(candidates),roll(Object.keys(TRAITS)));
    }
  }
}

function active(g) {
  const b=g.save.bounty;
  if (!b || b.map!==g.map.id || b.failed || b.k>=b.n || g.escort || g.rematch || g.arena || g.quests.duel || g.moving) return;
  return b;
}

export function breakOrder(g,reason) {
  const b=active(g);
  if (!b || !(reason==='time' ? b.type==='rush' : b.limit===reason)) return;
  b.failed=true;
  g.toast('悬赏失手，可回青溪镇向官差重揭');
  g.audio.play('deny');
  g.persist(true);
}

export function countOrder(g,f) {
  const b=active(g);
  if(!b || f.boss || f.minion || f.ambush || f.duel) return;
  if(b.type==='hunt' && (!f.wanted || f.epithet!==b.name || f.elite!==b.trait)) return;
  if(b.kind && b.kind!==f.kind) return;
  if(++b.k===b.n) {
    g.toast('悬赏完成，回青溪镇找官差领赏','gold');
    g.persist(true);
  }
}

export function timer(g,dt) {
  const b=active(g);
  if(b?.type!=='rush' || g.cine || g.player.hp<=0) return;
  b.left=Math.max(0,b.left-dt);
  if(!b.left) breakOrder(g,'time');
}

function extraPay(map) {
  const reward=materialReward(ORDER_MATS[map]);
  return reward?'，'+reward:'';
}

export function board(g) {
  const b=g.save.bounty;
  const line=s=>[{say:s}];
  const leave=['告辞',null];
  if(!b) return g.save.main>3 ? {
    pages:line('榜上三桩差事，挑一桩走吧。限时榜进了地界才计时。'),
    choices:[...g.bountyOffers().map(o=>[describe(o)+'，赏银 '+o.silver+' 两'+extraPay(o.map),()=>{
      g.save.bounty={...o}; g.persist(true); g.toast('已揭榜 · '+describe(o));
    }]),leave],
  }:{pages:line('等你在听竹林有了名声，再来揭榜。'),choices:[leave]};
  const choices=[];
  if(b.failed) choices.push(['重新揭榜',()=>{
    b.failed=false; b.k=0;
    if (b.type==='rush') b.left=R.time;
    g.persist(true); g.toast('已重新揭榜');
  }]);
  else if(b.k>=b.n) choices.push(['领赏'+extraPay(b.map),()=>g.claimBounty()]);
  choices.push(['撕掉这张榜',()=>{g.save.bounty=null;g.offers=null;g.persist(true);}],leave);
  return {pages:line((b.failed?'此番失手。':b.k>=b.n?'差事已成，来领赏吧。':'悬赏未销。')+describe(b)+'（'+b.k+'/'+b.n+'）'),choices};
}
