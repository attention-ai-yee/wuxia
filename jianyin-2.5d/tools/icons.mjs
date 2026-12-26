// 画武学、内功、兵器、药品、护具图标：node tools/icons.mjs [预览.png]，输出 assets/ui/icons.webp 与 src/ui/icon-map.js
// 人物、衣甲、护腕、靴子都从 jianghu/art 的手绘原画里裁，底是同一幅山水换色，剑气掌风用毛笔飞白，和游戏画面是同一套笔触。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), CELL = 160, COLS = 6;
const SIZE = { shen: [1536, 1024], hero: [1536, 1024], actors: [1536, 1024], folk: [1536, 1024], locals: [1536, 1024], walk: [1536, 1024], woods: [1536, 1024], quayside: [1536, 1024], hills: [2005, 784] };
const TEX = { rattan: 'rattan.jpg', silk: 'redsilk.jpg' };

const rot = (a, s, x = 50, y = 50) => `<g transform="rotate(${a} ${x} ${y})">${s}</g>`;
const at = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const line = (d, w, o = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const dark = 'color="#2a1a10"';
const f1 = v => v.toFixed(1), polar = (x, y, r, a) => [x + r * Math.cos(a * Math.PI / 180), y + r * Math.sin(a * Math.PI / 180)];
let uid = 0;
/** 从原画裁一块：原画上的 from 点落到格子里的 to 点，放大 k 倍；clip 是原画坐标的框 [x0,y0,x1,y1] 或多边形 */
function art(sheet, from, to, k, clip, { flip, dye, turn = 0, extra = '' } = {}) {
  const [w, h] = SIZE[sheet], id = 'c' + uid++, poly = clip.length === 4 && !Array.isArray(clip[0]) ? [[clip[0], clip[1]], [clip[2], clip[1]], [clip[2], clip[3]], [clip[0], clip[3]]] : clip;
  return `<g ${dye ? `filter="url(#${dye})"` : ''} ${extra}><g transform="translate(${to}) rotate(${turn}) scale(${flip ? -k : k} ${k}) translate(${-from[0]} ${-from[1]})"><clipPath id="${id}"><path d="M${poly.map(p => p.join(' ')).join('L')}Z"/></clipPath><g clip-path="url(#${id})"><use href="#art-${sheet}"/></g></g></g>`;
}
/** 月牙形刀光：两头尖、中间宽，外沿亮 */
function slash(x, y, r, a0, a1, w, color, o = 1) {
  const n = 18, out = [], inn = []; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, b = Math.sin(Math.PI * t ** .8) * w; out.push(polar(x, y, r, a).map(f1)); inn.push(polar(x, y, r - b, a).map(f1)); }
  const d = 'M' + out.join('L') + 'L' + inn.reverse().join('L') + 'Z'; return `<g opacity="${o}"><path d="${d}" fill="${color}" filter="url(#glow)" opacity=".8"/><path d="${d}" fill="${color}" filter="url(#dry)"/><path d="M${out.join('L')}" fill="none" stroke="#fffbea" stroke-width="1.6" stroke-linecap="round" opacity=".9"/></g>`;
}
/** 一道气劲：从起点收窄或放宽到终点 */
function beam(x0, y0, x1, y1, w0, w1, color) {
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a), q = (x, y, w) => `${f1(x + nx * w)} ${f1(y + ny * w)}L${f1(x - nx * w)} ${f1(y - ny * w)}`, q2 = (x, y, w) => `${f1(x - nx * w)} ${f1(y - ny * w)}L${f1(x + nx * w)} ${f1(y + ny * w)}`, d = (k => `M${q(x0, y0, w0 * k)}L${q2(x1, y1, w1 * k)}Z`);
  return `<path d="${d(1.5)}" fill="${color}" filter="url(#glow)"/><path d="${d(1)}" fill="${color}" filter="url(#dry)"/><path d="${d(.42)}" fill="#fffdf0"/>`;
}
const spark = (x, y, r, color, n = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" filter="url(#glow)"/>${ring(n, i => { const [a, b] = polar(x, y, r * (i % 2 ? 1 : 1.7), i * 360 / n + 11), [c, d] = polar(x, y, r * .3, i * 360 / n + 11 + 180 / n), [e, f] = polar(x, y, r * .3, i * 360 / n + 11 - 180 / n); return `<path d="M${f1(a)} ${f1(b)}L${f1(c)} ${f1(d)}L${f1(e)} ${f1(f)}Z" fill="#fffbe6"/>`; })}<circle cx="${x}" cy="${y}" r="${r * .42}" fill="#fff"/>`;
const wave = (d, w, color, o = 1) => `<g color="${color}" opacity="${o}">${line(d, w * 1.6, 'filter="url(#glow)" opacity=".7"')}${line(d, w, 'filter="url(#dry)"')}</g>`;

// 剑：尖朝上，中心在原点，长约 84
const sword = '<path d="M0-46 L4-36 L3.600 17 L-3.600 17 L-4-36Z" fill="#8fa2b2" stroke="#10181e" stroke-width="1.6" stroke-linejoin="round"/><path d="M0-45 L-3.200-36 L-2.900 16 L0 16Z" fill="#f2f8fc"/><path d="M0-40V15" stroke="#3c4a56" stroke-width=".8" fill="none"/><path d="M-13 17 Q0 12 13 17 L11 22 Q0 19 -11 22Z" fill="#c08a34" stroke="#1c1008" stroke-width="1.4"/><path d="M-2.6 21h5.2v15h-5.2z" fill="#6c2c22" stroke="#1c1008" stroke-width="1.2"/><path d="M-2.500 24l5 3m-5 1l5 3m-5 1l5 3" stroke="#c89a5a" stroke-width=".9"/><circle cy="38" r="3.8" fill="#c08a34" stroke="#1c1008" stroke-width="1.2"/>';
const saber = '<path d="M-5-45 Q14-34 12-8 Q11 8 6 18 L-5 18 Q-1-8 -5-45Z" fill="#8a97a2" stroke="#10181e" stroke-width="1.8" stroke-linejoin="round"/><path d="M-4-43 Q12-32 10.500-8 Q9.500 8 5 17 L2 17 Q8-14 -4-43Z" fill="#f4f8fa"/><path d="M-1-30 Q5-14 1 14" stroke="#6b5148" stroke-width="1.3" fill="none"/><path d="M-10 18h21v5h-21z" fill="#c08a34" stroke="#1c1008" stroke-width="1.4"/><path d="M-3 22h7l1 17h-7z" fill="#6c2c22" stroke="#1c1008" stroke-width="1.2"/><circle cx="2" cy="42" r="4" fill="none" stroke="#d9a441" stroke-width="2.4"/>';
const needle = '<path d="M0-24 L2.6-8 L1.5 15 L-1.5 15 L-2.6-8Z" fill="#eef6fa" stroke="#10181e" stroke-width="1.2"/><path d="M-4.5 13 L0 9 L4.5 13 L0 23Z" fill="#d95a3a"/>';
const yy = '<circle cx="50" cy="50" r="30" fill="#f6f8f6"/><path d="M50 20 A30 30 0 0 1 50 80 A15 15 0 0 1 50 50 A15 15 0 0 0 50 20Z" fill="#1c2a36"/><circle cx="50" cy="35" r="4.6" fill="#1c2a36"/><circle cx="50" cy="65" r="4.6" fill="#f6f8f6"/>';
const flame = '<path d="M50 14 Q55 30 66 40 Q80 54 72 72 Q65 88 50 88 Q34 88 28 73 Q22 57 35 44 Q35 54 41 57 Q38 34 50 14Z"/><path d="M51 48 Q53 58 60 64 Q64 76 51 82 Q38 78 41 66 Q47 62 51 48Z" fill="#fff3c0"/>';
const flake = ring(6, i => rot(i * 60, line('M50 50 V22 M50 31 L43 25 M50 31 L57 25 M50 40 L45 36 M50 40 L55 36', 3.6)));

// 打坐：上身是主角正面原画，盘腿的衣摆补画
const sit = (glow, extra = '') => `<ellipse cx="50" cy="88" rx="40" ry="7" fill="#140c08" opacity=".5"/>${art('walk', [299, 178], [50, 60], .33, [[230, 0], [350, 0], [350, 95], [372, 188], [340, 196], [262, 196], [215, 192], [222, 130], [255, 90]])}
  <path d="M36 62 Q26 66 14 78 Q8 86 18 89 Q34 93 50 90 Q66 93 82 89 Q92 86 86 78 Q74 66 64 62 Z" fill="#e4dac9" stroke="#1c1410" stroke-width="1.7"/><path d="M36 62h28v5H36z" fill="#7c3a30" stroke="#1c1410" stroke-width="1"/><path d="M20 80 Q36 72 50 80 Q64 72 80 80 M30 88 Q42 78 50 80 M70 88 Q58 78 50 80 M40 68 Q38 74 32 77 M60 68 Q62 74 68 77" fill="none" stroke="#5c4c3e" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M29 50 Q17 60 21 72 Q29 84 46 79 L47 71 Q39 69 39 58Z M71 50 Q83 60 79 72 Q71 84 54 79 L53 71 Q61 69 61 58Z" fill="#e6dccb" stroke="#1c1410" stroke-width="1.7" stroke-linejoin="round"/><path d="M27 60 Q28 71 40 74 M24 68 Q30 77 42 77 M73 60 Q72 71 60 74 M76 68 Q70 77 58 77" fill="none" stroke="#7a6856" stroke-width="1.2" stroke-linecap="round"/><path d="M42 76 Q50 81 58 76 Q55 71 50 72 Q45 71 42 76Z" fill="#dba884" stroke="#1c1410" stroke-width="1.2"/><circle cx="50" cy="69" r="7" fill="${glow}" filter="url(#glow)" opacity=".9"/><circle cx="50" cy="69" r="2.6" fill="#fff"/>${extra}`;
const petal = (x, y, a, k, c = '#ff9fae') => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0-6 Q5-3 3.500 3 Q0 7-3.500 3 Q-5-3 0-6Z" fill="${c}" stroke="#7a2a3a" stroke-width=".9"/></g>`;
const mist = (x, y, r, c, o = .8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" filter="url(#soft)" opacity="${o}"/>`;
const disc = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r * 1.15}" fill="${c}" filter="url(#glow)" opacity="${.8 * o}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
// 龙：身子是一条粗曲线，先墨线、再金身、再腹甲和鳞
const coil = 'M96 92 Q60 104 34 90 Q6 72 26 56 Q48 44 68 58 Q88 70 90 48 Q90 28 66 25';
const dragon = `<g>${line(coil, 17, 'color="#1c1008"')}${line(coil, 13.6, 'color="#c98a1e"')}${line(coil, 9.500, 'color="#f0bb42" transform="translate(-.8 -1.4)"')}${line(coil, 11, 'color="#7a4408" stroke-dasharray="1.2 4" style="stroke-linecap:butt" opacity=".75"')}${line(coil, 2.4, 'color="#ffeeb0" transform="translate(-1.500 -3.4)"')}
  <g transform="translate(-6 -10) scale(.92)"><g color="#1c1008">${line('M66 26 Q76 12 92 10 M72 24 Q84 20 94 24', 5.4)}</g><g color="#ffe6a0">${line('M66 26 Q76 12 92 10 M72 24 Q84 20 94 24', 2.8)}</g>
  <path d="M78 50 Q86 38 78 27 Q66 18 50 22 Q42 20 32 26 Q20 24 14 32 Q12 39 20 41 L34 42 Q24 45 20 52 Q32 60 48 54 Q58 60 70 60 Q66 54 78 50Z" fill="#eab03a" stroke="#1c1008" stroke-width="2.2"/><path d="M34 42 Q48 40 54 46 Q46 52 26 51" fill="#8c2418" stroke="#1c1008" stroke-width="1.3"/><path d="M24 41 l2.500 5 l3-5z M36 42 l2 5 l3-5z M30 52 l2.500-4 l2.500 4z" fill="#fffbe8"/><path d="M42 32 Q50 26 57 32 Q50 37 42 32Z" fill="#fff" stroke="#1c1008" stroke-width="1.5"/><circle cx="49" cy="32" r="2.4" fill="#c2200c"/><circle cx="19" cy="32" r="1.7" fill="#1c1008"/><g color="#ffe08a">${line('M18 38 Q6 40 2 54 M22 28 Q10 18 2 24', 2.2)}</g><path d="M62 24 Q60 12 70 6 Q68 16 74 24Z M74 34 Q88 34 94 42 Q82 42 79 46Z M66 58 Q70 68 82 68 Q74 60 76 52Z" fill="#d8562a" stroke="#1c1008" stroke-width="1.3"/></g></g>`;
const bell = '<path d="M50 8 Q74 9 77 42 Q79 68 90 84 Q50 94 10 84 Q21 68 23 42 Q26 9 50 8Z"';

const guan = (a, b, gem, trim) => `${line('M4 56 H96', 6, 'color="#1a120a"')}${line('M4 56 H96', 3.6, `color="${trim}"`)}<circle cx="95" cy="56" r="5" fill="${gem}" stroke="#12201e" stroke-width="1.6"/><path d="M27 74 Q18 52 24 34 Q31 38 34 46 Q33 24 50 10 Q67 24 66 46 Q69 38 76 34 Q82 52 73 74 Q50 83 27 74Z" fill="${b}" stroke="#12201e" stroke-width="2.4" stroke-linejoin="round"/><path d="M34 46 Q33 24 50 10 Q67 24 66 46 Q64 62 50 70 Q36 62 34 46Z" fill="${a}" stroke="#12201e" stroke-width="1.6"/><path d="M50 16 Q41 30 43 46 M50 16 Q59 30 57 46 M50 16V44 M27 42 Q28 58 38 70 M73 42 Q72 58 62 70" fill="none" stroke="${b}" stroke-width="1.6" stroke-linecap="round"/><path d="M25 71 Q50 82 75 71 L77 82 Q50 94 23 82Z" fill="${trim}" stroke="#12201e" stroke-width="2"/><path d="M30 79 Q50 88 70 79" fill="none" stroke="#fff3c8" stroke-width="1.4" stroke-dasharray="3 3"/><path d="M50 46 Q57 53 50 62 Q43 53 50 46Z" fill="${gem}" stroke="#12201e" stroke-width="1.5"/><circle cx="48.500" cy="52" r="1.5" fill="#fff"/>`;
const vial = (c, mark) => `<path d="M42 20h16v14 Q74 44 74 66 Q74 90 50 91 Q26 90 26 66 Q26 44 42 34Z" fill="${c}" stroke="#1c1008" stroke-width="2.2"/><path d="M34 52 Q31 66 36 78" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/><path d="M39 8 Q50 3 61 8 L64 24 Q50 30 36 24Z" fill="#b8382a" stroke="#1c1008" stroke-width="2"/><path d="M37 21 Q50 27 63 21" fill="none" stroke="#e6c27a" stroke-width="2.4"/><path d="M42 48h20v28h-20z" fill="#f4e8cc" stroke="#4a2c18" stroke-width="1.4"/>${mark}`;

const I = {
  luohan: ['gold', `${slash(38, 58, 52, -78, 40, 13, '#ffb42e', .9)}${art('shen', [975, 678], [76, 50], .31, [560, 585, 990, 900])}${spark(82, 50, 9, '#ffc53a')}${wave('M92 28 Q100 50 92 74', 3, '#ffd873')}`],
  jingang: ['amber', `${art('hero', [975, 655], [60, 46], .27, [540, 570, 990, 1000])}${beam(62, 46, 106, 43, 1.6, 12, '#ffb01e')}${spark(63, 46, 8, '#ffd257', 10)}${rot(-5, `${wave('M77 32 Q83 45 77 58 M87 26 Q95 43 87 62', 2.6, '#ffe39a')}`, 72, 44)}`],
  taiji: ['teal', `<g opacity=".95" filter="url(#dry)">${at(-7, -13, 1.14, yy)}</g>${art('locals', [715, 80], [46, 34], .33, [620, 0, 790, 420])}${at(62, 60, .86, rot(48, sword, 0, 0))}${slash(50, 50, 47, 20, 140, 6, '#8ff0ff', .9)}`],
  liumai: ['cyan', `${ring(6, i => { const [x, y] = polar(30, 74, 88, -84 + i * 17); const [a, b] = polar(30, 74, 24, -84 + i * 17); return beam(a, b, x, y, .8, 3.4, i % 2 ? '#4cd2ff' : '#a6ecff'); })}${art('hero', [1385, 634], [40, 62], .5, [[1270, 640], [1320, 636], [1350, 622], [1420, 605], [1420, 660], [1380, 672], [1365, 720], [1340, 745], [1300, 720], [1260, 700]], { turn: -14 })}${spark(47, 55, 6, '#9beaff')}`],
  huayu: ['green', `${art('locals', [1400, 600], [27, 42], .34, [1300, 515, 1500, 900])}${ring(7, i => { const a = -62 + i * 19, [x, y] = polar(30, 62, 56 + (i % 2) * 9, a); return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${a + 90}) scale(.92)">${needle}</g>`; })}${petal(54, 20, 30, 1.1)}${petal(66, 88, 80, 1.2)}${petal(56, 54, -20, 1)}${petal(88, 56, 10, 1.1)}${petal(20, 90, 140, 1.1)}`],
  yiyang: ['red', `${disc(66, 24, 15, '#ffd86a', .95)}${ring(12, i => rot(i * 30, '<path d="M64.800 5 L66-7 L67.200 5Z" fill="#fff0b0"/>', 66, 24))}${art('hero', [255, 523], [62, 32], .33, [80, 505, 420, 800])}${spark(64, 25, 7, '#fff0a0')}${beam(64, 25, 100, -4, 1, 4, '#ffcf4a')}`],
  lingbo: ['jade', `${art('hero', [1350, 240], [28, 44], .2, [1080, 30, 1480, 470], { extra: 'opacity=".28"', dye: 'dJade' })}${art('hero', [1350, 240], [42, 46], .2, [1080, 30, 1480, 470], { extra: 'opacity=".5"', dye: 'dJade' })}${art('hero', [1350, 240], [58, 48], .21, [1080, 30, 1480, 470])}${wave('M4 90 Q28 80 52 90 Q74 99 98 88 M18 98 Q44 90 66 98', 3, '#baffea')}<ellipse cx="82" cy="91" rx="13" ry="3.6" fill="none" stroke="#eafff8" stroke-width="1.6"/><ellipse cx="24" cy="85" rx="10" ry="2.8" fill="none" stroke="#eafff8" stroke-width="1.3"/>`],
  podao: ['orange', `${slash(38, 60, 60, -104, 28, 21, '#ff7a24')}${art('actors', [1505, 197], [62, 48], .28, [1070, 100, 1520, 440])}${at(71, 29, .84, rot(30, saber, 0, 0))}${art('actors', [1505, 197], [62, 48], .28, [1488, 180, 1520, 212])}${spark(90, 82, 7, '#ff9a3c')}`],
  xuefeng: ['red', `${slash(50, 52, 47, 150, 300, 13, '#e02a1c')}${slash(50, 52, 47, 330, 480, 13, '#ff4a34')}${art('actors', [745, 180], [49, 46], .235, [510, 40, 915, 455])}${slash(50, 54, 36, 40, 170, 6, '#ff8a6a', .95)}`],
  xianglong: ['gold', `${mist(54, 46, 30, '#ffce4a')}<g filter="url(#dGold)"><g filter="url(#ink)">${at(6, -4, .94, dragon)}</g></g>${art('shen', [975, 678], [58, 74], .19, [560, 585, 990, 1000])}${spark(61, 74, 5, '#ffe28a')}${wave('M66 74 Q84 70 96 76 M62 84 Q80 82 92 90', 2.6, '#ffe9a0')}`],
  jinzhong: ['gold', `${disc(50, 48, 34, '#ffd257', .55)}${art('shen', [1290, 720], [50, 46], .2, [1140, 580, 1460, 990])}${bell} fill="#ffc53a" opacity=".36"/>${bell} fill="none" stroke="#fff0b4" stroke-width="2.6" filter="url(#dry)"/><g color="#ffe9a0" opacity=".85">${line('M23 40 Q50 48 77 40 M21 52 Q50 60 79 52 M13 79 Q50 89 87 79', 1.7)}</g>${wave('M4 40 Q0 58 5 74 M96 40 Q100 58 95 74', 2.4, '#ffd873')}`],
  dugu: ['steel', `${ring(9, i => rot(-72 + i * 18, `<g transform="translate(50 26) scale(${i === 4 ? .72 : .62})">${sword}</g>`, 50, 78))}${art('shen', [258, 200], [50, 66], .27, [170, 0, 360, 340])}`],

  chunyang: ['amber', `${disc(50, 42, 30, '#ffcf52', .9)}${ring(10, i => rot(i * 36, '<path d="M50 8 Q57-2 52-10 Q45-2 50 8Z" fill="#ff9a2c" filter="url(#dry)"/>', 50, 42))}${sit('#ffdf70')}`],
  zixia: ['purple', `${disc(50, 40, 19, '#ffd9a0')}${ring(9, i => rot(-80 + i * 20, '<path d="M48.500 16 L50-16 L51.500 16Z" fill="#ffc4e6" opacity=".75"/>', 50, 40))}${art('hills', [430, 160], [50, 74], .16, [0, 20, 1000, 700], { dye: 'dPurple' })}${wave('M-4 62 Q14 48 26 60 Q36 46 50 58 Q62 46 74 60 Q88 50 104 62', 6, '#c77be8', .95)}${wave('M-4 76 Q18 66 34 76 Q52 64 70 76 Q86 68 104 78', 5, '#f0b4ff', .9)}`],
  jiuyin: ['ice', `${mist(62, 34, 26, '#dff4ff')}<circle cx="62" cy="34" r="24" fill="#edf8ff"/><g opacity=".4"><circle cx="54" cy="27" r="5" fill="#8fb4cc"/><circle cx="69" cy="42" r="7" fill="#8fb4cc"/><circle cx="71" cy="23" r="3" fill="#8fb4cc"/></g>${art('woods', [250, 460], [30, 96], .185, [0, 0, 500, 480], { dye: 'dIce' })}${at(68, 62, .28, flake)}${at(4, 4, .2, flake)}${wave('M-2 92 Q24 84 50 92 Q76 100 102 88', 4, '#bfe9ff')}`],
  yijin: ['gold', `${ring(3, i => `<circle cx="50" cy="50" r="${32 + i * 8}" fill="none" stroke="#ffdc7a" stroke-width="${2.6 - i * .7}" opacity="${.85 - i * .22}" filter="url(#dry)"/>`)}${sit('#ffb52e', `${line('M50 24 V66 M50 40 Q36 42 30 58 M50 40 Q64 42 70 58', 1.500, 'color="#ff7a1c" opacity=".9"')}${[[50, 32], [50, 42], [50, 52], [37, 45], [63, 45], [30, 58], [70, 58]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#ff9a24" filter="url(#glow)"/><circle cx="${x}" cy="${y}" r="1.7" fill="#fffbd8"/>`).join('')}`)}`],
  taijixin: ['teal', `${disc(50, 50, 38, '#8fe8f4', .35)}<g filter="url(#dry)">${at(9, 9, .82, yy)}</g>${ring(8, i => rot(i * 45, `<g fill="#e8fbff" stroke="#10242c" stroke-width=".8">${i % 2 ? '<path d="M39 4h22v4.4H39zM39 11h9.6v4.4H39zM51.4 11H61v4.4h-9.6z"/>' : '<path d="M39 4h9.6v4.4H39zM51.4 4H61v4.4h-9.6zM39 11h22v4.4H39z"/>'}</g>`))}`],
  beiming: ['violet', `${ring(4, i => rot(i * 90 + 20, `<path d="M50 50 Q66 44 70 28 Q72 8 48 2 Q62 14 58 28 Q56 40 50 50Z" fill="${i % 2 ? '#7a4be0' : '#b79aff'}" filter="url(#dry)"/>`))}${sit('#b48cff')}`],

  sword: ['steel', `${slash(50, 50, 45, -60, 60, 7, '#cfe4f4', .8)}${at(50, 51, 1.2, rot(40, sword, 0, 0))}`],
  saber: ['steel', `${slash(46, 54, 47, -96, 20, 9, '#f0d8c0', .8)}${at(48, 50, 1.14, rot(38, saber, 0, 0))}`],
  fist: ['bronze', `${art('shen', [1330, 650], [54, 44], .52, [1190, 595, 1400, 800])}`],
  ult: ['red', `<g filter="url(#dry)" fill="#ffa834">${at(-22, -24, 1.44, flame)}</g>${art('shen', [290, 540], [58, 24], .3, [120, 520, 400, 860])}${spark(58, 22, 9, '#ffd257', 10)}`],
  jade: ['jade', `<circle cx="50" cy="42" r="19" fill="none" stroke="#9df5cf" stroke-width="13"/>${line('M50 17 V4 M50 66 V74', 3.4, 'color="#d8503a"')}<path d="M44 73h12l-2 7 4 17H42l4-17Z" fill="#d8503a"/>`],
  book: ['bronze', `<path d="M22 14 L74 10 L80 82 L28 88Z" fill="#4c6e9c"/><path d="M30 86 L80 81 L82 87 L32 92Z" fill="#fff3d8"/><path d="M50 20 L65 19 L68 58 L53 59Z" fill="#fff3d8"/><g ${dark}>${line('M56 27 h5 M57 36 h5 M58 45 h5', 2.4)}</g>${line('M30 17 L35 85', 2.2, 'color="#e8d8a8"')}`],
  wine: ['orange', `${art('quayside', [1262, 738], [50, 54], .44, [1186, 652, 1345, 832])}`],
  med_pill: ['green', `<path d="M43 14h14v9 Q68 28 66 39 Q63 46 60 48 Q79 54 77 72 Q74 91 50 91 Q26 91 23 72 Q21 54 40 48 Q34 44 34 37 Q34 27 43 23Z" fill="#e5a44c"/><path d="M44 6h12v10H44z" fill="#7a3426"/>${line('M37 47 Q50 53 63 47', 5, 'color="#d8402c"')}<path d="M49 84 Q46 72 50 58 Q54 72 51 84Z M48 74 Q36 72 35 62 Q47 62 49 72Z M52 74 Q64 72 65 62 Q53 62 51 72Z" fill="#eaffc8"/>`],
  med_pill2: ['amber', `<path d="M20 44h60l-5 40Q50 96 25 84Z" fill="#e9dcc2"/><path d="M16 36 Q50 26 84 36 L82 48 Q50 56 18 48Z" fill="#b5522c"/><path d="M42 24h16v9H42z" fill="#d9a441"/><path d="M50 88 Q30 76 36 58 Q48 60 50 72 Q52 60 64 58 Q70 76 50 88Z" fill="#5f9a4a"/>`],
  med_pill3: ['ice', `${ring(6, i => rot(i * 60, '<path d="M50 46 Q38 32 50 14 Q62 32 50 46Z" fill="#fff"/>', 50, 46))}<circle cx="50" cy="46" r="12" fill="#ffe08a"/>${line('M18 78 Q50 96 82 78', 5, 'color="#8fe0c0"')}<circle cx="28" cy="76" r="8" fill="#e8f4ff"/><circle cx="72" cy="76" r="8" fill="#e8f4ff"/><circle cx="50" cy="84" r="8" fill="#e8f4ff"/>`],
  med_breath: ['teal', `${line('M12 62 Q30 72 48 62 Q66 52 88 62 M16 78 Q34 88 52 78 Q68 69 86 77', 6)}${line('M24 45 Q30 14 54 16 Q74 20 70 37 Q64 50 51 44 Q44 36 54 32', 6.5)}`],
  med_clear: ['jade', `<path d="M18 82 Q8 34 48 22 Q72 16 88 10 Q90 48 70 68 Q50 86 26 76Z" fill="#7ee08a"/><g color="#1f6a48">${line('M16 90 Q36 56 74 26 M38 60 L34 42 M50 48 L48 32 M44 56 L62 58 M56 43 L74 45', 2.8)}</g><path d="M72 62 Q84 78 82 85 Q79 94 71 94 Q61 93 61 84 Q62 76 72 62Z" fill="#dffcff"/>`],
  med_iron: ['bronze', vial('#5c6a72', '<path d="M46 53h12M46 62h12M52 53v18" stroke="#8c2a1c" stroke-width="2.6" stroke-linecap="round"/>')],
  med_oil: ['orange', `${at(21, -4, .58, flame)}<path d="M36 44h28v9 Q82 60 79 76 Q75 92 50 92 Q25 92 21 76 Q18 60 36 53Z" fill="#7c4a30"/><path d="M33 42h34v7H33z" fill="#c98a4a"/>${line('M31 70 Q50 77 69 70', 3, 'color="#ff9a4a"')}`],

  gear_head1: ['indigo', `${art('locals', [410, 64], [50, 52], .84, [[368, 62], [370, 44], [394, 31], [430, 34], [449, 51], [453, 61], [430, 60], [414, 64], [404, 80], [388, 76], [374, 72]], { dye: 'dBlue' })}<path d="M22 58 Q8 74 14 92 L26 84 Q26 70 34 62Z M30 60 Q24 80 32 96 L42 86 Q38 72 42 62Z" fill="#4c74a0" stroke="#17202c" stroke-width="1.8"/>`],
  gear_head2: ['bronze', `<path d="M50 14 Q56 14 60 22 L95 62 Q74 76 50 76 Q26 76 5 62 L40 22 Q44 14 50 14Z" fill="url(#rattan)" stroke="#20130a" stroke-width="2.4"/><path d="M50 14 Q56 14 60 22 L95 62 Q74 76 50 76Z" fill="#2a1406" opacity=".34"/><g color="#5c3a18" opacity=".8">${line('M46 18 L20 69 M49 16 L38 75 M52 16 L62 75 M55 18 L80 69 M30 36 Q50 44 70 36 M18 51 Q50 64 82 51', 1.3)}</g><path d="M6 62 Q50 82 94 62 L92 67 Q50 88 8 67Z" fill="#8a5a28" stroke="#20130a" stroke-width="1.6"/>${line('M26 73 Q32 92 50 95 Q68 92 74 73', 5, 'color="#20130a"')}${line('M26 73 Q32 92 50 95 Q68 92 74 73', 2.8, 'color="#c23a28"')}`],
  gear_head3: ['orange', `<path d="M12 48 Q50 28 88 48 L85 66 Q50 48 15 66Z" fill="#b4603a" stroke="#20100a" stroke-width="2.4"/><path d="M14 49 Q50 30 86 49" fill="none" stroke="#f0b27a" stroke-width="2"/><g color="#6c2f18">${line('M24 48 L27 60 M34 44 L36 55 M66 44 L64 55 M76 48 L73 60', 1.8)}</g><circle cx="50" cy="47" r="12.500" fill="#d9a441" stroke="#20100a" stroke-width="2.2"/><circle cx="50" cy="47" r="7.6" fill="#c4281c" stroke="#5a1008" stroke-width="1.4"/><path d="M45.500 43 Q49 39 53 42" fill="none" stroke="#ffc8b8" stroke-width="2" stroke-linecap="round"/><path d="M86 56 Q98 66 92 86 L83 78 Q84 68 78 62Z M80 60 Q84 78 74 94 L67 84 Q74 74 71 62Z" fill="url(#silk)" stroke="#20100a" stroke-width="1.8"/>`],
  gear_head4: ['jade', guan('#e4f0e4', '#6fae98', '#35b08c', '#d9a441')],
  gear_head5: ['ice', `${mist(50, 44, 26, '#cfeeff')}${guan('#f2fbff', '#6db4dc', '#2f7fd0', '#d4e2ec')}${at(74, 4, .24, flake)}${at(2, 4, .2, flake)}`],
  gear_body1: ['bronze', `${art('locals', [140, 700], [50, 52], .47, [[116, 625], [135, 603], [160, 602], [185, 612], [205, 640], [216, 700], [232, 780], [215, 795], [165, 822], [70, 850], [60, 800], [66, 680], [84, 640]])}`],
  gear_body2: ['indigo', `${art('locals', [147, 210], [50, 52], .405, [[78, 120], [118, 100], [132, 88], [160, 98], [180, 106], [192, 98], [216, 112], [238, 200], [236, 290], [180, 335], [50, 330], [50, 190]], { dye: 'dBlue' })}`],
  gear_body3: ['orange', `${art('locals', [388, 730], [50, 52], .4, [[312, 615], [355, 595], [372, 590], [385, 604], [415, 612], [432, 600], [462, 618], [475, 700], [482, 800], [370, 860], [290, 850], [290, 690]])}`],
  gear_body4: ['teal', `${art('locals', [885, 250], [52, 58], .345, [[820, 130], [862, 95], [880, 88], [908, 104], [930, 98], [945, 110], [962, 190], [985, 370], [960, 440], [780, 440], [780, 380], [810, 260]], { dye: 'dTeal' })}`],
  gear_body5: ['ice', `${mist(50, 46, 26, '#cfeeff')}${art('locals', [1140, 220], [50, 52], .355, [[1075, 105], [1100, 92], [1135, 100], [1190, 100], [1215, 120], [1240, 190], [1240, 380], [1000, 420], [1000, 250]], { dye: 'dIceArmor' })}${at(76, 4, .22, flake)}`],
  gear_wrist1: ['bronze', `${art('locals', [330, 765], [52, 50], .92, [[300, 722], [352, 712], [360, 800], [345, 818], [312, 815]], { turn: -24 })}`],
  gear_wrist2: ['orange', `${art('shen', [935, 682], [50, 50], .93, [880, 640, 990, 725], { turn: -28 })}`],
  gear_wrist3: ['steel', `${art('actors', [1470, 198], [50, 50], 0.98, [1420, 160, 1520, 235], { turn: -28 })}${art('actors', [1470, 198], [50, 50], 0.98, [[1446, 170], [1490, 170], [1490, 225], [1452, 225]], { turn: -28, dye: 'dSteel' })}`],
  gear_wrist4: ['teal', `${art('hero', [945, 657], [50, 50], 0.98, [895, 630, 992, 700], { turn: -28 })}${art('hero', [945, 657], [50, 50], 0.98, [[895, 620], [962, 630], [962, 690], [895, 705]], { turn: -28, dye: 'dTeal' })}`],
  gear_wrist5: ['ice', `${mist(50, 50, 26, '#cfeeff')}${art('shen', [935, 682], [50, 50], 0.93, [880, 640, 990, 725], { turn: -28 })}${art('shen', [935, 682], [50, 50], 0.93, [[908, 660], [954, 655], [954, 705], [913, 712]], { turn: -28, dye: 'dIceArmor' })}${at(6, 6, .24, flake)}${at(76, 72, .18, flake)}`],
  gear_boot1: ['green', `${art('locals', [462, 420], [50, 52], .88, [424, 376, 500, 470])}`],
  gear_boot2: ['bronze', `${art('shen', [308, 446], [50, 52], .8, [270, 402, 350, 500])}`],
  gear_boot3: ['orange', `${art('actors', [283, 412], [50, 52], .8, [[246, 384], [282, 381], [300, 378], [330, 440], [330, 470], [240, 470]])}`],
  gear_boot4: ['teal', `${art('hero', [334, 438], [50, 50], .98, [[300, 409], [329, 407], [332, 440], [372, 460], [372, 480], [300, 480]], { dye: 'dTeal' })}${wave('M4 88 Q24 78 40 88 Q56 98 74 88 Q86 82 98 88', 3.4, '#c8fff0', .9)}`],
  gear_boot5: ['ice', `${mist(50, 50, 26, '#cfeeff')}${art('actors', [283, 412], [50, 52], .8, [[246, 384], [282, 381], [300, 378], [330, 440], [330, 470], [240, 470]], { dye: 'dIceArmor' })}<path d="M22 22 Q28 12 38 18 Q48 10 56 18 Q66 14 68 26 Q62 34 54 30 Q46 36 38 31 Q26 36 22 22Z" fill="#f4fbff" stroke="#24465a" stroke-width="1.8"/>${at(74, 10, .22, flake)}`],
};

// 每种底色：深、中、浅，山水按明暗映射到这三色
const TONE = {
  gold: ['#2a1606', '#8a5a18', '#f0cf86'], amber: ['#2c1204', '#a4551a', '#ffd48a'], teal: ['#06201f', '#23636a', '#a8dcd8'], cyan: ['#071a30', '#1f5f8c', '#a8dcf4'], green: ['#101c08', '#4a6a2a', '#cfe0a0'], red: ['#25060a', '#8c2a22', '#f0b090'],
  jade: ['#06201a', '#2a7060', '#b4e6d0'], orange: ['#280e04', '#94441c', '#f4bc88'], steel: ['#10161e', '#48586a', '#c4d0da'], purple: ['#1c0a28', '#6c3a80', '#f0c0e0'], ice: ['#081a2c', '#38688c', '#cfe8f6'], violet: ['#0e0824', '#40307c', '#b8a8ec'], bronze: ['#20140a', '#6a4c2c', '#d8bc90'], indigo: ['#0c1424', '#364e74', '#b4c6dc'],
};
const DYE = { dBlue: [.62, .82, 1.18], dTeal: [.66, 1.02, .98], dJade: [.5, 1.1, .95], dSteel: [1.15, 1.3, 1.5], dGold: [1.5, 1.12, .52], dPurple: [.86, .62, 1.06], dIce: [.62, .86, 1.1], dIceArmor: [1.05, 1.5, 1.9] };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
const ids = Object.keys(I), rows = Math.ceil(ids.length / COLS), W = COLS * CELL, H = rows * CELL;
const cell = (id, i, off) => {
  const [tone, body] = I[id], x = i % COLS * 100, y = (i / COLS | 0) * 100, sx = (i * 37 % 11) * 90, item = /^(gear|med|sword|saber|wine|book|jade)/.test(id), paint = /<image|<use|filter=/.test(body);
  return `<g transform="translate(${x} ${y})" ${off ? 'filter="url(#off)"' : ''}><g clip-path="url(#tile)">
    <g filter="url(#t-${tone})"><rect width="100" height="100" fill="#8c8c8c"/><g transform="translate(${-sx * .17 - 6} ${item ? -4 : -10}) scale(.17)" opacity="${item ? .55 : .9}"><use href="#art-hills"/></g><rect width="100" height="100" filter="url(#wash)" opacity=".5"/></g>
    <circle cx="50" cy="48" r="52" fill="url(#halo)"/>
    <g transform="translate(6 6) scale(.88)" fill="url(#metal)" color="${TONE[tone][2]}" filter="url(#${paint ? 'cut' : 'ink'})">${body}</g>
    <rect width="100" height="100" fill="url(#shade)"/></g>
    <rect x="3.4" y="3.4" width="93.200" height="93.200" rx="9" fill="none" stroke="#120b06" stroke-width="3.6"/><rect x="5.600" y="5.600" width="88.800" height="88.800" rx="7" fill="none" stroke="url(#rim)" stroke-width="1.500"/>
    <path d="M6 18V6H18 M82 6H94V18 M94 82V94H82 M18 94H6V82" fill="none" stroke="#e6c27a" stroke-width="2.2" stroke-linejoin="round"/></g>`;
};
const inline = (f, mime) => `data:${mime};base64,` + fs.readFileSync(f).toString('base64'), ART = path.join(root, '../jianghu/art');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H * 2}" viewBox="0 0 ${COLS * 100} ${rows * 200}"><defs>
  ${Object.entries(SIZE).map(([n, [w, h]]) => `<image id="art-${n}" width="${w}" height="${h}" href="${inline(path.join(ART, n + '.png'), 'image/png')}"/>`).join('')}
  ${Object.entries(TEX).map(([n, f]) => `<pattern id="${n}" patternUnits="userSpaceOnUse" width="60" height="60"><image width="60" height="60" preserveAspectRatio="xMidYMid slice" href="${inline(path.join(root, '../art/textures', f), 'image/jpeg')}"/></pattern>`).join('')}
  <clipPath id="tile"><rect x="3" y="3" width="94" height="94" rx="9"/></clipPath>
  <linearGradient id="shade" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".07"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-opacity="0"/><stop offset="1" stop-opacity=".4"/></linearGradient>
  <linearGradient id="rim" x2="1" y2="1"><stop stop-color="#f2d798"/><stop offset=".5" stop-color="#8a6430"/><stop offset="1" stop-color="#d8b068"/></linearGradient>
  <linearGradient id="metal" gradientUnits="userSpaceOnUse" x1="20" y1="5" x2="70" y2="98"><stop stop-color="#fffdf2"/><stop offset=".5" stop-color="#d8d2c4"/><stop offset="1" stop-color="#7c766c"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="#fff6da" stop-opacity=".3"/><stop offset=".6" stop-color="#fff6da" stop-opacity="0"/><stop offset="1" stop-color="#0a0502" stop-opacity=".5"/></radialGradient>
  ${Object.entries(TONE).map(([n, c]) => { const v = c.map(hex); return `<filter id="t-${n}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>${['R', 'G', 'B'].map((k, j) => `<feFunc${k} type="table" tableValues="${v[0][j]} ${v[0][j]} ${v[1][j]} ${(v[1][j] + v[2][j]) / 2} ${v[2][j]}"/>`).join('')}</feComponentTransfer></filter>`; }).join('')}
  ${Object.entries(DYE).map(([n, c]) => `<filter id="${n}" color-interpolation-filters="sRGB"><feColorMatrix values="${c.map((k, j) => [0, 1, 2].map(m => (k * (j === m ? .3 : 0) + k * .7 * [.3, .59, .11][m]).toFixed(3)).join(' ') + ' 0 0').join(' ')} 0 0 0 1 0"/></filter>`).join('')}
  <filter id="wash" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".03 .05" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 .05  0 0 0 0 .05  0 0 0 0 .05  1.9 0 0 0 -.62"/></filter>
  <filter id="soft" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="11"/></filter>
  <filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3.4"/></filter>
  <filter id="dry" x="-.3" y="-.3" width="1.6" height="1.6" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".09 .02" numOctaves="3" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.500" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 5 0 0 0 -1.500" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>
  <filter id="cut" x="-.2" y="-.2" width="1.4" height="1.4" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="3"/><feComponentTransfer result="s"><feFuncA type="linear" slope=".62"/></feComponentTransfer><feConvolveMatrix in="SourceGraphic" order="3" preserveAlpha="true" kernelMatrix="0 -.35 0 -.35 2.4 -.35 0 -.35 0" result="c"/><feMerge><feMergeNode in="s"/><feMergeNode in="c"/></feMerge></filter>
  <filter id="ink" x="-.2" y="-.2" width="1.4" height="1.4" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2" xChannelSelector="R" yChannelSelector="G" result="s"/>
    <feMorphology in="s" operator="dilate" radius="1.7" result="d"/><feFlood flood-color="#140c08"/><feComposite in2="d" operator="in" result="line"/>
    <feGaussianBlur in="d" stdDeviation="5"/><feColorMatrix values="0 0 0 0 .04 0 0 0 0 .02 0 0 0 0 .01 0 0 0 .8 0" result="drop"/>
    <feGaussianBlur in="s" stdDeviation="2.2" result="b"/><feSpecularLighting in="b" surfaceScale="4" specularConstant=".62" specularExponent="16" lighting-color="#fff8e0" result="l"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting><feComposite in="l" in2="s" operator="in" result="lit"/>
    <feDiffuseLighting in="b" surfaceScale="3" diffuseConstant="1.25" lighting-color="#fff" result="df"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting><feComposite in="s" in2="df" operator="arithmetic" k1="1" result="body"/><feComposite in="body" in2="s" operator="in" result="body"/>
    <feMerge><feMergeNode in="drop"/><feMergeNode in="line"/><feMergeNode in="body"/><feMergeNode in="lit"/></feMerge></filter>
  <filter id="off" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".12"/><feComponentTransfer><feFuncR type="linear" slope=".46"/><feFuncG type="linear" slope=".45"/><feFuncB type="linear" slope=".47"/></feComponentTransfer></filter>
</defs>${ids.map((id, i) => cell(id, i)).join('')}<g transform="translate(0 ${rows * 100})">${ids.map((id, i) => cell(id, i, true)).join('')}</g></svg>`;

const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H * 2 } });
await page.setContent(`<style>body{margin:0;background:transparent}svg{display:block}</style>${svg}`);
const png = (await page.screenshot({ omitBackground: true, type: 'png' })).toString('base64');
const webp = await page.evaluate(async b => { const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/webp', .9).split(',')[1]; }, png);
await browser.close();
fs.writeFileSync(path.join(root, 'assets/ui/icons.webp'), Buffer.from(webp, 'base64'));
fs.writeFileSync(path.join(root, 'src/ui/icon-map.js'), `// 由 tools/icons.mjs 生成，不要手改。图集上半是亮起的图标，下半是同一顺序的暗图标\nexport const ICON_CELL = ${CELL}, ICON_COLS = ${COLS}, ICON_ROWS = ${rows};\nexport const ICON_IDS = ${JSON.stringify(ids).replaceAll('"', "'").replaceAll(',', ', ')};\n`);
if (process.argv[2]) fs.writeFileSync(process.argv[2], Buffer.from(png, 'base64'));
console.log(`${ids.length} 个图标，${(webp.length * .75 / 1024).toFixed(0)} KB`);
