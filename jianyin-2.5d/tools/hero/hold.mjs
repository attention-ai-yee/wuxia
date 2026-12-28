import { side } from './side.mjs';
import { depth } from './depth.mjs';
import { HOLD, TRAIL } from '../../src/data/hero-motion.js';

// 待机时沉肘松肩，手离开衣襟。抬臂的五个中间姿势也按反序收剑。
const rest = [
  [205, 0, 42, -38, 177, 149, 189, 169],
  [209, .2, 47, -43, 175, 140, 193, 166],
  [210, .6, 48, -44, 171, 130, 195, 164],
  [211, .9, 49, -44, 170, 120, 196, 158],
  [212, 1.2, 52, -44, 166, 107, 196, 154],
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
  if (frame === TRAIL.front || frame === TRAIL.back)
    return depth(g,frame===TRAIL.back?'back':'front',false,0,[0,0],[0,0],true,true);
  if (frame === TRAIL.side || frame >= TRAIL.draw) {
    const i=frame-TRAIL.draw;
    // 从后腰沿胯侧带到身前，肩最后才打开。
    const path=[[-44,-9,-15,39],[-29,-4,2,54],[-13,0,27,60],[3,0,49,55],[17,-2,70,44]];
    const t=i<0 ? 0 : (i+1)/path.length;
    return side(g,{
      x:0,y:204+t*6,lean:.35+t*1.05,turn:-.26*(1-t),chin:-1,scarf:-29,tail:-31,
      front:[44+7*t,499],back:[-37-6*t,487+12*t],upper:176,lower:145,
      counter:179+15*t,fold:165-5*t,relaxed:true,trailing:i<0,drawArm:path[i],
    });
  }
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
