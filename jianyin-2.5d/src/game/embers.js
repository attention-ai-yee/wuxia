// 紫霞用已点燃的目标接收尾。灼烧和火种共用时限，油火本身不会自动引爆。
import { joint } from './joint.js';
import { SCHOOLS, HEARTS } from '../data/schools.js';
import { COL } from '../data/arts.js';
import { T } from '../engine/fx.js';

const S = SCHOOLS.zixia;
const distance = (p, f) => Math.hypot(f.x - p.x, f.z - p.z);

export const heat = (p, f) => Math.max(0, Math.min(1, (distance(p, f) - S.reach) / (S.fullRange - S.reach)));
export const fireCount = f => f.burn > 0 ? f.embers || 0 : 0;
export function kindle(g, f, stack = true) {
  if (f.dead || f.hidden || f.friendly) return;
  const n = fireCount(f), max = g.flow.has('juyan') ? HEARTS.juyan.max : 1;
  f.embers = Math.max(1, Math.min(max, n + (stack ? 1 : 0)));
  g.applyEl(f, 'burn', {});
  if (n === f.embers) return;
  g.fx.spawn({ type: T.FLAME, x: f.x, y: f.gy + .5, z: f.z, w: 1.2, h: 2.1, up: 1, color: COL.fire, life: .31 });
}

export function fireHit(g, f, o) {
  if (o.detonated || o.echo || o.el === null) return;
  if (!g.flow.trained('zixia')) return;
  if (distance(g.player, f) < S.reach) {
    // 贴身打乱蓄火，身上的灼烧不受影响。
    if (f.embers) f.embers = 0;
    return;
  }
  const src = g.src, flame = heat(g.player, f);
  // 单次出招对每个已点燃的目标只追加一次。普攻能点火，不能反复打出追击。
  if (g.flow.is('zixia') && flame > 0 && src?.id && fireCount(f) && !src.sparked?.has(f)) {
    (src.sparked ??= new Set()).add(f);
    g.fx.spawn({ type: T.STAR, x: f.x, y: f.gy + .84, z: f.z, color: COL.gold, w: 1.2 + flame, life: .18 });
    g.after(.065, () => g.hitFoe(f, { type: 'dot', mul: S.sparks * flame, tc: S.c }));
  }
  kindle(g, f);
}

export function burnGround(g, x, z, q = HEARTS.yujin) {
  const y = g.view.ground(x, z);
  g.zone({
    id: 'ash', x, z, life: q.life, every: q.every,
    tick() {
      g.area(x, z, q.range, e => {
        if (e.ashAt > g.time) return;
        e.ashAt = g.time + q.every * .9;
        if (distance(g.player, e) >= S.reach) kindle(g, e, false);
        g.hitFoe(e, { type: 'dot', mul: q.mul, tc: S.c });
      });
    },
    draw(s, fx) {
      const fade = Math.min(1, (q.life - s.t) * 3);
      fx.put(T.CRACK, x, y + .08, z, q.range * 2, q.range * 2, { color: S.color, a: .7 * fade, t: s.t });
      for (let i = 0; i < 4; i++) {
        const a = i * 2.4, k = q.range * (i + 1) / 6;
        fx.put(T.FLAME, x + Math.cos(a) * k, y + .35, z + Math.sin(a) * k, 1, 1 + Math.sin(s.t * 8 + i) * .32, { color: COL.fire, up: 1, a: fade * .65, t: s.t });
      }
    },
  });
}

export function detonate(g, f, o) {
  const layers = fireCount(f), src = g.src;
  if (!layers || !src || o.echo || src.fireHit?.has(f) || distance(g.player, f) < S.reach) return;
  const far = distance(g.player, f) >= S.fullRange;
  (src.fireHit ??= new Set()).add(f);
  joint(g, 'zixia', f);
  const { x, z, gy } = f, p = g.player, force = 1 + S.far * heat(p, f);
  f.burn = f.embers = f.burnD = 0;
  o.detonated = true;
  o.poise = (o.poise ?? o.mul * 16) + S.poise;
  const r = S.range + (layers - 1) * HEARTS.juyan.range;
  const dir = o.dir ?? Math.atan2(z - p.z, x - p.x), dx = Math.cos(dir), dz = Math.sin(dir);
  const wind = g.flow.has('shunfeng') && HEARTS.shunfeng;
  if (g.flow.is('zixia') && !src.qiFromFire) {
    src.qiFromFire = true;
    p.qi = Math.min(g.stats.maxQi, p.qi + S.qi);
  }
  if (g.flow.has('xiazhao') && !src.refire) {
    const q = HEARTS.xiazhao;
    p.cds[src.id] = Math.max(0, (p.cds[src.id] || 0) - q.trim * Math.min(1, distance(p, f) / q.reach));
    src.refire = true;
  }
  g.text(x, gy + 2.86, z, '爆燃', { c: S.c, big: true });
  g.flashLight(x, z, COL.fire, 1.7);
  g.audio.play('burst', f, { v: -6 });
  g.fx.spawn({ type: T.RING, x, y: gy + .14, z, w: 1, grow: r * 2, life: .38, color: S.color });
  g.fx.burst(14, (i, rand) => {
    const a = i * 2.4, speed = r * (1.2 + rand() * 2.3);
    return { type: i % 3 ? T.SPARK : T.FLAME, x, z, y: gy + .62, life: .31 + rand() * .23,
      w: .45 + rand() * .34, h: .4 + rand(), color: COL.fire, up: 1,
      v: [Math.cos(a) * speed, 2 + rand() * 3, Math.sin(a) * speed], g: 12 };
  });
  if (g.flow.has('yujin')) burnGround(g, x, z);
  if (wind) for (let i = 1; i <= 5; i++) {
    const u = x + dx * wind.length * i / 5, v = z + dz * wind.length * i / 5;
    g.after(i * .036, () => g.fx.spawn({ type: T.FLAME, x: u, z: v, y: g.view.ground(u, v) + .42, up: 1, life: .36, color: S.color, w: 1.25, h: 1.8 }));
  }
  // 等本次击中结算完再扩散。连发招式不能把同一人连锁引爆。
  g.after(.055, () => {
    g.hitFoe(f, { type: 'dot', pierce: true, mul: ((f.boss ? S.boss : S.mul) + (layers - 1) * HEARTS.juyan.mul) * force, tc: S.c });
    let spread = 0;
    g.area(x, z, wind ? wind.length : r, e => {
      if (e === f || e.friendly) return;
      const u = e.x - x, v = e.z - z;
      if (Math.hypot(u, v) > r + e.rad && (!wind || u * dx + v * dz < 0 || Math.abs(u * dz - v * dx) > wind.width + e.rad)) return;
      kindle(g, e);
      if (g.hitFoe(e, { type: 'dot', mul: S.splash, tc: S.c }) && g.flow.road.ready(e)) spread++;
    });
    g.flow.road.ignite(f, spread, far);
  });
}

// 火羽只在击中本来就燃着的敌人后接力。穿云箭原本就贯穿，不截短它的射程。
export function passFire(g, s, f, wasLit) {
  const q = HEARTS.huoyu;
  if (!g.flow.has('huoyu') || !['bow', 'hidden'].includes(s.o?.type)) return false;
  if (s.carry) kindle(g, f, false);
  if (!wasLit || s.carry) return false;
  s.carry = true;
  g.fx.spawn({ type: T.FLAME, x: s.x, y: s.wy, z: s.z, w: .72, h: 1.22, up: 1, life: .28, color: COL.fire });
  s.color = COL.fire;
  s.lamp = q.lamp;
  return true;
}

export function retreat(g) {
  const p = g.player, q = HEARTS.tuihuo;
  let target, best = q.reach;
  for (const e of g.foes) {
    if (e.dead || e.hidden || e.friendly) continue;
    const d = distance(p, e);
    if (d < best && (e.x - p.x) * Math.cos(p.dashA) + (e.z - p.z) * Math.sin(p.dashA) < -q.angle * d) {
      target = e;
      best = d;
    }
  }
  if (!target) return;
  const dir = Math.atan2(target.z - p.z, target.x - p.x);
  g.shoot({
    team: 'p', x: p.x, z: p.z, vx: Math.cos(dir) * q.speed, vz: Math.sin(dir) * q.speed,
    life: q.life, r: .38, color: COL.fire, lamp: 2, o: { mul: q.mul, type: 'hidden', echo: true, el: null },
    onHit(e, s, damage) { if (damage) kindle(g, e); },
    draw(s, fx) {
      fx.put(T.FLAME, s.x, s.wy, s.z, .75, 1.15, { up: 1, color: COL.fire, t: s.t });
      fx.put(T.SOFT, s.x, s.wy, s.z, 1.6, 1.6, { up: 1, color: S.color, a: .6 });
    },
  });
}
