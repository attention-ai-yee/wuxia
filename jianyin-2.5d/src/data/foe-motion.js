// 敌人的步子以实走距离计。步幅按原画脚底量取，纵向把同一段距离投到地面。
export const PURSUIT = {
  steps: 16, walk: 368, run: 560, support: [8,6], depth: [51,70],
  entry: .085, brake: .11, shift: .072, lean: [5,9],
  peace: { saber: 2.13, sword: 2.06, dagger: 2.35, bow: .42, staff: .33 },
  rest: { saber: 1.66, sword: 1.42, dagger: 1.86, bow: .55, staff: .48 },
  sway: { saber: .14, sword: .13, dagger: .19, bow: .17, staff: .13 },
};

// 起势六格，交锋一格，跟势七格。交锋时间取实际动作，曲线只管两侧的疏密。
export const BOUT = {
  before: [0,.18,.4,.63,.84,.95], after: [0,.07,.15,.25,.4,.6,.8,1],
  load: -.03, push: .042, release: .105,
  swings: {
    saber: ['sweep','rise','cleave'], sword: ['pierce','rise','sweep','cleave'],
    dagger: ['stab','flick','stab'], staff: ['pole','rise','smash'],
    bow: ['shove'], fist: ['pierce','sweep','rise','pierce'],
  },
  // 共用沈行舟母版的弟子、圆觉沿用同样的腿法，腕法随手中的兵器变化。
  shared: { sweep: 0, rise: 1, cleave: 2, pierce: 3, pole: 0, smash: 2, cast: 1, palm: 3, invoke: 2 },
  strikes: { sweep: 0, rise: 1, cleave: 2, pierce: 3, flick: 1, stab: 3, smash: 2, pole: 0 },
  // 余势只覆盖当前招式的恢复，任何下一招、受击或走位都能直接接管。
  recovery: { shoot: .35, fan: .45, nova: .45, palm: .5, snare: .4, summon: .4,
    charge: .4, slam: .6, blink: .85, rain: .85, spin: .2 },
  charge: .3, windBack: .185, pulse: .22, swing: .07,
  spin: .2, spinBack: .085,
  ink: { sword: [.93,.74,.53], saber: [1,.55,.3], dagger: [.93,.72,.65], staff: [.94,.69,.44] },
  edge: { dagger: [0,6/256], staff: [0,6/512] },
  bowPull: [0,.04,.13,.21,.27,.29],
};
