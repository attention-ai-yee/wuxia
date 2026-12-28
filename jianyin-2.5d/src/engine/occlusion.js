import { G, STRETCH, PITCH } from './common.js';
import { SIGHT } from '../data/visibility.js';

const SIN = Math.sin(PITCH), COS = Math.cos(PITCH);

// 透视镜头下，画面边上的人可能被斜前方的树挡住。把脚和头投到树所在的立面，
// 与立绘同样计入离地、身高和地势。几个人同时被挡住时只画一次这件布景。
function covers(o, eye, who) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of who) {
    if (o.z <= p.z || o.z >= eye.z) continue;
    // 人物的屏幕竖轴沿镜头的上方向。头脚两条射线和树干立面的交点横坐标不同。
    const size = p.scale || 1, air = p.air || 0;
    const low = air + SIGHT.foot * size * COS, high = air + SIGHT.head * size * COS;
    const dz = eye.z - p.z, wall = eye.z - o.z;
    const k0 = wall / (dz + low * SIN), k1 = wall / (dz + high * SIN);
    const dx = p.x + (p.jx || 0) - eye.x;
    const a = eye.x + dx * k0, b = eye.x + dx * k1, r = SIGHT.shoulder * size * k0;
    const left = Math.min(a, b) - r, right = Math.max(a, b) + r;
    if (left > o.x + o.w / 2 + o.sway || right < o.x - o.w / 2 - o.sway) continue;
    const dy = (p.gy ?? o.y) - eye.y, knee = air + SIGHT.knee * size * COS;
    const foot = eye.y + (dy + low * COS) * k0, head = eye.y + (dy + high * COS) * k1;
    const mid = eye.y + (dy + knee * COS) * wall / (dz + knee * SIN);
    if (mid > o.y + o.h * STRETCH || head < o.y) continue;
    x0 = Math.min(x0, left);
    x1 = Math.max(x1, right);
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
