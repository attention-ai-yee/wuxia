import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// 只在离线制帧时读母版。游戏和检查不需要画布依赖。
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
export { createCanvas, loadImage };
export const rad = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
export const polar = ([x, y], len, deg) => [x + len * Math.sin(deg * rad), y - len * Math.cos(deg * rad)];
export const offset = ([x, y], dx, dy, deg = 0) => [
  x + dx * Math.cos(deg * rad) - dy * Math.sin(deg * rad),
  y + dy * Math.cos(deg * rad) + dx * Math.sin(deg * rad),
];
export const angle = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]) / rad;
export const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// 屈肘和屈膝的方向相反。只在透视缩短或到达极限时改变骨长。
export function joint(a, b, high, low, bend) {
  const d = length(a, b), rate = Math.max(1, d / (high + low - 1));
  const u = high * rate, v = low * rate;
  const arc = Math.acos(clamp((u*u + d*d - v*v) / (2*u*d), -1, 1)) / rad;
  return polar(a, u, angle(a, b) + bend * arc);
}

// 制帧时量肩、肘、腕两段的夹角，跨越正负 180 度时仍取短弧。
export function elbowBend(shoulder, elbow, wrist) {
  const delta = (angle(shoulder,elbow)-angle(elbow,wrist))*rad;
  return Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/rad;
}

const memory = new Map();
export async function source(name, col = 0, row = 0) {
  if (!memory.has(name)) {
    const url = new URL('../../../jianghu/art/' + name + '.png', import.meta.url);
    memory.set(name, await loadImage(fileURLToPath(url)));
  }
  const image = memory.get(name);
  return (pivot, path, end) => {
    return cut(image, pivot, path, end, col, row);
  };
}

export function cut(image, pivot, path, end, col = 0, row = 0) {
    const marks = path.split(' ').map(v => v.split(',').map(Number));
    const min = i => Math.min(...marks.map(p => p[i])) - 2;
    const size = i => Math.max(...marks.map(p => p[i])) + 3 - min(i);
    const c = createCanvas(size(0), size(1)), g = c.getContext('2d');
    g.translate(-min(0), -min(1));
    g.beginPath();
    for (const pt of marks) g.lineTo(...pt);
    g.closePath();
    g.clip();
    g.drawImage(image, -512 * col, -512 * row);
    const x = min(0) - pivot[0], y = min(1) - pivot[1];
    const ref = end ? angle(pivot, end) : 0;
    const original = end ? length(pivot, end) : 1;
    return function draw(ctx, start, to = 0, width = 1, height = 1) {
      ctx.save();
      ctx.translate(...start);
      if (end) {
        ctx.rotate(angle(start, to) * rad);
        ctx.scale(width, length(start, to) / original);
        ctx.rotate(-ref * rad);
      } else {
        ctx.rotate(to * rad);
        ctx.scale(width, height);
      }
      ctx.drawImage(c, x, y);
      ctx.restore();
    };
}

// 取样点供导出后复量。横坐标相对画心，纵坐标从图顶算。握点从脚底量。
export function points(head, belt, wrist, elbow, feet) {
  const half = v => Math.round(v * 10) / 10;
  return {
    axis: [...head, ...belt].map(half),
    hand: [half(wrist[0]), half(500 - wrist[1]), Math.round(angle(elbow, wrist) * rad * 1000) / 1000],
    feet: feet.flat().map(half),
  };
}
