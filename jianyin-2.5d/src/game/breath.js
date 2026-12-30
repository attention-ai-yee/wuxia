import { braced } from './counterplay.js';
import { gatherTide } from './ninth.js';
import { drainScale } from '../data/innerLevels.js';
// 余劲和长虹只跟着真正打中的一招。不能靠它们自己再触发满劲、吸取或收尾。
import { joint } from './joint.js';
import { HEARTS as H, SCHOOLS } from '../data/schools.js';
import { PRACTICE } from '../data/pilgrimage.js';
import { T } from '../engine/fx.js';

const sun = SCHOOLS.chunyang, sea = SCHOOLS.beiming;
const restore = (g, n) => { g.player.qi = Math.min(g.stats.maxQi, g.player.qi + n); };

export function sunCast(flow, src, cost) {
  const g = flow.g, p = g.player;
  if (g.guide.plain || !src.id || p.qi + cost < g.stats.maxQi * sun.threshold) return;
  if (!flow.is('chunyang') && !flow.has('guiyuan') && !flow.has('changhong') && !flow.has('yiqi')) return;
  src.sun = true;
  src.paidQi = cost;
  if (flow.is('chunyang')) src.reach = sun.reach;
  g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .14, z: p.z, w: 3.5,
    grow: .2, color: sun.color, life: .23, a: .86 });
  g.text(p.x, p.gy + 3.65, p.z, '满劲', { c: sun.c });
}

function pulse(g, f, src) {
  const { x, z, gy } = f;
  const growth = src.level?.link ?? 1;
  const focus = growth === 1 ? sun.focus : sun.pulse + (sun.focus - sun.pulse) * growth;
  g.after(sun.after, () => {
    if (g.player.hp <= 0) return;
    g.fx.spawn({ type: T.RING, x, z, y: gy + .31, life: .29, w: .36, grow: sun.radius * 2, color: sun.color });
    g.fx.burst(9, (i, rand) => {
      const a = i * 2.4;
      return { type: T.SPARK, x, y: gy + .8, z, life: .21 + rand() * .12,
        color: sun.color, h: .11, w: .76, v: [Math.cos(a) * 7, rand() * 3, Math.sin(a) * 7], rot: a };
    });
    g.audio.play('qi_mid', f, { v: -7, rate: 1.15 });
    g.area(x, z, sun.radius, e => {
      if (e.friendly || e.hidden) return;
      g.hitFoe(e, { mul: e === f ? focus : sun.pulse, type: 'fist', echo: true,
        el: null, kb: 0, poise: sun.poise, tc: sun.c });
    });
  });
}

function sunRay(g, f) {
  const p = g.player, q = H.changhong, a = Math.atan2(f.z - p.z, f.x - p.x);
  g.shoot({ team: 'p', x: p.x, z: p.z, vx: q.speed * Math.cos(a), vz: q.speed * Math.sin(a),
    life: q.range / q.speed, r: q.width, pierce: true, color: sun.color, lamp: 1.6,
    o: { mul: q.mul, type: 'sword', echo: true, kb: 1, el: null },
    draw(s, fx) {
      fx.put(T.SPARK, s.x, s.wy, s.z, 3.3, .56, { rot: a, color: sun.color, z: 1 });
      fx.put(T.SOFT, s.x, s.wy, s.z, 2.6, 1.2, { color: sun.color, up: 1, a: .58 });
    } });
}

export function sunHit(flow, f, o, src, finish) {
  const g = flow.g;
  if (o.normal && o.swing && !o.swing.restored && (flow.is('chunyang') || flow.has('juqi'))) {
    o.swing.restored = true;
    if (o.normal === PRACTICE.chain && flow.road.ready(f)) flow.road.thirdAt = g.time;
    if (flow.is('chunyang') || o.normal === PRACTICE.chain) {
      const k = o.normal === PRACTICE.chain && flow.has('juqi') ? H.juqi.mul : 1;
      restore(g, sun.qi * k * (flow.is('chunyang') ? 1 : PRACTICE.offSchool));
    }
  }
  if (!src?.sun) return;
  // 入门拳脚先得满劲的距离，练成后才补伤。
  if (!src.pulsed && flow.is('chunyang') && (!src.level || src.level.extra)) {
    src.pulsed = true;
    pulse(g, f, src);
  }
  if (!src.returned && flow.has('guiyuan')) {
    (src.touched ??= new Set()).add(f);
    if (src.touched.size >= H.guiyuan.count) {
      src.returned = true;
      restore(g, src.paidQi * H.guiyuan.part);
    }
  }
  if (finish && !src.ray && flow.has('changhong')) {
    src.ray = true;
    sunRay(g, f);
  }
}

export function absorb(flow, f) {
  const g = flow.g, p = g.player, main = flow.is('beiming');
  if (!main && !flow.has('tiegu') && !flow.has('huajin') && !flow.has('daoliu')) return;
  if (g.time < flow.drainAt || f.dummy || f.practice || braced(g,f)) return;
  const hp = p.hp / g.stats.maxHp, dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz);
  const close = flow.has('tiegu') && d <= sea.close;
  const qi = sea.qi * (1 + sea.low * (1 - hp)) * (close ? H.tiegu.mul : 1) *
    (main ? flow.regen()*drainScale(g.save.inners.beiming||1) : PRACTICE.offSchool);
  flow.drainAt = g.time + sea.wait;
  if (main) {
    flow.road.absorb(f, d, hp <= PRACTICE.weak);
    if (d <= sea.close) tide(flow, f);
    g.heal(1 + g.stats.maxHp * sea.heal, true);
  }
  if (flow.has('huajin')) f.weakened = g.time + H.huajin.life;
  const over = p.qi + qi - g.stats.maxQi;
  if (over > 0 && flow.has('daoliu')) {
    flow.shell = Math.min(g.stats.maxHp * H.daoliu.cap, flow.shell + over * H.daoliu.ratio);
    flow.shellUntil = g.time + H.daoliu.life;
  }
  restore(g, qi);
  const life = Math.min(.32, .12 + d * .025);
  for (const side of [-1, 1]) {
    g.fx.spawn({ type: T.SPARK, x: f.x, z: f.z, y: f.gy + 1.15 + side * .22, up: 1,
      life, w: .8, h: .2, rot: Math.atan2(dz, dx), color: sea.color, a: .85,
      v: [dx / life, (p.gy - f.gy - side * .22) / life, dz / life] });
  }
}

function tide(flow, f) {
  const g = flow.g, q = sea.surge;
  flow.sips++;
  flow.fadeAt = g.time + q.life;
  if (flow.sips < q.charges) return;
  flow.sips = 0;
  const p = g.player, a = Math.atan2(f.z - p.z, f.x - p.x);
  g.after(q.wait, () => {
    if (f.dead || p.hp <= 0 || !flow.is('beiming')) return;
    g.fx.spawn({ type: T.PALM, x: f.x, y: f.gy + 1.3, z: f.z, w: 2.3, h: 2.5,
      up: 1, life: .25, color: sea.color, rot: Math.cos(a) * -.36, a: .78 });
    g.audio.play('qi_mid', f, { v: -6, rate: .8 });
    if (g.hitFoe(f, { mul: q.mul, dir: a, type: 'fist', el: null, echo: true, kb: 0, poise: q.poise, tc: sea.c })) {
      if (!braced(g,f)) gatherTide(g,f);
      joint(g, 'beiming', f);
    }
  });
}

export function pull(flow, f) {
  const g = flow.g, q = H.jingtun, src = g.src;
  if (!src?.id || !flow.has('jingtun') || f.dummy || f.dead || src.pulled?.has(f)) return;
  const dx = g.player.x - f.x, dz = g.player.z - f.z, d = Math.hypot(dx, dz);
  if (d <= q.reach) return;
  (src.pulled ??= new Set()).add(f);
  const force = (f.boss ? q.boss : q.pull) / d;
  f.kx = dx * force;
  f.kz = dz * force;
}

export function ward(flow, dmg) {
  const g = flow.g, p = g.player, q = H.huti;
  if (flow.has('huti') && p.qi >= g.stats.maxQi && g.time >= flow.wardAt) {
    p.qi -= g.stats.maxQi * q.cost;
    flow.wardAt = g.time + q.wait;
    p.inv = .3;
    g.text(p.x, p.gy + 2.6, p.z, '护体', { c: sun.c });
    g.audio.play('bell', p, { v: -4 });
    g.fx.spawn({ type: T.SHELL, x: p.x, z: p.z, y: p.gy + 1.25, w: 3.2, h: 3.5, up: 1, ground: p.gy,
      color: sun.color, life: .35 });
    return 0;
  }
  if (!flow.shell) return dmg;
  const n = Math.min(dmg, flow.shell);
  flow.shell -= n;
  if (n >= dmg) p.inv = .3;
  g.fx.spawn({ type: T.RING, x: p.x, z: p.z, y: p.gy + 1, color: sea.color, life: .24, w: .8, grow: 2 });
  return Math.round(dmg - n);
}
