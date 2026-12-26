import { T } from '../engine/fx.js';
import { WEATHER } from '../data/effects.js';

// 固定节拍生成，沿用正常帧率下的风雪密度。暂停和长帧都不补发积压的天气粒子。
export function weather(v, dt) {
  if (!dt) return;
  const { fx, map: m, focus: F } = v, r = fx.random, wind = m.light?.wind ?? 1;
  const count = (fx.weatherTicks || 0) + Math.min(dt, WEATHER.limit) * WEATHER.rate;
  fx.weatherTicks = count - Math.floor(count);
  for (let tick = 0; tick < Math.floor(count); tick++) {
    if (m.snow) {
      for (let i = 0; i < WEATHER.snow; i++) fx.spawn({
        type: T.SOFT, weather: true, x: F.x + (r() - .5) * 38, y: F.y + 9, z: F.z + (r() - .75) * 24,
        w: .1 + r() * .14, up: 1, life: 4.2, color: [1, 1, 1], a: .95, add: .3,
        v: [1.4 + r(), -2.3 - r(), .3], fade: 'in',
      });
    } else if (m.leaf?.length && r() < WEATHER.leaf * wind) {
      const c = m.leaf[(r() * m.leaf.length) | 0];
      fx.spawn({ type: T.LEAF, weather: true, x: F.x + (r() - .5) * 34 - 4, y: F.y + 5 + r() * 4,
        z: F.z + (r() - .7) * 22, w: .2 + r() * .12, up: 1, life: 6, color: c, add: 0,
        v: [.9 + r(), -.9 - r() * .5, .2], spin: (r() - .5) * 5, rot: r() * 6,
        floor: F.y + .05, fade: 'in' });
    }
    if (m.dust && r() < WEATHER.dust) {
      fx.spawn({ type: T.SMOKE, weather: true, x: F.x - 16 + r() * 20, y: F.y + .8, z: F.z + (r() - .7) * 22,
        w: 4 + r() * 4, h: 2, up: 1, life: 3.2, color: [.86, .7, .52], a: .16, add: 0,
        v: [4, .1, 0], fade: 'in' });
    }
    if ((m.mist || m.id === 'grove') && r() < (m.mist ? WEATHER.fog : WEATHER.grove)) {
      fx.spawn({ type: T.SMOKE, weather: true, x: F.x + (r() - .5) * 40, y: m.mist ? -1.4 + r() : F.y + .5,
        z: F.z + (r() - .8) * 28, w: 9 + r() * 7, h: 3.4, up: 1, life: 7, color: m.light.fog,
        a: m.mist ? .5 : .22, add: 0, v: [.5, .03, 0], fade: 'in' });
    }
  }
}
