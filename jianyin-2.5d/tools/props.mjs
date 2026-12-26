// 画没有原画的小物件：木匣、篝火柴堆、五种药材。node tools/props.mjs [预览.png]，输出 assets/world 并登记到 meta.json
// 线稿一律用深褐墨线、先平涂再叠木纹石纹，和原画的画法一致
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'assets/world');
const data = f => 'data:image/webp;base64,' + fs.readFileSync(path.join(out, f)).toString('base64');

async function paint(src) {
  const INK = '#33241a', art = {};
  for (const k in src) { const im = new Image(); im.src = src[k]; await im.decode(); art[k] = im; }
  let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + (b - a) * R();
  const add = (p, ...v) => v.reduce((q, [a, k]) => [q[0] + a[0] * k, q[1] + a[1] * k], p);
  const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; f(g); return c; };
  const poly = (g, p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); };
  const ink = (g, w = 3, c = INK) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  /** 平行四边形的木面：o 左下角，u 横边，v 竖边，n 几块板 */
  const wood = (g, o, u, v, n, [r, gr, b], k) => {
    const at = (s, t) => add(o, [u, s], [v, t]);
    for (let i = 0; i < n; i++) {
      const a = i / n, z = (i + 1) / n, m = k * rr(.92, 1.08); poly(g, [at(0, a), at(1, a), at(1, z), at(0, z)]); g.fillStyle = `rgb(${r * m},${gr * m},${b * m})`; g.fill();
      for (let j = 0; j < 9; j++) { const t = a + (z - a) * rr(.08, .92), s0 = rr(0, .5), s1 = s0 + rr(.2, .5), d = rr(-.02, .02); g.beginPath(); g.moveTo(...at(s0, t)); g.quadraticCurveTo(...at((s0 + s1) / 2, t + d), ...at(Math.min(1, s1), t)); ink(g, rr(.8, 1.8), R() < .7 ? 'rgba(52,30,16,.34)' : 'rgba(255,226,170,.25)'); }
      g.beginPath(); g.moveTo(...at(0, z)); g.lineTo(...at(1, z)); ink(g, 2.2, 'rgba(46,28,16,.75)');
    }
    poly(g, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)]); ink(g, 3.4);
  };
  /** 铜件：贴在木面上的一块 */
  const brass = (g, o, u, v, s0, t0, s1, t1, k = 1) => {
    const at = (s, t) => add(o, [u, s], [v, t]), p = [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)]; poly(g, p);
    const q = g.createLinearGradient(...p[3], ...p[1]); q.addColorStop(0, `rgb(${226 * k},${186 * k},${104 * k})`); q.addColorStop(.5, `rgb(${172 * k},${126 * k},${58 * k})`); q.addColorStop(1, `rgb(${118 * k},${82 * k},${38 * k})`); g.fillStyle = q; g.fill(); ink(g, 2.4);
    for (const [a, b] of [[.2, .2], [.8, .8]]) { const c = at(s0 + (s1 - s0) * a, t0 + (t1 - t0) * b); g.beginPath(); g.arc(...c, 3, 0, 7); g.fillStyle = '#f3dca0'; g.fill(); ink(g, 1.2); }
  };
  const chest = make(480, 400, g => {
    const f = [262, 58], s = [124, -84], up = [0, -128], o = [52, 262], p = add(o, [f, 1]), rise = [0, -46], lip = 9;
    // 匣身
    wood(g, o, f, up, 3, [156, 98, 56], 1); wood(g, p, s, up, 3, [156, 98, 56], .66);
    // 匣脚
    for (const [a, u] of [[o, f], [p, s]]) { poly(g, [a, add(a, [u, .16]), add(a, [u, .13], [[0, 14], 1]), add(a, [[0, 14], 1])]); g.fillStyle = '#5a3a22'; g.fill(); ink(g, 2.6); const e = add(a, [u, 1]); poly(g, [e, add(e, [u, -.16]), add(e, [u, -.13], [[0, 14], 1]), add(e, [[0, 14], 1])]); g.fill(); ink(g, 2.6); }
    // 盖子：比匣身略宽一圈
    const c = add(o, [up, 1], [[-lip, 2], 1]), F = [f[0] + lip * 1.6, f[1] + 2], S = [s[0] + lip * 1.2, s[1] - 5], e = add(c, [F, 1]), top = add(c, [rise, 1]);
    g.save(); poly(g, [add(c, [[0, 5], 1]), add(e, [[0, 5], 1]), add(e, [S, 1], [[0, 5], 1]), add(e, [S, 1]), e, c]); g.fillStyle = 'rgba(30,16,8,.55)'; g.fill(); g.restore();
    wood(g, c, F, rise, 1, [172, 110, 64], 1.02); wood(g, e, S, rise, 1, [172, 110, 64], .68); wood(g, top, F, S, 5, [196, 134, 82], 1.04);
    // 铜包角、箍条、锁
    for (const [a, u, k] of [[o, f, 1], [p, s, .72]]) for (const [x0, x1] of [[0, .11], [.89, 1]]) { brass(g, a, u, up, x0, 0, x1, .2, k); brass(g, a, u, up, x0, .8, x1, 1, k); }
    for (const [a, u, k] of [[c, F, 1], [e, S, .72]]) for (const [x0, x1] of [[0, .11], [.89, 1]]) brass(g, a, u, rise, x0, 0, x1, 1, k);
    for (const x of [.24, .72]) { brass(g, c, F, rise, x, 0, x + .055, 1); brass(g, o, f, up, x, 0, x + .055, 1); brass(g, top, F, S, x, 0, x + .055, 1, 1.06); }
    const m = add(o, [f, .5], [up, .82]); g.save(); g.transform(1, f[1] / f[0], 0, 1, m[0], m[1]); g.beginPath(); g.arc(0, 0, 31, 0, 7); const q = g.createRadialGradient(-9, -11, 3, 0, 0, 32); q.addColorStop(0, '#fbe3a4'); q.addColorStop(.5, '#c4933f'); q.addColorStop(1, '#7c5524'); g.fillStyle = q; g.fill(); ink(g, 3); g.beginPath(); g.arc(0, 0, 23, 0, 7); ink(g, 1.4, 'rgba(70,42,16,.8)');
    g.fillStyle = '#8f6a2e'; g.beginPath(); g.roundRect(-9, -42, 18, 40, 4); g.fill(); ink(g, 2.4); g.fillStyle = '#d9ab54'; g.beginPath(); g.roundRect(-17, 2, 34, 24, 5); g.fill(); ink(g, 2.6); g.fillStyle = '#2a190e'; g.beginPath(); g.arc(0, 11, 4, 0, 7); g.fill(); g.fillRect(-1.6, 11, 3.2, 9); g.restore();
    // 盖沿的高光
    g.beginPath(); g.moveTo(...add(top, [F, .02])); g.lineTo(...add(top, [F, .98])); ink(g, 2, 'rgba(255,236,190,.75)');
  });

  /** 一块石头 */
  const stone = (g, x, y, w, h, base, lit) => {
    const n = 9, p = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, k = rr(.98, 1.2); return [x + Math.cos(a) * w * k, y + Math.sin(a) * h * k * (Math.sin(a) > 0 ? .72 : 1)]; });
    const round = () => { g.beginPath(); p.forEach((a, i) => { const b = p[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? g.quadraticCurveTo(...a, ...m) : g.moveTo(...m); }); const b = p[1], m = [(p[0][0] + b[0]) / 2, (p[0][1] + b[1]) / 2]; g.quadraticCurveTo(...p[0], ...m); g.closePath(); };
    round(); const q = g.createLinearGradient(x - w, y - h, x + w * .6, y + h); q.addColorStop(0, lit); q.addColorStop(1, base); g.fillStyle = q; g.fill(); g.save(); g.clip();
    for (let i = 0; i < 12; i++) { const a = x + rr(-w, w), b = y + rr(-h, h); g.beginPath(); g.moveTo(a, b); g.lineTo(a + rr(-14, 14), b + rr(4, 18)); ink(g, rr(.8, 1.8), 'rgba(48,40,34,.36)'); }
    g.restore(); round(); ink(g, 3.2);
  };
  /** 一根带切面的柴 */
  const log = (g, x0, y0, x1, y1, r, char) => {
    const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * r, ny = Math.cos(a) * r; poly(g, [[x0 + nx, y0 + ny], [x1 + nx * .86, y1 + ny * .86], [x1 - nx * .86, y1 - ny * .86], [x0 - nx, y0 - ny]]);
    const q = g.createLinearGradient(x0 - nx, y0 - ny, x0 + nx, y0 + ny); q.addColorStop(0, '#a8764a'); q.addColorStop(1, '#4e3222'); g.fillStyle = q; g.fill();
    const b = g.createLinearGradient(x0, y0, x1, y1); b.addColorStop(.35, 'rgba(24,16,12,0)'); b.addColorStop(.8, `rgba(24,16,12,${char})`); g.fillStyle = b; g.fill(); ink(g, 3.2);
    for (let i = 0; i < 7; i++) { const t = rr(-.75, .75), s = rr(.05, .5), e = s + rr(.15, .45); g.beginPath(); g.moveTo(x0 + (x1 - x0) * s + nx * t, y0 + (y1 - y0) * s + ny * t); g.lineTo(x0 + (x1 - x0) * e + nx * t, y0 + (y1 - y0) * e + ny * t); ink(g, 1.5, 'rgba(38,22,12,.55)'); }
    g.save(); g.translate(x0, y0); g.rotate(a); g.beginPath(); g.ellipse(0, 0, r * .5, r, 0, 0, 7); g.fillStyle = '#d8ac74'; g.fill(); ink(g, 2.8); for (const k of [.68, .36]) { g.beginPath(); g.ellipse(0, 0, r * .5 * k, r * k, 0, 0, 7); ink(g, 1.3, 'rgba(100,62,32,.8)'); } g.restore();
  };
  const campfire = make(480, 330, g => {
    const ring = (from, to) => { for (let i = from; i < to; i++) { const a = i / 11 * 6.283 + .2, d = Math.sin(a); stone(g, 240 + Math.cos(a) * 186, 214 + d * 74, rr(36, 46), rr(28, 36), d < 0 ? '#5c544c' : '#6b6258', d < 0 ? '#8b8175' : '#b3a893'); } };
    const back = [...Array(11).keys()].filter(i => Math.sin(i / 11 * 6.283 + .2) < 0), front = [...Array(11).keys()].filter(i => Math.sin(i / 11 * 6.283 + .2) >= 0);
    for (const i of back) ring(i, i + 1);
    g.save(); g.beginPath(); g.ellipse(240, 218, 160, 58, 0, 0, 7); const q = g.createRadialGradient(240, 212, 8, 240, 218, 150); q.addColorStop(0, '#ffb44a'); q.addColorStop(.3, '#c2501c'); q.addColorStop(.62, '#3a2620'); q.addColorStop(1, '#2a211d'); g.fillStyle = q; g.fill(); g.restore();
    for (let i = 0; i < 60; i++) { const a = rr(0, 6.28), d = R() ** .6; g.fillStyle = R() < .4 ? 'rgba(255,150,50,.8)' : 'rgba(20,14,12,.7)'; g.beginPath(); g.ellipse(240 + Math.cos(a) * d * 145, 218 + Math.sin(a) * d * 48, rr(3, 9), rr(2, 5), 0, 0, 7); g.fill(); }
    log(g, 106, 176, 268, 118, 17, .95); log(g, 382, 180, 214, 112, 17, .95); log(g, 96, 238, 262, 134, 20, .9); log(g, 392, 244, 224, 128, 20, .9); log(g, 226, 268, 246, 120, 21, .95);
    for (const i of front) ring(i, i + 1);
  });

  // 裁原画里的枝叶
  const crop = (g, k, sx, sy, sw, sh, x, y, w, h, o = {}) => { g.save(); if (o.filter) g.filter = o.filter; g.translate(x + (o.flip ? w : 0), y); if (o.flip) g.scale(-1, 1); if (o.shape) { g.beginPath(); o.shape(g, w, h); g.clip(); } g.drawImage(art[k], sx, sy, sw, sh, 0, 0, w, h); g.restore(); };
  /** 叶片：从 (x,y) 出发，朝 a 方向，长 l 宽 w */
  const leaf = (g, x, y, a, l, w, c0, c1, lw = 2.2) => {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .25, -w, l * .7, -w * .8, l, 0); g.bezierCurveTo(l * .7, w * .8, l * .25, w, 0, 0); const q = g.createLinearGradient(0, -w, 0, w); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fill(); ink(g, lw); g.beginPath(); g.moveTo(l * .06, 0); g.lineTo(l * .9, 0); ink(g, 1.1, 'rgba(34,46,24,.6)'); g.restore();
  };
  // 甘草：羽状复叶，叶腋里抽出淡紫花穗，根是红褐色长条
  const gancao = make(560, 440, g => {
    g.translate(60, 0);
    const stem = (x0, y0, a, l, n) => { const pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, b = a + t * t * .5 * Math.sign(Math.cos(a) || 1); return [x0 + Math.cos(b) * l * t, y0 + Math.sin(b) * l * t]; }); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); ink(g, 5, INK); ink(g, 2.6, '#7d8b4c');
      pts.forEach(([x, y], i) => { if (i < 2) return; const q = pts[i - 1], d = Math.atan2(y - q[1], x - q[0]), s = 30 - Math.abs(i - n * .6) * 2; for (const k of [-1, 1]) leaf(g, x, y, d + k * 1.05, s, 9.5, '#a9bd68', '#5f7d3e', 1.8); if (i === n) leaf(g, x, y, d, 30, 9.5, '#b4c872', '#67853f', 1.8); }); };
    const spike = (x, y, a, l) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); ink(g, 4.5); ink(g, 2.2, '#8a9a58'); for (let i = 0; i < 26; i++) { const t = .38 + .62 * i / 26, w = 17 * Math.sin(Math.PI * Math.min(1, (1 - t) * 1.5 + .22)); g.beginPath(); g.ellipse(x + (ex - x) * t + rr(-w, w), y + (ey - y) * t + rr(-4, 4), 7.5, 5, rr(0, 3), 0, 7); g.fillStyle = ['#b79ad2', '#8f6fb4', '#d9c3e6'][i % 3]; g.fill(); ink(g, 1.4, '#4a3558'); } };
    for (const [a, l] of [[.5, 96], [2.62, 100], [1.2, 70]]) { const x = 220 + Math.cos(a) * l, y = 372 + Math.sin(a) * l * .5; g.beginPath(); g.moveTo(220, 366); g.quadraticCurveTo(220 + Math.cos(a) * l * .5, 392, x, y); ink(g, 13); ink(g, 8.5, '#96552f'); }
    stem(218, 370, -2.6, 200, 9); stem(222, 370, -.55, 200, 9); spike(212, 350, -1.88, 260); spike(228, 350, -1.24, 250); stem(214, 372, -2.1, 250, 11); stem(226, 372, -1.05, 250, 11); spike(220, 350, -1.55, 300); stem(220, 374, -1.72, 220, 9); stem(222, 374, -1.36, 200, 8); stem(214, 376, -2.95, 150, 7); stem(228, 376, -.2, 150, 7);
  });
  // 茯苓：抱在松根上的褐色块茎，切开一角露出雪白的里子
  const fuling = make(460, 330, g => {
    crop(g, 'w0', 105, 350, 290, 139, 10, 40, 440, 211);
    const lump = (x, y, w, h) => { stone(g, x, y, w, h, '#54382a', '#a27a58'); for (let i = 0; i < 26; i++) { const a = rr(0, 6.28), d = rr(.1, .82); g.beginPath(); g.arc(x + Math.cos(a) * w * d, y + Math.sin(a) * h * d * .8, rr(1.6, 4), 0, 7); g.fillStyle = R() < .5 ? 'rgba(46,28,20,.55)' : 'rgba(214,176,134,.45)'; g.fill(); } };
    lump(112, 244, 66, 50); lump(346, 246, 72, 54); lump(228, 262, 84, 60);
    g.beginPath(); g.ellipse(250, 252, 46, 38, -.25, 0, 7); g.fillStyle = '#f6efe2'; g.fill(); ink(g, 3); g.beginPath(); g.ellipse(250, 252, 38, 31, -.25, 0, 7); ink(g, 1.8, 'rgba(196,150,120,.8)'); for (let i = 0; i < 9; i++) { const a = rr(0, 6.28); g.beginPath(); g.moveTo(250 + Math.cos(a) * 9, 252 + Math.sin(a) * 7); g.lineTo(250 + Math.cos(a) * 28, 252 + Math.sin(a) * 22); ink(g, 1.1, 'rgba(180,160,140,.6)'); }
    for (const [x, y, a] of [[40, 286, -2.2], [62, 290, -1.5], [402, 288, -1.2], [424, 286, -.7], [306, 304, -1.4]]) for (let i = -1; i < 2; i++) leaf(g, x, y, a + i * .35, 44, 4, '#7f9258', '#4b6238', 1.4);
  });
  // 自然铜：石头里嵌着一簇方正的金黄晶块
  const zirantong = make(440, 360, g => {
    stone(g, 118, 262, 84, 62, '#4f4a46', '#958c80'); stone(g, 318, 268, 92, 60, '#4f4a46', '#8c8377'); stone(g, 220, 284, 120, 56, '#5b544d', '#a79c8c');
    /** 一块方晶：x y 是最靠前的下角，k 左右两面的宽窄 */
    const cube = (x, y, s, k) => {
      const o = [x, y], u = [s * k, -s * .36 * k], v = [-s * (1.45 - k), -s * .36 * (1.45 - k)], h = [0, -s * .9];
      for (const [p, c0, c1] of [[v, '#b98232', '#7a531e'], [u, '#efcf74', '#b9862f']]) {
        poly(g, [o, add(o, [p, 1]), add(o, [p, 1], [h, 1]), add(o, [h, 1])]); const q = g.createLinearGradient(...add(o, [h, 1]), ...add(o, [p, 1])); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fill(); ink(g, 3);
        for (let i = 1; i < 6; i++) { const t = i / 6 + rr(-.03, .03); g.beginPath(); g.moveTo(...add(o, [h, t], [p, .05])); g.lineTo(...add(o, [h, t], [p, rr(.6, .95)])); ink(g, 1, 'rgba(90,56,16,.45)'); }
      }
      const t = add(o, [h, 1]); poly(g, [t, add(t, [u, 1]), add(t, [u, 1], [v, 1]), add(t, [v, 1])]); g.fillStyle = '#fbe9a8'; g.fill(); ink(g, 3); g.beginPath(); g.moveTo(...add(t, [u, .1], [v, .12])); g.lineTo(...add(t, [u, .85], [v, .12])); ink(g, 2, 'rgba(255,255,240,.95)');
    };
    cube(140, 226, 74, .7); cube(292, 224, 80, .8); cube(212, 262, 104, .74); cube(312, 296, 52, .66); cube(132, 296, 48, .8);
  });
  // 石脂水：石缝里渗出的黑油，汪成一滩，面上浮着虹彩
  const shizhi = make(480, 300, g => {
    stone(g, 150, 140, 92, 82, '#4b443e', '#8f8474'); stone(g, 330, 148, 84, 70, '#4b443e', '#857a6b'); stone(g, 238, 112, 78, 80, '#544c45', '#a09482');
    const pool = () => { g.beginPath(); g.moveTo(40, 222); g.bezierCurveTo(60, 176, 170, 190, 214, 176); g.bezierCurveTo(300, 172, 430, 176, 446, 220); g.bezierCurveTo(452, 262, 330, 282, 230, 276); g.bezierCurveTo(130, 284, 34, 266, 40, 222); g.closePath(); };
    for (const [x, y, w, l] of [[226, 104, 13, 84], [264, 130, 8, 56], [178, 140, 7, 52], [316, 142, 9, 48]]) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 7, y + l * .4, x - 8, y + l * .7, x + 2, y + l); ink(g, w + 4); ink(g, w, '#15110f'); g.beginPath(); g.moveTo(x - 2, y + 6); g.lineTo(x - 1, y + l * .5); ink(g, 2.2, 'rgba(210,214,220,.7)'); }
    pool(); g.fillStyle = '#17120f'; g.fill(); g.save(); g.clip(); for (const [x, y, w, h, c] of [[170, 214, 96, 17, 'rgba(98,130,170,.55)'], [190, 220, 70, 11, 'rgba(180,120,160,.5)'], [206, 224, 46, 7, 'rgba(214,190,110,.55)'], [340, 236, 70, 12, 'rgba(90,140,140,.5)'], [350, 240, 44, 7, 'rgba(200,150,120,.5)']]) { g.beginPath(); g.ellipse(x, y, w, h, .04, 0, 7); g.fillStyle = c; g.fill(); } g.beginPath(); g.moveTo(80, 206); g.quadraticCurveTo(170, 188, 300, 192); ink(g, 4, 'rgba(236,240,244,.65)'); g.restore(); pool(); ink(g, 3.4);
    for (const [x, y, r] of [[128, 246, 9], [262, 250, 12], [390, 214, 8]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#2b2420'; g.fill(); ink(g, 1.8, '#6b6058'); g.beginPath(); g.arc(x - r * .3, y - r * .35, r * .25, 0, 7); g.fillStyle = '#e8ebee'; g.fill(); }
    stone(g, 60, 246, 34, 26, '#5a524a', '#a3988a'); stone(g, 418, 258, 38, 26, '#5a524a', '#a3988a');
  });
  // 雪莲：层层半透的苞片托着紫红花心，长在石缝的残雪里
  const xuelian = make(420, 400, g => {
    stone(g, 130, 340, 78, 40, '#5f6468', '#aab0b2'); stone(g, 300, 344, 84, 38, '#5f6468', '#a2a9ac');
    g.beginPath(); g.moveTo(44, 348); g.bezierCurveTo(90, 306, 150, 326, 210, 318); g.bezierCurveTo(280, 306, 350, 312, 388, 350); g.bezierCurveTo(330, 382, 100, 386, 44, 348); g.closePath(); g.fillStyle = '#eef4f8'; g.fill(); ink(g, 2.6, '#5c6a76');
    for (const [a, l] of [[-2.95, 128], [-.2, 128], [-2.65, 150], [-.5, 150], [-2.35, 140], [-.8, 140]]) leaf(g, 210, 322, a, l, 21, '#9fb47c', '#4f6b48', 2.6);
    const petal = (a, l, w, c0, c1) => { g.save(); g.translate(210, 296); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w * 1.15, -l * .35, -w, -l * .85, 0, -l); g.bezierCurveTo(w, -l * .85, w * 1.15, -l * .35, 0, 0); const q = g.createLinearGradient(0, -l, 0, 0); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fill(); ink(g, 2.6, '#5d5a44'); for (const k of [-.45, 0, .45]) { g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(k * w * 1.4, -l * .5, k * w * .5, -l * .86); ink(g, 1.1, 'rgba(120,128,84,.55)'); } g.restore(); };
    for (const a of [-2.75, -.4, -2.4, -.74, -2.05, -1.1, -1.57]) petal(a, 190, 46, '#fdfcf0', '#c6d29c');
    for (const a of [-2.6, -.54, -2.2, -.94, -1.8, -1.34]) petal(a, 150, 42, '#fffef6', '#d4ddae');
    for (let i = 0; i < 46; i++) { const a = rr(0, 6.28), d = R() ** .5; g.beginPath(); g.arc(210 + Math.cos(a) * d * 44, 226 + Math.sin(a) * d * 27, rr(5, 8), 0, 7); g.fillStyle = ['#7d3f66', '#a65c86', '#5b2c50'][i % 3]; g.fill(); ink(g, 1.3, '#381c32'); }
    for (const a of [-2.5, -.64, -2, -1.14, -1.57]) petal(a, 92, 38, '#fffff8', '#dfe6bd');
  });
  const all = { p_chest: chest, p_campfire: campfire, herb_gancao: gancao, herb_fuling: fuling, herb_zirantong: zirantong, herb_shizhi: shizhi, herb_xuelian: xuelian }, res = {};
  for (const k in all) {
    // 裁掉空边，罩一层纸纹
    const c = all[k], g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), p = d.data; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; if (p[i + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const n = 1 + (R() - .5) * .09; p[i] *= n; p[i + 1] *= n; p[i + 2] *= n * .98; }
    g.putImageData(d, 0, 0); const q = make(x1 - x0 + 1, y1 - y0 + 1, h => h.drawImage(c, -x0, -y0)); res[k] = { url: q.toDataURL('image/webp', .92), w: q.width, h: q.height };
  }
  return res;
}

const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1300, height: 700 } }), res = await page.evaluate(paint, { w0: data('w0.webp') });
const file = path.join(root, 'assets/meta.json'), meta = JSON.parse(fs.readFileSync(file));
for (const [k, v] of Object.entries(res)) { fs.writeFileSync(path.join(out, k + '.webp'), Buffer.from(v.url.split(',')[1], 'base64')); meta.world[k] = [v.w, v.h]; }
fs.writeFileSync(file, JSON.stringify(meta, null, 1));
if (process.argv[2]) { await page.setContent(`<body style="margin:0;background:#8f9a6a">${Object.values(res).map(v => `<img src="${v.url}" height="215" style="margin:8px">`).join('')}`); await page.screenshot({ path: process.argv[2] }); }
await browser.close();
console.log(Object.keys(res).join(' '));
