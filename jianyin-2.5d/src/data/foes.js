// 敌人图鉴。sheet 立绘、dye 换衣色、moves 招式表（动作类型在 game/foe.js 里实现）
const M = {
  slash: (dmg = 1, r = 2.4, wind = .55, cd = 1.6) => ({ t: 'slash', dmg, r, wind, cd, range: r * .85 }),
  combo: (dmg = .7, n = 3, r = 2.5, cd = 3) => ({ t: 'combo', dmg, n, r, wind: .5, cd, range: r * .95 }),
  shoot: (dmg = .8, cd = 2.6) => ({ t: 'shoot', dmg, wind: .85, cd, range: 12, min: 3.5 }),
  fan: (n = 5, dmg = .6, cd = 5, el) => ({ t: 'fan', n, dmg, wind: .7, cd, range: 11, el }),
  charge: (dmg = 1.3, len = 8, cd = 5) => ({ t: 'charge', dmg, len, wind: .75, cd, range: len, min: 2.5 }),
  slam: (dmg = 1.6, r = 3.6, cd = 5, wind = .95) => ({ t: 'slam', dmg, r, wind, cd, range: r * .75 }),
  blink: (dmg = 1.1, cd = 5) => ({ t: 'blink', dmg, r: 2.5, wind: .45, cd, range: 11 }),
  rain: (n = 6, dmg = 1, cd = 8, el) => ({ t: 'rain', n, dmg, r: 1.7, wind: .5, cd, range: 14, el }),
  spin: (dmg = .55, cd = 8) => ({ t: 'spin', dmg, r: 2.7, wind: .6, cd, range: 6 }),
  palm: (dmg = 1.7, cd = 6) => ({ t: 'palm', dmg, wind: .8, cd, range: 11, min: 2 }),
  nova: (n = 16, dmg = .8, cd = 8, el) => ({ t: 'nova', n, dmg, wind: .9, cd, range: 9, el }),
  summon: (k, n, cd = 18) => ({ t: 'summon', k, n, wind: .9, cd, range: 20 }),
  heal: (cd = 16) => ({ t: 'heal', wind: 1.4, cd, range: 20 }),
};
export const FOES = {
  thug:     { name: '劫道刀客', sheet: 'thug', wpn: 'saber', hp: 72, atk: 12, spd: 3.3, xp: 9, silver: 6, moves: [M.slash(1, 2.3, .6)] },
  archer:   { name: '林中弓手', sheet: 'scout', wpn: 'bow', hp: 46, atk: 11, spd: 3, xp: 11, silver: 7, keep: 7.5, moves: [M.shoot(), M.slash(.7, 1.9, .5, 3)] },
  blade:    { name: '赤沙刀手', sheet: 'blade', wpn: 'saber', hp: 74, atk: 13, spd: 4, poise: 58, xp: 14, silver: 9, moves: [M.combo(.65, 2), M.charge(1.1, 6, 6)] },
  brute:    { name: '赤沙悍匪', sheet: 'raider', wpn: 'staff', scale: 1.12, hp: 130, atk: 16, spd: 2.7, xp: 24, silver: 16, armor: 1, poise: 70, moves: [M.slam(1.4, 3, 4), M.slash(1.1, 2.7, .75)] },
  assassin: { name: '血衣刺客', sheet: 'blade', dye: [.55, .5, .72, 0], wpn: 'dagger', hp: 58, atk: 16, spd: 4.8, poise: 50, xp: 20, silver: 12, moves: [M.blink(1, 4.5), M.slash(.9, 2.1, .4)] },
  poison:   { name: '五毒门人', sheet: 'youth', dye: [.72, .98, .7, 0], wpn: 'dagger', hp: 68, atk: 13, spd: 3.6, xp: 17, silver: 11, keep: 5, moves: [M.fan(3, .6, 3.2, 'poison'), M.slash(.9, 2)] },
  monk:     { name: '少林俗家弟子', sheet: 'hero', dye: [.95, .7, .3, 1], wpn: 'staff', hp: 152, atk: 23, spd: 3.6, poise: 95, xp: 26, silver: 0, moves: [M.combo(.6, 3, 2.7), M.slam(1.2, 3, 7)], spare: 1 },
  disciple: { name: '武当弟子', sheet: 'hero', dye: [.5, .72, .85, 1], wpn: 'sword', hp: 184, atk: 27, spd: 4.2, poise: 110, xp: 30, silver: 0, block: .3, moves: [M.combo(.55, 3, 2.7), M.charge(1.1, 7, 6)], spare: 1 },
  blood:    { name: '血衣卫', sheet: 'hero', dye: [.72, .16, .16, 1], wpn: 'saber', hp: 220, atk: 31, spd: 4.3, poise: 126, xp: 34, silver: 20, moves: [M.combo(.6, 3), M.charge(1.2, 7, 5), M.fan(5, .5, 8)] },
  // 首领
  ghost:    { name: '鬼手 · 杜三更', title: '听竹林', boss: 1, grit: 'loose', sheet: 'blade', dye: [.7, .75, .95, 0], wpn: 'dagger', scale: 1.06, hp: 420, atk: 25, spd: 4.8, xp: 90, silver: 80, poise: 120, moves: [M.combo(.7, 3, 2.5, 2.2), M.blink(1.1, 4), M.fan(7, .6, 5)], rage: [M.summon('thug', 2, 22), M.nova(14, .6, 7)] },
  duniang:  { name: '毒娘子 · 花想容', title: '五毒门', boss: 1, grit: 'loose', sheet: 'lady', dye: [.86, .62, .95, 0], wpn: null, scale: 1.05, hp: 720, atk: 27, spd: 4, xp: 160, silver: 130, poise: 140, keep: 6, moves: [M.fan(7, .6, 2.6, 'poison'), M.rain(6, .9, 6, 'poison'), M.palm(1.3, 6)], rage: [M.nova(20, .7, 6, 'poison'), M.summon('poison', 2, 20), M.blink(1, 6)] },
  chief:    { name: '赤沙寨主 · 雷震天', title: '断岳刀', boss: 1, grit: 'firm', sheet: 'chief', wpn: 'saber', scale: 1.2, hp: 1090, atk: 40, spd: 3.9, xp: 260, silver: 260, poise: 200, armor: 1, moves: [M.combo(.75, 3, 3, 2.4), M.slam(1.5, 4.2, 5), M.charge(1.3, 10, 5)], rage: [M.spin(.55, 7), M.rain(7, 1, 8, 'burn'), M.summon('blade', 2, 24)] },
  luohan:   { name: '罗汉堂首座 · 圆觉', title: '少室山', boss: 1, grit: 'firm', sheet: 'hero', dye: [.98, .62, .2, 1], wpn: null, scale: 1.16, hp: 1680, atk: 41, spd: 3.9, xp: 340, silver: 0, poise: 290, armor: 1, spare: 1, moves: [M.combo(.6, 4, 2.6, 2.2), M.palm(1.5, 4.5), M.slam(1.4, 4.4, 6)], rage: [M.nova(18, .7, 7), M.rain(8, 1, 8), M.charge(1.4, 9, 5)] },
  xie:      { name: '白衣剑 · 谢孤鸿', title: '问剑武当', boss: 1, grit: 'even', sheet: 'xie', wpn: 'sword', scale: 1.05, hp: 2850, atk: 38, spd: 5, xp: 460, silver: 0, poise: 280, spare: 1, block: .28, moves: [M.combo(.6, 4, 3, 2), M.charge(1.2, 9, 3.6), M.fan(7, .6, 5)], rage: [M.blink(1.1, 3.4), M.rain(9, .9, 7), M.nova(20, .7, 8)] },
  master:   { name: '血衣楼主 · 陆长风', title: '寒山雪岭', boss: 1, grit: 'firm', sheet: 'xie', dye: [.78, .14, .16, 1], wpn: 'sword', scale: 1.12, hp: 3100, atk: 32, spd: 5, xp: 900, silver: 600, poise: 370, armor: 1, moves: [M.combo(.6, 4, 3.1, 1.9), M.charge(1.2, 10, 4.3), M.palm(1.4, 5), M.fan(9, .6, 5, 'chill')], rage: [M.blink(1.1, 4.5), M.rain(10, 1, 6.5, 'burn'), M.nova(24, .7, 6), M.spin(.5, 8), M.heal(26)] },
};
/** 等级成长：气血、攻击倍率 */
export const foeScale = lv => ({ hp: 1 + lv * .2, atk: 1 + lv * .085, xp: 1 + lv * .13 });
/** 仇恨与追击距离：普通小兵视野与追击短，首领与营地保持独立战圈 */
export const AGGRO = { sight: 7, siteSight: 8, bossSight: 9, wake: 5, siteWake: 6.5, lose: 11, bossLose: 14, leash: 15, siteLeash: 20, bossLeash: 24, seen: 2.5, bossSeen: 6 };

/** 竹林之后的双兵配合规则：一绊一重手，间隔不少于 0.6 秒，单次被控不超过一秒 */
export const FOE_PAIR = {
  maps: ['valley', 'fort', 'temple', 'wudang', 'snow'],
  snareKinds: ['archer', 'poison', 'assassin', 'disciple', 'thug'],
  heavyKinds: ['brute', 'blood', 'monk', 'blade', 'disciple'],
  gap: .65,
  snareWind: .52,
  heavyWind: .68,
  snareDur: .85,
  immuneDur: 2.2,
  cooldown: 7,
  snareRange: 7.4,
  heavyRange: 4.4,
  heavyRadius: 3.1,
};
