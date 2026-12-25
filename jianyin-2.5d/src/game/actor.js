// 角色的姿势与绘制：序列帧、手部挂点、兵器挥动
import { STRETCH, clamp, lerp } from '../engine/common.js';
import { A } from '../engine/assets.js';
import * as THREE from 'three';

// 身高按门高定，竖向略收：立绘是平视画的，场景是俯视，照原高立着会显得人比屋大、像竖起的纸牌
export const BODY = 1.92, K = BODY / 480, TALL = .93;
const HAND = { // 每帧持兵器的手（相对腰线中点与脚底，原图像素）
  hero: [[67, 222], [112, 250], [87, 237], [-30, 220], [12, 220], [100, 257], [100, 267], [15, 230], [95, 275], [90, 265], [85, 252], [90, 292], [97, 265], [95, 262], [90, 287], [-58, 220], [-75, 230], [87, 235], [60, 222], [82, 255], [72, 250], [47, 467], [212, 315], [42, 317]],
  xie: [[97, 275], [115, 270], [133, 282], [-28, 475], [232, 337], [75, 362]],
  blade: [[50, 227], [143, 277], [205, 243]], thug: [[67, 222], [150, 315], [237, 282]],
};
const POSE = {
  hero: { idle: 0, front: 15, back: 18, walk: [1, 2, 3, 4, 5, 6, 7, 8], wfront: [16, 15, 17, 15], wback: [19, 18, 20, 18], run: [9, 10, 11, 12, 13, 14], wind: 21, strike: 22, hurt: 23 },
  xie: { idle: 0, walk: [1, 2], run: [1, 2], wind: 3, strike: 4, hurt: 5 },
  blade: { idle: 0, walk: [1, 0], run: [1, 0], wind: 1, strike: 2, hurt: 0 }, thug: { idle: 0, walk: [1, 0], run: [1, 0], wind: 1, strike: 2, hurt: 0 },
};
export const WTEX = {};
const WLEN = { sword: 1.42, saber: 1.35, staff: 2.2, dagger: .72, bow: 1.45 };
export function initWeapons() {
  const mk = (n, w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; f(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; WTEX[n] = t; };
  const P = (g, pts, fill, w = 3) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = '#2c2622'; g.stroke(); } };
  mk('sword', 64, 384, g => { const b = g.createLinearGradient(24, 0, 40, 0); b.addColorStop(0, '#f4f7f6'); b.addColorStop(.5, '#b9c6c8'); b.addColorStop(.52, '#8fa0a4'); b.addColorStop(1, '#e3ebea'); P(g, [[32, 6], [40, 34], [40, 292], [24, 292], [24, 34]], b); P(g, [[12, 290], [52, 290], [46, 304], [18, 304]], '#b08a3c'); P(g, [[26, 304], [38, 304], [38, 360], [26, 360]], '#5a3324'); P(g, [[23, 360], [41, 360], [37, 376], [27, 376]], '#b08a3c'); g.strokeStyle = '#b8322a'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 372); g.quadraticCurveTo(48, 378, 54, 356); g.stroke(); });
  mk('saber', 96, 384, g => { const b = g.createLinearGradient(20, 0, 76, 0); b.addColorStop(0, '#8f9ba0'); b.addColorStop(.45, '#cfd8d9'); b.addColorStop(1, '#f7faf8'); g.beginPath(); g.moveTo(40, 292); g.bezierCurveTo(34, 190, 26, 90, 14, 14); g.bezierCurveTo(60, 50, 82, 160, 62, 292); g.closePath(); g.fillStyle = b; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2c2622'; g.stroke(); P(g, [[26, 290], [76, 290], [72, 304], [30, 304]], '#8d5a2c'); P(g, [[44, 304], [58, 304], [56, 362], [42, 362]], '#4a2a20'); g.strokeStyle = '#a92b22'; g.lineWidth = 6; g.beginPath(); g.moveTo(49, 366); g.quadraticCurveTo(70, 376, 80, 350); g.stroke(); });
  mk('dagger', 64, 256, g => { P(g, [[32, 6], [42, 40], [40, 168], [24, 168], [22, 40]], '#d5dee0'); P(g, [[14, 166], [50, 166], [46, 178], [18, 178]], '#6b5130'); P(g, [[26, 178], [38, 178], [38, 236], [26, 236]], '#3a2722'); });
  mk('staff', 48, 512, g => { P(g, [[18, 6], [30, 6], [30, 506], [18, 506]], '#8a6238'); g.fillStyle = '#4c3722'; for (const y of [10, 60, 440, 490]) g.fillRect(16, y, 16, 12); g.fillStyle = 'rgba(255,235,190,.35)'; g.fillRect(20, 10, 3, 490); });
  mk('bow', 128, 384, g => { g.strokeStyle = '#2c2622'; g.lineWidth = 15; g.beginPath(); g.moveTo(34, 10); g.bezierCurveTo(130, 90, 130, 294, 34, 374); g.stroke(); g.strokeStyle = '#8d5f35'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#efe6d2'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(34, 10); g.lineTo(34, 374); g.stroke(); });
}
export const REST = { sword: 1.95, saber: 2.1, staff: .25, dagger: 1.8, bow: .15 };

/** a: x z air face sheet scale pose dist act hurt … 由玩家与敌人共用 */
export function drawActor(view, a, dt) {
  const key = a.sheet, m = A.meta.char[key], P = POSE[key], s = a.scale || 1, k = K * s, y0 = view.ground(a.x, a.z), y = y0 + (a.air || 0) * STRETCH;
  a.gy = y0; let f = 0, lean = a.lean || 0, phase = 0, stride = 0, squash = a.squash || 0, rot = 0;
  const pose = a.pose || 'idle', step = (a.dist || 0);
  if (P) {
    const seq = q => q[Math.floor(step / (pose === 'run' ? .52 : .36) * (q.length > 4 ? 1 : pose === 'run' ? 1.35 : .55)) % q.length];
    if (pose === 'walk') f = P.wfront && a.dir === 'front' ? seq(P.wfront) : P.wback && a.dir === 'back' ? seq(P.wback) : seq(P.walk);
    else if (pose === 'run') f = seq(P.run); else if (pose === 'wind') { f = P.wind; if (!P.wfront && key !== 'xie') lean -= .16; } else if (pose === 'strike') f = P.strike;
    else if (pose === 'hurt' || pose === 'dead') { f = P.hurt; if (f === 0) lean -= .22; } else f = P.front && a.dir === 'front' ? P.front : P.back && a.dir === 'back' ? P.back : P.front && !(a.combatT > 0) && !a.aggro && !a.armed ? P.front : P.idle;   // 平时露正脸，备战时侧身
    if ((pose === 'run' || pose === 'walk') && P.run.length < 3) { phase = step * 4.6; squash += Math.abs(Math.sin(phase * .5)) * .035; }
  } else { // 单张立绘
    if (pose === 'walk' || pose === 'run') { phase = step * 3.4; rot = Math.sin(phase) * .028; stride = pose === 'run' ? 1.25 : .9; lean += pose === 'run' ? .13 : .04; }
    else if (pose === 'wind') { lean -= .2; squash += .05; } else if (pose === 'strike') { lean += .32; squash += .04; } else if (pose === 'hurt') lean -= .26;
  }
  if (pose === 'idle') squash += Math.sin(performance.now() * .0021 + a.x) * .006;
  let yy = y; if (pose === 'dead') { rot = -1.45 * clamp((a.deadT || 0) * 4, 0, 1); yy += .1; } else if (P?.run.length < 3 && pose === 'run' && f === P.idle) lean += .24;  // 两帧跑步的收腿帧要前倾，才接得上
  // 姿势之间平滑过渡；转身时像纸片一样翻面，不会突然跳变
  const e = 1 - Math.exp(-(dt || 0) * (pose === 'strike' ? 38 : 24)); lean = a.sLean = lerp(a.sLean ?? lean, lean, e); squash = a.sSq = lerp(a.sSq ?? squash, squash, e); squash += (a.flash || 0) * .07;
  const to = (a.face || 1) < 0 ? -1 : 1; a.sFace = lerp(a.sFace ?? to, to, 1 - Math.exp(-(dt || 0) * 26)); const face = Math.abs(a.sFace) < .22 ? to * .22 : a.sFace;
  const ax = a.x + (a.jx || 0);
  const sp = { x: ax, y: yy - 12 * k * TALL * STRETCH, ground: y0, z: a.z, w: 640 * k, h: 512 * k * TALL, face, uv: [(f % m.cols) / m.cols, 1 - (Math.floor(f / m.cols) + 1) / m.rows, 1 / m.cols, 1 / m.rows], tint: a.dye, flash: a.flash || 0, alpha: a.alpha ?? 1, lean, squash, phase, stride, rot, glow: a.glow || 0, sway: P ? 0 : .12 };
  view.sprite(key, sp);
  if (!a.shade) { const air = clamp(1 - (a.air || 0) * .5, .2, 1) * (a.alpha ?? 1), wide = pose === 'dead' ? 1.1 : pose === 'strike' || pose === 'run' ? .72 : .5; view.contact(ax, a.z - .15, wide * s, .25 * s, .78 * air); if (pose !== 'dead') view.contact(ax, a.z - .13, .3 * s, .15 * s, .95 * air); }
  a.hx = ax; a.hy = yy + 1.1; a.hz = a.z;
  const w = a.wpn; if (w && pose !== 'dead') {
    const h = HAND[key]?.[f] || [62, 226], L = WLEN[w] * s, tex = WTEX[w], im = tex.image, ang = (a.wa ?? REST[w]) + lean;
    const hx = ax + face * (h[0] * k + lean * h[1] * k), hy = yy + TALL * (h[1] * (1 - squash) + (phase ? Math.abs(Math.sin(phase)) * stride * 18 : 0)) * k * STRETCH;
    const grip = w === 'staff' ? .42 : w === 'bow' ? .5 : .13;   // 握点在兵器上的位置
    const back = a.wback ? -.06 : .06;
    view.batch('wpn_' + w, { tex, cap: 32 }).add({ x: hx - (a.face || 1) * Math.sin(ang) * L * grip, y: hy - Math.cos(ang) * L * grip * STRETCH, ground: y0, z: a.z + back, w: L * im.width / im.height, h: L, face: a.face || 1, rot: ang, alpha: a.alpha ?? 1, flash: a.flash || 0, glow: a.wglow || 0 });
    a.hx = hx + (a.face || 1) * Math.sin(ang) * L * .5; a.hy = hy;
  } else if (P) { const h = HAND[key]?.[f]; if (h) { a.hx = ax + (a.face || 1) * h[0] * k; a.hy = yy + h[1] * k * TALL * STRETCH; } }
}
export { lerp };
