// 钓鱼状态机与酒肆鱼菜效果：蓄力抛竿 → 听水候漂 → 瞬息提竿 → 收放线与抖竿破劲
import { FISH, FISH_SPOTS, FISH_DISHES, FISHING_RULE as R, fishOfMap, formatWeight } from '../data/fishing.js';
import { COL } from '../data/arts.js';
import { T } from '../engine/fx.js';
import { noteStat } from './deeds.js';

export function ensureFish(s) {
  s.fish ??= { bag: {}, caught: {}, best: {}, meal: null };
  s.fish.bag ??= {};
  s.fish.caught ??= {};
  s.fish.best ??= {};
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
export function rollFish(mapId, rng = Math.random, rareChance = R.rareChance) {
  const list = fishOfMap(mapId);
  const rares = list.filter(([, f]) => f.rare);
  const commons = list.filter(([, f]) => !f.rare);
  const pool = rares.length && rng() < rareChance ? rares : commons;
  const [id, data] = pool[Math.floor(rng() * pool.length) % pool.length];
  return { id, ...data };
}

/**
 * 单次垂钓会话：
 * 1. cast  — 按住蓄力，松手落竿，金区触发「落竿如针」
 * 2. wait  — 听水候漂，偶有轻啄试探
 * 3. bite  — 咬钩瞬间提竿，前 0.55 秒触发「神钩破水」
 * 4. reel  — 鱼不挣扎时按住收线，水花预兆时放线卸力，内劲满时右键/E 抖竿
 */
export class FishingSession {
  constructor(g, spot, fishOverride) {
    this.g = g;
    this.spot = spot;
    this.fishOverride = fishOverride || null;
    this.fish = fishOverride || null;
    this.phase = 'cast';
    this.castPower = 0;
    this.castDir = 1;
    this.casting = false;
    this.perfectCast = false;
    this.perfectBite = false;
    this.streak = g._fishStreak || 0;
    this.wait = 0;
    this.nibbles = [];
    this.nibbleFx = 0;
    this.biteT = 0;
    this.biteElapsed = 0;
    this.progress = 0;
    this.tension = 0;
    this.qi = 0;
    this.fishPos = 50;
    this.fishVel = 0;
    this.fishTarget = 64;
    this.moveT = .5;
    this.surging = false;
    this.resistance = 'calm';
    this.tugT = R.calmFirst;
    this.stunT = 0;
    this.focusT = 0;
    this.onTime = 0;
    this.reelTime = 0;
    this.castFx = 0;
    this.joltFx = 0;
    this.callout = null;
    this.calloutSeq = 0;
    this.weight = 0;
    this.grade = 'normal';
    this.isFirstCatch = false;
    this.isNewRecord = false;
    this.note = '按住蓄力，松手落竿';
  }

  emitCallout(text, tone = 'gold') {
    this.callout = { text, tone, seq: ++this.calloutSeq };
  }

  releaseCast(powerOverride) {
    if (this.phase !== 'cast') return false;
    let p = powerOverride != null ? powerOverride : this.castPower;
    if (powerOverride == null && p < 14) p = 56;
    this.castPower = Math.max(0, Math.min(100, p));
    this.casting = false;
    this.perfectCast = this.castPower >= R.castSweet[0] && this.castPower <= R.castSweet[1];

    if (!this.fish) {
      const rareChance = (this.perfectCast ? R.perfectRareChance : R.rareChance) + Math.min(.09, this.streak * R.streakRareStep);
      this.fish = rollFish(this.spot.map, Math.random, rareChance);
    }

    const baseWait = R.waitMin + Math.random() * (R.waitMax - R.waitMin);
    this.wait = baseWait * (this.perfectCast ? .72 : 1);
    const nCount = Math.random() < .55 ? 2 : 1;
    this.nibbles = [];
    for (let i = 0; i < nCount; i++) {
      const t = Math.min(this.wait - .25, .45 + Math.random() * .5);
      if (t > .25) this.nibbles.push(t);
    }
    this.nibbles.sort((a, b) => b - a);
    this.phase = 'wait';
    this.castFx = 1;
    if (this.perfectCast) {
      this.emitCallout('落竿如针', 'gold');
      this.note = '落竿如针！静候浮漂沉下';
    } else {
      this.note = this.castPower >= 68 ? '落入深潭，静候浮漂' : this.castPower >= 38 ? '落入中流，静候浮漂' : '落入浅滩，静候浮漂';
    }
    this.g.audio.play('swing_fist', this.spot);
    this.g.audio.play('step_water', this.spot);
    return true;
  }

  hook() {
    if (this.phase === 'wait') {
      this.note = '鱼在试探，沉住气';
      return false;
    }
    if (this.phase !== 'bite') return false;
    this.perfectBite = this.biteElapsed <= R.perfectBite;
    this.phase = 'reel';
    this.progress = R.start + (this.perfectCast ? R.perfectCastBonus : 0) + (this.perfectBite ? R.perfectBiteBonus : 0);
    this.tension = 0;
    this.qi = this.perfectBite ? 42 : (this.perfectCast ? 20 : 0);
    this.fishPos = 50;
    this.fishVel = 0;
    this.fishTarget = 64;
    this.moveT = .5;
    this.surging = false;
    this.resistance = 'calm';
    this.tugT = R.calmFirst;
    this.stunT = 0;
    this.focusT = 0;
    this.onTime = 0;
    this.reelTime = 0;
    this.joltFx = 0;
    if (this.perfectBite) {
      this.emitCallout('神钩破水', 'gold');
      this.note = '神钩破水！按住收线';
      this.g.audio.play('parry', this.spot);
    } else {
      this.note = '中钩！鱼挣扎时松手';
      this.g.audio.play('pluck', this.spot);
    }
    return true;
  }

  /** 武侠「抖竿破劲」：内劲满时震鱼定身、推进进度并卸去线力 */
  jolt() {
    if (this.phase !== 'reel' || this.qi < 100) return false;
    this.qi = 0;
    this.stunT = R.joltStun;
    this.surging = false;
    this.resistance = 'calm';
    this.tugT = R.calmDuration[1];
    this.progress = Math.min(100, this.progress + R.joltProgress);
    this.tension = Math.max(0, this.tension - R.joltEase);
    this.joltFx = 1;
    this.emitCallout('抖竿破劲', 'jade');
    this.note = '抖竿破劲！趁势收线';
    this.g.audio.play('combo', this.spot);
    if (this.progress >= 100) this.land();
    return true;
  }

  step(dt, holding) {
    if (this.done) return;
    this.castFx = Math.max(0, this.castFx - dt * 2.2);
    this.nibbleFx = Math.max(0, this.nibbleFx - dt);
    this.joltFx = Math.max(0, this.joltFx - dt * 1.9);

    if (this.phase === 'cast') {
      if (holding) {
        this.casting = true;
        this.castPower += this.castDir * R.castSpeed * dt;
        if (this.castPower >= 100) {
          this.castPower = 100;
          this.castDir = -1;
        } else if (this.castPower <= 0) {
          this.castPower = 0;
          this.castDir = 1;
        }
        this.note = this.castPower >= R.castSweet[0] && this.castPower <= R.castSweet[1]
          ? '金区到了！松手落竿'
          : '松手抛竿，瞄准金区';
      } else if (this.casting) {
        this.releaseCast();
      }
      return;
    }

    if (this.phase === 'wait') {
      this.wait -= dt;
      while (this.nibbles.length && this.wait <= this.nibbles[0]) {
        this.nibbles.shift();
        this.nibbleFx = .48;
        this.note = '浮漂轻晃，再等等';
        this.g.audio.play('step_water', this.spot);
      }
      if (this.wait > 0) return;
      this.phase = 'bite';
      this.biteT = R.biteWindow;
      this.biteElapsed = 0;
      this.note = '咬钩了，快提竿！';
      this.g.audio.play('cue', this.spot);
      this.g.audio.play('step_water', this.spot);
      return;
    }

    if (this.phase === 'bite') {
      this.biteT -= dt;
      this.biteElapsed += dt;
      if (holding) this.hook();
      else if (this.biteT <= 0) {
        this.g._fishStreak = 0;
        this.end('escaped', '提竿晚了，鱼吐钩溜走了');
      }
      return;
    }

    // 鱼并非沿仪表上的轨道游动，而是交替挣扎、换气。水面先有预兆，
    // 强收才会拉紧线；及时松手卸力。保留鱼种差异、收线时间、内劲与鱼获规则。
    this.reelTime += dt;
    const diff = this.fish?.diff || 1;
    const style = this.fish?.style || 'calm';
    const randomRange = ([a,b]) => a + (b-a)*Math.random();
    if (this.stunT > 0) {
      this.stunT = Math.max(0,this.stunT-dt);
      this.surging = false;
      this.fishVel *= Math.pow(.05, dt);
    } else {
      this.tugT -= dt;
      if(this.tugT<=0) {
        if(this.resistance==='calm') {
          this.resistance='warning';
          this.tugT=R.warning;
          this.g.audio.play('step_water',this.spot);
        } else if(this.resistance==='warning') {
          this.resistance='surge';
          this.tugT=randomRange(R.surgeDuration);
          this.g.audio.play('cue',this.spot);
        } else {
          this.resistance='calm';
          this.tugT=randomRange(R.calmDuration)/(style==='king'?1.13:1);
        }
        this.moveT=0;
      }
      this.surging=this.resistance==='surge';
      this.moveT-=dt;
      if(this.moveT<=0) {
        const sign=this.fishPos>76?-1:this.fishPos<24?1:Math.random()<.5?-1:1;
        const span=(style==='calm'?16:style==='dart'?25:style==='lurk'?this.surging?35:8:30);
        this.fishTarget=Math.max(10,Math.min(90,this.fishPos+sign*(span+Math.random()*9)));
        this.moveT=this.surging?.55:1.1;
      }
      const maxV=(style==='calm'?22:style==='dart'?29:style==='lurk'?this.surging?34:12:32)*Math.sqrt(diff)*(this.surging?1.2:1);
      const wantV=Math.max(-maxV,Math.min(maxV,(this.fishTarget-this.fishPos)*3.2));
      this.fishVel+=(wantV-this.fishVel)*(1-Math.exp(-dt*(this.surging?7.5:5.2)));
    }
    this.fishPos=Math.max(7,Math.min(93,this.fishPos+this.fishVel*dt));

    const strong=this.surging && this.stunT<=0;
    if(holding && !strong) {
      this.onTime+=dt;
      this.focusT=Math.min(3,this.focusT+dt);
      const rate=(R.pullBase+(this.focusT/3)*R.pullStreakMax)/Math.pow(diff,.32);
      this.progress=Math.min(100,this.progress+rate*dt*(this.resistance==='warning'?.6:1));
      this.tension=Math.min(100,this.tension+(R.strainBase+R.strainDiff*diff)*dt);
      this.qi=Math.min(100,this.qi+R.qiFill*dt);
    } else if(holding) {
      this.focusT=0;
      this.tension=Math.min(100,this.tension+(R.strainSurge+R.strainDiff*diff)*dt);
    } else {
      this.focusT=Math.max(0,this.focusT-2.4*dt);
      this.tension=Math.max(0,this.tension-R.ease*dt);
      this.progress=Math.max(0,this.progress-(strong||this.resistance==='warning'?R.loseProgress*.16:R.loseProgress)*dt);
    }
    if(this.stunT>0) this.note='抖竿破劲！趁势收线';
    else if(this.surging||this.resistance==='warning'||this.tension>70) this.note='鱼在挣扎！松手放线';
    else if(this.qi>=100) this.note='内劲已满，按 E 抖竿';
    else this.note='鱼已缓劲，按住收线';

    if (this.tension >= 100) {
      this.g._fishStreak = 0;
      this.end('snapped', '强拉时鱼线崩断');
    } else if (this.progress <= 0) {
      this.g._fishStreak = 0;
      this.end('escaped', '放线太久，鱼脱钩了');
    } else if (this.progress >= 100) {
      this.land();
    }
  }

  end(phase, note) {
    this.phase = phase;
    this.note = note;
    if (phase !== 'caught') this.g.audio.play('deny');
  }

  land() {
    const g = this.g, f = ensureFish(g.save), { id, name, rare, wt } = this.fish;
    this.progress = 100;
    const [lo, hi] = wt || [4, 12];
    const onRatio = this.reelTime > 0 ? Math.min(1, this.onTime / this.reelTime) : 1;
    const bonus = (this.perfectCast ? .12 : 0) + (this.perfectBite ? .1 : 0) + Math.min(.1, this.streak * .02);
    const k = Math.max(0, Math.min(1, .2 + Math.random() * .48 + onRatio * .22 + bonus));
    this.weight = Math.max(lo, Math.round(lo + (hi - lo) * k));
    this.grade = rare || k >= .9 ? 'king' : k >= .72 ? 'big' : 'normal';
    this.isFirstCatch = !(f.caught[id] > 0);
    this.isNewRecord = this.weight > (f.best[id] || 0);
    if (this.isNewRecord) f.best[id] = this.weight;
    f.bag[id] = (f.bag[id] || 0) + 1;
    f.caught[id] = (f.caught[id] || 0) + 1;
    g._fishStreak = (g._fishStreak || 0) + 1;
    this.streak = g._fishStreak;

    this.end('caught', `钓到「${name}」· ${formatWeight(this.weight)}`);
    g.audio.play(rare || this.grade === 'king' ? 'jadeChime' : 'good');
    g.toast(`钓得「${name}」${formatWeight(this.weight)}`, rare || this.grade === 'king' ? 'gold' : '');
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
