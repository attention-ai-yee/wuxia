import { placeEntry } from './entry.js';
import { enterRealm, stepRealm, drawRealm, talkRealm, turnPage } from './realm.js';
import { ORDER_MATS } from '../data/training.js';
import { stepAffairs, helpFolk, askFolk, holdClock } from './folkLife.js';
import { hunterDown } from './favor.js';
import { drawPursuit, returnCargo } from './pursuit.js';
import { newRoad } from '../data/roads.js';
import { stepRoad, drawRoad, raidFall } from './roads.js';
import { TRAIL } from '../data/hero-motion.js';
import { watchSword } from './swordCarry.js';
import { artCost, cooldown, weaponFor } from './readiness.js';
import { SIGHT } from '../data/visibility.js';
import { Guide } from './guide.js';
import { drawPickups, drawFires } from './pickups.js';
import { weather, initWeather, stepWeather, setWeather, syncWeather, weatherInfo } from './weather.js';
import { wildlife } from './wildlife.js';
import { EMIT } from '../data/effects.js';
import { drawBell } from './bell.js';
import { drawGuard } from './guard.js';
import { prepareBook, discover, observe, notice } from './notebook.js';
import { ECHO, LIMIT } from '../data/summit.js';
import { repriseFall, reprisePoint, stepReprise } from './reprise.js';
import { collectReview, reviewOf } from './review.js';
import { makePlayer } from './player.js';
import { Arena } from './arena.js';
import { Flow } from './schools.js';
import { stepPost, drawPost } from './post.js';
import { stepZones } from './zones.js';
import { SCHOOLS } from '../data/schools.js';
import { timeBoss, recordBoss, seasoned } from './legacy.js';
import { ARENA } from '../data/lessons.js';
import { comfortableLook } from './comfort.js';
import { countOrder, breakOrder, offers, timer, enterOrder } from './orders.js';
import { eliteDraw, ash, promote } from './elites.js';
// 游戏主体：存档、地图切换、玩家操作、成长、每帧更新
import { useMedicine, regrow } from './medicine.js';
import { MEDICINE_RULE } from '../data/medicine.js';
import { HERBS } from '../data/materials.js';
import { addHerb, dropOre, herbAt, sellHerbs } from './materials.js';
import { beginCast, drawMarks, pressCloser, tryClose, missClose } from './combos.js';
import { Scenes } from './scenes.js';
import { enterTown, stepTown, pickWalkTarget, testTownStalls, useTownStall } from './town.js';
import { enterEncounters, stepEncounters, triggerEncounter, drawEncounters } from './encounters.js';
import { ARCH_POSTS, FORT_OPENING, SMALL_PROP } from '../data/scenery.js';
import { enterFishing, stepFishing, drawFishing, mealEffect } from './fishing.js';
import { stepDeeds, syncDeeds, noteHerbPick, noteKill, noteStat, deedDyeOf } from './deeds.js';
import { Quests } from './quests.js';
import { SIDE } from '../data/side.js';
import { T } from '../engine/fx.js';
import { A } from '../engine/assets.js';
import { makeMap, isBuilding, ATLAS, MAP_IDS } from '../data/maps.js';
import { SKILLS, INNER, WEAPONS, JADES, RESO, RESONANCE, COL, skillFactor, ART_RULE, xpNeed, reso, NEED_NAME } from '../data/arts.js';
import { foeXp, taleRate } from './growth.js';
import { MAIN, NPC, UNLOCK, BOSS, END, talk } from '../data/story.js';
import { Combat, scr } from './combat.js';
import { drawNock } from './archery.js';
import { CAST, ULT, normalAttack, dust } from './skills.js';
import { makeFoe, stepFoe, stepFoeCoord } from './foe.js';
import { breakSnare, stepPlayerSnare } from './foe_pair.js';
import { drawActor, drawHero } from './actor.js';
import { Loot } from './loot.js';
import { innerHp, innerRegen } from '../data/innerLevels.js';
import { prepareGear, worn, drop, weaponAtk } from './gear.js';
import { TIERS, GEAR_RULE } from '../data/gear.js';
import { dropMedicine } from './medicine.js';
import { prepareSets, stashSet, switchSet, fitSlots } from './sets.js';
import { fall, stepImpact } from './impact.js';
import { Paths } from './paths.js';
import { walk, guard } from './footwork.js';
import { INPUT } from '../data/timing.js';
import { TIER, PACE, MODE, DODGE, AIM, LEVEL, foeLevel, bossLevel } from '../data/rules.js';
import { isAutoAim, pickAutoTarget, pickGuardTarget, stepAim, idleFacing, cycleTarget, drawAimTarget } from './aim.js';
import { ACTIONS } from '../data/controls.js';
import { startEscort, stepEscort, endEscort, drawEscort } from './escort.js';
import { study } from './heartRoad.js';
import { receiveManual, studyManual, improve } from './training.js';
import { enterSites, openCamp, stepSites, restAt, depth } from './sites.js';
import { clamp, lerp, STRETCH } from '../engine/common.js';

const DASH = INPUT.dashDuration; // 闪避时长，速度先快后慢
/** 存档格式。改了格式就加一，旧行迹直接作废，不写兼容代码 */
export const SAVE = 6;
const ART_KEYS = [1, 2, 3, 4, 5, 6, 7, 8].map(n => ACTIONS['art' + n][1]);
export const NEW = () => ({ v: SAVE, road:newRoad(), name: '沈行舟', lv: 1, xp: 0, sp: 1, silver: 20, pill: 2, herbs: 0, herb: {}, ore: { shutie: 2, niupi: 1 }, skills: { luohan: 1, saotang: 1 }, hearts: { own: {}, on: {}, art: {} }, arenaRecords: {}, inners: { chunyang: 1 }, inner: 'chunyang', slots: ['luohan', 'saotang', null, null, null, null], sets: null, weapons: { fist: 0 }, weapon: 'fist', armed: false, jades: [], jade: null, main: 0, mainN: 0, flags: {}, side: {}, meds: {}, gear: null, secondary: null, tracked: null, escorts: 0, bounty: null, map: 'town', at: null, seen: ['town'], arenaBest: 0, best: {}, cycle: 0, book: {}, posts: {}, enc: null, fish: null, deeds: null, guide: null, time: 0 });
const COLLIDE = { ...SMALL_PROP, pine: .5, ginkgo: .45, bamboo: .75, bamboo2: .75, peach: .42, willow: .5, maple: .55, camphor: .6, lion: .6, well: .95, signpost: .25, table: .8, jars: .7, baskets: .6, millstone: .85, shrine: .5 };
// 正上正下时左右不翻面；正面与侧面之间留一点余量，沿着分界走不会来回跳
// 药丛的颜色：各味药看得出不同
const FACE = (a, dir) => { const c = Math.cos(dir), s = Math.sin(dir), edge = a.dir === 'side' ? .82 : .72; if (Math.abs(c) > .1) a.face = c > 0 ? 1 : -1; a.dir = s > edge ? 'front' : s < -edge ? 'back' : 'side'; };

export class Game {
  constructor(view, audio, createMap = makeMap) { this.createMap = createMap; this.loot = new Loot(this); this.quests = new Quests(this); this.scenes = new Scenes(this); this.school = new Arena(this); this.flow = new Flow(this); this.guide = new Guide(this); this.paths = new Paths(this); this.view = view; this.fx = view.fx; this.audio = audio; this.foes = []; this.npcs = []; this.glows = []; this.time = 0; this.hurtV = 0; this.paused = true; this.initCombat(); this.keys = new Set(); this.mouse = { x: 0, y: 0 }; this.toasts = []; this.buffs = {}; this.banner = null; }
  // ---------- 开局与存档 ----------
  start(save, slot) {
    this.rematch = this.kit = null;
    this.guide.reset(); this.initCombat(); this.src = null; prepareBook(save); prepareSets(save);
    this.keys.clear(); this.mouse.l = this.mouse.r = false;
    this.buffs = {}; this.want = null; this.offers = null; this.save = save; this.slot = slot; const s = save;
    this.loot.start(s);
    this.player = makePlayer(s);
    prepareGear(s); this.calc();
    this.player.hp = this.stats.maxHp;
    this.player.qi = this.stats.maxQi;
    this.player.dashN = this.stats.dashes;
    this.enter(s.map, s.at, true); this.paused = false;
    if (s.guide) this.guide.begin(s.guide);
  }
  persist(quiet) { if (this.rematch || this.arena || this.escort || this.quests.duel) return; const s = this.save; stashSet(s); s.time = Math.round(s.time); s.at = this.map.safe || !this.foes.some(f => f.aggro && !f.dead) ? [this.player.x, this.player.z] : s.at; s.map = this.map.id; s.when = Date.now(); s.v = SAVE; try { localStorage.setItem('jianyin25-' + this.slot, JSON.stringify(this.loot.snapshot(s))); if (!quiet) this.toast('已存档'); } catch { this.toast('存档失败：浏览器禁止了本地存储'); } }
  calc() {
    const s = this.save, inn = INNER[s.inner], w = WEAPONS[s.armed ? s.weapon : this.fistWeapon()], ref = s.weapons[s.armed ? s.weapon : this.fistWeapon()] || 0, j = JADES[s.jade] || {}, p = this.player;
    const level = s.inners[s.inner] || 1, q = worn(s), ml = mealEffect(s, this.buffs);
    const maxHp = innerHp(s.lv, inn, level, q), low = this._low = p.hp < maxHp * .4;
    const base = 11 + s.lv * 2.3, weapon = weaponAtk(w, ref);
    const wine = this.buffs.wine ? 1.1 : 1;
    this.statParts = { base, weapon, w, ref, q, ml, wine, low: !!(j.rage && low) };
    this.stats = { maxHp, maxQi: Math.round(90 + s.lv * 4 + (j.qi || 0) + q.qi), atk: (base + weapon + q.atk) * (1 + q.atkMul), def: Math.min(GEAR_RULE.cap.def, Math.min(.4, s.lv * .009) + q.def), crit: .08 + (w.crit || 0) + (j.crit || 0) + q.crit, dmg: (1 + (j.dmg || 0) + q.dmg) * wine * (1 + (ml.dmg || 0)) * (j.rage && low ? 1 + j.rage : 1), leech: (w.leech || 0) + q.leech, regen: innerRegen(inn, level, q, ml), cdr: 1 - Math.min(GEAR_RULE.cap.cdr, (j.cdr || 0) + q.cdr), speed: 5.1 * (1 + (j.speed || 0) + q.speed + (ml.speed || 0)), dash: 1.5 * (1 - (j.dash || 0) - q.dash) * (SCHOOLS[s.inner]?.dash || 1), hpRegen: (j.hpRegen || 0) + (ml.hpRegen || 0), parry: .2 * (inn.parry || 1), dashes: 1 + (s.cycle ? DODGE.learn.length : DODGE.learn.filter(q => s.main >= q.main).length) };
    if (p) { p.dye = deedDyeOf(s) || TIERS[s.gear.on.body?.tier || 0].dye || undefined; p.hp = Math.min(p.hp, this.stats.maxHp); p.qi = Math.min(p.qi, this.stats.maxQi); }
  }
  qiRegen() { return this.stats.regen * this.flow.regen() * (this.player.guard ? .2 : 1); }
  walkSpeed() {
    const p = this.player;
    return this.stats.speed * ((p.snare > 0 ? .15 : 1) * (p.guard ? .4 : p.chill > 0 ? .65 : 1)) * (this.buffs.lingbo ? 1.55 : 1);
  }
  fistWeapon() { const w = this.save.weapons; return Object.keys(w).filter(k => WEAPONS[k].kind === 'fist').sort((a, b) => WEAPONS[b].atk - WEAPONS[a].atk)[0] || 'fist'; }
  kind() { return WEAPONS[this.save.armed ? this.save.weapon : 'fist'].kind; }
  sk(id) {
    return SKILLS[id].mul * skillFactor(id, this.save.skills[id] || 1);
  }
  innerColor() { return INNER[this.save.inner].color; }
  // ---------- 地图 ----------
  async travel(id, at) { if (this.moving || this.rematch || this.arena) return; if (this.save.main < UNLOCK[id]) { this.toast('后山有白衣剑谢孤鸿守着，胜过他才能过去'); return; } this.moving = true; this.ui.fade(true); await wait(420); await this.need?.(id); turnPage(this); this.enter(id, at); this.persist(true); await wait(120); this.ui.fade(false); this.moving = false; }
  enter(id, at, resume = false) {
    this.loot.gather();
    this.roadView=this.retreating=null;
    delete this.save.flags.huntWarned;
    this.quests.duel = null;
    const m = this.map = this.createMap(id), s = this.save; this.view.load(m); s.map = id; if (!s.seen.includes(id)) s.seen.push(id);
    this.shots = []; this.zones = []; this.queue = []; this.boss = null; this.arena = null; this.mapZone = null; this.pin = this.trail = null; endEscort(this); this.cine = false; this.foePair = null; this.flow.reset(); this.pairCd = 1.5; this.pairLog = []; this.buildColliders(); this.paths.reset();
    const p = this.player, moved = placeEntry(this,p,at,resume); if(resume&&moved) s.at=[p.x,p.z]; p.gy = this.view.ground(p.x, p.z); p.act = null; p.hide = false; p.faceHold = 0; p.comboFoe = null; p.readyFor = 0; p.drawAmount = p.motion = undefined; p.autoTarget = p.autoFocus = null; p.impact = null; p.lock = null; this.entry = [p.x, p.z];
    this.foes = []; const deep = depth(m); for (const [k, x, z, n, levelAt] of m.spawns) { const lv = this.foeLv() + Math.round(deep(...(levelAt || [x, z])) * LEVEL.deep); for (let i = 0; i < n; i++) { const f = makeFoe(k, x + (i - (n - 1) / 2) * 1.6, z + (i % 2) * 1.2, lv); seasoned(this.save, f); this.place(f, f.x, f.z); f.hx0 = f.x; f.hz0 = f.z; this.foes.push(f); } }
    this.spawnBoss();
    enterOrder(this); enterSites(this);
    this.npcs = m.npcs.map((n, i) => { const d = NPC[n.id] || {}; const q = { sheet: n.sprite || d.sheet, name: n.name || d.name, role: d.role, dye: d.dye, talk: d.role ? n.id : null, x: n.x, z: n.z, hx0: n.x, hz0: n.z, roam: n.roam, face: i % 2 ? 1 : -1, dir: 'side', dist: 0, pose: 'idle', wait: 1 + i % 4, rad: .4 }; this.place(q, q.x, q.z); return q; });
    enterTown(this);
    enterEncounters(this);
    enterFishing(this);
    enterRealm(this);
    this.herbs = m.herbs.map((h, i) => ({ ...h, idx: i, kind: herbAt(id, i), on: true })); for (const h of this.herbs) this.place(h, h.x, h.z); this.chests = m.chests.map(c => ({ ...c, open: !!s.flags['chest_' + c.id] })); for (const c of this.chests) this.place(c, c.x, c.z);
    syncDeeds(this);
    this.view.setDistance(this.ui.set.cameraSize,true);
    this.view.look(p.x, p.gy, p.z - 1.6, 0, true); this.view.occlude([p], 0, true); this.banner = { name: m.name, sub: m.sub, t: 0 }; this.audio.music(m.music); this.audio.ambient(m.id); initWeather(this); this.calc(); this.near = null;
  }
  openCamp(c) { openCamp(this, c); }
  setWeather(id, instant = false) { return setWeather(this, id, instant); }
  syncWeather() { syncWeather(this); }
  weatherInfo() { return weatherInfo(this); }
  foeLv() { return foeLevel(this.map.lv || 1, this.save.cycle); }
  spawnBoss() { const m = MAIN[this.save.main]; if (m?.type === 'boss' && m.map === this.map.id && this.map.boss) { const b = this.map.boss, f = makeFoe(b.kind, b.x, b.z, bossLevel(this.map.lv || 1, this.save.cycle), { base: this.foeLv() }); seasoned(this.save, f); this.place(f, f.x, f.z); f.hx0 = f.x; f.hz0 = f.z; f.face = -1; this.foes.push(f); } }
  buildColliders() {
    this.cols = []; for (const p of this.map.props) { if (p.float || p.k === 'hills' || p.k === 'angling' || p.k === 'bush' || p.k === 'bank') continue; const c = { x: p.x, z: p.z };
      if (p.pass) {
        for (const [a, b] of [[0, FORT_OPENING[0]], [FORT_OPENING[1], 1]]) {
          this.cols.push({ x: p.x + (a + b - 1) * p.w / 2, z: p.z - .8, hw: (b - a) * p.w / 2, z0: p.z - 1.6, z1: p.z + .1 });
        }
        continue;
      }
      if (isBuilding(p.k)) Object.assign(c, { hw: p.w * .46, z0: p.z - 3.6, z1: p.z + .1 }); else if (p.k === 'archway') { for (const dx of ARCH_POSTS) this.cols.push({ x: p.x + dx * p.w, z: p.z, r: .42 }); continue; } else if (p.k === 'lanterns') { for (const s of [-1, 1]) this.cols.push({ x: p.x + s * p.w * .43, z: p.z, r: .25 }); continue; } else if (['rail', 'fence', 'quay'].includes(p.k)) Object.assign(c, { hw: p.w * .5, z0: p.z - .15, z1: p.z + .15 }); else if (['stall', 'teastall', 'umbrella', 'cart', 'herbcart', 'dock', 'drying_rack', 'wash_steps', 'tent', 'tower', 'weapons', 'cage', 'hay', 'pavilion'].includes(p.k)) Object.assign(c, { hw: p.w * .42, z0: p.z - 1.1, z1: p.z + .1 }); else if (p.k === 'rock' || p.k === 'rocks' || p.k === 'ruin') { c.hw = p.w * .4; c.z0 = p.z - .7; c.z1 = p.z + .05; } else c.r = (COLLIDE[p.k] || .5) * (p.s || 1); this.cols.push(c); }
    this.grid = new Map(); for (const c of this.cols) { const r = (c.hw || c.r) + 1, z0 = (c.z0 ?? c.z - c.r) - 1, z1 = (c.z1 ?? c.z + c.r) + 1; for (let i = Math.floor((c.x - r) / 4); i <= Math.floor((c.x + r) / 4); i++) for (let j = Math.floor(z0 / 4); j <= Math.floor(z1 / 4); j++) { const k = i * 1000 + j; (this.grid.get(k) || this.grid.set(k, []).get(k)).push(c); } }
  }
  nearCols(x, z) { return this.grid.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)) || []; }
  solidAt(x, z) { for (const c of this.nearCols(x, z)) if (c.hw ? c.hw > 1.6 && Math.abs(x - c.x) < c.hw && z > c.z0 && z < c.z1 - .2 && c.z1 - c.z0 > .5 : Math.hypot(x - c.x, z - c.z) < c.r * .7) return true; return false; }
  walkable(x, z, fromY) { const m = this.map; if (Math.abs(x - m.ox) > m.w / 2 - .6 || Math.abs(z - m.oz) > m.d / 2 - .6) return false; const y = this.view.ground(x, z); if (y < (m.water ? m.water.y + .25 : -.7) || m.rise?.(x, z) > .8) return false; return fromY === undefined || Math.abs(y - fromY) < .5; }
  tryPos(a, x, z) { const r = a.rad || .4; for (const c of this.nearCols(x, z)) { if (c.hw) { const cx = clamp(x, c.x - c.hw, c.x + c.hw), cz = clamp(z, c.z0, c.z1), d = Math.hypot(x - cx, z - cz); if (d < r) { if (d < 1e-4) { z = Math.abs(z - c.z1) < Math.abs(z - c.z0) ? c.z1 + r : c.z0 - r; } else { x = cx + (x - cx) / d * r; z = cz + (z - cz) / d * r; } } } else { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), R = c.r + r; if (d < R && d > 1e-4) { x = c.x + dx / d * R; z = c.z + dz / d * R; } } } return [x, z]; }
  /** 带碰撞与坡度限制的移动，返回是否真的动了 */
  move(a, dx, dz) {
    const l = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(l / .25)); let moved = false; for (let i = 0; i < n; i++) { const y = this.view.ground(a.x, a.z), sx = dx / n, sz = dz / n; for (const [mx, mz] of [[sx, sz], [sx, 0], [0, sz]]) { if (!mx && !mz) continue; const [x, z] = this.tryPos(a, a.x + mx, a.z + mz), ll = Math.hypot(mx, mz) || 1; if (this.walkable(x, z, y) && this.walkable(x + mx / ll * .3, z + mz / ll * .3, y + (this.view.ground(x, z) - y) * .5)) { if (Math.hypot(x - a.x, z - a.z) > ll * .15) moved = true; a.x = x; a.z = z; break; } } } return moved;
  }
  place(a, x, z) { for (let r = 0; r < 9; r += .5) for (let i = 0; i < (r ? 12 : 1); i++) { const px = x + Math.cos(i / 12 * 6.283) * r, pz = z + Math.sin(i / 12 * 6.283) * r, [qx, qz] = this.tryPos(a, px, pz); if (Math.hypot(qx - px, qz - pz) < .02 && this.walkable(px, pz)) { a.x = px; a.z = pz; a.gy = this.view.ground(px, pz); return true; } } a.x = x; a.z = z; a.gy = this.view.ground(x, z); return false; }
  dashTo(x, z) { const p = this.player, ox = p.x, oz = p.z; for (let t = 1; t > 0; t -= .1) { const px = lerp(ox, x, t), pz = lerp(oz, z, t); if (this.walkable(px, pz) && !this.solidAt(px, pz) && Math.abs(this.view.ground(px, pz) - p.gy) < 2) { p.x = px; p.z = pz; p.gy = this.view.ground(px, pz); return; } } }
  // ---------- 成长 ----------
  gainXp(n) {
    const s = this.save, before = s.lv;
    if (before >= LIMIT) return;
    s.xp += Math.round(n);
    while (s.lv < LIMIT && s.xp >= xpNeed(s.lv)) {
      s.xp -= xpNeed(s.lv);
      s.lv++;
    }
    if (s.lv === before) return;
    if (s.lv >= LIMIT) s.xp = 0;

    // 同一笔历练只报一次，跨过的修为和武学栏照给。
    const earned = (s.lv - before) * LEVEL.sp;
    s.sp += earned;
    const from = s.slots.length;
    if (fitSlots(s)) {
      const keys = s.slots.slice(from).map((_, i) => this.controls.name('art' + (from + i + 1)));
      this.toast('新开武学栏　' + keys.join('、'), 'gold');
    }
    this.calc();
    const p = this.player;
    p.hp = this.stats.maxHp;
    p.qi = this.stats.maxQi;

    // 首领和拆招可能在同一帧各升一重，合报修为，只放一次声光。
    const prev = this.toasts.find(t => !t.t && t.level === before);
    const total = (prev?.earned || 0) + earned;
    const label = `第 ${s.lv} 重　修为 +${total}`;
    if (prev) {
      Object.assign(prev, { s: label, level: s.lv, earned: total });
      return;
    }
    this.toast(label, 'gold', { level: s.lv, earned });
    this.audio.play('good');
    this.fx.spawn({ type: T.LOTUS, x: p.x, y: p.gy + .08, z: p.z, w: 5, grow: 1.4, life: 1.2, color: COL.gold });
    this.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .1, z: p.z, w: 1, grow: 7, life: .8, color: COL.gold });
    this.tip('level');
  }
  give(o, where) {
    const s = this.save;
    if (o.silver) { s.silver += o.silver; this.toast(`银两 +${o.silver}`); this.audio.play('coins'); }
    if (o.pill) { s.pill += o.pill; this.toast(`金创药 +${o.pill}`); }
    if (o.herbs) { s.herbs += o.herbs; this.toast(`草药 +${o.herbs}`); }
    if (o.item) {
      if (s.jades.includes(o.item) || this.loot.ground.some(d => d.jade === o.item)) this.give({ silver: 120 });
      else if (where) this.loot.scatter({ jade: o.item }, where);
      else {
        s.jades.push(o.item);
        if (!s.jade) s.jade = o.item;
        this.toast(`得玉佩「${JADES[o.item].name}」`, 'gold');
        this.calc();
      }
    }
    if (o.weapon) this.giveWeapon(o.weapon, where);
    if (o.book) this.learn(o.book);
    if (o.inner) this.learnInner(o.inner);
  }
  learn(id) { const s = this.save; if (s.skills[id]) { s.sp++; this.toast(`重温《${SKILLS[id].name}》，修为 +1`); return; } if (receiveManual(this,id)) return; s.skills[id] = 1; const i = s.slots.indexOf(null); if (i >= 0) s.slots[i] = id; this.audio.play('learn'); this.ui.scroll('习得武学', SKILLS[id].name, id, SKILLS[id].desc, i >= 0 ? `已放入 ${i + 1} 号位` : '按 '+this.controls.name('arts')+' 打开武学，调整招式栏'); }
  learnInner(id) {
    const s = this.save;
    if (s.inners[id]) { s.sp += 2; return; }
    if (receiveManual(this,id)) return;
    s.inners[id] = 1;
    this.audio.play('learn');
    const arts = Object.keys(RESO).filter(k => k.startsWith(id + '+'))
      .map(k => SKILLS[k.split('+')[1]].name);
    this.ui.scroll('习得内功', INNER[id].name, id, INNER[id].desc,
      arts.length ? '可搭配「' + arts.join('」「') + '」' : '');
  }
  giveWeapon(id, where) {
    const s = this.save;
    if (id in s.weapons || this.loot.ground.some(d => d.weapon === id)) return this.give({ silver: 150 });
    if (where) return this.loot.scatter({ weapon: id }, where);
    s.weapons[id] = 0; const w = WEAPONS[id]; this.toast(`得兵器「${w.name}」`, 'gold'); if (w.kind !== 'fist' && (s.weapon === 'fist' || w.kind === WEAPONS[s.weapon].kind && w.atk > WEAPONS[s.weapon].atk)) { s.weapon = id; s.armed = true; } this.calc(); }
  studyArt(id) { return studyManual(this,id); }
  upgrade(kind,id,expected) { return improve(this,kind,id,expected); }
  sellHerbs() { const s = this.save; if (!s.herbs) { this.toast('身上没有草药'); return; } this.give({ silver: sellHerbs(s) }); }
  rest(here) { this.ui.fade(true); setTimeout(() => { const p = this.player; p.hp = this.stats.maxHp; p.qi = this.stats.maxQi; p.poison = p.burn = 0; this.audio.play('heal'); this.ui.fade(false); this.toast(here ? '伤势痊愈' : '一夜好眠'); this.persist(true); }, 500); }
  buff(id, t, name) { this.buffs[id] = { t, max: t, name }; }
  // ---------- 主线 ----------
  advance() {
    const s = this.save, was = s.main;
    s.main++; s.mainN = 0;
    const step = DODGE.learn.find(q => q.main === s.main);
    if (step) {
      this.calc();
      this.player.dashN = this.stats.dashes;
      // 补满时清掉上次进度，避免下一次闪避刚用就恢复。
      this.player.dashCd = 0;
      this.ui.scroll('领悟身法', step.name, 'lingbo', `${step.from}，能连着闪避${'一两'[this.stats.dashes - 1]}次。`, '按 ' + this.controls.name('dash') + ' 闪避');
    }
    const stage = LEVEL.stage[was];
    const level = stage ? foeLevel(stage, s.cycle) : s.lv;
    this.gainXp(xpNeed(level) * taleRate(s, MAIN[was], stage));
    const m = MAIN[s.main];
    if (m) { this.toast(`目标　${m.title}`, 'gold'); this.audio.play('page'); }
    this.spawnBoss();
    this.persist(true);
  }
  progress(type, kind) {
    if (this.rematch || this.escort || this.arena || this.quests.duel) return;
    const s=this.save, m=MAIN[s.main];
    if (m && m.type===type && m.map===this.map.id) {
      if (++s.mainN >= m.n) this.advance();
    }
  }
  marker() { if(this.rematch || this.arena) return null; if(this.guide.active) return this.guide.trainer; const m = MAIN[this.save.main]; if (!m) return null; if (m.map !== this.map.id) { const path = this.route(this.map.id, m.map), e = path && this.map.exits.find(e => e.to === path); return e ? { x: e.x, z: e.z, exit: true } : null; } if (m.type === 'talk') { const n = this.npcs.find(n => n.talk === m.to); return n && { x: n.x, z: n.z }; } if (m.type === 'boss') { const f = this.foes.find(f => f.kind === m.to && !f.dead); return f && { x: f.x, z: f.z }; } const list = (m.type === 'herb' ? this.herbs.filter(h => h.on) : this.foes.filter(f => !f.dead && !f.boss)); let b = null, d = 1e9; for (const q of list) { const e = Math.hypot(q.x - this.player.x, q.z - this.player.z); if (e < d) { d = e; b = q; } } return b && { x: b.x, z: b.z }; }
  route(a, b) { const G = { town: ['grove', 'temple', 'valley'], grove: ['town', 'fort'], valley: ['town'], fort: ['grove'], temple: ['town', 'wudang'], wudang: ['temple', 'snow'], snow: ['wudang'] }, q = [[a]], seen = new Set([a]); while (q.length) { const p = q.shift(), l = p[p.length - 1]; if (l === b) return p[1]; for (const n of G[l]) if (!seen.has(n)) { seen.add(n); q.push([...p, n]); } } return null; }
  bountyOffers() {
    const key=this.save.main+'-'+this.save.lv;
    if(!this.offers || this.offersAt!==key) {
      this.offersAt=key;
      this.offers=offers(this.save, UNLOCK);
    }
    return this.offers;
  }
  promote(f,id) { promote(f,id); }
  orderAction(type) { if(type!=='fist') breakOrder(this,'fist'); }
  claimBounty() { const b = this.save.bounty; if (!b || b.failed || b.k<b.n) return; this.save.bounty = null; this.offers = null; this.give({ silver: b.silver }); this.quests.grant(ORDER_MATS[b.map]); this.gainXp(b.xp); this.save.sp++; this.toast('修为 +1', 'gold'); noteStat(this, 'bounties'); this.persist(true); }
  ending() { this.save.flags.end = 1; this.persist(true); setTimeout(() => this.ui.ending(), 900); }
  tip(k) { if(this.guide.active) return; const key=id=>this.controls.name(id);
    const tips = {
      skill: key('skills') + ' 出招，' + key('arts') + ' 调整武学。',
      weapon: key('arm') + ' 切换空手和兵器。刀剑招式会自动拔刃。',
      inner: key('arts') + ' 研习或换内功，' + key('notebook') + ' 看共鸣。',
      level: '按 ' + key('arts') + ' 分配修为。',
      parry: '弹反后，按住格挡也能点普攻反击。',
      close: '破绽已现，按 ' + key('closes') + ' 接招。'
    };
    if (this.save.flags['tip_' + k]) return;
    this.save.flags['tip_' + k] = 1;
    this.toast(tips[k], 'tip');
  }
  toast(s, c = '', extra) {
    this.toasts.push({ s, c, t: 0, ...extra });
    if (this.toasts.length > 6) this.toasts.shift();
  }
  // ---------- 护镖 ----------
  startEscort(kind) { return startEscort(this, kind); }
  stepEscort(dt) { stepEscort(this, dt); }
  // ---------- 论剑台 ----------
  startArena() { this.school.start(); }
  stepArena(dt) { this.school.update(dt); }
  // ---------- 敌我生死 ----------
  attackers() { let n = 0; for (const f of this.foes) if (f.act && !f.dead) n++; return n; }
  maxAttackers() { return 1 + PACE.crowd.filter(lv => this.save.lv >= lv).length; }
  get mode() { return MODE[this.ui.set.diff] || MODE[1]; }
  bossStart(f) { this.boss = f; f.kit = { pill: this.save.pill, meds: { ...this.save.meds } }; f.lowest = f.hp; f.elapsed = 0; f.wounded = false; this.banner = { name: f.name.split('·').pop().trim(), sub: f.title, t: 0, boss: true }; this.audio.music(['xie', 'master'].includes(f.kind) ? 'summit' : 'encounter'); this.audio.play('rage', f); f.say = { s: BOSS[f.kind]?.open || '', t: 0 }; f.rest = 1.8; }
  killFoe(f, o) {
    if (f.dead) return; if (o.type !== 'dot') this.freeze = Math.max(this.freeze, .085); f.dead = true; f.hp = 0; f.deadT = 0; f.act = null; f.hidden = false; this.audio.play('fall', f); if (f.boss) this.audio.play('ult', f, { v: -3, rate: .85 });
    fall(this, f, o);
    if (f.hunter) { hunterDown(this); return; }
    if (f.courier) { returnCargo(this,f.courier); return; }
    if (f.raid) { raidFall(this,f); return; }
    if (!f.minion && !f.dummy && !f.practice) this.flow.onKill();
    if (this.rematch) return repriseFall(this, f);
    notice(this,f,true);
    recordBoss(this,f);
    noteKill(this,f);
    if (this.arena) this.school.kill(f);
    if (f.duel) { this.quests.settle(true); return; }
    if (f.elite) ash(this,f);
    if (f.site) {
      const site = this.sites.find(q => q.id === f.site);
      if (site) site.lastFall = { x: f.x, z: f.z };
    }
    countOrder(this,f);
    this.quests.kill(f);
    this.gainXp(foeXp(this, f));
    if (f.silver && !f.minion) { const n = Math.round(f.silver * (.7 + Math.random() * .6) * (f.boss ? 1 : 1 + f.lv * .08)); this.save.silver += n; this.text(f.x, f.gy + 1.6, f.z, `银 +${n}`, { c: '#ecd28a' }); this.audio.play('coins', f, { v: -3 }); }
    if (!f.minion && !this.arena) {
      dropMedicine(this, f);
      dropOre(this, f);
      const dropped = drop(this, f.boss ? 'boss' : f.elite ? 'elite' : 'foe', this.escort ? null : f);
      // 营地清完与主线首领随事件一次存妥。中途打掉的装备要先收进行迹。
      if (dropped && !f.boss && (!f.site || this.foes.some(q => q.site === f.site && !q.dead)))
        this.persist(true);
    }
    if (!f.boss) this.progress('kill', f.kind);
    if (f.boss) { this.slow = 1.1; this.view.shake = 1.2; for (const q of this.foes) if (q.minion && !q.dead) this.killFoe(q, {}); if (this.boss === f) this.boss = null; if (this.arena) return; this.audio.music(this.map.music); const m = MAIN[this.save.main]; if (m?.type === 'boss' && m.to === f.kind) { collectReview(this, reviewOf(this, f)); this.cine = true; setTimeout(() => { const B = BOSS[f.kind]; this.ui.dialogue(B.pages.map(([who, say]) => ({ who, say })), null, () => this.scenes.fate(f.kind, () => { this.cine = false; B.reward(this, f); this.save.sp += 2; this.advance(); })); }, 1900); } }
  }
  playerDown() {
    if (this.rematch) {
      Object.assign(this.player, { hp: 0, act: null, deadT: 0 });
      this.audio.play('fall', this.player);
      return;
    }
    if (this.school.survive()) return; breakOrder(this,'alive'); if (this.quests.duel) { this.quests.settle(false); return; }
    this.loot.gather();
    const p = this.player; this.kit = this.boss?.kit; if (this.kit) this.kit.review = reviewOf(this, this.boss); p.hp = 0; p.act = null; p.deadT = 0; this.slow = .8; this.audio.play('stagger', p, { rate: .75 }); this.audio.play('fall', p); this.audio.music(null); setTimeout(() => this.ui.death(), 1600); }
  revive() { if (this.arena) { this.school.leave(); this.player.inv=2; return; } const p = this.player, s = this.save; const l = Math.round(s.silver * .08); s.silver -= l; if (l) this.toast(`遗失银两 ${l}`); const kit = this.kit; this.kit = null; if (kit) { s.pill = Math.max(s.pill, kit.pill); for (const k in kit.meds) s.meds[k] = Math.max(s.meds[k] || 0, kit.meds[k]); this.toast('这一战用掉的药已补回'); }   // 首领难打，重来时不必先去攒药
    p.hp = this.stats.maxHp; p.qi = this.stats.maxQi; p.rage = 0; p.poison = p.burn = p.shield = 0; this.enter(this.map.id, this.entry); p.inv = 2; collectReview(this, kit?.review); }
  // ---------- 操作 ----------
  act(o) {
    const p = this.player;
    p.act = { t: 0, wind: 0, ...o };
    const art = SKILLS[this.src?.id];
    if (art?.type === 'fist' || art?.type === 'finger') p.act.freeHand = true;
    if (o.inv) p.inv = Math.max(p.inv || 0, o.inv);
    p.facing = p.aim;
    p.holdAim = p.aim;
    p.faceHold = AIM.hold;
    FACE(p, p.facing);
    p.dir = 'side';
    if (o.leap) {
      const [x, z] = [p.x + o.leap.dx, p.z + o.leap.dz];
      p.leap = { x0: p.x, z0: p.z, x, z, T: o.leap.t, h: o.leap.h, t: 0 };
    }
  }
  aimPoint(max) { const p = this.player, m = this.aimAt, dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d, max) / d; let x = p.x + dx * k, z = p.z + dz * k; if (!this.walkable(x, z) || Math.abs(this.view.ground(x, z) - p.gy) > 2.2) { x = p.x; z = p.z; } return { x, z }; }
  canAct() { const p = this.player; return !this.rematch?.result && p.hp > 0 && !this.cine && !(p.hurt > 0) && !(p.dashT > 0) && (!p.act || p.act.normal && p.act.t > p.act.wind + .03); }
  pressArt(i) {
    const p = this.player, id = this.save.slots[i];
    // 只给玩家主动按下的键回音，预输入重试和自动收尾不能每帧报冷却。
    if (id && this.canAct() && p.cds[id] > INPUT.ready) {
      const label = SKILLS[id].name + ' 还需 ' + cooldown(p.cds[id]) + ' 息';
      this.text(p.x, p.gy + 2.6, p.z, label, { c: '#d8ccb4', input: true });
    }
    this.cast(i);
  }
  cast(i) {
    const p = this.player, s = this.save, id = s.slots[i];
    if (!id || !s.skills[id] || p.hp <= 0 || this.cine) return;
    const busy = !this.canAct() && !this.flow.swift();
    if (busy || p.cds[id] > 0) {
      if (busy || p.cds[id] <= INPUT.ready) this.want = { k: 'cast', i, id, t: INPUT.skill };
      return;
    }
    const d = SKILLS[id], cost = artCost(this, d);
    if (d.need) {
      const have = weaponFor(s, d.need);
      if (!have) { this.toast(`「${d.name}」需要${NEED_NAME[d.need]}`); return; }
      if (s.weapon !== have || !s.armed) {
        s.weapon = have;
        s.armed = true;
        this.calc();
        this.audio.play('draw', p);
      }
    }
    if (!this.flow.cost(cost, true)) { this.text(p.x, p.gy + 2.6, p.z, this.flow.has('nimai') ? '逆脉气血不足' : '内力不足', { c: '#8fc7d8', input: true }); this.audio.play('deny'); return; }
    if (this.texts.some(t => t.input)) this.texts = this.texts.filter(t => !t.input);
    this.want = null; this.school.spend(); this.orderAction(d.type === 'blade' ? this.kind() : d.type); p.qi = Math.max(0, p.qi - cost); p.cds[id] = d.cd * this.stats.cdr; p.combatT = 4; const r = this.guide.plain ? null : reso(s.inner, id);
    if(r) discover(this,id);
    this.text(p.x, p.gy + 3, p.z, r ? r[0] : d.name, { c: r ? '#ffd76a' : '#fff4dc', big: true, slow: true }); const src = this.src = beginCast(this, id), twice = this.flow.spend(src, cost);
    CAST[id](this, p, r);
    if (src.sun && this.flow.has('yiqi') && p.act) p.act.super = true;
    if (twice) this.after((p.act?.dur || .3) + .05, () => { if (p.hp > 0 && !(p.dashT > 0)) CAST[id](this, p, r); }); this.src = null; this.stage(d, p.act?.wind ?? 0, r && INNER[s.inner].color);
  }
  /** 所有武学共用的三段：聚气（手上光团、脚下收束的气环）、出手（一闪、震屏）、消散（各招式自己的余劲） */
  stage(d, wind, extra) {
    if (d.tier !== 'move') this.audio.play('qi_' + d.tier, this.player);
    const p = this.player, t = TIER[d.tier], w = Math.max(.06, wind), hx = () => Math.cos(p.aim) * .62, hz = () => Math.sin(p.aim) * .62;
    if (t.cue) this.fx.spawn({ type: T.SOFT, x: p.x, y: p.gy, z: p.z, w: t.cue * .5, grow: 2, life: w + .05, fade: 'in', up: 1, color: d.color, follow: p, ox: hx(), oy: 1.35, oz: hz(), zb: 3 });
    if (t.ring) this.fx.spawn({ type: T.WAKE, x: p.x, y: p.gy + .08, z: p.z, w: t.ring, grow: d.tier === 'move' ? 1.8 : .35, life: Math.max(.22, w + .04), color: d.color, a: .8 });
    this.after(w, () => { if (p.hp <= 0) return; if (t.star) this.fx.spawn({ type: T.IMPACT, rot: scr(Math.cos(p.aim), Math.sin(p.aim)), x: p.x + hx(), y: p.gy + 1.35, z: p.z + hz(), w: t.star, life: .15, up: 1, color: d.color, zb: 4 }); if (t.shake) this.view.shake = Math.max(this.view.shake, t.shake); if (extra) this.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .1, z: p.z, w: 1, grow: 3.6, life: .36, color: extra }); });
  }
  ult() { const p = this.player; if (!this.hasUlt() || p.rage < 100) return; if (!this.canAct()) { this.want = { k: 'ult', t: INPUT.skill }; return; } this.want = null; this.school.ultimate(); this.orderAction(this.kind()); p.rage = 0; const u = ULT[this.kind()]; this.audio.play('rage', p); this.slow = .35; this.view.shake = .5; this.ultT = { name: u.name, t: 0 }; p.combatT = 5; u.run(this, p); }
  dash(bufferedAim) { const p = this.player; if (p.hp <= 0 || this.cine) return; if (p.dashT > 0 || p.act?.hide || p.leap || p.hurt > .1) { const m = this.input(); this.want = { k: 'dash', a: m.l ? m.a : p.aim, t: INPUT.dodge }; return; } const free = !!this.buffs.lingbo; if (free) { if (this.time < (p.glideAt || 0)) return; p.glideAt = this.time + ART_RULE.glide; } else { if (p.dashN < 1) return; p.dashN--; } this.want = null; breakSnare(this, '脱身'); p.act = null; this.queueCancel(); const m = this.input(), a = m.l ? m.a : (bufferedAim ?? p.aim); p.dashFrom = { x: p.x, z: p.z, air: p.air }; p.dashA = a; this.school.dash(); this.flow.dash(); p.dashT = DASH; p.inv = Math.max(p.inv || 0, DODGE.inv); p.dodged = false; p.hurt = 0; p.facing = a; p.faceHold = 0; FACE(p, a); this.audio.play('dash', p); dust(this, p.x, p.z, 4); }
  queueCancel() { /* 已出手的判定照常结算，只中断姿势 */ }
  toggleArm() { const s = this.save; if (s.weapon === 'fist' || WEAPONS[s.weapon].kind === 'fist') { const o = Object.keys(s.weapons).find(k => WEAPONS[k].kind !== 'fist'); if (!o) { this.toast('还没有兵器'); this.audio.play('deny'); return; } s.weapon = o; } s.armed = !s.armed; this.calc(); this.audio.play(s.armed ? 'draw' : 'sheath'); this.player.step = 0; }
  drink() { return useMedicine(this); }
  second() {
    if (this.save.secondary) return useMedicine(this, this.save.secondary);
    this.toast('按 '+this.controls.name('bag')+' 在行囊选一种副药');
  }
  input() { const analog=this.controls?.stick(); if (analog) return analog; const k = this.keys; let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), z = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0); const l = Math.hypot(x, z); return { x: l ? x / l : 0, z: l ? z / l : 0, l, a: Math.atan2(z, x) }; }
  pressClose(idx = 0, allowUse = false) { if (this.paused || !this.player) return; return pressCloser(this, idx, allowUse); }
  press(c) { if (this.paused || !this.player) return; const n = ART_KEYS.indexOf(c); if (n >= 0) return this.pressArt(n); switch (c) { case 'Space': return this.dash(); case 'KeyG': return this.ult(); case 'KeyQ': return this.drink(); case 'KeyT': return this.second(); case 'KeyX': return this.toggleArm(); case 'KeyC': return switchSet(this); case 'Backquote': return cycleTarget(this); case 'KeyE': return pressCloser(this, 0, true); case 'KeyR': return pressCloser(this, 1, false); case 'KeyY': return this.loot.equip(); case 'KeyF': return pressCloser(this, 2, true); } }
  interact() { if (this.rematch || this.guide.active || this.escort || this.arena || this.quests.duel) return; const n = this.near; if (!n || this.cine || this.player.hp <= 0) return; if (n.t === 'town-talk') return askFolk(this,n.o);
    if (n.t === 'town-help') return helpFolk(this,n.o);
    if (n.t === 'lost-load') {
      if (!this.boss && this.map.id==='grove' && Math.hypot(n.o.x-this.player.x,n.o.z-this.player.z)<2.5)
        returnCargo(this,n.o.id);
      return;
    }
    if (n.t === 'realm') return talkRealm(this, n.o);
    if (n.t === 'memory') return this.ui.reprise(); if (n.t === 'stone') return study(this, n.o); if (n.t === 'npc') { const q = n.o, p = this.player; if (this.foes.some(f => f.aggro && !f.dead && Math.hypot(f.x - p.x, f.z - p.z) < 10)) { this.toast('强敌在侧，无暇闲谈'); return; } q.face = p.x > q.x ? 1 : -1; p.face = -q.face; this.save.book.people[q.talk] ??= this.map.id; const d = talk(this, q.talk); this.audio.play('click'); this.ui.dialogue(d.pages.map(x => ({ who: x.who || q.talk, say: x.say })), d.choices, d.done); } else if (n.t === 'stall') { useTownStall(this, n.o); } else if (n.t === 'enc') { triggerEncounter(this, n.o); } else if (n.t === 'fish') { this.ui.openFishing(n.o); } else if (n.t === 'herb') { if (!n.o.on) return; n.o.on = false; n.o.wait = MEDICINE_RULE.regrow; addHerb(this.save, n.o.kind); noteHerbPick(this, n.o.idx, n.o.kind); this.audio.play('pluck', n.o); this.toast(`采得${HERBS[n.o.kind].name}（${this.save.herb[n.o.kind]}）`); this.progress('herb'); } else if (n.t === 'rest') { restAt(this, n.o); } else if (n.t === 'chest') { const c = n.o; if (c.open) return; c.open = true; this.save.flags['chest_' + c.id] = 1; this.audio.play('chest', c); this.audio.play('good', null, { v: -3 }); this.fx.spawn({ type: T.STAR, x: c.x, y: c.gy + 1, z: c.z, w: 3, life: .5, up: 1, color: COL.gold }); this.give(c.loot, c); drop(this, 'chest', c); syncDeeds(this); this.persist(true); } else if (n.t === 'exit') { this.travel(n.o.to, n.o.at); } }

  // ---------- 每帧 ----------
  update(real) {
    const v = this.view; let dt = Math.min(real, .05); if (!this.paused) this.time += dt; v.begin(this.time); if (!this.map) return;
    this.fx.dim = this.ui.set.dim;
    if (this.paused) dt = 0;
    else if (this.freeze > 0) { this.freeze -= real; dt *= .04; }
    else if (this.slow > 0) { this.slow -= real; dt *= .3; }
    if (dt) {
      this.save.time += real;
      holdClock(this,real);
      if (!this.rematch) timeBoss(this, real);
      this.stepPlayer(dt);
      this.loot.step(Math.min(real, .05));
      if (!this.rematch && !this.arena) {
        regrow(this.herbs, dt);
        this.stepWorld(dt);
        timer(this, dt);
        stepSites(this);
        stepPost(this);
        this.quests.update();
        this.scenes.update(dt);
      }
      stepFoeCoord(this, dt);
      this.foes = this.foes.filter(f => stepFoe(this, f, dt));
      this.stepCombat(dt);
      this.guide.update();
      this.fx.step(dt);
      if (this.rematch) stepReprise(this, dt);
      if (this.arena) this.stepArena(dt);
      if (this.escort) this.stepEscort(dt);
      this.fx.remember(this.shots);
    } else if (!this.fx.recall(this.shots)) {
      for (const z of this.zones) z.draw?.(z, this.fx);
    }
    const p = this.player;
    stepWeather(this, this.paused ? 0 : real);
    this.drawWorld(this.paused ? 0 : real); this.sounds(real, dt); this.lead(real); comfortableLook(this, p.x + this.ldx, p.gy + (p.air || 0) * .3, p.z - 1.6 + this.ldz, real);
    if (!this.paused) {
      const nearby = this.foes.filter(f => f.aggro && !f.dead && !f.hidden && Math.hypot(f.x - p.x, f.z - p.z) < SIGHT.near);
      if (this.roadView?.visible) nearby.push(this.roadView,this.roadView.guard);
      v.occlude([p, ...nearby], real);
    }
    this.hurtV = Math.max(0, this.hurtV - real * 1.8); const low = p.hp / this.stats.maxHp; v.grade.uHurt.value = Math.max(this.hurtV * .8, low < .3 && p.hp > 0 ? .3 + Math.sin(this.time * 5) * .12 : 0); if (this.ui.set.dim) v.grade.uHurt.value *= .38; v.grade.uInk.value = lerp(v.grade.uInk.value, p.hp <= 0 ? .95 : this.ultT && this.ultT.t < .45 ? .55 : 0, .12); if (this.ultT) { this.ultT.t += real; if (this.ultT.t > 1.4) this.ultT = null; }
    for (const t of this.toasts) t.t += real; this.toasts = this.toasts.filter(t => t.t < (t.c === 'tip' ? 7 : 3.6)); if (this.banner) { this.banner.t += real; if (this.banner.t > 3.2) this.banner = null; }
  }
  /** 随动作与地点出的声：脚步踩在动作帧上，重伤心跳，环境声远近 */
  sounds(real, dt) {
    const p = this.player, a = this.audio, near = f => Math.hypot(f.x - p.x, f.z - p.z); a.update(real, p.x, p.z, this.map.water ? this.river(p) : undefined); if (!dt) return;
    const step = (q, v) => { const n = Math.floor((q.gait || 0) * 2); if (n !== q.stepN) { if (q.stepN !== undefined && (q.pose === 'walk' || q.pose === 'run') && !(q.air > 0) && !(q.dashT > 0)) a.play('step_' + this.view.surface(q.x, q.z), q, { v: v + (q.pose === 'run' ? 2 : 0) }); q.stepN = n; } };
    step(p, 0); for (const f of this.foes) if (!f.dead && !f.hidden && f.aggro && near(f) < 8) step(f, -5); for (const n of this.npcs) if (near(n) < 6) step(n, -6);
    if (p.hp > 0 && p.hp < this.stats.maxHp * .25) { this.beat = (this.beat ?? 0) - dt; if (this.beat < 0) { this.beat = 1; a.play('lowhp'); } } else this.beat = 0;
  }
  /** 离最近水面有多远 */
  river(p) { const m = this.map; for (let d = 0; d < 26; d += 1) for (const [x, z] of [[p.x, p.z + d], [p.x, p.z - d], [p.x + d, p.z], [p.x - d, p.z]]) if (this.view.ter.height(x, z) < m.water.y) return d; return 26; }
  /** 镜头略微偏向准星与奔跑方向，多看见一点前方 */
  lead(dt) { const p = this.player, k = 1 - Math.exp(-dt * 3.2), on = p.hp > 0 && !this.paused && this.aimAt, d = on ? Math.hypot(this.aimAt.x - p.x, this.aimAt.z - p.z) || 1 : 1, q = on ? Math.min(1, d / 9) * (p.combatT > 0 ? 1.5 : .7) / d : 0, m = p.vel > 1 && p.hp > 0 ? .13 * p.vel : 0; this.ldx = lerp(this.ldx || 0, (on ? (this.aimAt.x - p.x) * q : 0) + Math.cos(p.ma || 0) * m, k); this.ldz = lerp(this.ldz || 0, (on ? (this.aimAt.z - p.z) * q * .7 : 0) + Math.sin(p.ma || 0) * m * .7, k); }
  stepPlayer(dt) {
    const p = this.player, st = this.stats, m = this.input(); p.gy = this.view.ground(p.x, p.z); stepAim(this); this.controls?.aim(); this.aimAt = this.view.pick(this.mouse.x, this.mouse.y, p.gy + .6); if (p.lock && ((p.lock.t -= dt) <= 0 || p.lock.f.dead)) p.lock = null; if (p.lock) this.aimAt = { x: p.lock.f.x, z: p.lock.f.z };
    else if (this.controls?.device !== 'pad' && p.look && this.hotbar?.over(this.mouse.x, this.mouse.y)) this.aimAt = { x: p.x + p.look.x, z: p.z + p.look.z };   // 鼠标去点技能栏，朝向先不动
    else p.look = { x: this.aimAt.x - p.x, z: this.aimAt.z - p.z };
    for (const k of ['normalRest', 'inv', 'hurt', 'parry', 'riposte', 'pillCd', 'chill', 'burn', 'poison', 'comboT', 'combatT', 'shieldT']) if (p[k] > 0) p[k] -= dt; for (const k in p.cds) if (p.cds[k] > 0) p.cds[k] -= dt; for (const k in this.buffs) { this.buffs[k].t -= dt; if (this.buffs[k].t <= 0) { delete this.buffs[k]; if (k === 'jinzhong' && p.shield > 0) this.bellBurst(); if (k === 'wine' || k === 'meal') this.calc(); } }
    if (!this.mouse.r) { p.guard = false; p.gHeld = false; }
    this.flow.step(dt);
    stepImpact(p, dt);
    p.flash = Math.max(0, (p.flash || 0) - dt * 5); p.comboGap += dt; if (!(p.comboT > 0)) p.combo = 0; for (const h of p.ghosts) h.t += dt; p.ghosts = p.ghosts.filter(h => h.t < .35);
    if (p.hp <= 0) { p.pose = 'dead'; p.deadT += dt; return; }
    if (this.save.jade === 'jade_blood') { const low = p.hp < st.maxHp * .4; if (low !== this._low) { this._low = low; this.calc(); } }
    if (p.shield > 0 && p.bellWarm) {
      this.heal(st.maxHp * RESONANCE.bell.regen * dt, true);
      if (Math.floor(p.shieldT / RESONANCE.bell.pulse) !== Math.floor((p.shieldT + dt) / RESONANCE.bell.pulse))
        this.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .12, z: p.z, w: 1, grow: 2, color: COL.gold, life: .5, a: .42 });
    }
    p.qi = Math.min(st.maxQi, p.qi + this.qiRegen() * dt); if (st.hpRegen) p.hp = Math.min(st.maxHp, p.hp + st.maxHp * st.hpRegen * dt); if (this.map.safe) p.hp = Math.min(st.maxHp, p.hp + st.maxHp * .03 * dt);
    p.parryCd = Math.max(0, (p.parryCd || 0) - dt); stepPlayerSnare(this, dt); if (p.dashN < st.dashes) { p.dashCd += dt; if (p.dashCd > st.dash) { p.dashCd = 0; p.dashN++; } } p.dot = (p.dot || 0) + dt; if (p.dot > .5) { p.dot = 0; const d = (p.poison > 0 ? p.poisonD : 0) + (p.burn > 0 ? p.burnD : 0); if (d) { if (this.boss) this.boss.wounded=true; p.hp = Math.max(1, p.hp - d); this.text(p.x, p.gy + 2.4, p.z, Math.max(1, Math.round(d)), { c: p.poison > 0 ? '#a4dd62' : '#ff9b52' }); } }
    if (Math.abs(p.kx) + Math.abs(p.kz) > .05) { this.move(p, p.kx * dt, p.kz * dt); const k = Math.exp(-dt * 11); p.kx *= k; p.kz *= k; }
    if (p.leap) { const L = p.leap; L.t += dt; const k = clamp(L.t / L.T, 0, 1); p.x = lerp(L.x0, L.x, k); p.z = lerp(L.z0, L.z, k); p.air = Math.sin(k * Math.PI) * L.h * (k < .5 ? 1 : 1); if (k >= 1) { p.leap = null; p.air = 0; if (!this.walkable(p.x, p.z)) this.place(p, p.x, p.z); } }
    if (p.guardTap > 0) p.guardTap -= dt;
    this.buffered(dt);
    if (p.dashT > 0) {
      // 取这一小段的平均速度，最后半帧只走剩下的时间。
      const slice = Math.min(dt, p.dashT);
      const d = slice * (INPUT.dashEnd + (INPUT.dashStart - INPUT.dashEnd) * (p.dashT - slice / 2) / DASH);
      p.dashT -= slice;
      this.move(p, Math.cos(p.dashA) * d, Math.sin(p.dashA) * d);
      if (p.dashT <= 0) this.flow.land();
      p.vel = st.speed * 1.15; p.ma = p.dashA; p.pose = 'run'; p.dist += 9 * dt; p.gt = (p.gt || 0) + dt; if (p.gt > .03) { p.gt = 0; p.ghosts.push({ x: p.x, z: p.z, face: p.face, pose: 'run', dir: p.dir, ma: p.ma, dist: p.dist, gait: p.gait, t: 0, tint: [.6, .85, .95, 0] }); } return; }
    const mouseA = Math.atan2(this.aimAt.z - p.z, this.aimAt.x - p.x); p.mouseAim = mouseA;
    const a = p.act; p.wa = undefined; p.hide = false;
    if (a) {
      if (!a.aimLock && ((a.walk && !a.normal) || a.t < a.wind)) {
        const tg = !p.lock && isAutoAim(this) ? pickAutoTarget(this, AIM.autoRange) : null;
        p.aim = tg ? Math.atan2(tg.z - p.z, tg.x - p.x) : mouseA;
      }
      if (a.track && !a.track.dead && !a.track.hidden && Math.hypot(a.track.x - p.x, a.track.z - p.z) <= (a.trackRange || 5)) {
        p.aim = Math.atan2(a.track.z - p.z, a.track.x - p.x);
      }
      p.facing = p.aim; p.holdAim = p.aim; p.faceHold = AIM.hold;
      a.t += dt; if (a.t >= a.dur) { p.act = null; } else {
        const hit = a.t >= a.wind; p.pose = a.dose ? (hit ? 'idle' : 'wind') : hit ? 'strike' : 'wind'; p.combatT = 4; if (a.nock) p.pose = 'strike'; if (a.flurry) p.pose = Math.floor(a.t / a.flurry) % 2 ? 'strike' : 'wind'; if (a.hide) { p.hide = a.t < a.dur - .25; p.pose = 'strike'; }
        if (a.spin) { p.pose = 'strike'; p.face = Math.sin(a.t * 24) > 0 ? 1 : -1; p.wa = 1.57; }
        else if (a.a0 !== undefined) {
          const dir = Math.sign(a.a1 - a.a0) || 1;
          if (!hit) {
            const wt = clamp(a.t / Math.max(a.wind, .05), 0, 1);
            p.wa = a.a0 - dir * .14 * wt * wt;
          } else {
            const st = a.t - a.wind;
            if (st <= .14) { const u = clamp(st / .14, 0, 1); p.wa = lerp(a.a0 - dir * .14, a.a1 + dir * .1, 1 - (1 - u) ** 4); }
            else { const rec = clamp((st - .14) / Math.max(a.dur - a.wind - .14, .12), 0, 1); p.wa = lerp(a.a1 + dir * .1, a.a1, 1 - (1 - rec) ** 2); }
          }
        } else if (p.armed) p.wa = hit ? 1.6 : -.3;
        if (a.normal && a.t > a.wind + .1 && m.l && a.t > a.dur * .62) p.act = null;
        const wk = a.walk || (a.normal ? .45 : 0);
        p.vel = wk && m.l && !this.cine ? st.speed * wk * Math.min(1, m.l) : 0;
        if (p.vel) {
          p.ma = m.a;
          const x = p.x, z = p.z;
          this.move(p, Math.cos(m.a) * p.vel * dt, Math.sin(m.a) * p.vel * dt);
          p.dist += Math.hypot(p.x - x, p.z - z);
        }
        if (a.normal && (this.mouse.r || p.guardTap > 0) && !p.gHeld && a.t > .05) p.act = null;
        if (!a.spin) p.face = Math.cos(p.facing) >= 0 ? 1 : -1;
        p.dir = 'side';
        return;
      }
    }
    if (p.hurt > 0) { p.vel = 0; p.pose = 'hurt'; return; }
    p.aim = mouseA;
    guard(this, p);
    if ((p.guard || p.parry > 0) && p.snare > 0) breakSnare(this, '挣脱');
    const tap = this.want?.k === 'atk';
    // 只认弹反成功后新按下的普攻。原来一直按着的左键不会擅自解除格挡。
    const counter=tap && this.want.counter && p.riposte>0;
    if ((this.mouse.l || tap) && !this.cine && (!p.guard || counter) && !(p.normalRest > 0)) {
      if (counter && p.guard) { p.guard=false; p.parry=0; p.jolt=0; }
      if (tap) this.want = null;
      normalAttack(this, p);
      return;
    }
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1.4 : 1, sp = this.walkSpeed() * (p.guard ? 1 : sprint) * Math.min(1,m.l || 1);
    walk(this, p, m, sp, dt);
    if (p.pose === 'run' && sprint > 1 && this.fx.random() < dt * 3) dust(this, p.x, p.z, 1);
    if (p.guard) {
      const gt = !p.lock && isAutoAim(this) ? pickGuardTarget(this) : null;
      if (gt) p.aim = Math.atan2(gt.z - p.z, gt.x - p.x);
      p.facing = p.aim; p.holdAim = p.aim; p.faceHold = AIM.hold;
      const go = p.vel > .3; p.pose = p.jolt > 0 ? 'jolt' : go ? 'shuffle' : 'block'; p.jolt -= dt; FACE(p, p.facing); p.dir = 'side'; p.wa = p.jolt > 0 ? -.35 : -.1; if (p.wpn === 'bow') p.wa = .15; if (go && Math.cos(p.ma) * p.face < -.2) p.dist -= 2 * p.vel * dt;
    } else if (p.faceHold > 0) {
      p.faceHold = Math.max(0, p.faceHold - dt);
      p.facing = p.holdAim;
      FACE(p, p.facing);
    } else if (p.vel > .3) {
      p.facing = p.ma;
      p.walkMouseX = this.mouse.x;
      p.walkMouseY = this.mouse.y;
      FACE(p, p.facing);
    } else {
      const facing = idleFacing(this, mouseA);
      if (facing !== null) {
        p.facing = facing;
        FACE(p, facing);
      }
    }
  }
  /** 预输入：出招、受击途中按下的键，动作一结束立刻接上 */
  buffered(dt) {
    const w = this.want, p = this.player;
    if (!w) return;
    if ((w.t -= dt) <= 0 || p.hp <= 0 || this.cine) {
      this.want = null;
      if (w.k === 'close') missClose(this, w.idx || 0);
      return;
    }
    if (p.dashT > 0 || w.k === 'atk') return;
    if (w.k === 'close') return tryClose(this);
    if (w.k === 'dash') {
      if (p.act?.hide || p.leap || p.hurt > .1) return;
      this.want = null;
      this.dash(w.a);
      return;
    }
    if (!this.canAct() && !(w.k === 'cast' && this.flow.swift())) return;
    if (w.k === 'cast' && p.cds[w.id] > 0) return;
    this.want = null;
    if (w.k === 'ult') this.ult();
    else if (w.id === this.save.slots[w.i]) this.cast(w.i);
  }
  /** 快速点一下左键也算数，不会因为松得太快而丢招 */
  tap() { if (!this.paused && this.player && !this.cine && this.want?.k !== 'close') this.want = { k: 'atk', t: INPUT.attack, counter:this.player.riposte>0 }; }
  stepWorld(dt) {
    stepAffairs(this);
    stepTown(this, dt);
    const p = this.player; let best = null, bd = 2.1; const test = (t, o, r = 0, label) => { const d = Math.hypot(o.x - p.x, o.z - p.z) - r; if (d < bd) { bd = d; best = { t, o, label }; } };
    for (const n of this.npcs) { if(n.folkId) continue; const near = Math.hypot(p.x - n.x, p.z - n.z) < 2.6; if (near && Math.abs(p.x - n.x) > .3) n.face = p.x > n.x ? 1 : -1; if (n.talk) test('npc', n, .2, `与${n.name}交谈`); if (n.roam && near) n.pose = 'idle'; else if (n.roam) { n.wait -= dt; if (n.wait < 0) { n.wait = 4 + Math.random() * 6; pickWalkTarget(n); } const dx = (n.tx ?? n.x) - n.x, dz = (n.tz ?? n.z) - n.z, l = Math.hypot(dx, dz); if (l > .3) { const sx = dx / l * 1.25 * dt, sz = dz / l * 1.25 * dt; if (!this.move(n, sx, sz)) n.tx = n.x; n.dist += 1.25 * dt; n.pose = 'walk'; if (Math.abs(dx) > .1) n.face = dx > 0 ? 1 : -1; } else n.pose = 'idle'; } }
    stepRoad(this,dt,test);
    stepRealm(this,dt,test);
    testTownStalls(this, test);
    stepZones(this);
    const point = reprisePoint(this);
    if (point) test('memory', point, ECHO.reach - 2.1, point.name);
    stepEncounters(this, dt, test);
    for (const s of this.map.stones) test('stone', s, .2, (s.ids.every(k => this.save.hearts.own[k]) ? '重读' : '参悟') + ' · ' + s.name);
    stepFishing(this, dt, test);
    stepDeeds(this);
    for (const h of this.herbs) if (h.on) test('herb', h, 0, '采' + HERBS[h.kind].name); for (const c of this.chests) if (!c.open) test('chest', c, 0, '打开木匣'); for (const c of this.map.rests) test('rest', c, .3, `在${c.name}歇脚`); for (const e of this.map.exits) { test('exit', e, .8, this.save.main < UNLOCK[e.to] ? `${e.label}（有人把守）` : `前往${e.label}`); } this.near = this.escort ? this.near : this.guide.active || this.arena || this.quests.duel ? null : best;
    if (!this.near && this.town && !this.guide.active && !this.cine && !this.quests.duel && !this.escort && !this.arena) {
      for(const n of this.npcs) if(n.errand)test('town-help',n,.15,'问问'+n.name);
      if (!best) for(const n of this.npcs) if(n.folkId && n.pose==='idle') test('town-talk',n,0,'与'+n.name+'交谈');
      this.near=best;
    }
    observe(this);
    if (this.map.safe || this.boss) return; const fight = this.foes.some(f => f.aggro && !f.dead); this.calm = fight ? 0 : (this.calm || 0) + dt; if (this.arena) return; if (fight) this.audio.music('encounter'); else if (this.calm > 4) this.audio.music(this.map.music);
  }
  drawWorld(dt) {
    const v = this.view, p = this.player, fx = this.fx, inner = this.innerColor();
    watchSword(this,dt);
    const shade = this.flow.shade;
    if (shade) drawActor(v, { ...shade, shade: 1, sheet: 'hero', alpha: .65, dye: [.56, .85, 1.23, 0], glow: .34 }, dt);
    const dustTrail = TRAIL.dust;
    for (const h of p.ghosts) if(h.t<dustTrail.life) {
      fx.put(T.SOFT,h.x,v.ground(h.x,h.z)+.03,h.z,dustTrail.width,dustTrail.depth,
        {a:dustTrail.opacity*(1-h.t/dustTrail.life),color:h.tint,add:0});
    }
    if (p.combatT > 0) fx.put(T.RING, p.x, p.gy + .06, p.z, 1.9, 1.9, { color: inner, a: .4, t: .4 });
    drawHero(v, p, dt, this.kind());
    if (!p.hide) drawNock(this, p);
    if (this.flow.shell) fx.put(T.SHELL, p.x, p.gy + 1.3, p.z, 2.8, 3, { up: 1, ground: p.gy, color: SCHOOLS.beiming.color, a: .5, z: 1 });
    if (p.shield > 0) drawBell(this, p);
    if (p.guard && p.hp > 0) drawGuard(this, p); if (p.rage >= 100 && this.hasUlt() && dt && this.fx.random() < EMIT.rage * dt) fx.spawn({ type: T.SPARK, x: p.x + (this.fx.random() - .5) * 1.1, y: p.gy + .2, z: p.z - .1, w: .5, h: .07, rot: 1.57, life: .6, up: 1, color: inner, v: [0, 2.6, 0], a: .8 });
    if (p.hp > 0) v.lamp(p.x, p.z, 3.4, [.5, .48, .42], .22);
    for (const n of this.npcs) { drawActor(v, n, dt); }
    drawEncounters(this, dt); drawFishing(this); drawPost(this); drawMarks(this); drawAimTarget(this);
    for (const f of this.foes) { if (f.alpha !== undefined && f.alpha < .03) continue; if (f.dummy) { const key = A.tex.p_dummy ? 'p_dummy' : 'p_table', dm = A.meta.world[key], dh = key === 'p_dummy' ? 1.85 : 1.4, dw = dm ? dh * dm[0] / dm[1] : 1.35; v.sprite(key, { x: f.x + (f.jx || 0), y: f.gy, ground: f.gy, z: f.z, w: dw, h: dh, upright: 1, tint: key === 'p_dummy' ? undefined : [.92, .82, .64, 0], flash: f.flash }); if (f.frozen > 0) fx.put(T.SHELL, f.x, f.gy + 1.1, f.z, 2.2, 2.5, { up: 1, ground: f.gy, color: COL.ice, a: .8, z: 1 }); continue; } if (f.elite) eliteDraw(this,f); if (f.boss && f.phase && !f.dead) { fx.put(T.RING, f.x, f.gy + .07, f.z, 2.8, 2.8, { color: COL.red, a: .5, t: .5 }); if (dt && this.fx.random() < EMIT.fury * dt) fx.spawn({ type: T.EMBER, x: f.x + (this.fx.random() - .5), y: f.gy + .6, z: f.z, w: 1, h: 1.6, life: .5, up: 1, color: COL.red, v: [0, 1.6, 0], a: .55 }); } const d = f.dye; if (f.dye2) { f.dye = f.dye2; f.glow = .15; } drawActor(v, f, dt); f.dye = d; if (f.frozen > 0) fx.put(T.SHELL, f.x, f.gy + 1.2, f.z, 2.4, 2.8, { up: 1, ground: f.gy, color: COL.ice, a: .8, z: 1 }); }
    const t = this.time, m = this.map; drawPickups(this, t); drawFires(this, t, dt);
    drawEscort(this, dt);
    drawRoad(this,dt);
    drawPursuit(this,dt);
    drawRealm(this,dt);
    if (m.falls) { const w = m.falls, y = w.y; for (let i = 0; i < 7; i++) fx.put(T.BEAM, w.x + (i - 3) * w.w / 7, y + w.h * .62, w.z + .4 + i * .01, w.h * 1.35, w.w * .42, { up: 1, rot: -1.571 + (i - 3) * .012, color: [.72, .86, .9], a: .44, seed: i * 1.7, add: .12 }); if (dt && this.fx.random() < EMIT.mist * dt) fx.spawn({ type: T.SMOKE, x: w.x + (this.fx.random() - .5) * w.w, y: y + .4, z: w.z + 1.4, w: 1.1, grow: 1.6, up: 1, life: 1, color: [.82, .91, .92], a: .16, add: 0, v: [0, .7, .3] }); }
    weather(v, dt, this.weather);
    wildlife(this, dt);
    const site = reprisePoint(this);
    if (site) {
      const { x, z } = site, y = v.ground(x, z);
      fx.put(T.LOTUS, x, y + .08, z, 2.2, 2.2, { color: COL.gold, a: .78, rot: t * .48 });
      for (const side of [-1, 1]) fx.put(T.SWORD, x, y + 1.35 + .13 * Math.sin(t * 2), z,
        1.75, .36, { up: 1, color: side === 1 ? COL.gold : COL.white, rot: side * .86, a: .9 });
    }
    const mk = this.marker(); if (mk && !this.paused && !this.boss) { const y = v.ground(mk.x, mk.z); fx.put(T.LOTUS, mk.x, y + .07, mk.z, 2.2, 2.2, { color: COL.gold, a: .55 + .25 * Math.sin(t * 3), t: .5 + .5 * Math.sin(t * 2) }); }
    for (const e of m.exits) { const y = v.ground(e.x, e.z), ok = this.save.main >= UNLOCK[e.to]; fx.put(T.RING, e.x, y + .06, e.z, 2.6, 2.6, { color: ok ? COL.jade : [.5, .5, .5], a: .45 + .15 * Math.sin(t * 2), t: .5 }); }
    void STRETCH;
  }
}
Object.assign(Game.prototype, Combat);
const wait = ms => new Promise(r => setTimeout(r, ms));

export { ATLAS, END };
