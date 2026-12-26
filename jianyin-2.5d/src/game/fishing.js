// 钓鱼状态机与酒肆鱼菜效果：等漂沉 → 按一下提竿 → 绿按住、红松手，存档保留鱼获与食效
import { FISH, FISH_SPOTS, FISH_DISHES, FISHING_RULE as R, fishOfMap } from '../data/fishing.js';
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
  const pool = rares.length && rng() < R.rareChance ? rares : commons;
  const [id, data] = pool[Math.floor(rng() * pool.length) % pool.length];
  return { id, ...data };
}

/** 单次垂钓会话。只有一条规矩：绿的按住，红的松手 */
export class FishingSession {
  constructor(g, spot, fishOverride) {
    this.g = g;
    this.spot = spot;
    this.fish = fishOverride || rollFish(spot.map);
    this.phase = 'wait';   // wait | bite | reel | caught | snapped | escaped
    this.wait = R.waitMin + Math.random() * (R.waitMax - R.waitMin);
    this.biteT = 0;
    this.progress = R.start;
    this.tension = 0;
    this.surging = false;
    this.surgeT = R.calm[0];
    this.note = '等浮漂沉下去';
  }
  hook() {
    if (this.phase === 'wait') { this.note = '还没咬钩，再等等'; return false; }
    if (this.phase !== 'bite') return false;
    this.phase = 'reel';
    this.note = '钩住了，按住收线';
    this.g.audio.play('pluck', this.spot);
    return true;
  }
  step(dt, holding) {
    if (this.done) return;
    if (this.phase === 'wait') {
      this.wait -= dt;
      if (this.wait > 0) return;
      this.phase = 'bite';
      this.biteT = R.biteWindow;
      this.note = '咬钩了，快按！';
      this.g.audio.play('click');
      return;
    }
    if (this.phase === 'bite') {
      this.biteT -= dt;
      if (holding) this.hook();
      else if (this.biteT <= 0) this.end('escaped', '按晚了，鱼吐钩跑了');
      return;
    }
    const diff = this.fish.diff || 1;
    this.surgeT -= dt;
    if (this.surgeT <= 0) {
      this.surging = !this.surging;
      this.surgeT = this.surging ? R.surge[0] + R.surge[1] * diff : R.calm[0] + R.calm[1] * Math.random();
      this.note = this.surging ? '鱼在挣，松手！' : '鱼没劲了，按住！';
      this.g.audio.play(this.surging ? 'click' : 'pluck', this.spot);
    }
    if (this.surging && holding) this.tension += R.strain * dt;
    else this.tension = Math.max(0, this.tension - R.ease * dt);
    if (!this.surging) this.progress += (holding ? R.pull / Math.sqrt(diff) : -R.slack) * dt;
    if (this.tension >= 100) this.end('snapped', '红的时候没松手，线断了');
    else if (this.progress <= 0) this.end('escaped', '一直没收线，鱼跑了');
    else if (this.progress >= 100) this.land();
  }
  end(phase, note) {
    this.phase = phase;
    this.note = note;
    if (phase !== 'caught') this.g.audio.play('deny');
  }
  land() {
    const g = this.g, f = ensureFish(g.save), { id, name, rare } = this.fish;
    this.progress = 100;
    this.end('caught', `钓到「${name}」`);
    f.bag[id] = (f.bag[id] || 0) + 1;
    f.caught[id] = (f.caught[id] || 0) + 1;
    g.audio.play('good');
    g.toast(`钓得「${name}」`, rare ? 'gold' : '');
    noteStat(g, 'fishCaught');
    g.persist(true);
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
