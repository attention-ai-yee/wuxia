import { side } from './side.mjs';
import { depth } from './depth.mjs';
import { HOLD } from '../../src/data/hero-motion.js';

// 待机时沉肘松肩，手离开衣襟。抬臂的五个中间姿势也按反序收剑。
const rest = [
  [211, 0, 45, -47, 178, 151, 204, 195],
  [213, .2, 45, -46, 177, 143, 205, 193],
  [217, .6, 46, -45, 176, 131, 206, 190],
  [220, .9, 47, -44, 173, 118, 206, 186],
  [223, 1.2, 47, -42, 169, 104, 206, 181],
];

// 弓把随前臂向前送，后手收至胸前。箭出后稍稍开肩，沿原路回落。
const archery = [
  rest[0], rest[2],
  [222, 1, 57, -55, 157, 107, 157, 98],
  [230, 2, 69, -76, 139, 89, 141, 68],
  [234, 4, 86, -83, 114, 81, 146, 43],
  [237, 4, 94, -92, 96, 86, 163, 34],
  [237, 3, 97, -93, 90, 88, 176, 33],
  [239, 6, 99, -92, 88, 87, 198, 28],
  [234, 5, 93, -89, 101, 95, 207, 51],
  [227, 2, 79, -71, 136, 107, 196, 103],
  [220, 1, 54, -55, 162, 127, 183, 142],
];

export function hold(g, frame) {
  if (frame === HOLD.front || frame === HOLD.back) {
    return depth(g, frame === HOLD.back ? 'back' : 'front', false, 0, [0,0], [0,0], true);
  }
  const bow = frame >= HOLD.bow, i = frame - (bow ? HOLD.bow : HOLD.side);
  const [y, lean, front, back, upper, lower, counter, fold] = (bow ? archery : rest)[i];
  return side(g, {
    x: 0, y, lean, turn: bow ? .55 * Math.sin(i * Math.PI / 10) : -.05,
    scarf: -29 + lean * 2, tail: -31 + lean * 1.5, chin: -1,
    front: [front, 499], back: [back, 499], upper, lower, counter, fold,
    relaxed: !bow || i < 3 || i === 10,
    pull: bow && i >= 2 && i <= 9,
  });
}
