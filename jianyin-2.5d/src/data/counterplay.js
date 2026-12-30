// 抢攻太多后，须真的接下对手一招。首领的招式和原有预警时间不变。
export const COUNTERPLAY = {
  boss:{chief:8, luohan:5, xie:6, master:5},
  master:1, guard:.68, pressed:.41, poise:.66, range:5.5, distance:.91, heavy:32, breakTime:1.85,
  bladeGuard:.28, closeBow:.35, bowReach:3.5, fullDraw:1.25, repay:1.18, aimed:.96, breakPower:1.55, punish:1.7,
  mobLevel:10, repeat:3, elite:2, mobGuard:.32, pause:1.45, step:.48, reach:4.8,
  opening:2.4, block:.9,
  sandBonus:.025, jump:.16, leisureJump:.4,
};

// 只看战场与难度。首领封住第二次抢攻便准备反击，小兵正面有护劲。
export const LATE = {
  temple: { attack:1.08, front:.90, guard:.43, pressed:.31 },
  wudang:{ attack:1.12, front:.85, guard:.40, pressed:.29 },
  snow:  { attack:1.16, front:.80, guard:.37, pressed:.27 },
};
export const CHALLENGE_HITS=2;
export const COUNTER_TAKE=.18;
export const RIPOSTE=1.12;

// 武当主战。每次化解敌招，只能用下一次主动命中削去一层剑罡。
export const SWORD_WARD={
  layers:[3,4], take:.24, returnHit:.55, breather:.055, broken:6, rush:['charge','blink'],
};
