// 战斗秒。只记最后一次进攻或闪避，格挡独立保留一次按下。
export const INPUT = {
  // 从末击出手算起，只管下一轮普攻。格挡、闪避和走位沿用原时机。
  normalRest: { fist: .9, sword: 1, saber: 1, bow: .85 },
  attack: .28, skill: .3, dodge: .25, guard: .145, ready: .12,
  dashDuration: .22, dashStart: 27, dashEnd: 8,
  slice: 1 / 120, start: 21, steer: 30, reverse: 58, stop: 35, idle: .3, run: 3.6,
};

// 衣摆横移占立绘宽度的比例。纵向只跟左右脚交替，不向一边拖。
export const HEM = { walk: .01, run: .016, trail: .032, flutter: .013 };
