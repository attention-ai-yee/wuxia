// 驮马：侧面朝右，八帧走路加一帧静立。node tools/horse.mjs [预览.png]，输出 assets/world/p_horse0…8.webp 并登记到 meta.json
// 四蹄按左后、左前、右后、右前的次序落地，着地时蹄子相对身子匀速后移，和车一起走就不打滑
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'assets/world');

function paint() {
  const W = 640, H = 560, G = 520, INK = '#33241a', N = 8;
  let seed = 11; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + (b - a) * R();
  const mix = (a, b, t) => a + (b - a) * t, canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; return [c, g]; };
  /** 过各点的平滑闭合线 */
  const loop = (g, p) => { const n = p.length; g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); p.forEach((a, i) => { const b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }); g.closePath(); };
  /** 由粗到细的一条腿 */
  const limb = (g, p, w) => {
    const L = [], M = []; p.forEach((a, i) => { const q = p[Math.max(0, i - 1)], z = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(z[0] - q[0], z[1] - q[1]) || 1, nx = -(z[1] - q[1]) / l, ny = (z[0] - q[0]) / l; L.push([a[0] + nx * w[i], a[1] + ny * w[i]]); M.unshift([a[0] - nx * w[i], a[1] - ny * w[i]]); });
    const side = s => { s.forEach((a, i) => { if (!i) return; const b = s[i + 1]; b ? g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) : g.lineTo(...a); }); };
    g.moveTo(...L[0]); side(L); g.lineTo(...M[0]); side(M); g.closePath();
  };
  const bend = (a, b, l1, l2, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(l1 + l2 - .5, Math.hypot(dx, dy)), k = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), t = Math.atan2(dy, dx) + s * k; return [a[0] + Math.cos(t) * l1, a[1] + Math.sin(t) * l1]; };
  /** 一条腿的关节。ph 是这一帧在步子里的位置，前六成二着地 */
  const leg = (fore, ph, still) => {
    const on = .62, S = 74, sw = Math.max(0, (ph - on) / (1 - on)), x = still ? 0 : ph < on ? mix(S, -S, ph / on) : mix(-S, S, sw * sw * (3 - 2 * sw)), up = still || ph < on ? 0 : Math.sin(sw * Math.PI) * (fore ? 40 : 28), toe = still || ph < on ? 0 : Math.sin(sw * Math.PI) * (sw < .6 ? 1 : .6);
    const root = fore ? [404, 306] : [196, 296], hoof = [(fore ? 404 : 178) + x, G - 6 - up], a = -1.02 - toe * .9 + (x / S) * .12, fet = [hoof[0] - Math.cos(-a) * 30, hoof[1] - Math.sin(-a) * 30];
    const mid = fore ? bend(root, fet, 102, 98, -1 * (x > 20 || up ? 1 : .12)) : bend(root, fet, 104, 104, 1);
    return { root, mid, fet, hoof, toe, fore };
  };
  const drawLeg = (g, q, far) => {
    const w = q.fore ? [40, 21, 15, 14, 10, 12, 9, 13] : [58, 34, 17, 15, 11, 12, 9, 13], m = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    const p = [[q.root[0], q.root[1] - 26], m(q.root, q.mid, .55), m(q.root, q.mid, .92), m(q.mid, q.fet, .1), m(q.mid, q.fet, .55), q.fet, m(q.fet, q.hoof, .5), [q.hoof[0], q.hoof[1] - 6]];
    const body = () => { g.beginPath(); limb(g, p, w); };
    body(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    body(); const c = g.createLinearGradient(0, q.root[1], 0, G); far ? (c.addColorStop(0, '#5e3524'), c.addColorStop(.5, '#4c2c20'), c.addColorStop(1, '#2c1d18')) : (c.addColorStop(0, '#885640'), c.addColorStop(.4, '#754832'), c.addColorStop(.66, '#4f2f22'), c.addColorStop(1, '#30201a')); g.fillStyle = c; g.fill();
    if (!far) { g.save(); body(); g.clip(); const s = g.createLinearGradient(q.mid[0] - 26, 0, q.mid[0] + 26, 0); s.addColorStop(0, 'rgba(30,14,10,.32)'); s.addColorStop(.6, 'rgba(255,214,160,.16)'); s.addColorStop(1, 'rgba(30,14,10,.16)'); g.fillStyle = s; g.fillRect(0, q.root[1] - 40, W, H); g.restore(); }
    // 蹄子
    g.save(); g.translate(...q.hoof); g.rotate(q.toe * .9); g.beginPath(); g.moveTo(-13, -14); g.lineTo(9, -16); g.lineTo(20, 5); g.lineTo(-15, 5); g.closePath(); g.fillStyle = far ? '#26201d' : '#453a33'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.restore();
  };
  const trunk = [[118, 226], [150, 196], [205, 186], [268, 204], [330, 202], [378, 178], [418, 200], [444, 246], [440, 304], [396, 342], [330, 352], [262, 344], [206, 330], [150, 330], [112, 286]];
  const frame = (ph, still) => {
    const [c, g] = canvas(), bob = still ? 0 : Math.sin(ph * 4 * Math.PI) * 3, nod = still ? 0 : Math.sin(ph * 4 * Math.PI + .9) * .045, at = o => (ph + o) % 1;
    drawLeg(g, leg(false, at(.5), still && 1), true); drawLeg(g, leg(true, at(.75), still && 1), true);
    g.save(); g.translate(0, bob);
    // 尾巴
    const sway = still ? 0 : Math.sin(ph * 2 * Math.PI) * 12, tail = [[128, 210], [96, 226], [78 + sway * .3, 280], [82 + sway, 350], [70 + sway * 1.3, 414], [100 + sway, 380], [112 + sway * .6, 320], [128, 262]];
    g.beginPath(); loop(g, tail); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#2b1d18'; g.fill(); for (let i = 0; i < 9; i++) { const k = i / 9; g.beginPath(); g.moveTo(mix(108, 126, k), 226); g.bezierCurveTo(mix(84, 116, k), 280, mix(86, 112, k) + sway * .7, 330, mix(74, 100, k) + sway, 392); g.lineWidth = 1.6; g.strokeStyle = 'rgba(150,100,72,.5)'; g.stroke(); }
    // 颈和头绕肩轻轻点
    const headSet = f => { g.save(); g.translate(404, 230); g.rotate(nod); g.translate(-404, -230); f(); g.restore(); };
    const neck = [[356, 196], [408, 150], [452, 104], [486, 84], [516, 104], [506, 150], [478, 204], [452, 262], [410, 284], [366, 250]], head = [[470, 92], [492, 74], [522, 82], [552, 112], [584, 150], [598, 172], [592, 192], [570, 196], [546, 180], [520, 164], [492, 158], [472, 130]];
    const ears = () => { for (const [x, y, k] of [[484, 78, .8], [498, 78, 1]]) { g.beginPath(); g.moveTo(x - 9, y + 6); g.quadraticCurveTo(x - 9, y - 22, x + 5, y - 34 * k); g.quadraticCurveTo(x + 14, y - 12, x + 9, y + 6); g.closePath(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.fillStyle = k < 1 ? '#5e3524' : '#8f5033'; g.fill(); } };
    headSet(() => { ears(); for (const s of [neck, head]) { g.beginPath(); loop(g, s); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); } });
    g.beginPath(); loop(g, trunk); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    const coat = (x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, '#b27a54'); q.addColorStop(.42, '#8f583c'); q.addColorStop(.8, '#6c412e'); q.addColorStop(1, '#4e3024'); return q; };
    g.fillStyle = coat(270, 182, 290, 356); g.beginPath(); loop(g, trunk); g.fill();
    headSet(() => {
      g.fillStyle = coat(440, 90, 474, 290); g.beginPath(); loop(g, neck); g.fill(); g.fillStyle = coat(530, 78, 520, 200); g.beginPath(); loop(g, head); g.fill();
      g.save(); g.beginPath(); loop(g, head); g.clip(); const q = g.createRadialGradient(592, 186, 4, 584, 180, 44); q.addColorStop(0, '#2c1c17'); q.addColorStop(.6, 'rgba(60,34,26,.75)'); q.addColorStop(1, 'rgba(60,34,26,0)'); g.fillStyle = q; g.fillRect(520, 120, 100, 100); g.beginPath(); loop(g, [[506, 82], [524, 90], [566, 140], [578, 158], [566, 154], [530, 118]]); g.fillStyle = 'rgba(246,236,218,.9)'; g.fill(); g.restore();
      // 眼、鼻、嘴、颌
      g.beginPath(); g.ellipse(519, 118, 7, 5.4, .5, 0, 7); g.fillStyle = '#1c1210'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(521, 116, 1.8, 0, 7); g.fillStyle = '#fff'; g.fill();
      g.beginPath(); g.ellipse(585, 169, 4.6, 3.2, .9, 0, 7); g.fillStyle = '#160d0b'; g.fill(); const line = (a, w = 2, s = 'rgba(40,22,14,.7)') => { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[2], a[3], a[4], a[5]); g.lineWidth = w; g.strokeStyle = s; g.stroke(); };
      line([590, 184, 576, 186, 564, 180]); line([496, 150, 512, 154, 522, 140]); line([508, 110, 516, 106, 526, 112], 2.4);
      line([470, 200, 456, 232, 436, 262], 2, 'rgba(50,26,16,.4)');
      // 鬃毛
      g.beginPath(); g.moveTo(492, 66); g.bezierCurveTo(456, 82, 420, 126, 366, 190); g.bezierCurveTo(372, 214, 384, 214, 392, 204); g.bezierCurveTo(404, 210, 412, 196, 418, 184); g.bezierCurveTo(432, 184, 438, 166, 444, 154); g.bezierCurveTo(460, 150, 464, 130, 470, 116); g.bezierCurveTo(488, 112, 496, 92, 512, 92); g.bezierCurveTo(508, 78, 500, 70, 492, 66); g.closePath(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#2b1d18'; g.fill();
      for (let i = 0; i < 16; i++) { const t = i / 16, x = mix(488, 374, t), y = mix(74, 186, t); line([x, y, x + 6, y + 14, x + rr(6, 14), y + rr(20, 32)], 1.4, 'rgba(160,108,78,.55)'); }
      // 笼头
      const strap = '#7c2f22'; for (const a of [[500, 90, 508, 126, 500, 156], [546, 116, 552, 148, 540, 174], [502, 130, 524, 140, 548, 142], [504, 92, 526, 96, 548, 118]]) { line(a, 7, INK); line(a, 4, strap); } for (const [x, y] of [[548, 142], [503, 130]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = '#d9ab54'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke(); }
    });
    // 身上的筋肉和毛
    g.save(); g.beginPath(); loop(g, trunk); g.clip();
    for (const [x, y, r, k] of [[176, 240, 78, .3], [408, 244, 62, .26], [290, 214, 90, .16]]) { const q = g.createRadialGradient(x - 8, y - 24, 4, x, y, r); q.addColorStop(0, `rgba(255,206,150,${k})`); q.addColorStop(1, 'rgba(255,206,150,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    for (const [a, w, o] of [[[232, 214, 214, 262, 232, 318], 3, .3], [[376, 206, 364, 262, 384, 326], 3, .32], [[150, 214, 128, 262, 146, 312], 2, .2], [[250, 336, 300, 330, 356, 338], 2, .3]]) { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[2], a[3], a[4], a[5]); g.lineWidth = w; g.strokeStyle = `rgba(48,24,14,${o})`; g.stroke(); }
    for (let i = 0; i < 420; i++) { const x = rr(120, 440), y = rr(190, 345); g.beginPath(); g.moveTo(x, y); g.lineTo(x - rr(6, 16), y + rr(1, 6)); g.lineWidth = 1; g.strokeStyle = i % 2 ? 'rgba(52,26,16,.2)' : 'rgba(255,214,166,.16)'; g.stroke(); }
    g.restore();
    g.restore();
    drawLeg(g, leg(false, at(0), still && 1), false); drawLeg(g, leg(true, at(.25), still && 1), false);
    // 腿根和身子接起来：重铺一层身子的颜色，边上渐隐
    g.save(); g.translate(0, bob);
    for (const [x, y, rx, ry] of [[186, 268, 70, 66], [404, 276, 48, 58]]) { g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.clip(); const q = g.createRadialGradient(x, y - 14, 10, x, y, Math.max(rx, ry)); q.addColorStop(0, 'rgba(148,94,65,1)'); q.addColorStop(.62, 'rgba(136,84,58,.92)'); q.addColorStop(1, 'rgba(126,76,52,0)'); g.fillStyle = q; g.fillRect(x - rx, y - ry, rx * 2, ry * 2); g.restore(); }
    // 套具：颈圈、背鞍、肚带、辕绳
    const band = (p, w, col, e = 2.6) => { g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(...p.slice(2)); g.lineWidth = w + e * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    band([302, 200, 292, 250, 296, 300, 306, 350], 11, '#6d3a26'); band([398, 176, 372, 214, 386, 286, 436, 312], 21, '#8c4a30'); band([398, 176, 378, 214, 390, 280, 432, 304], 4, '#c98a52', 0);
    band([120, 292, 200, 306, 300, 296, 404, 266], 9, '#6f4a30');
    g.beginPath(); loop(g, [[256, 196], [300, 182], [346, 196], [350, 236], [336, 250], [262, 250], [250, 234]]); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); const q = g.createLinearGradient(0, 184, 0, 250); q.addColorStop(0, '#a8463c'); q.addColorStop(1, '#7c2a24'); g.fillStyle = q; g.fill(); g.beginPath(); loop(g, [[264, 202], [300, 192], [338, 202], [340, 232], [330, 241], [268, 241], [260, 230]]); g.lineWidth = 2; g.strokeStyle = '#e0b46a'; g.stroke();
    for (const [x, y] of [[404, 312], [420, 322], [438, 320]]) { g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fillStyle = '#d9ab54'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
    g.restore();
    const d = g.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const n = 1 + (R() - .5) * .08; p[i] *= n; p[i + 1] *= n; p[i + 2] *= n; } g.putImageData(d, 0, 0);
    return c.toDataURL('image/webp', .92);
  };
  return { size: [W, H], list: [...Array.from({ length: N }, (_, i) => frame(i / N)), frame(0, true)] };
}

const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1300, height: 860 } }), res = await page.evaluate(paint);
const file = path.join(root, 'assets/meta.json'), meta = JSON.parse(fs.readFileSync(file));
res.list.forEach((url, i) => { fs.writeFileSync(path.join(out, `p_horse${i}.webp`), Buffer.from(url.split(',')[1], 'base64')); meta.world['p_horse' + i] = res.size; });
fs.writeFileSync(file, JSON.stringify(meta, null, 1));
if (process.argv[2]) { await page.setContent(`<body style="margin:0;background:#a9a37c">${res.list.map(u => `<img src="${u}" width="420" style="margin:2px">`).join('')}`); await page.screenshot({ path: process.argv[2] }); }
await browser.close();
