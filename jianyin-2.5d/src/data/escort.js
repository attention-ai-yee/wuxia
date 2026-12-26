// 押镖：镖的种类、两条路、路上的事。敌人用听竹林的等级
/** pay 赏银倍数；foes 每拨多几个人；fast 车速倍数；time 限时（秒）；need 押过几趟才接得到 */
export const CARGO = {
  plain: { name: '药材', tag: '平镖', say: '药材不值钱，等着用药的人值钱。', pay: 1, foes: 0, fast: 1, need: 0 },
  swift: { name: '急药', tag: '急镖', say: '赤沙寨外有人等这副药，误了时辰就不收了。', pay: 1.45, foes: 0, fast: 1.25, time: 170, need: 1 },
  heavy: { name: '红货', tag: '重镖', say: '箱子里是什么别问。盯上它的人，比你想的多。', pay: 1.9, foes: 2, fast: .92, need: 3 },
};
/** 过了溪前的岔口分两条路。stops 从岔口算起走出多少米碰上一件事：ambush 伏兵，event 从 EVENTS 里抽 */
export const ROADS = {
  main: { name: '走大路', note: '近，伏兵多', pay: 1, pts: [[-12, 4], [-5, -.2], [3, -.4], [13, -.4], [18, 1.4], [23, 7], [30, 9], [36, 5], [40, -1], [46, -1.6]], stops: [[10, 'ambush'], [27, 'event'], [48, 'ambush']] },
  south: { name: '绕南坡竹径', note: '远，路难走，赏银多三成', pay: 1.3, pts: [[-14, 6], [-11, 12], [-10, 19], [-9, 27], [-12, 36], [-10, 46], [-3, 49.6], [6, 50.6], [15, 50.6], [26, 50], [21, 40], [22, 30], [24, 21], [24.6, 14], [26, 8.4], [30, 9], [36, 5], [40, -1], [46, -1.6]], stops: [[16, 'event'], [44, 'ambush'], [88, 'event'], [124, 'ambush']] },
};
export const EVENTS = ['toll', 'axle', 'bolt'];
/** pace 车速；near 主角离车多近才走；stride 马走一整步多远；lead 马在车前多远 */
export const ESCORT = {
  pace: 2.05, near: 8, stride: 1.02, frames: 8, horse: [2.7, 2.36], lead: 2.35, cart: [2.6, 2.03],
  hp: { base: 320, lv: 44 }, start: [-48, 2.4], lane: [[-43, 3], [-34, 1.4], [-27, 4], [-19, 7], [-14.6, 5.6]], first: 13,
  waves: { base: 3, grow: 1, kinds: ['thug', 'archer', 'blade', 'brute', 'assassin'] },
  axle: { fix: 6, reach: 2.6, every: 7, foes: 2 },
  bolt: { run: 13, speed: 5.4, hurt: 16, reach: 2.4 },
  toll: { base: 50, lv: 9, foes: 4 },
  guard: { reach: 8, hit: 1.5, every: 1.5, mul: .55, speed: 4.4 },
  pay: { base: 120, lv: 22, xp: 60, xpLv: 18 },
};
/** 沈镖头那里能接的镖 */
export const cargoList = s => Object.entries(CARGO).filter(([, c]) => (s.escorts || 0) >= c.need);
