// 旧图集的前 92 帧仍供同袍、敌人和特殊招式使用。新动作按脚步和出手时刻检索。
export const STRIDE = {
  count: 16, walk: 424, run: 640,
  side: [92, 108], front: [124, 140], back: [156, 172],
  support: [8, 6], rise: [60, 73],
  brake: 250, settle: .105, start: .095, steer: .08,
  sway: [5, 13], bob: [4, 12], height: [41, 51], extend: 1.42,
  lean: [4, 9],
};

// 前五张用起手比例，后九张从判定时刻算到动作结束。首尾接在同一个架势上。
export const CUT = {
  first: 188, count: 14, exit: 244,
  before: [0, .2, .42, .63, .84],
  after: [0, .068, .14, .23, .34, .48, .65, .82, 1],
  release: .125, blur: .089, guide: .16, depth: .44,
  span: [1.42, -1.12, 1.93, 0], edge: { sword: [.72,.91,1], saber: [1,.83,.55] },
  tip: { sword: [0,6/384], saber: [-34/384,14/384] },
  load: -.026, push: .037, drop: [20, 5, 46, 40],
};

// 刀剑从柄向尖量角，零指向上，正面持刀在画面左侧。弓把在正中，向外斜拎。
export const HOLD = {
  side: 252, front: 257, back: 258, bow: 259, count: 11,
  carry: {
    sword: { side: 2.16, front: 4.09, back: 2.2 },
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
