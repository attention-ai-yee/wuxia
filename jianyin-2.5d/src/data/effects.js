// 判定和预警共用外沿。宽度按主角圆心进入的范围计算。
export const REACH = {
  slash: 1.05, blink: 1.1, meleePad: .35, slamPad: .3, snarePad: .35, rainPad: .2,
  charge: 1.35, fanStep: .17, follow: .42, blinkWind: .42,
};

export const REACTION = {
  light: { force: .046, time: .19, size: 1.4 },
  heavy: { force: .088, time: .29, size: 2.3 },
  block: { force: .024, time: .15, size: 1.35 },
  break: { force: .105, time: .34, size: 2.7 },
  touch: .16, hard: 1.4, strongHit: .15, armour: .38, minFlash: .32,
  ink: [.105, .085, .075], steel: [.66, .92, 1], flesh: [1, .54, .28],
  parry: [1, .84, .42], ward: [.66, .85, .96],
};

export const FALL = {
  // 倒地长短随最后一击和体型变化。放慢镜头时也走战斗时钟。
  light: { hold: .085, land: .4, rebound: .085, speed: 4.8, rise: .045 },
  heavy: { hold: .06, land: .44, rebound: .135, speed: 7.1, rise: .25 },
  boss:  { hold: .13, land: .56, rebound: .12, speed: 3.6, rise: .055 },
  spare: { hold: .14, land: .52, rebound: .045, speed: 2.5, rise: 0 },
  settle: .16, fade: 1, end: 1.8, side: .84, dust: 7, ash: 8,
  weapon: { slide: .68, drift: .38, lift: .28, bounce: .09, fade: .72 },
  earth: [.72, .57, .4], snow: [.78, .86, .92], ink: [.17, .145, .12],
};

export const TECHNIQUE = {
  sword: [.48, .86, 1], saber: [1, .44, .23], fist: [1, .77, .35],
  dart: [.62, .9, .64], blade: [.78, .88, .9],
  cue: [1, .64, .32], danger: [.98, .165, .08],
  warningDepth: .48, nextWind: .22, path: .052, trail: .16, budget: 480,
};

// 收势只动笔墨。暗色勾边用于雪地，亮色留给火星、霜棱的受光面。
export const FINISH = {
  chill:  { color: [.34, .78, .97], edge: [.78, .96, 1], count: 10 },
  burn:   { color: [.92, .25, .042], edge: [1, .72, .24], count: 11 },
  poison: { color: [.24, .48, .15], edge: [.76, .95, .38], count: 7 },
  steel:  { color: [.76, .85, .94], edge: [1, .89, .6], count: 7 },
  palm:   { color: [.38, .27, .16], edge: [.84, .61, .35], count: 6 },
  ring: .29, trace: .48, quiet: .55, extra: 3,
};

export const BELL = {
  center: 1.58, w: 3.62, h: 3.89, ring: .38, wide: 1.08, alpha: .86, dim: .57,
};

export const BEARING = {
  width: 3.11, strong: 3.43, light: .27, heavy: .38, block: .19,
  hit: [1, .27, .11], broken: [1, .47, .1], dim: .64, near: .12,
};

// 每秒发出的火星、雾气和尘土。暂停不添新粒子。
export const WEATHER = { rate: 60, limit: .05, snow: 2, leaf: .16, dust: .12, fog: .1, grove: .035 };
export const EMIT = { rage: 12, fury: 18, fire: 4.8, mist: 42, cart: 18 };
