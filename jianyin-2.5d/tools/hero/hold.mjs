import { side } from './side.mjs';
import { depth } from './depth.mjs';
import { HOLD, TRAIL } from '../../src/data/hero-motion.js';

// 待机时沉肘松肩，手离开衣襟。抬臂的五个中间姿势也按反序收剑。
const rest = [
  [205, 0, 42, -38, 177, 149, 189, 169],
  [206, 0, 34, -34, 172, 164, 184, 177],
  [207, .6, 48, -44, 161, 146, 186, 174],
  [209, .9, 49, -44, 151, 131, 189, 168],
  [211, 1.2, 52, -44, 140, 115, 193, 160],
];

// 弓把随前臂向前送，后手收至胸前。箭出后稍稍开肩，沿原路回落。
const archery = [
  rest[0], [210, .6, 48, -44, 171, 130, 195, 164],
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

export function hold(g, frame, fine=false, reverse=false) {
  if (frame === TRAIL.front || frame === TRAIL.back)
    return depth(g,frame===TRAIL.back?'back':'front',false,0,[0,0],[0,0],true,true,fine);
  if (frame === TRAIL.side || frame >= TRAIL.draw) {
    const i=frame-TRAIL.draw;
    // 侧身提肘，过肩握柄，再向身前送剑。
    const path=[[-30,-15,20,24],[-38,-58,-20,-3],[7,-111,-58,-108],[64,-63,14,-110],[74,-49,122,-26]];
    const t=i<0 ? 0 : (i+1)/path.length;
    return side(g,{
      fine,x:0,y:206+t*4,lean:t*1.4,upright:1-.3*t,turn:-.26*(1-t),chin:-1,scarf:-29,tail:-31,
      front:[reverse?-34:34+17*t,499],back:[reverse?34:-34-9*t,495+4*t],upper:182,lower:175,
      counter:181+12*t,fold:174-12*t,relaxed:true,sling:i<3,drawArm:path[i],
    });
  }
  if (frame === HOLD.front || frame === HOLD.back) {
    return depth(g, frame === HOLD.back ? 'back' : 'front', false, 0, [0,0], [0,0], true,false,fine);
  }
  const bow = frame >= HOLD.bow, i = frame - (bow ? HOLD.bow : HOLD.side);
  const [y, lean, front, back, upper, lower, counter, fold] = (bow ? archery : rest)[i];
  return side(g, {
    fine,x: 0, y, lean, upright: bow ? 0 : 1 - Math.max(0,i-1)*.15, turn: bow ? .55 * Math.sin(i * Math.PI / 10) : -.05,
    scarf: -29 + lean * 2, tail: -31 + lean * 1.5, chin: -1,
    front: [reverse?back:front, 499], back: [reverse?front:back, 499], upper:fine&&i===1 ? 168 : upper, lower:fine&&i===1 ? 159 : lower, counter, fold,
    relaxed: !bow || i < 3 || i === 10,
    pull: bow && i >= 2 && i <= 9,
  });
}
