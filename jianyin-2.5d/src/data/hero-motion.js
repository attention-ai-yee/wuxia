// 旧图集的前 92 帧仍供同袍、敌人和特殊招式使用。新动作按脚步和出手时刻检索。
export const DETAIL = {
  side:4096, still:352, moving:192, parts:4,
  contact:{width:.215, depth:.165, dark:.83, lift:12},
  stop:{duration:.13, side:2.75, depth:4},
  palm:.079,
  length:[396,552], drop:96, bob:[4.7,10.7],
  trail:[3,13],
  beat:[1.32,1.20],
  turnIn:.45, turnOut:.33,
  transfer:{height:164, duration:.045, relax:.062, parts:3},
};
// 制帧时用。角度从伸直开始量，落地、缓冲、承重、蹬离和摆腿各有自己的角度。
export const FOOTWORK = {
  thigh:110, shin:103,
  keys:[
    { land:5, cushion:11, tall:3, push:9, fold:31, lift:8, heel:5, toe:8 },
    { land:7, cushion:15, tall:4, push:12, fold:44, lift:17, heel:8, toe:12 },
  ],
};
export const STRIDE = {
  count: 16, walk: 392, run: 602,
  side: [92, 108], front: [124, 140], back: [156, 172],
  support: [8, 6], rise: [60, 79], depthCycle: [354, 522],
  brake: 250, settle: .105, start: .095, steer: .08,
  sway: [4.5, 10.8], bob: [4, 10.8], height: [48, 71], extend: 1.42,
  lean: [4, 9],
};

// 前五张用起手比例，后九张从判定时刻算到动作结束。首尾接在同一个架势上。
export const CUT = {
  first: 188, count: 14, exit: 244,
  before: [0, .13, .31, .53, .77],
  after: [0, .08, .17, .28, .41, .56, .71, .86, 1],
  release: .125, blur: .067, guide: .13, depth: .44,
  span: [.99, -.94, 1.24, 0], edge: { sword: [.72,.91,1], saber: [1,.83,.55] },
  tip: { sword: [0,6/384], saber: [-34/384,14/384] },
  load: -.013, push: .025, drop: [11, 3, 21, 18],
};

// 刀剑从柄向尖量角，零指向上，正面持刀在画面左侧。弓把在正中，向外斜拎。
export const HOLD = {
  side: 252, front: 257, back: 258, bow: 259, count: 11,
  carry: {
    sword: { side: 1.92, front: 4.34, back: 1.96 },
    saber: { side: 2.21, front: 4.03, back: 2.26 },
    bow: { side: .87, front: .84, back: .73 },
  },
  sway: { side: .16, front: .14, back: .12 },
  raise: [2.19, 1.99, 1.73, 1.43, 1.15],
  aim: [.86, .75, .61, .46, .28, .17, .11, .08, .23, .46, .73],
  // 旧拳脚帧上的另一只手，以腰线和足底为原点。
  off: [[-66,237],[-69,234],[-69,230],[-50,242],[-47,242],[-50,242]],
  breathe: .036, lower: .24, layer: .06, clearance: .085,
  string: { offset: .272, draw: .29, span: .82, fade: .105 },
};

// 正背面投影比侧面窄。侧面用放松的持剑帧，以小臂为准，步行给膝盖让出一点空间。
export const LOW_SWORD = {
  frame: HOLD.side + 1,
  angle: { side: 2.73, front: 3.72, back: 2.56 },
  lift: { side: [.18,.48], depth: [.025,.12] },
  swing: .08, follow: .38, maxTurn: .16,
  projection: { side: .68, front: .795, back: .795 },
  walk: .68, run: .82, depthWalk:.735,
  // 出鞘、过肩、送肘、沉腕。过肩后每个角度对应一帧小臂的方向。
  drawAngles: [3.23, 2.40, 2.04, 2.01, 2.28, 2.55, 2.73],
};

// 剑柄相对腰带的横、纵偏移。侧身时剑鞘沿脊背，正背面从右肩斜向左胯。
export const TRAIL = {
  stride: 270, side: 366, front: 367, back: 368, draw: 369, count: 5,
  mount: { away: [61,105], toward: [-70,105], side: [-51,110], front: [-82,104], back: [82,104] },
  angle: { away:-2.66, toward:2.62, side: -3.05, front: 2.54, back: -2.54 },
  projection: { away:.89, toward:.89, side: .86, front: .94, back: .94 },
  sway:.018, width:.78, wind:.78, reach:.53, drawTime:.28, returnTime:.42, watch:9, linger:1.3,
  minimum:.54, guardGap:.038, shadow:.25,
  dust: { life:.18, width:.48, depth:.28, opacity:.14 },
};
