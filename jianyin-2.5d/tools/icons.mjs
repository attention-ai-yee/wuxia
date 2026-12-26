// 画武学、内功、兵器、药品图标：node tools/icons.mjs [预览.png]，输出 assets/ui/icons.webp 与 src/ui/icon-map.js
// 每个图标在 100×100 的格子里只画形状，描边、受光、底色和笔触由同一套滤镜统一处理，换新图标不必另调画风。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), CELL = 160, COLS = 6;
const gold = '#ffc24a', cyan = '#6fdcff', fire = '#ff8436', ice = '#a5e2ff', purple = '#b98aff', green = '#a6e06a', jade = '#7cf0c0', red = '#ff5240', steel = '#dfe6ee', bronze = '#e0b06a';

const rot = (a, s, x = 50, y = 50) => `<g transform="rotate(${a} ${x} ${y})">${s}</g>`;
const at = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const line = (d, w, o = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const dark = 'color="#2a1a10"';
// 剑：尖朝上，中心在原点，长约 84
const sword = '<path d="M0-46 L4.6-37 L4.2 17 L-4.2 17 L-4.6-37Z"/><path d="M0-40V15" stroke="#5a6a78" stroke-width="1.3" fill="none"/><path d="M-13 17 Q0 12 13 17 L11 22 Q0 19 -11 22Z" fill="#d9a441"/><path d="M-2.6 21h5.2v15h-5.2z" fill="#7a3426"/><circle cy="38" r="3.8" fill="#d9a441"/>';
const saber = '<path d="M-5-45 Q14-34 12-8 Q11 8 6 18 L-5 18 Q-1-8 -5-45Z"/><path d="M-1-30 Q5-14 1 14" stroke="#6b5148" stroke-width="1.3" fill="none"/><path d="M-10 18h21v5h-21z" fill="#d9a441"/><path d="M-3 22h7l1 17h-7z" fill="#7a3426"/><circle cx="2" cy="42" r="4" fill="none" stroke="#d9a441" stroke-width="2.4"/>';
const needle = '<path d="M0-24 L2.6-8 L1.5 15 L-1.5 15 L-2.6-8Z"/><path d="M-4.5 13 L0 9 L4.5 13 L0 23Z" fill="#d95a3a"/>';
// 正面拳头：四指节、拇指横压
const fist = '<path d="M25 44 Q25 31 35 31 Q38 26 45 28 Q50 24 56 28 Q63 26 66 32 Q76 32 76 44 L76 60 Q75 72 66 76 L64 88 L36 88 L34 76 Q25 70 25 58Z"/>' +
  `<g ${dark}>${line('M38 33 V51 M51 30 V51 M64 33 V51', 2.4)}${line('M27 52 Q50 56 75 51', 2)}${line('M31 55 Q46 53 58 60 Q61 67 53 69 Q42 67 34 70', 2.6)}</g>`;
// 剑指：食指伸直，余指收拢，指尖朝上
const finger = '<path d="M44 50 L45 17 Q46 10 51 10 Q57 10 57 17 L58 43 Q66 41 68 48 Q76 48 76 57 L74 70 Q72 80 64 83 L63 94 L38 94 L37 82 Q28 74 26 60 Q25 52 32 51 Q38 52 40 60Z"/>' +
  `<g ${dark}>${line('M58 44 L58 60 M68 49 L67 63', 2.2)}${line('M41 61 Q50 57 60 62 Q63 68 55 71 L46 71', 2.4)}${line('M47 27h8', 1.4)}</g>`;
const palm = '<g fill="none" stroke="#fff" stroke-width="10.5" stroke-linecap="round"><path d="M37 52 L32 27 M46 49 L44 17 M56 49 L58 18 M66 53 L71 29 M33 68 L18 54"/></g><path d="M31 50 Q50 42 72 50 Q75 68 66 80 L64 94 L38 94 L37 82 Q27 72 31 50Z"/>' +
  `<g ${dark}>${line('M36 61 Q50 55 68 60 M45 80 Q44 67 34 66', 2)}</g>`;
const yy = '<circle cx="50" cy="50" r="30" fill="#f6f8f6"/><path d="M50 20 A30 30 0 0 1 50 80 A15 15 0 0 1 50 50 A15 15 0 0 0 50 20Z" fill="#1c2a36"/><circle cx="50" cy="35" r="4.6" fill="#1c2a36"/><circle cx="50" cy="65" r="4.6" fill="#f6f8f6"/>';
const flame = '<path d="M50 14 Q55 30 66 40 Q80 54 72 72 Q65 88 50 88 Q34 88 28 73 Q22 57 35 44 Q35 54 41 57 Q38 34 50 14Z"/><path d="M51 48 Q53 58 60 64 Q64 76 51 82 Q38 78 41 66 Q47 62 51 48Z" fill="#fff3c0"/>';
const flake = ring(6, i => rot(i * 60, line('M50 50 V22 M50 31 L43 25 M50 31 L57 25 M50 40 L45 36 M50 40 L55 36', 3.6)));

const I = {
  luohan: [gold, `${at(8, 4, .94, fist)}${line('M7 30 H20 M4 48 H17 M7 66 H20', 4, 'opacity=".85"')}${line('M84 16 L93 8 M89 28 L98 25 M73 10 L76 2', 4)}`],
  jingang: [gold, `${rot(82, at(4, 22, .86, finger))}<path d="M62 45 L104 22 L104 68Z" fill="#fff3bd"/>${ring(8, i => rot(i * 45 + 22, '<path d="M60.5 45 L63 27 L65.500 45Z" fill="#fff"/>', 63, 45))}${line('M80 14 L88 6 M82 78 L91 86', 3.6)}`],
  taiji: [cyan, `${at(-2, -2, 1.04, yy)}${at(50, 52, 1.12, rot(45, sword, 0, 0))}`],
  liumai: [cyan, `${ring(6, i => rot(-64 + i * 23, '<path d="M18 86 L15.6 32 L18 3 L20.4 32Z"/>', 18, 86).replace('<path', `<path fill="${['#fff', '#bff2ff', '#8fe6ff', '#fff', '#a9ecff', '#d6f7ff'][i]}"`))}<circle cx="18" cy="86" r="8" fill="#fff"/>`],
  huayu: [green, `${ring(5, i => rot(-56 + i * 28, at(50, 42, 1.25, needle), 50, 100))}${ring(4, i => `<path d="M${16 + i * 22} ${82 + (i % 2) * 6} q5 -8 10 0 q-5 6 -10 0Z" fill="#ff9d86"/>`)}`],
  yiyang: ['#ffe07a', `${at(2, 24, .82, finger)}<circle cx="45" cy="20" r="9.5" fill="#fff8d8"/>${ring(10, i => rot(i * 36, line('M45 5.5 V-1', 3.4), 45, 20))}`],
  lingbo: [jade, `<path d="M39 10 L58 10 L57 38 Q62 46 77 50 Q83 53 81 59 L38 59 Q35 44 39 10Z"/><path d="M38 55h43v5H38z" fill="#2f5a4a"/><path d="M39 14h19v5H39z" fill="#e6fff4"/>${line('M22 70 Q56 80 94 68 M10 80 Q52 96 90 82', 4.4)}${line('M6 26 Q18 20 29 25 M4 42 Q17 35 30 41', 3.6, 'opacity=".8"')}`],
  podao: [fire, `${at(55, 41, 1.12, rot(212, saber, 0, 0))}<path d="M8 80 L24 76 L31 84 L43 74 L52 86 L66 75 L74 83 L93 78 L82 92 L18 92Z" fill="#ffd0a0"/>${line('M14 62 L6 52 M88 62 L96 52', 4)}`],
  xuefeng: [red, `${ring(3, i => rot(i * 120, '<path d="M50 6 Q88 8 92 50 Q80 26 52 26 Q42 26 37 32 Q38 14 50 6Z"/>'))}<circle cx="50" cy="50" r="8" fill="#ffd6c8"/>`],
  xianglong: [gold, `${line('M46 34 Q36 24 34 8 M39 21 Q30 20 24 13 M58 32 Q54 20 60 7 M56 19 Q64 18 69 12', 4.6, 'color="#fff0b0"')}<path d="M6 46 Q18 46 26 40 L14 32 Q32 30 44 35 Q58 28 68 38 L74 45 Q86 41 95 48 Q99 56 92 61 L73 62 L89 68 Q82 80 64 73 Q58 76 60 90 Q46 96 28 90 Q40 82 34 74 Q22 84 8 80 Q21 72 18 64 L4 64 Q14 56 6 46Z"/><path d="M53 45 Q62 40 68 48 Q61 54 53 45Z" fill="#fff"/><circle cx="62" cy="47" r="2.700" fill="#a01a10"/><circle cx="90" cy="52" r="2" fill="#2a1a10"/><path d="M71 62 l3 7 l3.500 -6 M82 62 l2.600 5.500 l3 -5.500" fill="#fff"/>${line('M86 47 Q99 38 90 26 Q84 21 80 26 M88 64 Q99 72 95 86', 2.8, 'color="#fff0b0"')}<g ${dark}>${line('M49 41 Q58 35 69 42 M28 50 Q40 50 45 60 M30 64 Q38 64 44 72', 2.2)}</g>`],
  jinzhong: [gold, `<path d="M50 14 Q70 16 72 42 Q73 62 82 74 L18 74 Q27 62 28 42 Q30 16 50 14Z"/><path d="M42 15 Q42 5 50 5 Q58 5 58 15" fill="none" stroke="#ffdf90" stroke-width="4.5"/><path d="M15 73h70v8H15z" fill="#ffdf90"/><circle cx="50" cy="87" r="6"/><g ${dark}>${line('M29 40 H71 M27 52 H73', 2.2)}${line('M50 20 V38 M39 22 V38 M61 22 V38', 1.8)}</g>`],
  dugu: ['#cfe4ff', `${ring(8, i => { const a = -72 + (i < 4 ? i : i + 1) * 18; return rot(a, `<path d="M50 6 L53.500 14 L52.500 58 L47.500 58 L46.500 14Z"/>`, 50, 92); })}${at(50, 48, 1.08, sword)}`],

  chunyang: [gold, `${ring(8, i => rot(i * 45, '<path d="M50 4 Q59 15 55 27 L44 27 Q50 17 50 4Z"/>'))}<circle cx="50" cy="50" r="19" fill="#fff0b8"/>${line('M50 58 Q41 52 47 44 Q56 41 58 50 Q57 61 46 61', 3, 'color="#c86a18"')}`],
  zixia: ['#ff9a6a', `${ring(7, i => rot(-66 + i * 22, line('M50 46 V10', 3.6, 'opacity=".9"'), 50, 62))}<path d="M10 78 Q6 62 22 60 Q24 44 40 48 Q50 34 63 46 Q78 42 80 58 Q95 60 91 78Z" fill="#f0a4ff"/><g color="#7a3c96">${line('M24 70 Q23 60 33 61 Q41 64 36 71 M52 71 Q48 58 60 57 Q70 60 65 69', 3)}</g>`],
  jiuyin: [ice, `<path d="M60 8 A42 42 0 1 0 92 66 A34 34 0 1 1 60 8Z"/>${at(38, 14, .56, flake)}`],
  yijin: ['#ffd267', `<circle cx="50" cy="22" r="10.5"/><path d="M46 9 Q50 3 54 9Z"/><path d="M50 34 Q65 34 69 45 L77 64 L66 70 L62 57 L63 72 Q86 72 88 82 Q70 93 50 88 Q30 93 12 82 Q14 72 37 72 L38 57 L34 70 L23 64 L31 45 Q35 34 50 34Z"/>${ring(4, i => `<circle cx="50" cy="${42 + i * 11}" r="3.1" fill="#d9481c"/>`)}${line('M50 42 V75', 1.6, 'color="#d9481c"')}${line('M12 36 Q8 20 22 12 M88 36 Q92 20 78 12', 3.4)}`],
  taijixin: [cyan, `${at(16, 16, .68, yy)}${ring(8, i => rot(i * 45, i % 2 ? '<path d="M39 7h22v4.4H39zM39 14h9.6v4.4H39zM51.4 14H61v4.4h-9.6z"/>' : '<path d="M39 7h9.6v4.4H39zM51.4 7H61v4.4h-9.6zM39 14h22v4.4H39z"/>'))}`],
  beiming: [purple, `${ring(3, i => rot(i * 120, line('M50 50 Q60 44 62 34 Q62 17 42 11 Q26 9 14 20', 8)))}<circle cx="50" cy="50" r="8.5" fill="#1a1030"/>${ring(5, i => rot(i * 72 + 20, '<circle cx="50" cy="5" r="2.6"/>'))}`],

  sword: [steel, at(50, 51, 1.12, rot(40, sword, 0, 0))],
  saber: [steel, at(48, 50, 1.08, rot(38, saber, 0, 0))],
  fist: [bronze, at(-1, -7, 1, fist)],
  ult: ['#ffb13d', `${ring(12, i => rot(i * 30, `<path d="M45 32 L50 ${i % 2 ? 12 : 2} L55 32Z"/>`))}${at(17, 15, .66, flame)}`],
  jade: [jade, `<circle cx="50" cy="42" r="19" fill="none" stroke="#9df5cf" stroke-width="13"/>${line('M50 17 V4 M50 66 V74', 3.4, 'color="#d8503a"')}<path d="M44 73h12l-2 7 4 17H42l4-17Z" fill="#d8503a"/>`],
  book: [bronze, `<path d="M22 14 L74 10 L80 82 L28 88Z" fill="#4c6e9c"/><path d="M30 86 L80 81 L82 87 L32 92Z" fill="#fff3d8"/><path d="M50 20 L65 19 L68 58 L53 59Z" fill="#fff3d8"/><g ${dark}>${line('M56 27 h5 M57 36 h5 M58 45 h5', 2.4)}</g>${line('M30 17 L35 85', 2.2, 'color="#e8d8a8"')}`],
  wine: ['#ff9d6b', '<path d="M34 28h32l-2 9 Q84 48 80 70 Q76 90 50 90 Q24 90 20 70 Q16 48 36 37Z" fill="#9a5a34"/><path d="M29 14 Q50 8 71 14 L74 30 Q62 26 56 32 Q50 27 43 32 Q36 26 26 30Z" fill="#e0442f"/><path d="M50 46 L68 63 L50 80 L32 63Z" fill="#ffe9b8"/><path d="M50 54 L59 63 L50 72 L41 63Z" fill="#c23a28"/>'],
  med_pill: [green, `<path d="M43 14h14v9 Q68 28 66 39 Q63 46 60 48 Q79 54 77 72 Q74 91 50 91 Q26 91 23 72 Q21 54 40 48 Q34 44 34 37 Q34 27 43 23Z" fill="#e5a44c"/><path d="M44 6h12v10H44z" fill="#7a3426"/>${line('M37 47 Q50 53 63 47', 5, 'color="#d8402c"')}<path d="M49 84 Q46 72 50 58 Q54 72 51 84Z M48 74 Q36 72 35 62 Q47 62 49 72Z M52 74 Q64 72 65 62 Q53 62 51 72Z" fill="#eaffc8"/>`],
  med_pill2: ['#ffa860', `<path d="M20 44h60l-5 40Q50 96 25 84Z" fill="#e9dcc2"/><path d="M16 36 Q50 26 84 36 L82 48 Q50 56 18 48Z" fill="#b5522c"/><path d="M42 24h16v9H42z" fill="#d9a441"/><path d="M50 88 Q30 76 36 58 Q48 60 50 72 Q52 60 64 58 Q70 76 50 88Z" fill="#5f9a4a"/>`],
  med_pill3: ['#a9d4ff', `${ring(6, i => rot(i * 60, '<path d="M50 46 Q38 32 50 14 Q62 32 50 46Z" fill="#fff"/>', 50, 46))}<circle cx="50" cy="46" r="12" fill="#ffe08a"/>${line('M18 78 Q50 96 82 78', 5, 'color="#8fe0c0"')}<circle cx="28" cy="76" r="8" fill="#e8f4ff"/><circle cx="72" cy="76" r="8" fill="#e8f4ff"/><circle cx="50" cy="84" r="8" fill="#e8f4ff"/>`],
  med_breath: [cyan, `${line('M12 62 Q30 72 48 62 Q66 52 88 62 M16 78 Q34 88 52 78 Q68 69 86 77', 6)}${line('M24 45 Q30 14 54 16 Q74 20 70 37 Q64 50 51 44 Q44 36 54 32', 6.5)}`],
  med_clear: ['#66f0c4', `<path d="M18 82 Q8 34 48 22 Q72 16 88 10 Q90 48 70 68 Q50 86 26 76Z" fill="#7ee08a"/><g color="#1f6a48">${line('M16 90 Q36 56 74 26 M38 60 L34 42 M50 48 L48 32 M44 56 L62 58 M56 43 L74 45', 2.8)}</g><path d="M72 62 Q84 78 82 85 Q79 94 71 94 Q61 93 61 84 Q62 76 72 62Z" fill="#dffcff"/>`],
  med_iron: [bronze, `<path d="M50 8 L84 20 Q86 66 50 94 Q14 66 16 20Z" fill="#9a6a34"/><path d="M50 17 L76 26 Q77 61 50 83 Q23 61 24 26Z" fill="#5c4030"/>${rot(-45, '<path d="M32 43 Q22 45 20 38 Q20 31 26 30 Q27 22 35 24 Q41 28 38 35 H62 Q59 28 65 24 Q73 22 74 30 Q80 31 80 38 Q78 45 68 43Z" transform="translate(0 13)" fill="#fff3d8"/>', 50, 50)}`],
  med_oil: [fire, `${at(21, -4, .58, flame)}<path d="M36 44h28v9 Q82 60 79 76 Q75 92 50 92 Q25 92 21 76 Q18 60 36 53Z" fill="#7c4a30"/><path d="M33 42h34v7H33z" fill="#c98a4a"/>${line('M31 70 Q50 77 69 70', 3, 'color="#ff9a4a"')}`],

  gear_scarf: ['#7fb0d8', `<path d="M14 52 Q20 20 52 20 Q82 22 84 50 Q50 40 14 52Z" fill="#6f9cc4"/><path d="M12 50 Q50 36 86 48 L86 60 Q50 48 12 64Z" fill="#3f6d96"/><path d="M80 52 Q96 60 92 88 L82 80 Q84 66 74 58Z M74 54 Q80 72 70 92 L62 82 Q70 70 66 56Z" fill="#4f80ac"/>`],
  gear_hat: [bronze, `<path d="M50 14 L94 62 Q50 82 6 62Z" fill="#d9b06a"/><g color="#8a5f2c">${line('M50 16 L26 68 M50 16 L42 72 M50 16 L58 72 M50 16 L74 68 M28 40 Q50 48 72 40 M18 53 Q50 64 82 53', 2)}</g>${line('M24 70 Q34 92 50 92 Q66 92 76 70', 3, 'color="#c23a28"')}`],
  gear_crown: ['#bfe4ff', `<path d="M22 70 L18 38 L34 50 L50 18 L66 50 L82 38 L78 70Z" fill="#e8f6ff"/><path d="M20 70h60v12H20z" fill="#d9a441"/><circle cx="50" cy="52" r="7.5" fill="#5fc8b4"/>${line('M6 62 H94', 4, 'color="#d9a441"')}<circle cx="6" cy="62" r="4" fill="#fff"/>`],
  gear_robe: ['#8fc0a8', `<path d="M36 12 L50 22 L64 12 L92 34 L82 54 L72 46 L76 92 L24 92 L28 46 L18 54 L8 34Z" fill="#cfe0d2"/><path d="M36 12 L50 24 L64 12 L70 16 L42 58 L40 50 L52 32 L30 16Z" fill="#4d7f6c"/><path d="M27 56h46v9H27z" fill="#a3442e"/>${line('M50 66 V90', 2.4, 'color="#5c7a6a"')}`],
  gear_armor: ['#c99a6a', `<path d="M26 14 L40 20 Q50 28 60 20 L74 14 L88 30 L78 44 L78 84 Q50 98 22 84 L22 44 L12 30Z" fill="#9a6238"/><g color="#3a2214">${line('M24 46 Q50 56 76 46 M23 58 Q50 68 77 58 M23 70 Q50 80 77 70', 2.6)}</g>${ring(3, i => `<circle cx="${34 + i * 16}" cy="${38 + (i === 1 ? 3 : 0)}" r="4.6" fill="#ffdf90"/>`)}`],
  gear_wrap: ['#d8c8a0', `${rot(-28, `<path d="M32 10h36l-5 80H37Z" fill="#efe2c4"/><g color="#8c7448">${line('M33 24 L67 36 M34 38 L66 50 M35 52 L65 64 M36 66 L64 78', 3)}</g><path d="M62 74 L86 82 L82 92 L60 84Z" fill="#c23a28"/>`)}`],
  gear_bracer: [steel, `${rot(-28, `<path d="M28 10h44l-7 80H35Z" fill="#8a97a4"/><path d="M27 10h46l-1 11H28z M34 80h32l-1 10H35z" fill="#d9a441"/><g color="#3c4854">${line('M31 34 H69 M32 47 H68 M33 60 H67 M34 71 H66', 2.6)}</g><circle cx="50" cy="40" r="5.5" fill="#e04a38"/>`)}`],
  gear_shoe: ['#a8c890', `<path d="M10 56 Q24 44 40 46 L58 54 Q80 58 90 68 Q94 78 88 82 L14 82 Q6 72 10 56Z" fill="#e2d6b0"/><path d="M12 80h78v7H14z" fill="#8a6a3c"/><path d="M12 56 Q26 46 40 46 L44 58 Q28 58 16 66Z" fill="#5a4630"/>${line('M50 54 L46 66 M60 57 L55 69 M70 61 L65 72', 2.8, 'color="#7c9a5c"')}`],
  gear_boot: ['#b08058', `<path d="M30 10h30l-2 40 Q64 60 82 64 Q92 68 90 80 L28 80 Q32 46 30 10Z" fill="#7a4c30"/><path d="M27 78h64v9H27z" fill="#2c1c12"/><path d="M29 10h32v10H29z" fill="#e2c48a"/><g color="#e2c48a">${line('M32 40 H57 M32 50 H58', 3)}</g>`],
};

const ids = Object.keys(I), rows = Math.ceil(ids.length / COLS), W = COLS * CELL, H = rows * CELL;
const cell = (id, i, off) => {
  const [c, art] = I[id], x = i % COLS * 100, y = (i / COLS | 0) * 100;
  return `<g transform="translate(${x} ${y})" ${off ? 'filter="url(#off)"' : ''}><g clip-path="url(#tile)">
    <rect width="100" height="100" fill="#17120f"/><rect width="100" height="100" fill="${c}" opacity=".3"/><rect width="100" height="100" fill="url(#g${i})"/>
    <rect width="100" height="100" filter="url(#wash)" opacity=".42"/>
    <g transform="translate(9 9) scale(.82)" fill="url(#m${i})" color="${c}" filter="url(#ink)">${art}</g>
    <rect width="100" height="100" fill="url(#shade)"/></g>
    <rect x="3.2" y="3.2" width="93.6" height="93.6" rx="15" fill="none" stroke="#0d0907" stroke-width="3"/><rect x="5.6" y="5.6" width="88.8" height="88.8" rx="13" fill="none" stroke="#fff2d0" stroke-opacity=".2" stroke-width="1.2"/></g>`;
};
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H * 2}" viewBox="0 0 ${COLS * 100} ${rows * 200}"><defs>
  <clipPath id="tile"><rect x="3" y="3" width="94" height="94" rx="15"/></clipPath>
  <linearGradient id="shade" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".1"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity=".34"/></linearGradient>
  ${ids.map((id, i) => `<radialGradient id="g${i}" cx=".5" cy=".46" r=".58"><stop stop-color="${I[id][0]}" stop-opacity=".8"/><stop offset=".6" stop-color="${I[id][0]}" stop-opacity=".2"/><stop offset="1" stop-color="${I[id][0]}" stop-opacity="0"/></radialGradient><linearGradient id="m${i}" gradientUnits="userSpaceOnUse" x1="20" y1="5" x2="70" y2="98"><stop stop-color="#fffdf2"/><stop offset=".48" stop-color="${I[id][0]}"/><stop offset="1" stop-color="${I[id][0]}" stop-opacity=".92"/></linearGradient>`).join('')}
  <filter id="wash" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".035 .06" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 .05  0 0 0 0 .03  0 0 0 0 .02  1.9 0 0 0 -.62"/></filter>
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
