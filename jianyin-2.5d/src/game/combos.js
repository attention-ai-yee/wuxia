// 破绽与连环。命中属于哪门武学由 game.src 标明：施展时记下，延时、飞行物和场地都会带着它
import { detonate } from './embers.js';
import { T } from '../engine/fx.js';
import { SKILLS, NEED_NAME } from '../data/arts.js';
import { readiness, cooldown } from './readiness.js';
import { MARKS, MAKE, FINISH, PAYOFF, SPREAD, CHAIN, CLOSER, PAIRS } from '../data/combos.js';
import { noteFinish, notePair } from './deeds.js';

let casts = 0;
const live = f => f.mark && f.mark.t > 0 && !f.mark.spent;

/** 施展武学时调用：登记这一招，并结算连环 */
export function beginCast(g, id) {
  const p = g.player, c = p.chain, on = c && g.time - c.at < CHAIN.gap && !c.ids.includes(id), ids = on ? [...c.ids, id] : [id], n = Math.min(ids.length, CHAIN.max);
  p.chain = { at: g.time, ids: ids.length >= CHAIN.max ? [id] : ids };
  // 记录最近三招，供收尾打中时在技能栏上方展示连招记录
  p.recentArts = [...(p.recentArts || []).filter(q => g.time - q.at < 8), { id, at: g.time }].slice(-3);
  if (CHAIN.qi[n]) p.qi = Math.min(g.stats.maxQi, p.qi + CHAIN.qi[n]);
  if (n === CHAIN.max) {
    for (const k in p.cds) if (k !== id) p.cds[k] = Math.max(0, p.cds[k] - CHAIN.trim);
    g.text(p.x, p.gy + 3.7, p.z, '三招连环', { c: '#bff4e4' });
    g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .1, z: p.z, w: 1, grow: 4, life: .4, color: [.6, .95, .82] });
  }
  return { id, n: ++casts, paid: false };
}

/** 给敌人留下破绽。同时只留一种，后来的盖过先前的 */
export function brand(g, f, k, quiet, weak) {
  if (f.dead || f.practice || (weak && live(f) && f.mark.k !== k)) return;
  const M = MARKS[k], fresh = !live(f) || f.mark.k !== k;
  f.mark = { k, t: M.life, life: M.life, tick: .5 }; if (closer(g)) g.tip('close');
  if (fresh && !quiet) g.text(f.x, f.gy + 3.1, f.z, M.name, { c: M.c });
}

/** 收尾：同一招对同一个人的每一下都享受加成，破绽只吃一次。返回威力倍数 */
export function finish(g, f, o) {
  const src = g.src, F = src && FINISH[src.id], m = f.mark; if (!F || o.type === 'dot' || !m || m.k !== F.mark) return 1;
  if (m.spent) return m.spent === src.n && m.t > 0 ? F.mul : 1;
  if (m.t <= 0) return 1;
  m.spent = src.n; m.t = 1.2;
  detonate(g, f, o);
  const p = g.player, M = MARKS[m.k];
  const recent = (p.recentArts || []).map(q => q.id);
  const trail = recent.at(-1) === src.id ? recent : [...recent, src.id].slice(-3);
  p.comboTrail = { ids: trail, name: F.name, color: M.c, at: g.time };
  g.text(f.x, f.gy + 3.4, f.z, F.name, { c: M.c, big: true });
  g.fx.spawn({ type: T.RING, x: f.x, y: f.gy + 1.2, z: f.z, w: .7, grow: 4.5, life: .32, up: 1, color: M.color, zb: 4 });
  g.audio.play('combo', f);
  noteFinish(g, src.id);
  // 内力和冷却的好处一招只给一次，不按人头算
  if (!src.paid) {
    src.paid = true;
    for (const k in p.cds) if (MAKE[k]) p.cds[k] = Math.max(0, p.cds[k] - PAYOFF.trim);
    g.after(.09, () => g.hitFoe(f, { mul: PAYOFF.mul, type: 'move', dir: Math.atan2(f.z - p.z, f.x - p.x), color: M.color, poise: PAYOFF.poise, pierce: true, el: null }));
    if (F.qi) p.qi = Math.min(g.stats.maxQi, p.qi + F.qi);
    if (F.cd) p.cds[src.id] = Math.max(0, p.cds[src.id] - F.cd);
    if (F.trim) for (const k in p.cds) if (k !== src.id) p.cds[k] = Math.max(0, p.cds[k] - F.trim);
  }
  if (F.stun) o.stun = Math.max(o.stun || 0, F.stun);
  if (F.venom) f.venom = F.venom;
  if (F.burst) g.after(.05, () => { g.fx.spawn({ type: T.CRACK, x: f.x, y: f.gy + .06, z: f.z, w: 4.6, life: .8, color: M.color }); g.area(f.x, f.z, 2.6, q => { if (q !== f) g.hitFoe(q, { mul: F.burst, type: 'saber', dir: Math.atan2(q.z - f.z, q.x - f.x), kb: 5, color: M.color }); }); });
  if (F.bowl) bowl(g, f, F.bowl, o.dir);
  return F.mul;
}

/** 靠山崩：飞出去的人撞到谁，谁也失衡 */
function bowl(g, f, mul, dir) {
  const hit = new Set([f]);
  g.zone({ life: .45, every: 9, follow: f, step() {
    g.area(f.x, f.z, .9, q => { if (hit.has(q)) return; hit.add(q); g.hitFoe(q, { mul, type: 'fist', dir, kb: 7, poise: 25 }); brand(g, q, 'off'); });
  } });
}

/** 命中之后：铺垫招留破绽，飞蝗石传破绽，两门武学互相接应 */
export function afterHit(g, f, o) {
  const id = g.src?.id; if (!id || o.type === 'dot' || f.dead) return;
  if (f.venom) { if (o.el === 'poison' || o.type === 'hidden') f.poisonD = Math.max(f.poisonD || 0, g.stats.atk * .14 * f.venom); f.venom = 0; }
  if (MAKE[id]) brand(g, f, MAKE[id]);
  else if (id === SPREAD.id && live(f)) {
    const k = f.mark.k; brand(g, f, k, true);
    g.foes.filter(q => q !== f && !q.dead && !q.hidden && !live(q) && Math.hypot(q.x - f.x, q.z - f.z) < SPREAD.range).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z)).slice(0, SPREAD.n).forEach(q => brand(g, q, k));
  }
  const prev = f.lastArt;
  if (prev && prev.t > 0 && prev.id !== id) {
    const key = prev.id + '+' + id, P = PAIRS[key];
    if (P) {
      f.lastArt = null;
      triggerPair(g, f, P, key);
      return;
    }
  }
  f.lastArt = { id, t: 4 };
}

/** 结算两门武学互相接应的特殊变化 */
function triggerPair(g, f, P, key) {
  const p = g.player;
  f.lastPair = { id: key, t: g.time };
  const recent = (p.recentArts || []).map(q => q.id);
  p.comboTrail = { ids: recent.length >= 2 ? recent.slice(-3) : [P.first, P.second], name: P.name, color: P.c, at: g.time };
  g.text(f.x, f.gy + 3.6, f.z, P.name, { c: P.c, big: true });
  g.fx.spawn({ type: T.RING, x: f.x, y: f.gy + 1.1, z: f.z, w: .9, grow: 4.8, life: .36, up: 1, color: P.color, zb: 4 });
  g.audio.play('combo', f);
  notePair(g, key);
  if (P.effect === 'knock') {
    for (const q of g.foes) {
      if (q === f || q.dead || q.hidden || q.dummy) continue;
      const dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz);
      if (d > P.range) continue;
      const a = d > .01 ? Math.atan2(dz, dx) : p.aim;
      q.kx = Math.cos(a) * 6.5; q.kz = Math.sin(a) * 6.5;
      if (!q.boss) { q.vy = 2.6; q.stun = Math.max(q.stun || 0, P.stun); }
      brand(g, q, 'off');
      g.fx.spawn({ type: T.STAR, x: q.x, y: q.gy + 1.4, z: q.z, w: 1.8, life: .22, up: 1, color: P.color, zb: 4 });
    }
  } else if (P.effect === 'sunder') {
    f.sunder = Math.max(f.sunder || 0, P.sunder);
    p.dashN = Math.min(g.stats.dashes, p.dashN + 1);
    p.cds[P.second] = Math.max(0, (p.cds[P.second] || 0) - P.cd);
    g.text(f.x, f.gy + 3.0, f.z, '破甲', { c: P.c });
  } else if (P.effect === 'pull') {
    for (const q of g.foes) {
      if (q === f || q.dead || q.hidden || q.dummy) continue;
      const dx = f.x - q.x, dz = f.z - q.z, d = Math.hypot(dx, dz);
      if (d > P.range || d < .4) continue;
      const pull = Math.min(2.4, Math.max(0, d - 1.1));
      if (pull > 0 && !q.boss) g.move(q, dx / d * pull, dz / d * pull);
      q.slow = Math.max(q.slow || 0, P.slow);
      brand(g, q, 'bleed');
    }
  }
}

export function stepMarks(g, dt) {
  for (const f of g.foes) {
    if (f.lastArt) { if ((f.lastArt.t -= dt) <= 0) f.lastArt = null; }
    const m = f.mark; if (!m || f.dead) continue;
    if ((m.t -= dt) <= 0) { f.mark = null; continue; }
    if (m.spent) continue;
    if (m.k === 'off') f.slow = Math.max(f.slow || 0, .1);
    if (m.k === 'bleed' && (m.tick -= dt) <= 0) { m.tick = .5; g.hitFoe(f, { mul: .06, type: 'dot', tc: '#ff8a78' }); g.fx.spawn({ type: T.INK, x: f.x + (g.fx.random() - .5) * .5, y: f.gy + .04, z: f.z, w: .4, life: 2, color: [.4, .04, .03], a: .5, add: 0 }); }
  }
}

/** 头顶的破绽记号：失衡是歪斜的环，封穴是莲印，流血是滴落的红 */
export function drawMarks(g) {
  for (const f of g.foes) {
    if (f.dead || f.hidden || !live(f)) continue;
    const m = f.mark, c = MARKS[m.k].color, a = Math.min(1, m.t * 2) * .95, y = f.gy + 2.75 * (f.scale || 1) + (f.air || 0), t = g.time;
    if (m.k === 'off') for (let i = 0; i < 3; i++) { const q = t * 5 + i * 2.09; g.fx.put(T.STAR, f.x + Math.cos(q) * .5, y + Math.sin(q) * .12, f.z, .55, .55, { up: 1, color: c, a, z: 3 }); }
    else if (m.k === 'seal') g.fx.put(T.LOTUS, f.x, y, f.z, .95, .95, { up: 1, color: c, a, rot: t, z: 3 });
    else { const k = (t * 1.6) % 1; g.fx.put(T.SOFT, f.x, y, f.z, .5, .6, { up: 1, color: c, a, z: 3 }); g.fx.put(T.SPARK, f.x, y - .15 - k * .5, f.z, .34, .16, { up: 1, rot: 1.57, color: c, a: a * (1 - k), z: 3 }); }
  }
}

function target(g, id) {
  const mark = FINISH[id].mark, p = g.player;
  let distance = SKILLS[id].reach || CLOSER.range, f = null;
  for (const other of g.foes) {
    if (other.dead || other.hidden || !live(other) || other.mark.k !== mark) continue;
    const d = Math.hypot(other.x - p.x, other.z - p.z);
    if (d < distance) { f = other; distance = d; }
  }
  return f && { f, distance };
}

// 头顶和武学栏共用这一帧的距离、兵器和消耗。实际按键仍按出手时的状态重算。
export function slotStates(g) {
  return g.save.slots.map(id => {
    if (!id) return null;
    const q = readiness(g, id);
    if (q.ready && FINISH[id]) q.target = target(g, id);
    return q;
  });
}

export function closer(g, slots, manual = false) {
  if (!g.player || g.guide.active) return null;
  let best = null, top = -1;
  g.save.slots.forEach((id, i) => {
    if (!FINISH[id]) return;
    const q = slots ? slots[i] : readiness(g, id);
    if (!q.ready || (!manual && q.blood)) return;
    const aim = slots ? q.target : target(g, id);
    if (!aim) return;
    const n = FINISH[id].mul - aim.distance * CLOSER.distanceWeight;
    if (n > top) { top = n; best = { i, id, f: aim.f, blood: q.blood }; }
  });
  return best;
}

/** 按下收尾键。没在交手时当交互键用；早按了就等一等 */
export function pressCloser(g) {
  if (g.near && !g.foes.some(f => f.aggro && !f.dead)) return g.interact();
  g.want = { k: 'close', t: CLOSER.wait }; tryClose(g);
}
export function tryClose(g) {
  const c = g.canAct() && closer(g); if (!c) return;
  // 对准这个敌人，不看鼠标指着哪里
  const p = g.player, f = c.f; g.want = null; p.lock = { f, t: CLOSER.lock }; p.comboFoe = f; p.aim = Math.atan2(f.z - p.z, f.x - p.x); p.mouseAim = p.aim; g.aimAt = { x: f.x, z: f.z };
  g.cast(c.i);
}
function closeReason(g) {
  const p = g.player, slots = slotStates(g);
  if (closer(g, slots)) {
    if (p.hurt > 0) return '受击中';
    if (p.dashT > 0) return '闪避中';
    if (p.act) return '还在出招';
    return '再按 ' + g.controls.name('close') + ' 收尾';
  }
  const hand = closer(g, slots, true);
  if (hand) return '逆脉需手动按 ' + g.controls.name('art' + (hand.i + 1));

  let open = false, weapon = '', gap = Infinity, cd = Infinity, far = false;
  for (const f of g.foes) {
    if (f.dead || f.hidden || !live(f)) continue;
    const d = Math.hypot(f.x - p.x, f.z - p.z);
    if (d >= CLOSER.range && !f.aggro) continue;
    open = true;
    g.save.slots.forEach((id, i) => {
      if (FINISH[id]?.mark !== f.mark.k) return;
      const q = slots[i];
      if (q.need) weapon ||= NEED_NAME[q.need];
      else if (q.cd) cd = Math.min(cd, q.cd);
      else if (q.gap && !q.blood) gap = Math.min(gap, q.gap);
      else if (d >= (SKILLS[id].reach || CLOSER.range)) far = true;
    });
  }
  if (far) return '再靠近些';
  if (cd < Infinity) return '还需冷却 ' + cooldown(cd) + ' 息';
  if (gap < Infinity) return g.flow.has('nimai') ? '逆脉气血不足' : '内力还差 ' + gap;
  if (weapon) return '收尾需要' + weapon;
  return open ? '栏里没有对应收尾' : '还没有破绽';
}

export function missClose(g) {
  const p = g.player;
  if (p.hp <= 0 || g.cine || g.guide.active || !g.foes.some(f => f.aggro && !f.hidden && !f.dead)) return;
  g.text(p.x, p.gy + 2.6, p.z, closeReason(g), { c: '#d8ccb4', input: true });
}
