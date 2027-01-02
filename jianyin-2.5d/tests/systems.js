import { finaleCases } from './case-finale.js';
import { ninthCases, swordWardCases } from './case-ninth.js';
import { trainingMenu, handInMenu } from './case-training-menu.js';
import { saberBalance, guardCases } from './case-counterplay.js';
import { trainingCases } from './case-training.js';
import { townLife } from './case-town-life.js';
import { favor } from './case-favor.js';
import { realmBalance, realmEvents, realmPanel } from './case-realm.js';
import { pursuit } from './case-pursuit.js';
import { roads } from './case-roads.js';
// 两种环境共用检查与存档样本。每项返回问题列表，空列表即通过。
const full = (over = {}) => ({ v: 6, road:{time:0,started:false,next:0,serial:0,cart:null,power:[48,54,50],news:[],rescued:0,lost:0,passed:0,camps:{}}, hearts: { own: {}, on: {}, art: {} }, arenaRecords: {}, name: '沈行舟', lv: 12, xp: 0, sp: 9, silver: 5000, pill: 9, herbs: 6, herb: {}, ore: { shengtie: 9, shutie: 9, tuangang: 9, bintie: 9, niupi: 9, shengqi: 9, cansi: 9 }, skills: Object.fromEntries(['luohan', 'jingang', 'taiji', 'liumai', 'xianglong', 'dugu', 'podao', 'xuefeng', 'huayu', 'yiyang', 'lingbo', 'jinzhong', 'saotang', 'dianxue', 'chaoshui', 'feihuang', 'tieshan', 'qinna', 'lianzhu', 'chuanyun', 'douzhuan', 'qishang', 'jili', 'shihou', 'huagu'].map(k => [k, 2])), inners: { chunyang: 1, yijin: 1, zixia: 1, jiuyin: 1, taijixin: 1, beiming: 1 }, inner: 'yijin', slots: ['luohan', 'jingang', 'taiji', 'liumai', 'xianglong'], weapons: { fist: 0, iron: 2, wild: 1, hunt: 1 }, weapon: 'iron', armed: true, jades: ['jade_wind'], jade: null, main: 17, mainN: 0, flags: {studiedUlt:true}, side: {}, meds: {}, gear: { n: 0, bag: [], on: {} }, secondary: null, tracked: null, escorts: 0, bounty: null, map: 'town', at: null, seen: ['town'], arenaBest: 0, best: {}, cycle: 0, book: {}, guide: null, time: 0, enc: null, fish: null, deeds: null, ...over });
const hold = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 4000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) return false; await hold(30); } return true; };

import { resonance } from './case-resonance.js';
import { trialCases } from './case-challenge.js';
import { reviewCases } from './case-review.js';
import { oldFights } from './case-reprise.js';
import { jointCases, jointMenu } from './case-joint.js';
import { heartRoad } from './case-heart-road.js';
import { bow } from './case-bow.js';
import { reach } from './case-reach.js';
import { sites, still } from './case-sites.js';
import { visibility } from './case-visibility.js';
import { occlusion } from './case-occlusion.js';
import { labelCases } from './case-labels.js';
import { growthCases, growthMenu, markCases, trainingPanel } from './case-growth.js';
import { readyCases } from './case-ready.js';
import { schools, schoolMenu, power } from './case-schools.js';
import { post } from './case-post.js';
import { escort } from './case-escort.js';
import { side } from './case-side.js';
import { arts, artPower, sets, panel } from './case-arts.js';
import { hard } from './case-hard.js';
import { pressureTests } from './case-pressure.js';
import { barMouse, guardStance } from './case-hotbar.js';
import { profileCheck } from './case-profile.js';
import { recovery } from './case-recovery.js';
import { starters } from './case-starters.js';
import { starterRoutes, routePower } from './case-routes.js';
import { combos, styles, closing, comboMenu } from './case-combos.js';
import { detour, terrain } from './case-maps.js';
import { hudCheck } from './case-hud.js';
import { medicine } from './case-medicine.js';
import { elites } from './case-elites.js';
import { contracts } from './case-contracts.js';
import { bindings } from './case-bindings.js';
import { lessons, rebirth } from './case-lessons.js';
import { notebook } from './case-notebook.js';
import { guide } from './case-guide.js';
import { lootCases } from './case-loot.js';
import { gear, heals, roam, strides } from './case-gear.js';
import { solid, steady, story } from './case-story.js';
import { townDaily } from './case-town.js';
import { foePair } from './case-pair.js';
import { encounters } from './case-encounters.js';
import { fishing } from './case-fishing.js';
import { deeds } from './case-deeds.js';
import { heartLore } from './case-lore.js';
import { blend } from './case-blend.js';
import { motion } from './case-motion.js';
import { posture } from './case-posture.js';
import { footwork } from './case-footwork.js';
import { directions } from './case-directions.js';
import { zonesAndAggro } from './case-zones.js';
import { scenery } from './case-scenery.js';
import { stroke } from './case-stroke.js';
import { soundChoice } from './case-sound-choice.js';
import { impact } from './case-impact.js';
import { aim } from './case-aim.js';
import { flashed } from './case-flash.js';
import { newArts } from './case-new-arts.js';
import { mobWit } from './case-mob-wit.js';
import { duels } from './case-challenge-boss.js';
import { numbers, trace } from './case-numbers.js';
import { weatherCheck } from './case-weather.js';

export function context(J) {
  const steps = (n, cb) => { for (let i = 0; i < n; i++) { cb?.(i); J().game.update(1 / 60); } };
  function begin(save, slot = 3) { const { game, ui } = J(); ui.close(); ui.dlg?.remove(); ui.dlg = null; ui.tEl?.remove(); ui.tEl = null; ui.title = false; game.start(save, slot); game.cine = false; game.scenes.off = true; }
  const nearest = () => { const g = J().game; let b, d = 1e9; for (const f of g.foes) { const e = Math.hypot(f.x - g.player.x, f.z - g.player.z); if (!f.dead && e < d) { d = e; b = f; } } return b; };
  return { J, begin, nearest, steps, full };
}

export function createTests(J) {
  return cases(context(J));
}

export function combatTrace(J) {
  return trace(context(J));
}

const cases = ({ J, begin, nearest, steps }) => ({
  研习与突破界面: () => trainingMenu({J,begin,full}),
  交付金色感叹号: () => handInMenu({J,begin,full}),
  赤沙刀实战: () => saberBalance({J,begin,full}),
  九层变化: () => ninthCases({J,begin,full}),
  云台剑罡: () => swordWardCases({J,begin,full,steps}),
  寒山决战: () => finaleCases({J,begin,full,steps}),
  拆解守势: () => guardCases({J,begin,full}),
  秘籍研习: () => trainingCases({J,begin,full}),
  新武学: () => newArts({ J, begin, full }),
  小兵应对: () => mobWit({ J, begin, full, steps }),
  看招与乱打: () => duels({ J, begin, full }),
  伤害与冷却() { return numbers({ J, begin, full, steps }); },
  战斗对照(expected) {
    const actual = combatTrace(J);
    const index = actual.findIndex((sample, i) => JSON.stringify(sample) !== JSON.stringify(expected?.[i]));
    return index < 0 ? [] : ['第 ' + (index + 1) + ' 次抽样不一致。Node ' +
      JSON.stringify(expected?.[index]) + '，浏览器 ' + JSON.stringify(actual[index])];
  },
  async 鸟雀() {
    const { wildCase } = await import('./wildlife.mjs');
    return wildCase({ J, begin, full });
  },
  争营推演() { return realmBalance({J,full}); },
  江湖事件() { return realmEvents({J,begin,full,steps}); },
  江湖风声() { return realmPanel({J,begin,full}); },
  势力人情() { return favor({J,begin,full}); },
  商路追赃() { return pursuit({J,begin,full}); },
  商路风闻() { return roads({J,begin,full}); },
  走路平稳() { return steady({ J }); },
  转身不变薄() { return solid({ J, begin, full }); },
  动作流畅() { return motion({ J, begin, full, steps }); },
  纵向跑姿() { return posture({ J, begin, full, steps }); },
  async 主角动作() {
    const { heroMotion } = await import('./hero-motion.mjs');
    return heroMotion({ J, begin, full });
  },
  async 敌人动作() {
    const { foeMotion } = await import('./foe-motion.mjs');
    return foeMotion({ J, begin, full });
  },
  async 人物中轴() {
    const { actorAxis } = await import('./actor-axis.mjs');
    return actorAxis({ J, begin, full });
  },
  剧情() { return story({ J, begin, full }); },
  护具() { return gear({ J, begin, full }); },
  掉落() { return lootCases({ J, begin, full, steps }); },
  疗伤药() { return heals({ J, begin, full, steps }); },
  自由行走() { return roam({ J, begin, full, steps }); },
  上下走步态() { return strides({ J }); },
  引导() { return guide({ J, begin, full, steps, until }); },
  见闻录() { return notebook({ J, begin, full, steps, until }); },
  心得() { return lessons({J, begin, full, steps}); },
  再入江湖() { return rebirth({J, begin, full, steps, until}); },
  键位() { return bindings({ J, begin, full, steps, until }); },
  悬赏条件() { return contracts({ J, begin, full, steps, until }); },
  精英() { return elites({ J, begin, full, steps, until }); },
  炼药() { return medicine({ J, begin, full, steps, until }); },
  脱战与追击() {
    const bad = [], { game: g } = J();
    for (const [map, main, kind] of [['fort', 9, '首领'], ['grove', 4, '首领'], ['fort', 9, '小兵']]) {
      begin(full({ map, main })); const p = g.player, f = g.foes.find(q => !!q.boss === (kind === '首领') && !q.keep), nm = `${map} ${f.name}`; g.foes = [f];
      // 把它引到离老家很远的地方，仍要正常打，不能站着反复开场
      g.place(f, f.hx0 > 0 ? f.hx0 - 30 : f.hx0 + 30, f.hz0); g.place(p, f.x + 5, f.z); let wakes = 0, acts = 0, on = f.aggro;
      steps(900, () => { p.hp = g.stats.maxHp; if (f.aggro && !on) wakes++; on = f.aggro; if (f.act) acts++; });
      if (wakes > 1) bad.push(`${nm} 十五秒里反复发觉 ${wakes} 次`); if (acts < 60) bad.push(`${nm} 离家远了就不出手`);
      if (kind !== '首领') continue;
      // 主角走远后，首领要回到原处
      f.act = null; f.kx = f.kz = 0; const far = [...g.map.exits].sort((a, b) => Math.hypot(b.x - f.x, b.z - f.z) - Math.hypot(a.x - f.x, a.z - f.z))[0]; steps(1500, () => { g.place(p, far.x, far.z); p.hp = g.stats.maxHp; g.near = null; });
      if (f.aggro || Math.hypot(f.x - f.hx0, f.z - f.hz0) > 3) bad.push(`${nm} 跟丢后没有回到原处`);
    }
    return bad;
  },
  界面显示() { return hudCheck({ J, begin, full }); },
  支线() { return side({ J, begin, full, steps }); },
  任务簿交互() { return side({ J, begin, full, steps }, true); },
  武学威力() { return artPower({ J, begin, full, steps }); },
  论剑选派() { return schoolMenu({ J, begin, full, steps }); },
  接招装配() { return comboMenu({ J, begin, full }); },
  入门连段() { return starterRoutes({ J, begin, full, steps }); },
  接招对比() { return routePower({ J, begin, full }); },
  武学获取() { return arts({ J, begin, full, steps }); },
  武学窗口() { return panel({ J, begin, full }); },
  套路() { return sets({ J, begin, full, steps }); },
  开局成长() { return growthCases({ J, begin, full, steps }); },
  成长界面() { return growthMenu({ J, begin, full, steps, until }); },
  内功标记() { return markCases({ J, begin, full }); },
  武学窗口缩放() { return trainingPanel({ J, begin, full }); },
  野地() { return sites({ J, begin, full, steps }); },
  物件不闪() { return still({ J, begin, full }); },
  视野裁剪() { return visibility({ J, begin, full }); },
  前景遮挡() { return occlusion({ J, begin, full, steps }); },
  地势() { return terrain({ J }); },
  async 立体街段() {
    const { districts } = await import('./districts.mjs');
    return districts({ J, begin, full });
  },
  async 西市布景() {
    const { market } = await import('./market.mjs');
    return market({ J, begin, full, steps });
  },
  青溪百态() { return townLife({J,begin,full}); },
  镇上日常() { return townDaily({ J, begin, full, steps }); },
  舆图指路() { return directions({ J, begin, full }); },
  片区与仇恨() { return zonesAndAggro({ J, begin, full, steps }); },
  战斗特效() { return impact({ J, begin, full, steps }); },
  战斗收势() { return stroke({ J, begin, full, steps }); },
  切换目标按键() { return aim({ J, begin, full, steps }, true); },
  合招回查() { return jointMenu({ J, begin, full }); },
  瞄准() { return aim({ J, begin, full, steps }); },
  奇遇() { return encounters({ J, begin, full, steps }); },
  钓鱼() { return fishing({ J, begin, full, steps }); },
  阅历() { return deeds({ J, begin, full, steps }); },
  心诀文字() { return heartLore({ J }); },
  敌人配合() { return foePair({ J, begin, full, steps }); },
  人物与版本() { return profileCheck({ J, begin, full }); },
  普攻收招() { return recovery({ J, begin, full, steps }); },
  入门拳脚() { return starters({ J, begin, steps, until }); },
  破绽搭配() { return combos({ J, begin, full, steps }); },
  弓() { return bow({ J, begin, full, steps }); },
  兵器距离() { return reach({ J, begin, full, steps }); },
  难度() { return hard({ J, begin, full }); },
  首领攻势() { return pressureTests({ J, begin, full, steps }); },
  收尾键() { return closing({ J, begin, full, steps }); },
  战斗文字() { return labelCases({ J, begin, full }); },
  出招提示() { return readyCases({ J, begin, full, steps }); },
  格挡架势() { return guardStance({ J, begin, full, steps }); },
  技能栏鼠标() { return barMouse({ J, begin, full, steps }); },
  两种打法() { return styles({ J, begin, full }); },
  绕路() { return detour({ J, begin, full, steps }); },
  共鸣() { return resonance({ J, begin, full, steps, until }); },
  // 从入口真实行走能否到达每个人物、出口、草药、木匣、首领
  旧行迹落脚() {
    const g=J().game,bad=[];
    for(const [map,at] of [['temple',[-25,-35]],['temple',[38,-35]],['grove',[6,-32]],['wudang',[64,40]],['wudang',[99,14]],['wudang',[131,14]]]) {
      begin(full({ map, at, main:17, lv:22, silver:1234, flags:{legacyMark:true} }));
      const p=g.player;
      if(g.map.id!==map||!g.walkable(p.x,p.z)||g.save.lv!==22||g.save.silver!==1234||!g.save.flags.legacyMark)
        bad.push(map+' 旧行迹不能安全落脚或进度变化 '+at.join(','));
      if(map==='temple'||map==='grove') {
        if(Math.hypot(p.x-at[0],p.z-at[1])<.1) bad.push(map+' 失效旧位置未调整');
      }
      // 真实移动网格，至少能到达一个原地界的可用道路节点或固定人物。
      const goals=[...g.map.exits,...g.map.npcs.filter(n=>n.id!=='walker')], seen=new Set(), q=[[p.x,p.z]];let found=false;
      while(q.length&&!found) {
        const [x,z]=q.pop(),k=Math.round(x)+','+Math.round(z);if(seen.has(k))continue;seen.add(k);
        if(goals.some(n=>Math.hypot(n.x-x,n.z-z)<2)){found=true;break;}
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const actor={x,z,rad:p.rad};g.move(actor,dx,dz);if(Math.hypot(actor.x-x-dx,actor.z-z-dz)<.3)q.push([actor.x,actor.z]);}
      }
      if(!found) bad.push(map+' 旧行迹落脚点仍不通路');
    }
    begin(full({map:'town',at:[-15,2.5],main:3}));
    if(Math.hypot(g.player.x+15,g.player.z-2.5)>.1) bad.push('仍然有效的存档位置被改动');
    return bad;
  },
  入口缓冲() {
    const { game: g, makeMap, POST, STORY } = J(), bad = [];
    const ids = Object.keys(POST.at), maps = ids.map(makeMap);
    for (const m of maps) {
      const main = Math.max(0, STORY.MAIN.findIndex(q => q.type === 'boss' && q.map === m.id));
      const [x,z] = POST.at[m.id];
      const points = [m.start || m.exits[0].at0 || [m.exits[0].x,m.exits[0].z],
        ...maps.flatMap(o => o.exits.filter(e=>e.to===m.id).map(e=>e.at)), [x+.4,z+1.6]];
      for (const at of points) {
        begin(full({ map:m.id, main, at, lv:20 }));
        const p=g.player, hp=p.hp, label=m.id+' '+at.join(',');
        if (Math.hypot(p.x-at[0],p.z-at[1])>3) bad.push(label+' 落点偏移');
        const enemies=()=>g.foes.filter(f=>!f.dead&&!f.dummy);
        if (enemies().some(f=>Math.hypot(f.x-p.x,f.z-p.z)<12))
          bad.push(label+' 入口十二米内有敌人');
        let danger=false;
        steps(480,()=>{ if(p.hp<hp || enemies().some(f=>f.aggro)) danger=true; });
        if (danger || p.hp<hp || enemies().some(f=>f.aggro)) bad.push(label+' 原地八秒仍自动交战');
      }
    }
    return bad;
  },
  山地连通() {
    const g=J().game,bad=[];
    for (const [id, main, minArea, landmarks] of [
      ['wudang',13,11000,[[-14,24],[-11,-13],[16,-5],[42,5],[68,0],[98,26],[132,26],[131,50]]],
      ['temple',11,17000,[[0,28],[0,4],[-48,-10],[-70,22],[-96,67],[-12,74]]],
    ]) {
      begin(full({ map:id, main }));
      const m=g.map,p=g.player,key=(x,z)=>x+','+z;
      // 不把悬桥算作陆地。每个网格仍用游戏的碰撞与移动判定。
      const solid=(x,z)=>m.height(x,z)>=-.7 && !m.decks.some(k=>Math.abs(x-k.c[0])<(k.axis==='x'?k.len:k.wid)/2 && Math.abs(z-k.c[1])<(k.axis==='z'?k.len:k.wid)/2) && g.walkable(x,z);
      const start=[Math.round(p.x),Math.round(p.z)],seen=new Set([key(...start)]),q=[start];
      while(q.length) {
        const [x,z]=q.pop();
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const a=x+dx,b=z+dz,k=key(a,b);
          if(seen.has(k)||!solid(a,b)) continue;
          const [px,pz]=g.tryPos({rad:.4},a,b);
          if(Math.hypot(px-a,pz-b)>.15) continue;
          const actor={x,z,rad:.4};g.move(actor,dx,dz);
          if(Math.hypot(actor.x-a,actor.z-b)>.2) continue;
          seen.add(k);q.push([a,b]);
        }
      }
      if(seen.size<minArea) bad.push(id+' 不过桥可连续走过的山地太少 '+seen.size);
      for(const [x,z] of landmarks) {
        const near=[-1,0,1].some(dx=>[-1,0,1].some(dz=>seen.has(key(x+dx,z+dz))));
        if(!near) bad.push(id+' 山路不连贯 '+x+','+z);
      }
    }
    return bad;
  },
  地图可达() {
    const bad = [], g = J().game;
    for (const [id, main] of [['town', 0], ['grove', 4], ['valley', 7], ['fort', 9], ['temple', 11], ['wudang', 13], ['snow', 15]]) {
      begin(full({ map: id, main })); const p = g.player, S = .5, key = (x, z) => Math.round(x / S) + ',' + Math.round(z / S), seen = new Set([key(p.x, p.z)]), q = [[p.x, p.z]], a = { rad: .4 };
      while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const k = key(x + dx, z + dz); if (seen.has(k)) continue; a.x = x; a.z = z; g.move(a, dx, dz); if (Math.hypot(a.x - x - dx, a.z - z - dz) > .3) continue; seen.add(k); q.push([a.x, a.z]); } }
      const ok = (o, r = 2) => { for (let x = -r; x <= r; x += S) for (let z = -r; z <= r; z += S) if (seen.has(key(o.x + x, o.z + z))) return true; };
      for (const [map,x,z,title] of J().TRACES) if (map===id && (!g.walkable(x,z) || !ok({x,z},1))) bad.push(id+' 旧迹 '+title);
      for (const n of g.map.rests) if (!ok(n, 1)) bad.push(id+' 歇脚 '+n.name);
      if (id === 'wudang') {
        // 整片空地须真的能走：测横纵多条线，不把石桥和临崖轻功算进去。
        for (const [x, z, dx, dz] of [[-22,19,18,0],[-22,24,18,0],[-22,29,18,0],[-20,19,0,10],[-13,19,0,10],[-6,19,0,10]]) {
          const actor = { x, z, rad: .4 };
          if (!g.walkable(x,z) || !ok(actor, .5)) { bad.push('武当演武坪起点不可达 '+x+','+z); continue; }
          g.move(actor, dx, dz);
          if (Math.hypot(actor.x-x-dx, actor.z-z-dz)>.2) bad.push('武当演武坪不能连续走位 '+x+','+z);
        }
      }
      const road = J().SIDE['road_' + id];
      if (!road || !g.npcs.some(n => n.talk === road.npc)) bad.push(id+' 缺少引路人');
      for (const st of road?.steps || []) {
        if (st.map !== id) bad.push(id+' 支线指错图 '+st.text);
        if (st.type === 'place' && (!g.walkable(st.x, st.z) || !ok(st, 1))) bad.push(id+' 支线 '+st.title);
        if (st.type === 'kill' && g.foes.filter(f => f.kind === st.kind).length < st.n) bad.push(id+' 缺少任务敌人 '+st.kind);
      }
      for (const n of g.npcs) if (n.talk && !ok(n)) bad.push(`${id} 人物 ${n.name}`);
      for (const n of g.map.exits) if (!ok(n)) bad.push(`${id} 出口 ${n.to}`);
      for (const n of g.herbs) if (!ok(n)) bad.push(`${id} 草药 ${n.x},${n.z}`);
      for (const n of g.chests) if (!ok(n)) bad.push(`${id} 木匣 ${n.id}`);
      for (const n of g.foes) if (!ok(n)) bad.push(`${id} 敌人 ${n.name} ${n.x.toFixed(0)},${n.z.toFixed(0)}`);
    }
    return bad;
  },
  武学内功兵器组合() {
    const bad = [], g = J().game; begin(full({ map: 'grove', main: 4 })); const s = g.save, f = g.foes[0]; g.foes = [f];
    for (const id of Object.keys(J().SKILLS)) s.skills[id] ??= 2;
    // 斗转星移没人出手就不伤人，奉还的伤害由「新武学」检查
    for (const inner of Object.keys(s.inners)) for (const id of Object.keys(s.skills)) {
      s.inner = inner; s.slots[0] = id; g.calc(); const p = g.player; g.zones = []; g.shots = []; g.queue = []; g.place(f, f.hx0, f.hz0); g.place(p, f.x - 2, f.z); f.hp = f.maxHp = 1e6; f.dead = false; f.kx = f.kz = f.stun = f.frozen = 0; f.aggro = false; f.act = null; p.act = null; p.hurt = 0; p.hp = g.stats.maxHp; p.qi = 999; p.cds = {}; p.dashT = 0; J().view.look(p.x, p.gy, p.z - 1.6, 0, true); const q = J().view.project(f.x, (f.gy || 0) + .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y; steps(1);
      const h = f.hp; g.cast(0); if (!(p.cds[id] > 0)) bad.push(`${inner}+${id} 没有出手`); steps(50, () => { p.inv = 1; }); if (h === f.hp && !['lingbo', 'jinzhong', 'douzhuan'].includes(id)) bad.push(`${inner}+${id} 没有伤害`);
      if (!Number.isFinite(p.x + p.hp + p.qi + f.hp)) bad.push(`${inner}+${id} 数值异常`);
    }
    g.player.rage = 100; g.ult(); if (g.player.rage < 100) bad.push('主线没到就能放绝技'); s.main = 17; for (const w of ['fist', 'iron', 'wild', 'hunt']) { s.weapon = w; s.armed = w !== 'fist'; g.calc(); g.player.rage = 100; g.player.act = null; g.ult(); if (g.player.rage >= 100) bad.push(`${w} 绝技没有出手`); steps(150, () => { g.player.inv = 1; }); }
    return bad;
  },
  弹反与格挡() {
    const bad = [], g = J().game; begin(full({ map: 'grove', main: 4 })); const p = g.player, f = g.foes[0]; g.place(p, f.x - 1.5, f.z); p.aim = 0; p.act = null; p.inv = 0; const h = p.hp;
    p.parry = .2; if (g.hurtPlayer(30, f) !== 'parry' || p.hp !== h) bad.push('弹反无效'); p.parry = 0; p.inv = 0; p.guard = true; p.qi = 50; g.hurtPlayer(30, f); const a = h - p.hp; p.hp = h; p.inv = 0; p.guard = false; g.hurtPlayer(30, f); if (!(a < h - p.hp)) bad.push('格挡没有减伤');
    // 连按右键不能一直弹；隔开按、弹中之后都能再弹
    const tap = gap => { let n = 0; p.parryCd = p.parry = 0; g.foes = []; g.mouse.r = false; steps(1); for (let i = 0; i < 300; i++) { g.mouse.r = i % gap < 3; g.update(1 / 60); if (p.parry > 0 && i > 60) n++; } g.mouse.r = false; steps(1); return n / 240; };
    const mash = tap(10), calm = tap(66); if (mash > .01) bad.push(`连按右键有 ${(mash * 100).toFixed(0)}% 的时间都能弹反`); if (calm < .1) bad.push('隔一秒按一次弹不出来');
    p.parryCd = .9; g.parried(f, {}, 0); if (p.parryCd > .3) bad.push('弹中之后不能接着弹');
    return bad;
  },
  闪避次数() {
    const bad = [], g = J().game, count = (over) => { begin(full({ map: 'grove', ...over })); g.foes = []; const p = g.player; let n = 0; steps(5); p.dashN = g.stats.dashes; for (let i = 0; i < 60; i++) { p.dashT = 0; const k = p.dashN; g.dash(); n += p.dashN < k; } return n; };
    for (const [main, want] of [[0, 1], [8, 1], [9, 1], [10, 1], [11, 1], [12, 2], [13, 2], [17, 2]]) { const n = count({ main }); if (n !== want) bad.push(`主线第 ${main} 步能连闪 ${n} 次，应为 ${want}`); }
    if (count({ main: 0, cycle: 1 }) !== 2) bad.push('再入江湖没有保留身法');
    begin(full({ map: 'valley', main: 8 }));
    g.advance();
    if (g.stats.dashes !== 1 || g.player.dashN > 1) bad.push('见过段公子就能连闪');
    begin(full({ map: 'temple', main: 11 }));
    g.player.dashN = 0;
    g.player.dashCd = g.stats.dash - .01;
    g.advance();
    if (g.stats.dashes !== 2 || g.player.dashN !== 2) bad.push('学到踏水步后没有马上多一次闪避');
    if (g.player.dashCd !== 0) bad.push('领悟时沿用了上一次闪避的恢复进度');
    g.foes = [];
    g.dash(); steps(22); g.dash(); steps(22); g.dash();
    if (g.player.dashN || g.player.dashT > 0) bad.push('领悟踏水步后能立刻连闪三次');
    for (const over of [{ main: 12 }, { main: 0, cycle: 1 }]) {
      begin(full({ map: 'town', ...over }));
      if (g.player.dashN !== 2 || g.player.dashCd) bad.push('读档时没有补满两次闪避');
    }
    return bad;
  },
  转向与急停() { return footwork({ J, begin, full, steps }); },
  预输入与取消() {
    const bad = [], g = J().game; begin(full({ map: 'town', main: 17 })); const p = g.player; g.cine = false; g.place(p, 6, 3); g.foes = []; g.mouse.l = g.mouse.r = false; g.keys.clear(); steps(5);
    p.hurt = .18; g.tap(); steps(14); if (!p.act?.normal) bad.push('受击时点左键没有接上');
    g.press('Digit1'); steps(24); if (!(p.cds.luohan > 0)) bad.push('连招中按武学没有接上'); steps(120);
    g.tap(); steps(2); const x = p.x; p.kx = p.kz = 0; g.keys.add('KeyD'); steps(8); if (!(p.x > x + .1)) bad.push('出招时不能挪步'); g.keys.clear(); steps(60);
    g.tap(); steps(6); g.mouse.r = true; steps(3); if (p.act) bad.push('格挡没有取消普通招式'); g.mouse.r = false; steps(60);
    const x0 = p.x, z0 = p.z; g.keys.add('KeyA'); g.press('Space'); steps(6); g.press('Space'); steps(11); g.keys.clear(); if (!(p.dashT > 0)) bad.push('连按闪避没有接上'); steps(40); const d = Math.hypot(p.x - x0, p.z - z0); if (d < 6 || d > 11) bad.push('两段闪避距离异常 ' + d.toFixed(1)); return bad;
  },
  async 死亡与复活() {
    const bad = [], { game: g, ui } = J(); begin(full({ map: 'fort', main: 9, silver: 1000 })); g.player.inv = 0; g.hurtPlayer(1e6, g.foes[0]); g.hurtPlayer(1e6, g.foes[0]); if (g.player.hp > 0) bad.push('没有倒下');
    if (!await until(() => ui.win?.querySelector('.big'))) return ['没有出现力竭窗口']; ui.win.querySelector('.big').click(); await until(() => g.player.hp > 0);
    if (g.player.hp !== g.stats.maxHp) bad.push('没有回满'); if (g.save.silver !== 920) bad.push('银两扣得不对 ' + g.save.silver); if (!g.foes.some(f => f.boss)) bad.push('首领没有重现'); if (ui.win || g.paused) bad.push('界面没有关闭'); return bad;
  },
  存档读档() {
    const bad = [], g = J().game; begin(full({ map: 'town', silver: 777 }), 3); g.place(g.player, 6, 3); const at = [g.player.x, g.player.z]; g.save.weapons.lake = 4; g.persist(true); const s = JSON.parse(localStorage.getItem('jianyin25-3')); begin(s); if (s.silver !== 777 || s.weapons.lake !== 4) bad.push('内容丢失'); if (Math.hypot(g.player.x - at[0], g.player.z - at[1]) > .1) bad.push('位置不对'); localStorage.removeItem('jianyin25-3'); return bad;
  },
  悬赏() {
    const bad = [], g = J().game; begin(full({ map: 'grove' })); const kind = g.foes[0].kind; g.save.bounty = { map: 'grove', kind, n: 1, k: 0, silver: 100, xp: 10 }; g.killFoe(g.foes[0], {}); if (g.save.bounty.k !== 1) bad.push('击败没有计数'); const s = g.save.silver, sp = g.save.sp; g.claimBounty(); if (g.save.silver !== s + 100 || g.save.sp <= sp || g.save.bounty) bad.push('领赏不对'); if (g.bountyOffers().length !== 3) bad.push('没有三张榜'); return bad;
  },
  论剑台() {
    const bad = [], g = J().game; begin(full({ map: 'wudang', lv: 20 })); g.startArena(); g.school.choose(null); const p = g.player; for (let i = 0; i < 60 * 90 && g.arena?.wave < 7; i++) { if(g.arena.choices.length) J().ui.win.querySelector('[data-lesson]').click(); p.hp = g.stats.maxHp; const f = nearest(); if (f && i % 40 === 0) g.killFoe(f, {}); g.update(1 / 60); if (g.arena?.wave === 5 && g.foes.some(q => q.boss)) bad.boss = 1; }
    if (!(g.arena?.wave >= 7)) bad.push('卡在第 ' + g.arena?.wave + ' 阵'); if (!bad.boss) bad.push('第五阵没有高手'); if (g.save.arenaBest < 6) bad.push('成绩没有记录'); if (g.save.arenaRecords[g.save.inner] !== g.save.arenaBest) bad.push('没有按派别留下论剑成绩'); if (g.cine) bad.push('剧情锁没有解除'); return [...bad];
  },
  async 拆招与复起() { return reviewCases({ J, begin, full, until }); },
  论剑加试() { return trialCases({ J, begin, full, steps }); },
  重访旧战() { return oldFights({ J, begin, full, steps }); },
  六种合招() { return jointCases({ J, begin, full, steps }); },
  async 六派实战() { return power({ J, begin, full, circuit: true }); },
  async 门派强弱() { return power({ J, begin, full }); },
  async 心诀入江湖() { return heartRoad({ J, begin, full, steps }); },
  async 流派() { return schools({ J, begin, full, steps }); },
  async 驿站() { return post({ J, begin, full, steps }); },
  async 护镖() { return escort({ J, begin, full, until, nearest }); },
  商店与锻造() {
    const bad = [], { game: g, ui } = J(); begin(full()); ui.shop('试', ['wild', 'glove', 'lake', 'frost', 'dragon', 'book:zixia', 'pill', 'pill5', 'wine']); const s = g.save, m = s.silver; const b = [...ui.win.querySelectorAll('button:not(.x):not([disabled])')]; b.find(q => q.textContent.startsWith('380')).click(); if (s.silver !== m - 380 || !('lake' in s.weapons)) bad.push('买剑不对'); ui.forge(); const w = s.weapons.iron; ui.win.querySelector('.list button:not([disabled])').click(); if (s.weapons.iron !== w + 1) bad.push('锻造不对');
    for (const k of ['bag', 'arts', 'map', 'menu']) { ui.close(); ui.open(k); if (!ui.win) bad.push(k + ' 打不开'); } ui.close(); return bad;
  },
  // ---------- 规范检查：数值都来自 src/data/rules.js，新人物、新武学、新敌招、新地图自动纳入 ----------
  async 人物规范() {
    const bad = [], { A, FOES, HAND, POSE, RULES: { BODY_RULE: B } } = J(), M = A.meta, S = M.cell[0], fighters = new Map([['hero', 'sword'], ...Object.values(FOES).map(f => [f.sheet, f.wpn])]);
    for (const [key, m] of Object.entries(M.char)) {
      const P = POSE[key] || {}, get = k => { const v = P[k] ?? m[k]; if (v === undefined) return; if (!Array.isArray(v)) return [v]; return P[k] ? v : Array.from({ length: v[1] }, (_, i) => v[0] + i); };
      const need = B.frames[fighters.has(key) ? 'fighter' : 'villager'], im = A.tex[key].image, c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true }); x.translate(0, im.height); x.scale(1, -1); x.drawImage(im, 0, 0);
      const cw = im.width / m.cols, ch = im.height / m.rows, k = S / cw, box = f => { const d = x.getImageData((f % m.cols) * cw, Math.floor(f / m.cols) * ch, cw, ch).data; let t = 1e9, b = -1, l = 1e9, r = -1; const rows = []; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (d[(j * cw + i) * 4 + 3] > 128) { t = Math.min(t, j); b = j; l = Math.min(l, i); r = Math.max(r, i); (rows[j] ||= []).push(i); } return { t: t * k, b: (b + 1) * k, l: l * k, r: (r + 1) * k, rows }; };
      const idle = box(P.idle || 0), H = idle.b - idle.t; if (H < B.height[0] || H > B.height[1]) bad.push(`${key} 身高 ${H.toFixed(0)}，应在 ${B.height}`); if (idle.b < B.sole[0] || idle.b > B.sole[1]) bad.push(`${key} 站立脚底 ${idle.b.toFixed(0)}，应在 ${B.sole}`);
      const mid = idle.rows.slice(Math.round((idle.t + H * .38) / k), Math.round((idle.t + H * .55) / k)).flat().sort((a, b) => a - b), w = mid[mid.length >> 1] * k - S / 2; if (Math.abs(w) > B.waist) bad.push(`${key} 腰线偏离锚点 ${w.toFixed(0)}`);
      for (const n of need) { const fr = get(n); if (!fr) { bad.push(`${key} 缺动作 ${n}`); continue; } for (const f of fr) { if (f >= m.n) { bad.push(`${key} ${n} 帧号越界`); continue; } const q = box(f); if (q.t <= 1 || q.l <= 1 || q.r >= S - 1 || q.b >= M.cell[1]) bad.push(`${key} ${n} 第 ${f} 帧被裁边`); if (n === 'walk' && (q.b < B.walkSole[0] || q.b > B.walkSole[1])) bad.push(`${key} 走路第 ${f} 帧脚底 ${q.b.toFixed(0)}，悬空或陷地`); if (n !== 'walk' && n !== 'run' && (q.b < B.walkSole[0] || q.b > B.walkSole[1])) bad.push(`${key} ${n} 脚底 ${q.b.toFixed(0)}`);
        if (fighters.get(key) && !(HAND[key]?.[f] || m.hand?.[f])) bad.push(`${key} ${n} 第 ${f} 帧没有持兵器的手位`); } }
      if (!(m.wcycle > 0) || (need.includes('run') && !(m.rcycle > 0))) bad.push(`${key} 没有标步幅`);
    }
    return bad;
  },
  武学规范() {
    // 从西口进入会自动发车，后来赶到的劫匪会抢走单目标武学的瞄准。直接在靶前开局。
    const bad = [], { game: g, SKILLS, RULES: { TIER } } = J();
    begin(full({ map: 'grove', main: 4, at: [-36, 1] }));
    const s = g.save, f = g.foes[0], p = g.player;
    g.foes = [f];
    for (const [id, d] of Object.entries(SKILLS)) {
      const t = TIER[d.tier]; if (!t) { bad.push(`${d.name} 没有定分量`); continue; } steps(260, () => { p.inv = 1; }); g.zones = []; g.shots = []; g.queue = []; s.slots[0] = id; p.act = null; p.hurt = 0; p.shield = 0; p.kx = p.kz = 0; g.place(p, f.x - 2, f.z); f.hp = f.maxHp = 1e6; f.invul = f.poison = f.burn = 0; f.stagger = f.kx = f.kz = 0; f.stun = 5; f.mark = null; f.aggro = false; f.act = null; p.qi = 999; p.cds = {}; const aim = () => { const q = J().view.project(f.x, (f.gy || 0) + .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y; }; aim(); g.freeze = g.slow = 0; steps(1, () => { p.inv = 1; });
      if (g.foes.length!==1 || g.foes[0]!==f) bad.push(d.name+' 单目标检查混入其他敌人');
      const h = f.hp, n = g.fx.list.length; g.cast(0); const w = p.act?.wind ?? 0; if (w < t.wind[0] || w > t.wind[1]) bad.push(`${d.name} 起手 ${w} 秒，不在 ${d.tier} 的 ${t.wind}`); if (t.cue && !g.fx.list.slice(n).some(e => e.follow === p && e.fade === 'in')) bad.push(`${d.name} 没有聚气提示`);
      let hit = 0; for (let i = 1; i < 90 && !hit; i++) { p.inv = 1; g.freeze = 0; aim(); g.update(1 / 60); if (f.hp < h) hit = i / 60; } if (hit && hit < w - .02) bad.push(`${d.name} 还在起手就已命中（${hit.toFixed(2)} 秒）`); if (!hit && !['move', 'guard'].includes(d.type)) bad.push(`${d.name} 一秒半内没有命中`);
    }
    return bad;
  },
  敌招规范() {
    const bad = [], { game: g, FOES, RULES: { FOE_RULE: R }, makeFoe } = J(); begin(full({ map: 'temple', main: 17 })); const p = g.player, real = g.hurtPlayer; g.place(p, 0, 6); const X = p.x, Z = p.z;
    for (const [kind, d] of Object.entries(FOES)) d.moves.concat(d.rage || []).forEach((m, i) => {
      if (['summon', 'heal'].includes(m.t)) return; const f = makeFoe(kind, X + Math.max(1.6, (m.min || 0) + .4), Z, 12, { aggro: true, seen: 99, leashless: true, rest: 0 }); f.moves = [m]; f.boss = 0; g.foes = [f]; g.shots = []; g.zones = []; g.queue = []; g.freeze = g.slow = 0; let t0 = 0, t = 0, flash = 0, hit = 0; g.hurtPlayer = () => { if (t0 && !hit) hit = t - t0; return true; };
      for (; t < 4 && !hit; t += 1 / 60) { p.hp = g.stats.maxHp; p.act = null; g.cine = false; g.place(p, X, Z); g.freeze = 0; g.update(1 / 60); if (f.act && !t0) t0 = t; if (f.act?.cue && !flash) flash = t - t0; }
      const nm = `${d.name} ${m.t}`; if (!t0) bad.push(`${nm} 没有出手`); else if (hit && hit < R.wind - .03) bad.push(`${nm} 预兆只有 ${hit.toFixed(2)} 秒`); if (t0 && !flash && m.t !== 'blink') bad.push(`${nm} 没有出手闪光`);
    });
    g.hurtPlayer = real; return bad;
  },
  人物融入(percent) {
    if (percent != null) J().ui.set.cameraSize = percent;
    return blend({ J, begin, full });
  },
  场景规范() {
    const bad = [], { game: g, view, THREE, RULES: { SCENE_RULE: R } } = J(), gl = document.getElementById('gl'), ctx = gl.getContext('webgl2'); void THREE;
    const shot = () => { view.render(); const d = new Uint8Array(gl.width * gl.height * 4); ctx.readPixels(0, 0, gl.width, gl.height, ctx.RGBA, ctx.UNSIGNED_BYTE, d); return d; };
    for (const [id, main] of [['town', 0], ['grove', 4], ['valley', 7], ['fort', 9], ['temple', 11], ['wudang', 13], ['snow', 15]]) {
      begin(full({ map: id, main })); g.foes = []; g.banner = null; const p = g.player, s = () => gl.width / view.w;
      const spots = [['入口', p.x, p.z], ...g.npcs.filter(n => n.talk).slice(0, 3).map(n => [n.name + '身旁', n.x + 1.4, n.z + .4]), ...g.herbs.slice(0, 2).map((h, i) => [`草药${i + 1}旁`, h.x, h.z + .6])];
      for (const [name, x0, z0] of spots) {
        g.place(p, x0, z0); g.near = null; p.vel = 0; steps(45); g.paused = true; p.alpha = 1; g.update(0); const a = shot(); p.alpha = 0; g.update(0); const b = shot(); p.alpha = 1; g.paused = false;
        // 只看衣身那一段：头发和鞋总是深色，会把平均值拉平
        const q = s(), c = view.project(p.x, p.gy, p.z), h = view.project(p.x, p.gy + 2.4, p.z), A = [0, 0, 0], B = [0, 0, 0], y0 = (view.h - c.y) * q, y1 = (view.h - h.y) * q; let n = 0;
        for (let y = Math.round(y0 + (y1 - y0) * .32); y < y0 + (y1 - y0) * .62; y++) for (let x = Math.round((c.x - 25) * q); x < (c.x + 25) * q; x++) { const i = (y * gl.width + x) * 4, e = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); if (e > 14) { n++; for (let k = 0; k < 3; k++) { A[k] += a[i + k]; B[k] += b[i + k]; } } }
        const v = n ? Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) / n / 255 : 0, need = 90 * (view.h / 360) ** 2; (window.__contrast ||= {})[id + name] = [n, +v.toFixed(3)]; if (n < need) bad.push(`${id} ${name}：主角被挡住了（只露出 ${n} 点）`); else if (v < R.contrast) bad.push(`${id} ${name}：主角与地面只差 ${v.toFixed(3)}，看不清`);
      }
    }
    return bad;
  },
  场景通行() { return scenery({ J, begin, full }); },
  布景规范() {
    const bad = [], { game: g, view, RULES: { PROP_RULE: R } } = J();
    for (const k in J().A.meta.world) if (/^b_/.test(k) && !J().A.tex['deep_' + k]) bad.push(k + ' 没有进深图，会像一块扁贴图：在 tools/relief.py 里登记');
    for (const [id, main] of [['town', 0], ['grove', 4], ['valley', 7], ['fort', 9], ['temple', 11], ['wudang', 13], ['snow', 15]]) {
      begin(full({ map: id, main })); const m = g.map, house = m.props.filter(p => ['tavern', 'apothecary', 'escort', 'cottage', 'fortgate', 'winestreet', 'manor', 'herbshop', 'clothshop', 'smithy', 'temple', 'tao'].includes(p.k)), at = p => `${id} ${p.k}(${p.x}, ${p.z})`;
      for (const p of m.props) { const d = R.part[p.k]; if (!d) continue; const n = p.H * d[1] / R.man, [a, b] = R[d[0]]; if (n < a || n > b) bad.push(`${at(p)} 的${{ door: '门', gate: '门洞', counter: '台面', fence: '栏杆' }[d[0]]}有 ${n.toFixed(2)} 个人高，应在 ${a} 到 ${b}`); }
      for (const p of house) {
        if (!R.part[p.k]) bad.push(`${p.k} 没有登记比例`);
        const y = p.y ?? view.ground(p.x, p.z); let lo = 0, hi = 0; for (let t = -.44; t <= .441; t += .08) for (const dz of [-.4, .3, .9]) { const e = view.ground(p.x + t * p.w, p.z + dz) - y; lo = Math.min(lo, e); hi = Math.max(hi, e); }
        if (hi > R.level || lo < -R.level) bad.push(`${at(p)} 墙脚地面不平（${lo.toFixed(2)} 到 ${hi.toFixed(2)}）`);
        for (const q of house) if (q !== p && q.x > p.x && Math.abs(q.z - p.z) < 3 && q.x - p.x < (p.w + q.w) * .47) bad.push(`${at(p)} 和 ${q.k} 叠在一起`);
      }
    }
    return bad;
  },
  打斗节奏() {
    // 固定随机数，让每次检查打的是同一批对局。人物带同境界的良品护具和同档的药
    const bad = [], { game: g, ui, view, makeFoe, rng, RULES: { PACE: { duel: R }, bossLevel, duelTimeout } } = J(), rnd = Math.random;
    globalThis.__duel = [];
    const N = 16, B = [['grove', 'ghost', 4, 5, ['luohan', 'saotang', 'dianxue', 'chaoshui']], ['valley', 'duniang', 7, 8, ['luohan', 'saotang', 'dianxue', 'chaoshui', 'tieshan']], ['fort', 'chief', 10, 12, ['luohan', 'dianxue', 'chaoshui', 'tieshan', 'qinna']], ['temple', 'luohan', 12, 15, ['luohan', 'dianxue', 'jingang', 'tieshan', 'chaoshui']], ['wudang', 'xie', 15, 19, ['liumai', 'jingang', 'taiji', 'xianglong', 'jinzhong']], ['snow', 'master', 16, 23, ['liumai', 'jingang', 'taiji', 'xianglong', 'jinzhong']]];
    try {
      B.forEach(([map, kind, main, lv, slots], bi) => {
        let T = 0, held = 0, lose = 0, timeout = 0, winTime = 0, wins = 0;
        const k = Math.min(4, 1 + Math.floor(lv / 5)), last = bi === B.length - 1;
        const limit = duelTimeout(kind);
        for (let n = 0; n < N; n++) {
          // 每场独立固定种子，前一场多打一帧不会洗掉后面所有对局。
          // 六个首领共用同一组操作样本，进图和敌人选招不左右玩家的下一次按键。
          const input = rng(7 + n);
          Math.random = rng(7 + bi * N + n);
          begin(full({ map, main, lv, gear: null, pill: 3, meds: lv < 6 ? {} : { [lv < 12 ? 'pill2' : 'pill3']: 3 }, slots, skills: Object.fromEntries(slots.map(s => [s, k])), inners: lv > 11 ? { yijin: 1 } : { chunyang: 1 }, inner: lv > 11 ? 'yijin' : 'chunyang', weapons: { fist: 0, iron: k }, jades: [] })); const p = g.player, b = g.map.boss, f = makeFoe(kind, b.x, b.z, bossLevel(g.map.lv), { base: g.map.lv, aggro: true, seen: 99, leashless: true }); g.foes = [f]; g.place(f, b.x, b.z); g.place(p, b.x, b.z + 5); g.boss = f; p.hp = g.stats.maxHp; let t = 0, react = 0; const seen = new WeakMap();
          while (t < limit && !f.dead && p.hp > 0) {
            t += 1 / 60; ui.close(); ui.dlg?.remove(); ui.dlg = null; g.cine = g.paused = false; const d = Math.hypot(f.x - p.x, f.z - p.z), q = view.project(f.x, (f.gy || 0) + .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y; g.keys.clear(); g.mouse.l = false; if (f.stagger > 0 || f.stun > 0 || f.hurt > 0 || f.frozen > 0) held += 1 / 60;
            if (d < 4.5 && flashed(f, seen)) react = input() < .85 ? .1 + input() * .05 : 0; if (react > 0 && (react -= 1 / 60) <= 0) { g.keys.add(p.x > f.x ? 'KeyD' : 'KeyA'); g.dash(); }
            if (p.hp < g.stats.maxHp * .35) g.drink(); if (p.rage >= 100) g.ult(); if (input() < 1.1 / 60) { const i = input() * 5 | 0; if (slots[i]) g.cast(i); }
            if (d > 2.4) { if (f.x - p.x > .35) g.keys.add('KeyD'); if (f.x - p.x < -.35) g.keys.add('KeyA'); if (f.z - p.z > .35) g.keys.add('KeyS'); if (f.z - p.z < -.35) g.keys.add('KeyW'); } else g.mouse.l = true; g.update(1 / 60);
          }
          T += t; if (p.hp <= 0) lose++;
          else if (f.dead) { wins++; winTime+=t; }
          else timeout++;
        }
        if (kind==='xie' || kind==='master') {
          console.log((kind==='master'?'寒山决战 ':'武当长决斗 ')+JSON.stringify({wins,lose,timeout,avg:+(T/N).toFixed(1),winAvg:+(winTime/Math.max(1,wins)).toFixed(1)}));
          if (timeout) bad.push((kind==='master'?'陆长风':'谢孤鸿')+'有 '+timeout+' 场超时未分胜负');
        }
        const s = T / N, h = held / T, [lo, hi] = kind==='xie' ? R.xie : last ? R.last : R.mid, nm = g.foes[0]?.name || kind; globalThis.__duel.push([kind, +s.toFixed(1), +h.toFixed(2), lose]);
        if (s < lo || s > hi) bad.push(`${nm} 一场打 ${s.toFixed(0)} 秒，应在 ${lo.toFixed(0)} 到 ${hi.toFixed(0)}`); if (h > R.held) bad.push(`${nm} 有 ${(h * 100).toFixed(0)}% 的时间动不了`); if (lose / N > R.lose) bad.push(`${nm} ${N} 场倒下 ${lose} 场，太难`);
      });
    } finally { Math.random = rnd; g.keys.clear(); g.mouse.l = false; }
    console.log('打斗节奏 ' + JSON.stringify(globalThis.__duel));
    return bad;
  },
  声音随机() { return soundChoice({ J }); },
  天气() { return weatherCheck({ J, begin, full, steps }); },
  async 声音规范() {
    const bad = [], { game: g, SOUNDS, AMBIENT, SOUND_RULE: R, SKILLS, FOES, makeFoe } = J(), code = await (await fetch('game.js')).text(), A = g.audio;
    for (const [, id] of code.matchAll(/audio\.play\("(\w+)"(?!\+)/g)) if (!SOUNDS[id]) bad.push(`代码里用了没登记的声音 ${id}`);
    for (const [id, s] of Object.entries(SOUNDS)) {
      const r = R[s.c]; if (!r) bad.push(`${id} 没有分类`); else if (s.v < r[0] || s.v > r[1]) bad.push(`${id} 音量 ${s.v} dB，${s.c} 类应在 ${r[0]} 到 ${r[1]}`);
      if (['swing', 'hit', 'step'].includes(s.c) && s.f.length < R.repeat) bad.push(`${id} 常响，至少要 ${R.repeat} 个变体`);
      if (id !== 'fall') for (const f of s.f) {   // fall 先有衣风再落地，开头本来就轻
        const res = await fetch(`assets/audio/sfx/${f}.ogg`); if (!res.ok) { bad.push(`缺文件 ${f}`); continue; } const raw = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await res.arrayBuffer());
        const o = new OfflineAudioContext(1, raw.length + 4410, 44100), n = o.createBufferSource(), h = o.createBiquadFilter(); n.buffer = raw; h.type = 'highpass'; h.frequency.value = 150; h.Q.value = -3; n.connect(h).connect(o.destination); n.start(); const x = (await o.startRendering()).getChannelData(0), y = raw.getChannelData(0);
        const p = a => { let q = 0; for (const v of a) q += v * v; return q; }, low = 1 - p(x) / p(y);
        if (s.c === 'step' && low > .4) bad.push(`${f} 低音占 ${(low * 100).toFixed(0)}%，脚步会咚咚响`);
        if ((s.c === 'hit' || s.c === 'guard' || id === 'hurt' || id === 'stagger') && low > R.hitLow) bad.push(`${f} 低音占 ${(low * 100).toFixed(0)}%，打击会像敲鼓咚咚响`);
        let e = 0, m = 0, pk = 0; for (let i = 0; i < x.length; i++) { e += x[i] ** 2 - (i >= 2205 ? x[i - 2205] ** 2 : 0); m = Math.max(m, e); } for (const v of y) pk = Math.max(pk, Math.abs(v)); const lead = y.findIndex(v => Math.abs(v) > pk * .1) / 44100, db = 10 * Math.log10(m / 2205);
        if (Math.abs(db + 12) > 2.5) bad.push(`${f} 响度 ${db.toFixed(1)} dB，应在 -12 左右`); if (pk > 1.12) bad.push(`${f} 爆音`); if (lead > (s.c === 'skill' && f.startsWith('qi_') ? .15 : R.delay + .015)) bad.push(`${f} 按下 ${(lead * 1000) | 0} 毫秒后才出声`);
      }
    }
    // 每张图都有环境声，脚下的地面都有脚步声
    for (const id of ['town', 'grove', 'valley', 'fort', 'temple', 'wudang', 'snow']) { begin(full({ map: id })); if (!AMBIENT[id]?.loop.length) bad.push(`${id} 没有环境声`); g.foes = []; A.log = []; g.keys.add('KeyD'); steps(90); g.keys.clear(); if (!A.log.some(([k]) => k.startsWith('step_'))) bad.push(`${id} 走路没有脚步声`); }
    // 每门武学、每个敌人出招都要有自己的声音
    begin(full({ map: 'temple', main: 17 })); const p = g.player; g.place(p, -24, 1); g.foes = [];
    for (const [id, d] of Object.entries(SKILLS)) { steps(200); g.zones = []; g.save.slots[0] = id; p.act = null; p.qi = 999; p.cds = {}; p.hurt = 0; A.log = []; g.cast(0); steps(60); if (!A.log.some(([k]) => SOUNDS[k].c !== 'step' && !k.startsWith('qi_'))) bad.push(`${d.name} 没有自己的声音`); }
    const real = g.hurtPlayer; g.hurtPlayer = () => true;
    for (const [kind, d] of Object.entries(FOES)) for (const m of d.moves.concat(d.rage || [])) { const f = makeFoe(kind, p.x + Math.max(1.6, (m.min || 0) + .4), p.z, 12, { aggro: true, seen: 99, leashless: true, rest: 0 }); f.moves = [m]; f.boss = 0; if (m.t === 'heal') f.hp = f.maxHp * .3; g.foes = [f]; g.shots = []; g.zones = []; g.queue = []; g.freeze = g.slow = 0; A.log = []; for (let i = 0; i < 260; i++) { p.hp = g.stats.maxHp; p.inv = 1; g.update(1 / 60); } if (!A.log.some(([k]) => k !== 'cue' && !['step', 'hit'].includes(SOUNDS[k].c))) bad.push(`${d.name} ${m.t} 出招没有声音`); }
    g.hurtPlayer = real; A.log = null; return bad;
  },
});

export const tests = createTests(() => window.__jy);
