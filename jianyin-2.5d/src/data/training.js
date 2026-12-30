import { HERBS, ORES } from './materials.js';
import { INNER, SKILLS, SKILL_MAX, INNER_OPEN } from './arts.js';

// 解锁只给功谱。层数逐门修炼，不能借别派的层数。
export const ART_CAPS = {
  chunyang:5, zixia:7, yijin:7, jiuyin:9, taijixin:9, beiming:9,
  podao:7, jingang:7, xuefeng:7, chuanyun:7, shihou:7, qishang:7, huagu:7,
  taiji:9, dugu:9, liumai:9, xianglong:9,
};
export const capOf = id => ART_CAPS[id] ?? SKILL_MAX;
export const manualArt = id => capOf(id)>SKILL_MAX || ['lingbo','jinzhong','douzhuan'].includes(id);
export const RANKS = [...INNER_OPEN,21,24,28,32];
export const NUM = '一二三四五六七八九';
export const ULT_STUDY = { id:'ult', name:'绝技总诀', need:16, cost:3, silver:900, items:{tuangang:2,fuling:2} };

// 同一阶段可以靠几趟护镖凑钱。后期还要炼钢、采雪莲，不能只拿修为连点。
const fees=[0,0,0,120,320,680,1200,2100,3400,5200];
const ingredients={
  inner:[{}, {}, {}, {sanqi:2}, {xuduan:3}, {fuling:4,huangjing:2},
    {huangjing:5,gusuibu:4}, {huangjing:8,fuling:6}, {huangjing:8,xuelian:1}, {huangjing:12,xuelian:3}],
  weapon:[{}, {}, {}, {shutie:2}, {tuangang:2}, {tuangang:4,niupi:3},
    {tuangang:6,bintie:1}, {tuangang:8,bintie:3}, {bintie:5,cansi:3}, {bintie:8,cansi:6}],
  body:[{}, {}, {}, {gancao:2}, {sanqi:3}, {xuduan:4,niupi:3},
    {gusuibu:6,shengqi:3}, {huangjing:6,cansi:3}, {huangjing:8,cansi:5}, {xuelian:2,cansi:8}],
};

export function rankPrice(kind,id,level) {
  const family=kind==='inner'?'inner':SKILLS[id]?.need?'weapon':'body';
  const need=level===2 && kind==='skill' ? 1 : RANKS[level-1];
  return {need,cost:level-1,silver:fees[level],items:ingredients[family][level]};
}

export function studyPrice(id) {
  if(id==='ult')return ULT_STUDY;
  const advanced=capOf(id)===9;
  return {name:(INNER[id]||SKILLS[id]).name, need:advanced?12:8, cost:advanced?2:1,
    silver:advanced?360:180, items:INNER[id]?{fuling:2}:SKILLS[id].need?{shutie:2}:{sanqi:2}};
}

export const SUPPLY = {
  sanqi:'听竹林、回春谷或药铺', gancao:'青溪镇、听竹林或药铺',
  xuduan:'听竹林、回春谷或药铺', gusuibu:'回春谷、少室山或药铺',
  fuling:'少室山、武当云台或药铺', huangjing:'武当云台或药铺',
  xuelian:'寒山采药、雪岭悬赏或「九阴残卷」',
  shutie:'听竹林或铁匠铺', niupi:'回春谷或铁匠铺',
  tuangang:'铁匠铺用生铁、熟铁各一份炼制', bintie:'寒山雪岭或铁匠铺',
  shengqi:'少室山或铁匠铺', cansi:'武当云台或铁匠铺',
};

// 每条支线只结算一次。老行迹做完的委托不再补发，所有材料也能在野外或店铺取得。
export const STUDY_REWARDS = {
  blade:{ore:{tuangang:2}}, dregs:{herb:{fuling:3,sanqi:3}},
  ironshoulder:{herb:{gancao:3,sanqi:3}}, hunter:{ore:{shutie:3}},
  spring:{herb:{xuduan:4,gusuibu:3}}, steps:{herb:{huangjing:3,fuling:3}},
  bloodsaber:{ore:{tuangang:4,bintie:1}}, purple:{herb:{huangjing:5,fuling:4}},
  ninefold:{herb:{xuelian:2,huangjing:5}}, taijisword:{ore:{tuangang:4,bintie:2}},
  dragonpalm:{herb:{gusuibu:5},ore:{cansi:3}}, sixveins:{herb:{xuelian:1},ore:{cansi:3}},
  questions:{ore:{shengqi:4}}, master:{herb:{xuelian:2},ore:{bintie:3}},
};

export const ORDER_MATS={
  fort:{ore:{tuangang:1}}, temple:{herb:{fuling:2}},
  wudang:{herb:{huangjing:2},ore:{cansi:1}}, snow:{herb:{xuelian:1},ore:{bintie:1}},
};
export function materialReward(reward) {
  if (!reward) return '';
  return Object.entries({...reward.ore,...reward.herb})
    .map(([id,n])=>(ORES[id]||HERBS[id]).name+'×'+n).join('、');
}

export const TRAINING_XP={ first:5, crowd:.72, oldFoe:.35 };
