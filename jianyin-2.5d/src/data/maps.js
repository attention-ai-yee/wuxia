import { markSites } from './districts.js';
import { stones } from './pilgrimage.js';
// 七处江湖地界。单位为米，x 向东、z 向南；视线始终由南向北，所以屋舍坐北朝南，河道在南侧最好看
import { FISH_SPOTS } from './fishing.js';
import { ALL_ENCOUNTERS } from './encounters.js';
import { POST } from './post.js';
import { rng, pathDist, smooth, lerp } from '../engine/common.js';
import { BYWAYS, openByway } from './byways.js';
import { ROAD_TALES } from './roadTales.js';
import { furnish } from './scenery.js';
import { WILDS } from './wilds.js';
import { shapeLandscape } from './landforms.js';

const step = (a, b, v) => smooth(a, b, v);
// 敌群条目末尾可保留原来的境界取样点，移开入口时不改变敌人境界。
const BUILD = new Set(['tavern', 'apothecary', 'escort', 'cottage', 'fortgate', 'winestreet', 'manor', 'herbshop', 'clothshop', 'smithy', 'temple', 'tao']);
export const isBuilding = k => BUILD.has(k);

class Maker {
  constructor(o) { Object.assign(this, { props: [], lamps: [], npcs: [], spawns: [], herbs: [], chests: [], exits: [], roads: [], clear: [], open: [], decks: [], stairs: [], fires: [], camps: [], guards: [], rests: [], ox: 0, oz: 0 }, o); const q = WILDS[o.id]; if (q) { this.w = q.w; this.d = q.d; this.ox = q.ox || 0; this.oz = q.oz || 0; } this.r = rng(o.seed || 7); }
  add(k, x, z, o = {}) { this.props.push({ k, x, z, ...o }); return this; }
  row(k, x0, x1, z, stepX, o = {}) { for (let x = x0; x <= x1 + .01; x += stepX) this.add(k, x, z, { ...o }); return this; }
  lamp(x, z, r = 4.5, k = .8, c = [1, .55, .22]) { this.lamps.push({ x, z, r, k, c }); return this; }
  free(x, z, gap) {
    for (const [p, w] of this.roads) if (pathDist(p, x, z) < w / 2 + gap * .5) return false;
    for (const c of [...this.clear, ...this.open]) if (Math.hypot(x - c[0], z - c[1]) < c[2] + gap * .4) return false;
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
  /** 接上扩出来的野地。路和空地要先登记，随后的草木才会让开 */
  wild() { const q = WILDS[this.id]; this.roads.push(...q.roads); this.clear.push(...q.clear); this.decks.push(...(q.decks || [])); q.build(this); return this; }
  /** 山脚：[折线 [x, z, 宽]…, 高]。要从图边、崖壁或水岸伸进来，越往前越窄越低；四面不靠的只能是六米以上的山包。桥头和路口要空出来（「地势」检查） */
  lift(hills) {
    const base = this.height; hills = [...hills, ...(WILDS[this.id]?.ridges || [])]; this.ridges = hills;
    this.rise = (x, z) => {
      let h = 0; const jag = Math.sin(x * .55 + z * .3) * .5 + Math.sin(z * .8 - x * .25) * .4;
      for (const [p, t] of hills) for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
        const w = lerp(a[2], b[2], k) / 2, d = Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k) + jag; if (d > w + 1.1) continue;
        const along = (i - 1 + k) / (p.length - 1); h = Math.max(h, t * (1 - along * .35) * smooth(w + 1.1, w - .4, d));
      }
      return h;
    };
    this.height = (x, z) => base(x, z) + this.rise(x, z); return this;
  }
  /** 沿岗埂顶上栽一排，遮住平顶 */
  crest(kinds, gap = 2.6, o = {}) {
    const W = this.w / 2 + 6, D = this.d / 2 + 4;
    for (const [p] of this.ridges) for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l * (a[2] + b[2]) / 2 / (gap * gap * 1.5)));
      for (let k = 0; k < n; k++) {
        const t = (k + this.r()) / n, w = Math.max(0, lerp(a[2], b[2], t) - 1.6), j = (this.r() - .5) * w, x = lerp(a[0], b[0], t) - (b[1] - a[1]) / l * j, z = lerp(a[1], b[1], t) + (b[0] - a[0]) / l * j;
        if (Math.abs(x - this.ox) < W && Math.abs(z - this.oz) < D) this.add(kinds[(this.r() * kinds.length) | 0], x, z, { s: .75 + this.r() * .35, f: this.r() < .5 ? 1 : -1, ...o });
      }
    }
    return this;
  }
  /** 地图四周的密林与远山：挡住边界，又给画面留出层次 */
  border(trees, { hills = 1, y } = {}) {
    const W = this.w / 2, D = this.d / 2, { ox, oz } = this;
    this.scatter(trees, Math.round(this.w / 2.3), [ox - W - 12, oz - D - 9, ox + W + 12, oz - D - .5], 2.3);
    this.scatter(trees, Math.round(this.d / 4), [ox - W - 9, oz - D, ox - W - .8, oz + D], 2.8); this.scatter(trees, Math.round(this.d / 4), [ox + W + .8, oz - D, ox + W + 9, oz + D], 2.8);
    this.scatter(['bush', 'bush', 'rock'], Math.round(this.w / 4), [ox - W - 8, oz + D + .6, ox + W + 8, oz + D + 4], 2.2, { s: .7 });
    if (hills) for (let x = ox - W - 10; x < ox + W + 40; x += 34) this.add('hills', x, oz - D - 15 - (x % 3), { s: .85 + this.r() * .3, f: this.r() < .5 ? 1 : -1, y: y ?? 0 });
    return this;
  }
}
const RAIL = 1400 / 160;   // 栏杆素材的宽高比
const roadsPaint = (m, b, k = 'dirt') => { for (const [p, w, kk] of m.roads) b.path(kk || k, p, w); };

// ================= 青溪镇 =================
function town() {
  // 北岸是砌直的石驳岸，栏杆和河街都贴着它；南岸是土岸，略有出入
  const south = x => 17.9 + Math.sin(x * .16) * .35 + .85*Math.sin(x*.09+.6)*Math.min(...[-31,-11.5,6.5,14].map(a=>step(4,10,Math.abs(x-a))));
  const m = new Maker({ id: 'town', name: '青溪镇', sub: '市井秋渡', w: 118, d: 90, ox: 0, oz: -7, seed: 11, safe: true, music: 'valley', ambient: 'brook', leaf: [[.86, .5, .16], [.8, .28, .12]],
    water: { y: -.95, flow: [.7, .05], deep: [.13, .53, .55], shallow: [.49, .78, .68] },
    ground: { cSlab: [.92, .935, .975], cDirt: [1, .98, .94], cGrass: [.8, .99, .98], cMoss: [.79, .98, 1.03], cWall: [.94, .96, 1] },
    light: { sun: [1.025, 1, .96], shade: [.51, .57, .70], fog: [.79, .85, .89], fogRange: [14, 42, .73, 0], gain: [1, 1.01, 1.025], lift: [.022, .026, .038], dir: [1.02, .65] },
    height: (x, z) => {
      let h = 1.25 * step(-5.0, -5.6, z); h += .5 * step(-15, -20, z);
      h = lerp(-2.6, h, Math.max(1 - step(9, 9.5, z), step(south(x) - .5, south(x) + .3, z)));
      return h;
    } });
  // 主街东西走向；酒肆旁的大石阶通上街，药铺、书摊和古井在那边；沿河是河街和渡口；过两座桥到南岸，人家和铁匠铺在对岸
  m.roads = [[[[-60, 1], [-50, 1], [-38, 1.6], [-26, .6], [-12, 1.4], [2, .8], [16, 1.4], [32, .6], [50, 1.2], [60, 1.2]], 6], [[[14, 2], [14, 38]], 4], [[[2, 2], [2, -17]], 6], [[[-12, -14.6], [14, -14.6]], 5], [[[-54, 7], [-42, 7], [-31, 7], [-20, 7.4], [-6, 7], [6, 7.4], [22, 7], [42, 7], [54, 7]], 2.6], [[[-31, 2], [-31, 20]], 3], [[[-52, 24.4], [-42, 24.4], [-31, 21], [-24, 24.8], [-8, 24.8], [4, 24.2], [14, 22.6], [22, 24.6], [40, 24.6], [52, 24.6]], 3], [[[-48, 28], [-24, 32], [0, 32.5], [14, 32], [32, 31.5], [48, 27]], 3]];
  m.stairs = [{ x: -17, wid: 7, z0: -5.6, z1: -3, y0: 1.25, y1: 0 }, { x: 2, wid: 8, z0: -5.6, z1: -3, y0: 1.25, y1: 0 }, { x: 21, wid: 4.6, z0: -5.6, z1: -3, y0: 1.25, y1: 0 }];
  m.decks = [{ axis: 'z', c: [14, 13.7], len: 11.4, wid: 4.2, rise: 1.5 }, { axis: 'z', c: [-31, 13.7], len: 11.4, wid: 3, rise: 1, wood: 1 }];
  m.paint = b => { b.fill('grass'); b.rect('slab', -27, -8.8, -7.4, -4.4, 1); b.rect('slab', 14, -9, 40, -4.4, 1); b.rect('dirt', -47, -8.8, -28, -4.6, 1.4); b.path('slab', m.roads[0][0], 7.2); b.path('slab', m.roads[2][0], 6.4); b.rect('slab', -13, -18.4, 16, -11.6, 1.8); b.path('slab', m.roads[4][0], 2.8);
    for (const [x, z, a, c] of [[-17, -1.6, 6, 4], [2, -1, 7, 4], [13, 3, 7, 5.4], [21, -1, 5, 4.4], [-31, 5, 3.4, 4.6], [-20, 7, 5, 2.6]]) b.blob('slab', x, z, a, c, .25); b.blob('dirt', -35, .6, 9, 5, .5, .85); b.path('slab', [[14, 18], [14, 34]], 4.5); b.path('dirt', m.roads[6][0], 3.6); b.path('dirt', m.roads[7][0], 3.2); b.path('dirt', [[-31, 17.4], [-31, 21.4]], 3.4); b.blob('dirt', 27, 24.6, 6.5, 2.6, .5, .95); b.blob('dirt', -14, 25, 9, 2.4, .6, .8);
    for(const [ax,bx] of [[-46,-34],[17,32]]) for(const z of [-49,-46.8,-44.6]) b.rect('dirt',ax,z,bx,z+1.2,.3);
    };
  // 主街北侧：民宅、酒肆、布庄、镖局、客栈
  m.add('manor', -37, -8.8).add('winestreet', -17, -9).add('clothshop', 11.4, -8.8).add('escort', 21, -8.8).add('tavern', 34.4, -8.8);
  // 上街：药铺正对石阶，前面留一片空场，视线不被主街的屋子挡住
  m.add('herbshop', 2, -20.6).add('manor', -23, -21.4).add('manor', 24, -21.4, { f: -1 }).add('apothecary', 40, -20.6).add('cottage', -40, -20.6).add('hills', -30, -66, { s: 1.1 }).add('hills', 5, -64, { s: 1.2, f: -1 }).add('hills', 40, -66, { s: 1.1 });
  m.add('ginkgo', -8.6, -12.4, { s: 1.05 }).add('well', 11.4, -13).add('millstone', 13.2, -16.4).add('umbrella', -7.4, -15.6).add('table', -4.4, -15.4).add('baskets', 7.4, -18).add('jars', -5.2, -18.4).add('willow', 13.6, -9.4, { s: .8 }).add('maple', -5.4, -8.4, { s: .75 }).add('lanterns', -2.6, -6.4, { h: 3 }).add('lanterns', 6.6, -6.4, { h: 3 });
  for (const x of [-50.2, -41.7, -33.2, -24.7]) m.add('bank', x, -5.05, { h: 2.15, sx: .475, site: x >= -33.2 ? 'west' : undefined }); for (const x of [-10.6, -4.9]) m.add('bank', x, -5.05, { h: 2.15, sx: .32 });
  for (const x of [8.9, 15.4]) m.add('bank', x, -5.05, { h: 2.15, sx: .34 }); for (const x of [27.3, 35.2, 43.1, 51.0]) m.add('bank', x, -5.05, { h: 2.15, sx: .44 });
  // 西市：摊子分两排，中间走人
  m.add('stall', -38.4, -2.4, { site: 'west' }).add('teastall', -31.4, -2.6, { relief: true, site: 'west' })
    .add('umbrella', -25.4, -2.6, { site: 'west' }).add('stall', -36.6, 5, { f: -1 }).add('herbcart', -40.8, 4.6)
    .add('baskets', -34.6, -2.8, { site: 'west' }).add('jars', -28.2, -3, { site: 'west' }).add('table', -26, 4.2, { site: 'west' });
  // 酒肆、镖局门前，十字口，河街
  m.add('jars', -24.6, -7.4).add('table', -12.4, -1.6).add('table', -21, -1.8).add('baskets', 24.4, -7.4).add('cart', 27.6, -1.8).add('signpost', 17, 4.4).add('signpost', -27.6, 6, { f: -1 }).add('archway', 52.5, 1.8).add('archway', -52.5, 1.8);
  m.add('cart', -48, -2.6).add('table', 45.5, -2.2).add('shrine', -46, 26.8, { s: 1.0 }).add('willow', -51.6, 27.8, { s: .8 }).add('ginkgo', 47, 29.2, { s: .78 }).add('maple', 2, 33.8, { s: .75 }).add('table', 27.5, 31.4).add('signpost', 17.5, 31.5);
  m.add('dock', -21, 10.5, { y: -1.2 }).add('baskets', -16.4, 7).add('jars', -23.8, 6.6).add('table', 1.4, 6.4).add('stall', 6.4, 5, { f: -1 });
  m.add('maple', -5, 6.4, { s: .85 }).add('willow', -11.4, 7.4).add('willow', 28, 6.6, { f: -1 }).add('ginkgo', 37, 5.6).add('willow', 9.4, 7.8, { s: .75 }).add('ginkgo', -40, 7.4, { s: .9 });
  // 南岸：几户人家，晾布架、河边洗衣石阶，铁匠铺单独在水边，怕火星子落到街上
  m.add('cottage', -17.6, 23).add('cottage', -5.6, 23, { f: -1 }).add('drying_rack', -11.4, 22.6).add('wash_steps', -11.5, 19.2).add('fence', -24.2, 22.6).add('fence', .6, 22.4).add('smithy', 28, 22.8).add('jars', 33.4, 23).add('baskets', 22.4, 22.6).add('cart', 36, 22.4, { f: -1 }).add('maple', -36, 25.6, { s: .62 }).add('willow', 8, 25.8, { s: .6 }).add('ginkgo', 40, 25.4, { s: .62 });
  m.add('boat', -12.4, 12.4, { float: 1, y: -1.05 }).add('boat2', -3, 14.6, { float: 1, y: -1.05, f: -1 }).add('boat2', 24, 12, { float: 1, y: -1.05 }).add('boat', 38, 15.4, { float: 1, y: -1.05, f: -1 });
  // 栏杆沿驳岸一段接一段，只在两座桥和渡口留口子
  for (const [a, b] of [[-58, -32.8], [-29.2, -25], [-17, 11.6], [16.4, 58]]) { const n = Math.round((b - a) / 7), w = (b - a) / n; for (let i = 0; i < n; i++) m.add('rail', a + w * (i + .5), 9, { h: .95, sx: w / (.95 * RAIL) }); }
  m.scatter(['bush'], 24, [-54, 19, 54, 34], 3).scatter(['bush'], 9, [-54, -17, 54, -11], 3).scatter(['camphor', 'bamboo2'], 6, [-54, -16, 54, -12], 4, { s: .8 }).scatter(['rocks'], 3, [-44, 18.8, 44, 19.4], 9);
  m.border(['ginkgo', 'maple', 'camphor', 'bamboo2'], { hills: 0 });
  for (const [x, z] of [[-21, -6.6], [-13, -6.6], [-24, -7.4], [-10, -7.6], [30.4, -6.8], [38.4, -6.8], [-2, -18.6], [6, -18.6]]) m.lamp(x, z, 5.5, .62); for (const x of [-4.6, -.6, 4.6, 8.6]) m.lamp(x, -5.6, 3.6, .5, [1, .4, .2]); m.lamp(-31.4, -1.6, 4, .5).lamp(-37, -1.4, 4, .5).lamp(1.4, 7, 3.4, .45).lamp(-3, 14.6, 3, .7).lamp(24, 12.2, 3, .7).lamp(28, 24, 5, .8, [1, .42, .14]).lamp(-17, 24, 3.6, .5);
  m.exits = [{ x: 55, z: 1.5, to: 'grove', at: [-48, 2], label: '听竹林' }, { x: -55, z: 1.5, to: 'temple', at: [0, 28], label: '少室山' }, { x: 14, z: 34, to: 'valley', at: [-36, 24], label: '回春谷' }];
  m.npcs = [
    { id: 'keeper', x: -17, z: -7.2 }, { id: 'escortmaster', x: 21, z: -7 }, { id: 'smith', x: 30, z: 24.2 }, { id: 'elder', x: 2, z: -18.8 }, { id: 'scholar', x: -6, z: -14.2 },
    { id: 'granny', x: 9.6, z: -12.4 }, { id: 'ferryman', x: -18.6, z: 7.8 }, { id: 'board', x: 9.6, z: -1.6 },
    { id: 'walker', sprite: 'lady', x: -33, z: 2, name: '赏秋的娘子', roam: 7 }, { id: 'walker', sprite: 'girl', x: 0, z: 4.6, name: '卖花姑娘', roam: 8 }, { id: 'walker', sprite: 'porter', x: 26, z: 2, name: '挑夫', roam: 10 }, { id: 'walker', sprite: 'youth', x: -36, z: 1, name: '镇上后生', roam: 6 },
    { id: 'walker', sprite: 'picker', x: -10, z: 24.8, name: '南岸的妇人', roam: 6 }, { id: 'walker', sprite: 'youth', x: 5, z: -13.6, name: '药铺伙计', roam: 5 },
  ];
  m.chests = [{ id: 't1', x: -38.6, z: 24, loot: { silver: 40, pill: 1 } }]; m.start = [-15, 2.5]; m.spawns = []; m.herbs = [{ x: 38, z: 25.4 }];
  return m;
}
// ================= 听竹林 =================
function grove() {
  const bankOpen=z=>Math.min(...[-13,-6.5,-.4,4.6,50.6,94].map(a=>step(5,12,Math.abs(z-a))));
  const sx = z => 8 + Math.sin(z * .11) * 3.2 + 1.15*Math.sin(z*.053+.8)*bankOpen(z);
  const m = new Maker({ id: 'grove', rock: 1, name: '听竹林', sub: '竹影藏刀', seed: 23, music: 'bamboo', lv: 1, leaf: [[.5, .62, .24], [.66, .68, .3]],
    water: { y: -.85, flow: [.05, .8], deep: [.105, .515, .51], shallow: [.44, .77, .63] },
    ground: { cDirt: [.99, .96, .93], cMoss: [.70, .96, 1.15], cGrass: [.72, .97, 1.02], cWall: [.85, .90, .98] },
    light: { sun: [1, 1.01, .96], shade: [.42, .54, .63], fog: [.66, .82, .82], fogRange: [11, 37, .79, 0], lift: [.014, .026, .036], gain: [.98, 1.01, 1.045], dir: [1.1, .72] },
    height: (x, z) => {
      let h = Math.sin(x * .13) * .22 + Math.cos(z * .17 + x * .05) * .22 + 1.5 * step(-17, -20, z + Math.sin(x * .22) * 2.2) + 1.1 * step(24, 27, Math.abs(x - 34) < 0 ? z : z + Math.sin(x * .3));
      const d = Math.abs(x - sx(z)); const e=bankOpen(z), w=(.55*Math.sin(z*.097-.4)+.22*Math.cos(z*.19+x*.2))*e; return lerp(-2.1, h, step(2.7+w-.45*e, 3.7+w+.85*e, d));
    } });
  m.roads = [[[[-54, 2], [-43, 3], [-34, 1.4], [-27, 4], [-19, 7], [-12, 4], [-5, -.2], [3, -.4], [13, -.4], [18, 1.4], [23, 7], [30, 9], [36, 5], [40, -1], [54, -2]], 4],
    [[[-14, 5], [-11, 12], [-10, 19]], 2.8], [[[-6, -.4], [-7, -8], [-3, -13], [4.8, -13], [12, -13], [16, -14]], 2.6], [[[-36, 2], [-41, 9], [-41, 16]], 2.4], [[[25, 8], [24.6, 14], [24, 21]], 2.6]];
  // 北山两道山脚伸到路边，南面也是缓坡。路贴着山脚绕，溪两岸和桥头都是平地
  m.lift([[[[-25, -38, 17], [-24, -20, 13], [-21, -8, 9], [-19, -1, 5]], 2.6], [[[33, -38, 20], [30, -20, 14], [27.4, -8, 9], [26, -.6, 5]], 2.6], [[[-29, 38, 20], [-27, 25, 12], [-25, 16, 6]], 2.2], [[[37, 38, 18], [36, 24, 10], [35.6, 17, 6]], 2.2]]);
  m.decks = [{ axis: 'x', c: [8, -.4], len: 10.5, wid: 3.6, rise: .9, wood: 1 }, { axis: 'x', c: [4.8, -13], len: 10.5, wid: 2.8, rise: .7, wood: 1 }];
  m.clear = [[-48, 5, 7], [-36, 2, 5], [-10, 19, 6], [-12, 3, 4.5], [1, -.4, 4], [15.4, 0, 5], [16, -14, 4], [24, 20, 5], [42, -4, 7], [28, 8, 4]]; m.open = [[-46, 12.6, 4.6], [-40, 17, 3.6]]; m.wild();
  m.paint = b => { b.fill('moss'); for (let i = 0; i < 26; i++) b.blob(i % 3 ? 'grass' : 'dirt', (m.r() - .5) * 120, (m.r() - .5) * 76, 4 + m.r() * 8, 3 + m.r() * 5, .8, .8); roadsPaint(m, b); for (const c of m.clear) b.blob('dirt', c[0], c[1], c[2] * 1.05, c[2] * .8, .55, .95); };
  m.add('signpost', -45, 4.4).add('cart', -10, -16).add('baskets', -7.4, -16).add('fence', 47, -8).add('table', 44, -7.4);
  m.crest(['bamboo', 'bamboo2', 'bush'], 2.4).scatter(['bamboo', 'bamboo2', 'bamboo2'], 70, [-50, -30, 50, 31], 3.4).scatter(['rock'], 9, [-48, -28, 48, 28], 6, { s: .8 }).scatter(['bush'], 34, [-50, -30, 50, 31], 2.4).border(['bamboo2', 'bamboo', 'bamboo2', 'camphor'], { y: 1 }).add('shrine', -42.6, 4.2);
  m.lamp(-10, 19, 5, .8).lamp(43, -5.4, 5.5, .8); m.fires.push([-10, 19.4], [43.4, -5.6]);
  m.exits = [{ x: -50, z: 2, to: 'town', at: [51, 1.5], label: '青溪镇' }, { x: 50, z: -2, to: 'fort', at: [-40, 6], label: '赤沙寨' }];
  m.spawns = [['thug', -34, 1, 2], ['thug', -20, 7, 3], ['archer', -8, -7, 1], ['thug', -10, 18, 2], ['blade', -8, 20, 1], ['archer', 1, 18, 1, [1, 13]], ['blade', 20, 4, 2], ['brute', 28, 10, 1], ['assassin', 24, 20, 2], ['thug', 36, 5, 2], ['archer', 15, -13, 2], ['blade', 33, -2, 2, [41, -2]]];
  m.boss = { kind: 'ghost', x: 43, z: -15 };
  m.herbs = [{ x: -40, z: 14 }, { x: -11, z: -13 }, { x: -2, z: -12 }, { x: 18, z: 14 }, { x: 45, z: 16 }, { x: -6, z: 25 }]; m.chests = [{ id: 'g1', x: -6, z: 21.4, loot: { silver: 60, item: 'jade_wind' } }, { id: 'g2', x: 26, z: 22.6, loot: { silver: 90, pill: 1 } }, { id: 'g3', x: 18, z: -15.4, loot: { silver: 80, herbs: 2 } }];
  return m;
}
// ================= 回春谷 =================
function valley() {
  const c = [18, -14];
  const bankOpen=z=>Math.min(...[-14,-7.5,9,15,22,43].map(a=>step(4,10,Math.abs(z-a))));
  const rx = z => 18 + (z + 14) * .16 + Math.sin(z * .15) * 1.8 + 1.1*Math.sin(z*.072+1)*bankOpen(z);
  const m = new Maker({ id: 'valley', rock: 1, name: '回春谷', sub: '花溪隐医', seed: 37, music: 'valley', ambient: 'brook', lv: 5, leaf: [[1, .68, .74], [1, .84, .86]],
    water: { y: -.75, flow: [.1, .7], deep: [.155, .56, .59], shallow: [.5, .79, .69] },
    ground: { cGrass: [.81, 1, 1.01], cDirt: [1, .985, .95], cMoss: [.805, 1.035, 1.10], cWall: [.91, .96, .99] },
    light: { sun: [1.025, 1.01, .98], shade: [.51, .585, .71], fog: [.79, .89, .87], fogRange: [12, 39, .78, 0], gain: [1, 1.01, 1.02], sat: 1.025 },
    height: (x, z) => {
      let h = Math.sin(x * .1 + 1) * .25 + Math.cos(z * .14) * .22 + 3.4 * step(-21, -23.5, z + Math.sin(x * .2) * 1.2) + 1.1 * step(-4, -7, z + Math.sin(x * .3)) * step(2, -4, x);
      const u=(x-c[0])/9, v=(z-c[1])/5.6, a=Math.atan2(v,u);
      // 潭边不采用规整圆形。瀑布正下方和钓台附近保留原有水位及落脚点。
      const edge=step(3,7,Math.abs(x-c[0]))*step(2,5,Math.hypot(x-11.5,z+7.5));
      const p=Math.hypot(u,v)+(.11*Math.sin(3*a+.4)+.055*Math.cos(5*a-.6))*edge;
      const rv=Math.abs(x-rx(z))/(z>-14?2.9:.01), e=bankOpen(z);
      h=lerp(-2.2,h,Math.min(step(.92-.04*edge,1.1+.07*edge,p),z>-14?step(.92-.08*e,1.25+.13*e,rv):1));return h;
    } });
  m.roads = [[[[-44, 26], [-36, 23], [-32, 14], [-27, 5], [-19, 1], [-11, 3], [-4, 7.6], [4, 8], [10, 8], [16, 9], [22, 9], [29, 9], [35, 5], [37, -2]], 3.4], [[[-14, 2], [-14.4, -4], [-16, -8]], 3],
    [[[-34, 23], [-22, 25], [-10, 20], [2, 22], [12, 24], [23.5, 22], [31, 20.4], [33, 14], [31, 9]], 2.6], [[[36, -3], [31, -10], [28, -14]], 2.4]];
  // 谷中一座矮山包，大路走北麓、小路走南麓；西边和东边是谷壁伸出来的坡脚
  m.lift([[[[-22, 13.6, 7], [-12, 14.2, 7.6], [0, 15, 6.6]], 2.2], [[[-52, 7, 16], [-42, 7, 9], [-36.6, 7, 5]], 2.2], [[[52, 14, 16], [43, 14, 9], [39, 14, 6]], 2.2]]);
  m.stairs = [{ x: -14.4, wid: 4, z0: -7.4, z1: -4.2, y0: 1.2, y1: .05 }];
  m.decks = [{ axis: 'x', c: [23.2, 9], len: 9.8, wid: 3.4, rise: 1 }, { axis: 'x', c: [23.6, 22], len: 9.6, wid: 2.8, rise: .7, wood: 1 }];
  m.clear = [[-16, -12, 8], [-29, 10, 4], [4, 8, 5], [14, 9, 5], [30, 9, 6], [15, 23, 4], [31, 21, 4], [36, -2, 8], [6, 22, 5], [8, -12, 4]]; m.wild();
  m.paint = b => { b.fill('grass'); for (let i = 0; i < 14; i++) b.blob('moss', (m.r() - .5) * 100, (m.r() - .5) * 70, 4 + m.r() * 6, 3 + m.r() * 4, .85, .7); roadsPaint(m, b); b.blob('dirt', -16, -11, 9, 3.6, .7, .9); b.blob('dirt', 36, -2, 7, 5, .7, .85);
    for(const z of [-21,-19,-17]) b.rect('dirt',-38,z,-31,z+1,.35);
    };
  m.add('cottage', -18, -14).add('herbshop', -34, -14).add('well', -8.5, -9.6).add('baskets', -11.6, -12).add('fence', -25.4, -9.4).add('fence', -8, -7.8).add('herbcart', -24.4, -11).add('signpost', -33, 20);
  m.add('rock', 10.4, -19, { s: 1.5 }).add('rock', 25.6, -19, { s: 1.6, f: -1 }).add('rock', 13, -20.4, { s: 1.2 }).add('rock', 29, -9, { s: .9 }); m.falls = { x: 18, z: -19.6, w: 5.2, h: 4.2, y: -.75 };
  m.crest(['peach', 'bush', 'rock', 'bush'], 2.8, { s: .75 }).scatter(['peach', 'peach', 'peach', 'willow', 'camphor'], 30, [-42, -20, 42, 30], 5).scatter(['bush'], 44, [-42, -20, 42, 30], 2.4).scatter(['rock'], 6, [-40, -18, 40, 28], 7, { s: .7 }).border(['peach', 'pine', 'camphor', 'peach'], { y: 2.5 });
  m.lamp(-18, -12, 4.5, .5); 
  m.exits = [{ x: -40.5, z: 24.5, to: 'town', at: [14, 30], label: '青溪镇' }];
  m.npcs = [{ id: 'doctor', x: -14.6, z: -11.6 }, { id: 'duan', x: 9, z: -11.4 }, { id: 'walker', sprite: 'picker', x: -28, z: 4, name: '采药女', roam: 6 }];
  m.spawns = [['thug', -29, 9, 2], ['poison', 5, 10, 2, [3, 9]], ['assassin', 6, 21, 2], ['poison', 31, 12, 2], ['blade', 35, 6, 2], ['archer', 12, 24, 1], ['poison', 34, 20, 2]]; m.boss = { kind: 'duniang', x: 36, z: -3 };
  m.herbs = [{ x: -30, z: -2 }, { x: -5, z: 19.6 }, { x: 8, z: -5 }, { x: 10, z: 26 }, { x: 38, z: 21 }, { x: -20, z: 22 }, { x: 28, z: -14 }]; m.chests = [{ id: 'v1', x: 9, z: 24.6, loot: { silver: 80, item: 'jade_heart' } }, { id: 'v2', x: 31, z: -13, loot: { silver: 60, pill: 2 } }];
  return m;
}
// ================= 赤沙寨 =================
function fort() {
  const m = new Maker({ id: 'fort', rock: 1, name: '赤沙寨', sub: '残旗落照', seed: 41, music: 'encounter', lv: 9, leaf: [[.7, .42, .2]], dust: 1,
    ground: { cDirt: [.96, .89, .83], cGrass: [.82, .88, .8], cMoss: [.86, .9, .8], cSlab: [.9, .86, .89], cWall: [.93, .83, .77] },
    light: { sun: [1.045, .965, .88], shade: [.5, .49, .62], fog: [.86, .78, .715], fogRange: [11, 36, .82, 0], gain: [1.02, 1, .98], lift: [.035, .015, .03], dir: [1.3, .4] },
    height: (x, z) => {
      let h = Math.sin(x * .12) * .2 + Math.cos(z * .15) * .2 + 1.6 * step(-9.4, -10.4, z) * step(3, 5, x) * step(44, 38, x) + 4 * step(-23.5, -26, z + Math.sin(x * .24) * 1.6); h += 2.2 * step(33.5, 36, x + Math.sin(z * .3) * 1.4); return h + 2.4 * step(24, 26.6, z + Math.sin(x * .2) * 2) * step(-20, -14, x);
    } });
  m.roads = [[[[-46, 7], [-37, 6], [-27, 4], [-14, 3], [-5, 5], [4, 6], [13, 4], [18, -4]], 4.8], [[[-34, 5], [-33, -5], [-28, -10.6]], 3.4], [[[12, 5], [18, 11], [25, 12], [31, 13]], 4], [[[13, 1], [6, -4], [-3, -9]], 3.4]];
  // 寨子卡在两山夹口：南北山壁收成一道隘口，进去是寨场，石阶上是聚义厅
  m.lift([[[[-14, -40, 20], [-14.6, -20, 13], [-14, -9, 9], [-14, -4, 6]], 3], [[[-11, 31, 17], [-12, 22, 14], [-13.6, 13, 7]], 3], [[[16, 32, 14], [14, 26, 11], [13, 19, 6]], 2.4]]);
  m.stairs = [{ x: 18, wid: 6, z0: -10.4, z1: -6.8, y0: 1.6, y1: .05 }];
  m.clear = [[-32, 6, 5], [-14, 4, 5], [4, 6, 7], [16, 0, 6], [20, -15, 11], [24, 12, 8], [-26, -10, 6]]; m.wild();
  m.paint = b => { b.fill('dirt'); for (let i = 0; i < 46; i++) b.blob(i % 3 ? 'moss' : 'grass', (m.r() - .5) * 104, (m.r() - .5) * 76, 4 + m.r() * 7, 3 + m.r() * 4, .85, .72); roadsPaint(m, b); b.rect('slab', 9, -20, 31, -11, 1.5); b.blob('slab', 18, -2, 5, 5, .8, .8); };
  m.add('fortgate', 17.25, -5.4, { pass: 1 }).add('escort', 20, -20, { h: 7, tint: [1, .84, .72, 0] }).add('cottage', -3, -13, { tint: [1, .9, .8, 0] }).add('cottage', 29, 0, { f: -1, tint: [1, .9, .8, 0] }).add('cottage', -27, -14, { tint: [1, .9, .8, 0] });
  m.row('fence', 9.4, 9.4, -5.4, 2.2).add('fence', 26.6, -5.4); m.add('baskets', 1.4, -11).add('lanterns', -21, 7.2).add('jars', -9, 9).add('cart', 25, 9).add('jars', 24, .5).add('table', 26, 14).add('baskets', -24, -11.6).add('cart', 0, 13, { f: -1 }).add('table', -3, 1).add('lion', 13.8, -11.6, { y: 1.6 }).add('lion', 26.4, -11.6, { y: 1.6, f: -1 }).add('lanterns', 9.6, -16.6).add('signpost', -38, 9);
  m.crest(['rock', 'rock', 'bush'], 3, { tint: [.98, .87, .76, 0] }).scatter(['rock'], 16, [-42, -24, 42, 30], 5, { s: 1.1, tint: [.98, .87, .76, 0] }).scatter(['pine', 'maple'], 13, [-42, -22, 42, 28], 6).scatter(['bush'], 14, [-42, -22, 42, 28], 3, { tint: [1.05, .9, .62, 0] }).border(['rock', 'pine', 'rock', 'maple'], { y: 2 });
  m.fires.push([3, 11], [-21, 8.4], [27, 17], [11, -12.2], [29.2, -12.2]); for (const [x, z] of m.fires) m.lamp(x, z, 6, 1);
  m.exits = [{ x: -42, z: 6.5, to: 'grove', at: [46.5, -2], label: '听竹林' }];
  m.spawns = [['thug', -26, 8, 3, [-30, 5]], ['archer', -22, 0, 2, [-18, 3]], ['brute', -4, 15, 2, [-5, 5]], ['blade', 5, 9, 3, [4, 8]], ['archer', 3, -6, 2], ['thug', 24, 12, 3], ['brute', 22, 14, 1], ['assassin', -26, -9, 3], ['blade', 14, 0, 2]]; m.boss = { kind: 'chief', x: 20, z: -14.6 };
  m.chests = [{ id: 'f1', x: 30, z: 14, loot: { silver: 120, item: 'jade_blood' } }, { id: 'f2', x: -29, z: -10.4, loot: { silver: 150, pill: 2 } }]; m.herbs = [{ x: 34, z: 20 }, { x: -36, z: -4 }];
  return m;
}
// ================= 少室山 =================
function temple() {
  const m = new Maker({ id: 'temple', rock: 1, name: '少室山', sub: '晨钟古刹', seed: 53, music: 'valley', ambient: 'bird', lv: 13, leaf: [[.94, .72, .2], [.86, .55, .16]],
    ground: { slab: 'brick', cSlab: [.86, .9, .97], cGrass: [.79, .96, .93], cMoss: [.79, .98, 1.06], cDirt: [.995, .96, .92], cWall: [.9, .915, .95] },
    light: { sun: [1.045, .995, .935], shade: [.49, .55, .7], fog: [.82, .85, .85], fogRange: [12, 39, .8, 0], gain: [1.01, 1, 1.005] },
    height: (x, z) => {
      const court=(1.5*step(12.4,11.4,z)+1.5*step(-6.4,-7.4,z))*step(-58,-43,x);
      const slope=3.5*step(-27,-32,z+Math.sin(x*.2)*1.5);
      const hills=(.65*Math.sin(x*.076+z*.046)+.38*Math.cos(z*.11-x*.05))*Math.max(step(-40,-61,x),step(38,58,z));
      return Math.max(-.38,court+slope+hills+(Math.abs(x)>26?Math.sin(x*.3+z*.2)*.3:0));
    } });
  m.stairs = [{ x: 0, wid: 8, z0: 11.4, z1: 15, y0: 1.5, y1: 0 }, { x: 0, wid: 8, z0: -7.4, z1: -3.8, y0: 3, y1: 1.5 }, { x: -34.5, wid: 3, z0: 11.4, z1: 15, y0: 1.5, y1: 0 }, { x: 34.5, wid: 3, z0: -7.4, z1: -3.8, y0: 3, y1: 1.5 }];
  m.roads = [[[[0, 38], [0, 31], [-3, 27], [-3, 22.6], [0, 18.6], [0, 13]], 4.4, 'slab'], [[[0, -4], [0, 10]], 5, 'slab'], [[[19, 3], [26, 6], [33, 4], [38, -2]], 3],
    [[[-3, 27], [-12, 28], [-22, 27], [-32, 21], [-34.5, 15], [-34, 8], [-29, 3], [-20, 2]], 2.8], [[[33, 4], [34.5, -3], [34.5, -9], [26, -11], [20, -12]], 2.8], [[[2, 31], [16, 29], [27, 23], [32, 17]], 2.6]];
  // 台基两侧是没削平的山坡，进香的石板路从中间上去
  m.lift([[[[-25, 14, 9], [-17, 16, 8], [-11, 17.4, 5]], 1.9], [[[27, 14, 8], [18, 16, 8], [11, 17.4, 5]], 1.9], [[[-25,-39,24],[-23,-30,15],[-19,-26,7]],5.4], [[[39,-39,21],[34,-30,14],[29,-25,7]],4.7], [[[-81,-39,22],[-77,-30,13],[-68,-25,7]],4.6], [[[-139,45,20],[-129,43,13],[-124,38,6]],3.2]]); m.clear = [[0, 2, 14], [0, -14, 11], [0, 29, 5.5]]; m.open=[[0,24,7]]; m.wild();
  m.paint = b => { b.fill('grass'); for (let i = 0; i < 24; i++) b.blob(i % 2 ? 'moss' : 'dirt', m.ox + (m.r() - .5) * m.w, m.oz + (m.r() - .5) * m.d, 5 + m.r() * 8, 4 + m.r() * 5, .85, .7); b.rect('slab', -21, -20, 21, -8, 1); b.rect('slab', -11, -6, 11, 11, 1.2);
    // 中轴是练武与进香的石院；两侧的树下留草地、苔痕和绕行小路。
    b.path('slab', [[-19,-2],[-11,-2],[11,-2],[19,-2]],3.4);
    b.path('slab', [[-18,10],[-10,10],[10,10],[18,10]],2.8);
    for(const x of [-15,15]) { b.blob('moss',x,5.8,4.3,3.8,.28,.9); b.blob('dirt',x,8.1,3,1.4,.4,.8); }
    roadsPaint(m, b, 'dirt'); };
  m.add('temple', 0, -17.6).add('manor', -20, -17).add('manor', 20, -17, { f: -1 }).add('archway', 0, 17.4).add('lion', -5.4, 16).add('lion', 5.4, 16, { f: -1 });
  for (const x of [-15.6, -7.6, 7.6, 15.6]) { m.add('bank', x, 12.5, { h: 2.5, sx: .33 }).add('bank', x, -6.3, { h: 2.5, sx: .33 }); } for (const x of [-26, 26]) m.add('bank', x, 12.5, { h: 2.5, sx: .56 }).add('bank', x, -6.3, { h: 2.5, sx: .56 });
  m.add('lampstone', -5.8, 28.4).add('lampstone', 6.6, 28.4).add('pine', -11, 33.4, {s:1.05}).add('ginkgo', 12, 34.5, {s:.9});
  m.add('ginkgo', -15, 6, { s: 1.15 }).add('ginkgo', 15, 6, { s: 1.1, f: -1 }).add('pine', -13, -10.4).add('pine', 13, -10.4, { f: -1 }).add('jars', -17.6, -3.6).add('well', 16.6, -3).add('ginkgo', -8, 23.4).add('maple', 6, 23.4).add('signpost', 3.4, 31.6);
  m.crest(['bush', 'rock', 'maple', 'bush'], 2.8, { s: .75 });
  m.scatter(['ginkgo', 'pine', 'maple', 'camphor'], 36, [-38, -24, 38, 33], 5).scatter(['bush'], 26, [-38, -24, 38, 33], 3).scatter(['rock'], 7, [-38, -24, 38, 33], 7, { s: .8 }).border(['pine', 'ginkgo', 'camphor'], { y: 3 });
  for (const x of [-4.5, 4.5]) m.lamp(x, -15, 5, .7); m.fires.push([0, -11.6]); m.lamp(0, -11.6, 5, .8);
  m.exits = [{ x: 0, z: 34, to: 'town', at: [-51, 1.5], label: '青溪镇' }, { x: 37, z: -2, to: 'wudang', at: [-33, 20], label: '武当云台' }];
  m.npcs = [{ id: 'abbot', x: 3.4, z: -13 }, { id: 'monk', x: -5, z: 9 }]; m.spawns = [['monk', -18, 3, 2], ['monk', 18, 3, 2], ['monk', 17, 13, 2], ['blood', -28, 2, 3], ['blood', 21, -8, 2, [28, 2]], ['assassin', 30, 19, 2], ['assassin', -30, 21, 2]]; m.boss = { kind: 'luohan', x: 0, z: 2 };
  m.herbs = [{ x: -30, z: 7 }, { x: 24, z: 24 }, { x: -22, z: 28 }]; m.chests = [{ id: 's1', x: -32, z: -12, loot: { silver: 150, pill: 2 } }, { id: 's2', x: 32, z: 20, loot: { silver: 120, item: 'jade_mind' } }];
  return m;
}
// ================= 武当云台 =================
function wudang() {
  // 临崖的三座石桥和远处山涧保留；其余小岛之间是连续的山地，不再架密集栈桥。
  const crossings = [{ axis: 'x', c: [-17.8, 11], len: 9.4, wid: 3.6, rise: .7 }, { axis: 'x', c: [6, 1], len: 9.4, wid: 3.6, rise: .8 }, { axis: 'z', c: [22, 9], len: 7.2, wid: 3.4, rise: .45, wood: 1 }];
  const ravines = [...crossings, ...WILDS.wudang.decks, ...BYWAYS.wudang.decks.map(([axis,x,z,len,wid])=>({axis,c:[x,z],len,wid}))];
  const oldIsles = [[-31,16,13,10],[-6,6,11.5,10],[19,-8,15.5,13],[15.5,-1.5,10,11.5],[22,3,3.5,3.6],[24,18,10,8],[-11,-13,9,6], ...WILDS.wudang.isles, ...WILDS.wudang.plateaux];
  const shape=(x,z,land)=>Math.min(...land.map(([cx,cz,a,b])=>Math.hypot((x-cx)/a,(z-cz)/b)));
  // 保留已制作的桥面接岸、临崖栏杆和石阶。山涧横向延伸，过渡为坡面。
  const nearRavine=(x,z)=>{
    let f=step(2,0,Math.max(-4-x,x-36,-24-z,z-13,0));
    for (const k of ravines) {
      const a=k.axis==='x'?x-k.c[0]:z-k.c[1], b=k.axis==='x'?z-k.c[1]:x-k.c[0];
      f=Math.max(f,step(k.len/2+3,k.len/2+1,Math.abs(a))*step(k.wid/2+9,k.wid/2+3,Math.abs(b)));
    }
    return f;
  };
  const m = new Maker({ id: 'wudang', rock: 1, name: '武当云台', sub: '云海听剑', seed: 67, music: 'bamboo', lv: 17, leaf: [[.75, .8, .75]], mist: 1,
    ground: { slab: 'brick', cSlab: [.84, .92, 1.04], cGrass: [.8, .92, .82], cMoss: [.85, .98, .9], cDirt: [.88, .92, .9], cWall: [.72, .8, .84] },
    light: { sun: [.98, 1, .98], shade: [.47, .56, .7], fog: [.82, .88, .9], fogRange: [13, 45, .83, .65], gain: [.97, 1.01, 1.03], lift: [.02, .03, .05], sat: .94 },
    height: (x, z) => {
      const rough=Math.sin(x*.8+z*.3)*.014+Math.sin(z*1.1-x*.35)*.012;
      const old=step(1.09,.965,shape(x,z,oldIsles)+rough);
      const wide=Math.max(old,step(1.09,.965,shape(x,z,WILDS.wudang.mainland)+rough));
      // 南麓山道绕过演武坪与临崖空地，直达东岭。
      const south=step(1.14,.96,Math.hypot((x-19)/35,(z-28)/10));
      // 东岭连接段避开已有临空曲栏，不把原崖沿填成平地。
      const east=step(1.14,.96,Math.hypot((x-34)/6,(z-8)/24))*step(30.3,31.8,x);
      const land=Math.max(lerp(wide,old,nearRavine(x,z)),south,east);
      return lerp(-3.8,0,land)+1.2*step(-12,-13,z)*step(2,4,x)*land;
    } });
  // 主峰演武坪原西北一道悬桥保留，以免改变交战时的临崖进退。
  m.decks = [...crossings, { axis: 'x', c: [.6, -10.6], len: 10, wid: 2.8, rise: .5, wood: 1 }];
  m.stairs = [{ x: 18, wid: 6, z0: -13, z1: -10.2, y0: 1.2, y1: 0 }];
  m.roads = [[[[-36, 20], [-28, 16], [-17, 11], [-6, 6], [5, 1], [16, -4], [18, -12]], 3.6, 'slab'], [[[20, 0], [22, 8], [24, 18]], 3, 'dirt'], [[[-8, 4], [-9, -5], [-10, -11], [0, -10.6], [8, -8]], 2.6, 'dirt']]; m.clear = [[16, -5, 11], [16, 2, 8], [-6, 6, 7], [24, 18, 5], [18, -16, 6], [-11, -13, 4]]; m.open = [[-34, 22.6, 3.6], [-14, 24, 11], [-5, 17, 8], [20, -23, 9]]; m.roads.push([[[-36, 22], [-29, 28], [-17, 32], [-6, 26], [-5, 14], [-6, 6]], 3.8, 'dirt']); m.roads.push([[[-11,-13],[-10,-20],[-2,-23],[7,-20],[12,-15]],2.8,'dirt'], [[[52,15],[55,24],[63,32],[76,36],[88,29],[98,26]],3.2,'dirt']);
  m.lift([[[[-32,-39,22],[-28,-29,15],[-22,-25,7]],5.2], [[[75,-39,25],[76,-29,17],[85,-23,8]],5.8], [[[143,-39,22],[138,-29,14],[131,-24,7]],5.1], [[[95,72,17],[94,62,10],[90,57,6]],3.5]]);
  m.wild();
  m.paint = b => { b.fill('grass'); for (let i = 0; i < 12; i++) b.blob('moss', (m.r() - .5) * 90, (m.r() - .5) * 70, 4 + m.r() * 6, 3 + m.r() * 4, .85, .8); roadsPaint(m, b); b.blob('slab', 16, -5, 11.5, 8, .12); b.blob('slab', 15.5, 1, 8.5, 7.5, .12); b.blob('slab', -6, 6, 6, 4.5, .15); b.blob('slab', -14, 24, 10, 8, .28); b.blob('dirt', -23, 31, 5, 3, .5, .8); };
  m.add('tao', 18, -17.6).add('archway', -27, 13.4).add('pine', -17, -15.4).add('rock', -14, -17.6).add('pine', 27, -12.6, { f: -1 }).add('pine', -15, 2).add('pine', 1, 12, { f: -1 }).add('rock', -36, 11).add('rock', 31, 14).add('pine', 30.5, 21).add('pine', -36, 23, { s: .8 }).add('table', 27, 19).add('peach', -22, 20, { s: .9 }).add('bamboo', 30, -3).add('bamboo2', 6.865824721882145, -14.099652569730086);
  m.add('pine', -29, 31).add('pine', -20, 37, { f: -1 }).add('rock', -26, 36).add('bamboo2', -3, 34).add('pine', 5, 27, { s: .85 });
  m.scatter(['pine', 'bamboo2', 'rock'], 12, [-38, -20, 34, 26], 4.6).scatter(['bush'], 16, [-38, -18, 34, 26], 3); m.scatter(['pine','pine','bamboo2','rock'], 35, [40,-22,145,57], 5.4, {s:.82}); m.crest(['pine','rock'], 4.8, {s:.85}); m.props = m.props.filter(p => m.height(p.x, p.z) > -.6 && !(p.k==='pine'&&Math.abs(p.x)<2&&p.z<-3&&p.z>-19));
  for (let i = 0; i < 9; i++) m.add('hills', -56 + i * 15 + (i % 2) * 5, -34 - (i % 3) * 6, { s: .7 + (i % 3) * .25, y: -7, f: i % 2 ? 1 : -1 }); for (const [x, z, s] of [[-30, -14, .36], [38, 30, .3], [6, 26, .28], [-46, -4, .4]]) m.add('hills', x, z, { s, y: -4.6 });
  m.exits = [{ x: -36, z: 20.5, to: 'temple', at: [33.5, -1.6], label: '少室山' }, { x: 27.6, z: 20, to: 'snow', at: [-34, 22], label: '寒山雪岭', need: 'wudang' }];
  m.npcs = [{ id: 'taoist', x: 21, z: -15 }, { id: 'arena', x: 8, z: -5.4 }]; m.spawns = [['disciple', -19, 23, 2, [-27, 16]], ['disciple', -3, -1, 3, [-6, 6]], ['blood', -10, -1, 1, [-8, 3]], ['disciple', 42, 5, 2, [24, 17]], ['blood', 16, 7, 1, [22, 19]], ['blood', -12, -12, 2]]; m.boss = { kind: 'xie', x: 16, z: -5 };
  m.herbs = [{ x: -24, z: 21 }, { x: 21, z: -12.4 }, { x: -2, z: 11 }]; m.chests = [{ id: 'w1', x: 25, z: 22.6, loot: { silver: 200, item: 'jade_cloud' } }, { id: 'w2', x: -12, z: -15, loot: { silver: 160, pill: 1 } }];
  return m;
}
// ================= 寒山雪岭 =================
function snow() {
  const m = new Maker({ id: 'snow', rock: 1, name: '寒山雪岭', sub: '血衣残雪', seed: 79, music: 'highlands', lv: 21, snow: 1, leaf: [],
    water: { y: -.7, flow: [.02, .06], deep: [.24, .38, .46], shallow: [.55, .7, .76], ice: .85 },
    ground: { slab: 'brick', cSlab: [.82, .87, .95], cGrass: [.82, .86, .88], cMoss: [.74, .8, .82], cDirt: [.82, .84, .88], cWall: [.7, .75, .84] },
    light: { sun: [1, .99, 1], shade: [.5, .58, .76], fog: [.8, .86, .92], fogRange: [9, 34, .91, 0], gain: [.98, 1, 1.05], lift: [.02, .025, .05], sat: .9, wind: 1.6 },
    height: (x, z) => { let h = Math.max(-.15, Math.sin(x * .11) * .3 + Math.cos(z * .13 + x * .04) * .3) + 1.8 * step(-7, -8.2, z) * step(54, 46, x) + 4 * step(-25, -28, z + Math.sin(x * .2) * 2); const u=(x+6)/12,v=(z-11)/5,a=Math.atan2(v,u),e=step(2,6,Math.abs(x+6)),p=Math.hypot(u,v)+(.10*Math.sin(3*a+.55)+.065*Math.cos(5*a-.2))*e; return lerp(-1.9,h,step(.95-.05*e,1.12+.09*e,p)); } });
  m.roads = [[[[-40, 24], [-32, 20], [-34, 11], [-27, 5], [-20, -1], [-11, -3], [-2, 2], [6, 4], [10, 10], [17, 12], [21, 7], [20, 0], [20, -8]], 4], [[[-32, 21], [-18, 23], [-4, 20.6], [8, 21], [14, 15], [17, 12]], 3], [[[18, 12], [26, 14], [32, 16]], 3], [[[-27, 4], [-30, -8]], 2.6]];
  // 山门台基往南拖出一条石脊，把冰湖和山道隔开；其余是雪岭伸进来的坡脚
  m.lift([[[[9.6, -8, 8], [10.4, -2, 7], [12.4, 4.4, 4.4]], 2.4], [[[-52, 13, 16], [-43, 13, 9], [-39, 13, 5]], 2.2], [[[17, 40, 20], [18.4, 27, 11], [19.4, 21, 6]], 2.2], [[[52, 1, 16], [41, 1, 9], [34, .6, 6]], 2.2]]); m.stairs = [{ x: 20, wid: 6.4, z0: -8.2, z1: -4.4, y0: 1.8, y1: .1 }]; m.clear = [[20, -15, 11], [10, 9, 4.5], [-27, 6, 5], [-6, 4, 2.5], [30, 16, 6]]; m.wild();
  m.paint = b => { b.fill('moss'); for (let i = 0; i < 34; i++) b.blob('grass', m.ox + (m.r() - .5) * m.w, m.oz + (m.r() - .5) * m.d, 5 + m.r() * 8, 4 + m.r() * 5, .85, .8); b.rect('slab', 7, -20, 33, -9.2, 1.2); roadsPaint(m, b); };
  m.add('escort', 20, -20.4, { h: 7.4, tint: [.86, .86, .94, 0] }).add('manor', 3, -20.6, { tint: [.9, .92, 1, 0] }).add('manor', 37, -20.6, { f: -1, tint: [.9, .92, 1, 0] }).add('archway', 20, 2.4).add('lanterns', 9.4, -13).add('lanterns', 31, -13).add('cottage', 32, 9, { f: -1 }).add('cart', -22, -5).add('signpost', -34, 24);
  for (const x of [4, 11, 29.6, 37]) m.add('bank', x, -6.8, { h: 2.6, sx: .36 });
  m.crest(['pine', 'rock', 'bush'], 3).scatter(['pine', 'pine', 'pine', 'camphor'], 36, [-42, -22, 42, 30], 4.6).scatter(['rock'], 16, [-42, -22, 42, 30], 5).scatter(['bush'], 12, [-42, -20, 42, 30], 3).border(['pine', 'pine', 'rock'], { y: 2.5 });
  m.fires.push([11.4, -10.4], [28.6, -10.4], [-22, 9.6]); for (const [x, z] of m.fires) m.lamp(x, z, 5.5, .7); m.lamp(9.4, -12, 4, .4, [1, .4, .25]).lamp(31, -12, 4, .4, [1, .4, .25]);
  m.exits = [{ x: -39, z: 23, to: 'wudang', at: [25, 17], label: '武当云台' }];
  m.spawns = [['blood', -29, 7, 3, [-24, 8]], ['disciple', -12, -12, 2, [-12, -3]], ['assassin', 2, 3, 3], ['blood', 11, 11, 3], ['brute', 20, 6, 2], ['archer', 26, 2, 3], ['blood', 30, 15, 3], ['poison', -30, -8, 3]]; m.boss = { kind: 'master', x: 20, z: -14.6 };
  m.herbs = [{ x: -34, z: 6 }, { x: 34, z: 20 }]; m.chests = [{ id: 'n1', x: 33, z: 18, loot: { silver: 260, item: 'jade_frost' } }, { id: 'n2', x: -32, z: -10, loot: { silver: 180, pill: 3 } }];
  return m;
}
/** 树木占的画面：视线俯角三十二度，树冠会盖住身后一大片地面。返回盖住的桥面点数、水面占比、根部是否全在岸上 */
const TALL = { pine: [6.4, 1], ginkgo: [6.2, 1], bamboo: [6.4, .8], peach: [5.2, 1], willow: [7, 1], maple: [6.2, 1], bamboo2: [7.2, .8], camphor: [7.4, 1], rock: [3, 1] };
export function cover(m, p) {
  const [h0, ratio] = TALL[p.k], h = (p.h || h0) * (p.s || 1), w = h * ratio, dry = m.water ? m.water.y + .5 : -.6; let deck = 0, wet = 0, n = 0;
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 7; j++) {
    const x = p.x + i / 3 * w * .4, z = p.z - h * (.3 + .65 * j / 6) / Math.sin(32 * Math.PI / 180); n++;
    if (m.water && m.height(x, z) < m.water.y) wet++;
    for (const k of m.decks) { const [a, b] = k.axis === 'x' ? [x - k.c[0], z - k.c[1]] : [z - k.c[1], x - k.c[0]]; if (Math.abs(a) < k.len / 2 && Math.abs(b) < k.wid / 2 + .4) deck++; }
  }
  let root = true; for (let a = 0; a < 6.28; a += .52) if (m.height(p.x + Math.cos(a) * Math.max(1.1, w * .24), p.z + Math.sin(a) * 1.1) < dry) root = false;
  return { deck, wet: wet / n, root };
}
// 人、药丛、箱子、钓点、奇遇和出口南边几步之内不栽树，否则正好挡住
const MEET = [...FISH_SPOTS, ...ALL_ENCOUNTERS];
const blocks = (m, p) => { const h = (p.h || TALL[p.k][0]) * (p.s || 1); return p.z < m.oz + m.d / 2 && [...m.npcs, ...m.herbs, ...m.chests, ...m.exits, ...MEET.filter(q => q.map === m.id)].some(q => Math.abs(q.x - p.x) < h * (q.to || q.map ? .4 : .3) && p.z - q.z > .2 && p.z - q.z < (q.to || q.map ? h * 1.6 : 5)); };
// 新路接在既有树林里。给镜头留出从人物脚下到前景树冠的一段视线。
function inView(m, p) {
  const h = (p.h || TALL[p.k][0]) * (p.s || 1);
  if (h < 3.5) return false;
  if (m.sight.some(q => Math.abs(p.x - q.x) < h * .56 && p.z - q.z >= -1.3 && p.z - q.z < h * 1.75)) return true;
  return m.byway.roads.some(path => pathDist(path, p.x, p.z) < 2.15 || pathDist(path, p.x, p.z - h * .85) < h * .33);
}
const fits = (m, p) => { if (inView(m, p)) return false; const c = cover(m, p); return !c.deck && c.wet <= .25 && c.root && !blocks(m, p); };
/** 收尾：桥两头落到岸上；树冠压着桥、大半映在水面上、树根悬出岸边的，先就近挪，挪不开就不栽 */
function finish(m) {
  const { guide: [, x, z], rest: [, rx, rz] } = m.byway;
  m.sight = [{ x, z }, { x: rx, z: rz }, ...ROAD_TALES['road_' + m.id].steps.filter(s => s.type === 'place')];
  stones(m);
  // 台基上还叠有地形起伏，台阶两头要接上实际地面。寒山原本在最后一级差了半米。
  for (const s of m.stairs) {
    s.y0 = m.height(s.x, s.z0);
    s.y1 = m.height(s.x, s.z1);
  }
  for (const k of m.decks) k.ends = [-1, 1].map(s => k.axis === 'x' ? m.height(k.c[0] + s * k.len / 2, k.c[1]) : m.height(k.c[0], k.c[1] + s * k.len / 2));
  const keep = []; for (const p of m.props) {
    if (!TALL[p.k] || p.y !== undefined || fits(m, p)) { keep.push(p); continue; }
    m.props = m.props.filter(o => o !== p); let at = null;
    for (let r = 1; r < 6 && !at; r += 1) for (let i = 0; i < 12 && !at; i++) { const q = { ...p, x: p.x + Math.cos(i * .524) * r, z: p.z + Math.sin(i * .524) * r }; if (Math.abs(q.z - m.oz) < m.d / 2 + 2 && m.free(q.x, q.z, 2.6) && fits(m, q)) at = q; }
    if (at) { keep.push(at); m.props.push(at); }
  }
  m.props = keep; return m;
}
/** 野地里的人和物，等老地方摆完再并进来 */
function settle(m) {
  const q = WILDS[m.id]; if (!q) return m;
  for (const k of ['spawns', 'herbs', 'chests', 'camps', 'guards', 'rests']) m[k] = [...m[k], ...q[k]];
  const old = m.paint, box = [m.ox - m.w / 2, m.oz - m.d / 2, m.w, m.d], r = rng(m.seed + 5);
  m.paint = b => {
    old(b); const all = m.roads; for (let i = 0; i < 16; i++) { const x = box[0] + r() * box[2], z = box[1] + r() * box[3]; if (Math.abs(x) > 44 || z > 34) b.blob(m.id === 'grove' ? 'grass' : 'moss', x, z, 4 + r() * 6, 3 + r() * 4, .85, .7); }
    m.roads = q.roads; roadsPaint(m, b); m.roads = all; for (const c of [...q.camps, ...q.guards, ...q.rests]) b.blob('dirt', c.x, c.z, 6, 4.4, .6, .85);
  };
  return m;
}

// 寺院练武石坪四周保留原有植被落脚和遮挡；重塑山麓不改变武场侧翼的走位空间。
const TEMPLE_COURT_PROPS = [
  {"k":"temple","x":0,"z":-17.6,"site":"templeHall"},
  {"k":"manor","x":-20,"z":-17,"site":"westCourt"},
  {"k":"manor","x":20,"z":-17,"f":-1,"site":"eastCourt"},
  {"k":"archway","x":0,"z":17.4,"site":"templeGate"},
  {"k":"lion","x":-5.4,"z":16},
  {"k":"lion","x":5.4,"z":16,"f":-1},
  {"k":"ginkgo","x":-15,"z":6,"s":1.15},
  {"k":"ginkgo","x":15,"z":6,"s":1.1,"f":-1},
  {"k":"pine","x":-13,"z":-10.4},
  {"k":"pine","x":13,"z":-10.4,"f":-1},
  {"k":"jars","x":-17.6,"z":-3.6},
  {"k":"well","x":16.6,"z":-3},
  {"k":"ginkgo","x":-7,"z":23.4},
  {"k":"maple","x":6,"z":23.4},
  {"k":"signpost","x":3.4,"z":31.6},
  {"k":"maple","x":-24.58264161206975,"z":16.32047327720712,"s":0.75,"f":1},
  {"k":"bush","x":-23.590341353129727,"z":15.321368415376075,"s":0.75,"f":1},
  {"k":"rock","x":-21.101460436088043,"z":13.650837526426372,"s":0.75,"f":-1},
  {"k":"bush","x":-20.835265018264234,"z":18.366185913813364,"s":0.75,"f":-1},
  {"k":"maple","x":-17.989842291889268,"z":14.099542194616138,"s":0.75,"f":1},
  {"k":"maple","x":-17.833135717568126,"z":18.993028832212644,"s":0.75,"f":1},
  {"k":"bush","x":-17.008087495696817,"z":17.234476328590095,"s":0.75,"f":-1},
  {"k":"maple","x":-14.21861712460247,"z":18.958452619345966,"s":0.75,"f":1},
  {"k":"bush","x":-11.569209631940971,"z":18.565964654843285,"s":0.75,"f":-1},
  {"k":"rock","x":25.920634743580024,"z":13.040007869282812,"s":0.75,"f":1},
  {"k":"rock","x":24.519537275509293,"z":12.093032297828259,"s":0.75,"f":-1},
  {"k":"bush","x":22.610734697894454,"z":12.570357695191104,"s":0.75,"f":-1},
  {"k":"rock","x":22.515453101513042,"z":15.306051829509578,"s":0.75,"f":1},
  {"k":"rock","x":20.91782750665231,"z":17.964286111039257,"s":0.75,"f":-1},
  {"k":"bush","x":18.700493742671874,"z":16.293627036051095,"s":0.75,"f":1},
  {"k":"bush","x":16.16789545161838,"z":15.749069804544682,"s":0.75,"f":-1},
  {"k":"rock","x":15.36131778608976,"z":17.088911474238436,"s":0.75,"f":1},
  {"k":"rock","x":13.196433366785246,"z":18.199435650750303,"s":0.75,"f":1},
  {"k":"maple","x":12.953533121659738,"z":18.725697911509037,"s":0.75,"f":1},
  {"k":"maple","x":13.823142903678358,"z":24.186961476622603,"s":1.1320482235215605,"f":1},
  {"k":"pine","x":-23.80612887814641,"z":-11.612752352608368,"s":0.8230474878847599,"f":-1},
  {"k":"camphor","x":-19.52102038357407,"z":8.55979530327022,"s":1.0203114329650997,"f":1},
  {"k":"camphor","x":-20.349331916309893,"z":-8.26610703743063,"s":0.8492560575529933,"f":1},
  {"k":"maple","x":-29.460263171233237,"z":-11.323328886413947,"s":1.1394405198097228,"f":1},
  {"k":"ginkgo","x":31.31603940948844,"z":11.201230691280216,"s":1.0737011534906924,"f":1},
  {"k":"ginkgo","x":-32.249002111144364,"z":-3.29385954933241,"s":0.8859353374503552,"f":-1},
  {"k":"camphor","x":13.427953321486712,"z":-22.255232971860096,"s":0.8214655808918178,"f":-1},
  {"k":"maple","x":-15.991824279539287,"z":-22.719745859038085,"s":1.0170710146240889,"f":1},
  {"k":"pine","x":-17.791984816081822,"z":-13.357116356492043,"s":1.004571734536439,"f":-1},
  {"k":"maple","x":17.251696259714663,"z":21.144922313047573,"s":0.9436962463706732,"f":1},
  {"k":"maple","x":26.810264800675213,"z":-0.05699169519357383,"s":1.1544932247884572,"f":1},
  {"k":"bush","x":18.83889607898891,"z":7.525864257942885,"s":0.8613574551232158,"f":-1},
  {"k":"bush","x":-22.347195085138083,"z":-1.1548805984202772,"s":1.0201947812736034,"f":-1},
  {"k":"bush","x":17.98743246961385,"z":24.198182731401175,"s":0.8698248077929019,"f":1},
  {"k":"bush","x":23.022531892172992,"z":-6.941530420677736,"s":1.1341579197719693,"f":1},
  {"k":"bush","x":-25.466057712212205,"z":6.354249307885766,"s":1.0765204042010008,"f":-1},
  {"k":"bush","x":-8.351749600842595,"z":21.110468317754567,"s":1.2133599054813384,"f":1},
  {"k":"bush","x":5.973359267227352,"z":25.800734963966534,"s":0.9643869904614985,"f":1},
  {"k":"bush","x":-24.471494568511844,"z":20.93112734123133,"s":0.8615941716171801,"f":-1},
  {"k":"bush","x":22.283415470272303,"z":-3.228524629957974,"s":1.216733232680708,"f":1},
  {"k":"bush","x":-17.237516816705465,"z":10.55855929129757,"s":1.0223594964295626,"f":1},
  {"k":"bush","x":15.822773458436131,"z":0.6655259260442108,"s":1.0332934356108308,"f":-1},
  {"k":"bush","x":10.584331152029335,"z":25.059599235886708,"s":0.9990799986571073,"f":1},
  {"k":"bush","x":-20.528840753249824,"z":22.568218917120248,"s":1.1708897749707101,"f":1},
  {"k":"bush","x":29.343394117429852,"z":-4.1775568798184395,"s":1.0681809333898127,"f":-1},
  {"k":"bush","x":-16.181591991335154,"z":-0.4418165555689484,"s":1.047435342874378,"f":1},
  {"k":"signpost","x":6.1,"z":22.900000000000002},
  {"k":"incense","x":0,"z":-14.9,"f":1,"site":"templeHall"},
  {"k":"lampstone","x":-5.1,"z":-14,"f":1,"site":"templeHall"},
  {"k":"lampstone","x":5.1,"z":-14,"f":1,"site":"templeHall"},
  {"k":"weapons","x":-13.7,"z":-13.6,"f":1,"site":"westCourt"},
  {"k":"stone","x":-11.1,"z":20.9}
];
function preserveTempleCourt(m) {
  if(m.id!=='temple') return m;
  m.props=m.props.filter(p=>['hills','bank'].includes(p.k)||Math.hypot(p.x-m.boss.x,p.z-m.boss.z)>=33);
  m.props.push(...TEMPLE_COURT_PROPS.map(p=>({...p})));
  return m;
}
const MK = { town, grove, valley, fort, temple, wudang, snow };
export const MAP_IDS = Object.keys(MK);
const withPost = (m, id) => { const [x, z] = POST.at[id]; m.npcs.push({ id: 'post', x, z }); m.props.push({ k: 'signpost', x: x + 1.5, z: z - .7 }); return m; };
export const makeMap = id => markSites(preserveTempleCourt(finish(shapeLandscape(furnish(openByway(settle(withPost(MK[id](), id))))))));
/** 舆图上的位置（百分比）与邻接信息 */
export const ATLAS = { town: [47, 47, '青溪镇'], grove: [55, 21, '听竹林'], valley: [78, 73, '回春谷'], fort: [90, 14, '赤沙寨'], temple: [21, 49, '少室山'], wudang: [30, 20, '武当云台'], snow: [10, 26, '寒山雪岭'] };
