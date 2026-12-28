import { STRIDE } from '../../src/data/hero-motion.js';
import { side } from './side.mjs';
import { depth } from './depth.mjs';

// 一周走两步。前段等距退脚，与地面相消。腾空时先折膝、再送靴尖。
const flight = [
  [-143,25,51], [-151,55,69], [-130,91,74], [-84,105,65], [-22,116,53],
  [45,109,29], [111,96,7], [154,65,-9], [148,28,-12],
];
const lift = [
  [-120,13,30], [-110,33,46], [-74,52,52], [-15,61,36],
  [45,55,15], [98,33,-2], [119,16,-10],
];
export const arms = [
  // 右上臂、小臂。左手在半个步态之后做同一个动作。
  [[211,183],[207,181],[202,178],[195,174],[187,168],[177,160],[166,152],[156,145],
   [152,141],[155,143],[162,149],[173,156],[184,166],[196,175],[205,182],[211,185]],
  [[237,148],[229,145],[216,137],[199,126],[180,112],[165,99],[150,87],[142,81],
   [140,78],[141,78],[148,83],[165,94],[186,110],[210,128],[229,141],[238,147]],
];

export function step(i, running) {
  const support = STRIDE.support[+running];
  if (i > support) return (running ? flight : lift)[i - support - 1];
  const stride = (running ? STRIDE.run : STRIDE.walk) / STRIDE.count;
  return [(support / 2 - i) * stride, 0, i === 0 ? -7 : i === support ? 12 : 0];
}

export function gait(g, dir, running, i) {
  const j = (i + 8) % 16, t = i / 16 * Math.PI * 2;
  const wave = Math.cos(t), sway = Math.sin(2*t - .18);
  const lead = step(i, running), trail = step(j, running);
  if (dir !== 'side') return depth(g, dir, running, i, lead, trail);
  const [upper, lower] = arms[+running][i], [counter, fold] = arms[+running][j];
  const toSole = ([x, h, pitch]) => [x, 499 - h - (pitch > 0 ? Math.sin(pitch * Math.PI / 180) * 41 : -pitch * 1.5), pitch];
  return side(g, {
    x: (running ? 3 : 1.6) * Math.sin(2*t),
    y: (running ? 220 : 214) + (running ? 13 : 5) * sway,
    lean: running ? 8.7 + 2 * Math.sin(2*t + .46) : 3.4 + Math.sin(2*t + .36),
    turn: (running ? -.68 : -.28) * wave, chin: (running ? 2 : -1) + 2 * Math.sin(2*t - .87),
    scarf: (running ? 9 : -23) + 9 * Math.sin(2*t - 1.45),
    tail: (running ? 6 : -25) + (running ? 9 : 5) * Math.sin(2*t - 1.1) - wave * 3,
    front: toSole(lead), back: toSole(trail), upper, lower, counter, fold,
  });
}
