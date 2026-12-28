// 后添的五门武学：借力奉还、伤己破护、布刺断冲、吼断起手、先种后发
import { T } from '../engine/fx.js';
import { COL } from '../data/arts.js';
import { NEW_ARTS as N } from '../data/newarts.js';
import { clamp } from '../engine/common.js';
import { isAutoAim, pickAutoTarget, pickMeleeTarget, resolvePointAim } from './aim.js';
import { AIM } from '../data/rules.js';
import { brand } from './combos.js';
import { checkPressure } from './pressure.js';
import { crackle, gather, slam, stroke } from './flair.js';
import { strikeCue } from './heroMotion.js';
import { arc } from './combat.js';

const STAR = [.66, .72, 1], WOUND = [1, .3, .24], THORN = [.72, .8, .84], ROAR = [1, .78, .4], BONE = [.45, .92, .86];
const alive = f => !f.dead && !f.hidden && !f.friendly;
const open = f => f.mark?.t > 0 && !f.mark.spent;

/** 近战起手：够得着就转向他 */
function face(g, p, reach) {
  const t = pickMeleeTarget(g, reach, { combo: true });
  if (t) {
    p.comboFoe = t;
    p.aim = Math.atan2(t.z - p.z, t.x - p.x);
  } else if (isAutoAim(g)) {
    const far = pickAutoTarget(g, AIM.autoRange);
    if (far) p.aim = Math.atan2(far.z - p.z, far.x - p.x);
  }
  return t;
}

/** 中断一招，返回他是否真的正在起手 */
function breakWind(g, f, poise) {
  const a = f.act;
  if (!a || a.t >= a.wind) return false;
  f.act = null;
  f.rest = Math.max(f.rest || 0, .9);
  f.hurt = Math.max(f.hurt || 0, .35);
  checkPressure(g, f, a);
  f.poiseV = Math.max(1, f.poiseV - poise);
  g.text(f.x, f.gy + 3.3, f.z, '断招', { c: '#ffd9a0' });
  return true;
}

export const NEW_CAST = {
  douzhuan(g, p, r) {
    const q = N.turn, wide = !!r && p.inner === 'taijixin';
    const hold = wide ? q.school.hold : q.hold;
    g.act({ dur: hold, wind: .05, turn: true, aimLock: true, super: true });
    p.act.returned = 0;
    p.act.back = { src: g.src, mul: g.sk('douzhuan') * (wide ? q.school.mul : 1), drain: !!r && p.inner === 'beiming' };
    const act = p.act;
    g.audio.play('taiji', p, { v: -4 });
    g.fx.spawn({ type: T.SHOCK, x: p.x, y: p.gy + .1, z: p.z, w: 1.2, grow: 2.6, life: .4, color: STAR });
    g.zone({ life: hold, every: 9, follow: p, id: 'turn', draw(z, fx) {
      if (p.act !== act) return;
      const k = clamp(z.t * 8, 0, 1) * clamp((hold - z.t) * 6, 0, 1);
      fx.put(T.YINYANG, p.x, p.gy + .07, p.z, 3 * k, 3 * k, { color: STAR, a: .6 * k, add: .1 });
      for (let i = 0; i < 5; i++) {
        const a = z.t * 7 + i * 1.257;
        fx.put(T.STAR, p.x + Math.cos(a) * 1.15, p.gy + 1.15 + Math.sin(a * 2) * .25, p.z + Math.sin(a) * .8, .6, .6, { up: 1, color: STAR, a: k });
      }
    } });
  },

  qishang(g, p, r) {
    const q = N.seven, t = face(g, p, 3.4);
    const low = 1 - p.hp / g.stats.maxHp;
    const loss = Math.min(p.hp - 1, p.hp * (r && p.inner === 'yijin' ? q.thrifty : q.self));
    if (loss > 0) {
      p.hp -= loss;
      g.text(p.x, p.gy + 2.5, p.z, '自损 ' + Math.max(1, Math.round(loss)), { c: '#ffaaa6' });
    }
    const mul = g.sk('qishang') * (1 + q.rage * clamp(low, 0, 1));
    g.act({ dur: .62, wind: .2, super: true, aimLock: true, track: t, trackRange: 5 });
    gather(g, p, WOUND, 12, .2);
    const strike = strikeCue(p.act, 3);
    [.24, .24, .52].forEach((part, i) => g.after(.2 + i * q.gap, () => {
      if (p.hp <= 0) return;
      strike(i < 2);
      const last = i === 2, a = p.aim, x = p.x + Math.cos(a) * 1.35, z = p.z + Math.sin(a) * 1.35;
      p.kx += Math.cos(a) * 2.6;
      p.kz += Math.sin(a) * 2.6;
      g.audio.play(last ? 'palm' : 'swing_fist', p, { v: last ? 0 : -1 });
      stroke(g, p, a, last ? 3.4 : 2.2, last ? 1.4 : .7, WOUND, { life: last ? .34 : .18, flip: i % 2, seed: i });
      crackle(g, x, p.gy + 1.3, z, last ? 2.6 : 1.4, WOUND, .16);
      if (last) slam(g, x, z, WOUND, .9);
      g.cone(p.x, p.z, a, last ? 3.1 : 2.7, 1, f => g.hitFoe(f, {
        mul: mul * part, type: 'fist', dir: a, kb: last ? 8 : .8, color: WOUND,
        poise: last ? q.poise * 1.6 : q.poise * .6, pierce: true, through: true,
        leech: r && p.inner === 'beiming' ? q.leech : 0,
      }));
    }));
  },

  jili(g, p, r) {
    const q = N.thorn, fire = !!r && p.inner === 'zixia', cold = !!r && p.inner === 'jiuyin';
    const at = resolvePointAim(g, q.far);
    if (at.target) p.aim = at.angle;
    const d = at.target ? Math.min(q.far, Math.hypot(at.x - p.x, at.z - p.z)) : q.ahead;
    let x = p.x + Math.cos(p.aim) * d, z = p.z + Math.sin(p.aim) * d;
    if (!g.walkable(x, z)) { x = p.x; z = p.z; }
    g.act({ dur: .36, wind: .1, aimLock: true, walk: .5 });
    g.audio.play('throw', p);
    g.after(.18, () => {
      const old = g.zones.filter(o => o.id === 'thorn' && !o.dead);
      while (old.length >= q.max) old.shift().dead = true;
      const y = g.view.ground(x, z) + .07, seen = new Map();
      g.audio.play('pebble', { x, z });
      g.fx.spawn({ type: T.RING, x, y, z, w: .6, grow: q.r * 1.8, life: .3, color: THORN });
      g.zone({ x, z, id: 'thorn', life: q.life, every: 9,
        step(zone) {
          for (const f of [...g.foes]) {
            if (!alive(f) || (f.air || 0) > .6 || Math.hypot(f.x - x, f.z - z) > q.r + f.rad) continue;
            f.slow = Math.max(f.slow || 0, q.slow);
            const a = f.act;
            if (a?.m.t === 'charge' && a.t >= a.wind && !a.tripped) {
              a.tripped = true;
              // 不必真的停在原地。冲到刺上就收不住脚，招式到此为止。
              checkPressure(g, f, a);
              f.act = null;
              f.rest = Math.max(f.rest || 0, 1.1);
              f.hurt = Math.max(f.hurt || 0, .5);
              f.poiseV = Math.max(1, f.poiseV - q.trip);
              g.text(f.x, f.gy + 3.3, f.z, '绊住', { c: '#dfe8ea' });
            }
            if (zone.t < (seen.get(f) ?? 0)) continue;
            const first = !seen.has(f);
            seen.set(f, zone.t + q.every);
            g.hitFoe(f, { mul: g.sk('jili') * (first ? 1 : .4), type: 'hidden', kb: 0, poise: first ? 12 : 0,
              color: THORN, el: !first ? null : fire ? 'burn' : cold ? 'chill' : null, elx: cold ? q.chill : 1 });
          }
        },
        draw(zone, fx) {
          const k = clamp(zone.t * 6, 0, 1) * clamp((q.life - zone.t) * 2, 0, 1);
          fx.put(T.RING, x, y, z, q.r * 2, q.r * 2, { color: fire ? COL.fire : THORN, a: .32 * k, t: .5 });
          for (let i = 0; i < 9; i++) {
            const a = i * 2.4, d2 = q.r * .92 * Math.sqrt((i + .5) / 9);
            fx.put(T.STAR, x + Math.cos(a) * d2, y + .12, z + Math.sin(a) * d2, .42, .42, { up: 1, color: fire ? COL.fire : THORN, a: .9 * k });
          }
        } });
    });
  },

  shihou(g, p, r) {
    const q = N.roar, loud = !!r && p.inner === 'chunyang', R = q.r * (loud ? q.loud : 1);
    g.act({ dur: .55, wind: .16, super: true, aimLock: true });
    gather(g, p, ROAR, 12, .16);
    g.after(.16, () => {
      if (p.hp <= 0) return;
      g.audio.play('rage', p, { rate: .82 });
      for (let i = 0; i < 3; i++) g.after(i * .06, () => g.fx.spawn({ type: T.WAKE, x: p.x, y: p.gy + .2 + i * .4, z: p.z, w: 1.4, grow: R * (1 - i * .15), life: .4, color: ROAR, a: .8 }));
      let hit = 0;
      for (const s of g.shots) {
        if (s.dead || s.team === 'p' || s.big || Math.hypot(s.x - p.x, s.z - p.z) > R) continue;
        s.dead = true;
        g.fx.spawn({ type: T.RING, x: s.x, y: s.wy ?? p.gy + 1.1, z: s.z, w: .4, grow: 2, up: 1, life: .2, color: ROAR });
      }
      g.area(p.x, p.z, R, f => {
        const broke = breakWind(g, f, f.boss ? q.poise : 12);
        const mul = g.sk('shihou') * (broke || !f.boss ? 1 : q.weak);
        if (!g.hitFoe(f, { mul, type: 'fist', dir: Math.atan2(f.z - p.z, f.x - p.x), kb: 3, poise: broke ? 20 : 6, color: ROAR, el: null })) return;
        if (r && p.inner === 'yijin') f.sunder = Math.max(f.sunder || 0, q.sunder);
        if (!f.boss) f.stun = Math.max(f.stun || 0, q.stun);
        // 吼断了首领才算点中要穴。赶早赶晚都只震一震
        if (broke || !f.boss) brand(g, f, 'seal', false, false, 'shihou');
        if (broke) hit++;
      });
      if (loud && hit) p.qi = Math.min(g.stats.maxQi, p.qi + q.qi);
    });
  },

  huagu(g, p, r) {
    const q = N.palm, t = face(g, p, 3.4), cold = !!r && p.inner === 'jiuyin';
    g.act({ dur: .46, wind: .12, aimLock: true, track: t, trackRange: 5 });
    const strike = strikeCue(p.act, 3);
    g.after(.13, () => {
      strike();
      const a = p.aim, x = p.x + Math.cos(a) * 1.3, z = p.z + Math.sin(a) * 1.3;
      g.audio.play('palm', p, { v: -4, rate: 1.15 });
      g.fx.spawn({ type: T.PALM, x, y: p.gy + 1.35, z, w: 1.8, grow: .8, life: .3, up: 1, color: BONE, rot: p.face < 0 ? Math.PI : 0, zb: 3 });
      let n = 0;
      g.cone(p.x, p.z, a, 2.9, .9, f => {
        if (n++) return;
        if (!g.hitFoe(f, { mul: g.sk('huagu'), type: 'fist', dir: a, kb: .5, poise: 14, color: BONE, pierce: true })) return;
        f.palm = { sum: g.stats.atk * q.base * g.sk('huagu'), t: q.life, cold, warm: !!r && p.inner === 'chunyang', max: g.stats.atk * q.cap };
        g.text(f.x, f.gy + 2.9, f.z, '种劲', { c: '#9ff0e2' });
      });
    });
  },
};

/** 掌劲在身：这几息里打得越多，发作越重 */
export function storePalm(f, loss, o) {
  if (!f.palm || o.echo || o.payoff || o.type === 'dot') return;
  f.palm.sum = Math.min(f.palm.max, f.palm.sum + loss * N.palm.share);
}

export function stepPalms(g, dt) {
  for (const f of g.foes) {
    const m = f.palm;
    if (!m) continue;
    if (f.dead) { f.palm = null; continue; }
    if ((m.t -= dt) > 0) {
      if (!f.hidden) g.fx.put(T.PALM, f.x, f.gy + 1.35, f.z, .9 + .2 * Math.sin(m.t * 9), .9, { up: 1, color: BONE, a: .5 + .4 * (1 - m.t / N.palm.life), zb: 4 });
      continue;
    }
    f.palm = null;
    g.audio.play('burst', f, { v: -3 });
    slam(g, f.x, f.z, BONE, .8);
    crackle(g, f.x, f.gy + 1.2, f.z, 2.4, BONE, .2);
    const src = g.src;
    g.src = null;
    if (g.hitFoe(f, { mul: m.sum / g.stats.atk, type: 'fist', through: true, payoff: true, echo: true, pierce: true, poise: 24, color: BONE, el: m.cold ? 'chill' : null, elx: N.palm.chill }))
      g.text(f.x, f.gy + 3.2, f.z, '发劲', { c: '#9ff0e2', big: true });
    if (m.warm) g.heal(g.stats.maxHp * N.palm.mend, true);
    g.src = src;
  }
}

/** 斗转星移的架势里挨到一下。化得开返回真 */
export function turnAside(g, p, from, o, dir) {
  const a = p.act;
  if (!a?.turn || o.unblock || !from) return false;
  const q = N.turn, source = from.sender || from, move = from.sender ? from.attack : source.act, n = a.returned++;
  checkPressure(g, source, move);
  p.inv = Math.max(p.inv, .12);
  g.audio.play('deflect', p);
  g.view.shake = Math.max(g.view.shake, .35);
  g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + 1.3, z: p.z, w: .8, grow: 3, up: 1, life: .26, color: STAR, zb: 4 });
  if (a.back.drain) p.qi = Math.min(g.stats.maxQi, p.qi + q.drain);
  if (!n) g.text(p.x, p.gy + 2.9, p.z, '奉还', { c: '#c4ccff', big: true });
  if (o.shot && from.vx !== undefined) return 'shot';
  if (!source.poise || source.dead || source.hidden) return true;
  const src = g.src, d = dir + Math.PI;
  g.src = a.back.src;
  g.fx.spawn({ type: T.BEAM, x: (p.x + source.x) / 2, y: p.gy + 1.2, z: (p.z + source.z) / 2, w: Math.hypot(source.x - p.x, source.z - p.z) + .8, h: .5, rot: d, life: .22, color: STAR });
  arc(g, p, d, 2.4, STAR, { life: .24 });
  if (g.hitFoe(source, { mul: a.back.mul * (n ? q.next : q.first), type: 'guard', dir: d, kb: 5, poise: n ? q.poise * .4 : q.poise, color: STAR, pierce: true, el: null }) && !open(source))
    brand(g, source, 'off', false, false, 'douzhuan');
  g.src = src;
  return true;
}
export const returnSpeed = N.turn.speed;
