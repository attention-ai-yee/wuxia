// 各图的鸟虫。flocks 是地上的鸟群，over 是高处飞过的，bugs 是花边水边的小虫。全场最多 25 只。
export const WILD = {
  town: { flocks: [['sparrow', 6], ['sparrow', 5]], bugs: [['dragonfly', 3]] },
  grove: { flocks: [['sparrow', 5], ['sparrow', 4]], over: ['crane', 2], bugs: [['dragonfly', 3]] },
  valley: { flocks: [['sparrow', 5]], bugs: [['butterfly', 6], ['dragonfly', 3]] },
  fort: { flocks: [['crow', 4], ['crow', 3]] },
  temple: { flocks: [['sparrow', 6], ['sparrow', 5]] },
  wudang: { over: ['crane', 2] },
  snow: { over: ['goose', 5] },
};

// size 是图格宽度，鸟身约占图格八成半。speed 米每秒，flap 每秒扇翅几回。
export const BIRD = {
  sparrow: { size: .5, speed: 6.4, climb: 3.3, flap: 9, hop: .34, spread: 1.5 },
  crow: { size: .9, speed: 5.4, climb: 2.5, flap: 4.2, hop: .42, spread: 2.1 },
};

// near 是人走近多远惊飞，npc 是镇上的路人，fight 是交手的动静。
export const SCARE = { near: 3, npc: 1.5, fight: 8, spread: .32, turn: .7 };
// 落脚点离主角 min 到 max 米，离敌人和路人也要够远。飞走后隔 wait 秒换一处再来。
export const FLOCK = { min: 5.5, max: 10.5, foe: 5, tries: 12, wait: [9, 20], retry: .8, lost: 25, from: 19, high: 7, gone: 11 };

export const OVER = {
  crane: { size: 2, speed: 4.3, flap: .85, high: 7.2, glide: .45 },
  goose: { size: 1.5, speed: 5.2, flap: 1.6, high: 7.4, glide: .12 },
  first: [3, 9], wait: [32, 65], edge: 21,
};

export const BUG = {
  butterfly: { size: .3, flap: 5, low: .45, high: 1.25, roam: 1.9, speed: .9 },
  dragonfly: { size: .4, flap: 13, low: .45, high: .95, roam: 3.2, speed: 4.5 },
  range: 12, lost: 17, shy: 1.6, tries: 6, retry: 1.3,
  tints: [[1, .97, .9, 0], [1, .84, .5, 0], [.8, .88, 1, 0]],
};
