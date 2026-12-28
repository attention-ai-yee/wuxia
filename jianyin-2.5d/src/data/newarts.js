// 后添的五门武学，各管一种应对。伤害不比旧招高，值钱在用得是时候。数值只改这里
export const NEW_ARTS = {
  /** 斗转星移：hold 架势几息，first 头一下还几倍攻击，next 同一架势里后面几下，speed 飞矢折返加快 */
  turn: { hold: .75, first: 1.5, next: .6, speed: 1.3, poise: 40, school: { hold: 1, mul: 1.6 }, drain: 10 },
  /** 七伤拳：self 自损当前气血几成，thrifty 易筋护脉后；rage 气血越低越重，最多再加几成 */
  seven: { self: .09, thrifty: .045, rage: .4, gap: .09, poise: 26, leech: .14 },
  /** 铁蒺藜：max 同时几处，far 最远撒到几步，trip 冲锋踩中再削的韧 */
  thorn: { r: 1.7, life: 7, every: .8, max: 2, ahead: 3, far: 6, slow: .9, trip: 40, chill: 3 },
  /** 狮子吼：stun 小兵晕几息，poise 断首领起手削的韧，weak 没赶上起手时只剩几成力 */
  roar: { r: 5, stun: .8, poise: 45, weak: .35, loud: 1.25, qi: 12, sunder: 5 },
  /** 化骨绵掌：life 几息后发作，share 期间伤害记几成，cap 最多记几倍攻击，base 不接招也有的底数 */
  palm: { life: 3.2, share: .3, cap: 3.2, base: .5, chill: 3, mend: .06 },
};
