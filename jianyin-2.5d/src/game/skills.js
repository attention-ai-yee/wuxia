import { throughSeal } from './ninth.js';
import { glideTime } from '../data/innerLevels.js';
import { COUNTERPLAY } from '../data/counterplay.js';
// 武学招式。每个函数即一门武学的全部表现与判定；共鸣（内功搭配）在招式里直接分支
import { TECHNIQUE as V } from '../data/effects.js';
import { T } from '../engine/fx.js';
import { COL, SKILLS, WEAPONS, deflections, bellRatio, rayHeal, normalPower, reso, RESONANCE as LINK, ART_RULE as RULE, ULT_RULE } from '../data/arts.js';
import { aftershock, dragonWake, lineTargets, restoreQi, snowTrail, spinningGuard } from './resonance.js';
import { Y, scr, arc } from './combat.js';
import { isAutoAim, pickAutoTarget, pickMeleeTarget, pickRangedTarget, resolvePointAim, resolveRangedAim } from './aim.js';
import { CUT } from '../data/hero-motion.js';
import { strikeCue } from './heroMotion.js';
import { INPUT } from '../data/timing.js';
import { AIM, MODE } from '../data/rules.js';
import { crackle, gather, petals, rocks, slam, stroke } from './flair.js';
import { brand } from './combos.js';
import { STRIKE } from '../data/combos.js';
import { BASICS } from './basics.js';
import { SHOTS, bowAttack, meteor } from './archery.js';
import { NEW_CAST } from './newarts.js';
import { angDiff, clamp } from '../engine/common.js';

const spin = (x, z, d, r) => [x + Math.cos(d) * r, z + Math.sin(d) * r];
const hand = p => [p.x + Math.cos(p.aim) * .9, p.z + Math.sin(p.aim) * .9];
function dust(g, x, z, n = 8, c = [.62, .54, .42], s = 3) { const y = g.view.ground(x, z); g.fx.burst(n, (i, r) => ({ type: T.SMOKE, x: x + (r() - .5) * .8, y: y + .3, z: z + (r() - .5) * .5, w: .7 + r() * .8, grow: 2, up: 1, life: .5 + r() * .4, color: c, a: .2, add: 0, v: [(r() - .5) * s * 2, r() * 1.4, (r() - .5) * s], drag: 3 })); }
export { dust };

export const CAST = {
  ...BASICS, ...SHOTS, ...NEW_CAST,
  luohan(g, p, r) {
    const t = pickMeleeTarget(g, 3.4, { combo: true });
    if (t) { p.comboFoe = t; p.aim = Math.atan2(t.z - p.z, t.x - p.x); }
    else if (isAutoAim(g)) { const far = pickAutoTarget(g, AIM.autoRange); if (far) p.aim = Math.atan2(far.z - p.z, far.x - p.x); }
    const level = g.src.level, strong = r && p.inner === 'yijin';
    const n = strong ? level.monk : level.hits;
    const finisher = strong ? LINK.fist.monkLast : level.last ?? LINK.fist.last;
    const ice = r && p.inner === 'jiuyin', warm = r && p.inner === 'chunyang';
    g.act({ dur: .16 * n / 1.35 + .28, super: true, flurry: .115, wind: .06, aimLock: true, track: t, trackRange: 4.5 });
    const strike = strikeCue(p.act, 3);
    for (let i = 0; i < n; i++) g.after(.06 + i * .115, () => {
      strike(i+1 < n);
      if (p.hp <= 0) return; const last = i === n - 1, a = p.aim, [x, z] = spin(p.x, p.z, a, 1.3 + g.fx.random() * .3); p.kx += Math.cos(a) * 3.4; p.kz += Math.sin(a) * 3.4;
      g.audio.play(last ? 'palm' : 'swing_fist', p, { v: last ? -3 : 0 }); if (last) { g.fx.spawn({ type: T.PALM, x, y: p.gy + 1.35, z, w: 3, grow: 1.5, life: .4, up: 1, color: COL.gold, rot: p.face < 0 ? Math.PI : 0, zb: 3 }); stroke(g, p, a, 3.6, 1.5, COL.gold, { life: .34 }); } else { crackle(g, x, p.gy + 1 + g.fx.random() * .7, z, 1.3, COL.gold, .13); stroke(g, p, a, 2.3, .62, [1, .84, .5], { life: .17, y: .85 + (i * .37 % 1) * .8, tilt: (i % 2 ? 1 : -1) * .2, flip: i % 2, seed: i, ink: i % 2 === 0 }); }
      let landed = false;
      g.cone(p.x, p.z, a, last ? 3 : 2.3, last ? 1.2 : 1, f => {
        const shatter = ice && last && f.frozen > 0;
        const mul = g.sk('luohan') * (last ? finisher : 1) * (shatter ? LINK.fist.shatter : 1);
        const hit = g.hitFoe(f, { mul, type: 'fist', dir: a, kb: last ? 11 : 1.2,
          el: ice ? 'chill' : undefined, elx: ice ? 2 : 1, color: COL.gold, poise: last ? 45 : 9 });
        if (!hit) return;
        landed = true;
        if(f.practice) g.guide.trainHit(true,!!warm);
        if (shatter) {
          f.frozen = f.chill = 0;
          g.text(f.x, f.gy + 3, f.z, '碎冰', { c: '#a8e4ff' });
          g.fx.spawn({ type: T.RING, x: f.x, y: f.gy + .7, z: f.z, w: .4, grow: 3, color: COL.ice, life: .24 });
        }
      });
      if (warm && landed) {
        const amount = last ? LINK.fist.lastQi : LINK.fist.qi;
        restoreQi(g, amount);
        if (last) g.text(p.x, p.gy + 2.8, p.z, '回气', { c: '#c3f8fe' });
      }
      if (last) { g.fx.spawn({ type: T.CRACK, x, y: p.gy + .05, z, w: 4, life: .9, color: [.2, .13, .08], add: 0 }); slam(g, x, z, COL.gold, .8); g.flashLight(x, z, COL.gold, 1.5); }
    });
  },
  jingang(g, p, r) {
    const initAim = resolveRangedAim(g, 12, .38); p.aim = initAim.angle;
    g.act({ dur: .52, wind: .2, super: true, aimLock: !!p.lock || isAutoAim(g) }); gather(g, p, COL.gold, 14, .2);
    const strike = strikeCue(p.act, 3);
    g.after(.2, () => {
      strike();
      const a = resolveRangedAim(g, 12, .38).angle; p.aim = a; p.facing = a; p.holdAim = a; p.faceHold = AIM.hold; p.face = Math.cos(a) >= 0 ? 1 : -1;
      const L = 12, [hx, hz] = hand(p), fire = r && p.inner === 'zixia', y = p.gy + Y, c = fire ? COL.fire : COL.gold; g.audio.play('jingang', p); p.kx = -Math.cos(a) * 3; p.kz = -Math.sin(a) * 3;
      const mx = hx + Math.cos(a) * L / 2, mz = hz + Math.sin(a) * L / 2; g.fx.spawn({ type: T.BEAM, x: mx, y, z: mz, w: L, h: 1.48, rot: a, life: .34, color: c, a: .68 }); g.fx.spawn({ type: T.TRAIL, x: mx, y: y + .02, z: mz, w: L, h: .7, rot: a, life: .42, color: [1, .95, .7] }); crackle(g, hx, y, hz, 2.6, c, .2); g.fx.spawn({ type: T.WISP, x: mx, y: y + .04, z: mz, w: L, h: 1.45, rot: a, life: .45, color: c, a: .6 }); for (let i = 0; i < 4; i++) g.after(i * .035, () => { const [x, z] = spin(hx, hz, a, .6 + i * 2.7); g.fx.spawn({ type: T.WAKE, x, y, z, w: .56, h: 1.13, up: 1, grow: 2.6 - i * .3, life: .3, color: c, zb: 2 }); rocks(g, x, z, 3, 2.4, a); });
      for (let i = 0; i < 5; i++) { const [x, z] = spin(hx, hz, a, 1 + i * 2.4); g.flashLight(x, z, c, 1.4, 4, .35); }
      const seen = new Set(); for (const f of [...g.foes]) { const dx = f.x - hx, dz = f.z - hz, l = dx * Math.cos(a) + dz * Math.sin(a), d = Math.abs(-dx * Math.sin(a) + dz * Math.cos(a)); if (!f.dead && l > -1 && l < L && d < .75 + f.rad) seen.add(f); }
      for (const f of seen) { f.sunder = 5; g.hitFoe(f, { mul: g.sk('jingang'), type: 'finger', dir: a, kb: 7, color: c, pierce: true, poise: 55, el: fire ? 'burn' : undefined, elx: fire ? 2 : 1 }); }
      if (r && p.inner === 'yijin') for (let i = 1; i < 6; i++) g.after(.09 * i, () => { const [x, z] = spin(hx, hz, a, i * 2.2), gy = g.view.ground(x, z); g.fx.spawn({ type: T.LOTUS, x, y: gy + .08, z, w: 3.2, grow: 1.3, life: .4, color: COL.gold }); g.fx.spawn({ type: T.STAR, x, y: gy + 1, z, w: 2.4, life: .2, up: 1, color: COL.gold }); g.flashLight(x, z, COL.gold, 1.3); g.audio.play('burst', { x, z }, { v: -9, rate: 1.25 + i * .06 }); g.area(x, z, 1.8, f => g.hitFoe(f, { mul: g.sk('jingang') * .28, type: 'finger', dir: a, kb: 3, color: COL.gold })); });
      if (fire) for (let i = 0; i < 6; i++) { const [x, z] = spin(hx, hz, a, 1 + i * 1.8); fireZone(g, x, z, 1.1, 2.6, .16); }
    });
  },
  taiji(g, p, r) {
    const mt = pickMeleeTarget(g, 3.5); if (mt) p.aim = Math.atan2(mt.z - p.z, mt.x - p.x);
    const tj = r && p.inner === 'taijixin', R = tj ? 4.3 : 3.5, life = tj ? 4.2 : 3.2; let left = deflections(p.skills.taiji) + (tj ? RULE.deflectHeart : 0); g.act({ dur: .56, wind: .16, a0: -.6, a1: 7.4, super: true, aimLock: true }); g.audio.play('taiji', p); g.buff('taiji', life, '太极剑圈');
    g.fx.spawn({ type: T.SHOCK, x: p.x, y: p.gy + .12, z: p.z, w: 1.4, grow: R * 1.6, life: .55, color: COL.cyan }); stroke(g, p, p.aim, 3.6, 1.7, [.8, .97, 1], { life: .4 });
    g.zone({ life, every: .34, follow: p, R, id: 'taiji',
      step(z, dt) { const rr = R * clamp(z.t * 4, 0, 1); for (const f of g.foes) { const d = Math.hypot(f.x - p.x, f.z - p.z); if (!f.dead && d < rr + 1.4 && !f.boss) { const a = Math.atan2(f.z - p.z, f.x - p.x); f.slow = .3; g.move(f, (-Math.cos(a) * .9 - Math.sin(a) * 1.3) * dt, (-Math.sin(a) * .9 + Math.cos(a) * 1.3) * dt); } }
        for (const s of g.shots) if (left > 0 && !s.dead && s.team !== 'p' && !s.big && Math.hypot(s.x - p.x, s.z - p.z) < rr) { left--; if (tj) { s.team = 'p'; s.vx *= -1.3; s.vz *= -1.3; s.homing = 3; s.t = 0; s.color = COL.cyan; s.o = { mul: 1, type: 'sword', color: COL.cyan }; s.hit = new Set(); } else s.dead = true; g.fx.spawn({ type: T.RING, x: s.x, y: p.gy + Y, z: s.z, w: .4, grow: 3, up: 1, life: .25, color: COL.cyan }); g.audio.play('deflect', s); }
        if (r && p.inner === 'chunyang') p.qi = Math.min(g.stats.maxQi, p.qi + 4 * dt); },
      tick(z) { g.audio.play('swing_sword', p, { v: -5 }); arc(g, p, z.t * 5.2, R * .95, COL.cyan, { life: .34, y: .7, a: .7 }); g.area(p.x, p.z, R, f => g.hitFoe(f, { mul: g.sk('taiji'), type: 'sword', kb: .6, dir: z.t * 5, color: COL.cyan, poise: 7, el: r && p.inner === 'jiuyin' ? 'chill' : undefined, elx: r && p.inner === 'jiuyin' && !f.boss ? LINK.iceCircle : 1 })); },
      draw(z, fx) { const k = clamp(z.t * 4, 0, 1) * clamp((life - z.t) * 3, 0, 1); fx.put(T.YINYANG, p.x, p.gy + .07, p.z, R * 2.2 * k, R * 2.2 * k, { color: COL.cyan, a: .62 * k, add: .1 }); for (let i = 0; i < 4; i++) { const a = z.t * 2.6 + i * Math.PI / 2, x = p.x + Math.cos(a) * R * .86, zz = p.z + Math.sin(a) * R * .86; fx.put(T.SWORD, x, p.gy + 1, zz, 1.5, .42, { up: 1, rot: scr(-Math.sin(a), Math.cos(a)), color: COL.cyan, a: .85 * k }); const b = a + .7; fx.put(T.WISP, p.x + Math.cos(b) * R * .8, p.gy + .55 + i * .22, p.z + Math.sin(b) * R * .8, 2.4, .6, { up: 1, rot: scr(-Math.sin(b), Math.cos(b)), color: [.8, .97, 1], a: .55 * k, seed: i }); } g.view.lamp(p.x, p.z, R * 1.5, COL.cyan, .5 * k); },
    });
  },
  liumai(g, p, r) {
    p.aim = resolveRangedAim(g, 13, .45).angle;
    const bei = r && p.inner === 'beiming', n = bei ? 12 : 6, gap = bei ? .055 : .085; g.act({ dur: .2 + n * gap, wind: .06, walk: .5 });
    const cs = [[.5, .88, 1], [.62, .95, .95], [.72, .9, 1], [.5, .82, .95], [.66, .97, 1], [.86, .96, 1]];
    for (let i = 0; i < n; i++) g.after(.08 + i * gap, () => { const aim = resolveRangedAim(g, 13, .45); p.aim = aim.angle; const [x, z] = hand(p), a = aim.angle + (i % 2 ? 1 : -1) * (.12 + (i >> 1) * .13), c = cs[i % 6]; g.audio.play('liumai', p); g.fx.spawn({ type: T.STAR, x, y: p.gy + 1.3, z, w: 1.1, life: .12, up: 1, color: c });
      g.shoot({ team: 'p', x, z, vx: Math.cos(a) * 19, vz: Math.sin(a) * 19, homing: 5.5, target: aim.target, life: 1.1, color: c, lamp: 2.6, o: { mul: g.sk('liumai'), type: 'finger', color: c, kb: 2, elx: r && p.inner === 'jiuyin' ? 2 : 1 }, onHit(f, shot, hit) {
          if (bei) p.qi = Math.min(g.stats.maxQi, p.qi + 1.1);
          throughSeal(g,f,shot,hit);
        },
        draw(s, fx) { const d = Math.atan2(s.vz, s.vx); const r2 = scr(Math.cos(d), Math.sin(d)); fx.put(T.WISP, s.x - Math.cos(d) * 1.3, s.wy, s.z - Math.sin(d) * 1.3, 3, .5, { up: 1, rot: r2, color: c, a: .7, seed: i, t: .6 }); fx.put(T.BEAM, s.x - Math.cos(d) * .7, s.wy, s.z - Math.sin(d) * .7, 2.2, .34, { up: 1, rot: r2, color: c }); fx.put(T.SWORD, s.x, s.wy, s.z, 1.3, .34, { up: 1, rot: r2, color: c, a: .9 }); } }); });
  },
  huayu(g, p, r) {
    const cold = r && p.inner === 'jiuyin', flame = r && p.inner === 'zixia';
    const n = cold ? 20 : 12;
    // 一次出手的重叠火迹只结算一份灼地伤害。
    const scorched = new Map(), burning = new Set();
    const ember = (f, s, hit) => {
      if (!hit || burning.has(f)) return;
      burning.add(f);
      fireZone(g, s.x, s.z, LINK.needles.radius, LINK.needles.life, LINK.needles.mul, scorched);
    };
    p.aim = resolveRangedAim(g, 10, .45).angle;
    g.act({ dur: .4, wind: .1, super: false, aimLock: true }); g.after(.12, () => { const baseA = resolveRangedAim(g, 10, .45).angle; p.aim = baseA; g.audio.play('throw', p); const [x, z] = hand(p); petals(g, x, z, 14, cold ? [.85, .95, 1] : flame ? [1, .55, .25] : [1, .66, .76], 4); stroke(g, p, baseA, 3, 1.2, cold ? COL.ice : flame ? COL.fire : [.86, .98, .66], { life: .28 }); for (let i = 0; i < n; i++) { const a = baseA + (i / (n - 1) - .5) * (cold ? 1.7 : 1.2), sp = 17 + Math.random() * 5, c = cold ? COL.ice : flame ? COL.fire : [.8, .95, .55]; g.shoot({ team: 'p', x, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, life: .55, r: .3, color: c, o: { mul: g.sk('huayu'), type: 'hidden', color: c, kb: 1, el: cold ? 'chill' : flame ? 'burn' : 'poison', elx: cold ? 2 : 1 },
      onHit: flame ? ember : undefined, draw(s, fx) { const d = Math.atan2(s.vz, s.vx); fx.put(T.SPARK, s.x - Math.cos(d) * .3, s.wy, s.z - Math.sin(d) * .3, 1.3, .1, { up: 1, rot: scr(Math.cos(d), Math.sin(d)), color: c }); fx.put(T.SPARK, s.x, s.wy, s.z, .5, .16, { up: 1, rot: scr(Math.cos(d), Math.sin(d)), color: [1, 1, 1] }); } }); } });
  },
  yiyang(g, p, r) {
    const warm = r && p.inner === 'chunyang', line = r && p.inner === 'yijin';
    const t = pickRangedTarget(g, 11, .55);
    p.aim = t ? Math.atan2(t.z - p.z, t.x - p.x) : (p.mouseAim ?? p.aim);
    g.act({ dur: .4, wind: .12, aimLock: true }); g.after(.14, () => { const [x, z] = hand(p), a = t ? Math.atan2(t.z - z, t.x - x) : p.aim, L = line ? LINK.ray.length : t ? Math.hypot(t.x - x, t.z - z) : 8, c = SKILLS.yiyang.color; g.audio.play('yiyang', p); g.fx.spawn({ type: T.BEAM, x: x + Math.cos(a) * L / 2, y: p.gy + 1.4, z: z + Math.sin(a) * L / 2, w: L, h: .45, rot: a, life: .3, color: c }); gather(g, p, c, 8, .16); for (let i = 1; i < 4; i++) g.fx.spawn({ type: T.WAKE, x: x + Math.cos(a) * L * i / 4, y: p.gy + 1.4, z: z + Math.sin(a) * L * i / 4, w: .4, h: .9, up: 1, grow: 1.9, life: .22 + i * .06, color: c }); g.heal(g.stats.maxHp * rayHeal(p.skills.yiyang) * (warm ? 2 : 1)); g.fx.spawn({ type: T.LOTUS, x: p.x, y: p.gy + .08, z: p.z, w: 2.4, life: .7, color: c, follow: p, oy: .08 });
      const targets = line ? lineTargets(g, x, z, a) : t && !t.dead ? [t] : [];
      targets.forEach((f, i) => {
        const mul = g.sk('yiyang') * (i ? LINK.ray.shared / (targets.length - 1) : 1);
        if (g.hitFoe(f, { mul, type: 'finger', dir: a, kb: 0, stun: warm ? LINK.ray.stun + 1 : LINK.ray.stun, color: c, pierce: true, poise: 40 }))
          g.fx.spawn({ type: T.LOTUS, x: f.x, y: f.gy + 2.5, z: f.z, w: 1.3, life: 1.8, color: c, fade: 'in' });
      }); });
  },
  lingbo(g, p, r) {
    const cold = r && p.inner === 'jiuyin', drain = r && p.inner === 'beiming', tripped = new Set();
    const life=glideTime(p.skills.lingbo||1);
    g.buff('lingbo', life, '凌波微步'); g.audio.play('lingbo', p); g.zone({ life, every: .07, follow: p, tick(z) { p.ghosts.push({ x: p.x, z: p.z, air: p.air || 0, face: p.face, pose: p.pose, dir: p.dir, dist: p.dist, gait: p.gait, t: 0, tint: [.45, .95, .8, 0] }); if (p.pose !== 'idle') g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .05, z: p.z, w: .5, grow: 3, life: .5, color: COL.jade, a: .4 }); if (cold) snowTrail(g, p, z); const now = z.t; g.area(p.x, p.z, 1, f => { if ((f.lingT || -9) + .8 < now || (f.lingT || 0) > now) { f.lingT = now; const hit = g.hitFoe(f, { mul: .55, type: 'move', kb: 2, dir: p.aim, color: COL.jade, elx: cold ? LINK.trail.chill : 1 });
      // 走着擦过去才带得人失衡，一次施展对每人只算一回
      if (hit && p.pose !== 'idle' && !tripped.has(f) && !(f.mark?.t > 0 && !f.mark.spent)) { tripped.add(f); brand(g, f, 'off'); } if (drain) { p.qi = Math.min(g.stats.maxQi, p.qi + 3); g.heal(2, true); } } }); } });
  },
  podao(g, p, r) {
    const pull = r && p.inner === 'taijixin', flame = r && p.inner === 'zixia';
    const tg = resolvePointAim(g, 6.5), dx = tg.x - p.x, dz = tg.z - p.z; p.aim = tg.angle; g.act({ dur: .78, wind: .4, a0: -.9, a1: 2.1, super: true, aimLock: true, leap: { dx, dz, t: .42, h: 2.6 }, inv: g.mode===MODE[0]?COUNTERPLAY.leisureJump:COUNTERPLAY.jump }); g.audio.play('dash', p, { rate: .85 }); gather(g, p, COL.fire, 12, .34);
    const strike = strikeCue(p.act, 2, true);
    g.after(.42, () => { strike(); const [x, z] = spin(p.x, p.z, p.aim, 1.2), gy = p.gy; g.audio.play('swing_heavy', p); g.audio.play('burst', p); g.freeze = .08; g.fx.spawn({ type: T.CRACK, x, y: gy + .06, z, w: 8, life: 1.6, color: [1, .5, .2] }); g.fx.spawn({ type: T.RING, x, y: gy + .15, z, w: 1.5, grow: 5, life: .4, color: COL.fire }); arc(g, p, p.aim, 3.4, COL.fire, { life: .3 }); stroke(g, p, p.aim, 4.6, 3, [1, .62, .3], { life: .36, y: 1.6, tilt: p.face > 0 ? -.75 : .75, flip: p.face < 0 }); slam(g, x, z, [1, .6, .3], 1.7); crackle(g, x, gy + .7, z, 3.4, COL.fire, .2); dust(g, x, z, 14); g.flashLight(x, z, COL.fire, 2, 7); g.area(x, z, 3.5, f => g.hitFoe(f, { mul: g.sk('podao'), type: 'saber', dir: Math.atan2(f.z - z, f.x - x), kb: 10, color: COL.fire, poise: 60, pierce: true }));
      if (pull) aftershock(g, x, z, g.sk('podao'));
      if (flame) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; fireZone(g, x + Math.cos(a) * 2, z + Math.sin(a) * 1.6, 1.4, 4, .22); } });
  },
  xuefeng(g, p, r) {
    const mt = pickMeleeTarget(g, 3.5); if (mt) p.aim = Math.atan2(mt.z - p.z, mt.x - p.x);
    const drain = r && p.inner === 'beiming', pull = r && p.inner === 'taijixin';
    const life = drain ? 2.6 : 1.7; g.act({ dur: life, wind: .16, spin: true, super: true, aimLock: true, walk: .95 }); g.zone({ life, every: .17, follow: p, step: pull ? (z, dt) => spinningGuard(g, p, z, dt) : undefined, tick(z) { g.audio.play('swing_saber', p, { v: 1 }); arc(g, p, z.t * 17, 3, [1, .22, .16], { life: .22, y: .8 + g.fx.random() * .5 }); arc(g, p, z.t * 17 + 3, 2.5, [.2, .02, .02], { life: .26, y: .7, add: 0, a: .7 }); g.fx.burst(3, (i, r) => { const a = z.t * 17 + r() * 2; return { type: T.SPARK, x: p.x + Math.cos(a) * 2.4, y: p.gy + .6 + r(), z: p.z + Math.sin(a) * 2.4, w: .7, h: .08, up: 1, life: .25, color: COL.red, rot: scr(-Math.sin(a), Math.cos(a)), v: [-Math.sin(a) * 7, 0, Math.cos(a) * 7] }; }); g.area(p.x, p.z, 2.9, f => g.hitFoe(f, { mul: g.sk('xuefeng'), type: 'saber', dir: Math.atan2(f.z - p.z, f.x - p.x), kb: 1.6, color: COL.red, poise: 9, leech: drain ? .08 : .04 })); g.view.lamp(p.x, p.z, 5, COL.red, .8); } });
  },
  xianglong(g, p, r) {
    const twin = r && p.inner === 'yijin', drain = r && p.inner === 'beiming';
    p.aim = resolveRangedAim(g, 13, .42).angle;
    g.act({ dur: .62, wind: .26, super: true, aimLock: true }); gather(g, p, COL.gold, 20, .26); g.fx.spawn({ type: T.LOTUS, x: p.x, y: p.gy + .08, z: p.z, w: 3.4, life: .5, color: COL.gold });
    g.after(.27, () => { const baseA = resolveRangedAim(g, 13, .42).angle; p.aim = baseA; p.facing = baseA; p.holdAim = baseA; p.faceHold = AIM.hold; p.face = Math.cos(baseA) >= 0 ? 1 : -1; const [x, z] = hand(p); g.audio.play('dragon', p); slam(g, x, z, COL.gold, 1.2); crackle(g, x, p.gy + 1.4, z, 3, COL.gold, .2); p.kx = -Math.cos(baseA) * 4; p.kz = -Math.sin(baseA) * 4; g.fx.spawn({ type: T.PALM, x, y: p.gy + 1.4, z, w: 2.2, grow: 1.6, life: .26, up: 1, rot: p.face < 0 ? Math.PI : 0, color: COL.gold }); for (const da of twin ? [-.38, 0, .38] : [0]) { const a = baseA + da, k = da ? .32 : 1;
      g.shoot({ team: 'p', x, z, vx: Math.cos(a) * 14, vz: Math.sin(a) * 14, life: 1, r: 1.25 * (da ? .8 : 1), pierce: true, ghost: true, color: COL.gold, lamp: 6,
        wake: drain ? dragonWake : undefined,
        onHit: drain ? (f, s, hit) => { if (hit) restoreQi(g, LINK.dragon.qi); } : undefined,
        o: { mul: g.sk('xianglong') * k, type: 'fist', color: COL.gold, kb: 13, poise: 60 * k, pierce: true }, draw(s, fx, dt) { drawDragon(fx, s, a, da); s.d = (s.d || 0) + dt; if (s.d > .06) { s.d = 0; if (!da) { rocks(g, s.x, s.z, 3, 3, a); g.fx.spawn({ type: T.SMOKE, x: s.x, y: s.gy + .3, z: s.z, w: 1.3, grow: 2, up: 1, life: .6, color: [.8, .66, .42], a: .22, add: .1, v: [0, .9, 0] }); } g.fx.spawn({ type: T.CRACK, x: s.x, y: s.gy + .05, z: s.z, w: 2.4, life: .8, color: [1, .6, .2], a: .7 }); } } }); } });
  },
  jinzhong(g, p, r) {
    p.bellWide = !!r && p.inner === 'yijin';
    p.bellWarm = !!r && p.inner === 'chunyang';
    g.act({ dur: .42, wind: .2 });
    p.shield = g.stats.maxHp * bellRatio(p.skills.jinzhong) * (p.bellWide ? RULE.bellWide : 1);
    p.bellStart = p.shield;
    p.bellStrike = p.shieldT = RULE.bellTime;
    g.buff('jinzhong', RULE.bellTime, '金钟罩');
    g.after(.16, () => g.audio.play('bell', p));
    gather(g, p, COL.gold, 14, .2);
    g.after(.18, () => {
      if (!(p.shield > 0)) return;
      g.fx.spawn({ type: T.SHOCK, x: p.x, y: p.gy + .1, z: p.z, w: 1.6, grow: 3, life: .5, color: COL.gold });
      g.fx.spawn({ type: T.WAKE, x: p.x, y: p.gy + .1, z: p.z, w: 4.4, grow: .72,
        life: .4, a: .56, color: COL.gold });
    });
    g.fx.spawn({ type: T.LOTUS, x: p.x, y: p.gy + .08, z: p.z, w: 4, life: .8, color: COL.gold });
    g.flashLight(p.x, p.z, COL.gold, 1.5, 6, .5);
  },
  dugu(g, p, r) {
    const n = 5 + (r && p.inner === 'taijixin' ? 3 : 0); g.act({ dur: .14 * n + .3, wind: .05, super: true, hide: true, inv: .14 * n }); let last = null; g.audio.play('draw', p);
    for (let i = 0; i < n; i++) g.after(.05 + i * .14, () => { const cand = g.foes.filter(f => !f.dead && !f.hidden && Math.hypot(f.x - p.x, f.z - p.z) < 9.5).sort((a, b) => (a === last) - (b === last) || Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); const f = cand[0], ox = p.x, oz = p.z; let a = p.aim; if (f) { last = f; a = Math.atan2(f.z - p.z, f.x - p.x); }
      const L = f ? Math.hypot(f.x - p.x, f.z - p.z) + 1.5 : 3; g.dashTo(p.x + Math.cos(a) * L, p.z + Math.sin(a) * L); p.aim = a; p.face = Math.cos(a) >= 0 ? 1 : -1; const l2 = Math.hypot(p.x - ox, p.z - oz), y = p.gy + 1.1; g.fx.spawn({ type: T.BEAM, x: (ox + p.x) / 2, y, z: (oz + p.z) / 2, w: l2 + 1.5, h: .8, rot: a, life: .3, color: [.86, .93, 1] }); g.audio.play('flash', p, { rate: 1 + i * .035 }); if (f) { crackle(g, f.x, f.gy + 1.2, f.z, i === n - 1 ? 3.6 : 2.1, [.85, .93, 1], .15); stroke(g, { x: f.x - Math.cos(a) * 1.4, z: f.z - Math.sin(a) * 1.4, gy: f.gy }, a, i === n - 1 ? 4.6 : 3.2, i === n - 1 ? 1.5 : .8, [.9, .96, 1], { life: .26, tilt: (i % 3 - 1) * .6, flip: i % 2, seed: i }); arc(g, f, a + (i % 2 ? 1 : -1), 2.4, [.9, .95, 1], { flip: i % 2, life: .2 }); g.hitFoe(f, { mul: g.sk('dugu') * (i === n - 1 ? 2 : 1), type: 'sword', dir: a, kb: i === n - 1 ? 8 : .5, color: COL.white, poise: 20, crit: .15 }); if (r && p.inner === 'zixia') fireZone(g, f.x, f.z, 1.4, 3, .08); } });
  },
};
export function fireZone(g, x, z, R, life, mul, scorched) { const y = g.view.ground(x, z); g.zone({ x, z, life, every: .5, tick() {
    g.area(x, z, R, f => {
      if (scorched && g.time < (scorched.get(f) || 0)) return;
      const hit = g.hitFoe(f, { mul, type: 'dot', el: null, tc: '#ff9b52' });
      if (hit && scorched) scorched.set(f, g.time + .48);
    });
  }, draw(q, fx) { const k = clamp(q.t * 5, 0, 1) * clamp((life - q.t) * 2, 0, 1); fx.put(T.SOFT, x, y + .06, z, R * 2.6, R * 2.2, { color: COL.fire, a: .45 * k }); for (let i = 0; i < 3; i++) fx.put(T.FLAME, x + (i - 1) * R * .6, y + .55, z + (i % 2) * .4 - .1, 1.2 * k, 1.6 * k, { up: 1, color: COL.fire, seed: i * 3 + x }); g.view.lamp(x, z, R * 2.6, COL.fire, .5 * k); } }); }

/** 绝技：随所持兵器而变 */
export const ULT = {
  bow: { name: '流星赶月', run: (g, p) => { if (isAutoAim(g)) { const t = pickAutoTarget(g, AIM.autoRange); if (t) p.aim = Math.atan2(t.z - p.z, t.x - p.x); } meteor(g, p, ULT_RULE.inv); } },
  fist: { name: '万佛朝宗', run(g, p) { if (isAutoAim(g)) { const t = pickAutoTarget(g, AIM.autoRange); if (t) p.aim = Math.atan2(t.z - p.z, t.x - p.x); } g.act({ dur: 1.5, wind: .5, super: true, inv: ULT_RULE.inv }); g.after(.5, () => g.audio.play('ult', p)); g.zone({ life: 1.5, every: .16, tick(z) { if (z.t < .35) return; for (let i = 0; i < 2; i++) { const t = g.foes.filter(f => !f.dead && Math.hypot(f.x - p.x, f.z - p.z) < 10), f = t[(Math.random() * t.length) | 0], x = f ? f.x + (Math.random() - .5) : p.x + (Math.random() - .5) * 10, zz = f ? f.z + (Math.random() - .5) : p.z + (Math.random() - .5) * 7, y = g.view.ground(x, zz); g.fx.spawn({ type: T.PALM, x, y: y + 4.6, z: zz, w: 3.6, up: 1, rot: -Math.PI / 2, life: .22, color: COL.gold, v: [0, -17, 0] }); g.after(.2, () => { g.view.shake = .7; g.audio.play('burst', { x, z: zz }, { v: -4, rate: .9 + Math.random() * .3 }); slam(g, x, zz, COL.gold, 1.3); g.fx.spawn({ type: T.CRACK, x, y: y + .05, z: zz, w: 4.4, life: 1, color: COL.gold }); g.flashLight(x, zz, COL.gold, 1.6); g.area(x, zz, 2.1, q => g.hitFoe(q, { mul: .75, type: 'fist', ult: 1, dir: Math.random() * 6, kb: 4, color: COL.gold, poise: 30 })); }); } }, draw(z, fx) { fx.put(T.LOTUS, p.x, p.gy + .08, p.z, 9, 9, { color: COL.gold, a: .6, t: z.t % 1 }); fx.put(T.SHELL, p.x, p.gy + 1.4, p.z, 3.6, 3.6, { up: 1, ground: p.gy, color: COL.gold, a: .8 }); g.view.lamp(p.x, p.z, 9, COL.gold, 1.2); } }); } },
  sword: { name: '万剑归宗', run(g, p) { p.aim = resolveRangedAim(g, 14, .42).angle; g.act({ dur: 1.7, wind: 1.2, a0: 0, a1: 1.6, super: true, inv: ULT_RULE.inv }); const N = 26; g.audio.play('draw', p); g.after(.7, () => g.audio.play('ult', p, { v: -2, rate: 1.15 })); for (let i = 0; i < N; i++) { const a = i / N * 6.28 * 2, R = 1.6 + (i % 3) * .7; g.zone({ life: .7 + i * .03, every: 9, draw(z, fx) { const k = clamp(z.t * 3, 0, 1); fx.put(T.SWORD, p.x + Math.cos(a + z.t * 3) * R, p.gy + 1.4 + k * 1.8 + (i % 4) * .3, p.z + Math.sin(a + z.t * 3) * R, 1.7, .46, { up: 1, rot: 1.57, color: [.75, .93, 1], a: k }); }, onEnd(z) { const aim = resolveRangedAim(g, 14, .42), x = p.x + Math.cos(a + z.t * 3) * R, zz = p.z + Math.sin(a + z.t * 3) * R, d = aim.angle + (Math.random() - .5) * .9; g.audio.play('flash', { x, z: zz }, { v: -4 }); g.shoot({ team: 'p', x, z: zz, vx: Math.cos(d) * 23, vz: Math.sin(d) * 23, homing: 7, target: aim.target, life: 1, pierce: true, ghost: true, color: COL.cyan, lamp: 2.4, o: { mul: .5, type: 'sword', ult: 1, color: COL.cyan, kb: 2.5, poise: 12 }, draw(s, fx) { const q = Math.atan2(s.vz, s.vx); fx.put(T.SWORD, s.x, s.wy, s.z, 1.9, .5, { up: 1, rot: scr(Math.cos(q), Math.sin(q)), color: [.75, .93, 1] }); fx.put(T.BEAM, s.x - Math.cos(q), s.wy, s.z - Math.sin(q), 2.6, .4, { rot: q, color: COL.cyan, a: .6 }); } }); } }); } } },
  saber: { name: '断江一刀', run(g, p) { p.aim = resolveRangedAim(g, 14, .42).angle; g.act({ dur: 1.15, wind: .7, a0: -1.3, a1: 2, super: true, inv: ULT_RULE.inv }); g.after(.72, () => { const a = resolveRangedAim(g, 14, .42).angle; p.aim = a; p.facing = a; p.holdAim = a; p.faceHold = AIM.hold; p.face = Math.cos(a) >= 0 ? 1 : -1; g.view.shake = 1.3; g.freeze = .12; g.audio.play('swing_heavy', p); g.audio.play('ult', p); for (let i = 0; i < 8; i++) g.after(i * .045, () => { const [x, z] = spin(p.x, p.z, a, 1.6 + i * 1.7), y = g.view.ground(x, z); g.fx.spawn({ type: T.CRACK, x, y: y + .05, z, w: 5.4, life: 1.8, color: [1, .35, .18] }); slam(g, x, z, [1, .45, .25], 1.4); g.fx.spawn({ type: T.FLAME, x, y: y + 1.4, z, w: 2.6, h: 4.2, life: .5, up: 1, color: [1, .4, .2] }); g.flashLight(x, z, COL.red, 1.8, 6, .5); g.area(x, z, 2.3, f => g.hitFoe(f, { mul: 2.1, type: 'saber', ult: 1, dir: a, kb: 9, color: COL.red, poise: 40, pierce: true })); }); arc(g, p, a, 5, [1, .5, .3], { life: .45 }); stroke(g, p, a, 9, 4, [1, .55, .35], { life: .5, y: 1.8, tilt: p.face > 0 ? -.35 : .35, flip: p.face < 0 }); }); } },
};

/** 普攻：每类兵器一套连段 [倍率, 半径, 半角, 击退, 时长, 起手, 起角, 收角] */
const NORMAL = {
  fist: { reset: .7, steps: [[.62, 2.1, 1, 2, .26, .07], [.62, 2.1, 1, 2, .26, .07], [.72, 2.2, 1.1, 2.4, .28, .08], [1.35, 2.6, 1.2, 8, .42, .14]] },
  sword: { reset: .8, steps: [[.78, 2.8, 1.25, 2, .3, .08, -.4, 2.2], [.78, 2.8, 1.25, 2, .3, .08, 2.4, .1], [.88, 3, 1.4, 2.6, .32, .09, -.7, 2.4], [1.5, 3.4, .75, 6, .44, .15, .9, 1.57]] },
  saber: { reset: .9, steps: [[1.15, 2.9, 1.4, 3, .4, .13, -.8, 2.3], [1.15, 2.9, 1.4, 3, .4, .12, 2.6, -.1], [2.1, 3.3, 1.7, 8, .58, .22, -1.3, 2.4]] },
};
export function normalAttack(g, p) {
  const { kind, reach = 1, bleed } = WEAPONS[p.armed ? p.weapon : g.fistWeapon()], N = NORMAL[kind]; if (kind === 'bow') return bowAttack(g, p); if (p.comboGap > N.reset) { p.step = 0; p.comboFoe = null; } const i = p.step % N.steps.length, [mul, R0, half, kb, dur, wind, a0, a1] = N.steps[i], R = R0 * reach, last = i === N.steps.length - 1; p.step++; p.comboGap = 0;
  g.orderAction(kind);
  const near = pickMeleeTarget(g, R, { combo: true });
  if (near) { p.comboFoe = near; p.aim = Math.atan2(near.z - p.z, near.x - p.x); }
  else { p.comboFoe = null; if (isAutoAim(g)) { const far = pickAutoTarget(g, AIM.autoRange); if (far) p.aim = Math.atan2(far.z - p.z, far.x - p.x); } }
  const a = p.aim, gap = near ? Math.hypot(near.x - p.x, near.z - p.z) : 2.4;
  const lunge = near ? clamp((gap - 1.3) * 9, 0, 7) : 3; p.kx = Math.cos(a) * lunge; p.kz = Math.sin(a) * lunge; g.act({ dur, wind, a0, a1, normal: true, aimLock: true, track: near, trackRange: R + 1.5 });
  const started=g.time, action = p.act, strike = strikeCue(action, i, kind !== 'fist');
  // 收招记在主角身上，取消动作、换兵器都不能清掉。末击判定时再对齐到实际出手帧。
  const rest = INPUT.normalRest[kind];
  if (last) p.normalRest = wind + rest;
  const power = mul * normalPower(kind, g.save.lv);
  const rip = p.riposte > 0 ? 1.8 : 1;
  if (rip > 1) { p.riposte = 0; action.motion.counter=true; action.motion.tint=COL.gold; }
  g.after(wind, () => {
    strike();
    if (last) p.normalRest = rest;
    const c = g.buffs.oil ? COL.fire : rip>1 ? COL.gold : V[kind];
    if (kind === 'fist') { const [x, z] = spin(p.x, p.z, a, 1.35); g.fx.spawn({ type: last ? T.PALM : T.STAR, x, y: p.gy + 1.45, z, w: last ? 2.5 : 1.3, life: last ? .28 : .14, up: 1, color: c, rot: last && p.face < 0 ? Math.PI : 0, zb: 3 }); g.audio.play(last ? 'swing_heavy' : 'swing_fist', p, { v: last ? -2 : 0, rate: last ? 1.2 : 1 }); stroke(g, p, a, last ? 2.6 : 1.9, last ? .9 : .5, c, { life: .18, tilt: (i % 2 ? 1 : -1) * .18, flip: i % 2, seed: i, ink: last }); }
    else {
      // 锋尖由本帧的手位带动。地面层只提示实际出手方向，直刺不再带出横斩。
      const thrust = last && kind === 'sword';
      const guide = CUT.guide + CUT.depth * Math.abs(Math.sin(a));
      if (g.buffs.oil) action.motion.tint = c;
      if (thrust) {
        g.fx.spawn({ type: T.SOFT, x: p.x, y: p.gy + 1.2, z: p.z, w: 1.1, life: .13, color: c, a: .23 });
        g.fx.spawn({ type: T.TRAIL, x: p.x + Math.cos(a) * R * .6, y: p.gy + 1.2,
          z: p.z + Math.sin(a) * R * .6, w: R * 1.1, h: .7, rot: a, life: .2, color: c, a: guide });
      } else {
        arc(g, p, a, R, c, { flip: i % 2, y: 1, life: last ? .3 : .22, a: guide });
      }
      g.audio.play(last ? 'swing_heavy' : 'swing_' + kind, p, { rate: thrust ? 1.25 : 1 });
      if (last && kind === 'saber') {
        const [x, z] = spin(p.x, p.z, a, 2);
        dust(g, x, z, 7);
        g.fx.spawn({ type: T.CRACK, x, y: p.gy + .05, z, w: 3.6, life: .8, color: [.2, .12, .08], add: 0 });
      }
    }
    const swing = {cue:action.motion,started};
    g.cone(p.x, p.z, a, R, half, f => { const hit=g.hitFoe(f, { normal: i + 1, swing, mul: power * rip, type: kind, el: g.buffs.oil ? 'burn' : undefined, dir: a, kb, color: c, poise: power * 15 * rip, crit: rip > 1 ? .4 : 0 }); if(hit && last) { g.school.expose(f); const mark = STRIKE[kind]; if (!f.practice && mark && (mark !== 'bleed' || bleed)) brand(g, f, mark, false, true, kind); } if(hit && f.practice)g.guide.trainHit(false,false); });
    for (const s of g.shots) if (s.team !== 'p' && !s.big && Math.hypot(s.x - p.x, s.z - p.z) < R && Math.abs(angDiff(Math.atan2(s.z - p.z, s.x - p.x), a)) < half) { s.dead = true; g.audio.play('deflect', s); g.fx.spawn({ type: T.STAR, x: s.x, y: p.gy + Y, z: s.z, w: 1.2, life: .15, up: 1, color: COL.white }); }
  });
}
export { reso };

function drawDragon(fx, s, dir, wing) {
  const dx = Math.cos(dir), dz = Math.sin(dir);
  const k = (wing ? .74 : 1) * (.64 + .36 * clamp(s.t * 7, 0, 1));
  const x = s.x - dx * 2.1 * k, z = s.z - dz * 2.1 * k;
  const alpha = Math.min(1, (s.life - s.t) * 8);
  fx.put(T.DRAGON, x, s.wy + .12, z, 6.88 * k, 2.72 * k * (dx < 0 ? -1 : 1), {
    rot: scr(dx, dz), color: COL.gold, up: 1, a: .91 * alpha, add: .5, t: s.t, z: 1,
  });
  fx.put(T.SOFT, s.x, s.wy, s.z, 2.5 * k, 2.5 * k, { up: 1, color: [1, .7, .22], a: .25 * alpha });
}
