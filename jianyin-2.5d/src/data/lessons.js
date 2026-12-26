export const LESSONS = {
  borrow:['借力','弹反之后，下一门武学不耗内力。','taijixin'],
  frost:['碎玉','冻住敌人时迸出冰片，伤及周围。','jiuyin'],
  return:['回澜','气血低于三成时，出招冷却消退得更快。','beiming'],
  spark:['星火','带火的敌人倒下，会点燃身边同伴。','zixia'],
  snow:['飞霜','闪避起步时，身边敌人积两重寒。','jiuyin'],
  feather:['鹤步','弹反成功，轻功次数回满。','taijixin'],
  lion:['狮吼','打出破绽时积攒怒气。','yijin'],
  spring:['泉涌','击败对手，收回一股内力。','beiming'],
  recover:['续脉','击败对手，削去剩余最长的武学冷却。','chunyang'],
  remedy:['引药','用药时一并恢复内力。','chunyang'],
  opening:['开门','每阵起手，回气并补足轻功。','yijin'],
  last:['背水','每阵可留一线生机，免一次致命伤。','yijin'],
  storm:['雷动','放出绝技，六格武学立即可用。','zixia'],
  edge:['藏锋','普攻连招收尾时，击中的敌人护体暂破。','taijixin'],
  cleanse:['沐风','贴身闪过一击，消去寒、毒、火。','beiming'],
};

export const ARENA = {
  cycle:5, choices:3, affinity:.6, critHealth:.30, cooldownBonus:1, openingQi:35, breakRage:22, lastInv:1.8,
  healQi:25, killQi:18, trim:4, sunder:4, chill:2, range:3.8, ice:.62,
  minWave:12, growth:1.2, bossGrow:{ hp:.1, atk:.02 }, wavePause:2.2, firstPause:1.5, maxFoes:9,
  waveSilver:20, silverGain:12, waveXp:30, xpGain:22, milestones:2, heal:.30,
  bossOrder:['ghost','duniang','chief','luohan','xie','master'],
  kinds:['disciple','blood','monk','assassin','poison','brute','archer'],
  bonus: { hp:1.45, atk:1.20, rank:4 },
};
