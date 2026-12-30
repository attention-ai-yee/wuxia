import { stepSea, tryTide, tideStep } from './finale.js';
import { swordWard } from './swordWard.js';
import { resetGuard, movePower } from './counterplay.js';
import { ROAD } from '../data/roads.js';
import { checkPressure, clearPressure, stepPressure } from './pressure.js';
import { flank, follow, held, pickMove, plan } from './wit.js';
import { stepFall, stepImpact } from './impact.js';
import { REACH, TECHNIQUE as V } from '../data/effects.js';
import { seasoned } from './legacy.js';
import { eliteStep } from './elites.js';
// 敌人的脑子：巡逻、发觉、包围、轮流出手；首领半血后换招
import { T } from '../engine/fx.js';
import { HALF } from '../data/scenes.js';
import { FOES, foeScale, AGGRO } from '../data/foes.js';
import { COL } from '../data/arts.js';
import { arc, scr, Y } from './combat.js';
import { dust } from './skills.js';
import { clamp, angDiff } from '../engine/common.js';
import { FOE_RULE, PACE, MODE } from '../data/rules.js';
import { stepFoePair, markSnareFired, markHeavyFired, holdingForPair, snarePlayer } from './foe_pair.js';

const WARN = V.danger;
const swingOf = f => ({ saber: 'swing_saber', sword: 'swing_sword', dagger: 'swing_sword', staff: 'swing_heavy' }[f.wpn] || 'swing_fist');
let uid = 1;
export function makeFoe(kind, x, z, lv, o = {}) {
  const d = FOES[kind], s = foeScale(lv), pace = PACE[d.boss ? 'boss' : 'foe'], over = Math.max(0, lv - (o.base ?? lv)), grow = o.grow || PACE.boss.grow, hp = Math.round(d.hp * pace.hp * (d.boss ? 1 + over * grow.hp : s.hp) * (1 + lv * PACE.gear.hp));
  return { id: uid++, kind, ...d, moves: d.moves, lv, x, z, hx0: x, hz0: z, maxHp: hp, hp, atkV: d.atk * pace.atk * (d.boss ? 1 + over * grow.atk : s.atk) * (1 + lv * PACE.gear.atk), rad: .42 * (d.scale || 1), poise: d.poise || 52, poiseV: d.poise || 52, face: Math.random() < .5 ? 1 : -1, dir: 'side', dist: Math.random() * 5, pose: 'idle', cds: {}, kx: 0, kz: 0, think: Math.random(), orbit: Math.random() < .5 ? 1 : -1, home: true, ...o };
}
export function stepFoeCoord(g, dt) {
  stepFoePair(g, dt, begin);
}

export function stepFoe(g, f, dt) {
  stepImpact(f, dt);
  if ((!f.aggro || f.dead || g.mode===MODE[0]) && (f.closed || f.reckless || f.counterUntil)) resetGuard(f);
  if (f.kind==='xie') f.swordWard=swordWard(g,f);
  if (f.kind==='master') stepSea(g,f);
  if (f.boss) stepPressure(g, f);
  const p = g.player; f.flash = Math.max(0, (f.flash || 0) - dt * 6); f.inv0 = 0;
  if (f.dummy) {
    for (const k of ['stagger', 'stun', 'frozen', 'hurt', 'burn', 'poison', 'slow', 'sunder', 'steady', 'chillT']) if (f[k] > 0) f[k] -= dt;
    if (!(f.chillT > 0)) f.chill = 0;
    f.dotT = (f.dotT || 0) + dt;
    if (f.dotT > .5) { f.dotT = 0; if (f.burn > 0) g.hitFoe(f, { mul: f.burnD * .5 / g.stats.atk, type: 'dot', el: 'burn', tc: '#ff9b52' }); if (f.poison > 0) g.hitFoe(f, { mul: f.poisonD * .5 / g.stats.atk, type: 'dot', el: 'poison', tc: '#a4dd62' }); }
    f.jx = f.hurt > 0 ? Math.sin(f.hurt * 95) * .12 * f.hurt : 0;
    f.hp = f.maxHp; f.aggro = false; f.x = f.hx0; f.z = f.hz0;
    return true;
  }
  if (f.dead) { slide(g, f, dt); return stepFall(g, f, dt); }
  for (const k of ['stagger', 'stun', 'frozen', 'hurt', 'burn', 'poison', 'slow', 'sunder', 'steady', 'chillT', 'invul']) if (f[k] > 0) f[k] -= dt; if (!(f.chillT > 0)) f.chill = 0;
  f.dotT = (f.dotT || 0) + dt; if (f.dotT > .5) { f.dotT = 0; if (f.burn > 0) { g.hitFoe(f, { mul: f.burnD * .5 / g.stats.atk, type: 'dot', el: 'burn', tc: '#ff9b52' }); g.fx.spawn({ type: T.FLAME, x: f.x, y: f.gy + 1.2, z: f.z, w: 1.1, h: 1.7, life: .4, up: 1, color: COL.fire, zb: 2 }); } if (f.poison > 0) { g.hitFoe(f, { mul: f.poisonD * .5 / g.stats.atk, type: 'dot', el: 'poison', tc: '#a4dd62' }); g.fx.spawn({ type: T.SOFT, x: f.x, y: f.gy + 1.6, z: f.z, w: .6, life: .6, up: 1, color: COL.green, v: [0, .8, 0] }); } if (f.dead) return true; }
  if (f.vy !== undefined) { f.air = (f.air || 0) + f.vy * dt; f.vy -= 13 * dt; if (f.air <= 0) { f.air = 0; f.vy = undefined; } }
  if (f.elite) eliteStep(g,f,dt);
  if (f.bind > 0) f.bind -= dt; f.dye2 = f.frozen > 0 ? [.6, .85, 1.2, 0] : f.bind > 0 ? [.75, .92, 1.12, 0] : null; f.wa = undefined;
  slide(g, f, dt); if (f.frozen > 0) return true;
  if (f.stagger > 0 || f.stun > 0) { f.act = null; f.pose = f.stagger > 0 ? 'hurt' : 'idle'; f.jx = f.stun > 0 ? Math.sin(f.stun * 40) * .02 : 0; if (g.fx.random() < dt * 5) g.fx.spawn({ type: T.STAR, x: f.x + (g.fx.random() - .5), y: f.gy + 2.4, z: f.z, w: .6, life: .3, up: 1, color: COL.gold }); return true; } f.jx = 0;
  if (f.hurt > 0) { f.pose = 'hurt'; return true; }
  // 携药者只沿车辙逃跑，受击、冻结和击退仍先按普通敌人的规则处理。
  if (f.courier) {
    const to=f.destination;
    const dx=to.x-f.x, dz=to.z-f.z;
    f.dir=to.dir; f.face=to.face;
    const left=Math.hypot(dx,dz);
    if (left>.01 && dt>0) go(g,f,dx,dz,Math.min(f.spd,left/dt),dt,.01);
    else f.pose='idle';
    return true;
  }
  const target = g.flow.lure(f);
  const dx = target.x - f.x, dz = target.z - f.z, d = Math.hypot(dx, dz), ang = Math.atan2(dz, dx), up = p.hp > 0;
  if (f.raid && !f.act && d>ROAD.lure && g.save.road.cart?.id===f.raid) {
    const c=g.save.road.cart;
    f.aggro=false;
    f.face=c.x>f.x?1:-1;
    f.dir='side';
    const a=Math.atan2(c.z-f.z,c.x-f.x);
    if (Math.hypot(f.x-c.x,f.z-c.z)>ROAD.cartReach) go(g,f,Math.cos(a),Math.sin(a),f.spd,dt,0);
    else f.pose=c.age%ROAD.round>ROAD.round-ROAD.swing ? 'strike' : 'idle';
    return true;
  }
  if (f.practice && !f.act) {
    if(g.guide.ready(f,dt,d,ang)) begin(g,f,f.moves[0],ang);
    return true;
  }
  if (f.act) { stepAct(g, f, dt * g.flow.pace(f, d), d, ang); return true; }
  if (!f.aggro) {
    const sight = f.boss ? AGGRO.bossSight : f.site ? AGGRO.siteSight : AGGRO.sight;
    if (f.back != null && !(up && d < (f.boss ? sight : 4.5))) return goHome(g, f, d, dt);
    if (up && !g.cine && d < sight && !f.asleep) { wake(g, f); }
    else { f.think -= dt; if (f.think < 0) { f.think = 2 + Math.random() * 3; const a = Math.random() * 6.3, r = Math.random() * 2.4; f.tx = f.hx0 + Math.cos(a) * r; f.tz = f.hz0 + Math.sin(a) * r; } if (f.tx !== undefined && !f.boss) go(g, f, f.tx - f.x, f.tz - f.z, f.spd * .3, dt, .3); else f.pose = 'idle'; return true; }
  }
  const lose = f.boss ? AGGRO.bossLose : AGGRO.lose, leash = f.boss ? AGGRO.bossLeash : f.site ? AGGRO.siteLeash : AGGRO.leash, seenT = f.boss ? AGGRO.bossSeen : AGGRO.seen;
  f.seen = d < lose ? seenT : f.seen - dt;
  if (!up || (f.seen < 0 && !f.leashless) || (!f.leashless && d > lose && Math.hypot(f.x - f.hx0, f.z - f.hz0) > leash)) { f.aggro = false; f.act = null; f.back = 0; if (f.boss) { if(g.boss===f)g.boss=null; f.swordWard=null; f.sea=null; f.hp = f.maxHp; f.phase = f.seasoned ? 1 : 0; if (!f.seasoned) { f.moves = FOES[f.kind].moves; f.spd = FOES[f.kind].spd; } f.link = f.chained = null; f.elapsed=0; f.wounded=false; clearPressure(f); } f.tx = f.hx0; f.tz = f.hz0; f.think = 6; return true; }
  for (const k in f.cds) f.cds[k] -= dt; f.rest = (f.rest || 0) - dt * g.mode.pace;
  if (f.boss && !f.phase && (f.sea ? f.sea.phase>0 : f.hp < f.maxHp * .55)) { f.phase = 1; f.invul = .8; if (HALF[f.kind]) f.say = { s: HALF[f.kind], t: 0 }; f.poiseV = f.poise; g.text(f.x, f.gy + 3.4, f.z, '怒！', { c: '#ff5a3c', big: true }); g.fx.spawn({ type: T.RING, x: f.x, y: f.gy + .1, z: f.z, w: 1, grow: 9, life: .6, color: COL.red }); g.view.shake = .9; g.audio.play('rage', f); g.flashLight(f.x, f.z, COL.red, 2, 8, .8); f.moves = [...f.moves, ...(f.rage || [])]; f.spd *= 1.12; g.bossLine?.(f); }
  const mv = f.moves, way = g.arena ? null : g.paths.steer(f, dt); if (!holdingForPair(g, f) && f.rest <= 0 && (f.boss || f.press > g.time || g.attackers() < g.maxAttackers())) {
    if (f.sea && tryTide(g,f,d)) return true;
    const can = mv.map((m, i) => [m, i]).filter(([m, i]) => !(f.cds[i] > 0) && d < m.range + .4 && d > (m.min || 0) && !(way !== null && d > 3 && m.t !== 'summon' && m.t !== 'heal') && !(m.t === 'summon' && g.foes.filter(q => q.minion && !q.dead).length > 2) && !(m.t === 'heal' && (f.sea || f.hp > f.maxHp * .5)));
    const next = way === null || d < 3 ? pickMove(g, f, d) : null;
    if (next) { f.cds[mv.indexOf(next)] = next.cd; begin(g, f, next, ang); return true; }
    if (can.length) { const [m, i] = can[(Math.random() * can.length) | 0]; f.cds[i] = m.cd * (.8 + Math.random() * .5); begin(g, f, m, ang); return true; }
  }
  // 走位：够不着就靠近，轮不到出手就绕着玩家转
  const want = f.keep || (f.rest > 0 || g.attackers() >= g.maxAttackers() ? 3.6 : Math.min(...mv.filter(m => !m.min).map(m => m.range), 2.4) * .82), sp = f.spd * (f.slow > 0 ? .55 : 1) * (f.chill ? 1 - f.chill * .09 : 1);
  let mx = 0, mz = 0; if (way !== null) { mx = Math.cos(way); mz = Math.sin(way); } else if (d > want + .3) { mx = Math.cos(ang); mz = Math.sin(ang); } else if (d < want - .8) { mx = -Math.cos(ang); mz = -Math.sin(ang); } const turn = flank(g, f, ang, f.rest > 0 || g.attackers() >= g.maxAttackers()) || .55;
  if (way === null && d < want + 2) { mx += -Math.sin(ang) * f.orbit * turn; mz += Math.cos(ang) * f.orbit * turn; }
  for (const q of g.foes) if (q !== f && !q.dead) { const ex = f.x - q.x, ez = f.z - q.z, e = Math.hypot(ex, ez); if (e < 1.5 && e > .01) { mx += ex / e * (1.5 - e); mz += ez / e * (1.5 - e); } }
  if (Math.random() < dt * .3) f.orbit *= -1; if (!go(g, f, mx, mz, sp * (way === null && d < want + 1.5 ? .55 : 1), dt, .15)) f.orbit *= -1; f.face = dx >= 0 ? 1 : -1; if (mx * f.face < -.2) f.dist -= 2 * sp * (d < want + 1.5 ? .55 : 1) * dt; return true;
}
/** 首领脱战后走回原处；走太久或主角已经走远，就直接回去 */
function goHome(g, f, d, dt) {
  f.back += dt;
  if (Math.hypot(f.hx0 - f.x, f.hz0 - f.z) < 1) { f.back = null; f.pose = 'idle'; return true; }
  if (f.back > (f.boss ? 12 : 10) || d > 22) { f.x = f.hx0; f.z = f.hz0; f.back = null; f.pose = 'idle'; return true; }
  go(g, f, f.hx0 - f.x, f.hz0 - f.z, f.boss ? f.spd : f.spd * .85, dt, .3); return true;
}
export function wake(g, f) {
  f.aggro = true; f.back = null; f.seen = f.boss ? AGGRO.bossSeen : AGGRO.seen; f.rest = .2 + Math.random() * .5;
  g.text(f.x, f.gy + 2.8, f.z, '！', { c: '#ff7a4d', big: true });
  const wr = f.boss || f.site ? AGGRO.siteWake : AGGRO.wake;
  for (const q of g.foes) if (!q.aggro && !q.boss && !q.dead && Math.hypot(q.x - f.x, q.z - f.z) < wr) { q.aggro = true; q.back = null; q.seen = AGGRO.seen; q.rest = .4 + Math.random() * .8; }
  if (f.boss) g.bossStart(f);
}
function slide(g, f, dt) { if (Math.abs(f.kx) + Math.abs(f.kz) > .05) { g.move(f, f.kx * dt, f.kz * dt); const k = Math.exp(-dt * 7); f.kx *= k; f.kz *= k; } }
function go(g, f, dx, dz, sp, dt, dead) { const l = Math.hypot(dx, dz); if (l < dead) { f.pose = 'idle'; return true; } const ok = g.move(f, dx / l * sp * dt, dz / l * sp * dt); f.dist += sp * dt; f.pose = sp > 2.6 ? 'run' : 'walk'; if (Math.abs(dx) > .1) f.face = dx > 0 ? 1 : -1; f.dir = Math.abs(dz) > Math.abs(dx) * 1.6 ? (dz > 0 ? 'front' : 'back') : 'side'; return ok; }

function begin(g, f, m, ang) { f.act = { m, t: 0, ang, n: 0, wind: Math.max(FOE_RULE.wind, m.wind * (f.phase ? .82 : .95)), super: f.armor || f.boss }; f.face = Math.cos(ang) >= 0 ? 1 : -1; f.dir = 'side'; if (m.t === 'rain') f.act.pts = Array.from({ length: m.n }, (_, i) => ({ d: i * .22 })); plan(g, f, f.act); if (m.t === 'heal') g.text(f.x, f.gy + 3, f.z, '运功疗伤', { c: '#b8f09a' }); }
function end(g,f,rest=.7) {
  const a=f.act;
  // 最后一段落雨命中时，弹反或金钟震荡可能已经打断了这招。
  if (!a || f.dead) {
    f.link=null;
    f.chained=false;
    return;
  }
  f.act=null;
  f.rest=rest*(f.boss ? (f.phase ? .4 : .65) : PACE.foe.rest)+Math.random()*.4;
  follow(g,f,a);
}
function sector(fx, f, dir, r, half, t) {
  const w = (r + REACH.meleePad) * 2;
  fx.put(T.CONE, f.x, f.gy + .06, f.z, w, w, { rot: dir, angle: half, t, color: WARN, a: .83, add: .15 });
}

function fanLines(fx, f, dir, m, t) {
  const length = m.range;
  for (let i = 0; i < m.n; i++) {
    const a = dir + (i - (m.n - 1) / 2) * REACH.fanStep;
    fx.put(T.LINE, f.x + Math.cos(a) * length / 2, f.gy + .06, f.z + Math.sin(a) * length / 2,
      length, .21, { rot: a, t, color: WARN, a: .35 + t * .34, add: .25 });
  }
}

function cue(g, f, a) {
  a.cue = 1;
  g.audio.play('cue', f);
  const x = f.hx ?? f.x, y = f.hy ?? f.gy + 1.5;
  const w = f.boss ? 2.6 : 1.9;
  g.fx.spawn({ type: T.STAR, x, y, z: f.z, w, life: FOE_RULE.flash, up: 1, ground: f.gy, cue: true, color: V.cue, zb: 5 });
  g.fx.spawn({ type: T.WAKE, x, y, z: f.z, w: w * .84, grow: .28, life: FOE_RULE.flash,
    up: 1, ground: f.gy, cue: true, color: V.cue, a: .92, zb: 4, seed: f.id, fade: 'none' });
}

function stepAct(g, f, dt, d, ang) {
  const a = f.act, m = a.m, p = g.player, fx = g.fx; a.t += held(a, dt); const w = a.wind, wt = clamp(a.t / w, 0, 1), dmg = movePower(g,f) * (m.dmg || 1), y = f.gy + .06, col = f.kind === 'master' || f.kind === 'blood' ? COL.blood : V[f.wpn] || (f.wpn ? V.blade : COL.gold);
  // 挥刀到命中有延迟。只把出手时的闪避留给这一刀，后续追斩另算。
  const start = f.boss && p.dashT > 0 ? p.dashFrom : null;
  const connects = (center, r, height = Infinity, half, dir) => {
    const inside = q => (q.air || 0) < height && Math.hypot(q.x - center.x, q.z - center.z) < r &&
      (half === undefined || Math.abs(angDiff(Math.atan2(q.z - center.z, q.x - center.x), dir)) < half);
    if (inside(p)) return true;
    const origin = (p.dashT > 0 && p.dashFrom) || start || a.chargeFrom;
    if (f.boss && origin && inside(origin)) {
      // 顺着冲锋方向退，仍有可能在免伤结束后被追上。
      if (m.t === 'charge') a.evaded = true;
      else checkPressure(g, f, a);
    }
    return false;
  };
  const melee = (r, half, dir, mul = 1, o) => {
    if (connects(f, r + REACH.meleePad, 1.3, half, dir)) return g.hurtPlayer(dmg * mul, f, o);
  };
  const swing = (k) => { const e = 1 - (1 - clamp(k, 0, 1)) ** 3; f.wa = a.n % 2 ? 2.45 - e * 2.7 : -.65 + e * 2.9; };
  if (a.t < w) { if (a.t < w * .55 && m.t !== 'charge') { a.ang += clamp(angDiff(ang, a.ang), -4 * dt, 4 * dt); f.face = Math.cos(a.ang) >= 0 ? 1 : -1; } f.pose = 'wind'; f.wa = .1 - .72 * wt * wt; f.glow = wt * .12;
    // 出手前一瞬兵器闪光：所有敌招同一个信号，看见就该闪或弹反
    if (!a.cue && m.t !== 'heal' && m.t !== 'summon' && m.t !== 'blink' && a.t > w - FOE_RULE.flash) cue(g, f, a); } else f.glow = 0;
  switch (m.t) {
    case 'tide': return tideStep(g,f,a,dt,dmg,connects,end);
    case 'slash': case 'combo': {
      const step = REACH.follow, n = m.n || 1; if (a.t < w) { sector(fx, f, a.ang, m.r, REACH.slash, wt); return; }
      const k = Math.floor((a.t - w) / step);
      if (k >= n) return end(g, f);
      const q = (a.t - w) % step;
      if (a.n <= k) {
        a.n = k + 1;
        if (k) a.ang += clamp(angDiff(ang, a.ang), -.9, .9);
        f.face = Math.cos(a.ang) >= 0 ? 1 : -1;
        f.kx = Math.cos(a.ang) * (n > 1 ? 6.5 : 4.5);
        f.kz = Math.sin(a.ang) * (n > 1 ? 6.5 : 4.5);
        g.audio.play(swingOf(f), f, { rate: f.wpn === 'dagger' ? 1.2 : 1 });
        arc(g, f, a.ang, m.r, col, { flip: k % 2, life: .22 });
        a.hit = false;
        g.after(.07, () => {
          if (f.act !== a || f.dead) return;
          // 仅给绘制层记下交锋这一拍。停帧或减速时不能靠估算前摇换帧。
          a.cutAt = a.t;
          melee(m.r, REACH.slash, a.ang);
        });
      }
      if (k + 1 < n && q >= step - V.nextWind) {
        const next = a.ang + clamp(angDiff(ang, a.ang), -.9, .9);
        sector(fx, f, next, m.r, REACH.slash, (q - step + V.nextWind) / V.nextWind);
        if (a.followCue !== k && q > step - FOE_RULE.flash) {
          a.followCue = k;
          cue(g, f, a);
        }
      }
      f.pose = q < .3 ? 'strike' : 'wind'; swing(clamp(q / .14, 0, 1)); return; }
    case 'shoot': { if (a.t < w) { if (a.t < w * .8) a.ang = ang; fx.put(T.LINE, f.x + Math.cos(a.ang) * 6, y, f.z + Math.sin(a.ang) * 6, 12, .34, { rot: a.ang, t: wt, color: WARN, a: .5 * wt, add: .3 }); f.wa = .15; f.face = Math.cos(a.ang) >= 0 ? 1 : -1; return; } if (!a.n) { a.n = 1; g.audio.play('bow', f); shot(g, f, a.ang, 15, dmg, { arrow: 1, r: .28, color: [.45, .32, .2] }); } f.pose = 'strike'; f.wa = .15; if (a.t > w + .35) end(g, f, .9); return; }
    case 'fan': case 'nova': { const nova = m.t === 'nova'; if (a.t < w) { if (nova) fx.put(T.CIRCLEFILL, f.x, y, f.z, 3.6, 3.6, { t: wt, color: WARN, a: .7, add: .3 }); else { a.ang = ang; fanLines(fx, f, a.ang, m, wt); } fx.put(T.SOFT, f.x, f.gy + 1.6, f.z, 2 * wt, 2 * wt, { up: 1, color: elc(m.el, col), a: .7 }); return; } if (!a.n) { a.n = 1; g.audio.play('fan', f, { v: nova ? 2 : 0 }); const c = elc(m.el, col); for (let i = 0; i < m.n; i++) shot(g, f, nova ? a.ang + i / m.n * 6.283 : a.ang + (i - (m.n - 1) / 2) * REACH.fanStep, nova ? 7.5 : 10.5, dmg, { el: m.el, color: c, r: .3 }); if (nova && f.phase) g.after(.45, () => { if (!f.dead) for (let i = 0; i < m.n; i++) shot(g, f, a.ang + (i + .5) / m.n * 6.283, 7.5, dmg, { attack: a, el: m.el, color: c, r: .3 }); }); } f.pose = 'strike'; if (a.t > w + .45) end(g, f); return; }
    case 'palm': { if (a.t < w) { a.ang += clamp(angDiff(ang, a.ang), -2.4 * dt, 2.4 * dt); fx.put(T.LINE, f.x + Math.cos(a.ang) * 5.5, y, f.z + Math.sin(a.ang) * 5.5, 11, 1.7, { rot: a.ang, t: wt, color: WARN, a: .6, add: .3 }); return; } if (!a.n) { a.n = 1; g.audio.play('palm', f); shot(g, f, a.ang, 12, dmg, { r: .85, big: 1, palm: 1, color: f.kind === 'master' ? COL.blood : f.kind === 'duniang' ? COL.purple : COL.gold }); } f.pose = 'strike'; if (a.t > w + .5) end(g, f); return; }
    case 'charge': { if (a.t < w) { if (a.t < w * .65) a.ang = ang; f.face = Math.cos(a.ang) >= 0 ? 1 : -1; fx.put(T.LINE, f.x + Math.cos(a.ang) * m.len / 2, y, f.z + Math.sin(a.ang) * m.len / 2, m.len, 2 * REACH.charge, { rot: a.ang, t: wt, color: WARN, a: .75, add: .3 }); return; } const T0 = .3, q = a.t - w; if (q < T0) {
        if (start) a.chargeFrom = start;
        const ok = g.move(f, Math.cos(a.ang) * m.len / T0 * dt, Math.sin(a.ang) * m.len / T0 * dt); if (!ok) a.t = w + T0; f.pose = 'strike'; f.wa = 1.57; if (!a.hit && connects(f, REACH.charge, 1.2)) { a.hit = true; g.hurtPlayer(dmg, f); } if (q >= (a.trailAt || 0)) { a.trailAt = q + V.path; g.fx.spawn({ type: T.TRAIL, x: f.x - Math.cos(a.ang) * 1.35, y: f.gy + .98, z: f.z - Math.sin(a.ang) * 1.35, w: 3.2, h: 1.16, rot: a.ang, life: V.trail, color: col, a: .74, seed: a.trailAt * 8 }); } if (!a.n) { a.n = 1; g.audio.play('dash', f); } } else {
        if (a.evaded && !a.hit && !a.checked) checkPressure(g, f, a);
        f.pose = 'strike'; if (q > T0 + .4) end(g, f, .9);
      }
      return;
    }
    case 'slam': { if (a.t < w) { fx.put(T.CIRCLEFILL, f.x, y, f.z, (m.r + REACH.slamPad) * 2, (m.r + REACH.slamPad) * 2, { t: wt, color: WARN, a: .8, add: .25 }); f.air = Math.sin(clamp((wt - .45) / .55, 0, 1) * Math.PI) * 1.5; f.wa = -.9; return; } if (!a.n) { a.n = 1; if (m.pairHeavy) markHeavyFired(g, f, a); f.air = 0; g.view.shake = Math.max(g.view.shake, .75); g.audio.play('burst', f, { v: -1 }); fx.spawn({ type: T.CRACK, x: f.x, y, z: f.z, w: m.r * 2.3, life: 1.3, color: [1, .55, .25] }); fx.spawn({ type: T.SHOCK, x: f.x, y: y + .1, z: f.z, w: 1.2, grow: m.r * 1.93, life: .38, color: [1, .8, .5] }); dust(g, f.x, f.z, 12); if (connects(f, m.r + REACH.slamPad, .8)) g.hurtPlayer(dmg, f, { unblock: false }); } f.pose = 'strike'; f.wa = 2.2; if (a.t > w + .6) end(g, f, .9); return; }
    case 'snare': {
      if (a.t < w) {
        if (a.t < w * .65) { a.tx = p.x; a.tz = p.z; a.ang = ang; f.face = Math.cos(a.ang) >= 0 ? 1 : -1; }
        const tx = a.tx ?? p.x, tz = a.tz ?? p.z, ty = g.view.ground(tx, tz) + .06;
        fx.put(T.CIRCLEFILL, tx, ty, tz, (m.r + REACH.snarePad) * 2, (m.r + REACH.snarePad) * 2, { t: wt, color: WARN, a: .72, add: .28 });
        fx.put(T.LINE, (f.x + tx) / 2, y, (f.z + tz) / 2, Math.hypot(tx - f.x, tz - f.z), .28, { rot: Math.atan2(tz - f.z, tx - f.x), t: wt, color: WARN, a: .48, add: .25 });
        return;
      }
      if (!a.n) {
        a.n = 1;
        markSnareFired(g, f, a);
        const tx = a.tx ?? p.x, tz = a.tz ?? p.z, ty = g.view.ground(tx, tz) + .06;
        g.audio.play(f.keep ? 'throw' : swingOf(f), f);
        fx.spawn({ type: T.RING, x: tx, y: ty + .06, z: tz, w: .8, grow: m.r * 1.6, life: .35, color: [1, .45, .2] });
        if (Math.hypot(p.x - tx, p.z - tz) < m.r + REACH.snarePad && (p.air || 0) < 1.1) {
          const hit = g.hurtPlayer(dmg, f);
          if (hit && hit !== 'parry') snarePlayer(g);
        }
      }
      f.pose = 'strike'; f.wa = 1.6;
      if (a.t > w + .4) end(g, f, .9);
      return;
    }
    case 'blink': { if (a.t < w) { f.pose = 'wind'; f.alpha = 1 - wt; f.hidden = wt > .5; if (!a.n) { a.n = 1; fx.burst(6, (i, r) => ({ type: T.INK, x: f.x + (r() - .5), y: f.gy + r() * 1.8, z: f.z, w: 1, life: .5, up: 1, color: [.1, .08, .12], a: .7, add: 0 })); g.audio.play('blink', f); } return; } if (a.n === 1) { a.n = 2; const b = p.aim + Math.PI + (Math.random() - .5); g.place(f, p.x + Math.cos(b) * 1.8, p.z + Math.sin(b) * 1.8); f.hidden = false; f.alpha = 1; a.ang = Math.atan2(p.z - f.z, p.x - f.x); f.face = Math.cos(a.ang) >= 0 ? 1 : -1; fx.spawn({ type: T.STAR, x: f.x, y: f.gy + 1.7, z: f.z, w: 1.6, life: .35, up: 1, color: WARN, zb: 4 }); fx.burst(5, (i, r) => ({ type: T.INK, x: f.x + (r() - .5), y: f.gy + r() * 1.8, z: f.z, w: 1, life: .4, up: 1, color: [.1, .08, .12], a: .6, add: 0 })); }
      const q = a.t - w; if (q < REACH.blinkWind) { sector(fx, f, a.ang, m.r, REACH.blink, q / REACH.blinkWind); if (!a.cue && q > REACH.blinkWind - FOE_RULE.flash) cue(g, f, a); f.pose = 'wind'; return; } if (a.n === 2) { a.n = 3; f.kx = Math.cos(a.ang) * 6; f.kz = Math.sin(a.ang) * 6; arc(g, f, a.ang, m.r, col); g.audio.play(swingOf(f), f); melee(m.r, REACH.blink, a.ang); } f.pose = 'strike'; f.wa = 1.9; if (q > .85) end(g, f); return; }
    case 'rain': { if (a.t < w) return; const q = a.t - w; f.pose = 'wind'; let live = false; for (const c of a.pts) { if (q < c.d) { live = true; continue; } if (c.x === undefined) { const s = Math.random() < .55 ? .6 : 3.6; c.x = p.x + (Math.random() - .5) * s * 2; c.z = p.z + (Math.random() - .5) * s * 1.5; c.y = g.view.ground(c.x, c.z) + .06; } const e = q - c.d, D = .85; if (e < D) { live = true; fx.put(T.CIRCLEFILL, c.x, c.y, c.z, (m.r + REACH.rainPad) * 2, (m.r + REACH.rainPad) * 2, { t: e / D, color: WARN, a: .75, add: .3 }); } else if (!c.hit) { c.hit = true; const cc = elc(m.el, f.kind === 'xie' ? COL.cyan : COL.gold); fx.spawn({ type: T.SWORD, x: c.x, y: c.y + 1.58, z: c.z, w: 3.2, h: .8, up: 1, rot: -1.57, life: .28, v: [0, -6, 0], floor: c.y + .7, color: cc }); fx.spawn({ type: T.CRACK, x: c.x, y: c.y, z: c.z, w: m.r * 2.2, life: .7, color: cc }); fx.spawn({ type: m.el === 'burn' ? T.FLAME : T.WAKE, x: c.x, y: c.y + .09, z: c.z, w: 1.7, grow: 2, life: .35, up: m.el === 'burn', color: cc }); g.flashLight(c.x, c.z, cc, 1.3, 4); g.audio.play('sword_rain', c);
        if (connects(c, m.r + REACH.rainPad)) g.hurtPlayer(dmg, { x: c.x, z: c.z, sender: f, attack: a }, { el: m.el, shot: true });
        } } if (!live) end(g, f, .5); return; }
    case 'spin': { if (a.t < w) { fx.put(T.CIRCLEFILL, f.x, y, f.z, m.r * 2, m.r * 2, { t: wt, color: WARN, a: .7, add: .3 }); return; } const q = a.t - w; f.pose = 'strike'; f.face = Math.sin(q * 22) > 0 ? 1 : -1; f.wa = 1.57; g.move(f, Math.cos(ang) * 4.1 * dt, Math.sin(ang) * 4.1 * dt); if (q > a.n * .2) { a.n++; arc(g, f, q * 16, m.r, [1, .35, .2], { life: .24 }); g.audio.play(swingOf(f), f, { v: 1 }); if (connects(f, m.r)) g.hurtPlayer(dmg, f); } if (q > 2.3) { end(g, f, 1.5); } return; }
    case 'summon': { if (a.t < w) { f.pose = 'wind'; return; } if (!a.n) { a.n = 1; g.audio.play('rage', f, { v: -4, rate: 1.2 }); for (let i = 0; i < m.n; i++) { const b = Math.random() * 6.3; const q = makeFoe(m.k, f.x + Math.cos(b) * 3, f.z + Math.sin(b) * 3, Math.max(1, f.lv - 1), { minion: true, aggro: true, seen: 9, leashless: true }); seasoned(g.save,q); g.place(q, q.x, q.z); g.foes.push(q); dust(g, q.x, q.z, 6); } } if (a.t > w + .4) end(g, f); return; }
    case 'heal': { f.pose = 'wind'; fx.put(T.LOTUS, f.x, y, f.z, 3.4, 3.4, { t: wt, color: COL.green }); if (a.t < w) return; f.hp = Math.min(f.maxHp, f.hp + f.maxHp * .1); g.text(f.x, f.gy + 3, f.z, '+' + Math.round(f.maxHp * .1), { c: '#a8ec8f', big: true }); g.audio.play('heal', f); end(g, f); return; }
  }
}
const elc = (el, c) => el === 'poison' ? COL.green : el === 'burn' ? COL.fire : el === 'chill' ? COL.ice : c;
function shot(g, f, a, sp, dmg, o) {
  g.shoot({ team: 'e', sender: f, attack: f.act, elite:f.elite, x: f.x + Math.cos(a) * .8, z: f.z + Math.sin(a) * .8, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, dmg, life: o.arrow ? 1.1 : 1.5, lamp: o.arrow ? 0 : o.big ? 5 : 1.8, ...o, poise: 0,
    draw: drawShot });
}

function drawShot(s, fx) {
  const d = Math.atan2(s.vz, s.vx), x = Math.cos(d), z = Math.sin(d);
  const rot = scr(x, z), back = s.team === 'p';
  if (s.palm) {
    fx.put(T.PALM, s.x, s.wy + .2, s.z, 2.9, 2.9, {
      up: 1, rot: x < 0 ? Math.PI : 0, color: s.color });
    fx.put(T.BEAM, s.x - x * 1.6, s.wy, s.z - z * 1.6, 4, 1.5, {
      rot: d, color: s.color, a: .6 });
  } else if (s.arrow) {
    fx.put(T.TRAIL, s.x - x * .95, s.wy, s.z - z * .95, 2, .34,
      { rot: d, color: back ? COL.gold : V.cue, t: s.t, a: .68 });
    fx.put(T.ARROW, s.x, s.wy, s.z, 1.3, .3,
      { rot, up: 1, color: back ? COL.gold : [.42, .3, .2], add: back ? .8 : 0 });
  } else {
    fx.put(T.TRAIL, s.x - x * .85, s.wy, s.z - z * .85, 2.14, .63,
      { rot: d, t: s.t, color: s.color });
    fx.put(T.SOFT, s.x, s.wy, s.z, .88, .88, { up: 1, a: fx.dim ? .26 : .51, color: s.color });
    fx.put(T.NEEDLE, s.x, s.wy, s.z, .88, .39,
      { up: 1, rot, t: s.t, seed: s.sender?.id || 0, add: .51, color: s.color });
  }
}
void Y;
