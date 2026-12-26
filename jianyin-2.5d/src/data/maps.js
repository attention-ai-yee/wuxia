// 七处江湖地界。单位为米，x 向东、z 向南；视线始终由南向北，所以屋舍坐北朝南，河道在南侧最好看
import { rng, pathDist, smooth, lerp } from '../engine/common.js';

const step = (a, b, v) => smooth(a, b, v);
const BUILD = new Set(['tavern', 'apothecary', 'escort', 'cottage', 'fortgate', 'winestreet', 'manor', 'herbshop']);
export const isBuilding = k => BUILD.has(k);

class Maker {
  constructor(o) { Object.assign(this, { props: [], lamps: [], npcs: [], spawns: [], herbs: [], chests: [], exits: [], roads: [], clear: [], decks: [], stairs: [] }, o); this.r = rng(o.seed || 7); }
  add(k, x, z, o = {}) { this.props.push({ k, x, z, ...o }); return this; }
  row(k, x0, x1, z, stepX, o = {}) { for (let x = x0; x <= x1 + .01; x += stepX) this.add(k, x, z, { ...o }); return this; }
  lamp(x, z, r = 4.5, k = .8, c = [1, .55, .22]) { this.lamps.push({ x, z, r, k, c }); return this; }
  free(x, z, gap) {
    for (const [p, w] of this.roads) if (pathDist(p, x, z) < w / 2 + gap * .5) return false;
    for (const c of this.clear) if (Math.hypot(x - c[0], z - c[1]) < c[2] + gap * .4) return false;
    for (const p of this.props) { const b = BUILD.has(p.k); if (b ? Math.abs(x - p.x) < 9.5 && z - p.z > -5 && z - p.z < 3.2 : Math.hypot(x - p.x, (z - p.z) * 1.35) < gap) return false; }
    if (this.water && this.height(x, z) < this.water.y + .5) return false;
    if (this.rise && this.rise(x, z) > .02) return false;
    for (const s of this.stairs) if (Math.abs(x - s.x) < s.wid / 2 + 1 && z > s.z0 - 2 && z < s.z1 + 2) return false;
    return true;
  }
  scatter(kinds, n, [x0, z0, x1, z1], gap = 3, o = {}) {
    for (let i = 0, t = 0; i < n && t < n * 14; t++) {
      const x = lerp(x0, x1, this.r()), z = lerp(z0, z1, this.r()); if (!this.free(x, z, gap)) continue;
      this.add(kinds[(this.r() * kinds.length) | 0], x, z, { s: .82 + this.r() * .4, f: this.r() < .5 ? 1 : -1, ...o }); i++;
    }
    return this;
  }
  /** 岗埂：[折线, 宽, 高]。隆起处走不上去，路就得绕着它走；边线起伏，看着像天生的坡坎 */
  lift(ridges) {
    const base = this.height; this.ridges = ridges;
    this.rise = (x, z) => { let h = 0; for (const [p, w, t] of ridges) { const d = pathDist(p, x, z) + Math.sin(x * .9 + z * .5) * .28 + Math.sin(z * 1.3 - x * .4) * .22; if (d < w / 2 + .9) h = Math.max(h, t * smooth(w / 2 + .9, w / 2 - .1, d)); } return h; };
    this.height = (x, z) => base(x, z) + this.rise(x, z); return this;
  }
  /** 沿岗埂顶上栽一排，遮住平顶 */
  crest(kinds, gap = 2.6, o = {}) {
    for (const [p, w] of this.ridges) for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / gap));
      for (let k = i > 1 ? 1 : 0; k <= n; k++) { const j = (this.r() - .5) * w * .4; this.add(kinds[(this.r() * kinds.length) | 0], a[0] + (b[0] - a[0]) * k / n + j, a[1] + (b[1] - a[1]) * k / n + j * .5, { s: .7 + this.r() * .3, f: this.r() < .5 ? 1 : -1, ...o }); }
    }
    return this;
  }
  /** 地图四周的密林与远山：挡住边界，又给画面留出层次 */
  border(trees, { hills = 1, y } = {}) {
    const W = this.w / 2, D = this.d / 2;
    this.scatter(trees, Math.round(this.w / 2.3), [-W - 12, -D - 9, W + 12, -D - .5], 2.3);
    this.scatter(trees, Math.round(this.d / 4), [-W - 9, -D, -W - .8, D], 2.8); this.scatter(trees, Math.round(this.d / 4), [W + .8, -D, W + 9, D], 2.8);
    this.scatter(['bush', 'bush', 'rock'], Math.round(this.w / 4), [-W - 8, D + .6, W + 8, D + 4], 2.2, { s: .7 });
    if (hills) for (let x = -W - 10; x < W + 40; x += 34) this.add('hills', x, -D - 15 - (x % 3), { s: .85 + this.r() * .3, f: this.r() < .5 ? 1 : -1, y: y ?? 0 });
    return this;
  }
}
const roadsPaint = (m, b, k = 'dirt') => { for (const [p, w, kk] of m.roads) b.path(kk || k, p, w); };

// ================= 青溪镇 =================
function town() {
  const rz = x => 13.6 + Math.sin(x * .07) * 1.4, hw = 4.3;
  const m = new Maker({ id: 'town', name: '青溪镇', sub: '市井秋渡', w: 92, d: 54, seed: 11, safe: true, music: 'valley', ambient: 'brook', leaf: [[.86, .5, .16], [.8, .28, .12]],
    water: { y: -.95, flow: [.7, .05], deep: [.13, .34, .34], shallow: [.42, .62, .52] },
    ground: { cSlab: [.84, .87, .93], cDirt: [.98, .95, .9], cGrass: [.95, .93, .8], cWall: [.9, .9, .88] },
    light: { sun: [1.04, .97, .85], shade: [.43, .47, .62], fog: [.88, .84, .74], fogRange: [10, 36, .82, 0], gain: [1.04, 1, .94] },
    height: (x, z) => {
      let h = 1.25 * step(-5.0, -5.6, z); h += .5 * step(-15, -20, z);
      const d = Math.abs(z - rz(x)); h = lerp(-2.6, h, step(hw - .1, hw + .55, d));
      return h;
    } });
  m.roads = [[[[-50, 1], [-34, 2.4], [-20, .2], [-6, 2.6], [8, 1], [24, 2.4], [36, .4], [50, 1]], 6], [[[14, 7], [14, 32]], 4], [[[-40, 23], [-31, 20], [-16, 24], [0, 21.4], [14, 23], [28, 21.6], [40, 23.6]], 3], [[[-31, 4], [-31, 20]], 3]];
  m.stairs = [{ x: -11, wid: 7, z0: -5.6, z1: -3, y0: 1.25, y1: 0 }, { x: 24, wid: 4.6, z0: -5.6, z1: -3, y0: 1.25, y1: 0 }];
  m.decks = [{ axis: 'z', c: [14, 13.9], len: 13, wid: 4.2, rise: 1.5, base: 0 }, { axis: 'z', c: [-31, 12.4], len: 12, wid: 3, rise: 1, base: 0, wood: 1 }];
  m.paint = b => { b.fill('grass'); b.rect('slab', -60, -15.5, 60, -4.4, 1.4); b.path('slab', m.roads[0][0], 7.4); b.path('slab', [[-60, 8.6], [60, 8.6]], 2); for (const [x, z, a, c] of [[-11, -2, 7, 4], [14, 4, 6, 5], [24, 0, 7, 4.4], [-31, 4.6, 3.4, 4.6], [4, -2, 5, 3.2], [-20, 5, 4.4, 4]]) b.blob('slab', x, z, a, c, .25); b.path('dirt', m.roads[2][0], 4); b.path('dirt', [[-31, 17.4], [-31, 20.4]], 3.4); b.path('slab', [[14, 18], [14, 23]], 4.5); b.blob('dirt', 34, 2, 7, 4, .6, .9); b.blob('dirt', -34, 3, 6, 4, .7, .8); };
  m.add('manor', -33, -8.6).add('winestreet', -11, -9).add('herbshop', 9.6, -8.8).add('escort', 24, -8.8).add('tavern', 35.5, -8.8)
    .add('tavern', -24, -19, { y: 1.75 }).add('manor', 0, -20, { f: -1 }).add('apothecary', 17, -19).add('manor', 34, -20).add('cottage', -40, -18).add('hills', -30, -44, { s: 1.1 }).add('hills', 5, -46, { s: 1.2, f: -1 }).add('hills', 40, -44, { s: 1.1 });
  for (const x of [-38.4, -25.2]) m.add('bank', x, -5.05, { h: 2.15, sx: .66 }); m.add('bank', -18.4, -5.05, { h: 2.15, sx: .32 });
  for (const x of [-3.2, 3.6, 10.4, 17.2]) m.add('bank', x, -5.05, { h: 2.15, sx: .38 }); for (const x of [30.4, 38, 45.6]) m.add('bank', x, -5.05, { h: 2.15, sx: .4 });
  m.add('cottage', 37, -1.2).add('teastall', -22, -1.6).add('umbrella', -30.5, -1.4).add('stall', 5, -2.2).add('table', -17, .2).add('table', -25.6, .8).add('jars', -5.6, -3.6).add('baskets', 12.4, -3.5).add('well', 20, 4.6).add('lanterns', 17, -2.8, { h: 3.2 }).add('lanterns', -36.5, -2.5)
    .add('jars', -20, -7.6, { y: 1.25 }).add('baskets', 15, -7.4).add('lion', 19.4, -7).add('lion', 28.6, -7, { f: -1 }).add('signpost', 40.8, 4.2).add('signpost', -40, 4.4, { f: -1 }).add('herbcart', 29.4, 3.6).add('archway', 43.2, 1.8, { h: 6 }).add('archway', -43, 1.8, { h: 6 });
  m.add('maple', -4, 6.6, { s: .85 }).add('willow', -28, 7).add('willow', 28, 6.8, { f: -1 }).add('ginkgo', 38, 6).add('willow', 5.4, 7, { s: .8 }).add('ginkgo', -38.5, 6, { s: .9 }).add('maple', 21, 21, { f: -1 }).add('willow', -8, 20).add('maple', -24, 21.4).add('ginkgo', 36, 20.4);
  m.add('boat', -15, 11.6, { float: 1, y: -1.05 }).add('boat2', -3, 14.6, { float: 1, y: -1.05, f: -1 }).add('boat2', 25, 12, { float: 1, y: -1.05 }).add('boat', 38, 15.4, { float: 1, y: -1.05, f: -1 }).add('dock', -21, 10.6, { y: -1.15 });
  m.row('rail', -38.6, -38.6, 8.7, 8, { h: .95 }).row('rail', -11.2, -3, 8.6, 8.3, { h: .95 }).add('rail', 7, 8.6, { h: .95, sx: .8 }).add('rail', 21.4, 8.6, { h: .95 }).add('rail', 34, 8.6, { h: .95 });
  m.scatter(['bush'], 14, [-44, 19, 44, 26], 3).scatter(['rocks'], 3, [-44, 18.8, 44, 19.4], 9);
  m.border(['ginkgo', 'maple', 'camphor', 'bamboo2'], { hills: 0 });
  for (const [x, z] of [[-15, -6.6], [-7, -6.6], [-18, -7.4], [-3, -7.6], [31.5, -6.8], [39.5, -6.8]]) m.lamp(x, z, 5.5, .62); for (const x of [15, 19]) m.lamp(x, -1.6, 4, .55, [1, .4, .2]); m.lamp(-36.5, -1.4, 4.5, .55, [1, .4, .2]).lamp(-21, -.4, 3.5, .5).lamp(-3, 14.6, 3, .7).lamp(25, 12.2, 3, .7).lamp(37, .2, 4, .55, [1, .42, .14]);
  m.exits = [{ x: 45, z: 1.5, to: 'grove', at: [-48, 2], label: '听竹林' }, { x: -45, z: 1.5, to: 'temple', at: [0, 28], label: '少室山' }, { x: 14, z: 26, to: 'valley', at: [-36, 24], label: '回春谷' }];
  m.npcs = [
    { id: 'keeper', x: -11, z: -7.2 }, { id: 'escortmaster', x: 24, z: -7 }, { id: 'smith', x: 34.2, z: .8 }, { id: 'elder', x: 7, z: -6.9 }, { id: 'scholar', x: -19.4, z: .6 },
    { id: 'granny', x: 17.6, z: 5 }, { id: 'ferryman', x: -18.6, z: 7.6 }, { id: 'board', x: 29.2, z: -2.4 },
    { id: 'walker', sprite: 'lady', x: -28, z: 4, name: '赏秋的娘子', roam: 7 }, { id: 'walker', sprite: 'girl', x: 0, z: 5, name: '卖花姑娘', roam: 8 }, { id: 'walker', sprite: 'porter', x: 12, z: 2, name: '挑夫', roam: 10 }, { id: 'walker', sprite: 'youth', x: -34, z: 4, name: '镇上后生', roam: 6 },
  ];
  m.chests = [{ id: 't1', x: -33, z: 24, loot: { silver: 40, pill: 1 } }]; m.start = [-11, 2.5]; m.spawns = []; m.herbs = [{ x: 30, z: 24 }];
  return m;
}
// ================= 听竹林 =================
function grove() {
  const sx = z => 8 + Math.sin(z * .11) * 3.2;
  const m = new Maker({ id: 'grove', rock: 1, name: '听竹林', sub: '竹影藏刀', w: 104, d: 66, seed: 23, music: 'bamboo', lv: 1, leaf: [[.5, .62, .24], [.66, .68, .3]],
    water: { y: -.85, flow: [.05, .8], deep: [.12, .34, .3], shallow: [.44, .62, .46] },
    ground: { cDirt: [.93, .92, .8], cMoss: [1, 1.02, .92], cGrass: [.86, .92, .74], cWall: [.82, .86, .74] },
    light: { sun: [1.0, 1, .84], shade: [.44, .54, .56], fog: [.74, .82, .72], fogRange: [6, 27, .92, .0], lift: [.01, .03, .03], gain: [.98, 1.03, .92] },
    height: (x, z) => {
      let h = Math.sin(x * .13) * .22 + Math.cos(z * .17 + x * .05) * .22 + 1.5 * step(-17, -20, z + Math.sin(x * .22) * 2.2) + 1.1 * step(24, 27, Math.abs(x - 34) < 0 ? z : z + Math.sin(x * .3));
      const d = Math.abs(x - sx(z)); return lerp(-2.1, h, step(2.7, 3.7, d));
    } });
  m.roads = [[[[-54, 2], [-43, 3], [-34, 0], [-30, -9], [-22, -11], [-18, -4], [-12, -.6], [-5, -.8], [3, -.4], [13, -.4], [18, 4], [21, 11], [28, 14], [34, 9], [36, 1], [43, -3], [54, -2]], 4],
    [[[-34, 1], [-32, 11], [-22, 19], [-10, 19], [-3, 12], [-3, 1]], 2.8], [[[-9, -2], [-7, -10], [-3, -13], [4.8, -13], [14, -13], [22, -16], [29, -16]], 2.6], [[[24, 13], [24, 21]], 2.6]];
  m.lift([[[[-26, -5], [-25, 2], [-19, 5], [-13, 6], [-9, 11]], 3.6, 1.9], [[[20, -8], [20, 0], [25, 7]], 3.4, 1.8], [[[-27, -17], [-20, -20], [-14, -17], [-13.4, -7]], 3, 1.7], [[[20, -8], [32, -7.4], [35.4, -14], [35, -31]], 3, 1.7], [[[-8, 27], [-20, 27]], 3, 1.5], [[[13, 12], [15, 20], [18, 24]], 3, 1.7]]);
  m.decks = [{ axis: 'x', c: [8, -.4], len: 10.5, wid: 3.6, rise: .9, base: .05, wood: 1 }, { axis: 'x', c: [4.8, -13], len: 10.5, wid: 2.8, rise: .7, base: .1, wood: 1 }];
  m.clear = [[-34, 1, 5], [-10, 19, 6], [-14, -3, 4.5], [31, 0, 3.5], [28, -16, 4], [24, 20, 6], [42, -4, 8], [26, 3, 5]];
  m.paint = b => { b.fill('moss'); for (let i = 0; i < 26; i++) b.blob(i % 3 ? 'grass' : 'dirt', (m.r() - .5) * 120, (m.r() - .5) * 76, 4 + m.r() * 8, 3 + m.r() * 5, .8, .8); roadsPaint(m, b); for (const c of m.clear) b.blob('dirt', c[0], c[1], c[2] * 1.05, c[2] * .8, .55, .95); };
  m.add('signpost', -45, 4.4).add('cart', -22, -15.6).add('baskets', -19.4, -15.6).add('fence', 47, -8).add('table', 44, -7.4);
  m.crest(['bamboo', 'bamboo2', 'bush'], 2.4).scatter(['bamboo', 'bamboo2', 'bamboo2'], 70, [-50, -30, 50, 31], 3.4).scatter(['rock'], 9, [-48, -28, 48, 28], 6, { s: .8 }).scatter(['bush'], 34, [-50, -30, 50, 31], 2.4).border(['bamboo2', 'bamboo', 'bamboo2', 'camphor'], { y: 1 });
  m.lamp(-10, 19, 5, .8).lamp(43, -5.4, 5.5, .8); m.fires = [[-10, 19.4], [43.4, -5.6]];
  m.exits = [{ x: -50, z: 2, to: 'town', at: [42, 1.5], label: '青溪镇' }, { x: 50, z: -2, to: 'fort', at: [-40, 6], label: '赤沙寨' }];
  m.spawns = [['thug', -34, 0, 2], ['thug', -21, -10, 3], ['archer', -9, -5, 1], ['thug', -10, 18, 2], ['blade', -8, 20, 1], ['archer', 2, 14, 1], ['blade', 19, 6, 2], ['brute', 28, 14, 1], ['assassin', 24, 20, 2], ['thug', 34, 8, 2], ['archer', 27, -15, 2], ['blade', 41, -2, 2]];
  m.boss = { kind: 'ghost', x: 43, z: -4 };
  m.herbs = [{ x: -40, z: 14 }, { x: -24, z: -14 }, { x: -2, z: -12 }, { x: 18, z: 14 }, { x: 36, z: 20 }, { x: -6, z: 25 }]; m.chests = [{ id: 'g1', x: -6, z: 21.4, loot: { silver: 60, item: 'jade_wind' } }, { id: 'g2', x: 26, z: 22.6, loot: { silver: 90, pill: 1 } }, { id: 'g3', x: 29, z: -17.6, loot: { silver: 80, herbs: 2 } }];
  return m;
}
// ================= 回春谷 =================
function valley() {
  const c = [18, -14];
  const rx = z => 18 + (z + 14) * .16 + Math.sin(z * .15) * 1.8;
  const m = new Maker({ id: 'valley', rock: 1, name: '回春谷', sub: '花溪隐医', w: 88, d: 64, seed: 37, music: 'valley', ambient: 'brook', lv: 4, leaf: [[1, .68, .74], [1, .84, .86]],
    water: { y: -.75, flow: [.1, .7], deep: [.15, .42, .42], shallow: [.5, .74, .64] },
    ground: { cGrass: [.96, 1, .84], cDirt: [1, .97, .88], cMoss: [1.05, 1.08, .9], cWall: [.95, .95, .9] },
    light: { sun: [1.04, 1, .92], shade: [.53, .58, .7], fog: [.87, .89, .85], fogRange: [9, 34, .85, 0], gain: [1.02, 1.01, .97], sat: 1.02 },
    height: (x, z) => {
      let h = Math.sin(x * .1 + 1) * .25 + Math.cos(z * .14) * .22 + 3.4 * step(-21, -23.5, z + Math.sin(x * .2) * 1.2) + 1.1 * step(-4, -7, z + Math.sin(x * .3)) * step(2, -4, x);
      const p = Math.hypot((x - c[0]) / 9, (z - c[1]) / 5.6), rv = Math.abs(x - rx(z)) / (z > -14 ? 2.9 : .01); h = lerp(-2.2, h, Math.min(step(.92, 1.1, p), z > -14 ? step(.92, 1.25, rv) : 1)); return h;
    } });
  m.roads = [[[[-44, 26], [-36, 23], [-32, 14], [-27, 5], [-19, 1], [-11, 3], [-4, 9], [4, 9], [10, 6], [16, 9], [22, 9], [30, 13], [38, 14], [41, 6], [37, -3]], 3.4], [[[-14, 2], [-14.4, -4], [-16, -8]], 3],
    [[[-34, 23], [-22, 25], [-10, 20], [2, 22], [12, 24], [23.5, 22], [32, 21], [36, 15]], 2.6], [[[36, -3], [31, -10], [28, -14]], 2.4]];
  m.lift([[[[-27, 19], [-22, 12], [-17, 8]], 4, 1.9], [[[-10, 14.5], [0, 15.6], [9, 14.4]], 3, 1.7], [[[25.6, 2.4], [31, 5.6], [36.4, 8.4]], 3, 1.8], [[[-37, 9], [-35, 2]], 3, 1.6], [[[3, 1], [9, 0]], 3, 1.6]]);
  m.stairs = [{ x: -14.4, wid: 4, z0: -7.4, z1: -4.2, y0: 1.2, y1: .05 }];
  m.decks = [{ axis: 'x', c: [22.2, 9], len: 10, wid: 3.4, rise: 1, base: .1 }, { axis: 'x', c: [23.6, 22], len: 10, wid: 2.8, rise: .7, base: .1, wood: 1 }];
  m.clear = [[-16, -12, 8], [-29, 10, 4], [4, 8, 5], [36, -2, 8], [6, 22, 5], [8, -12, 4]];
  m.paint = b => { b.fill('grass'); for (let i = 0; i < 14; i++) b.blob('moss', (m.r() - .5) * 100, (m.r() - .5) * 70, 4 + m.r() * 6, 3 + m.r() * 4, .85, .7); roadsPaint(m, b); b.blob('dirt', -16, -11, 9, 3.6, .7, .9); b.blob('dirt', 36, -2, 7, 5, .7, .85); };
  m.add('cottage', -18, -14).add('herbshop', -34, -14).add('well', -8.5, -9.6).add('baskets', -11.6, -12).add('fence', -25.4, -9.4).add('fence', -8, -7.8).add('herbcart', -24.4, -11).add('signpost', -33, 20);
  m.add('rock', 10.4, -19, { s: 1.5 }).add('rock', 25.6, -19, { s: 1.6, f: -1 }).add('rock', 13, -20.4, { s: 1.2 }).add('rock', 29, -9, { s: .9 }); m.falls = { x: 18, z: -19.6, w: 5.2, h: 4.2, y: -.75 };
  m.crest(['peach', 'bush', 'rock', 'bush'], 2.8, { s: .75 }).scatter(['peach', 'peach', 'peach', 'willow', 'camphor'], 30, [-42, -20, 42, 30], 5).scatter(['bush'], 44, [-42, -20, 42, 30], 2.4).scatter(['rock'], 6, [-40, -18, 40, 28], 7, { s: .7 }).border(['peach', 'pine', 'camphor', 'peach'], { y: 2.5 });
  m.lamp(-18, -12, 4.5, .5); m.fires = [];
  m.exits = [{ x: -40.5, z: 24.5, to: 'town', at: [14, 23.4], label: '青溪镇' }];
  m.npcs = [{ id: 'doctor', x: -14.6, z: -11.6 }, { id: 'duan', x: 9, z: -11.4 }, { id: 'walker', sprite: 'picker', x: -28, z: 4, name: '采药女', roam: 6 }];
  m.spawns = [['thug', -29, 9, 2], ['poison', 3, 9, 2], ['assassin', 6, 21, 2], ['poison', 30, 10, 2], ['blade', 39, 11, 2], ['archer', 12, 24, 1], ['poison', 34, 20, 2]]; m.boss = { kind: 'duniang', x: 36, z: -3 };
  m.herbs = [{ x: -30, z: -2 }, { x: -4, z: 18.4 }, { x: 8, z: -5 }, { x: 10, z: 26 }, { x: 34, z: 14 }, { x: -20, z: 22 }, { x: 28, z: -14 }]; m.chests = [{ id: 'v1', x: 9, z: 24.6, loot: { silver: 80, item: 'jade_heart' } }, { id: 'v2', x: 31, z: -13, loot: { silver: 60, pill: 2 } }];
  return m;
}
// ================= 赤沙寨 =================
function fort() {
  const m = new Maker({ id: 'fort', rock: 1, name: '赤沙寨', sub: '残旗落照', w: 88, d: 64, seed: 41, music: 'encounter', lv: 7, leaf: [[.7, .42, .2]], dust: 1,
    ground: { cDirt: [.93, .84, .77], cGrass: [.93, .82, .62], cMoss: [.95, .84, .66], cSlab: [.86, .82, .82], cWall: [.92, .76, .64] },
    light: { sun: [1.06, .93, .79], shade: [.47, .43, .56], fog: [.87, .74, .6], fogRange: [8, 32, .86, 0], gain: [1.04, .99, .93], lift: [.035, .015, .03], dir: [1.3, .4] },
    height: (x, z) => {
      let h = Math.sin(x * .12) * .2 + Math.cos(z * .15) * .2 + 1.6 * step(-9.4, -10.4, z) * step(3, 5, x) + 4 * step(-23.5, -26, z + Math.sin(x * .24) * 1.6); h += 2.2 * step(33.5, 36, x + Math.sin(z * .3) * 1.4); return h + 2.4 * step(24, 26.6, z + Math.sin(x * .2) * 2) * step(-20, -14, x);
    } });
  m.roads = [[[[-46, 7], [-37, 6], [-28, 9], [-21, 13], [-14, 12.6], [-11, 5], [-5, 4], [-1, 9], [1, 15], [6, 15], [7, 8], [12, 3], [18, -4]], 4.6], [[[-36, 4], [-34, -6], [-26, -9], [-18, -8]], 3.4], [[[14, 3], [18, 10], [24, 12], [31, 11]], 4], [[[17, -4], [8, -6], [-4, -7]], 3.4]];
  m.lift([[[[-30, 1], [-25, -2], [-21.6, -4], [-21.4, 1], [-20, 8]], 3.2, 2.1], [[[-9, -5], [-6, -3.4], [-2, -.8], [2, 3], [2.6, 10]], 3, 1.9], [[[-14, -26], [-15, -14], [-14, -6]], 3, 2], [[[-8, 27], [-8.8, 16], [-7, 10.8]], 3.2, 2], [[[18, 18], [11.6, 17], [11, 9]], 3.2, 2.1], [[[-29, 16], [-24, 20]], 4, 2.2], [[[24, 6], [30, 5.4]], 3, 1.9]]);
  m.stairs = [{ x: 18, wid: 6, z0: -10.4, z1: -6.8, y0: 1.6, y1: .05 }];
  m.clear = [[-32, 6, 5], [5, 14, 4], [16, 0, 6], [20, -15, 11], [24, 12, 8], [-26, -10, 6]];
  m.paint = b => { b.fill('dirt'); for (let i = 0; i < 46; i++) b.blob(i % 3 ? 'moss' : 'grass', (m.r() - .5) * 104, (m.r() - .5) * 76, 4 + m.r() * 7, 3 + m.r() * 4, .85, .72); roadsPaint(m, b); b.rect('slab', 9, -20, 31, -11, 1.5); b.blob('slab', 18, -2, 5, 5, .8, .8); };
  m.add('fortgate', -14, -.4, { h: 6.6 }).add('fortgate', 20, -20, { h: 7 }).add('cottage', -4, -13, { tint: [1, .9, .8, 0] }).add('cottage', 29, 0, { f: -1, tint: [1, .9, .8, 0] }).add('cottage', -27, -14, { tint: [1, .9, .8, 0] });
  m.row('fence', 1, 3, -8.8, 2.2); m.add('baskets', 6.4, -7.4).add('cart', 25, 9).add('jars', 24, .5).add('table', 26, 14).add('baskets', -24, -11.6).add('cart', 0, 18.4, { f: -1 }).add('lion', 13.8, -11.6, { y: 1.6 }).add('lion', 26.4, -11.6, { y: 1.6, f: -1 }).add('lanterns', 9.6, -16.6).add('signpost', -38, 9);
  m.crest(['rock', 'rock', 'bush'], 3, { tint: [.98, .87, .76, 0] }).scatter(['rock'], 16, [-42, -24, 42, 30], 5, { s: 1.1, tint: [.98, .87, .76, 0] }).scatter(['pine', 'maple'], 13, [-42, -22, 42, 28], 6).scatter(['bush'], 14, [-42, -22, 42, 28], 3, { tint: [1.05, .9, .62, 0] }).border(['rock', 'pine', 'rock', 'maple'], { y: 2 });
  m.fires = [[6.4, 17], [-24, 14.6], [26, 17], [11, -12.2], [29.2, -12.2]]; for (const [x, z] of m.fires) m.lamp(x, z, 6, 1);
  m.exits = [{ x: -42, z: 6.5, to: 'grove', at: [46.5, -2], label: '听竹林' }];
  m.spawns = [['thug', -30, 5, 3], ['archer', -20, 11, 2], ['brute', -5, 5, 2], ['blade', 4, 15, 3], ['archer', 8, -6, 2], ['thug', 24, 12, 3], ['brute', 22, 14, 1], ['assassin', -26, -9, 3], ['blade', 14, 0, 2]]; m.boss = { kind: 'chief', x: 20, z: -14.6 };
  m.chests = [{ id: 'f1', x: 30, z: 14, loot: { silver: 120, item: 'jade_blood' } }, { id: 'f2', x: -29, z: -10.4, loot: { silver: 150, pill: 2 } }]; m.herbs = [{ x: 34, z: 20 }, { x: -36, z: -4 }];
  return m;
}
// ================= 少室山 =================
function temple() {
  const m = new Maker({ id: 'temple', rock: 1, name: '少室山', sub: '晨钟古刹', w: 80, d: 72, seed: 53, music: 'valley', ambient: 'bird', lv: 10, leaf: [[.94, .72, .2], [.86, .55, .16]],
    ground: { slab: 'brick', cSlab: [.8, .85, .97], cGrass: [.93, .92, .74], cMoss: [.95, .95, .78], cDirt: [.96, .92, .85], cWall: [.88, .86, .84] },
    light: { sun: [1.06, .98, .82], shade: [.48, .52, .66], fog: [.86, .84, .74], fogRange: [9, 34, .86, 0], gain: [1.04, 1, .92] },
    height: (x, z) => 1.5 * step(12.4, 11.4, z) + 1.5 * step(-6.4, -7.4, z) + 3.5 * step(-27, -30, z + Math.sin(x * .2) * 1.5) + (Math.abs(x) > 26 ? Math.sin(x * .3 + z * .2) * .3 : 0) });
  m.stairs = [{ x: 0, wid: 8, z0: 11.4, z1: 15, y0: 1.5, y1: 0 }, { x: 0, wid: 8, z0: -7.4, z1: -3.8, y0: 3, y1: 1.5 }, { x: -34.5, wid: 3, z0: 11.4, z1: 15, y0: 1.5, y1: 0 }, { x: 34.5, wid: 3, z0: -7.4, z1: -3.8, y0: 3, y1: 1.5 }];
  m.roads = [[[[0, 38], [0, 31], [-7, 28], [-11, 24], [-7, 19.6], [0, 17.6], [0, 13]], 4.4, 'slab'], [[[0, -4], [0, 10]], 5, 'slab'], [[[19, 3], [26, 6], [33, 4], [38, -2]], 3],
    [[[-9, 27], [-22, 27], [-32, 21], [-34.5, 15], [-34, 8], [-29, 3], [-20, 2]], 2.8], [[[33, 4], [34.5, -3], [34.5, -9], [26, -11], [20, -12]], 2.8], [[[2, 31], [16, 29], [27, 23], [32, 17]], 2.6]];
  m.lift([[[[-4, 25], [3, 25.4], [9, 22]], 3.4, 1.8], [[[-26, 21], [-20, 18.4]], 3.4, 1.8], [[[25, 1], [29, 1.4]], 3, 1.6], [[[-28, -1], [-25, -4]], 2.6, 1.5], [[[18, 23], [21, 18.6]], 3, 1.7]]); m.clear = [[0, 2, 14], [0, -14, 11], [0, 29, 3.6]];
  m.paint = b => { b.fill('grass'); for (let i = 0; i < 14; i++) b.blob(i % 2 ? 'moss' : 'dirt', (m.r() - .5) * 96, (m.r() - .5) * 80, 4 + m.r() * 6, 3 + m.r() * 4, .85, .7); b.rect('slab', -21, -20, 21, -8, 1); b.rect('slab', -19, -6, 19, 11, 1.2); roadsPaint(m, b, 'dirt'); };
  m.add('escort', 0, -17.6, { h: 7.4 }).add('manor', -20, -17).add('manor', 20, -17, { f: -1 }).add('archway', 0, 17.4, { h: 6.4 }).add('lion', -5.4, 16).add('lion', 5.4, 16, { f: -1 }).add('lion', -5.4, -8.4).add('lion', 5.4, -8.4, { f: -1 });
  for (const x of [-15.6, -7.6, 7.6, 15.6]) { m.add('bank', x, 12.5, { h: 2.5, sx: .33 }).add('bank', x, -6.3, { h: 2.5, sx: .33 }); } for (const x of [-26, 26]) m.add('bank', x, 12.5, { h: 2.5, sx: .56 }).add('bank', x, -6.3, { h: 2.5, sx: .56 });
  m.add('ginkgo', -15, 6, { s: 1.15 }).add('ginkgo', 15, 6, { s: 1.1, f: -1 }).add('pine', -13, -10.4).add('pine', 13, -10.4, { f: -1 }).add('jars', -17.6, -3.6).add('well', 16.6, -3).add('ginkgo', -15, 21.4).add('maple', 13, 24.6).add('signpost', 3.4, 31.6);
  m.crest(['bush', 'rock', 'maple', 'bush'], 2.8, { s: .75 });
  m.scatter(['ginkgo', 'pine', 'maple', 'camphor'], 36, [-38, -24, 38, 33], 5).scatter(['bush'], 26, [-38, -24, 38, 33], 3).scatter(['rock'], 7, [-38, -24, 38, 33], 7, { s: .8 }).border(['pine', 'ginkgo', 'camphor'], { y: 3 });
  for (const x of [-4.5, 4.5]) m.lamp(x, -15, 5, .7); m.fires = [[0, -11.6]]; m.lamp(0, -11.6, 5, .8);
  m.exits = [{ x: 0, z: 34, to: 'town', at: [-42, 1.5], label: '青溪镇' }, { x: 37, z: -2, to: 'wudang', at: [-33, 20], label: '武当云台' }];
  m.npcs = [{ id: 'abbot', x: 3.4, z: -13 }, { id: 'monk', x: -5, z: 9 }]; m.spawns = [['monk', -10, 3, 2], ['monk', 10, 3, 2], ['monk', 0, -2, 2], ['blood', -28, 2, 3], ['blood', 28, 2, 2], ['assassin', 30, 19, 2], ['assassin', -30, 21, 2]]; m.boss = { kind: 'luohan', x: 0, z: 2 };
  m.herbs = [{ x: -30, z: 10 }, { x: 24, z: 24 }, { x: -22, z: 28 }]; m.chests = [{ id: 's1', x: -32, z: -12, loot: { silver: 150, pill: 2 } }, { id: 's2', x: 32, z: 20, loot: { silver: 120, item: 'jade_mind' } }];
  return m;
}
// ================= 武当云台 =================
function wudang() {
  const m = new Maker({ id: 'wudang', rock: 1, name: '武当云台', sub: '云海听剑', w: 80, d: 64, seed: 67, music: 'bamboo', lv: 14, leaf: [[.75, .8, .75]], mist: 1,
    ground: { slab: 'brick', cSlab: [.84, .92, 1.04], cGrass: [.8, .92, .82], cMoss: [.85, .98, .9], cDirt: [.88, .92, .9], cWall: [.72, .8, .84] },
    light: { sun: [.98, 1, .98], shade: [.47, .56, .7], fog: [.82, .88, .9], fogRange: [6, 28, .94, .99], gain: [.97, 1.01, 1.03], lift: [.02, .03, .05], sat: .94 },
    height: (x, z) => { const e = (cx, cz, a, b) => Math.hypot((x - cx) / a, (z - cz) / b); const isl = Math.min(e(-28, 16, 13, 10), e(-6, 6, 13, 10), e(18, -8, 17, 13), e(24, 18, 10, 8), e(-11, -13, 9, 6)); const b = step(1.09, .965, isl + Math.sin(x * .8 + z * .3) * .014 + Math.sin(z * 1.1 - x * .35) * .012); return lerp(-3.8, 0, b) + 1.2 * step(-12, -13, z) * step(2, 4, x) * b; } });
  m.decks = [{ axis: 'x', c: [-17.4, 11], len: 10, wid: 3.6, rise: .7, base: 0 }, { axis: 'x', c: [4.6, 1], len: 10, wid: 3.6, rise: .8, base: 0 }, { axis: 'z', c: [22, 7.6], len: 10, wid: 3.4, rise: .6, base: 0, wood: 1 }, { axis: 'z', c: [-9, -5.4], len: 9, wid: 2.8, rise: .5, base: 0, wood: 1 }, { axis: 'x', c: [0, -10.6], len: 9, wid: 2.8, rise: .5, base: 0, wood: 1 }];
  m.stairs = [{ x: 18, wid: 6, z0: -13, z1: -10.2, y0: 1.2, y1: 0 }];
  m.roads = [[[[-36, 20], [-28, 16], [-17, 11], [-6, 6], [5, 1], [16, -4], [18, -12]], 3.6, 'slab'], [[[20, 0], [22, 8], [24, 18]], 3, 'dirt'], [[[-8, 4], [-9, -5], [-10, -11], [0, -10.6], [8, -8]], 2.6, 'dirt']]; m.clear = [[16, -5, 11], [-6, 6, 7], [24, 18, 5], [18, -16, 6], [-11, -13, 4]];
  m.paint = b => { b.fill('grass'); for (let i = 0; i < 12; i++) b.blob('moss', (m.r() - .5) * 90, (m.r() - .5) * 70, 4 + m.r() * 6, 3 + m.r() * 4, .85, .8); roadsPaint(m, b); b.blob('slab', 16, -5, 11.5, 8, .12); b.blob('slab', -6, 6, 6, 4.5, .15); };
  m.add('escort', 18, -17.6, { h: 6.6, tint: [.88, .95, 1, 0] }).add('archway', -27, 13.4).add('lion', 13, -13.6).add('lion', 23, -13.6, { f: -1 }).add('pine', -17, -15.4).add('rock', -14, -17.6).add('pine', 29, -10, { f: -1 }).add('pine', -15, 2).add('pine', 1, 12, { f: -1 }).add('rock', -36, 11).add('rock', 31, 14).add('pine', 30.5, 21).add('pine', -36, 23, { s: .8 }).add('table', 27, 19).add('peach', -22, 20, { s: .9 }).add('bamboo', 30, -3).add('bamboo2', 6, -14.6);
  m.scatter(['pine', 'bamboo2', 'rock'], 12, [-38, -20, 34, 26], 4.6).scatter(['bush'], 16, [-38, -18, 34, 26], 3); m.props = m.props.filter(p => m.height(p.x, p.z) > -.6);
  for (let i = 0; i < 9; i++) m.add('hills', -56 + i * 15 + (i % 2) * 5, -34 - (i % 3) * 6, { s: .7 + (i % 3) * .25, y: -7, f: i % 2 ? 1 : -1 }); for (const [x, z, s] of [[-30, -14, .36], [38, 30, .3], [6, 26, .28], [44, 2, .4], [-46, -4, .4]]) m.add('hills', x, z, { s, y: -4.6 });
  m.exits = [{ x: -36, z: 20.5, to: 'temple', at: [33.5, -1.6], label: '少室山' }, { x: 27.6, z: 20, to: 'snow', at: [-34, 22], label: '寒山雪岭', need: 'wudang' }];
  m.npcs = [{ id: 'taoist', x: 21, z: -15 }, { id: 'arena', x: 8, z: -5.4 }]; m.spawns = [['disciple', -27, 16, 2], ['disciple', -6, 6, 3], ['blood', -8, 3, 1], ['disciple', 24, 17, 2], ['blood', 22, 19, 1], ['blood', -12, -12, 2]]; m.boss = { kind: 'xie', x: 16, z: -5 };
  m.herbs = [{ x: -24, z: 21 }, { x: 28, z: -6 }, { x: -2, z: 11 }]; m.chests = [{ id: 'w1', x: 25, z: 22.6, loot: { silver: 200, item: 'jade_cloud' } }, { id: 'w2', x: -12, z: -15, loot: { silver: 160, pill: 1 } }];
  return m;
}
// ================= 寒山雪岭 =================
function snow() {
  const m = new Maker({ id: 'snow', rock: 1, name: '寒山雪岭', sub: '血衣残雪', w: 88, d: 66, seed: 79, music: 'highlands', lv: 18, snow: 1, leaf: [],
    water: { y: -.7, flow: [.02, .06], deep: [.24, .38, .46], shallow: [.55, .7, .76], ice: .85 },
    ground: { slab: 'brick', cSlab: [.82, .87, .95], cGrass: [.82, .86, .88], cMoss: [.74, .8, .82], cDirt: [.82, .84, .88], cWall: [.7, .75, .84] },
    light: { sun: [1, .99, 1], shade: [.5, .58, .76], fog: [.8, .86, .92], fogRange: [7, 30, .93, 0], gain: [.98, 1, 1.05], lift: [.02, .025, .05], sat: .9, wind: 1.6 },
    height: (x, z) => { let h = Math.sin(x * .11) * .3 + Math.cos(z * .13 + x * .04) * .3 + 1.8 * step(-7, -8.2, z) + 4 * step(-25, -28, z + Math.sin(x * .2) * 2); const p = Math.hypot((x + 6) / 12, (z - 11) / 5); return lerp(-1.9, h, step(.95, 1.12, p)); } });
  m.roads = [[[[-40, 24], [-32, 20], [-34, 11], [-27, 5], [-20, -1], [-11, -3], [-2, 2], [6, 4], [10, 10], [17, 12], [21, 7], [20, 0], [20, -8]], 4], [[[-32, 21], [-18, 23], [-4, 20.6], [8, 21], [14, 15], [17, 12]], 3], [[[18, 12], [26, 14], [32, 16]], 3], [[[-27, 4], [-30, -8]], 2.6]];
  m.lift([[[[-28.6, 17], [-24, 13], [-18, 11]], 3.4, 2], [[[12, -8], [12.4, 0], [14, 7.6]], 3, 2], [[[12, 25], [18, 20.6], [24, 20]], 3.4, 1.9], [[[-14, 3.4], [-19, 6.4]], 2.8, 1.8], [[[27, 3.6], [31, 1]], 3, 1.8]]); m.stairs = [{ x: 20, wid: 6.4, z0: -8.2, z1: -4.4, y0: 1.8, y1: .1 }]; m.clear = [[20, -15, 11], [10, 9, 4.5], [-27, 6, 5], [-6, 4, 2.5], [30, 16, 6]];
  m.paint = b => { b.fill('moss'); for (let i = 0; i < 22; i++) b.blob('grass', (m.r() - .5) * 100, (m.r() - .5) * 76, 4 + m.r() * 6, 3 + m.r() * 4, .85, .8); b.rect('slab', 7, -20, 33, -9.2, 1.2); roadsPaint(m, b); };
  m.add('escort', 20, -20.4, { h: 7.4, tint: [.86, .86, .94, 0] }).add('manor', 3, -20.6, { tint: [.9, .92, 1, 0] }).add('manor', 37, -20.6, { f: -1, tint: [.9, .92, 1, 0] }).add('archway', 20, 2.4, { h: 6.2 }).add('lion', 14.6, -9.4).add('lion', 25.4, -9.4, { f: -1 }).add('lanterns', 9.4, -13).add('lanterns', 31, -13).add('cottage', 32, 9, { f: -1 }).add('cart', -22, -5).add('signpost', -34, 24);
  for (const x of [4, 11, 29.6, 37]) m.add('bank', x, -6.8, { h: 2.6, sx: .36 });
  m.crest(['pine', 'rock', 'bush'], 3).scatter(['pine', 'pine', 'pine', 'camphor'], 36, [-42, -22, 42, 30], 4.6).scatter(['rock'], 16, [-42, -22, 42, 30], 5).scatter(['bush'], 12, [-42, -20, 42, 30], 3).border(['pine', 'pine', 'rock'], { y: 2.5 });
  m.fires = [[11.4, -10.4], [28.6, -10.4], [-22, 9.6]]; for (const [x, z] of m.fires) m.lamp(x, z, 5.5, .7); m.lamp(9.4, -12, 4, .4, [1, .4, .25]).lamp(31, -12, 4, .4, [1, .4, .25]);
  m.exits = [{ x: -39, z: 23, to: 'wudang', at: [25, 17], label: '武当云台' }];
  m.spawns = [['blood', -24, 8, 3], ['disciple', -12, -3, 2], ['assassin', 2, 3, 3], ['blood', 11, 11, 3], ['brute', 20, 6, 2], ['archer', 26, 2, 3], ['blood', 30, 15, 3], ['poison', -30, -8, 3]]; m.boss = { kind: 'master', x: 20, z: -14.6 };
  m.herbs = [{ x: -34, z: 6 }, { x: 34, z: 20 }]; m.chests = [{ id: 'n1', x: 33, z: 18, loot: { silver: 260, item: 'jade_frost' } }, { id: 'n2', x: -32, z: -10, loot: { silver: 180, pill: 3 } }];
  return m;
}
const MK = { town, grove, valley, fort, temple, wudang, snow };
export const MAP_IDS = Object.keys(MK);
export const makeMap = id => MK[id]();
/** 舆图上的位置（百分比）与邻接信息 */
export const ATLAS = { town: [47, 47, '青溪镇'], grove: [55, 21, '听竹林'], valley: [78, 73, '回春谷'], fort: [90, 14, '赤沙寨'], temple: [21, 49, '少室山'], wudang: [30, 20, '武当云台'], snow: [10, 26, '寒山雪岭'] };
