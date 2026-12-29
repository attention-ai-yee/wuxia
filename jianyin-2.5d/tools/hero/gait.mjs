import { STRIDE } from '../../src/data/hero-motion.js';
import { side } from './side.mjs';
import { depth } from './depth.mjs';

// 一周走两步。前段等距退脚，与地面相消。腾空时先折膝、再送靴尖。
const flight = [
  [-125,8,23], [-130,21,34], [-110,37,38], [-76,40,30], [-29,35,17],
  [23,27,9], [73,19,3], [106,12,-3], [119,5,-4],
];
const lift = [
  [-100,4,12], [-83,10,16], [-50,14,15], [-10,15,10],
  [35,13,6], [73,8,0], [95,3,-3],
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
  return [(support / 2 - i) * stride, 0, i === 0 ? -3 : i === support ? 6 : 0];
}

export function gait(g, dir, running, i, trailing=false) {
  const j = (i + 8) % 16, t = i / 16 * Math.PI * 2;
  const wave = Math.cos(t), sway = Math.sin(2*t - .18);
  const lead = step(i, running), trail = step(j, running);
  if (dir !== 'side') return depth(g, dir, running, i, lead, trail, false, trailing);
  const swing = n => {
    const [a,b]=arms[+running][n];
    // 慢行由肩摆动，肘只留很小的余量。加速后才明显收肘。
    if (!running) {
      const upper=179+(a-180)*.53;
      return [upper,upper-10-2*Math.sin(n*Math.PI/8)];
    }
    return [177+(a-177)*.62, 134+(b-112)*.58];
  };
  const [freeUpper,freeLower]=swing(i), [counter,fold]=swing(j);
  // 执剑时上臂随步幅小摆，手留在胯前，避免剑锋划过膝盖。
  const upper=trailing ? freeUpper : running ? 165+(freeUpper-177)*.7 : 169+(freeUpper-179)*.56;
  const lower=trailing ? freeLower+(running ? 6 : 1) : upper-(running ? 27+4*wave : 10+2*wave);
  const toSole = ([x, h, pitch]) => [x, 499 - h - (pitch > 0 ? Math.sin(pitch * Math.PI / 180) * 41 : -pitch * 1.5), pitch];
  return side(g, {
    x: (running ? 3 : 1.6) * Math.sin(2*t),
    y: (running ? 215 : 207) + (running ? 10.8 : 4.5) * sway,
    lean: running ? 8.7 + 2 * Math.sin(2*t + .46) : 2.55 + .54*Math.sin(2*t + .36),
    upright: running ? 0 : .80,
    turn: (running ? -.68 : -.28) * wave, chin: (running ? 2 : -1) + 2 * Math.sin(2*t - .87),
    scarf: (running ? -3 : -23) + 9 * Math.sin(2*t - 1.45),
    tail: (running ? -10 : -25) + (running ? 9 : 5) * Math.sin(2*t - 1.1) - wave * 3,
    front: toSole(lead), back: toSole(trail), upper, lower, counter, fold,
    relaxed: !running, sling:trailing,
  });
}
