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
  hard: 1.4, strongHit: .15, armour: .38, minFlash: .32,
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
