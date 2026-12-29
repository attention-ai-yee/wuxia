import { delivered } from './roadState.js';
import { EMIT } from '../data/effects.js';
// 押镖：马拉着镖车沿路走，镖师跟在车旁助战；岔口选路，路上会有人要买路钱、断车轴、惊马
import { T } from '../engine/fx.js';
import { clamp, lerp } from '../engine/common.js';
import { CARGO, ROADS, EVENTS, ESCORT as E } from '../data/escort.js';
import { SIDE } from '../data/side.js';
import { makeFoe } from './foe.js';
import { promote } from './elites.js';
import { seasoned } from './legacy.js';
import { drawActor } from './actor.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function startEscort(g, kind = 'plain') {
  return g.travel('grove', [-46.6, 5]).then(() => {
    const s = g.save, hp = E.hp.base + s.lv * E.hp.lv, c = CARGO[kind], [x, z] = E.start;
    g.escort = { kind, x, z, face: 1, hx: x + E.lead, hz: z, hp, max: hp, pts: [...E.lane], i: 0, dist: 0, gait: 0, wave: 0, stops: [[E.first, 'ambush']], left: c.time, pool: [...EVENTS].sort(() => Math.random() - .5), pay: c.pay };
    g.guard = { x: x - 1.6, z: z + 1.6, hx0: x, hz0: z, sheet: 'escort', wpn: 'saber', name: '镖师阿顺', face: 1, dir: 'side', pose: 'idle', dist: 0, rad: .4, cd: 1 };
    g.foes = g.foes.filter(f => f.boss); g.sites = [];
    g.toast(`${c.tag}「${c.name}」启程。跟在车旁，马才肯走`, 'gold');
  });
}
export function endEscort(g) { g.escort = g.guard = null; g.near = null; }

/** 一拨人从四面围上来 */
function ambush(g, n, elite) {
  const e = g.escort, ks = E.waves.kinds.slice(0, 2 + e.wave), out = []; e.wave++;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + .4, f = makeFoe(ks[(Math.random() * ks.length) | 0], e.x + Math.cos(a) * 8, e.z + Math.sin(a) * 5.5, g.foeLv(), { aggro: true, seen: 99, leashless: true });
    seasoned(g.save, f); if (elite && !i) promote(f, ['quick', 'lead', 'armour'][(Math.random() * 3) | 0], '劫镖的头目'); f.ambush = true; g.place(f, f.x, f.z); g.foes.push(f); out.push(f);
  }
  return out;
}
const crowd = e => E.waves.base + e.wave * E.waves.grow + CARGO[e.kind].foes;
const raid = (g, say = '有埋伏！') => { ambush(g, crowd(g.escort), g.escort.kind === 'heavy'); g.audio.play('rage', null, { v: -4 }); g.toast(say); };

const EVENT = {
  toll(g) {
    const e = g.escort, s = g.save, fee = E.toll.base + s.lv * E.toll.lv, known = s.side.flag?.done, go = () => { e.halt = null; };
    const men = ambush(g, E.toll.foes + CARGO[e.kind].foes, true); men.forEach((f, i) => { f.aggro = false; f.tame = true; g.place(f, e.x + 7 + (i % 2) * 1.4, e.z + (i - men.length / 2) * 1.5); f.face = -1; });
    const fight = () => { men.forEach(f => { f.tame = false; f.aggro = true; f.seen = 99; }); go(); }, leave = () => { g.foes = g.foes.filter(f => !men.includes(f)); go(); };
    e.halt = 'talk';
    g.ui.dialogue([{ who: 'thug', say: '此路是我开。车上的东西留下一成，人和马都好好过去。' }], [
      ...(s.silver >= fee ? [[`给他 ${fee} 两，图个平安`, () => { s.silver -= fee; leave(); g.toast(`付了买路钱 ${fee} 两`); }]] : []),
      ...(known ? [['亮出镖旗：威远镖局的车', () => { leave(); g.toast('认得这面旗，让开了路', 'gold'); }]] : []),
      ['要命一条，要钱没有', fight],
    ]);
  },
  axle(g) { const e = g.escort; e.halt = 'axle'; e.fix = 0; e.next = 2; g.audio.play('stagger', e, { rate: .7 }); g.toast(`车轴断了！站到车旁按住 ${g.controls.name('use')} 换轴`, 'gold'); },
  bolt(g) { const e = g.escort; e.halt = 'bolt'; e.run = E.bolt.run; g.audio.play('rage', e, { rate: 1.5, v: -3 }); g.toast(`马惊了！追上去按 ${g.controls.name('use')} 勒住缰绳`, 'gold'); },
};

/** 让车往路上的下一点走，返回还走不走得动 */
function roll(g, step) {
  const e = g.escort, t = e.pts[e.i]; if (!t) return false;
  const dx = t[0] - e.x, dz = t[1] - e.z, l = Math.hypot(dx, dz); if (l < .4) { e.i++; return e.i < e.pts.length; }
  e.x += dx / l * step; e.z += dz / l * step; e.dist += step; e.gait += step / E.stride; e.dz = lerp(e.dz || 0, dz / l, .05); if (Math.abs(dx / l) > .25) e.face = dx > 0 ? 1 : -1;
  e.moving = .12; return true;
}

function fork(g) {
  const e = g.escort, take = id => () => { const r = ROADS[id]; e.road = id; e.pts = r.pts; e.i = 0; e.pay *= r.pay; e.halt = null; e.stops = r.stops.map(([d, k]) => [e.dist + d, k]); g.toast(r.name); };
  e.halt = 'talk';
  g.ui.dialogue([{ who: 'escortguard', say: '前头就是岔口。大路近，盯着的人也多；南坡有条竹径，绕得远，车不好走。听你的。' }], Object.entries(ROADS).map(([id, r]) => [`${r.name}（${r.note}）`, take(id)]));
}

export function stepEscort(g, dt) {
  const e = g.escort, p = g.player, c = CARGO[e.kind], alive = g.foes.filter(f => !f.dead && f.ambush && !f.tame); e.gy = g.view.ground(e.x, e.z); e.moving = Math.max(0, (e.moving || 0) - dt);
  for (const f of alive) if (f.act && f.act.n && !f.act.cart && gap(f, e) < 3) { f.act.cart = 1; e.hp -= f.atkV * .6; e.flash = 1; }
  e.flash = Math.max(0, (e.flash || 0) - dt * 4);
  stepGuard(g, dt, alive);
  if (e.left !== undefined && e.halt !== 'talk') { e.left -= dt; if (e.left <= 0 && !e.late) { e.late = true; e.pay = Math.min(e.pay, 1) * .7; g.toast('误了时辰，赏银要打折扣'); } }
  if (e.hp <= 0) { endEscort(g); g.toast('镖车被毁，这趟镖失败了'); return; }
  const by = g.controls.holding('use'); g.near = null;
  if (e.halt === 'axle') {
    const at = gap(p, e) < E.axle.reach; g.near = { t: 'escort', o: e, label: at ? `换车轴　${Math.round(e.fix / E.axle.fix * 100)}%` : '回到车旁换轴' };
    if (at && by) { e.fix += dt; if (Math.floor(e.fix * 1.6) !== Math.floor((e.fix - dt) * 1.6)) g.audio.play('block', e, { v: -6, rate: .8 }); }
    if ((e.next -= dt) <= 0) { e.next = E.axle.every; ambush(g, E.axle.foes); e.wave--; }
    if (e.fix >= E.axle.fix) { e.halt = null; g.toast('车轴换好了', 'gold'); g.audio.play('good'); }
    return;
  }
  if (e.halt === 'bolt') {
    const h = { x: e.hx, z: e.hz }; if (gap(p, h) < E.bolt.reach) { g.near = { t: 'escort', o: e, label: '勒住缰绳' }; if (by) { e.halt = null; g.toast('马稳住了', 'gold'); g.audio.play('good'); return; } }
    if (e.run > 0 && roll(g, E.bolt.speed * dt)) { e.run -= E.bolt.speed * dt; e.hp -= E.bolt.hurt * dt; } else { e.halt = null; e.hp -= E.hp.base * .15; e.flash = 1; g.view.shake = .4; raid(g, '马撞停了，车也颠坏了。有人围上来！'); }
    return;
  }
  if (e.halt || g.moving) return;
  if (e.stops[0] && e.dist >= e.stops[0][0] && !alive.length) { const [, k] = e.stops.shift(); if (k === 'ambush') raid(g); else EVENT[e.pool.shift() || 'axle'](g); return; }
  if (alive.length < 2 && gap(p, e) < E.near && !roll(g, E.pace * c.fast * dt)) { if (!e.road) return fork(g); return arrive(g); }
}

function arrive(g) {
  const e = g.escort, s = g.save, r = (E.pay.base + s.lv * E.pay.lv) * e.pay * (s.side.flag?.done ? 1 + SIDE.flag.reward.escortBonus : 1), whole = e.hp / e.max; endEscort(g);
  delivered(s);
  s.escorts = (s.escorts || 0) + 1; g.give({ silver: Math.round(r * (.6 + .4 * whole)), pill: 2 }); g.gainXp((E.pay.xp + s.lv * E.pay.xpLv) * Math.max(1, e.pay)); s.sp++;
  g.toast(`${CARGO[e.kind].name}平安送到，修为 +1`, 'gold'); g.audio.play('good'); g.persist(true);
}

/** 镖师：有人就近迎上去，没人就跟着车 */
function stepGuard(g, dt, foes) {
  const q = g.guard, e = g.escort, R = E.guard; q.cd -= dt; q.wa = undefined;
  const foe = foes.filter(f => gap(f, e) < R.reach).sort((a, b) => gap(a, q) - gap(b, q))[0], at = foe || { x: e.x - e.face * 2.2, z: e.z + 1.7 }, d = gap(at, q), near = foe ? R.hit : .5;
  if (q.swing > 0) { q.swing -= dt; const k = 1 - q.swing / .32; q.pose = 'strike'; q.wa = 2.4 - k * 2.6; return; }
  if (d > near) { const v = Math.min(R.speed, foe ? R.speed : 1 + d * 1.6) * dt, x = q.x; g.move(q, (at.x - q.x) / d * v, (at.z - q.z) / d * v); q.dist += v; q.pose = v / dt > 3 ? 'run' : 'walk'; if (Math.abs(q.x - x) > .002) q.face = q.x > x ? 1 : -1; if (d > 16) g.place(q, e.x - 2, e.z + 1.8); return; }
  q.pose = 'idle'; if (!foe) { q.face = e.face; return; }
  q.face = foe.x > q.x ? 1 : -1;
  if (q.cd <= 0) { q.cd = R.every; q.swing = .32; g.audio.play('swing_sword', q, { v: -7 }); g.fx.spawn({ type: T.STAR, x: foe.x, y: foe.gy + 1.3, z: foe.z, w: 1.4, life: .16, up: 1, color: [1, .95, .8], zb: 2 }); g.hitFoe(foe, { mul: R.mul, type: 'dot', tc: '#e8d6a8', dir: q.face > 0 ? 0 : Math.PI }); }
}

export function stepHorse(e, dt) {
  const wide = Math.abs(e.dz || 0);
  // 走纵路时马往前后错开，看着仍套在车辕里
  const hx = e.x + e.face * E.lead * (1 - wide * .35), hz = e.z + clamp(e.dz || 0, -1, 1) * 1.1 + .02; e.hx = lerp(e.hx, hx, dt ? 1 - Math.exp(-dt * 9) : 1); e.hz = lerp(e.hz, hz, dt ? 1 - Math.exp(-dt * 9) : 1);
}

export function drawEscort(g, dt, e=g.escort, guard=g.guard) {
  if (!e) return; const v = g.view, go = e.moving > 0, [w, h] = E.cart, [hw, hh] = E.horse;
  stepHorse(e, dt);
  const hy = v.ground(e.hx, e.hz), f = go ? Math.floor(((e.gait % 1) + 1) % 1 * E.frames) : E.frames, tilt = e.halt === 'axle' ? -.12 : 0;
  v.sprite('p_wagon', { x: e.x, y: e.gy + (go ? Math.abs(Math.sin(e.gait * 6)) * .03 : 0), ground: e.gy, z: e.z, w, h, face: e.face, flash: e.flash, rot: tilt });
  v.sprite('p_horse' + f, { x: e.hx, y: hy, ground: hy, z: e.hz, w: hw, h: hh, face: e.face, flash: e.flash * .4 });
  if (go && dt && g.fx.random() < EMIT.cart * dt) g.fx.spawn({ type: T.SMOKE, x: e.x - e.face * .8, y: e.gy + .15, z: e.z + .3, w: .7, grow: 1.3, up: 1, life: .7, color: [.72, .62, .46], a: .16, add: 0, v: [-e.face * .5, .3, 0] });
  if (guard) drawActor(v, guard, dt);
}
