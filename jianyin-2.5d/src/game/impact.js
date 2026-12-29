import { PITCH, STRETCH, clamp, rng } from '../engine/common.js';
import { bearing, landStroke, lastStroke } from './lastStroke.js';
import { T } from '../engine/fx.js';
import { FALL, FINISH, REACTION as R, TECHNIQUE as V } from '../data/effects.js';

const screenAngle = d => Math.atan2(-Math.sin(d) * Math.sin(PITCH), Math.cos(d));
const unit = x => clamp(x, 0, 1);
const smooth = x => unit(x) ** 2 * (3 - 2 * unit(x));

// 新增的碎屑用自己的种子，增减粒子不能改变会心、敌招和掉落。
function spray(g, at, n, seed, spawn) {
  n = g.fx.allowance(n, V.budget);
  if (!n) return;
  const rnd = rng(Math.floor((seed + at.x * .7 + at.z * .9) * 65536));
  for (let i = 0; i < n; i++) g.fx.spawn({ ...at, seed: rnd() * 9, ...spawn(i, rnd) });
}

function jolt(a, dir, kind, scale = 1) {
  const { force, time } = R[kind];
  a.impact = { dir, time, age: 0, force: force * scale, kind };
}

// 交手的顿挫由战斗帧驱动。只改变姿态，绝不延长硬直或中断霸体。
export function stepImpact(a, dt) {
  const hit = a.impact;
  if (hit && (hit.age += dt) >= hit.time) a.impact = null;
}

export function recoil(a) {
  const h = a.impact;
  if (!h || a.pose === 'dead') return 0;
  const t = unit(h.age / h.time);
  return h.force * (1 - t) * (Math.cos(t * Math.PI * 1.65) + .35 * Math.sin(t * Math.PI));
}

function point(a, dir, r = .22) {
  return {
    x: a.x - Math.cos(dir) * r,
    y: (a.gy || 0) + (a.air || 0) * STRETCH + 1.15 * (a.scale || 1),
    z: a.z - Math.sin(dir) * r,
  };
}

// 兵刃、拳脚先保留原有轮廓，在接触点点出附带的劲力。连击只在第一拍补这一笔。
function contact(g, target, at, dir, el) {
  if (el !== 'chill' && el !== 'burn' && el !== 'poison') return;
  if (target.lastTouch === el && target.touchUntil > g.time) return;
  if (el === 'chill' && target.thawAt > g.time) return;
  target.lastTouch = el;
  target.touchUntil = g.time + R.touch;
  const q = FINISH[el], calm = g.fx.dim;
  spray(g, at, calm ? 2 : 4, dir + g.time, (i, rnd) => {
    const angle = dir + (rnd() - .5) * 2.2;
    const k = 2.4 + rnd() * 3, x = Math.cos(angle) * k, z = Math.sin(angle) * k;
    const bit = { color: i % 2 ? q.edge : q.color, up: 1, zb: 2, grow: .21,
      a: calm ? .48 : .86, life: .25 + rnd() * .12, drag: 3.4 };
    if (el === 'chill') return { ...bit, type: T.CRYSTAL, w: .27 + rnd() * .33, h: .119,
      rot: angle, spin: (rnd() - .5) * 14, add: .58, v: [x, (rnd() - .23) * 6, z], g: 16 };
    if (el === 'burn') return { ...bit, type: T.EMBER, w: .56 + rnd() * .51, h: .92 + rnd() * .5,
      rot: -Math.cos(angle) * .52, v: [x * .72, rnd() * 4.2, z * .72] };
    return { ...bit, type: i % 2 ? T.SOFT : T.SMOKE, add: i % 2, w: i % 2 ? .34 : .77,
      v: [x, (rnd() - .28) * 3, z], grow: i % 2 ? .15 : 1.3 };
  });
}

function weaponDust(g, f) {
  const w = f.fall.weapon;
  if (!w) return;
  const { endX: x, endZ: z } = w, y = g.view.ground(x, z) + .085;
  const wood = w.id === 'staff' || w.id === 'bow';
  const a = Math.atan2(f.fall.dz, f.fall.dx);
  spray(g, { x, y, z }, g.fx.dim || wood ? 2 : 5, f.id + a, (i, rnd) => {
    const dir = a + (rnd() - .5) * 2.4;
    const speed = 2.7 + rnd() * 4;
    return { type: wood ? T.SMOKE : T.SPARK, up: 1, zb: 1, floor: y, life: .19 + rnd() * .17,
      w: .37 + rnd() * .51, h: wood ? .41 : .062, grow: wood ? 1.18 : .17,
      color: wood ? (g.map.snow ? FALL.snow : FALL.earth) : i % 2 ? R.parry : R.steel,
      align: !wood, add: wood ? 0 : .71, a: g.fx.dim || wood ? .55 : .9,
      v: [Math.cos(dir) * speed, 1.05 + rnd() * 2.95, Math.sin(dir) * speed], drag: 3, g: 17 };
  });
}

export function hitEnemy(g, f, o, crit, el) {
  const dir = o.dir ?? Math.atan2(f.z - g.player.z, f.x - g.player.x);
  const big = crit || o.mul > R.hard;
  const kind = big ? 'heavy' : 'light';
  const blade = ['saber', 'sword', 'blade'].includes(o.type);
  const dart = ['hidden', 'finger', 'bow'].includes(o.type);
  const color = o.swing?.cue?.counter ? R.parry : o.type === 'hidden' ? V.dart : V[o.type] || o.color || R.steel;
  const at = point(f, dir);
  contact(g, f, at, dir, el);
  const size = R[kind].size * (dart ? .8 : 1);
  const heading = screenAngle(dir);
  if (!f.dummy) jolt(f, dir, kind, f.boss || f.armor ? R.armour : 1);
  // 刀剑切过衣身，拳掌向外推出，箭与指力在入射点收束。
  const tilt = blade ? (g.fx.random() < .5 ? -.83 : .83) : (g.fx.random() - .5) * .3;
  g.fx.spawn({ type: blade || dart ? T.IMPACT : T.BURST, ...at, w: size * (blade ? 1.5 : 1),
    h: size * (dart ? .53 : .91), life: big ? .18 : .125, rot: heading + tilt, color, up: 1, zb: 3 });
  if (big) g.fx.spawn({ type: T.WAKE, ...at, w: 1.2, grow: 2.2, life: .25,
    up: 1, color: crit ? R.parry : color, a: .7, zb: 2 });
  g.fx.burst(crit ? 9 : 5, (i, rnd) => {
    const width = .19 + rnd() * .43;
    const life = .16 + rnd() * .24;
    const a = dir + (rnd() - .5) * 2.1;
    const speed = (big ? 5 : 3) + rnd() * 4;
    const vy = (rnd() - .3) * 6;
    const vz = Math.sin(a) * speed + (rnd() - .5) * 2;
    const ink = i % 3 === 2;
    return { ...at, type: ink ? T.INK : T.SPARK, up: 1, w: ink ? width * .44 : width,
      h: ink ? .086 : .069, grow: .23, life, color: ink ? R.ink : color, add: ink ? 0 : .88,
      a: .88, align: true, v: [Math.cos(a) * speed, vy, vz], drag: 3.2, g: 13, zb: 2 };
  });
  g.fx.burst(1, (i, rnd) => ({ type: T.INK, x: f.x + (rnd() - .5), y: (f.gy || 0) + .04,
    z: f.z + (rnd() - .5), w: .32 + rnd() * .48, life: 1.25, color: R.ink, a: .27, add: 0, seed: rnd() * 9 }));
}

export function hitPlayer(g, dir, damage, shot, directed, el) {
  const p = g.player, heavy = damage > g.stats.maxHp * R.strongHit;
  const kind = heavy ? 'heavy' : 'light', color = R.flesh;
  if (directed) bearing(g, screenAngle(dir), 'hit', kind);
  jolt(p, dir, kind, p.act?.super || g.buffs.iron ? R.armour : 1);
  const at = point(p, dir), angle = screenAngle(dir), w = R[kind].size;
  contact(g, p, at, dir, el);
  g.fx.spawn({ ...at, up: 1, type: shot ? T.IMPACT : T.BURST, w, h: w * .74, rot: angle,
    life: .17, color, zb: 3, seed: 1 + Math.abs(dir) });
  g.fx.spawn({ ...at, type: T.IMPACT, w: w * 1.33, h: w * .9, rot: angle + (shot ? 0 : .7),
    up: 1, life: .12, color: R.ink, add: 0, a: .51, zb: 2, seed: dir });
  spray(g, at, heavy ? 8 : 4, dir + g.time, (i, rnd) => {
    const a = dir + (rnd() - .5) * 2, speed = 2 + rnd() * 5;
    return { type: i % 2 ? T.INK : T.SPARK, up: 1, w: .24 + rnd() * .4, h: .08, life: .21 + rnd() * .2,
      color: i % 2 ? R.ink : color, add: i % 2 ? 0 : .8, zb: 2, align: true, grow: .15,
      v: [Math.cos(a) * speed, (rnd() - .2) * 5, Math.sin(a) * speed], g: 11, drag: 2.6 };
  });
}

export function clash(g, a, dir, kind) {
  const parry = kind === 'parry', broken = kind === 'break';
  const color = parry || broken ? R.parry : R.ward;
  const at = point(a, dir, broken ? 0 : .62);
  const heading = screenAngle(dir), w = broken || parry ? R.break.size : R.block.size;
  if (a === g.player) bearing(g, heading, kind);
  jolt(a, dir, broken ? 'break' : 'block');
  if (parry) a.impact.parried=true;
  g.fx.spawn({ ...at, type: T.WAKE, up: 1, w: w * .54, grow: parry ? 1.5 : 2.18, life: .24, a:parry ? .58 : 1, color, zb: 3, seed: dir });
  spray(g, at, broken ? 9 : parry ? 7 : 4, dir, (i, rnd) => {
    const rot = heading + (i % 2 ? 1 : -1) * (1.1 + rnd() * .95);
    return { type: broken ? T.ROCK : T.SPARK, up: 1, w: (.13 + rnd() * .24) * w, h: broken ? .14 : .064,
      grow: .12, life: .21 + rnd() * .14, color, rot, spin: broken ? rnd() * 8 : 0, zb: 3,
      v: [Math.cos(rot) * 5, Math.sin(rot) * 6, (rnd() - .5) * 2], g: 13, drag: 3.4 };
  });
}

export function fall(g, f, o) {
  const heavy = o.kb > 6 || o.mul > R.hard || f.air > 0;
  const style = f.spare ? FALL.spare : f.boss ? FALL.boss : heavy ? FALL.heavy : FALL.light;
  const dir = o.dir ?? Math.atan2(f.z - g.player.z, f.x - g.player.x);
  const dx = Math.cos(dir), dz = Math.sin(dir);
  // 沿视线倒下仍会看成站姿，落地前让肩背侧翻，击退方向仍取原方向。
  const side = Math.abs(dx) < FALL.side ? FALL.side * (Math.abs(dx) < .08 ? -f.face : Math.sign(dx)) : dx;
  const len = Math.hypot(side, dz);
  f.fall = { style, finish: lastStroke(g, f, o), dx: side / len, dz: dz / len, height: f.air || 0 };
  if (f.wpn && !f.spare && f.hx !== undefined) {
    const { dx, dz } = f.fall, { slide, drift } = FALL.weapon;
    f.fall.weapon = {
      id: f.wpn, x: f.hx, y: f.hy, z: f.hz, ang: f.sWa ?? 1, face: f.drawFace ?? f.face,
      endX: f.hx + dx * slide + dz * drift, endZ: f.hz + dz * slide - dx * drift,
    };
  }
  f.pose = 'dead';
  f.kx = dx * style.speed;
  f.kz = dz * style.speed;
  f.vy = f.jx = f.glow = f.frozen = f.bind = 0;
  f.impact = f.dye2 = null;
  if (Math.abs(dx) > .08) f.face = dx > 0 ? -1 : 1;
  // 墨点随人落地，避免留在挨打的位置。
  g.fx.burst(4, (i, rnd) => ({ type: T.INK, x: f.x + (rnd() - .5) * .7,
    y: (f.gy || 0) + 1.1, z: f.z + (rnd() - .5) * .35, w: .1 + rnd() * .26,
    h: .09, life: style.land, color: FALL.ink, a: .7, add: 0, up: 1,
    v: [dx * (i + 1), 1.3 + i * .23, dz * (i + 1)], g: 15, align: true }));
}

function groundDust(g, f, ash) {
  const { dx, dz } = f.fall, k = f.scale || 1;
  const x = f.x + dx * k, z = f.z + dz * k, y = g.view.ground(x, z) + .07;
  const color = g.map.snow ? FALL.snow : FALL.earth;
  if (!ash) {
    weaponDust(g, f);
    landStroke(g, f, { x, y, z });
    g.fx.spawn({ x, y, z, type: T.WAKE, w: 1.1 * k, h: .64 * k, rot: Math.atan2(dz, dx),
      grow: 3.2, life: .36, color, a: .64, add: 0, seed: f.id });
  }
  spray(g, { x, y, z }, ash ? FALL.ash : FALL.dust, f.id, (i, rnd) => {
    const a = i * 2.4, d = (rnd() - .5) * 1.55, v = .65 + rnd() * 1.65;
    if (ash) return { type: T.INK, up: 1, x: x + dx * d, z: z + dz * d, y: y + rnd() * .34,
      w: .07 + rnd() * .16, h: .1, grow: .12, spin: rnd() * 5, life: .42, delay: i * .045,
      color: f.boss && i % 3 === 0 ? R.parry : i % 3 === 1 && f.fall.finish ? FINISH[f.fall.finish].edge : FALL.ink, a: .65, add: 0,
      v: [.45 + rnd() * .44, .42 + rnd() * .58, (rnd() - .5) * .4], drag: .8 };
    return { type: T.SMOKE, x: x + dx * d, z: z + dz * d, w: .88, h: .54, up: 1,
      grow: 1.8, life: .36 + rnd() * .25, color, add: 0, a: .61,
      v: [Math.cos(a) * v, rnd() * .72, Math.sin(a) * v], drag: 2 };
  });
}

export function stepFall(g, f, dt) {
  if (!f.fall) { f.deadT ??= 0; fall(g, f, {}); }
  const { style } = f.fall, prev = f.deadT;
  const t = f.deadT += dt, u = unit(t / style.land);
  const bounce = unit((t - style.land) / FALL.settle);
  f.air = f.fall.height * (1 - u * u) + style.rise * 4 * u * (1 - u);
  f.fall.turn = smooth((t - style.hold) / (style.land - style.hold))
    - Math.sin(bounce * Math.PI) * (1 - bounce) * style.rebound;
  if (prev < style.land && t >= style.land) groundDust(g, f, false);
  if (prev < FALL.fade && t >= FALL.fade) groundDust(g, f, true);
  f.alpha = 1 - smooth((t - FALL.fade) / (FALL.end - FALL.fade));
  return t < FALL.end;
}
