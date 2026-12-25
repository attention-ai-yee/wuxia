import { loadAssets, A } from './engine/assets.js';
import { View } from './engine/view.js';
import { makeMap } from './data/maps.js';
await loadAssets(); const v = new View(document.getElementById('gl')); window.v = v;
window.shot = (id, x, z, q = {}) => { v.load(makeMap(id)); v.begin(3.3); const c = A.meta, k = 1.85 / 480;
  const put = (n, i, x, z, f = 1, o = {}) => { const m = c.char[n], y = v.ground(x, z); v.sprite(n, { x, y: y - 12 * k * 1.2, ground: y, z, w: 640 * k, h: 512 * k, face: f, uv: [(i % m.cols) / m.cols, 1 - (Math.floor(i / m.cols) + 1) / m.rows, 1 / m.cols, 1 / m.rows], ...o }); };
  put('hero', 1, x, z); put('blade', 2, x + 4, z - .5, -1); put('girl', 0, x - 3, z - 1);
  if (q.fx) { const y = v.ground(x, z); const f = v.fx; f.put(2, x + .5, y + .9, z, 5, 5, { t: .6, color: [.85, .92, 1] }); f.put(5, x - 5, y + .05, z + 3, 5, 5, { color: [.6, .8, 1] }); f.put(7, x + 5, y + 1.1, z + 2, 7, 1.4, { color: [1, .75, .3] }); f.put(19, x + 4, y + 1, z + 4, 7, 2.6, { color: [1, .7, .25] }); f.put(11, x - 5, y + 1.6, z - 2, 2, 2, { up: 1, color: [1, .75, .3] }); f.put(3, x + 4, y + .05, z - 3, 6, 6, { rot: 3, t: .5, add: .2, color: [.8, .15, .08] }); f.put(18, x, y + 1.2, z, 3, 3, { up: 1, color: [1, .8, .3] }); f.put(6, x - 9, y + .05, z, 5, 5, { t: .3, color: [.15, .1, .08], add: 0 }); v.lamp(x + 5, z + 2, 5, [1, .7, .3], 1.5); }
  v.look(x, v.ground(x, z), z, 0, true); v.occlude({ x, z }, 9); v.render(); };
window.ready = 1;
