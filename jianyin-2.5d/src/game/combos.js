// 破绽与连环。命中属于哪门武学由 game.src 标明：施展时记下，延时、飞行物和场地都会带着它
import { detonate } from './embers.js';
import { T } from '../engine/fx.js';
import { SKILLS, NEED_NAME } from '../data/arts.js';
import { readiness, cooldown } from './readiness.js';
import { MARKS, MAKE, FINISH, PAYOFF, SPREAD, CHAIN, CLOSER, PAIRS, ROUTES, RELAY } from '../data/combos.js';
import { route } from './routes.js';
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
  const level = SKILLS[id].levels?.[(g.save.skills[id] || 1) - 1];
  return { id, n: ++casts, paid: false, level };
}

/** 普攻只续同类破绽，不改掉已经排好的下一手。 */
export function brand(g, f, k, quiet, weak, from) {
  if (f.dead || f.practice) return;
  const M = MARKS[k], fresh = !live(f) || f.mark.k !== k;
  if (weak && live(f)) {
    if (!fresh) { f.mark.t = M.life; f.mark.tick = .5; }
    return;
  }
  const src = g.src;
  // 飞行中的前一招或场地后续命中不能让已经接好的连招从头再来。
  if (src && f.mark?.cast >= src.n) return;
  const path = route(g.save, from);
  f.mark = { k, t: M.life, life: M.life, tick: .5, from, path, cast: src?.n };
  if (closer(g)) g.tip('close');
  if (fresh && !quiet) g.text(f.x, f.gy + 3.1, f.z, M.name, { c: M.c });
}

function advanceRoute(g, f, m) {
  const path = m.path.slice(1), k = FINISH[path[0]]?.mark || m.k, life = MARKS[k].life;
  f.mark = { ...m, k, t: life, life, path, cast: g.src.n, follow: true };
}

/** 每招对同一人只接一次，余下几拳沿用第一次的威力，补伤不再吃收尾。 */
export function finish(g, f, o) {
  const src = g.src, F = src && FINISH[src.id], m = f.mark;
  if (!F || o.type === 'dot' || o.payoff) return 1;
  const repeat = src.links?.get(f);
  if (repeat) return repeat;
  if (!live(f) || m.cast >= src.n) return 1;
  const next = m.path?.[0], pending = FINISH[next];
  if (m.k !== F.mark && next !== src.id) return 1;
  // 手动可以省去聚敌和击飞。其余连续收尾按同一顺序结算，提前按只出普通招式。
  const required = m.follow || (m.path?.length > 1 && pending && !pending.bowl);
  if (required && next !== src.id) return 1;
  if (m.from && !ROUTES[m.from]?.some(line => line.includes(src.id))) return 1;
  // 练到能补伤，太极借力才按完整反击结算。
  const level = src.lent && src.level?.extra ? null : src.level;
  const k = level?.link ?? 1, base = RELAY.early[src.id];
  const mul = k === 1 ? F.mul : base + (F.mul - base) * k;
  if (next === src.id && m.path.length > 1) {
    advanceRoute(g, f, m);
    if (F.bowl) {
      o.kb = RELAY.push;
      bowl(g, f, F.bowl, o.dir);
    }
    if (F.stun) o.stun = Math.max(o.stun || 0, F.stun);
    const middle = F.bowl ? RELAY.middle : mul;
    (src.links ??= new Map()).set(f, middle);
    return middle;
  }
  (src.links ??= new Map()).set(f, mul);
  m.spent = src.n;
  m.cast = src.n;
  m.t = 1.2;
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
    if (!level || level.extra) {
      const impact = PAYOFF.mul * (level?.extra[src.id] ?? F.mul);
      const extra = RELAY.bonus + (impact - RELAY.bonus) * k * (m.follow ? RELAY.follow : 1);
      g.after(.09, () => g.hitFoe(f, { mul: extra, payoff: true, type: 'move', dir: Math.atan2(f.z - p.z, f.x - p.x), color: M.color, poise: PAYOFF.poise, pierce: true, el: null }));
    }
    if (F.qi) p.qi = Math.min(g.stats.maxQi, p.qi + F.qi);
    if (F.cd) p.cds[src.id] = Math.max(0, p.cds[src.id] - F.cd);
    if (F.trim) for (const k in p.cds) if (k !== src.id) p.cds[k] = Math.max(0, p.cds[k] - F.trim);
  }
  if (F.stun) o.stun = Math.max(o.stun || 0, F.stun);
  if (F.venom) f.venom = F.venom;
  if (F.burst) g.after(.05, () => { g.fx.spawn({ type: T.CRACK, x: f.x, y: f.gy + .06, z: f.z, w: 4.6, life: .8, color: M.color }); g.area(f.x, f.z, 2.6, q => { if (q !== f) g.hitFoe(q, { mul: F.burst, type: 'saber', dir: Math.atan2(q.z - f.z, q.x - f.x), kb: 5, color: M.color }); }); });
  if (F.bowl) bowl(g, f, F.bowl, o.dir);
  return mul;
}

/** 靠山崩：飞出去的人撞到谁，谁也失衡 */
function bowl(g, f, mul, dir) {
  const src = g.src;
  if (!src.level?.extra) return;
  // 同一靠撞飞多人时共用名单。撞伤不能再收尾，也不能盖掉下一拳。
  const hit = src.bowled ??= new Set();
  g.zone({ life: .45, every: 9, follow: f, step() {
    g.area(f.x, f.z, .9, q => {
      if (q === f || hit.has(q)) return;
      hit.add(q);
      const hurt = g.hitFoe(q, { mul, type: 'fist', dir, kb: 7, poise: 25, echo: true, el: null });
      if (hurt && !live(q)) brand(g, q, 'off');
    });
  } });
}

/** 命中之后：铺垫招留破绽，飞蝗石传破绽，两门武学互相接应 */
export function afterHit(g, f, o) {
  const src = g.src, id = src?.id;
  if (!id || o.type === 'dot' || o.payoff || f.dead) return;
  if (f.venom) { if (o.el === 'poison' || o.type === 'hidden') f.poisonD = Math.max(f.poisonD || 0, g.stats.atk * .14 * f.venom); f.venom = 0; }
  const first = !src.struck?.has(f);
  if (first) (src.struck ??= new Set()).add(f);
  const m = f.mark;
  if (!first && MAKE[id] && live(f) && m.cast === src.n && !m.follow) {
    m.t = m.life;
    m.tick = .5;
  } else if (first && live(f) && m.path?.[0] === id && !FINISH[id]) {
    advanceRoute(g, f, m);
  } else if (first && MAKE[id]) {
    brand(g, f, MAKE[id], false, false, id);
  }
  if (id === SPREAD.id && live(f) && !['chaoshui', 'xuefeng', 'saber'].includes(f.mark.from)) {
    const mark = f.mark;
    mark.t = mark.life;
    mark.tick = .5;
    g.foes.filter(q => q !== f && !q.dead && !q.hidden && !live(q) && Math.hypot(q.x - f.x, q.z - f.z) < SPREAD.range)
      .sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))
      .slice(0, SPREAD.n).forEach(q => {
        brand(g, q, mark.k, false, false, mark.from);
        if (q.mark?.cast === src.n) q.mark = { ...mark, tick: .5, cast: src.n };
      });
  }
  if (!first) return;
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
      brand(g, q, 'bleed', false, false, 'bow');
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

function option(g, f, states) {
  const ids = g.save.slots;
  // 武学留下的路数只认下一招。普通失衡（例如弹反）按固定轻重挑选，不因冷却跳到另一招。
  if (f.mark.path) return f.mark.path.length ? ids.indexOf(f.mark.path[0]) : -1;
  let best = -1, priority = -1;
  for (let i = 0; i < ids.length; i++) {
    const F = FINISH[ids[i]], q = states[i];
    if (!F || F.mark !== f.mark.k) continue;
    const rank = q.need ? 0 : q.blood ? 1 : 2;
    if (rank < priority || (rank === priority && F.mul <= FINISH[ids[best]].mul)) continue;
    best = i;
    priority = rank;
  }
  return best;
}

// 只选定一个人和一招。先定路数再查冷却、距离和内力，让等待中的提示也能指向原招。
export function slotStates(g) {
  const states = g.save.slots.map(id => id ? readiness(g, id) : null);
  const p = g.player;
  if (!p || g.guide.active) return states;
  let best = null;
  for (const f of g.foes) {
    if (f.dead || f.hidden || f.friendly || !live(f)) continue;
    const distance = Math.hypot(f.x - p.x, f.z - p.z);
    if (distance >= CLOSER.range && !f.aggro) continue;
    const i = option(g, f, states);
    if (i < 0) continue;
    const id = g.save.slots[i], q = states[i];
    const far = distance >= (SKILLS[id].reach || CLOSER.range);
    const rank = f === p.autoTarget ? 0 : f.mark.follow ? 1 : 2;
    const near = !far && q.ready && !q.blood;
    if (best && (rank > best.rank || (rank === best.rank &&
        (near !== best.near ? !near : distance >= best.distance)))) continue;
    best = { i, id, f, far, distance, rank, near, blood: q.blood };
  }
  if (best) {
    const q = states[best.i];
    q.plan = best;
    if (q.ready && !best.far) q.target = best;
  }
  return states;
}

export function closer(g, slots, manual = false) {
  if (!g.player || g.guide.active) return null;
  const c = (slots || slotStates(g)).find(q => q?.target)?.target;
  return c && (manual || !c.blood) ? c : null;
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
    return '再按 ' + g.controls.name('close') + ' 接招';
  }
  const hand = closer(g, slots, true);
  if (hand) return '逆脉需手动按 ' + g.controls.name('art' + (hand.i + 1));

  const q = slots.find(s => s?.plan);
  if (q) {
    const name = SKILLS[q.plan.id].name + ' ';
    if (q.need) return name + '需要' + NEED_NAME[q.need];
    if (q.cd) return name + '还需冷却 ' + cooldown(q.cd) + ' 息';
    if (q.gap && !q.blood) return name + (g.flow.has('nimai') ? '逆脉气血不足' : '内力还差 ' + q.gap);
    return name + '再靠近些';
  }
  const open = g.foes.some(f => !f.dead && !f.hidden && live(f) &&
    (f.aggro || Math.hypot(f.x - p.x, f.z - p.z) < CLOSER.range));
  return open ? '栏里没有对应招式' : '还没有破绽';
}

export function missClose(g) {
  const p = g.player;
  if (p.hp <= 0 || g.cine || g.guide.active || !g.foes.some(f => f.aggro && !f.hidden && !f.dead)) return;
  g.text(p.x, p.gy + 2.6, p.z, closeReason(g), { c: '#d8ccb4', input: true });
}
