import { G, STRETCH } from './common.js';
import { SIGHT } from '../data/visibility.js';

// 透视镜头下，画面边上的人可能被斜前方的树挡住。把脚和头投到树所在的立面，
// 与立绘同样计入离地、身高和地势。几个人同时被挡住时只画一次这件布景。
function covers(o, eye, who) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of who) {
    if (o.z <= p.z || o.z >= eye.z) continue;
    const k = (eye.z - o.z) / (eye.z - p.z);
    const x = eye.x + ((p.x + (p.jx || 0)) - eye.x) * k;
    const scale = (p.scale || 1) * k;
    const r = SIGHT.shoulder * scale;
    if (Math.abs(x - o.x) > o.w / 2 + r + o.sway) continue;
    const y = eye.y + ((p.gy ?? o.y) + (p.air || 0) - eye.y) * k;
    const foot = y + SIGHT.foot * scale, head = y + SIGHT.head * scale;
    if (y + SIGHT.knee * scale > o.y + o.h * STRETCH || head < o.y) continue;
    x0 = Math.min(x0, x - r);
    x1 = Math.max(x1, x + r);
    y0 = Math.min(y0, foot);
    y1 = Math.max(y1, head);
  }
  if (x0 === Infinity) return false;
  o.x0 = x0;
  o.x1 = x1;
  o.y0 = y0;
  o.y1 = y1;
  return true;
}

export function occlude(view, who, dt, snap) {
  if (!snap && !dt) return;
  for (const b of view.static) {
    b.layer.geometry.instanceCount = 0;
    b.layer.visible = false;
  }
  const enter = snap ? 1 : 1 - Math.exp(-dt * SIGHT.enter);
  const leave = snap ? 1 : 1 - Math.exp(-dt * SIGHT.leave);
  // 原批次从近向远排，透明层要反过来，从远向近画。
  for (let n = view.occl.length - 1; n >= 0; n--) {
    const o = view.occl[n];
    if (o.replaced) continue;
    const { b, i } = o;
    if (o.bob) {
      b.a.aPos.setY(i, o.y + Math.sin(G.uTime.value * 1.1 + o.ph) * .06);
      b.a.aPos.needsUpdate = true;
      continue;
    }
    const hide = covers(o, view.cam.position, who);
    if (!hide && o.a === 1) continue;
    const target = hide ? (o.h < SIGHT.head ? SIGHT.low : SIGHT.opacity) : 1;
    o.a += (target - o.a) * (hide ? enter : leave);
    if (Math.abs(target - o.a) < SIGHT.settle) o.a = target;
    const fading = o.a < 1 ? 1 : 0;
    if (b.veiled.getX(i) !== fading) {
      b.veiled.setX(i, fading);
      b.veiled.needsUpdate = true;
    }
    if (fading) b.veil(o);
  }
}
