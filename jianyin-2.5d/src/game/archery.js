// 弓：普攻远射、两门箭术和绝技。弓的长处是够得远，短处是贴身时拉不开弦，伤害减半
import { T } from '../engine/fx.js';
import { burnGround, kindle } from './embers.js';
import { SCHOOLS } from '../data/schools.js';
import { COL, RESONANCE, WEAPONS } from '../data/arts.js';
import { INPUT } from '../data/timing.js';
import { BOW, AIM } from '../data/rules.js';
import { STRIKE } from '../data/combos.js';
import { HOLD as GRIP } from '../data/hero-motion.js';
import { STRETCH } from '../engine/common.js';
import { Y, scr } from './combat.js';
import { resolveRangedAim } from './aim.js';
import { crackle, gather, stroke } from './flair.js';
import { brand } from './combos.js';

const HORN = [1, .9, .66], EDGE = [.95, .98, 1], HOLD = .15;   // HOLD 弓身竖直时的角度
const nock = (p, a) => [p.x + Math.cos(a) * 1.1, p.z + Math.sin(a) * 1.1];
/** 贴身的敌人：弓拉不满，力道打折 */
const cramped = (g, f) => Math.hypot(f.x - g.player.x, f.z - g.player.z) < BOW.near;

/** 射出一支箭。big 是带长虹的重箭 */
function loose(g, p, a, o) {
  const [x, z] = nock(p, a), big = o.big, color = o.color || HORN;
  // 离弦只收起搭箭，飞行中的箭仍从原有判定点出发。
  if (p.act?.nock) p.act.looseAt ??= p.act.t;
  const height = p.motion?.bow ? p.hy-p.gy-Y : 0;
  g.shoot({ team: 'p', x, z, vx: Math.cos(a) * o.speed, vz: Math.sin(a) * o.speed, homing: o.homing || 0, target: o.target, life: o.range / o.speed, r: big ? .7 : .34, pierce: !!big, ghost: !!big, lamp: big ? 4 : 0, color, onHit: o.onHit, wake: o.wake,
    o: { type: 'bow', dir: a, color, ...o.hit },
    draw(s, fx) {
      const color = s.color, d = Math.atan2(s.vz, s.vx), r = scr(Math.cos(d), Math.sin(d)), k = big ? 1.7 : 1;
      const y = s.wy + height * Math.max(0, 1-s.t/GRIP.string.fade)**2;
      fx.put(T.TRAIL, s.x - Math.cos(d) * 1.1 * k, y, s.z - Math.sin(d) * 1.1 * k, 2.4 * k, .41 * k, { up: 1, rot: r, t: s.t, color, a: big ? .93 : .71 });
      if (big) fx.put(T.WISP, s.x - Math.cos(d) * 2.4, y, s.z - Math.sin(d) * 2.4, 5.4, 1.1, { up: 1, rot: r, color, a: .7, t: .5 });
      fx.put(T.ARROW, s.x, y, s.z, 1.35 * k, .3 * k, { up: 1, rot: r, color: [.5, .34, .2], add: 0 });
    } });
  g.fx.spawn({ type: T.STAR, x, y: p.gy + Y + height, z, w: big ? 2.6 : 1, life: .12, up: 1, color });
}

export function bowAttack(g, p) {
  const started=g.time;
  if (p.comboGap > BOW.reset) p.step = 0;
  const n = p.step++ % BOW.shots.length, [mul, dur, wind, kb] = BOW.shots[n], last = n === BOW.shots.length - 1; p.comboGap = 0;
  p.aim = resolveRangedAim(g, BOW.range, .3).angle;
  g.orderAction('bow'); g.act({ dur, wind, a0: HOLD, a1: HOLD, normal: true, walk: BOW.walk, nock: true });
  const rip = p.riposte > 0 ? 1.8 : 1; p.riposte = 0;
  g.after(wind, () => {
    if (p.hp <= 0 || !p.act?.nock) return;   // 拉弦时被打断或闪开，箭就不离弦
    if (last) p.normalRest = INPUT.normalRest.bow;
    const { target: t, angle } = resolveRangedAim(g, BOW.range, .3); p.aim = angle; p.facing = angle; p.holdAim = angle; p.faceHold = AIM.hold; p.face = Math.cos(angle) >= 0 ? 1 : -1;
    const tight = t && cramped(g, t), bleed = !!WEAPONS[p.weapon]?.bleed; g.audio.play('bow', p, { rate: last ? .88 : 1.08, v: last ? 0 : -3 }); p.kx = -Math.cos(p.aim) * (last ? 2.4 : 1); p.kz = -Math.sin(p.aim) * (last ? 2.4 : 1);
    if (tight && !(p.tightT > g.time)) { p.tightT = g.time + 4; g.text(p.x, p.gy + 2.8, p.z, '太近，拉不满弓', { c: '#d8c49a' }); }
    loose(g, p, p.aim, { speed: BOW.speed, range: BOW.range, homing: 0, target: t, color: last ? EDGE : HORN,
      hit: { normal: n + 1, swing: {started}, mul: mul * rip * (tight ? BOW.tight : 1), kb: tight ? 0 : kb, poise: mul * 13 * rip, crit: rip > 1 ? .4 : 0, el: g.buffs.oil ? 'burn' : undefined },
      onHit(f, s, hit) {
        if (!hit) return;
        if (last) {
          // 离弦先收招。命中时再对齐，飞行时间不占敌人还手的间隔。
          p.normalRest = INPUT.normalRest.bow;
          g.school.expose(f);
          if (!f.practice && bleed) brand(g, f, STRIKE.bow, false, true, 'bow');
        }
        if (f.practice) g.guide.trainHit(false, false);
      } });
  });
}

export const SHOTS = {
  /** 连珠箭：边退边射，五箭相连 */
  lianzhu(g, p, r) {
    const flare = r && p.inner === 'zixia', frost = r && p.inner === 'jiuyin';
    const q = SCHOOLS.zixia.volley, cold = RESONANCE.frostArrow;
    const n = 5, gap = .1;
    p.aim = resolveRangedAim(g, BOW.range, .45).angle;
    g.act({ dur: .3 + n * gap, wind: .12, a0: HOLD, a1: HOLD, walk: .55, nock: true });
    const back = p.aim, force = 9 * (flare ? q.step : 1);
    p.kx = -Math.cos(back) * force; p.kz = -Math.sin(back) * force;
    for (let i = 0; i < n; i++) g.after(.12 + i * gap, () => {
      if (p.hp <= 0) return; const { target: t, angle } = resolveRangedAim(g, BOW.range, .45); p.aim = angle; const a = angle + (i % 2 ? 1 : -1) * .015 * i;
      g.audio.play('bow', p, { rate: 1.1 + i * .05, v: -2 });
      const spark = flare && i === n - 1;
      loose(g, p, a, {
        speed: 25, range: BOW.range, homing: 0, target: t,
        color: spark ? COL.fire : frost ? COL.ice : HORN,
        hit: { mul: g.sk('lianzhu') * (t && cramped(g, t) ? BOW.tight : 1), kb: 1.2, poise: 8, elx: frost && i < cold.count ? cold.chill : 1 },
        onHit(e, s, dealt) {
          if (!spark || !dealt || Math.hypot(e.x - p.x, e.z - p.z) < SCHOOLS.zixia.reach) return;
          g.area(e.x, e.z, q.spark, f => { if (f !== e) kindle(g, f); });
        },
      });
    });
  },
  /** 穿云箭：满弓一箭，贯穿一线 */
  chuanyun(g, p, r) {
    const flare = r && p.inner === 'zixia', iron = r && p.inner === 'yijin';
    const q = SCHOOLS.zixia.arrow;
    p.aim = resolveRangedAim(g, 15, .35).angle;
    g.act({ dur: .8, wind: .44, a0: HOLD, a1: HOLD, super: true, nock: true }); gather(g, p, EDGE, 14, .4);
    g.after(.44, () => {
      if (p.hp <= 0) return;
      const { target, angle: a } = resolveRangedAim(g, 15, .35);
      const tight = target && cramped(g, target);
      p.aim = a; p.facing = a; p.holdAim = a; p.faceHold = AIM.hold; p.face = Math.cos(a) >= 0 ? 1 : -1; const [x, z] = nock(p, a); g.audio.play('bow', p, { rate: .72, v: 3 }); g.audio.play('flash', p, { v: -3, rate: .8 });
      g.view.shake = Math.max(g.view.shake, .5); p.kx = -Math.cos(a) * 6; p.kz = -Math.sin(a) * 6; stroke(g, p, a, 5, .8, EDGE, { life: .3 }); crackle(g, x, p.gy + Y, z, 2.4, EDGE, .16);
      for (let i = 1; i < 4; i++) g.fx.spawn({ type: T.WAKE, x: x + Math.cos(a) * i * 1.8, y: p.gy + Y, z: z + Math.sin(a) * i * 1.8, w: .5, h: 1.1, up: 1, grow: 2.4 - i * .3, life: .2 + i * .05, color: EDGE, zb: 2 });
      loose(g, p, a, {
        big: true, speed: 32, range: 15, color: flare ? COL.fire : iron ? COL.gold : EDGE,
        hit: { mul: g.sk('chuanyun') * (tight ? BOW.tight : 1), kb: tight ? 0 : 9, poise: 50 * (tight ? BOW.tight : 1), pierce: true },
        onHit(f, s, dealt) { if (iron && dealt) f.sunder = Math.max(f.sunder || 0, RESONANCE.ironArrow.sunder); },
        wake(game, s) {
          if (!flare) return;
          const d = Math.hypot(s.x - x, s.z - z);
          if (d < (s.nextAsh ?? q.gap)) return;
          s.nextAsh = d + q.gap;
          if (game.walkable(s.x, s.z) && !game.solidAt(s.x, s.z)) burnGround(game, s.x, s.z, q);
        },
      });
    });
  },
};

/** 绝技「流星赶月」：箭射上天，再落到敌人头上 */
export function meteor(g, p, inv) {
  g.act({ dur: 1.4, wind: .4, drawArrow: true, a0: -.5, a1: -.5, super: true, inv }); g.after(.4, () => g.audio.play('ult', p));
  g.zone({ life: 1.5, every: .085, tick(z) {
    if (z.t < .4) return; g.audio.play('bow', p, { v: -7, rate: 1.2 });
    const near = g.foes.filter(f => !f.dead && Math.hypot(f.x - p.x, f.z - p.z) < 12), f = near[Math.random() * near.length | 0], a = Math.random() * 6.28, R = f ? Math.random() * .9 : 2 + Math.random() * 5, c = f || p;
    const x = c.x + Math.cos(a) * R, zz = c.z + Math.sin(a) * R, y = g.view.ground(x, zz);
    g.fx.spawn({ type: T.BEAM, x, y: y + 4.4, z: zz, w: 4.6, h: .34, up: 1, rot: 1.571, life: .2, color: EDGE, v: [0, -20, 0] });
    g.after(.2, () => { g.fx.spawn({ type: T.ARROW, x, y: y + .55, z: zz, w: 1.2, h: .3, up: 1, rot: -1.45, life: .7, color: [.5, .34, .2], add: 0 }); g.fx.spawn({ type: T.RING, x, y: y + .08, z: zz, w: .5, grow: 3, life: .25, color: EDGE }); g.area(x, zz, 1.5, q => g.hitFoe(q, { mul: .75, type: 'bow', ult: 1, dir: a, kb: 2, color: EDGE, poise: 16 })); });
  } });
}

/** 弦上的箭：拉弓时搭着，离弦就没了 */
export function drawNock(g, p) {
  const a = p.act;
  if (p.wpn !== 'bow' || !(a?.nock || a?.drawArrow) || a.t >= (a.looseAt ?? a.wind)) return;
  const rot = scr(Math.cos(p.aim), Math.sin(p.aim));
  drawNockedArrow(g.fx,p,rot,p.motion?.pull || 0);
}

export function drawNockedArrow(fx, p, angle, pull, face = 1) {
  const rot = face === 1 ? angle : Math.PI-angle;
  const forward = 1.25 * .475 - GRIP.string.offset - pull;
  fx.put(T.ARROW, p.hx + Math.cos(rot)*forward, p.hy + Math.sin(rot)*forward*STRETCH,
    p.z, 1.25, .28, { up: 1, ground: p.gy, rot, color: [.5, .34, .2], add: 0, zb: 3 });
}
