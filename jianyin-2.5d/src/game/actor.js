import { heroFrame } from './heroFrames.js';
import { footfall } from './footfall.js';
import { bladeGlint } from './exchange.js';
import { EXCHANGE } from '../data/exchange.js';
import { sheathe } from './scabbard.js';
// 角色的姿势与绘制：序列帧、手部挂点、兵器挥动
import { STRETCH, clamp, lerp } from '../engine/common.js';
import { A } from '../engine/assets.js';
import { frameAxis, gripPoint } from '../engine/posture.js';
import { REST_HAND } from '../data/posture.js';
import { motionAngle, aboveGround, weaponBatch } from './heroGrip.js';
import { foeMotion } from './foeMotion.js';
import { drawNockedArrow } from './archery.js';
import { heroMotion, bladeEdge } from './heroMotion.js';
import { recoil } from './impact.js';
import { REACTION, FALL } from '../data/effects.js';
import { GAIT } from '../data/rules.js';
import { STRIDE, CUT, HOLD, TRAIL, LOW_SWORD, DETAIL } from '../data/hero-motion.js';
import { HEM } from '../data/timing.js';
import * as THREE from 'three';

// 身高按门高定，竖向略收：立绘是平视画的，场景是俯视，照原高立着会显得人比屋大、像竖起的纸牌
export const BODY = 1.92, K = BODY / 480, TALL = .93;
/** 每帧持兵器的手：横、纵（相对腰线中点与脚底，原图像素），第三个数是小臂指向（0 朝上，朝前为正，弧度）。
 *  骨骼生成的帧由 tools/rig.py 量好写在 meta.json 里 */
export const HAND = {
  ...REST_HAND,
  hero: [[67, 222, 2.7], [112, 250, 2.1], [87, 237, 2.2], [-30, 220, 2.9], [2, 218, 2.9], [105, 257, 2], [101, 270, 2], [16, 225, 2.9], [93, 276, 1.9], [90, 265, 2.1], [85, 252, 2.1], [90, 292, 2.1], [97, 265, 2.1], [95, 262, 2.1], [90, 287, 2.1], [-58, 218, 4.5], [-75, 230, 4.5], [74, 241, 4.5], [60, 224, 4.1], [82, 255, 4.1], [72, 250, 4.1], [47, 467, .35], [212, 315, 1.53], [42, 317, 1.2]],
  xie: [[97, 275, 2.1], [115, 270, 2.1], [133, 282, 2.1], [-28, 475, .4], [232, 337, 1.55], [75, 362, 1.4]],
  blade: [[50, 227, 2.9], [143, 277, 1.1], [205, 243, 1.55]], thug: [[67, 222, 2.8], [150, 315, .8], [237, 282, 1.6]],
};
const span = (a, n = 8) => Array.from({ length: n }, (_, i) => a + i);
export const POSE = {
  hero: { exchange: EXCHANGE, trail: TRAIL, stride: STRIDE, cut: CUT, hold: HOLD, idle: 0, front: 15, back: 18, walk: [1, 2, 3, 4, 5, 6, 7, 8], wfront: span(24), rfront: span(32), wback: span(40), rback: span(48), warm: span(68, 12), run: [9, 10, 11, 12, 13, 14], wind: 21, strike: 22, hurt: 23, windSeq: span(86, 3), strikeSeq: span(89, 3), swing: 56, ready: 66, low: 67, block: 80, jolt: 81, shuffle: [80, 82, 83, 84, 83, 85] },
  xie: { idle: 0, wind: 3, strike: 4, hurt: 5 },
  blade: { idle: 0, wind: 1, strike: 2, hurt: 0 }, thug: { idle: 0, wind: 1, strike: 2, hurt: 0 },
};
const NONE = { idle: 0 };
/** 挥兵器的手：手臂从高到低 SWING.n 帧，按兵器转到的角度挑一帧，手和兵器一起走 */
const SWING = { n: 10, from: .39, step: .217 };
/** 兵器与小臂的夹角：平时 rest；挥动时手腕最多往回扣 back、往前送 on */
export const WRIST = { rest: -1.2, back: -1.9, on: .45 };
const BLADED = { sword: 1, saber: 1, dagger: 1 }, GRIP = { staff: .42, bow: .5, dagger: .18 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const armFor = wa => { let a = wrap(wa - .7) + .7; if (a > 2.4) a = Math.max(-.9, 2.4 - (a - 2.4) * 1.3); return clamp(SWING.from + (a + .9) * .591, SWING.from, SWING.from + SWING.step * (SWING.n - 1)); };
const pickArr = (arr, t) => arr[Math.floor(clamp(t || 0, 0, .999) * arr.length)];
const metaSeq = v => (Array.isArray(v) ? Array.from({ length: v[1] }, (_, i) => v[0] + i) : v !== undefined ? [v] : null);
export const WTEX = {};
const heldUV = [0, 0, 1, .5], looseUV = [0, .5, 1, .5];
const swordUV = {
  palm: [0, 0, 1, .25], held: [0, .25, 1, .25],
  loose: [0, .5, 1, .25], back: [0, .75, 1, .25],
};
const WLEN = { sword: 1.42, saber: 1.35, staff: 2.2, dagger: .72, bow: 1.45 };
export function initWeapons() {
  // 握在手心里的那一截留空，露出画里的拳头，看上去就是手指包着柄
  const mk = (n, w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; f(g, w, h);
    // 脱手后露出完整的握柄，不能继续沿用掌心留空的握持图。
    // 放进同一张图，第一次有人倒下时不必临时编译新材质。
    const atlas = c.cloneNode();
    const offset = n === 'sword' ? h : 0;
    atlas.height = h * 2 + offset * 2;
    const layers = atlas.getContext('2d');
    if (offset) sheathe(layers,c);
    layers.drawImage(c, 0, offset);
    const fist = n === 'bow' ? 0 : TRAIL.guardGap / WLEN[n] * h;
    g.clearRect(0, h * (1 - (GRIP[n] ?? .13)) - fist / 2, w, fist);
    layers.drawImage(c, 0, offset+h);
    if (offset) {
      // 主角垂剑时有纵深缩短，按拳宽让出整排指节，保留两端握柄。
      const gap=DETAIL.palm*h;
      g.clearRect(0,h*(1-.13)-gap/2,w,gap);
      layers.drawImage(c,0,offset+2*h);
    }
    const t = new THREE.CanvasTexture(atlas);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
    WTEX[n] = t;
  };
  const P = (g, pts, fill, w = 3) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = '#2c2622'; g.stroke(); } };
  mk('sword', 64, 384, g => { const b = g.createLinearGradient(24, 0, 40, 0); b.addColorStop(0, '#f4f7f6'); b.addColorStop(.5, '#b9c6c8'); b.addColorStop(.52, '#8fa0a4'); b.addColorStop(1, '#e3ebea'); P(g, [[32, 6], [40, 34], [40, 292], [24, 292], [24, 34]], b); P(g, [[12, 290], [52, 290], [46, 304], [18, 304]], '#b08a3c'); P(g, [[26, 304], [38, 304], [38, 360], [26, 360]], '#5a3324'); P(g, [[23, 360], [41, 360], [37, 376], [27, 376]], '#b08a3c'); g.strokeStyle = '#b8322a'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 372); g.quadraticCurveTo(48, 378, 54, 356); g.stroke(); });
  mk('saber', 96, 384, g => { const b = g.createLinearGradient(20, 0, 76, 0); b.addColorStop(0, '#8f9ba0'); b.addColorStop(.45, '#cfd8d9'); b.addColorStop(1, '#f7faf8'); g.beginPath(); g.moveTo(40, 292); g.bezierCurveTo(34, 190, 26, 90, 14, 14); g.bezierCurveTo(60, 50, 82, 160, 62, 292); g.closePath(); g.fillStyle = b; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2c2622'; g.stroke(); P(g, [[26, 290], [76, 290], [72, 304], [30, 304]], '#8d5a2c'); P(g, [[44, 304], [58, 304], [56, 362], [42, 362]], '#4a2a20'); g.strokeStyle = '#a92b22'; g.lineWidth = 6; g.beginPath(); g.moveTo(49, 366); g.quadraticCurveTo(70, 376, 80, 350); g.stroke(); });
  mk('dagger', 64, 256, g => { P(g, [[32, 6], [42, 40], [40, 168], [24, 168], [22, 40]], '#d5dee0'); P(g, [[14, 166], [50, 166], [46, 178], [18, 178]], '#6b5130'); P(g, [[26, 178], [38, 178], [38, 236], [26, 236]], '#3a2722'); });
  mk('staff', 48, 512, g => { P(g, [[18, 6], [30, 6], [30, 506], [18, 506]], '#8a6238'); g.fillStyle = '#4c3722'; for (const y of [10, 60, 440, 490]) g.fillRect(16, y, 16, 12); g.fillStyle = 'rgba(255,235,190,.35)'; g.fillRect(20, 10, 3, 490); });
  // 弓臂中点比弓弦靠右 72 像素。把它放在握点上，跑动时弓把才能跟住手。
  mk('bow', 176, 384, (g, w) => {
    const x = w / 2 - 72;
    g.beginPath(); g.moveTo(x, 10); g.bezierCurveTo(x + 96, 90, x + 96, 294, x, 374);
    g.strokeStyle = '#2c2622'; g.lineWidth = 15; g.stroke();
    g.strokeStyle = '#8d5f35'; g.lineWidth = 9; g.stroke();
    g.beginPath(); g.moveTo(x, 10); g.lineTo(x, 374);
    g.strokeStyle = '#624733'; g.lineWidth = 5; g.stroke();
    g.strokeStyle = '#efe6d2'; g.lineWidth = 2; g.stroke();
  });
}
export const REST = { sword: 1.95, saber: 2.1, staff: .25, dagger: 1.8, bow: .15 };

// 当前行迹决定手中兵器。战斗计时只控制脚下提示，不参与装备显示。
export function drawHero(view, p, dt, kind) {
  p.wpn = kind === 'fist' ? null : kind;
  if (!p.hide) drawActor(view, p, dt, true);
}

/** a: x z air face sheet scale pose dist act hurt … 由玩家与敌人共用 */
export function drawActor(view, a, dt, hero = false) {
  const key = a.sheet, m = A.meta.char[key], P = POSE[key] || NONE, s = a.scale || 1, k = K * s, y0 = view.ground(a.x, a.z), y = y0 + (a.air || 0) * STRETCH;
  a.gy = y0; let f = 0, squash = a.squash || 0, rot = 0;
  const pose = a.pose || 'idle', step = (a.dist || 0);
  const free = hero && a.act?.freeHand;
  const d = step - (a.gd ?? step); a.gd = step;
  const foe = !hero && a.moves && (m.bout || key === 'hero');
  const motion = hero ? heroMotion(a, dt, d, k, TALL, m) :
    foe ? foeMotion(a, m, dt, k, TALL) : undefined;
  if (hero) a.motion = motion;
  // 走路与跑步按走过的距离换帧，每一步的跨度和位移对得上，脚不打滑
  const moving = pose === 'run' || pose === 'walk' || pose === 'shuffle';
  const running = pose === 'run' && (m.run || P.run);
  const vertical = a.dir === 'front' || a.dir === 'back';
  const facing = vertical && !!P.wfront, armed = P.warm && a.wpn && !facing;
  const rest = pose === 'idle' && P.front && !armed && !(a.combatT > 0) && !a.aggro && !a.armed;
  // 只有侧身原画的敌人直追时，横向的微小误差会让战斗朝向反复换边。
  // 只在同一段纵步里稳住立绘，转向或起手就重新听战斗朝向。
  const straight = vertical && moving && a.drawMode === a.dir;
  const face = motion?.face ?? (rest || (facing && (moving || pose === 'idle')) ? 1 :
    straight ? a.drawFace : a.face || 1);
  const mode = pose === 'wind' || pose === 'strike' ? 'swing' :
    pose === 'run' || pose === 'walk' ? a.dir : pose;
  // 不能把左边蓄下的劲翻到右边，或在闪避第一帧继续挥刀。
  const reset = a.drawMode !== mode || a.drawFace !== face || a.sWpn !== a.wpn;
  a.drawMode = mode;
  a.drawFace = face;
  a.sWpn = a.wpn;
  if (a.wa !== undefined && !a.dashT) { const j = reset || a.sSw === undefined || dt == null; a.sSw = j ? a.wa : lerp(a.sSw, a.wa, 1 - Math.exp(-dt * (pose === 'strike' ? 70 : 24))); } else a.sSw = undefined;
  const swing = () => P.swing + Math.round((armFor(a.sSw) - SWING.from) / SWING.step);
  if (!motion && moving && dt > 0) { const len = Math.max((facing ? (running ? m.frcycle : m.fcycle) : armed && !running ? m.acycle : running ? m.rcycle : m.wcycle) * k, Math.abs(d) / dt / (running ? GAIT.run : GAIT.walk)); a.gait = (a.gait ?? step) + d / len; }
  const ph = (((a.gait || 0) % 1) + 1) % 1, cyc = r => r[0] + Math.floor(ph * r[1]) % r[1], seq = q => q[Math.floor(ph * q.length) % q.length];   // 后退时步态倒着走
  a.animT = (a.animT || 0) + (dt || 0);
  let drive = 0, hem = 0;
  if (motion) ({ f, drive, hem } = motion);
  else if (pose === 'block') { f = P.block; hem = .01 * Math.sin(a.animT * 2.2 + a.x); }
  else if (pose === 'jolt') { f = P.jolt; drive = -.045; hem = .03; }
  else if (pose === 'shuffle') { f = seq(P.shuffle); hem = -.018 + .012 * Math.sin(ph * 4 * Math.PI); }
  else if (moving && vertical) {
    if (facing) f = seq(P[(running ? 'r' : 'w') + a.dir]);
    else f = cyc(running ? m.depthRun : m.walk);
    hem = (running ? HEM.run : HEM.walk) * Math.sin(ph * 2 * Math.PI);
  }
  else if (running) {
    // 侧跑原画的倾角随帧校正，衣摆仍按步点飘动。
    f = m.run ? cyc(m.run) : seq(P.run);
    hem = -HEM.trail - HEM.flutter * Math.sin(ph * 4 * Math.PI);
  }
  else if (moving && P.walk) { f = seq(armed ? P.warm : P.walk); hem = -.02 + .014 * Math.sin(ph * 4 * Math.PI); }
  else if (moving) { f = cyc(m.walk); hem = -.02 + .014 * Math.sin(ph * 4 * Math.PI); }
  else if (pose === 'wind') {
    const wt = a.act ? clamp(a.act.t / Math.max(a.act.wind || .12, .05), 0, 1) : .7;
    f = P.swing && !free && BLADED[a.wpn] && a.sSw > .6 ? swing() : P.windSeq ? pickArr(P.windSeq, wt) : metaSeq(P.wind ?? m.wind) ? pickArr(metaSeq(P.wind ?? m.wind), wt) : 0;
    drive = -.055 * wt * wt; hem = .03 * wt;
  }
  else if (pose === 'strike') {
    const st = a.act ? clamp((a.act.t - (a.act.wind || 0)) / Math.max((a.act.dur || .35) - (a.act.wind || 0), .12), 0, 1) : .5;
    f = P.swing && !free && BLADED[a.wpn] && a.sSw !== undefined ? swing() : P.strikeSeq ? pickArr(P.strikeSeq, st) : metaSeq(P.strike ?? m.strike) ? pickArr(metaSeq(P.strike ?? m.strike), st) : 0;
    drive = .08 * Math.exp(-st * 4.2); hem = -.065 * Math.sin(Math.min(st * 1.35, 1) * Math.PI);
  }
  else if (pose === 'hurt' || pose === 'dead') {
    const ht = clamp(1 - (a.hurt || 0) / .28, 0, 1), hk = pose === 'hurt' ? clamp((a.hurt || .2) / .28, 0, 1) : 0;
    f = pickArr(metaSeq(P.hurt ?? m.hurt ?? 0), ht);
    drive = -.065 * hk; hem = .045 * hk;
  }
  else { f = P.front && a.dir === 'front' ? P.front : P.back && a.dir === 'back' ? P.back : armed ? (a.wa < .8 ? P.low : P.ready) : rest ? P.front : P.idle; hem = .012 * Math.sin(a.animT * 2.4 + a.x); }   // 平时露正脸，备战时侧身
  if (pose === 'idle' && motion?.form === undefined && !a.act) squash += Math.sin(a.animT * 2.1 + a.x) * .005;
  let yy = y;
  const fall = pose === 'dead' && a.fall;
  if (fall) {
    // 先屈膝，肩背跟着落下。脚边与肩背各有自己的接触阴影。
    const t = fall.turn || 0;
    yy += .085 * t * s;
    drive = -.065 * (1 - t);
    hem = .058 * (1 - t);
  } else if (pose === 'dead') {
    rot = -1.45 * clamp((a.deadT || 0) * 4, 0, 1);
    yy += .1;
  }
  const push = recoil(a), side = push ? Math.cos(a.impact.dir) * (a.face || 1) * push : 0;
  const depth = push ? Math.sin(a.impact.dir) * push : 0;
  drive += side;
  hem -= side * .48;
  const flash = (a.flash || 0) * (a.impact || fall ? REACTION.minFlash : 1);
  // 姿势之间平滑过渡。出招、受击的姿态全靠动作帧与细微躯干/衣摆惯性，不把整张图歪过去
  const blend = (prev, next, rate) => reset || dt == null ? next :
    lerp(prev ?? next, next, 1 - Math.exp(-dt * rate));
  squash = a.sSq = blend(a.sSq, squash, pose === 'strike' ? 38 : 24);
  squash += Math.abs(depth) * .32;
  const driveOut = a.sDr = motion ? drive : blend(a.sDr, drive, pose === 'strike' ? 32 : 18);
  const hemOut = a.sHm = blend(a.sHm, hem, 14);
  const ax = a.x + (a.jx || 0);
  const sp = { x: ax, y: yy - 12 * k * TALL * STRETCH, ground: y0, z: a.z, w: 640 * k, h: 512 * k * TALL, face, upright: 1 - (fall?.turn || 0), uv: [(f % m.cols) / m.cols, 1 - (Math.floor(f / m.cols) + 1) / m.rows, 1 / m.cols, 1 / m.rows], tint: a.dye, flash, fall, alpha: a.alpha ?? 1, squash, rot, hem: hemOut, drive: driveOut, glow: a.glow || 0 };
  sp.axis = frameAxis(key, m, f);
  if (motion?.pace) sp.pace = motion.pace;
  if (hero && !fall && !a.shade) {
    sp.cel=heroFrame(m,f,motion);
    if (sp.cel) {
      sp.oblique=!!(motion?.transfer || m.oblique?.[motion?.oblique]?.[f]);
      const [dx=0,dy=0,dz=0]=motion?.step||[];
      sp.step=[dx,dy,dz,sp.cel.pad||0];
    }
  }
  view.sprite(key, sp);
  if (fall) {
    if (fall.weapon) drawDrop(view, a, fall, s);
    const turn = fall.turn || 0;
    const contact = (a.alpha ?? 1) * clamp(1 - (a.air || 0) * 2, .12, 1);
    for (let i = 0; i < 3; i++) {
      const reach = (.2 + i * .61) * s * turn;
      view.contact(ax + reach * fall.dx, a.z + reach * fall.dz, .47 * s, .34 * s,
        contact * (i ? turn * .77 : .62));
    }
  } else if (sp.cel) {
    footfall(view,sp,s,k,TALL,a.air||0);
  } else if (!a.shade) { const air = clamp(1 - (a.air || 0) * .5, .2, 1) * (a.alpha ?? 1), wide = pose === 'dead' ? 1.1 : pose === 'strike' || pose === 'run' ? .72 : .5; view.contact(ax, a.z - .15, wide * s, .25 * s, .78 * air, true); if (pose !== 'dead') view.contact(ax, a.z - .13, .3 * s, .15 * s, .95 * air); }
  a.hx = ax; a.hy = yy + 1.1; a.hz = a.z;
  const w = a.wpn;
  const other = w && (free || motion?.free) && (m.off?.[f] || HOLD.off[f-P.windSeq[0]]);
  const h = other || sp.cel?.hand || HAND[key]?.[f] || m.hand?.[f] || HAND[key]?.[0];
  if (pose === 'dead' || !h) return;
  const [gx, gy] = gripPoint(sp, motion?.mount || h);
  a.hx = ax + face * gx * k;
  a.hy = yy + gy * k * TALL * STRETCH;
  if (w) {
    const tex = WTEX[w], im = tex.image;
    let L = WLEN[w] * s * (motion?.extension ?? 1);
    const arm = BLADED[w] && h[2] !== undefined ? h[2] + sp.axis[3] : undefined;
    // 兵器的角度由小臂决定：平时与小臂成一个自然的夹角，挥动时也不超过手腕能转的范围
    const to = arm === undefined ? (a.dashT ? REST[w] : a.wa ?? REST[w]) : arm + (a.sSw === undefined ? WRIST.rest : clamp(wrap(a.sSw - arm), WRIST.back, WRIST.on));
    // 举刀、收刀走一段弧，不会一帧跳到位；转身和换兵器时直接到位
    const gesture = other ? HOLD.carry[w].side : motion ? motionAngle(m, motion, arm, WRIST) : undefined;
    let target = gesture ?? blend(a.sWa, arm === undefined || a.sWa === undefined || reset ?
      to : a.sWa + wrap(to - a.sWa), pose === 'strike' ? 70 : 20);
    if (motion?.bind && motion.index!==0 && motion.form!==3)
      target += (motion.form===1 ? 1 : -1)*EXCHANGE.contactAngle*motion.bind;
    const hx = a.hx, hy = a.hy;
    const grip = GRIP[w] ?? .13;   // 握点在兵器上的位置
    // 持剑时手低于剑长，纵深方向的剑身按步态投影，不随每一帧的手高伸缩。
    if (hero && w==='sword' && !other && !a.act && !motion?.mount &&
        (motion?.rest || motion?.moving || motion?.brake)) {
      const step = motion.dir==='side' && !motion.oblique && motion.moving;
      const depth=motion.oblique ? 'front' : motion.dir;
      const length = step ? (pose==='run' ? LOW_SWORD.run : LOW_SWORD.walk) :
        motion.moving && pose==='walk' ? LOW_SWORD.depthWalk : LOW_SWORD.projection[depth];
      if (step && arm!==undefined && !motion.trailing) {
        const { follow, maxTurn } = LOW_SWORD;
        target += clamp(wrap(arm-target)*follow,-maxTurn,maxTurn);
      }
      L = Math.min(L, WLEN[w]*s*length);
    }
    const ang = a.sWa = !motion?.mount && (hero || foe) ? aboveGround(w, (hy - y0)/STRETCH, L, grip, target) : target;
    const back = a.wback || motion?.behind || other ? -HOLD.layer : HOLD.layer;
    const side = w === 'bow' && (motion?.dir === 'front' || other) ? -face : face;
    const idle = hero && !(a.combatT > 0 || a.guard || a.act);
    const uv = w === 'sword' ? (motion?.mount ? swordUV.back : back<0 ? swordUV.loose : sp.cel && !other ? swordUV.palm : swordUV.held)
      : back<0 ? looseUV : heldUV;
    weaponBatch(view, w, tex, idle).add({
      x: hx - side * Math.sin(ang) * L * grip, y: hy - Math.cos(ang) * L * grip * STRETCH,
      ground: y0, z: a.z, dz: back, w: WLEN[w] * s * im.width / (im.height * uv[3]) * (motion?.mount ? TRAIL.width : 1),
      lightX: hero ? ax : undefined, bend: motion?.pull ? motion.pull / HOLD.string.span : 0,
      uv, h: L, face: side, upright: 1, rot: ang, alpha: a.alpha ?? 1, flash, glow: a.wglow || 0,
    });
    if (hero && motion?.brace) bladeGlint(view.fx,a,motion,hx,hy,a.z,ang,L,side,STRETCH);
    if (motion?.nock) drawNockedArrow(view.fx, a, -ang, motion.pull, face);
    if (motion?.blade && !a.shade) bladeEdge(view.fx, motion, sp, w, hx, hy, ang, L, grip, s);
    // 提示光和脱手第一帧都沿用实际兵器中点。弓把在正中，刀柄更靠下。
    const middle = L * (.5 - grip);
    a.hx = hx + side * Math.sin(ang) * middle;
    a.hy = hy + Math.cos(ang) * middle * STRETCH;
  }
}
export { lerp };

// 兵器脱手后沿自身轨迹抛落，重心在刀身中段。跟随战斗时间，停帧和慢动作一致。
function drawDrop(view, a, fall, scale) {
  const w = fall.weapon, spec = FALL.weapon, tex = WTEX[w.id];
  if (!tex) return;
  const t = clamp(a.deadT / fall.style.land, 0, 1);
  const b = clamp((a.deadT - fall.style.land) / FALL.settle, 0, 1);
  const alpha = (a.alpha ?? 1) * (1 - clamp((a.deadT - spec.fade) / FALL.settle, 0, 1));
  if (!alpha) return;
  const k = 1 - (1 - t) ** 2;
  const x = lerp(w.x, w.endX, k), z = lerp(w.z, w.endZ, k);
  const floor = view.ground(x, z);
  const L = WLEN[w.id] * scale;
  const rise = spec.lift * 4 * t * (1 - t) + spec.bounce * Math.sin(b * Math.PI);
  const rot = w.ang + wrap(Math.PI / 2 - w.ang) * k - .09 * Math.sin(b * Math.PI);
  const ground = floor + .09 * scale;
  const y = Math.max(ground + Math.abs(Math.cos(rot)) * L * .5 * STRETCH, lerp(w.y, ground, t * t)) + rise;
  const uv = w.id === 'sword' ? swordUV.loose : looseUV;
  view.batch('wpn_' + w.id, { tex, cap: 32 }).add({
    x: x - w.face * Math.sin(rot) * L * .5, y: y - Math.cos(rot) * L * STRETCH * .5,
    z, ground: floor, upright: 1, face: w.face, rot, alpha, w: L * tex.image.width / (tex.image.height * uv[3]), h: L, uv, loose: true,
  });
  if (t > .8) view.contact(x, z, L * .43, .12, (t - .8) * 2.6 * alpha);
}
