// 基础武学：伤害不高，胜在冷却短、内力省，负责铺垫和衔接
import { strikeCue } from './heroMotion.js';
import { T } from '../engine/fx.js';
import { COL } from '../data/arts.js';
import { arc } from './combat.js';
import { isAutoAim, pickAutoTarget, pickMeleeTarget, pickRangedTarget, resolveRangedAim } from './aim.js';
import { AIM } from '../data/rules.js';
import { crackle, slam, stroke } from './flair.js';
import { clamp } from '../engine/common.js';

const at = (p, a, r) => [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r];
const DUST = [.66, .57, .44], STEEL = [.82, .93, 1], VIOLET = [.74, .6, 1];
/** 飞蝗石打得断的蓄势 */
const CASTS = new Set(['shoot', 'fan', 'summon', 'heal']);
const puff = (g, x, z, n, s = 3, w = .8) => { const y = g.view.ground(x, z); g.fx.burst(n, (i, r) => ({ type: T.SMOKE, x: x + (r() - .5) * .8, y: y + .25, z: z + (r() - .5) * .5, w: w * (.7 + r() * .7), grow: 2.1, up: 1, life: .45 + r() * .35, color: DUST, a: .26, add: 0, v: [(r() - .5) * s * 2, r() * 1.2, (r() - .5) * s], drag: 3 })); };

export const BASICS = {
  /** 扫堂腿：贴地一圈 */
  saotang(g, p) {
    const t = pickMeleeTarget(g, 3.0); if (t) p.aim = Math.atan2(t.z - p.z, t.x - p.x);
    g.act({ dur: .46, wind: .12, spin: true, super: true, aimLock: true });
    g.after(.12, () => {
      const R = 2.7; g.audio.play('sweep', p); g.fx.spawn({ type: T.SHOCK, x: p.x, y: p.gy + .1, z: p.z, w: 2, grow: R * .95, life: .34, color: [1, .86, .6] });
      arc(g, p, p.aim - 1.2, R, [1, .86, .6], { life: .26, y: .22, a: .8 });
      g.after(.07, () => {
        arc(g, p, p.aim + 1.9, R, [1, .86, .6], { life: .26, y: .22, a: .6 });
        const back = g.src.level.sweep;
        if (!back) return;
        g.area(p.x, p.z, R, f => {
          if (!g.src.struck?.has(f)) return;
          g.hitFoe(f, { mul: g.sk('saotang') * back, type: 'fist', dir: Math.atan2(f.z - p.z, f.x - p.x), kb: 0, poise: 0, echo: true, el: null, color: COL.gold });
        });
      });
      for (let i = 0; i < 9; i++) { const a = p.aim + i / 9 * 6.28, [x, z] = at(p, a, R * .72); g.fx.spawn({ type: T.SMOKE, x, y: p.gy + .2, z, w: .8, grow: 2, up: 1, life: .5, color: DUST, a: .3, add: 0, v: [Math.cos(a) * 3, .8, Math.sin(a) * 3], drag: 3 }); }
      g.area(p.x, p.z, R, f => { const a = Math.atan2(f.z - p.z, f.x - p.x); if (g.hitFoe(f, { mul: g.sk('saotang'), type: 'fist', dir: a, kb: 2.4, color: COL.gold, poise: 16 }) && !f.boss && !f.armor) { f.vy = 2.4; f.hurt = Math.max(f.hurt || 0, .45); } });
    });
  },
  /** 点穴手：抢身一点 */
  dianxue(g, p) {
    const t = pickMeleeTarget(g, 4.6, { combo: true });
    if (t) { p.comboFoe = t; p.aim = Math.atan2(t.z - p.z, t.x - p.x); const v = clamp((Math.hypot(t.x - p.x, t.z - p.z) - 1.3) * 9, 0, 22); p.kx = Math.cos(p.aim) * v; p.kz = Math.sin(p.aim) * v; }
    else if (isAutoAim(g)) { const far = pickAutoTarget(g, AIM.autoRange); if (far) p.aim = Math.atan2(far.z - p.z, far.x - p.x); }
    g.act({ dur: .36, wind: .08, aimLock: true, track: t, trackRange: 5.2 });
    const strike = strikeCue(p.act, 3);
    g.after(.12, () => {
      strike();
      const [x, z] = at(p, p.aim, 1.2); g.audio.play('point', p);
      g.fx.spawn({ type: T.BEAM, x, y: p.gy + 1.35, z, w: 1.9, h: .3, rot: p.aim, life: .16, color: VIOLET }); stroke(g, p, p.aim, 2.4, .4, VIOLET, { life: .2, y: 1.35 });
      let n = 0; g.cone(p.x, p.z, p.aim, 2.7, .8, f => {
        if (n++) return;
        if (!g.hitFoe(f, { mul: g.sk('dianxue'), type: 'finger', dir: p.aim, kb: .4, stun: .8, color: VIOLET, poise: 14, pierce: true })) return;
        for (let i = 0; i < 3; i++) g.after(i * .05, () => { const y = f.gy + 1.7 - i * .38, x2 = f.x + (i - 1) * .16; g.fx.spawn({ type: T.STAR, x: x2, y, z: f.z, w: 1.1, life: .18, up: 1, color: VIOLET, zb: 5 }); g.fx.spawn({ type: T.RING, x: x2, y, z: f.z, w: .3, grow: 3, life: .26, up: 1, color: VIOLET, zb: 5 }); });
      });
    });
  },
  /** 燕子抄水：贴地掠过，一路划伤 */
  chaoshui(g, p) {
    const a = resolveRangedAim(g, 5.5, .42).angle; p.aim = a;
    const L = 4.6, ox = p.x, oz = p.z, hit = new Set(); g.act({ dur: .34, wind: .05, super: true, inv: .22, a0: 2.3, a1: .2, aimLock: true });
    let gone = 0;
    const strike = strikeCue(p.act, 1, true);
    g.after(.05, () => { strike(); g.audio.play('swallow', p); g.zone({ life: .17, every: 9, follow: p, step(z, dt) {
      const d = Math.min(L - gone, L / .15 * dt); if (d > 0) { gone += d; g.move(p, Math.cos(a) * d, Math.sin(a) * d); p.ghosts.push({ x: p.x, z: p.z, air: 0, face: p.face, pose: 'strike', dir: 'side', dist: p.dist, gait: p.gait, t: 0, tint: [.75, .92, 1.1, 0] }); }
      g.area(p.x, p.z, 1.15, f => { if (hit.has(f)) return; hit.add(f); g.hitFoe(f, { mul: g.sk('chaoshui'), type: g.kind(), dir: a + 1.3, kb: 1.5, color: STEEL, poise: 12 }); });
    }, onEnd() {
      const l = Math.hypot(p.x - ox, p.z - oz); if (l < .4) return;
      g.fx.spawn({ type: T.BEAM, x: (ox + p.x) / 2, y: p.gy + .75, z: (oz + p.z) / 2, w: l + 1.2, h: .34, rot: a, life: .28, color: STEEL }); arc(g, p, a, 1.9, STEEL, { life: .22, y: .8 }); stroke(g, { x: ox, z: oz, gy: p.gy }, a, l + 1.6, .9, STEEL, { life: .34, y: .7 });
      for (let i = 1; i < 5; i++) { const x = ox + (p.x - ox) * i / 5, z = oz + (p.z - oz) * i / 5; g.fx.spawn({ type: T.RING, x, y: g.view.ground(x, z) + .06, z, w: .5, grow: 2.6, life: .4 + i * .05, color: STEEL, a: .5 }); }
    } }); });
  },
  /** 飞蝗石：三枚石子 */
  feihuang(g, p) {
    p.aim = resolveRangedAim(g, 12.5, .42).angle;
    g.act({ dur: .32, wind: .07, walk: .5 });
    for (let i = 0; i < 3; i++) g.after(.08 + i * .07, () => {
      const aim = resolveRangedAim(g, 12.5, .42); p.aim = aim.angle;
      const [x, z] = at(p, aim.angle, .9), a = aim.angle + (i - 1) * .035; g.audio.play('pebble', p);
      g.shoot({ team: 'p', x, z, vx: Math.cos(a) * 21, vz: Math.sin(a) * 21, homing: 0, target: aim.target, life: .6, r: .35, color: [.86, .82, .72],
        // 命中结算会先清掉挨打的人手上的招，所以飞行时记下他正在蓄什么
        wake(g, s) { s.casting = new Map(g.foes.filter(f => f.act && f.act.t < f.act.wind && CASTS.has(f.act.m.t)).map(f => [f, f.act])); },
        onHit(f, s, dealt) {
          if (!dealt || f.dead || !s.casting?.has(f)) return;
          if (f.act === s.casting.get(f)) f.act = null;
          f.hurt = Math.max(f.hurt || 0, .35);
          f.rest = Math.max(f.rest || 0, .8);
          g.text(f.x, f.gy + 3.1, f.z, '打断', { c: '#efe3c8' });
        }, o: { mul: g.sk('feihuang'), type: 'hidden', color: [.95, .9, .78], kb: 1.4, poise: 10, el: null },
        draw(s, fx) { const d = Math.atan2(s.vz, s.vx); fx.put(T.INK, s.x, s.wy, s.z, .34, .3, { up: 1, color: [.3, .28, .25], add: 0, seed: i }); fx.put(T.SPARK, s.x - Math.cos(d) * .5, s.wy, s.z - Math.sin(d) * .5, 1.3, .1, { rot: d, color: [.95, .92, .8], a: .55 }); },
        onEnd(s) { g.fx.burst(4, (k, r) => ({ type: T.SPARK, x: s.x, y: (s.wy ?? 1), z: s.z, w: .24, h: .12, up: 1, life: .25, color: [.8, .76, .66], add: .2, rot: r() * 6, v: [(r() - .5) * 6, r() * 4, (r() - .5) * 4], g: 12 })); } });
    });
  },
  /** 缠丝擒拿：把远处一人扯到身前 */
  qinna(g, p) {
    const t = pickRangedTarget(g, 6.8, .65);
    if (t) p.aim = Math.atan2(t.z - p.z, t.x - p.x);
    g.act({ dur: .46, wind: .1, aimLock: true });
    g.after(.12, () => {
      const a = p.aim, L = t && !t.dead ? Math.hypot(t.x - p.x, t.z - p.z) : 5, c = [.74, .95, .84]; g.audio.play('grab', p);
      for (let i = 0; i < 3; i++) g.fx.spawn({ type: T.WISP, x: p.x + Math.cos(a) * L / 2, y: p.gy + 1.1 + i * .16, z: p.z + Math.sin(a) * L / 2, w: L, h: 1.1, rot: a, life: .34, color: c, seed: i * 2.1 });
      if (!t || t.dead) return;
      const heavy = t.boss || t.armor; if (!g.hitFoe(t, { mul: g.sk('qinna'), type: 'fist', dir: a + Math.PI, kb: 0, color: c, poise: 18, stun: .35 })) return;
      const gap = Math.max(0, L - 1.4); let left = heavy ? Math.min(gap, .8) : gap;
      g.zone({ life: .24, every: 9, step(z, dt) { const d = Math.min(left, gap / .18 * dt); if (d <= 0 || t.dead) return; left -= d; const b = Math.atan2(p.z - t.z, p.x - t.x); g.move(t, Math.cos(b) * d, Math.sin(b) * d); }, onEnd() { puff(g, t.x, t.z, 5, 2); } });
    });
  },
  /** 铁山靠：沉肩撞出去 */
  tieshan(g, p) {
    const t = pickMeleeTarget(g, 4.0, { combo: true });
    if (t) { p.comboFoe = t; p.aim = Math.atan2(t.z - p.z, t.x - p.x); }
    else if (isAutoAim(g)) { const far = pickAutoTarget(g, AIM.autoRange); if (far) p.aim = Math.atan2(far.z - p.z, far.x - p.x); }
    const a = p.aim, hit = new Set(); let gone = 0; g.act({ dur: .5, wind: .17, super: true, aimLock: true, track: t, trackRange: 5.2 });
    g.after(.16, () => {
      g.audio.play('ram', p); puff(g, p.x, p.z, 7, 3, 1);
      g.zone({ life: .2, every: 9, follow: p, step(z, dt) {
        const d = Math.min(2.7 - gone, 17 * dt); if (d > 0) { gone += d; g.move(p, Math.cos(a) * d, Math.sin(a) * d); }
        const [x, zz] = at(p, a, .8); g.area(x, zz, 1, f => {
          if (hit.has(f)) return; hit.add(f); g.view.shake = Math.max(g.view.shake, .55);
          g.hitFoe(f, { mul: g.sk('tieshan'), type: 'fist', dir: a, kb: 12, color: COL.gold, poise: 38, pierce: true });
          g.fx.spawn({ type: T.RING, x: f.x, y: f.gy + 1.1, z: f.z, w: .8, grow: 3.4, life: .28, up: 1, color: [1, .8, .45], zb: 4 }); g.fx.spawn({ type: T.CRACK, x: f.x, y: f.gy + .05, z: f.z, w: 3.2, life: .7, color: [.3, .2, .12], add: 0 }); slam(g, f.x, f.z, [1, .8, .45], .9); crackle(g, f.x, f.gy + 1.1, f.z, 2.6, [1, .85, .55]);
        });
      } });
    });
  },
};
