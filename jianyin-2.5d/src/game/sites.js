import { secured } from './roadState.js';
import { campPlan, campFell, holder, friendly } from './realm.js';
import { guardHearts } from './heartRoad.js';
// 野地里的营地、守关强敌和歇脚处。布置在 data/wilds.js，数值在 data/rules.js 的 SITE
import { LEVEL, SITE, foeLevel } from '../data/rules.js';
import { DANGER } from '../data/story.js';
import { FOES } from '../data/foes.js';
import { makeFoe } from './foe.js';
import { promote } from './elites.js';
import { seasoned } from './legacy.js';
import { drop } from './gear.js';

/** 某处离入口多深，0 到 1。入口是通往敌人更弱那张图的路口 */
export function depth(m) {
  const door = [...m.exits].sort((a, b) => DANGER[a.to] - DANGER[b.to])[0]; if (!door) return () => 0;
  // 新路比主路长，沿用主路末段的等级，不把原本的守敌往下降级。
  const far = (x, z) => Math.hypot(x - door.x, z - door.z), max = Math.max(1, ...m.spawns.slice(0, m.mainSpawns).map(q => far(...(q[4] || [q[1], q[2]]))));
  return (x, z) => Math.min(1, far(x, z) / max);
}

const book = s => (s.sites ??= { trips: 0, camp: {}, guard: {} });
/** 营地清过之后，要再出几趟远门才会被占回去 */
export const campBack = (s, id) => { if (holder(s, id)) return true; const at = book(s).camp[id]; return at === undefined || book(s).trips - at >= SITE.back; };

const spawner = g => (kind, x, z, lv, over = {}) => { const f = makeFoe(kind, x, z, lv, over); seasoned(g.save, f); g.place(f, x, z); f.hx0 = f.x; f.hz0 = f.z; g.foes.push(f); return f; };
/** 布好一处营地的守军。中途接下攻寨的差事，友方营地也走这里 */
export function openCamp(g, at, c = campPlan(g, at) || at) {
  const s = g.save, lv = g.foeLv() + LEVEL.camp, put = spawner(g);
  const site = { ...c, type: 'camp', first: book(s).camp[c.id] === undefined }, tag = { site: c.id, ...c.skin };
  for (const [kind, dx, dz, n] of c.foes) for (let i = 0; i < n; i++) put(kind, c.x + dx + (i - (n - 1) / 2) * 1.7, c.z + dz + (i % 2) * 1.1, lv, tag);
  const boss = put(c.chief[0], c.x, c.z - 2.2, lv, tag); promote(boss, c.chief[1], c.chief[2]);
  site.n = g.foes.filter(f => f.site === c.id).length; g.sites.push(site);
}

export function enterSites(g) {
  const s = g.save, m = g.map; g.sites = []; if (m.safe || g.escort) return;
  book(s).trips++; const base = foeLevel(m.lv || 1, s.cycle);
  const put = spawner(g);
  for (const c of m.camps) {
    const plan = campPlan(g, c);
    if (plan === null || plan === undefined && !campBack(s, c.id)) continue;
    openCamp(g, c, plan);
  }
  for (const c of m.guards) {
    if (book(s).guard[c.id]) continue;
    const f = put(c.kind, c.x, c.z, base + LEVEL.top, { site: c.id }); promote(f, c.trait, c.name); f.name = c.name;
    f.maxHp = f.hp = Math.round(f.maxHp * SITE.guard.hp); f.atkV *= SITE.guard.atk; f.scale = (f.scale || 1) * 1.08; f.poise = f.poiseV = f.poise * SITE.guard.poise; f.xp *= SITE.guard.xp;
    const [from, i] = SITE.guard.borrow[c.kind]; f.moves = [...f.moves, FOES[from].moves[i]]; g.sites.push({ ...c, type: 'guard', n: 1 });
  }
}

/** 每帧看一眼：走近报名号，守的人倒光了就结算 */
export function stepSites(g) {
  const p = g.player, s = g.save; if (!g.sites?.length || g.arena || g.escort || g.quests.duel) return;
  for (const c of g.sites) {
    if (c.done) continue; const left = g.foes.filter(f => f.site === c.id && !f.dead); c.left = left.length;
    const near = Math.hypot(p.x - c.x, p.z - c.z) < SITE.near;
    if (near && !c.seen) { c.seen = true; g.banner = { name: c.name, sub: c.type === 'camp' ? '营地' : '守关强敌', t: 0 }; if (c.say && left[0]) left[0].say = { s: c.say, t: 0 }; }
    if (left.length || g.moving) continue;
    secured(s,g.map.id,c.id);
    c.done = true; const k = c.type === 'camp' && !c.first ? SITE.again : 1, loot = { silver: Math.round(c.loot.silver * k) }; if (k === 1 && c.loot.pill) loot.pill = c.loot.pill;
    if (c.type === 'camp') book(s).camp[c.id] = book(s).trips; else { book(s).guard[c.id] = 1; guardHearts(g, c.id); }
    g.banner = { name: c.type === 'camp' ? '营地拔除' : '守关已破', sub: c.name, t: 0 }; g.audio.play('good'); g.give(loot); g.gainXp((SITE.xp.base + g.foeLv() * SITE.xp.lv) * k);
    if (k === 1) { s.sp += c.type === 'camp' ? SITE.sp.camp : SITE.sp.guard; g.toast(`修为 +${c.type === 'camp' ? SITE.sp.camp : SITE.sp.guard}`, 'gold'); drop(g, SITE.gear[c.type], c.lastFall || c); }
    if (c.type === 'camp') campFell(g, c.id);
    g.persist(true);
  }
}

/** 歇脚处：没有敌人追着时能坐下养伤 */
export function restAt(g, r) {
  if (g.foes.some(f => f.aggro && !f.dead)) { g.toast('有人追着，坐不下来'); return; }
  g.rest(true);
}
/** 某图还剩几处营地和强敌，给舆图用 */
export const sitesLeft = (s, m) => ({ camp: m.camps.filter(c => campBack(s, c.id) && !(holder(s, c.id) && friendly(s, holder(s, c.id)))).length, guard: m.guards.filter(c => !book(s).guard[c.id]).length });
