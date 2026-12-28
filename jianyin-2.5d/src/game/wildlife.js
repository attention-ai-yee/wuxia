// 鸟雀虫蝶。只看不碰：不挡路，不存档，也不影响打斗。
import * as THREE from 'three';
import { clamp, lerp, rng } from '../engine/common.js';
import { WILD, BIRD, SCARE, FLOCK, OVER, BUG } from '../data/wildlife.js';

const KEY = 'wild', CAP = 32, W = 1024, H = 768, INK = '#3a302a', TAU = Math.PI * 2;
// 图集里每种鸟虫的行位和格子大小
const CELL = {
  sparrow: [0, 128, 128], crow: [128, 128, 128], crane: [256, 256, 192], goose: [448, 256, 192],
  butterfly: [640, 128, 128], dragonfly: [640, 128, 128, 3],
};
const UV = {};
for (const k in CELL) {
  const [y, w, h, skip = 0] = CELL[k];
  UV[k] = Array.from({ length: W / w - skip }, (_, i) => [(i + skip) * w / W, 1 - (y + h) / H, w / W, h / H]);
}
const STAND = 0, PECK = 1, LOOK = 2, HOP = 3, FOLD = 7;
const FLAP = [4, 5, 6, 5], SOAR = [0, 1, 2, 3, 2, 1];

// ---------- 画图集 ----------
const COAT = {
  sparrow: { back: '#8a5c38', wing: '#6f4a30', bar: '#d9c4a0', belly: '#ddcfb4', cap: '#7b452b', cheek: '#eadfc9', tail: '#574034', beak: '#3a302b', leg: '#8d6248' },
  crow: { back: '#3b3a42', wing: '#2b2b33', bar: '#565866', belly: '#45444c', cap: '#33323a', cheek: '#45444e', tail: '#26252c', beak: '#1f1d20', leg: '#2c292a' },
  crane: { back: '#efece2', wing: '#f3f0e7', dark: '#38353a', neck: '#4a464a', head: '#4a464a', crown: '#b23a2a', beak: '#8b8562', leg: '#4b4744', tail: '#cfcbc0' },
  goose: { back: '#96836c', wing: '#8b7862', dark: '#51463d', neck: '#6d5b4a', head: '#5f4e40', beak: '#c08142', tail: '#e4dccb' },
};

function shape(g, draw, fill, width = 3.6) {
  g.beginPath();
  draw();
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (width) {
    g.lineWidth = width;
    g.strokeStyle = INK;
    g.stroke();
  }
}

function line(g, pts, color, width) {
  g.beginPath();
  pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p));
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

/** 翅膀从肩到梢画前缘，后缘是一排羽尖。root 是翅根前后两点。 */
function wing(g, [ax, ay], [bx, by], [tx, ty], bow, color, dark, feathers, width) {
  const mx = (ax + tx) / 2 + bow[0], my = (ay + ty) / 2 + bow[1];
  const cx = (bx + tx) / 2 + bow[0] * .2, cy = (by + ty) / 2 + bow[1] * .2;
  const back = t => [lerp(lerp(tx, cx, t), lerp(cx, bx, t), t), lerp(lerp(ty, cy, t), lerp(cy, by, t), t)];
  const path = () => {
    g.moveTo(ax, ay);
    g.quadraticCurveTo(mx, my, tx, ty);
    for (let i = 1; i <= feathers; i++) {
      const p = back(i / feathers), q = back((i - .55) / feathers), out = 7 * (1 - i / feathers) + 2;
      g.quadraticCurveTo(q[0] - out, q[1], p[0], p[1]);
    }
  };
  shape(g, path, color, width);
  g.save();
  g.beginPath();
  path();
  g.closePath();
  g.clip();
  g.beginPath();
  g.moveTo(tx, ty);
  g.quadraticCurveTo(cx, cy, bx, by);
  g.lineWidth = Math.hypot(tx - ax, ty - ay) * .42;
  g.strokeStyle = dark;
  g.stroke();
  g.globalAlpha = .55;
  for (let i = 1; i < feathers; i++) {
    const p = back(i / feathers), k = i / feathers;
    line(g, [p, [lerp(mx, ax, k), lerp(my, ay, k)]], INK, width * .45);
  }
  g.restore();
}

function songbird(g, c, f, crow) {
  const fly = f >= 4, dip = f === PECK ? 1 : f === HOP ? .25 : 0;
  g.save();
  if (fly) {
    const far = [[62, 8], [36, 26], [38, 78]][f - 4], near = [[30, 14], [18, 72], [44, 120]][f - 4];
    if (far) wing(g, [80, 56], [54, 58], far, [10, -4], c.wing, c.tail, 4, 4);
    shape(g, () => { g.moveTo(48, 58); g.lineTo(8, 56); g.lineTo(6, 66); g.lineTo(12, 74); g.lineTo(50, 72); }, c.tail, 4);
    shape(g, () => g.ellipse(68, 64, 31, 15, -.06, 0, TAU), c.back);
    g.save(); g.beginPath(); g.ellipse(68, 64, 29, 13, -.06, 0, TAU); g.clip(); g.fillStyle = c.belly; g.fillRect(30, 67, 90, 20); g.restore();
    head(g, c, 99, 55, 0, crow);
    if (near) {
      wing(g, [84, 60], [52, 66], near, [12, -2], c.wing, c.tail, 4, 4);
      line(g, [[72, 62], [lerp(72, near[0], .55), lerp(62, near[1], .55)]], c.bar, 4);
    } else shape(g, () => g.ellipse(58, 60, 28, 9, .06, 0, TAU), c.wing, 4);
    g.restore();
    return;
  }
  // 站着时前后两条腿错开，低头时以腿为轴往前倾
  const bend = f === HOP ? 6 : 0;
  line(g, [[56, 98], [54 - bend, 122], [66 - bend, 123]], INK, 8);
  line(g, [[68, 98], [70 - bend, 122], [82 - bend, 123]], INK, 8);
  line(g, [[56, 98], [54 - bend, 121]], c.leg, 4);
  line(g, [[68, 98], [70 - bend, 121]], c.leg, 4);
  g.translate(62, 100);
  g.rotate(dip * .5 - (f === LOOK ? .16 : 0));
  g.translate(-62, -100);
  shape(g, () => { g.moveTo(40, 72); g.lineTo(6, 64); g.lineTo(3, 74); g.lineTo(8, 82); g.lineTo(38, 90); }, c.tail);
  const body = () => { g.moveTo(26, 78); g.bezierCurveTo(40, 52, 74, 46, 94, 60); g.bezierCurveTo(104, 84, 88, 106, 62, 106); g.bezierCurveTo(44, 106, 32, 94, 26, 78); };
  shape(g, body, c.back);
  g.save(); g.beginPath(); body(); g.closePath(); g.clip();
  g.fillStyle = c.belly; g.beginPath(); g.ellipse(78, 99, 42, 21, -.42, 0, TAU); g.fill(); g.restore();
  // 收拢的翅膀压在身侧，一道浅色翅斑
  shape(g, () => { g.moveTo(80, 66); g.bezierCurveTo(84, 86, 56, 94, 16, 82); g.bezierCurveTo(34, 74, 48, 58, 80, 66); }, c.wing, 4);
  line(g, [[74, 74], [58, 84]], c.bar, 5);
  line(g, [[52, 72], [30, 80]], INK, 2.5);
  head(g, c, f === LOOK ? 88 : 92, dip === 1 ? 60 : 50, dip * .55, crow);
  g.restore();
}

function head(g, c, x, y, turn, crow) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  if (crow) g.scale(.86, .82);
  const beak = crow ? 27 : 15, thick = crow ? 7 : 6;
  shape(g, () => { g.moveTo(12, -thick); g.lineTo(16 + beak, 3); g.lineTo(12, thick + 2); }, c.beak, 3);
  shape(g, () => g.ellipse(0, 0, 19, 17, 0, 0, TAU), c.cheek);
  g.save(); g.beginPath(); g.ellipse(0, 0, 17, 15, 0, 0, TAU); g.clip();
  g.fillStyle = c.cap; g.fillRect(-20, -20, 42, 17);
  if (!crow) { g.fillStyle = INK; g.fillRect(6, 5, 14, 14); }
  g.restore();
  g.fillStyle = '#17120f'; g.beginPath(); g.arc(7, -2, 3.6, 0, TAU); g.fill();
  g.fillStyle = '#e8e2d2'; g.beginPath(); g.arc(8, -3.4, 1.3, 0, TAU); g.fill();
  g.restore();
}

/** 镜头在高处往下看，远翅伸向画面上方，近翅压在身前。 */
function longbird(g, c, f, goose) {
  const far = [[104, 8], [84, 14], [70, 34], [84, 62]][f], near = [[66, 28], [44, 126], [66, 156], [100, 178]][f];
  const nose = goose ? 206 : 226;
  if (!goose) { line(g, [[84, 104], [12, 113]], c.leg, 6); }
  wing(g, [146, 92], [100, 96], far, [24, -4], c.wing, c.dark, 7, 4);
  shape(g, () => { g.moveTo(94, 90); g.lineTo(58, 96); g.lineTo(54, 104); g.lineTo(62, 112); g.lineTo(98, 110); }, c.tail, 4);
  // 颈先描墨边再上色，和身子连成一笔
  const neck = [[150, 98], [176, 96], [nose - 16, 90]];
  line(g, neck, INK, goose ? 20 : 15);
  line(g, neck, c.neck, goose ? 13 : 8);
  shape(g, () => g.ellipse(122, 100, 41, 16, -.05, 0, TAU), c.back, 4);
  if (!goose) line(g, [[146, 98], [166, 96]], c.back, 9);
  shape(g, () => { g.moveTo(nose - 4, 84); g.lineTo(nose + (goose ? 17 : 27), 91); g.lineTo(nose - 4, 95); }, c.beak, 3);
  shape(g, () => g.ellipse(nose - 10, 89, 12, 8.5, .1, 0, TAU), c.head, 3.5);
  if (c.crown) { g.fillStyle = c.crown; g.beginPath(); g.ellipse(nose - 9, 83.5, 8, 4, .1, 0, TAU); g.fill(); }
  wing(g, [148, 100], [100, 106], near, [24, 4], c.wing, c.dark, 7, 4);
}

function butterfly(g, f) {
  const k = [1, .66, .24][f];
  for (const side of [-1, 1]) {
    g.save();
    g.translate(64, 66);
    g.rotate(.18);
    g.scale(side * k, 1);
    shape(g, () => { g.moveTo(2, 0); g.bezierCurveTo(14, -52, 56, -60, 56, -34); g.bezierCurveTo(56, -10, 26, 4, 2, 4); }, '#f6efdc', 8);
    shape(g, () => { g.moveTo(2, 4); g.bezierCurveTo(34, 2, 48, 18, 40, 36); g.bezierCurveTo(30, 52, 8, 34, 2, 8); }, '#efe2c2', 8);
    g.fillStyle = '#5a4636'; g.beginPath(); g.ellipse(42, -36, 7, 7, 0, 0, TAU); g.fill();
    g.restore();
  }
  line(g, [[70, 42], [58, 94]], INK, 9);
}

function dragonfly(g, f) {
  const lift = f ? 13 : -9;
  for (const [x, dx] of [[82, 5], [70, -13]]) for (const side of [-1, 1]) {
    const y = 64 + side * (44 + side * lift * .4);
    shape(g, () => { g.moveTo(x, 64); g.quadraticCurveTo(x + dx + 13, (64 + y) / 2, x + dx + 5, y); g.quadraticCurveTo(x + dx - 11, y, x - 9, 64); }, '#d5e0dc', 4);
  }
  line(g, [[84, 64], [12, 70]], INK, 13);
  line(g, [[82, 64], [14, 70]], '#a4472c', 7);
  shape(g, () => g.ellipse(80, 64, 15, 10, 0, 0, TAU), '#8c3e2a', 4);
  shape(g, () => g.ellipse(98, 64, 9, 9, 0, 0, TAU), '#4d5a3c', 4);
}

let sheet;
/** 读条时画好一次，和兵器贴图一样交给 view.warm 预热。 */
export function wildSheet() {
  if (sheet) return sheet;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.lineCap = g.lineJoin = 'round';
  const cell = (kind, i, draw) => {
    const [y, w, h, skip = 0] = CELL[kind];
    g.save();
    g.beginPath(); g.rect((i + skip) * w + 1, y + 1, w - 2, h - 2); g.clip();
    g.translate((i + skip) * w, y);
    // 四周留白，嘴尖和翅尖不碰格子边
    if (w === 128) { g.translate(8, 14); g.scale(.88, .88); }
    draw();
    g.restore();
  };
  for (let i = 0; i < 8; i++) {
    cell('sparrow', i, () => songbird(g, COAT.sparrow, i, false));
    cell('crow', i, () => songbird(g, COAT.crow, i, true));
  }
  for (let i = 0; i < 4; i++) {
    cell('crane', i, () => longbird(g, COAT.crane, i, false));
    cell('goose', i, () => longbird(g, COAT.goose, i, true));
  }
  for (let i = 0; i < 3; i++) cell('butterfly', i, () => butterfly(g, i));
  for (let i = 0; i < 2; i++) cell('dragonfly', i, () => dragonfly(g, i));
  sheet = new THREE.CanvasTexture(c);
  sheet.colorSpace = THREE.NoColorSpace;
  sheet.anisotropy = 4;
  return sheet;
}

// ---------- 行为 ----------
const between = (r, [a, b]) => a + r() * (b - a);

function begin(map) {
  const spec = WILD[map.id] || {}, r = rng(map.seed * 911 + 47);
  const bird = () => ({ mode: 'off', x: 0, y: 0, z: 0, gy: 0, face: 1, f: 0, t: 0, dur: 0, delay: 0, vx: 0, vz: 0, vy: 0, ph: r(), tx: 0, tz: 0, sx: 0, sy: 0, sz: 0, act: STAND });
  return {
    map, r, fresh: true, t: 0,
    flocks: (spec.flocks || []).map(([kind, n]) => ({ kind, birds: Array.from({ length: n }, bird), wait: 0, x: 0, z: 0, on: false })),
    over: spec.over && { kind: spec.over[0], birds: Array.from({ length: spec.over[1] }, bird), wait: between(r, OVER.first), on: false },
    bugs: (spec.bugs || []).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => ({ ...bird(), kind, tint: kind === 'butterfly' ? BUG.tints[i % BUG.tints.length] : undefined, hx: 0, hz: 0, hy: 0 }))),
    blooms: map.props.filter(p => p.k === 'bush' || p.k === 'peach'),
  };
}

const apart = (list, x, z, d) => {
  for (const q of list) if (!q.dead && !q.hidden && Math.abs(q.x - x) < d && Math.abs(q.z - z) < d) return false;
  return true;
};
const open = (g, x, z) => g.walkable(x, z) && !g.solidAt(x, z);

/** 树冠和屋檐在画面上会盖住身后一段地面，落在那里看不见。 */
const hidden = (map, x, z) => map.props.some(p => p.H > 2 && p.z > z - .3 && p.z - z < p.H * 1.8 && Math.abs(p.x - x) < p.w * .5 + .6);

/** 找一块空地落脚。人多或挤在屋檐下就换一处。 */
function settle(g, w, flock, fly) {
  const { r } = w, p = g.player, spec = BIRD[flock.kind];
  for (let i = 0; i < FLOCK.tries; i++) {
    const a = r() * TAU, d = between(r, [FLOCK.min, FLOCK.max]);
    const x = p.x + Math.cos(a) * d, z = p.z - 1 + Math.sin(a) * d * .7;
    if (Math.hypot(x - p.x, z - p.z) < FLOCK.min - .8 || !open(g, x, z) || !apart(g.foes, x, z, FLOCK.foe) || !apart(g.npcs, x, z, SCARE.npc + 1.2)) continue;
    if (i < FLOCK.tries - 2 && hidden(w.map, x, z)) continue;
    if (w.flocks.some(q => q !== flock && q.on && Math.hypot(q.x - x, q.z - z) < 4)) continue;
    flock.x = x; flock.z = z; flock.on = true;
    const side = r() < .5 ? -1 : 1;
    for (const b of flock.birds) {
      b.mode = 'off';
      for (let k = 0; k < 5 && b.mode === 'off'; k++) {
        const u = r() * TAU, l = Math.sqrt(r()) * spec.spread;
        b.tx = x + Math.cos(u) * l; b.tz = z + Math.sin(u) * l;
        if (open(g, b.tx, b.tz)) b.mode = 'land';
      }
      if (b.mode === 'off') continue;
      b.gy = g.view.ground(b.tx, b.tz);
      b.delay = r() * .9; b.t = 0; b.dur = FLOCK.from / spec.speed * (.95 + r() * .15);
      b.sx = b.x = b.tx + side * FLOCK.from; b.sz = b.z = b.tz - 3 + r() * 3;
      b.sy = b.y = b.gy + FLOCK.high * (.8 + r() * .4);
      b.face = -side;
      if (!fly) { b.x = b.tx; b.z = b.tz; b.y = b.gy; rest(b, r); b.t = r(); if (r() < .5) b.face *= -1; }
    }
    return true;
  }
  return false;
}

function rest(b, r) {
  const k = r();
  b.mode = 'ground'; b.t = 0;
  b.act = k < .45 ? PECK : k < .7 ? HOP : k < .85 ? LOOK : STAND;
  b.dur = b.act === HOP ? .2 : .5 + r() * 1.1;
  b.y = b.gy;
}

/** 有人走近或动手就算惊动，返回吓到它的那一方。 */
function threat(g, x, z) {
  const p = g.player, d = Math.hypot(p.x - x, p.z - z);
  if (d < SCARE.near || p.combatT > 0 && d < SCARE.fight) return p;
  for (const f of g.foes) if (!f.dead && !f.hidden && !f.dummy && Math.abs(f.x - x) < SCARE.near && Math.hypot(f.x - x, f.z - z) < SCARE.near) return f;
  for (const n of g.npcs) if (Math.abs(n.x - x) < SCARE.npc && Math.hypot(n.x - x, n.z - z) < SCARE.npc) return n;
  return null;
}

function flee(b, from, spec, r) {
  const dx = b.x - from.x, dz = b.z - from.z, d = Math.hypot(dx, dz);
  // 多往左右飞，斜着掠出画面，不直冲镜头
  const a = Math.atan2(dz * .5, dx || (r() < .5 ? -.1 : .1)) + (r() - .5) * SCARE.turn;
  b.mode = 'flee'; b.t = 0;
  b.delay = clamp((d - 1.5) * .06, 0, .3) + r() * SCARE.spread;
  b.vx = Math.cos(a) * spec.speed * (.9 + r() * .2); b.vz = Math.sin(a) * spec.speed;
  b.vy = spec.climb * (.85 + r() * .35);
}

const flap = (b, w, rate) => FLAP[Math.floor((w.t * rate + b.ph) * 4) % 4];

function stepBird(g, w, flock, b, dt) {
  const spec = BIRD[flock.kind], { r } = w;
  if (b.mode === 'land') {
    if ((b.delay -= dt) > 0) return;
    b.t += dt;
    const u = Math.min(1, b.t / b.dur), k = 1 - (1 - u) ** 1.7, h = b.sy - b.gy;
    b.x = lerp(b.sx, b.tx, k); b.z = lerp(b.sz, b.tz, k);
    b.y = b.gy + h * (1 - u) ** 1.35;
    // 小鸟扇几下收一下翅，快落地时张翅减速
    b.f = u > .3 && u < .75 && (b.t * 1.7 + b.ph) % 1 < .3 ? FOLD : flap(b, w, spec.flap);
    if (u >= 1) rest(b, r);
  } else if (b.mode === 'flee') {
    if ((b.delay -= dt) > 0) { b.f = LOOK; return; }
    b.t += dt;
    const go = Math.min(1, .35 + b.t * 1.8);
    b.face = b.vx < 0 ? -1 : 1;
    b.x += b.vx * go * dt; b.z += b.vz * go * dt;
    b.y += b.vy * (.45 + .55 * Math.exp(-b.t * .9)) * dt;
    b.f = b.t > .9 && (b.t * 1.5 + b.ph) % 1 < .24 ? FOLD : flap(b, w, spec.flap);
    if (Math.abs(b.x - g.view.focus.x) > 21 || b.y - b.gy > FLOCK.gone) b.mode = 'off';
  } else {
    b.t += dt;
    b.f = b.act;
    if (b.act === PECK) b.f = (b.t * 3.4 + b.ph) % 1 < .55 ? PECK : STAND;
    if (b.act === HOP) {
      const u = Math.min(1, b.t / b.dur);
      if (b.tx !== b.x || b.tz !== b.z) { b.x = lerp(b.sx, b.tx, u); b.z = lerp(b.sz, b.tz, u); }
      b.y = b.gy + Math.sin(u * Math.PI) * spec.size * .22;
    }
    if (b.t < b.dur) return;
    rest(b, r);
    if (b.act !== HOP) return;
    const back = Math.hypot(b.x - flock.x, b.z - flock.z) > spec.spread;
    const a = back ? Math.atan2(flock.z - b.z, flock.x - b.x) : r() * TAU, x = b.x + Math.cos(a) * spec.hop, z = b.z + Math.sin(a) * spec.hop * .7;
    b.sx = b.tx = b.x; b.sz = b.tz = b.z;
    if (open(g, x, z)) { b.tx = x; b.tz = z; b.gy = g.view.ground(x, z); if (Math.abs(x - b.x) > .05) b.face = x < b.x ? -1 : 1; }
  }
}

function stepFlock(g, w, flock, dt) {
  const p = g.player, { r } = w;
  if (!flock.on) {
    if ((flock.wait -= dt) > 0 || p.combatT > 0) return;
    flock.wait = FLOCK.retry;
    settle(g, w, flock, !w.fresh);
    return;
  }
  if (Math.hypot(p.x - flock.x, p.z - flock.z) > FLOCK.lost) { flock.on = false; flock.wait = FLOCK.retry; return; }
  let scare = null;
  for (const b of flock.birds) if ((b.mode === 'ground' || b.mode === 'land') && (scare = threat(g, b.mode === 'land' ? b.tx : b.x, b.mode === 'land' ? b.tz : b.z))) break;
  let left = 0;
  for (const b of flock.birds) {
    // 一只惊了，整群跟着起飞
    if (scare && (b.mode === 'ground' || b.mode === 'land')) {
      if (b.mode === 'land' && b.delay > 0) b.mode = 'off';
      else flee(b, scare, BIRD[flock.kind], r);
    }
    if (b.mode !== 'off') { stepBird(g, w, flock, b, dt); left++; }
  }
  if (!left) { flock.on = false; flock.wait = between(r, FLOCK.wait); }
}

function stepOver(g, w, o, dt) {
  const F = g.view.focus, spec = OVER[o.kind], { r } = w;
  if (!o.on) {
    if ((o.wait -= dt) > 0) return;
    o.on = true;
    const side = r() < .5 ? -1 : 1, z = F.z + r() * 2 - .5, drift = (r() - .5) * .5;
    o.birds.forEach((b, i) => {
      // 雁排成人字，鹤一前一后
      const row = Math.ceil(i / 2), wide = i % 2 ? -1 : 1;
      b.mode = 'over'; b.t = 0; b.face = -side;
      b.x = F.x + side * (OVER.edge + row * spec.size * 1.05); b.z = z + wide * row * spec.size * .62;
      b.gy = F.y; b.sy = F.y + spec.high + r() * .5; b.vx = -side * spec.speed; b.vz = drift;
      b.ph = i * .17 + r() * .06;
    });
    return;
  }
  let left = 0;
  for (const b of o.birds) {
    if (b.mode === 'off') continue;
    b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt;
    const beat = b.t * spec.flap + b.ph, long = (beat / 4) % 1;
    b.f = long > 1 - spec.glide ? 1 : SOAR[Math.floor(beat * 6) % 6];
    b.y = b.sy + Math.sin(beat * TAU) * .09;
    if ((b.x - F.x) * b.vx > 0 && Math.abs(b.x - F.x) > OVER.edge + 4 || b.t > 20) b.mode = 'off'; else left++;
  }
  if (!left) { o.on = false; o.wait = between(r, OVER.wait); }
}

function stepBug(g, w, b, dt) {
  const spec = BUG[b.kind], { r } = w, p = g.player, v = g.view, water = w.map.water;
  if (b.mode === 'off') {
    if ((b.delay -= dt) > 0) return;
    b.delay = BUG.retry;
    for (let i = 0; i < BUG.tries && b.mode === 'off'; i++) {
      let x = p.x + (r() - .5) * 2 * BUG.range, z = p.z - 1.5 + (r() - .5) * 1.4 * BUG.range, y;
      if (b.kind === 'dragonfly') {
        if (!water || v.ter.height(x, z) > water.y - .2) continue;
        y = water.y;
      } else {
        const n = w.blooms.length, k = Math.floor(r() * n);
        let q;
        for (let j = 0; j < n && !q; j++) {
          const o = w.blooms[(k + j) % n];
          if (Math.abs(o.x - p.x) < BUG.range && Math.abs(o.z - p.z) < BUG.range * .7) q = o;
        }
        if (!q) break;
        x = q.x + (r() - .5); z = q.z + .5; y = v.ground(x, z);
      }
      b.hx = b.x = b.tx = x; b.hz = b.z = b.tz = z; b.gy = y;
      b.y = b.hy = y + lerp(spec.low, spec.high, r()); b.mode = 'bug'; b.dur = 0;
    }
    return;
  }
  if (Math.hypot(b.hx - p.x, b.hz - p.z) > BUG.lost) { b.mode = 'off'; b.delay = 0; return; }
  const shy = Math.hypot(b.x - p.x, b.z - p.z) < BUG.shy;
  if ((b.dur -= dt) < 0 || shy && b.dur < 5) {
    const a = shy ? Math.atan2(b.z - p.z, b.x - p.x) : r() * TAU, l = spec.roam * (shy ? 1.4 : .3 + r() * .7);
    const x = (shy ? b.x : b.hx) + Math.cos(a) * l, z = (shy ? b.z : b.hz) + Math.sin(a) * l * .6;
    b.dur = shy ? 6 : .7 + r() * 1.5;
    if (b.kind === 'butterfly' || v.ter.height(x, z) < water.y) { b.tx = x; b.tz = z; if (Math.abs(x - b.x) > .1) b.face = x < b.x ? -1 : 1; }
    b.hy = b.gy + lerp(spec.low, spec.high, r());
  } else if (b.dur > 5 && !shy) b.dur = 1;
  // 水边的虫疾冲后悬停，蝴蝶飘着走
  const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz), step = Math.min(d, spec.speed * (shy ? 1.8 : 1) * dt * Math.min(1, .15 + d * 1.6));
  if (d > .001) { b.x += dx / d * step; b.z += dz / d * step; }
  b.y = lerp(b.y, b.hy + Math.sin(w.t * 5.2 + b.ph * 9) * (b.kind === 'butterfly' ? .1 : .015), 1 - Math.exp(-dt * 4));
  const beat = w.t * spec.flap + b.ph;
  b.f = b.kind === 'butterfly' ? [0, 1, 2, 1][Math.floor(beat * 4) % 4] : Math.floor(beat * 2) % 2;
}

// ---------- 绘制 ----------
const row = { x: 0, y: 0, z: 0, ground: 0, w: 0, h: 0, face: 1, uv: null, tint: undefined, rot: 0 };
function put(batch, kind, b, size, tilt = 0) {
  const [, w, h] = CELL[kind];
  row.w = size; row.h = size * h / w;
  row.x = b.x; row.y = b.y; row.z = b.z; row.ground = b.gy;
  row.face = b.face; row.uv = UV[kind][b.f]; row.tint = b.tint; row.rot = tilt;
  batch.add(row);
}

const objectRandom = rng(70233);
/** 首次绘制和同图重进都会新建批次。对象标识另走一条随机序列，敌招和掉落不受影响。 */
function sheetBatch(v) {
  if (v.dyn?.[KEY]) return v.dyn[KEY];
  const saved = Math.random;
  try {
    Math.random = objectRandom;
    return v.batch(KEY, { tex: sheet, cap: CAP });
  } finally {
    Math.random = saved;
  }
}

export function wildlife(g, dt) {
  const v = g.view;
  if (v.wild?.map !== g.map) v.wild = begin(g.map);
  const w = v.wild;
  if (dt) {
    dt = Math.min(dt, .1);
    w.t += dt;
    for (const flock of w.flocks) stepFlock(g, w, flock, dt);
    if (w.over) stepOver(g, w, w.over, dt);
    for (const b of w.bugs) stepBug(g, w, b, dt);
    w.fresh = false;
  }
  const batch = sheetBatch(v);
  for (const { kind, birds } of w.flocks) for (const b of birds) {
    if (b.mode === 'off' || b.mode === 'land' && b.delay > 0) continue;
    const { size } = BIRD[kind], air = b.y - b.gy;
    put(batch, kind, b, size, b.mode === 'flee' && b.delay <= 0 ? -.3 * b.face : 0);
    if (air < .5) v.contact(b.x, b.z, size * .42, size * .22, .5 * (1 - air * 2));
  }
  if (w.over?.on) for (const b of w.over.birds) if (b.mode !== 'off') put(batch, w.over.kind, b, OVER[w.over.kind].size);
  for (const b of w.bugs) if (b.mode !== 'off') put(batch, b.kind, b, BUG[b.kind].size);
}
