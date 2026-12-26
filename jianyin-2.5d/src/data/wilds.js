// 各图向外扩出的一片野地：老地方坐标不动，只在一侧加宽。w、d 是扩后的大小，ox、oz 是图心挪到哪里
// camps 营地，清光守卫有赏，过些时候会被人占回去；guards 守关强敌，一人守一处；rests 歇脚的地方
const ROOF = { fort: [1, .9, .8, 0], snow: [.9, .93, 1, 0], temple: [.92, .9, .86, 0] };

/** 一处营地：两间草屋、半圈木栅、火堆和堆着的货 */
function camp(m, x, z, tint) {
  // 屋基先垫平，墙脚才不悬空
  const wild = m.height, y0 = wild(x - 4.6, z - 5); m.height = (a, b) => { const k = 1 - Math.min(1, Math.max(0, Math.max(Math.abs(a - x + 4.6) - 4, Math.abs(b - z + 5) - 1.6) / 2.4)); return k > 0 ? wild(a, b) + (y0 - wild(a, b)) * k * k * (3 - 2 * k) : wild(a, b); };
  m.add('cottage', x - 4.6, z - 5.4, tint ? { tint } : {}).add('cart', x + 5.6, z - 3.6, { f: -1 }).add('baskets', x + 3, z - 5).add('jars', x - 7.4, z + .4).add('table', x + 4.4, z + 2.6);
  m.add('fence', x - 6.4, z + 5.4).add('fence', x + 6.4, z + 5.4); m.fires.push([x, z - .4]); m.lamp(x, z - .4, 6, 1);
}

export const WILDS = {
  grove: {
    w: 104, d: 108, oz: 21,
    ridges: [[[[-60, 48, 16], [-49, 47.4, 9], [-43, 47, 6]], 2.2], [[[17, 84, 18], [17, 72, 11], [17.6, 65, 6]], 2.4]],
    roads: [[[[-10, 19], [-9, 27], [-12, 36], [-10, 46], [-18, 54], [-29, 58], [-38, 61]], 2.8], [[[24, 21], [22, 30], [21, 40], [26, 50], [38, 55]], 2.8], [[[-10, 46], [-3, 49.6], [6, 50.6], [15, 50.6], [26, 50]], 2.6], [[[26, 50], [25, 60], [30, 67]], 2.6]],
    decks: [{ axis: 'x', c: [6, 50.6], len: 10.5, wid: 3, rise: .8, wood: 1 }],
    clear: [[-38, 61, 9], [38, 55, 6.5], [30, 67, 6], [-5, 65, 4], [12.6, 50.6, 3.4], [-.6, 50.6, 3.4]],
    build(m) {
      camp(m, -38, 61); m.add('shrine', 38.6, 51.6, { s: 1.3 }).add('rock', 42.4, 52.6, { s: .9 }).add('jars', 35.6, 52);
      m.add('cottage', 30, 63).add('fence', 35.4, 66).add('table', 26.6, 68.4).add('baskets', 24.6, 64.4);
      m.scatter(['bamboo', 'bamboo2', 'bamboo2'], 64, [-50, 33, 50, 73], 3.6).scatter(['rock'], 6, [-48, 35, 48, 72], 6, { s: .8 }).scatter(['bush'], 26, [-50, 33, 50, 73], 2.6);
    },
    spawns: [['thug', -11, 33, 3], ['archer', 21, 37, 2], ['blade', -21, 54, 2], ['assassin', 2, 60, 2], ['brute', 24, 58, 1], ['thug', 32, 44, 2]],
    herbs: [{ x: -22, z: 48 }, { x: 14, z: 58 }, { x: 33, z: 47 }, { x: -44, z: 68 }],
    chests: [{ id: 'g4', x: -5, z: 65.4, loot: { silver: 90, pill: 1 } }, { id: 'g5', x: 42.6, z: 57, loot: { silver: 110, herbs: 2 } }],
    camps: [{ id: 'zhuzhai', name: '竹寨', x: -38, z: 61, foes: [['thug', -3, 2, 3], ['archer', 4, -1, 2], ['blade', 0, 4, 2]], chief: ['brute', 'lead', '竹寨头目'], loot: { silver: 140, pill: 2 } }],
    guards: [{ id: 'liu', name: '断刀客刘七', kind: 'blade', trait: 'quick', x: 38, z: 56, say: '这座荒祠归我了，香火钱留下。', loot: { silver: 120 } }],
    rests: [{ x: 28.4, z: 66.2, name: '竹庐' }],
  },
  valley: {
    w: 130, d: 64, ox: 21,
    ridges: [[[[65, -38, 16], [65, -22, 10], [65, -13, 6]], 2.4], [[[94, 9, 14], [84, 9, 9], [78, 9, 6]], 2.2]],
    roads: [[[[37, -2], [46, -2], [55, -1], [63, 1], [71, -3], [78, -6]], 3], [[[63, 1], [66, 9], [66, 17], [71, 23], [79, 22]], 2.6], [[[31, 20.4], [39, 26], [50, 27.4], [61, 26], [71, 23]], 2.6]],
    clear: [[78, -7, 9], [79, 22, 6], [51, 27, 5], [54, -10, 5], [84, 28, 3]],
    build(m) {
      camp(m, 78, -7); m.add('shrine', 79.6, 18.4, { s: 1.3 }).add('jars', 76.6, 18.8).add('umbrella', 54, -12).add('table', 55.6, -9.6).add('baskets', 51.6, -11);
      m.scatter(['peach', 'peach', 'willow', 'camphor'], 26, [45, -20, 84, 30], 5).scatter(['bush'], 40, [45, -20, 84, 30], 2.4).scatter(['rock'], 6, [46, -18, 82, 28], 7, { s: .7 });
    },
    spawns: [['poison', 50, -2, 2], ['assassin', 66, 8, 2], ['thug', 58, 26, 3], ['poison', 70, 22, 2], ['archer', 62, 14, 1]],
    herbs: [{ x: 48, z: 28.4 }, { x: 52, z: 25.4 }, { x: 54.6, z: 28.6 }, { x: 60, z: -8 }, { x: 72, z: 28 }],
    chests: [{ id: 'v3', x: 84, z: 28, loot: { silver: 110, pill: 1 } }, { id: 'v4', x: 57, z: -14, loot: { silver: 90, herbs: 3 } }],
    camps: [{ id: 'wudu', name: '五毒洞口', x: 78, z: -7, foes: [['poison', -3, 2, 3], ['assassin', 4, 0, 2], ['blade', 0, 4, 2]], chief: ['poison', 'lead', '五毒执事'], loot: { silver: 190, pill: 2 } }],
    guards: [{ id: 'heng', name: '药奴阿横', kind: 'brute', trait: 'armour', x: 78, z: 22.6, say: '药……都是我的……', loot: { silver: 160 } }],
    rests: [{ x: 53.6, z: -9.6, name: '溪边茶座' }],
  },
  fort: {
    w: 132, d: 64, ox: 22,
    ridges: [[[[62, -40, 18], [62, -27, 11], [62.6, -19, 6]], 2.8], [[[66, .6, 8], [72, 1.4, 7]], 2.8]],
    roads: [[[[31, 13], [38, 13], [47, 10], [56, 12], [66, 10], [79, 12]], 3.6], [[[47, 10], [52, 1], [58, -8], [68, -11], [76, -12]], 3], [[[79, 12], [83, 1], [79, -8]], 2.6], [[[47, 10], [53, 20], [64, 24], [75, 21], [79, 12]], 2.6]],
    clear: [[76, -13, 9], [80, 13, 6.5], [59, 23, 5], [47, -14, 4]],
    build(m) {
      const dry = { tint: [.98, .87, .76, 0] }; camp(m, 76, -13, ROOF.fort); m.add('lanterns', 80, 8.4).add('cart', 84.6, 11, { f: -1 }).add('rock', 76.4, 9.4, dry).add('well', 59, 20.6).add('table', 62.4, 22.4).add('baskets', 45, -16);
      m.scatter(['rock'], 18, [44, -24, 86, 30], 5, { s: 1.1, ...dry }).scatter(['pine', 'maple'], 10, [44, -22, 86, 28], 6).scatter(['bush'], 16, [44, -22, 86, 28], 3, { tint: [1.05, .9, .62, 0] });
    },
    spawns: [['blade', 48, 9, 3], ['archer', 54, 0, 2], ['brute', 66, 11, 1], ['thug', 66, 23, 3], ['assassin', 60, -9, 2], ['blade', 82, 2, 2]],
    herbs: [{ x: 50, z: -6 }, { x: 72, z: 27 }, { x: 85, z: -18 }],
    chests: [{ id: 'f3', x: 47, z: -14, loot: { silver: 170, pill: 1 } }, { id: 'f4', x: 85, z: 16, loot: { silver: 190, pill: 2 } }],
    camps: [{ id: 'kuang', name: '私矿', x: 76, z: -13, foes: [['blade', -3, 2, 3], ['archer', 4, -1, 2], ['thug', 0, 4, 3]], chief: ['brute', 'stand', '矿头'], loot: { silver: 260, pill: 2 } }],
    guards: [{ id: 'huo', name: '守烽人霍老三', kind: 'blood', trait: 'fire', x: 80, z: 13.6, say: '火一熄，关外的人就该进来了。', loot: { silver: 220 } }],
    rests: [{ x: 60.6, z: 24, name: '枯井' }],
  },
  temple: {
    w: 122, d: 72, ox: -21,
    ridges: [[[[-59, 44, 16], [-59, 34, 10], [-58, 28.6, 6]], 2.2], [[[-90, 5, 16], [-81, 5.4, 9], [-77, 5.6, 6]], 2.4]],
    roads: [[[[-32, 21], [-42, 22], [-52, 19], [-62, 22], [-72, 21]], 3], [[[-34, 8], [-44, 5], [-54, 1], [-65, -5], [-72, -9]], 2.8], [[[-52, 19], [-53, 10], [-54, 1]], 2.6], [[[-62, 22], [-66, 12], [-66, 2], [-65, -5]], 2.6]],
    clear: [[-70, 22, 9], [-68, -10, 8], [-48, -10, 5], [-76, -20, 3]],
    build(m) {
      camp(m, -70, 22, ROOF.temple);
      // 塔林：高低几座石塔
      for (const [x, z, s] of [[-73, -13.4, 1.2], [-69.4, -15, 1.3], [-65, -14, 1.1], [-61.6, -11.4, 1.3], [-75.6, -9, 1], [-71.6, -18.6, 1.1], [-64.4, -18.4, 1.25]]) m.add('shrine', x, z, { s });
      m.add('well', -48, -12).add('table', -45, -9.4).add('jars', -50.8, -11);
      m.scatter(['ginkgo', 'pine', 'maple', 'camphor'], 34, [-80, -24, -42, 33], 5).scatter(['bush'], 24, [-80, -24, -42, 33], 3).scatter(['rock'], 6, [-80, -24, -42, 33], 7, { s: .8 });
    },
    spawns: [['blood', -44, 21, 2], ['assassin', -54, 10, 2], ['monk', -55, 0, 2], ['blood', -66, 6, 2], ['archer', -50, 27, 2]],
    herbs: [{ x: -46, z: 28 }, { x: -58, z: -8 }, { x: -78, z: 1 }],
    chests: [{ id: 's3', x: -76, z: -20, loot: { silver: 220, pill: 2 } }, { id: 's4', x: -54, z: 30, loot: { silver: 200, pill: 1 } }],
    camps: [{ id: 'houshan', name: '后山哨', x: -70, z: 22, foes: [['blood', -3, 2, 3], ['archer', 4, -1, 2], ['assassin', 0, 4, 2]], chief: ['blood', 'lead', '血衣哨长'], loot: { silver: 330, pill: 2 } }],
    guards: [{ id: 'jieseng', name: '戒僧无嗔', kind: 'monk', trait: 'stand', x: -68, z: -9.6, say: '塔下都是故人，莫要惊扰。', loot: { silver: 260 } }],
    rests: [{ x: -46.6, z: -10.6, name: '山泉' }],
  },
  wudang: {
    w: 124, d: 64, ox: 22,
    isles: [[52, 16, 10, 8], [68, 0, 11, 9], [48, -10, 8.5, 7], [75, 18, 8, 6.5]],
    roads: [[[[24, 18], [33, 17], [43, 17], [52, 15], [59.5, 13.4]], 2.8, 'slab'], [[[59.5, 3], [66, 1], [74, 4]], 2.8, 'dirt'], [[[28, -9], [41, -9.4], [48, -9], [52, -6], [62, -6], [67, -1]], 2.6, 'dirt'], [[[74, 14], [75, 18]], 2.6, 'dirt']],
    decks: [{ axis: 'x', c: [38, 17], len: 10.6, wid: 3.4, rise: .7 }, { axis: 'z', c: [59.5, 8.2], len: 10.4, wid: 3, rise: .6, wood: 1 }, { axis: 'x', c: [57.5, -6], len: 11, wid: 3, rise: .5, wood: 1 }, { axis: 'x', c: [37, -9.4], len: 9.6, wid: 3, rise: .6, wood: 1 }, { axis: 'z', c: [74, 9.6], len: 9.6, wid: 3, rise: .5, wood: 1 }],
    clear: [[68, 0, 7.6], [75, 18.6, 5], [49, -10.6, 4], [30, -9.4, 3], [33.4, -9.4, 3], [44.6, -9.4, 3], [42, -9.4, 3], [31.4, 17, 3], [44, 17, 3], [59.5, 14.4, 3], [59.5, 2, 3], [51, -6, 3], [64.4, -6, 3], [74, 4, 3], [74, 14.6, 3]],
    build(m) {
      m.add('table', 71, -3.4).add('jars', 69.4, -6.4).add('cart', 73, -1.6, { f: -1 }).add('lanterns', 78.2, 15.4).add('table', 49.4, -13).add('peach', 45, -13.6, { s: .8 }).add('pine', 54, 20.6, { s: .8 }).add('pine', 47, 12, { f: -1, s: .9 }); m.fires.push([68, -1.4]); m.lamp(68, -1.4, 6, 1);
      m.scatter(['pine', 'bamboo2', 'rock'], 8, [42, -16, 82, 24], 4.6, { s: .8 }).scatter(['bush'], 14, [40, -16, 82, 24], 3);
      for (let i = 0; i < 4; i++) m.add('hills', 72 + i * 15, -36 - (i % 3) * 6, { s: .8 + (i % 2) * .25, y: -7, f: i % 2 ? 1 : -1 });
    },
    spawns: [['disciple', 52, 14, 2], ['blood', 48, -8, 2], ['assassin', 60, -4, 2]],
    herbs: [{ x: 55, z: 18 }, { x: 45, z: -7 }, { x: 78, z: 20 }],
    chests: [{ id: 'w3', x: 51, z: 20, loot: { silver: 260, pill: 2 } }, { id: 'w4', x: 79, z: 16.4, loot: { silver: 280, pill: 2 } }],
    camps: [{ id: 'yunya', name: '云崖哨', x: 68, z: 0, foes: [['blood', -3, 2, 3], ['disciple', 4, 0, 2], ['assassin', 0, 3, 2]], chief: ['blood', 'quick', '血衣统领'], loot: { silver: 420, pill: 3 } }],
    guards: [{ id: 'qingfeng', name: '守剑人清风', kind: 'disciple', trait: 'quick', x: 75, z: 19, say: '剑在此处，心不在此处的人，请回。', loot: { silver: 320 } }],
    rests: [{ x: 48.2, z: -11.2, name: '松风石桌' }],
  },
  snow: {
    w: 132, d: 66, ox: 22,
    ridges: [[[[80, 42, 18], [79, 32, 11], [78, 26, 6]], 2.4], [[[96, 2, 14], [88, 2, 9], [84, 2, 6]], 2.2]],
    roads: [[[[32, 16], [42, 18], [52, 16], [64, 18], [77, 14]], 3.2], [[[64, 18], [68, 8], [67, -5], [77, -10]], 3], [[[67, -5], [57, -14], [47, -16], [38, -14]], 2.8], [[[52, 16], [55, 23], [61, 26]], 2.6]],
    clear: [[78, -11, 9], [78, 15, 6.5], [61, 26, 5.6], [46, 26, 3], [56, -20, 3]],
    build(m) {
      camp(m, 78, -11, ROOF.snow); m.add('shrine', 79.6, 11, { s: 1.3 }).add('cottage', 62, 22.4, { tint: ROOF.snow }).add('baskets', 66.6, 25);
      m.scatter(['pine', 'pine', 'pine', 'camphor'], 30, [45, -22, 86, 30], 4.6).scatter(['rock'], 14, [45, -22, 86, 30], 5).scatter(['bush'], 10, [45, -20, 86, 30], 3);
    },
    spawns: [['blood', 44, 17, 3], ['assassin', 64, 16, 3], ['brute', 68, 4, 2], ['archer', 60, -10, 3], ['poison', 50, -15, 2]],
    herbs: [{ x: 57, z: 28 }, { x: 72, z: 22 }, { x: 82, z: -19 }],
    chests: [{ id: 'n3', x: 46, z: 26, loot: { silver: 340, pill: 2 } }, { id: 'n4', x: 56, z: -20, loot: { silver: 360, pill: 3 } }],
    camps: [{ id: 'weisuo', name: '血衣卫所', x: 78, z: -11, foes: [['blood', -3, 2, 3], ['archer', 4, -1, 3], ['assassin', 0, 4, 2]], chief: ['blood', 'frost', '卫所百户'], loot: { silver: 560, pill: 3 } }],
    guards: [{ id: 'xuejian', name: '雪中客燕三', kind: 'blood', trait: 'frost', x: 78, z: 15.4, say: '等的人没来，来的是你。也好。', loot: { silver: 420 } }],
    rests: [{ x: 62.6, z: 25.8, name: '猎户小屋' }],
  },
};
