// 三家争营：按旬推进局势，结算只在换图或住店时做，不在玩家眼前换人。
// 结果由行迹里的种子算出，重读不改变。你不管的事照样有结果。
import { REALM as R, FORCES, FORCE_IDS, CAMPS, CAMP_IDS, EVENTS, SPOTS, GARRISON, SQUADS, TURNS, envoyOf } from '../data/realm.js';
import { SITE, LEVEL } from '../data/rules.js';
import { relations } from '../data/favor.js';
import { COL } from '../data/arts.js';
import { ORES } from '../data/materials.js';
import { T } from '../engine/fx.js';
import { clamp } from '../engine/common.js';
import { news, shift } from './roadState.js';
import { addOre } from './materials.js';
import { addMedicine } from './medicine.js';
import { makeFoe } from './foe.js';
import { promote } from './elites.js';
import { seasoned } from './legacy.js';
import { drawActor } from './actor.js';

const zero = () => ({ escort: 0, fort: 0, poison: 0 });
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const AXIS = { escort: 0, fort: 1 };

export function ensureRealm(s) {
  if (s.realm) return s.realm;
  const r = s.realm = {
    seed: Date.now() % 1e9, xun: 1, time: 0, poison: R.poison, camp: {}, empty: {}, fallen: null,
    bond: zero(), grudge: zero(), herb: 0, paid: zero(), facts: {}, last: {}, events: [], truce: 0, told: {}, bought: {}, log: [],
  };
  for (const id of CAMP_IDS) {
    // 争营开始前清掉、还没被占回的营地，照样空着。
    const at = s.sites?.camp?.[id];
    const empty = at !== undefined && s.sites.trips - at < SITE.back;
    r.camp[id] = empty ? null : CAMPS[id].owner;
    if (empty) r.empty[id] = at;
  }
  return r;
}

// ---------- 读局势 ----------
export const forceOf = (s, id) => id === 'poison' ? s.realm.poison : s.road.power[AXIS[id]];
export function bondOf(s, id) { return id === 'escort' ? relations(s).escort : s.realm.bond[id]; }
export function grudgeOf(s, id) { return Math.max(0, id === 'fort' ? relations(s).heat : s.realm.grudge[id]); }
export const holder = (s, id) => s.realm && id in CAMPS ? s.realm.camp[id] : undefined;
/** 守军认你是自己人：镖局不记仇就放行，另外两家要有交情 */
export function friendly(s, id) {
  return grudgeOf(s, id) < R.hostile && (id === 'escort' || bondOf(s, id) >= R.friend);
}
export const amendsPrice = (s, id) => R.amends.base + R.amends.step * s.realm.paid[id];
/** 营地换主后的价钱倍数 */
export function campPrice(s, kind) {
  const who = s.realm?.camp[kind === 'ore' ? 'kuang' : 'wudu'];
  return who ? R.price[kind][who] : 1;
}

// 每旬、每个用途各取一个固定的数。不碰战斗的随机序列。
function dice(r, salt) {
  let h = Math.imul(r.seed ^ Math.imul(r.xun, 374761393) ^ Math.imul(salt + 1, 668265263), 1274126177);
  h = Math.imul(h ^ h >>> 15, 2246822519);
  h = Math.imul(h ^ h >>> 13, 3266489917);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}

export function view(s, salt = 0) {
  const r = s.realm;
  const of = fn => Object.fromEntries(FORCE_IDS.map(f => [f, fn(s, f)]));
  const force = of(forceOf);
  const roll = k => dice(r, salt * 31 + k);
  return {
    camp: r.camp, force, bond: of(bondOf), grudge: of(grudgeOf), friend: of(friendly),
    rank: [...FORCE_IDS].sort((a, b) => force[b] - force[a]),
    stock: s.road.power[2], lost: s.road.lost, truce: r.truce > r.xun, fallen: r.fallen, first: r.last.seize === undefined, roll,
    pick: n => Math.floor(roll(3) * n),
    contest: (a, b, edge) => force[a] * (.7 + .6 * roll(11)) * edge > force[b] * (.7 + .6 * roll(12)),
    amends: id => amendsPrice(s, id),
  };
}

// ---------- 改局势 ----------
export function pushForce(s, id, n) {
  if (id === 'poison') s.realm.poison = clamp(s.realm.poison + n, 0, 100);
  else shift(s.road, id === 'escort' ? [n, 0, 0] : [0, n, 0]);
}
function addGrudge(s, id, n) {
  // 赤沙寨的旧怨另有护车、追兵一笔账。消怨只能消到零，不能预支。
  s.realm.grudge[id] += n < 0 ? -Math.min(-n, grudgeOf(s, id)) : n;
}
function tell(s, text) {
  const r = s.realm;
  r.log.unshift({ xun: r.xun, text });
  r.log.length = Math.min(r.log.length, R.log);
  news(s.road, text);
}
export function setCamp(s, id, who) {
  const r = s.realm;
  r.camp[id] = who;
  if (who) delete r.empty[id];
  else r.empty[id] = s.sites?.trips || 0;
}

/** 把一件事的结果落到局势上。g 为空时是两家自己了结，不给玩家东西 */
export function settle(s, e, o, g) {
  const who = k => k === 'a' || k === 'b' ? e[k] : k, r = s.realm;
  for (const [k, n] of Object.entries(o.force || {})) pushForce(s, who(k), n);
  for (const [k, n] of Object.entries(o.bond || {})) r.bond[who(k)] = Math.max(0, r.bond[who(k)] + n);
  for (const [k, n] of Object.entries(o.grudge || {})) addGrudge(s, who(k), n);
  if (o.camp !== undefined) setCamp(s, e.site, who(o.camp));
  if (o.stock) shift(s.road, [0, 0, o.stock]);
  if (o.herbBond) r.herb += o.herbBond;
  if (o.truce) r.truce = Math.max(r.truce, r.xun + o.truce + 1);
  if (o.fact) r.facts[o.fact[0]] = o.fact[1];
  tell(s, o.line);
  r.last[e.id] = r.xun;
  r.events = r.events.filter(q => q !== e);
  if (!g) return;
  const gain = {};
  for (const k of ['silver', 'herbs', 'pill']) if (o[k]) gain[k] = o[k];
  g.give(gain);
  for (const [k, n] of Object.entries(o.ore || {})) { addOre(s, k, n); g.toast(`${ORES[k].name} +${n}`); }
  for (const [k, n] of Object.entries(o.meds || {})) addMedicine(s, k, n);
}

/** 空营由别家接手。已经占了两处的不再伸手，刚被打散的一家也要缓口气 */
function claim(s, id, salt) {
  const r = s.realm, w = view(s, 50 + salt), held = f => CAMP_IDS.filter(k => r.camp[k] === f).length;
  const score = f => w.force[f] * (.7 + .6 * w.roll(20 + FORCE_IDS.indexOf(f))) * (r.fallen?.site === id && r.fallen.by === f ? .7 : 1);
  const who = FORCE_IDS.filter(f => held(f) < 2).sort((a, b) => score(b) - score(a))[0];
  setCamp(s, id, who);
  tell(s, `${FORCES[who].name}的人进了${CAMPS[id].name}，插上自家的旗。`);
}

/** 翻过一旬 */
export function nextXun(s) {
  const r = ensureRealm(s);
  // 上一旬没人管的事，两家自己了结。
  for (const e of [...r.events]) settle(s, e, EVENTS[e.id].auto(e, view(s, e.salt)));
  r.xun++;
  r.time = 0;
  CAMP_IDS.forEach((id, i) => { if (!r.camp[id]) claim(s, id, i); });
  const all = r.camp[CAMP_IDS[0]];
  if (CAMP_IDS.every(k => r.camp[k] === all)) {
    const other = view(s).rank.find(f => f !== all), site = CAMP_IDS[Math.floor(dice(r, 90) * CAMP_IDS.length)];
    setCamp(s, site, other);
    pushForce(s, all, -6);
    tell(s, `${FORCES[all].name}独占三处营地，别家联手，${FORCES[other].name}夺回了${CAMPS[site].name}。`);
  }
  for (const id of FORCE_IDS) {
    const now = forceOf(s, id);
    pushForce(s, id, (50 - now) * R.pull - (now > R.tall ? R.ally : 0));
    pushForce(s, id, clamp(forceOf(s, id), R.floor, R.ceiling) - forceOf(s, id));
  }
  draw(s);
  r.fallen = null;
  return r.events.length;
}

/** 挑这一旬的事：恩怨先来，其余轮着来，两件不挤在同一张图 */
function draw(s) {
  const r = s.realm;
  const ids = Object.keys(EVENTS).filter(id => r.xun - (r.last[id] ?? -99) >= (EVENTS[id].rest || R.rest));
  const order = ids.map((id, i) => {
    const waited = Math.min(8, r.xun - (r.last[id] ?? r.xun - 8));
    return [id, (EVENTS[id].first ? 20 : 0) + waited + dice(r, 100 + i) * 6];
  }).sort((a, b) => b[1] - a[1]);
  for (const [id] of order) {
    if (r.events.length >= R.maxEvents) break;
    const salt = Object.keys(EVENTS).indexOf(id) + 1, hit = EVENTS[id].when(view(s, salt));
    if (!hit || r.events.some(e => e.map === hit.map || (hit.site && e.site === hit.site))) continue;
    r.events.push({ id, salt, ...hit });
  }
}

/** 主线换了当家的人，只结一次 */
function turns(s) {
  const r = s.realm;
  for (const t of TURNS) {
    if (r.told[t.id] || s.main < t.main) continue;
    r.told[t.id] = 1;
    const extra = t.extra?.(s) || {};
    for (const [k, n] of [...Object.entries(t.force), ...Object.entries(extra.force || {})]) pushForce(s, k, n);
    for (const [k, n] of Object.entries(extra.bond || {})) r.bond[k] += n;
    for (const [k, n] of Object.entries(extra.grudge || {})) addGrudge(s, k, n);
    tell(s, t.news(s));
  }
}

export function makeAmends(g, id) {
  const s = g.save, cost = amendsPrice(s, id);
  if (!grudgeOf(s, id)) return false;
  if (s.silver < cost) { g.toast('银两不足'); return false; }
  s.silver -= cost;
  s.realm.paid[id]++;
  addGrudge(s, id, -R.amends.ease);
  tell(s, `你托人给${FORCES[id].name}送了${cost}两赔礼，旧怨消了几分。`);
  g.audio.play('coins');
  g.persist(true);
  return true;
}

// ---------- 接进游戏 ----------
const begun = s => s.main >= R.unlock;
/** 换图时才结算，战斗、护镖和论剑不会走到这里 */
export function turnPage(g, force = false) {
  const s = g.save;
  if (!begun(s)) return false;
  const r = ensureRealm(s);
  if (!force && r.time < R.xun) return false;
  const n = nextXun(s);
  g.realmNote = `江湖第 ${r.xun} 旬${n ? ` · ${'一两'[n - 1]}件风声，打开舆图看江湖风闻` : ' · 各家都没有动静'}`;
  return true;
}

/** 住到下一旬 */
export function stayNight(g) {
  if (!turnPage(g, true)) return g.rest();
  g.rest();
  enterRealm(g);
}

const taskAt = (s, id) => s.realm?.events.find(e => e.site === id && e.task !== undefined);
const choiceOf = e => EVENTS[e.id].choices[e.task];
const sideOf = e => e[choiceOf(e).ally || 'a'];

/** 进图时某处营地的守军。友方占着就不设敌人，接了攻寨的差事除外 */
export function campPlan(g, c) {
  const s = g.save;
  if (!(c.id in CAMPS) || !begun(s)) return undefined;
  const r = ensureRealm(s);
  if (!r.camp[c.id]) {
    if ((s.sites?.trips || 0) - (r.empty[c.id] ?? 0) < R.keep) return null;
    // 还没翻旬就来回跑够了趟数，旧主先回来，和从前一样。
    setCamp(s, c.id, CAMPS[c.id].owner);
  }
  const who = r.camp[c.id];
  if (friendly(s, who) && !taskAt(s, c.id)) return null;
  const base = who === CAMPS[c.id].owner ? c : { ...c, ...GARRISON[who] };
  const n = forceOf(s, who), add = n >= R.strong ? 1 : n <= R.weak ? -1 : 0;
  let foes = base.foes.map(([k, x, z, m], i) => [k, x, z, i ? m : m + add]);
  // 你放过的头目还记得那碗水，攻寨时悄悄撤了人。
  if (taskAt(s, c.id) && r.facts.spared === who) { foes = foes.map((q, i) => i ? q : [q[0], q[1], q[2], Math.max(1, q[3] - 2)]); }
  return { ...base, foes, who, skin: skin(who) };
}
export const skin = who => who === 'escort' ? { sheet: 'escort', dye: undefined, name: '威远镖师', spare: 1, silver: 0 } : {};

function person(g, x, z, look, extra = {}) {
  const a = { x, z, face: 1, dir: 'side', dist: 0, pose: 'idle', rad: .4, cd: 0, ...look, ...extra };
  g.place(a, x, z);
  return a;
}
export function enterRealm(g) {
  const s = g.save;
  g.realm = { people: [], allies: [], fight: null };
  if (!begun(s) || g.escort || g.arena || g.guide.active || g.rematch) return;
  const r = ensureRealm(s), me = g.realm;
  for (const e of r.events) {
    if (e.map !== g.map.id || e.task !== undefined && !EVENTS[e.id].clues) continue;
    if (e.clue !== undefined) { clueSpot(g, e); continue; }
    const look = EVENTS[e.id].sprite || envoyOf(e.a);
    me.people.push(person(g, ...SPOTS[e.map], look, { event: e }));
  }
  for (const c of g.map.camps) {
    const who = holder(s, c.id);
    if (!who || !friendly(s, who) || taskAt(s, c.id)) continue;
    const f = FORCES[who];
    for (const [dx, dz, name] of [[0, -1.6, `${f.helper}头领`], [-3, 2, f.helper], [3.4, 1.4, f.helper]]) {
      me.people.push(person(g, c.x + dx, c.z + dz, { sheet: f.sheet, dye: f.dye, wpn: f.wpn, name }, dx ? {} : { keeper: who, camp: c }));
    }
  }
  const e = r.events.find(q => q.task !== undefined && q.site && q.map === g.map.id);
  if (e) callAllies(g, sideOf(e));
  if (g.realmNote) { g.toast(g.realmNote, 'gold'); g.realmNote = null; }
}
function callAllies(g, who) {
  const f = FORCES[who], p = g.player, facts = g.save.realm.facts;
  // 救过的人、荐去的人都会跟来。
  const n = R.helper.n + (who === 'escort' && (facts.saved || facts.recruit) ? 1 : 0);
  g.realm.allies = Array.from({ length: n }, (_, i) =>
    person(g, p.x - 1.6 - i * .5, p.z + (i - 1) * 1.5, { sheet: f.sheet, dye: f.dye, wpn: f.wpn, name: f.helper }, { slot: i }));
}

export const realmBusy = g => !!(g.boss || g.escort || g.arena || g.rematch || g.quests.duel || g.guide.active || g.cine || g.moving || g.player.hp <= 0);

/** 每帧：走旬、提示、助阵和就地动手 */
export function stepRealm(g, dt, test) {
  const s = g.save, me = g.realm;
  if (!me || !begun(s) || g.paused || realmBusy(g)) return;
  const r = ensureRealm(s);
  r.time += dt;
  turns(s);
  for (const a of me.allies) stepAlly(g, a, dt);
  const fight = me.fight;
  if (fight) {
    if (fight.foes.some(f => !f.dead)) return;
    if (fight.left > 0) { fight.left--; wave(g, fight); return; }
    me.fight = null;
    me.allies = [];
    return finish(g, fight.e, fight.out);
  }
  const hot = g.foes.some(f => f.aggro && !f.dead);
  if (hot) return;
  for (const a of me.people) {
    if (gap(a, g.player) < 2.6 && Math.abs(a.x - g.player.x) > .25) a.face = g.player.x > a.x ? 1 : -1;
    if (a.event) test('realm', a, .35, `${EVENTS[a.event.id].title} · ${a.name}`);
    else if (a.clue) test('realm', a, .35, '查看' + a.clue.name);
    else if (a.keeper) test('realm', a, .35, `与${a.name}交谈`);
  }
}

function stepAlly(g, a, dt) {
  const p = g.player, H = R.helper;
  a.cd -= dt; a.wa = undefined;
  a.gy = g.view.ground(a.x, a.z);
  if (a.swing > 0) { a.swing -= dt; a.pose = 'strike'; a.wa = 2.4 - (1 - a.swing / .32) * 2.6; return; }
  let foe = null, near = H.reach;
  for (const f of g.foes) if (!f.dead && !f.hidden && f.aggro && gap(f, p) < H.reach && gap(f, a) < near) { foe = f; near = gap(f, a); }
  const at = foe || { x: p.x - p.face * H.gap, z: p.z + (a.slot - .5) * 1.7 }, d = gap(at, a);
  if (d > (foe ? H.hit : .6)) {
    if (d > 16) { g.place(a, p.x - 1.4, p.z + 1); return; }
    const v = Math.min(H.speed, foe ? H.speed : 1 + d * 1.6) * dt, x = a.x;
    g.move(a, (at.x - a.x) / d * v, (at.z - a.z) / d * v);
    a.dist += v; a.pose = v / dt > 3 ? 'run' : 'walk';
    if (Math.abs(a.x - x) > .002) a.face = a.x > x ? 1 : -1;
    return;
  }
  a.pose = 'idle';
  if (!foe) return;
  a.face = foe.x > a.x ? 1 : -1;
  if (a.cd > 0) return;
  a.cd = H.every; a.swing = .32;
  g.audio.play('swing_sword', a, { v: -7 });
  g.hitFoe(foe, { mul: H.mul, type: 'dot', tc: '#e8d6a8', dir: a.face > 0 ? 0 : Math.PI });
}

// ---------- 对话 ----------
const plain = lines => lines.map(say => ({ who: '', say }));
const leave = ['告辞', null];
const words = (v, ...a) => typeof v === 'function' ? v(...a) : v;
const open = (g, e) => g.save.realm.events.includes(e);

export function talkRealm(g, a) {
  if (realmBusy(g) || g.realm.fight) return;
  if (g.foes.some(f => f.aggro && !f.dead)) return g.toast('强敌在侧，无暇闲谈');
  g.audio.play('click');
  if (a.keeper) return keeper(g, a);
  if (a.clue) return findClue(g, a);
  const e = a.event, d = EVENTS[e.id], w = view(g.save, e.salt), lines = [...d.intro(e, w)];
  if (e.a === 'escort' && g.save.realm.facts.saved && !d.sprite) lines.push('「周平在马棚里听说你来了，非要跟着搭把手。」');
  g.ui.dialogue(plain(lines), [...options(g, e, d.choices, w), ['先不管　' + d.stay(e), null]]);
}
function options(g, e, list, w) {
  return list.map((c, i) => [c, i]).filter(([c]) => !c.if || c.if(e)).map(([c, i]) =>
    [`${c.text(e, w)}　${words(c.hint, e)}`, () => choose(g, e, c, i)]);
}

export function choose(g, e, c, i) {
  const s = g.save;
  if (!open(g, e) || g.realm.fight) return false;
  const cost = c.amends ? amendsPrice(s, e.a) : c.need?.silver || 0;
  if (s.silver < cost) { g.toast('银两不足'); return false; }
  if (c.clues) { e.task = i; e.clue = 0; dropPeople(g, e); clueSpot(g, e); g.toast('先去' + EVENTS[e.id].clues[0].name + '看看', 'gold'); g.persist(true); return true; }
  if (c.assault) {
    e.task = i;
    dropPeople(g, e);
    callAllies(g, sideOf(e));
    const site = g.map.camps.find(k => k.id === e.site);
    if (site && !g.sites.some(q => q.id === e.site && !q.done)) g.openCamp(site);
    g.toast(`去${CAMPS[e.site].name}，打退守军`, 'gold');
    g.persist(true);
    return true;
  }
  if (c.amends) makeAmends(g, e.a);
  else s.silver -= cost;
  const out = () => c.out(e, view(s, e.salt));
  if (c.fight) startFight(g, e, c, out); else finish(g, e, out);
  return true;
}
function dropPeople(g, e) { g.realm.people = g.realm.people.filter(a => a.event !== e); }

function startFight(g, e, c, out) {
  const spot = g.realm.people.find(a => a.event === e), by = e[c.fight.by] || c.fight.by;
  dropPeople(g, e);
  const fight = g.realm.fight = { e, out, by, x: spot.x, z: spot.z, one: c.fight.one, left: (c.fight.waves || 1) - 1, foes: [] };
  wave(g, fight);
  g.audio.music('encounter');
  g.toast(c.fight.one ? '点到为止，胜者得寨' : `打退${FORCES[by].name}`, 'gold');
}
function wave(g, fight) {
  const squad = fight.one ? [SQUADS[fight.by][0]] : SQUADS[fight.by];
  const lv = g.foeLv() + (fight.one ? LEVEL.camp : 0);
  fight.foes = squad.map(([kind, dx, dz]) => {
    const f = makeFoe(kind, fight.x + dx, fight.z + dz, lv, { aggro: true, seen: 99, leashless: true, rest: 1, realm: fight.e.id, ...skin(fight.by) });
    seasoned(g.save, f);
    if (fight.one) { f.maxHp = f.hp = Math.round(f.hp * fight.one); f.poise = f.poiseV = f.poise * 1.5; f.spare = 1; f.silver = 0; }
    g.place(f, f.x, f.z); f.hx0 = f.x; f.hz0 = f.z;
    g.foes.push(f);
    return f;
  });
}

function finish(g, e, out) {
  if (!open(g, e)) return;
  const o = out(), d = EVENTS[e.id];
  dropPeople(g, e);
  settle(g.save, e, o, g);
  g.gainXp((SITE.xp.base + g.foeLv() * SITE.xp.lv) * R.xp);
  g.audio.play('good');
  g.audio.music(g.map.music);
  g.banner = { name: d.title, sub: '江湖已知', t: 0 };
  g.toast(o.line, 'gold');
  if (g.pin?.id === 'realm-' + e.id) g.pin = g.trail = null;
  g.persist(true);
}

/** 营地清空时由 sites.js 来报。接了差事就交给那一家，没接就空着，等人来占 */
export function campFell(g, id) {
  const s = g.save;
  if (!(id in CAMPS) || !s.realm) return;
  const r = s.realm, was = r.camp[id], e = taskAt(s, id);
  if (was && was !== 'escort') r.fallen = { site: id, by: was };
  g.realm.allies = [];
  if (e) { finish(g, e, () => choiceOf(e).out(e, view(s, e.salt))); return; }
  setCamp(s, id, null);
  if (!was) return;
  pushForce(s, was, R.raid.force);
  addGrudge(s, was, R.raid.grudge);
  tell(s, `你挑了${FORCES[was].name}的${CAMPS[id].name}，营地空着，各家都在打听。`);
}

// ---------- 查线索 ----------
function clueSpot(g, e) {
  const c = EVENTS[e.id].clues[e.clue];
  if (!c || g.map.id !== e.map) return;
  g.realm.people = g.realm.people.filter(a => !a.clue);
  g.realm.people.push(person(g, c.x, c.z, { name: c.name }, { clue: c, hint: e, bare: true }));
}
function findClue(g, a) {
  const e = a.hint, d = EVENTS[e.id];
  if (!open(g, e) || d.clues[e.clue] !== a.clue) return;
  const last = e.clue === d.clues.length - 1, w = view(g.save, e.salt);
  if (last) {
    g.ui.dialogue(plain([a.clue.say]), [...d.verdict.map(c => [`${c.text(e)}　${c.hint(e)}`, () => {
      if (!open(g, e)) return;
      g.realm.people = g.realm.people.filter(q => !q.clue);
      finish(g, e, () => c.out(e, w));
    }]), ['再想想', null]]);
    return;
  }
  g.ui.dialogue(plain([a.clue.say]), null, () => {
    if (!open(g, e) || d.clues[e.clue] !== a.clue) return;
    e.clue++;
    clueSpot(g, e);
    g.toast('再去' + d.clues[e.clue].name + '看看', 'gold');
    g.persist(true);
  });
}

// ---------- 友方营地 ----------
function keeper(g, a) {
  const s = g.save, r = s.realm, who = a.keeper, q = R.stall[who], f = FORCES[who];
  const again = r.bought[who] === r.xun;
  const say = { escort: '「自己人。火上有热水，坐下歇歇。」', fort: '「你来，不用搜身。别人可没这待遇。」', poison: '「放心坐。碗是干净的，我先喝给你看。」' }[who];
  const list = [['坐下歇脚', () => g.rest(true)]];
  if (!again) list.push([`${q.text}　${q.silver} 两`, () => {
    if (r.bought[who] === r.xun) return;
    if (s.silver < q.silver) return g.toast('银两不足');
    s.silver -= q.silver; r.bought[who] = r.xun;
    if (q.ore) { addOre(s, q.ore); g.toast(`${ORES[q.ore].name} +1`); } else { addMedicine(s, q.med, q.n); g.toast('解毒丹 +' + q.n); }
    g.audio.play('coins'); g.persist(true);
  }]);
  g.ui.dialogue(plain([say + (again ? '这一旬的货已经给你了。' : `${f.name}每旬给你留一份货。`)]), [...list, leave]);
}

export function drawRealm(g, dt) {
  const me = g.realm;
  if (!me || g.boss || g.escort || g.arena || g.rematch || g.quests.duel) return;
  for (const a of me.people) {
    const ring = a.event || a.clue;
    if (!a.bare) drawActor(g.view, a, dt);
    if (ring) g.fx.put(T.RING, a.x, a.gy + .06, a.z, 1.9, 1.9, { color: COL.gold, a: .4 + .18 * Math.sin(g.time * 3), t: .5 });
  }
  for (const a of me.allies) drawActor(g.view, a, dt);
}

/** 竹寨在谁手里，决定西路劫匪多一人还是少一人 */
export function raidShift(s) {
  const who = s.realm?.camp.zhuzhai;
  return who === undefined ? 0 : who === 'fort' ? 0 : -1;
}
export const xunLeft = s => Math.max(0, Math.ceil((R.xun - s.realm.time) / 60));
