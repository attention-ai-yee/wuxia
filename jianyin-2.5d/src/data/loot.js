// 前景色与行囊的 .q0 至 .q4 一致。亮边只用作地面反光，淡墨的底色上仍用原色写字。
export const SHINE = [
  { ink: '#5c4c3a', edge: '#e2d2b7', height: 0 },
  { ink: '#33692f', edge: '#afe7a1', height: 0 },
  { ink: '#235c94', edge: '#9ddcff', height: 64 },
  { ink: '#7b3a9c', edge: '#e2a6ff', height: 106, sound: 'chime' },
  { ink: '#b4530f', edge: '#ffce6b', height: 165, sound: 'jadeChime' },
];

// 兵器和玉佩没有随机词条。只给落地时的色与声音定档，不改招式、属性和掉率。
export const TREASURE = {
  jade_wind: 1, jade_heart: 2, jade_blood: 2, jade_mind: 2, jade_cloud: 3, jade_frost: 3, sand: 3,
};

export const LOOT_RULE = {
  rings: [1.65, 2.6, 3.8, 5.2, 7], spokes: 16, gap: 1.55, depth: .58,
  nearRows: .67, padding: 5, favor: 3.8,
  tolerance: .045, clear: .18, clearFromPlayer: 1.12, fly: .42, linger: .5, arc: 1.5,
  fine: 2, rare: 3, best: 4, slow: .36, vicinity: 16, card: 4.6, stacked: 2.75,
  sparkle: 1.35, bloom: .32, bounce: .18, lift: .95, fade: .12, motes: [0, 0, 3, 7, 12],
  font: 15, icon: 33, panel: 322, cardHeight: 111, cardReach: 102, nameReach: 112,
};
