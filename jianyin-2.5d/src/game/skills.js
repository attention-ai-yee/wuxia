// 武学招式。每个函数即一门武学的全部表现与判定；共鸣（内功搭配）在招式里直接分支
import { T } from '../engine/fx.js';
import { COL, SKILLS, WEAPONS, reso } from '../data/arts.js';
import { Y, scr, toFoe, arc } from './combat.js';
import { angDiff, clamp } from '../engine/common.js';

const spin = (x, z, d, r) => [x + Math.cos(d) * r, z + Math.sin(d) * r];
const hand = p => [p.x + Math.cos(p.aim) * .9, p.z + Math.sin(p.aim) * .9];
function dust(g, x, z, n = 8, c = [.62, .54, .42], s = 3) { const y = g.view.ground(x, z); g.fx.burst(n, (i, r) => ({ type: T.SMOKE, x: x + (r() - .5) * .8, y: y + .3, z: z + (r() - .5) * .5, w: .7 + r() * .8, grow: 2, up: 1, life: .5 + r() * .4, color: c, a: .4, add: 0, v: [(r() - .5) * s * 2, r() * 1.4, (r() - .5) * s], drag: 3 })); }
export { dust };

export const CAST = {
  luohan(g, p, r) {
    const n = r ? 9 : 6, dir = p.aim; g.act({ dur: .16 * n / 1.35 + .28, super: true, flurry: .115 });
    for (let i = 0; i < n; i++) g.after(.06 + i * .115, () => {
      if (p.hp <= 0) return; const last = i === n - 1, a = p.aim, [x, z] = spin(p.x, p.z, a, 1.3 + Math.random() * .3); p.kx += Math.cos(a) * 3.4; p.kz += Math.sin(a) * 3.4;
      g.audio.play(last ? 'weight' : 'strike', last ? 1 : .5, last ? .8 : 1.3); g.fx.spawn({ type: last ? T.PALM : T.STAR, x, y: p.gy + 1 + Math.random() * .7, z, w: last ? 3 : 1.5, grow: last ? 1.5 : 1, life: last ? .4 : .14, up: 1, color: COL.gold, rot: last && p.face < 0 ? Math.PI : 0, zb: 3 }); g.fx.spawn({ type: T.BEAM, x: p.x + Math.cos(a) * 1.1, y: p.gy + 1.1 + Math.random() * .5, z: p.z + Math.sin(a) * 1.1, w: 2.2, h: .5, rot: a, life: .12, color: COL.gold });
      g.cone(p.x, p.z, a, last ? 3 : 2.3, last ? 1.2 : 1, f => g.hitFoe(f, { mul: g.sk('luohan') * (last ? (r ? 4 : 2.6) : 1), type: 'fist', dir: a, kb: last ? 11 : 1.2, color: COL.gold, poise: last ? 45 : 9 })); if (last) { g.fx.spawn({ type: T.CRACK, x, y: p.gy + .05, z, w: 4, life: .9, color: [.2, .13, .08], add: 0 }); dust(g, x, z, 8); g.flashLight(x, z, COL.gold, 1.5); }
    }); void dir;
  },
  jingang(g, p, r) {
    g.act({ dur: .52, wind: .2, super: true }); g.fx.spawn({ type: T.SOFT, x: 0, y: 0, z: 0, w: 1.6, life: .24, fade: 'in', up: 1, color: COL.gold, follow: p, ox: Math.cos(p.aim) * .5, oy: 1.6, oz: Math.sin(p.aim) * .3, zb: 3 }); g.audio.zap(220, 900, .2, .15);
    g.after(.2, () => {
      const a = p.aim, L = 12, [hx, hz] = hand(p), fire = r && p.inner === 'zixia', y = p.gy + Y, c = fire ? COL.fire : COL.gold; g.audio.zap(900, 90, .5, .4, 'sawtooth', .8); g.audio.play('weight', .8, 1.2); g.view.shake = .6; p.kx = -Math.cos(a) * 3; p.kz = -Math.sin(a) * 3;
      const mx = hx + Math.cos(a) * L / 2, mz = hz + Math.sin(a) * L / 2; g.fx.spawn({ type: T.BEAM, x: mx, y, z: mz, w: L, h: 1.9, rot: a, life: .34, color: c }); g.fx.spawn({ type: T.BEAM, x: mx, y: y + .02, z: mz, w: L, h: .7, rot: a, life: .42, color: [1, .95, .7] }); g.fx.spawn({ type: T.RING, x: hx, y, z: hz, w: .8, up: 1, grow: 3, life: .3, color: c });
      for (let i = 0; i < 5; i++) { const [x, z] = spin(hx, hz, a, 1 + i * 2.4); g.flashLight(x, z, c, 1.4, 4, .35); }
      const seen = new Set(); for (const f of [...g.foes]) { const dx = f.x - hx, dz = f.z - hz, l = dx * Math.cos(a) + dz * Math.sin(a), d = Math.abs(-dx * Math.sin(a) + dz * Math.cos(a)); if (!f.dead && l > -1 && l < L && d < .75 + f.rad) seen.add(f); }
      for (const f of seen) { f.sunder = 5; g.hitFoe(f, { mul: g.sk('jingang'), type: 'finger', dir: a, kb: 7, color: c, pierce: true, poise: 55, el: fire ? 'burn' : undefined, elx: fire ? 2 : 1 }); }
      if (r && !fire) for (let i = 1; i < 6; i++) g.after(.09 * i, () => { const [x, z] = spin(hx, hz, a, i * 2.2), gy = g.view.ground(x, z); g.fx.spawn({ type: T.LOTUS, x, y: gy + .08, z, w: 3.2, grow: 1.3, life: .4, color: COL.gold }); g.fx.spawn({ type: T.STAR, x, y: gy + 1, z, w: 2.4, life: .2, up: 1, color: COL.gold }); g.flashLight(x, z, COL.gold, 1.3); g.audio.play('chime', .3, 1.2 + i * .1); g.area(x, z, 1.8, f => g.hitFoe(f, { mul: g.sk('jingang') * .28, type: 'finger', dir: a, kb: 3, color: COL.gold })); });
      if (fire) for (let i = 0; i < 6; i++) { const [x, z] = spin(hx, hz, a, 1 + i * 1.8); fireZone(g, x, z, 1.1, 2.6, .16); }
    });
  },
  taiji(g, p, r) {
    const tj = r && p.inner === 'taijixin', R = tj ? 4.6 : 3.7, life = tj ? 5.6 : 4.2; g.act({ dur: .5, wind: .1, a0: -.6, a1: 7.4, super: true }); g.audio.play('circlecut', .9, .8); g.audio.zap(160, 320, .8, .2, 'sine', .5); g.buff('taiji', life, '太极剑圈');
    g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .2, z: p.z, w: 1, grow: R * 2, life: .5, color: COL.cyan });
    g.zone({ life, every: .34, follow: p, R, id: 'taiji',
      step(z, dt) { const rr = R * clamp(z.t * 4, 0, 1); for (const f of g.foes) { const d = Math.hypot(f.x - p.x, f.z - p.z); if (!f.dead && d < rr + 1.4 && !f.boss) { const a = Math.atan2(f.z - p.z, f.x - p.x); f.slow = .3; g.move(f, (-Math.cos(a) * .9 - Math.sin(a) * 1.3) * dt, (-Math.sin(a) * .9 + Math.cos(a) * 1.3) * dt); } }
        for (const s of g.shots) if (s.team !== 'p' && !s.big && Math.hypot(s.x - p.x, s.z - p.z) < rr) { if (tj) { s.team = 'p'; s.vx *= -1.3; s.vz *= -1.3; s.homing = 3; s.t = 0; s.color = COL.cyan; s.o = { mul: 1, type: 'sword', color: COL.cyan }; s.hit = new Set(); } else s.dead = true; g.fx.spawn({ type: T.RING, x: s.x, y: p.gy + Y, z: s.z, w: .4, grow: 3, up: 1, life: .25, color: COL.cyan }); g.audio.play('deflect', .35, 1.4); }
        if (r && p.inner === 'chunyang') p.qi = Math.min(g.stats.maxQi, p.qi + 7 * dt); },
      tick(z) { g.audio.play('slash', .22, 1.2); arc(g, p, z.t * 5.2, R * .95, COL.cyan, { life: .34, y: .7, a: .7 }); g.area(p.x, p.z, R, f => g.hitFoe(f, { mul: g.sk('taiji'), type: 'sword', kb: .6, dir: z.t * 5, color: COL.cyan, poise: 7, el: r && p.inner === 'jiuyin' ? 'chill' : undefined })); },
      draw(z, fx) { const k = clamp(z.t * 4, 0, 1) * clamp((life - z.t) * 3, 0, 1); fx.put(T.YINYANG, p.x, p.gy + .07, p.z, R * 2.2 * k, R * 2.2 * k, { color: COL.cyan, a: .62 * k, add: .1 }); for (let i = 0; i < 4; i++) { const a = z.t * 2.6 + i * Math.PI / 2, x = p.x + Math.cos(a) * R * .86, zz = p.z + Math.sin(a) * R * .86; fx.put(T.SWORD, x, p.gy + 1, zz, 1.5, .42, { up: 1, rot: scr(-Math.sin(a), Math.cos(a)), color: COL.cyan, a: .85 * k }); } g.view.lamp(p.x, p.z, R * 1.5, COL.cyan, .5 * k); },
    });
  },
  liumai(g, p, r) {
    const bei = r && p.inner === 'beiming', n = bei ? 12 : 6, gap = bei ? .055 : .085; g.act({ dur: .2 + n * gap, wind: .06, walk: .5 });
    const cs = [[.55, .92, 1], [.7, 1, .75], [1, .85, .5], [.8, .68, 1], [1, .66, .62], [.95, .97, 1]];
    for (let i = 0; i < n; i++) g.after(.08 + i * gap, () => { const [x, z] = hand(p), a = p.aim + (i % 2 ? 1 : -1) * (.12 + (i >> 1) * .13), c = cs[i % 6]; g.audio.zap(700 + i * 90, 260, .16, .16, 'triangle', .6); g.fx.spawn({ type: T.STAR, x, y: p.gy + 1.3, z, w: 1.1, life: .12, up: 1, color: c });
      g.shoot({ team: 'p', x, z, vx: Math.cos(a) * 19, vz: Math.sin(a) * 19, homing: 5.5, life: 1.1, color: c, lamp: 2.6, o: { mul: g.sk('liumai'), type: 'finger', color: c, kb: 2, elx: r && p.inner === 'jiuyin' ? 2 : 1 }, onHit() { if (bei) p.qi = Math.min(g.stats.maxQi, p.qi + 2.2); },
        draw(s, fx) { const d = Math.atan2(s.vz, s.vx); fx.put(T.BEAM, s.x - Math.cos(d) * .9, s.wy, s.z - Math.sin(d) * .9, 2.8, .62, { rot: d, color: c }); fx.put(T.SOFT, s.x, s.wy, s.z, .8, .8, { up: 1, color: c }); } }); });
  },
  huayu(g, p, r) {
    const n = r ? 20 : 12; g.act({ dur: .4, wind: .1, super: false }); g.after(.12, () => { g.audio.play('backcut', .6, 1.6); const [x, z] = hand(p); for (let i = 0; i < n; i++) { const a = p.aim + (i / (n - 1) - .5) * (r ? 1.7 : 1.2), sp = 17 + Math.random() * 5, c = r ? COL.ice : [.8, .95, .55]; g.shoot({ team: 'p', x, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, life: .55, r: .3, color: c, o: { mul: g.sk('huayu'), type: 'hidden', color: c, kb: 1, el: r ? 'chill' : 'poison', elx: r ? 2 : 1 }, draw(s, fx) { const d = Math.atan2(s.vz, s.vx); fx.put(T.SPARK, s.x, s.wy, s.z, 1.1, .12, { rot: d, color: c }); } }); } });
  },
  yiyang(g, p, r) {
    g.act({ dur: .4, wind: .12 }); const t = toFoe(g, p.x, p.z, 11, p.aim, .9); g.after(.14, () => { const [x, z] = hand(p), a = t ? Math.atan2(t.z - z, t.x - x) : p.aim, L = t ? Math.hypot(t.x - x, t.z - z) : 8, c = SKILLS.yiyang.color; g.audio.zap(1200, 500, .3, .22, 'sine', .3); g.fx.spawn({ type: T.BEAM, x: x + Math.cos(a) * L / 2, y: p.gy + 1.4, z: z + Math.sin(a) * L / 2, w: L, h: .45, rot: a, life: .3, color: c }); g.heal(g.stats.maxHp * .06 * (1 + .12 * (p.skills.yiyang - 1)) * (r ? 2 : 1)); g.fx.spawn({ type: T.LOTUS, x: p.x, y: p.gy + .08, z: p.z, w: 2.4, life: .7, color: c, follow: p, oy: .08 });
      if (t && !t.dead) { g.hitFoe(t, { mul: g.sk('yiyang'), type: 'finger', dir: a, kb: 0, stun: r ? 3 : 2, color: c, pierce: true, poise: 40 }); g.fx.spawn({ type: T.LOTUS, x: t.x, y: t.gy + 2.5, z: t.z, w: 1.3, life: 1.8, color: c, fade: 'in' }); } });
  },
  lingbo(g, p, r) {
    g.buff('lingbo', 5, '凌波微步'); g.audio.play('dash', .9, 1.3); g.audio.zap(300, 700, .5, .14, 'sine', .7); g.zone({ life: 5, every: .07, follow: p, tick(z) { p.ghosts.push({ x: p.x, z: p.z, air: p.air || 0, face: p.face, pose: p.pose, dir: p.dir, dist: p.dist, t: 0, tint: [.45, .95, .8, 0] }); if (p.pose !== 'idle') g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .05, z: p.z, w: .5, grow: 3, life: .5, color: COL.jade, a: .4 }); const now = z.t; g.area(p.x, p.z, 1, f => { if ((f.lingT || -9) + .8 < now || (f.lingT || 0) > now) { f.lingT = now; g.hitFoe(f, { mul: .55, type: 'move', kb: 2, dir: p.aim, color: COL.jade }); if (r) { p.qi = Math.min(g.stats.maxQi, p.qi + 5); g.heal(4, true); } } }); } });
  },
  podao(g, p, r) {
    const tg = g.aimPoint(6.5), dx = tg.x - p.x, dz = tg.z - p.z; g.act({ dur: .78, wind: .4, a0: -.9, a1: 2.1, super: true, leap: { dx, dz, t: .42, h: 2.6 }, inv: .4 }); g.audio.play('dash', .8, .8);
    g.after(.42, () => { const [x, z] = spin(p.x, p.z, p.aim, 1.2), gy = p.gy; g.audio.play('heavycut', 1, .8); g.audio.play('weight', 1, .7); g.view.shake = 1; g.freeze = .08; g.fx.spawn({ type: T.CRACK, x, y: gy + .06, z, w: 8, life: 1.6, color: [1, .5, .2] }); g.fx.spawn({ type: T.RING, x, y: gy + .15, z, w: 1.5, grow: 5, life: .4, color: COL.fire }); arc(g, p, p.aim, 3.4, COL.fire, { life: .3 }); dust(g, x, z, 14); g.flashLight(x, z, COL.fire, 2, 7); g.area(x, z, 3.5, f => g.hitFoe(f, { mul: g.sk('podao'), type: 'saber', dir: Math.atan2(f.z - z, f.x - x), kb: 10, color: COL.fire, poise: 60, pierce: true })); if (r) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; fireZone(g, x + Math.cos(a) * 2, z + Math.sin(a) * 1.6, 1.4, 4, .22); } });
  },
  xuefeng(g, p, r) {
    const life = r ? 2.6 : 1.7; g.act({ dur: life, spin: true, super: true, walk: .95 }); g.zone({ life, every: .17, follow: p, tick(z) { g.audio.play('slash', .45, .9); arc(g, p, z.t * 17, 3, [1, .22, .16], { life: .22, y: .8 + Math.random() * .5 }); g.area(p.x, p.z, 2.9, f => { const d = g.hitFoe(f, { mul: g.sk('xuefeng'), type: 'saber', dir: Math.atan2(f.z - p.z, f.x - p.x), kb: 1.6, color: COL.red, poise: 9 }); if (d) g.heal(d * (r ? .16 : .08), true); }); g.view.lamp(p.x, p.z, 5, COL.red, .8); } });
  },
  xianglong(g, p, r) {
    g.act({ dur: .62, wind: .26, super: true }); g.audio.zap(90, 260, .4, .35, 'sawtooth', .9); g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .1, z: p.z, w: 4, grow: .3, life: .26, color: COL.gold });
    g.after(.27, () => { const [x, z] = hand(p); g.view.shake = .9; g.audio.play('weight', 1, .6); g.audio.zap(400, 60, .8, .5, 'sawtooth', 1); p.kx = -Math.cos(p.aim) * 4; p.kz = -Math.sin(p.aim) * 4; g.fx.spawn({ type: T.PALM, x, y: p.gy + 1.4, z, w: 2.2, grow: 1.6, life: .26, up: 1, rot: p.face < 0 ? Math.PI : 0, color: COL.gold }); for (const da of r ? [-.38, 0, .38] : [0]) { const a = p.aim + da, k = da ? .5 : 1;
      g.shoot({ team: 'p', x, z, vx: Math.cos(a) * 14, vz: Math.sin(a) * 14, life: 1, r: 1.25 * (da ? .8 : 1), pierce: true, ghost: true, color: COL.gold, lamp: 6, o: { mul: g.sk('xianglong') * k, type: 'fist', color: COL.gold, kb: 13, poise: 60 * k, pierce: true }, draw(s, fx, dt) { const s2 = da ? .75 : 1; fx.put(T.DRAGON, s.x - Math.cos(a) * 1.8, s.wy + .2, s.z - Math.sin(a) * 1.8, 7 * s2, 2.7 * s2 * (Math.cos(a) < 0 ? -1 : 1), { rot: a, color: COL.gold }); fx.put(T.SOFT, s.x, s.wy, s.z, 2.4 * s2, 2.4 * s2, { up: 1, color: [1, .8, .4], a: .7 }); s.d = (s.d || 0) + dt; if (s.d > .06) { s.d = 0; g.fx.spawn({ type: T.CRACK, x: s.x, y: s.gy + .05, z: s.z, w: 2.4, life: .8, color: [1, .6, .2], a: .7 }); } } }); } });
  },
  jinzhong(g, p, r) {
    g.act({ dur: .35, wind: .3 }); p.shield = g.stats.maxHp * (.32 + .06 * (p.skills.jinzhong - 1)) * (r ? 1.6 : 1); p.shieldT = 8; g.buff('jinzhong', 8, '金钟罩'); g.audio.play('chime', 1, .55); g.fx.spawn({ type: T.LOTUS, x: p.x, y: p.gy + .08, z: p.z, w: 4, life: .8, color: COL.gold }); g.flashLight(p.x, p.z, COL.gold, 1.5, 6, .5);
  },
  dugu(g, p, r) {
    const n = 5 + (r && p.inner === 'taijixin' ? 3 : 0); g.act({ dur: .14 * n + .3, super: true, hide: true, inv: .14 * n + .2 }); let last = null; g.audio.play('draw', .9, 1.2);
    for (let i = 0; i < n; i++) g.after(.05 + i * .14, () => { const cand = g.foes.filter(f => !f.dead && !f.hidden && Math.hypot(f.x - p.x, f.z - p.z) < 9.5).sort((a, b) => (a === last) - (b === last) || Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); const f = cand[0], ox = p.x, oz = p.z; let a = p.aim; if (f) { last = f; a = Math.atan2(f.z - p.z, f.x - p.x); }
      const L = f ? Math.hypot(f.x - p.x, f.z - p.z) + 1.5 : 3; g.dashTo(p.x + Math.cos(a) * L, p.z + Math.sin(a) * L); p.aim = a; p.face = Math.cos(a) >= 0 ? 1 : -1; const l2 = Math.hypot(p.x - ox, p.z - oz), y = p.gy + 1.1; g.fx.spawn({ type: T.BEAM, x: (ox + p.x) / 2, y, z: (oz + p.z) / 2, w: l2 + 1.5, h: .8, rot: a, life: .3, color: [.86, .93, 1] }); g.audio.play('backcut', .7, 1.3); if (f) { arc(g, f, a + (i % 2 ? 1 : -1), 2.4, [.9, .95, 1], { flip: i % 2, life: .2 }); g.hitFoe(f, { mul: g.sk('dugu') * (i === n - 1 ? 2 : 1), type: 'sword', dir: a, kb: i === n - 1 ? 8 : .5, color: COL.white, poise: 20, crit: .15 }); if (r && p.inner === 'zixia') fireZone(g, f.x, f.z, 1.4, 3, .2); } });
  },
};
export function fireZone(g, x, z, R, life, mul) { const y = g.view.ground(x, z); g.zone({ x, z, life, every: .5, tick() { g.area(x, z, R, f => g.hitFoe(f, { mul, type: 'dot', el: null, tc: '#ff9b52' })); }, draw(q, fx) { const k = clamp(q.t * 5, 0, 1) * clamp((life - q.t) * 2, 0, 1); fx.put(T.SOFT, x, y + .06, z, R * 2.6, R * 2.2, { color: COL.fire, a: .45 * k }); for (let i = 0; i < 3; i++) fx.put(T.FLAME, x + (i - 1) * R * .6, y + .55, z + (i % 2) * .4 - .1, 1.2 * k, 1.6 * k, { up: 1, color: COL.fire, seed: i * 3 + x }); g.view.lamp(x, z, R * 2.6, COL.fire, .5 * k); } }); }

/** 绝技：随所持兵器而变 */
export const ULT = {
  fist: { name: '万佛朝宗', run(g, p) { g.act({ dur: 1.5, wind: .5, super: true, inv: 1.5 }); g.zone({ life: 1.5, every: .16, tick(z) { if (z.t < .35) return; for (let i = 0; i < 2; i++) { const t = g.foes.filter(f => !f.dead && Math.hypot(f.x - p.x, f.z - p.z) < 10), f = t[(Math.random() * t.length) | 0], x = f ? f.x + (Math.random() - .5) : p.x + (Math.random() - .5) * 10, zz = f ? f.z + (Math.random() - .5) : p.z + (Math.random() - .5) * 7, y = g.view.ground(x, zz); g.fx.spawn({ type: T.PALM, x, y: y + 4.6, z: zz, w: 3.6, up: 1, rot: -Math.PI / 2, life: .22, color: COL.gold, v: [0, -17, 0] }); g.after(.2, () => { g.view.shake = .7; g.audio.play('weight', .8, .8 + Math.random() * .3); g.fx.spawn({ type: T.CRACK, x, y: y + .05, z: zz, w: 4.4, life: 1, color: COL.gold }); g.flashLight(x, zz, COL.gold, 1.6); g.area(x, zz, 2.1, q => g.hitFoe(q, { mul: 1.7, type: 'fist', ult: 1, dir: Math.random() * 6, kb: 4, color: COL.gold, poise: 30 })); }); } }, draw(z, fx) { fx.put(T.LOTUS, p.x, p.gy + .08, p.z, 9, 9, { color: COL.gold, a: .6, t: z.t % 1 }); fx.put(T.SHELL, p.x, p.gy + 1.4, p.z, 3.6, 3.6, { up: 1, color: COL.gold, a: .8 }); g.view.lamp(p.x, p.z, 9, COL.gold, 1.2); } }); } },
  sword: { name: '万剑归宗', run(g, p) { g.act({ dur: 1.7, wind: 1.2, a0: 0, a1: 1.6, super: true, inv: 1.7 }); const N = 26; g.audio.play('draw', 1, .8); for (let i = 0; i < N; i++) { const a = i / N * 6.28 * 2, R = 1.6 + (i % 3) * .7; g.zone({ life: .7 + i * .03, every: 9, draw(z, fx) { const k = clamp(z.t * 3, 0, 1); fx.put(T.SWORD, p.x + Math.cos(a + z.t * 3) * R, p.gy + 1.4 + k * 1.8 + (i % 4) * .3, p.z + Math.sin(a + z.t * 3) * R, 1.7, .46, { up: 1, rot: 1.57, color: [.75, .93, 1], a: k }); }, onEnd(z) { const x = p.x + Math.cos(a + z.t * 3) * R, zz = p.z + Math.sin(a + z.t * 3) * R, d = p.aim + (Math.random() - .5) * .9; g.audio.play('slash', .4, 1.4); g.shoot({ team: 'p', x, z: zz, vx: Math.cos(d) * 23, vz: Math.sin(d) * 23, homing: 7, life: 1, pierce: true, ghost: true, color: COL.cyan, lamp: 2.4, o: { mul: .95, type: 'sword', ult: 1, color: COL.cyan, kb: 2.5, poise: 12 }, draw(s, fx) { const q = Math.atan2(s.vz, s.vx); fx.put(T.SWORD, s.x, s.wy, s.z, 1.9, .5, { up: 1, rot: scr(Math.cos(q), Math.sin(q)), color: [.75, .93, 1] }); fx.put(T.BEAM, s.x - Math.cos(q), s.wy, s.z - Math.sin(q), 2.6, .4, { rot: q, color: COL.cyan, a: .6 }); } }); } }); } } },
  saber: { name: '断江一刀', run(g, p) { g.act({ dur: 1.15, wind: .7, a0: -1.3, a1: 2, super: true, inv: 1.15 }); g.audio.zap(60, 300, .7, .4, 'sawtooth', 1); g.after(.72, () => { const a = p.aim; g.view.shake = 1.3; g.freeze = .12; g.audio.play('heavycut', 1, .6); g.audio.play('weight', 1, .5); for (let i = 0; i < 8; i++) g.after(i * .045, () => { const [x, z] = spin(p.x, p.z, a, 1.6 + i * 1.7), y = g.view.ground(x, z); g.fx.spawn({ type: T.CRACK, x, y: y + .05, z, w: 5.4, life: 1.8, color: [1, .35, .18] }); g.fx.spawn({ type: T.FLAME, x, y: y + 1.4, z, w: 2.6, h: 4.2, life: .5, up: 1, color: [1, .4, .2] }); g.flashLight(x, z, COL.red, 1.8, 6, .5); g.area(x, z, 2.3, f => g.hitFoe(f, { mul: 2.1, type: 'saber', ult: 1, dir: a, kb: 9, color: COL.red, poise: 40, pierce: true })); }); arc(g, p, a, 5, [1, .5, .3], { life: .45 }); }); } },
};

/** 普攻：每类兵器一套连段 [倍率, 半径, 半角, 击退, 时长, 起手, 起角, 收角] */
const NORMAL = {
  fist: { reset: .7, steps: [[.62, 2.1, 1, 2, .26, .07], [.62, 2.1, 1, 2, .26, .07], [.72, 2.2, 1.1, 2.4, .28, .08], [1.35, 2.6, 1.2, 8, .42, .14]] },
  sword: { reset: .8, steps: [[.78, 2.8, 1.25, 2, .3, .08, -.4, 2.2], [.78, 2.8, 1.25, 2, .3, .08, 2.4, .1], [.88, 3, 1.4, 2.6, .32, .09, -.7, 2.4], [1.5, 3.7, .75, 6, .44, .15, .9, 1.57]] },
  saber: { reset: .9, steps: [[1.15, 2.9, 1.4, 3, .4, .13, -.8, 2.3], [1.15, 2.9, 1.4, 3, .4, .12, 2.6, -.1], [2.1, 3.3, 1.7, 8, .58, .22, -1.3, 2.4]] },
};
export function normalAttack(g, p) {
  const kind = WEAPONS[p.armed ? p.weapon : 'fist'].kind, N = NORMAL[kind]; if (p.comboGap > N.reset) p.step = 0; const i = p.step % N.steps.length, [mul, R, half, kb, dur, wind, a0, a1] = N.steps[i], last = i === N.steps.length - 1; p.step++; p.comboGap = 0;
  const near = toFoe(g, p.x, p.z, R + 2.6, p.aim, .8); if (near) p.aim = Math.atan2(near.z - p.z, near.x - p.x); const a = p.aim, gap = near ? Math.hypot(near.x - p.x, near.z - p.z) : 2.4;
  const lunge = near ? clamp((gap - 1.3) * 9, 0, 13) : 4.5; p.kx = Math.cos(a) * lunge; p.kz = Math.sin(a) * lunge; g.act({ dur, wind, a0, a1, normal: true });
  const rip = p.riposte > 0 ? 1.8 : 1; if (rip > 1) p.riposte = 0;
  g.after(wind, () => {
    const inn = g.innerColor(), c = kind === 'fist' ? COL.gold : p.inner === 'chunyang' ? [.9, .95, 1] : inn;
    if (kind === 'fist') { const [x, z] = spin(p.x, p.z, a, 1.35); g.fx.spawn({ type: last ? T.PALM : T.STAR, x, y: p.gy + 1.45, z, w: last ? 2.5 : 1.3, life: last ? .28 : .14, up: 1, color: c, rot: last && p.face < 0 ? Math.PI : 0, zb: 3 }); g.audio.play('dash', .25, 1.7); }
    else { arc(g, p, a, R, c, { flip: i % 2, y: last && kind === 'sword' ? 1.2 : 1, life: last ? .3 : .22 }); g.audio.play(kind === 'saber' ? 'heavycut' : last ? 'circlecut' : i % 2 ? 'backcut' : 'slash', .55, 1.05); if (last && kind === 'sword') g.fx.spawn({ type: T.BEAM, x: p.x + Math.cos(a) * 2.4, y: p.gy + 1.2, z: p.z + Math.sin(a) * 2.4, w: 4.4, h: .7, rot: a, life: .2, color: c }); if (last && kind === 'saber') { const [x, z] = spin(p.x, p.z, a, 2); dust(g, x, z, 7); g.fx.spawn({ type: T.CRACK, x, y: p.gy + .05, z, w: 3.6, life: .8, color: [.2, .12, .08], add: 0 }); } }
    g.cone(p.x, p.z, a, R, half, f => g.hitFoe(f, { mul: mul * rip, type: kind, dir: a, kb, color: c, poise: mul * 15 * rip, crit: rip > 1 ? .4 : 0 }));
    for (const s of g.shots) if (s.team !== 'p' && !s.big && Math.hypot(s.x - p.x, s.z - p.z) < R && Math.abs(angDiff(Math.atan2(s.z - p.z, s.x - p.x), a)) < half) { s.dead = true; g.audio.play('deflect', .5, 1.3); g.fx.spawn({ type: T.STAR, x: s.x, y: p.gy + Y, z: s.z, w: 1.2, life: .15, up: 1, color: COL.white }); }
  });
}
export { reso };
