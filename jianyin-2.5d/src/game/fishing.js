// 钓鱼状态机与酒肆鱼菜效果：等漂动 → 提竿 → 松紧收线，可成可断，存档保留鱼获与食效
import { FISH, FISH_SPOTS, FISH_DISHES, FISHING_RULE, fishOfMap } from '../data/fishing.js';
import { COL } from '../data/arts.js';
import { T } from '../engine/fx.js';
import { noteStat } from './deeds.js';

export function ensureFish(s) {
  s.fish ??= { bag: {}, caught: {}, meal: null };
  s.fish.bag ??= {};
  s.fish.caught ??= {};
  if (s.fish.meal === undefined) s.fish.meal = null;
  return s.fish;
}

export function fishCount(s, id) { return ensureFish(s).bag[id] || 0; }
export function totalFish(s) { return Object.values(ensureFish(s).bag).reduce((a, b) => a + b, 0); }

export function spotsOnMap(mapId) {
  return FISH_SPOTS.filter(sp => sp.map === mapId);
}

/** 进图时把当前地图钓点落到安全可行走位置，并恢复已存鱼菜时限 */
export function enterFishing(g) {
  g.fishSpots = spotsOnMap(g.map?.id).map(sp => {
    const o = { ...sp, rad: .4 };
    g.place(o, sp.x, sp.z);
    return o;
  });
  const m = ensureFish(g.save).meal;
  if (m && m.t > 0 && FISH_DISHES[m.id]) {
    g.buff('meal', m.t, FISH_DISHES[m.id].name);
  }
}

/** 每帧登记钓点交互，并把食效剩余时间同步进存档 */
export function stepFishing(g, dt, test) {
  const f = ensureFish(g.save);
  if (g.buffs.meal) {
    f.meal = { id: f.meal?.id || Object.keys(FISH_DISHES).find(k => FISH_DISHES[k].name === g.buffs.meal.name), t: g.buffs.meal.t };
  } else if (f.meal) {
    f.meal = null;
    g.calc();
  }
  // 寒意减缓：吃了御寒鱼菜后冻滞更快消退
  const eff = mealEffect(g.save, g.buffs);
  if (eff.cold && g.player.chill > 0) g.player.chill = Math.max(0, g.player.chill - dt * eff.cold * 1.4);
  if (!g.fishSpots?.length) return;
  if (g.guide.active || g.escort || g.arena || g.quests.duel || g.boss) return;
  if (g.foes.some(q => q.aggro && !q.dead)) return;
  for (const sp of g.fishSpots) {
    test('fish', sp, .45, `在${sp.name}下竿`);
  }
}

/** 绘制钓点水面波纹提示 */
export function drawFishing(g) {
  if (!g.fishSpots?.length) return;
  const t = g.time;
  for (const sp of g.fishSpots) {
    g.fx.put(T.RING, sp.x, sp.gy + .06, sp.z, 1.7, 1.7, { color: COL.jade, a: .34 + .16 * Math.sin(t * 2.4), t: .5 });
  }
}

/** 返回当前生效的鱼菜增益（同时只留一种） */
export function mealEffect(s, buffs) {
  const m = s?.fish?.meal;
  if (!m || !buffs?.meal || !(m.t > 0)) return {};
  return FISH_DISHES[m.id]?.effect || {};
}

/** 选一条当前水域的鱼 */
export function rollFish(mapId, rng = Math.random) {
  const list = fishOfMap(mapId);
  const rares = list.filter(([, f]) => f.rare);
  const commons = list.filter(([, f]) => !f.rare);
  const pool = rares.length && rng() < FISHING_RULE.rareChance ? rares : commons;
  const [id, data] = pool[Math.floor(rng() * pool.length) % pool.length];
  return { id, ...data };
}

/** 单次垂钓会话：等漂 → 咬钩提竿 → 按住/松开控张力收线 */
export class FishingSession {
  constructor(g, spot, fishOverride) {
    this.g = g;
    this.spot = spot;
    this.fish = fishOverride || rollFish(spot.map);
    this.phase = 'wait';   // wait | bite | reel | caught | snapped | escaped
    this.wait = FISHING_RULE.waitMin + Math.random() * (FISHING_RULE.waitMax - FISHING_RULE.waitMin);
    this.biteT = 0;
    this.progress = 22;
    this.tension = 18;
    this.elapsed = 0;
    this.surgeT = 1.6;
    this.surging = false;
    this.note = '浮漂落水，静候鱼讯……';
  }
  hook() {
    if (this.phase === 'bite') {
      this.phase = 'reel';
      this.note = '中钩！按住收线，红区松手防断线。';
      this.g.audio.play('pluck', this.spot);
      return true;
    }
    if (this.phase === 'wait') {
      this.phase = 'escaped';
      this.note = '提竿太早，鱼受惊溜了。';
      return false;
    }
    return false;
  }
  step(dt, holding) {
    if (this.done) return;
    this.elapsed += dt;
    if (this.phase === 'wait') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.phase = 'bite';
        this.biteT = FISHING_RULE.biteWindow;
        this.note = '漂沉了！快按空格或左键提竿！';
        this.g.audio.play('click');
      }
      return;
    }
    if (this.phase === 'bite') {
      this.biteT -= dt;
      if (this.biteT <= 0) {
        this.phase = 'escaped';
        this.note = '错过了提竿时机，鱼吐钩走了。';
      }
      return;
    }
    if (this.phase === 'reel') {
      const diff = this.fish.diff || 1;
      this.surgeT -= dt;
      if (this.surgeT <= 0) {
        this.surging = !this.surging;
        this.surgeT = this.surging ? (.85 + .45 * diff) : (1.1 + .6 / diff);
        this.note = this.surging ? '鱼在猛挣，松手卸力！' : '鱼势稍缓，快按住收线！';
      }
      if (holding) {
        const pull = FISHING_RULE.pullRate / Math.sqrt(diff) * (this.surging ? .45 : 1);
        this.progress = Math.min(100, this.progress + pull * dt);
        const up = (FISHING_RULE.tensionUp + (this.surging ? FISHING_RULE.tensionFight * diff : 0)) * dt;
        this.tension = Math.min(FISHING_RULE.maxTension, this.tension + up);
      } else {
        const back = FISHING_RULE.slackDecay * diff * (this.surging ? 1.35 : .65);
        this.progress = Math.max(0, this.progress - back * dt);
        this.tension = Math.max(0, this.tension - FISHING_RULE.tensionDown * dt);
      }
      if (this.tension >= FISHING_RULE.maxTension) {
        this.phase = 'snapped';
        this.note = '鱼丝绷断，鱼带着钩逃了！';
        this.g.audio.play('deny');
      } else if (this.progress >= 100) {
        this.phase = 'caught';
        this.note = `起鱼！钓得「${this.fish.name}」！`;
        const f = ensureFish(this.g.save);
        f.bag[this.fish.id] = (f.bag[this.fish.id] || 0) + 1;
        f.caught[this.fish.id] = (f.caught[this.fish.id] || 0) + 1;
        this.g.audio.play('good');
        this.g.toast(`钓得「${this.fish.name}」`, this.fish.rare ? 'gold' : '');
        noteStat(this.g, 'fishCaught');
        this.g.persist(true);
      } else if (this.progress <= 0) {
        this.phase = 'escaped';
        this.note = '放线太松，鱼脱钩跑了。';
      }
    }
  }
  get done() { return this.phase === 'caught' || this.phase === 'snapped' || this.phase === 'escaped'; }
}

/** 卖掉身上某一种鱼（或全部鱼） */
export function sellFish(g, fishId) {
  const f = ensureFish(g.save);
  let gain = 0;
  if (fishId) {
    const n = f.bag[fishId] || 0;
    if (!n || !FISH[fishId]) return 0;
    gain = n * FISH[fishId].price;
    delete f.bag[fishId];
  } else {
    for (const [id, n] of Object.entries(f.bag)) {
      if (n > 0 && FISH[id]) gain += n * FISH[id].price;
    }
    f.bag = {};
  }
  if (gain > 0) {
    g.give({ silver: gain });
    g.persist(true);
  }
  return gain;
}

/** 找一条能用来烹这道菜的鱼 ID */
export function fishForDish(s, dishId) {
  const d = FISH_DISHES[dishId], f = ensureFish(s);
  if (!d) return null;
  for (const [id, n] of Object.entries(f.bag)) {
    if (n <= 0 || !FISH[id]) continue;
    if (d.rare ? FISH[id].rare : (!FISH[id].rare && FISH[id].map === d.map)) return id;
  }
  // 珍稀鱼也可充作同水域常菜用料
  if (!d.rare) {
    for (const [id, n] of Object.entries(f.bag)) {
      if (n > 0 && FISH[id]?.map === d.map) return id;
    }
  }
  return null;
}

/** 酒肆烹鱼并当场食用（同时只留一种食效，替换先前的） */
export function cookFishDish(g, dishId) {
  const d = FISH_DISHES[dishId], s = g.save;
  if (!d) return false;
  const fid = fishForDish(s, dishId);
  if (!fid) { g.toast('身上没有合用的鱼'); return false; }
  if (s.silver < d.cost) { g.toast('银两不足'); return false; }
  const f = ensureFish(s);
  f.bag[fid]--;
  if (f.bag[fid] <= 0) delete f.bag[fid];
  s.silver -= d.cost;
  f.meal = { id: dishId, t: d.dur };
  g.buff('meal', d.dur, d.name);
  g.calc();
  g.audio.play('heal');
  g.toast(`享用「${d.name}」：${d.desc}`, 'gold');
  noteStat(g, 'meals');
  g.persist(true);
  return true;
}
