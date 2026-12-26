// 角色的姿势与绘制：序列帧、手部挂点、兵器挥动
import { STRETCH, clamp, lerp } from '../engine/common.js';
import { A } from '../engine/assets.js';
import { GAIT } from '../data/rules.js';
import * as THREE from 'three';

// 身高按门高定，竖向略收：立绘是平视画的，场景是俯视，照原高立着会显得人比屋大、像竖起的纸牌
export const BODY = 1.92, K = BODY / 480, TALL = .93;
/** 每帧持兵器的手：横、纵（相对腰线中点与脚底，原图像素），第三个数是小臂指向（0 朝上，朝前为正，弧度）。
 *  骨骼生成的帧由 tools/rig.py 量好写在 meta.json 里 */
export const HAND = {
  hero: [[67, 222, 2.7], [112, 250, 2.1], [87, 237, 2.2], [-30, 220, 2.9], [2, 218, 2.9], [105, 257, 2], [101, 270, 2], [16, 225, 2.9], [93, 276, 1.9], [90, 265, 2.1], [85, 252, 2.1], [90, 292, 2.1], [97, 265, 2.1], [95, 262, 2.1], [90, 287, 2.1], [-58, 218, 4.5], [-75, 230, 4.5], [87, 235, 4.5], [60, 224, 4.1], [82, 255, 4.1], [72, 250, 4.1], [47, 467, .35], [212, 315, 1.53], [42, 317, 1.2]],
  xie: [[97, 275, 2.1], [115, 270, 2.1], [133, 282, 2.1], [-28, 475, .4], [232, 337, 1.55], [75, 362, 1.4]],
  blade: [[50, 227, 2.9], [143, 277, 1.1], [205, 243, 1.55]], thug: [[67, 222, 2.8], [150, 315, .8], [237, 282, 1.6]],
};
const span = (a, n = 8) => Array.from({ length: n }, (_, i) => a + i);
export const POSE = {
  hero: { idle: 0, front: 15, back: 18, walk: [1, 2, 3, 4, 5, 6, 7, 8], wfront: span(24), rfront: span(32), wback: span(40), rback: span(48), warm: span(64), run: [9, 10, 11, 12, 13, 14], wind: 21, strike: 22, hurt: 23, swing: 56, ready: 62, guard: 63 },
  xie: { idle: 0, wind: 3, strike: 4, hurt: 5 },
  blade: { idle: 0, wind: 1, strike: 2, hurt: 0 }, thug: { idle: 0, wind: 1, strike: 2, hurt: 0 },
};
const NONE = { idle: 0 };
/** 挥兵器的手：手臂从高到低 SWING.n 帧，按兵器转到的角度挑一帧，手和兵器一起走 */
const SWING = { n: 6, from: .52, step: .342 };
/** 兵器与小臂的夹角：平时 rest；挥动时手腕最多往回扣 back、往前送 on */
export const WRIST = { rest: -1.2, back: -1.9, on: .45 };
const BLADED = { sword: 1, saber: 1, dagger: 1 }, GRIP = { staff: .42, bow: .5, dagger: .18 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const armFor = wa => { let a = wrap(wa - .7) + .7; if (a > 2.4) a = Math.max(-.9, 2.4 - (a - 2.4) * 1.3); return clamp(SWING.from + (a + .9) * .518, SWING.from, SWING.from + SWING.step * (SWING.n - 1)); };
export const WTEX = {};
const WLEN = { sword: 1.42, saber: 1.35, staff: 2.2, dagger: .72, bow: 1.45 };
export function initWeapons() {
  // 握在手心里的那一截留空，露出画里的拳头，看上去就是手指包着柄
  const mk = (n, w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; f(g, w, h); const fist = n === 'bow' ? 0 : .1 / WLEN[n] * h; g.clearRect(0, h * (1 - (GRIP[n] ?? .13)) - fist / 2, w, fist); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; WTEX[n] = t; };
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
  const key = a.sheet, m = A.meta.char[key], P = POSE[key] || NONE, s = a.scale || 1, k = K * s, y0 = view.ground(a.x, a.z), y = y0 + (a.air || 0) * STRETCH;
  a.gy = y0; let f = 0, lean = a.lean || 0, squash = a.squash || 0, rot = 0;
  const pose = a.pose || 'idle', step = (a.dist || 0);
  // 走路与跑步按走过的距离换帧，每一步的跨度和位移对得上，脚不打滑
  const moving = pose === 'run' || pose === 'walk', running = pose === 'run' && (m.run || P.run), facing = P.wfront && (a.dir === 'front' || a.dir === 'back'), armed = P.warm && a.wpn && !facing;
  if (a.wa !== undefined) { const j = a.sSw === undefined || !dt; a.sSw = j ? a.wa : lerp(a.sSw, a.wa, 1 - Math.exp(-dt * (pose === 'strike' ? 70 : 24))); } else a.sSw = undefined;
  const swing = () => P.swing + Math.round((armFor(a.sSw) - SWING.from) / SWING.step);
  const d = step - (a.gd ?? step); a.gd = step;
  if (moving && dt > 0) { const len = Math.max((facing ? (running ? m.frcycle : m.fcycle) : armed && !running ? m.acycle : running ? m.rcycle : m.wcycle) * k, Math.abs(d) / dt / (running ? GAIT.run : GAIT.walk)); a.gait = (a.gait ?? step) + d / len; }
  const ph = (((a.gait || 0) % 1) + 1) % 1, cyc = r => r[0] + Math.floor(ph * r[1]) % r[1], seq = q => q[Math.floor(ph * q.length) % q.length];   // 后退时步态倒着走
  if (moving && facing) f = seq(P[(running ? 'r' : 'w') + a.dir]);
  else if (running) f = m.run ? cyc(m.run) : seq(P.run);
  else if (moving && P.walk) f = seq(armed ? P.warm : P.walk);
  else if (moving) f = cyc(m.walk);
  else if (pose === 'wind') { f = P.swing && BLADED[a.wpn] && a.sSw > .6 ? swing() : P.wind ?? m.wind ?? 0; if (!P.walk && key !== 'xie') lean -= m.wind ? .06 : .16; }
  else if (pose === 'strike') { f = P.swing && BLADED[a.wpn] && a.sSw !== undefined ? swing() : P.strike ?? m.strike ?? 0; if (!f) lean += .26; }
  else if (pose === 'hurt' || pose === 'dead') { f = P.hurt ?? m.hurt ?? 0; if (!f) lean -= .22; }
  else f = P.front && a.dir === 'front' ? P.front : P.back && a.dir === 'back' ? P.back : armed ? (a.wa < .8 ? P.guard : P.ready) : P.front && !(a.combatT > 0) && !a.aggro && !a.armed ? P.front : P.idle;   // 平时露正脸，备战时侧身
  if (pose === 'idle') squash += Math.sin(performance.now() * .0021 + a.x) * .006;
  let yy = y; if (pose === 'dead') { rot = -1.45 * clamp((a.deadT || 0) * 4, 0, 1); yy += .1; }
  // 姿势之间平滑过渡；转身时像纸片一样翻面，不会突然跳变
  const e = 1 - Math.exp(-(dt || 0) * (pose === 'strike' ? 38 : 24)); lean = a.sLean = lerp(a.sLean ?? lean, lean, e); squash = a.sSq = lerp(a.sSq ?? squash, squash, e); squash += (a.flash || 0) * .07;
  const to = (a.face || 1) < 0 ? -1 : 1; a.sFace = lerp(a.sFace ?? to, to, 1 - Math.exp(-(dt || 0) * 26)); const face = Math.abs(a.sFace) < .22 ? to * .22 : a.sFace;
  const ax = a.x + (a.jx || 0);
  const sp = { x: ax, y: yy - 12 * k * TALL * STRETCH, ground: y0, z: a.z, w: 640 * k, h: 512 * k * TALL, face, uv: [(f % m.cols) / m.cols, 1 - (Math.floor(f / m.cols) + 1) / m.rows, 1 / m.cols, 1 / m.rows], tint: a.dye, flash: a.flash || 0, alpha: a.alpha ?? 1, lean, squash, rot, glow: a.glow || 0 };
  view.sprite(key, sp);
  if (!a.shade) { const air = clamp(1 - (a.air || 0) * .5, .2, 1) * (a.alpha ?? 1), wide = pose === 'dead' ? 1.1 : pose === 'strike' || pose === 'run' ? .72 : .5; view.contact(ax, a.z - .15, wide * s, .25 * s, .78 * air); if (pose !== 'dead') view.contact(ax, a.z - .13, .3 * s, .15 * s, .95 * air); }
  a.hx = ax; a.hy = yy + 1.1; a.hz = a.z;
  const w = a.wpn; if (w && pose !== 'dead') {
    const h = HAND[key]?.[f] || m.hand?.[f] || HAND[key]?.[0] || [62, 226], L = WLEN[w] * s, tex = WTEX[w], im = tex.image, arm = BLADED[w] ? h[2] : undefined;
    // 兵器的角度由小臂决定：平时与小臂成一个自然的夹角，挥动时也不超过手腕能转的范围
    const to = arm === undefined ? a.wa ?? REST[w] : arm + (a.wa === undefined ? WRIST.rest : clamp(wrap(a.sSw - arm), WRIST.back, WRIST.on));
    // 举刀、收刀走一段弧，不会一帧跳到位；转身和换兵器时直接到位
    if (a.sWpn !== w || a.sWa === undefined || !dt) a.sWa = to; else a.sWa += (arm === undefined ? to - a.sWa : wrap(to - a.sWa)) * (1 - Math.exp(-dt * (pose === 'strike' ? 70 : 20))); a.sWpn = w;
    const ang = a.sWa + lean;
    const hx = ax + face * (h[0] * k + lean * h[1] * k), hy = yy + TALL * h[1] * (1 - squash) * k * STRETCH;
    const grip = GRIP[w] ?? .13;   // 握点在兵器上的位置
    const back = a.wback ? -.06 : .06;
    view.batch('wpn_' + w, { tex, cap: 32 }).add({ x: hx - (a.face || 1) * Math.sin(ang) * L * grip, y: hy - Math.cos(ang) * L * grip * STRETCH, ground: y0, z: a.z + back, w: L * im.width / im.height, h: L, face: a.face || 1, rot: ang, alpha: a.alpha ?? 1, flash: a.flash || 0, glow: a.wglow || 0 });
    a.hx = hx + (a.face || 1) * Math.sin(ang) * L * .5; a.hy = hy;
  } else { const h = HAND[key]?.[f] || m.hand?.[f]; if (h) { a.hx = ax + (a.face || 1) * h[0] * k; a.hy = yy + h[1] * k * TALL * STRETCH; } }
}
export { lerp };
