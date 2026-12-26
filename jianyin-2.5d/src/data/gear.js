/** 护具。每件由「部位 + 档次」定名和基础数值，品质决定倍率和附带词条的条数 */
export const SLOTS = { head: '头巾', body: '衣甲', wrist: '护腕', boots: '鞋履' };

/** 品质：名字、数值倍率、词条数 */
export const QUALITY = [
  { name: '凡品', mul: 1, lines: 0 },
  { name: '良品', mul: 1.1, lines: 1 },
  { name: '精品', mul: 1.18, lines: 2 },
  { name: '珍品', mul: 1.27, lines: 3 },
  { name: '绝品', mul: 1.38, lines: 3 },
];

/** 五档，后四档各成一套。two、four 是穿齐两件、四件的效果；dye 是衣甲穿上后的衣色（偏向旧布与矿物色） */
export const TIERS = [
  { name: '布衣', lv: 1, dye: [.50, .52, .50, .80] },
  { name: '威远', lv: 4, dye: [.56, .63, .69, .82], two: ['气血 +8%', { hpMul: .08 }], four: ['减伤 +4%', { def: .04 }] },
  { name: '赤沙', lv: 7, dye: [.78, .54, .42, .82], two: ['攻击 +8%', { atkMul: .08 }], four: ['命中吸血 2%', { leech: .02 }] },
  { name: '云台', lv: 11, dye: [.47, .58, .50, .86], two: ['内力回复 +15%', { regenMul: .15 }], four: ['武学冷却缩短 8%', { cdr: .08 }] },
  { name: '寒山', lv: 16, dye: [.63, .68, .77, .85], two: ['会心 +6%', { crit: .06 }], four: ['所有伤害 +10%', { dmg: .1 }] },
];

export const GEAR = {
  head: [
    { name: '青布头巾', icon: 'gear_head1', hp: 14 }, { name: '镖师斗笠', icon: 'gear_head2', hp: 24, speed: .01 }, { name: '赤铜抹额', icon: 'gear_head3', hp: 36, def: .01 },
    { name: '云纹束冠', icon: 'gear_head4', hp: 48, qi: 20 }, { name: '寒玉冠', icon: 'gear_head5', hp: 66, crit: .03 },
  ],
  body: [
    { name: '粗布短褐', icon: 'gear_body1', hp: 22 }, { name: '镖师劲装', icon: 'gear_body2', hp: 42, def: .015 }, { name: '赤沙皮甲', icon: 'gear_body3', hp: 66, def: .03 },
    { name: '云台道袍', icon: 'gear_body4', hp: 90, def: .035, qi: 20 }, { name: '天蚕软甲', icon: 'gear_body5', hp: 124, def: .055 },
  ],
  wrist: [
    { name: '缠布护腕', icon: 'gear_wrist1', atk: 1.5 }, { name: '牛皮护腕', icon: 'gear_wrist2', atk: 3.5 }, { name: '铁鳞护腕', icon: 'gear_wrist3', atk: 6, crit: .01 },
    { name: '流云护腕', icon: 'gear_wrist4', atk: 9, crit: .015 }, { name: '玄冰护腕', icon: 'gear_wrist5', atk: 13, crit: .025 },
  ],
  boots: [
    { name: '麻履', icon: 'gear_boot1', speed: .01 }, { name: '轻底快靴', icon: 'gear_boot2', speed: .025 }, { name: '踏沙靴', icon: 'gear_boot3', speed: .03, hp: 18 },
    { name: '云纹履', icon: 'gear_boot4', speed: .045, dash: .08 }, { name: '踏雪靴', icon: 'gear_boot5', speed: .06, dash: .12 },
  ],
};

/** 词条：显示名、是否按百分比、第一档的 [最低, 最高]、每高一档加几成 */
export const LINES = {
  hp: ['气血', 0, [6, 12], .8], qi: ['内力', 0, [4, 9], .5], atk: ['攻击', 0, [.8, 1.8], .8], crit: ['会心', 1, [.006, .014], .3],
  def: ['减伤', 1, [.004, .009], .3], regenMul: ['内力回复', 1, [.02, .05], .25], cdr: ['冷却缩短', 1, [.008, .018], .2], leech: ['吸血', 1, [.003, .006], .15],
};
export const STAT_NAME = { ...Object.fromEntries(Object.entries(LINES).map(([k, v]) => [k, [v[0], v[1]]])), speed: ['身法', 1], dash: ['闪避回复', 1] };

/** 各来源出哪种品质的机会 */
export const LOOT = {
  foe: { chance: .06, odds: [.58, .31, .09, .02, 0] },
  elite: { chance: .6, odds: [0, .45, .39, .13, .03] },
  boss: { chance: 1, odds: [0, 0, .6, .31, .09] },
  chest: { chance: 1, odds: [0, .4, .44, .14, .02] },
};
/** 每张图出第几档（从 0 数） */
export const MAP_TIER = { town: 0, grove: 0, valley: 1, fort: 2, temple: 3, wudang: 3, snow: 4 };
/** bag 最多带几件；forge 护具每锻一次加几成；weapon 兵器每锻一次加几成、再加几点；cap 减伤与冷却的上限；up 出高一档的机会 */
export const GEAR_RULE = { bag: 40, forge: .05, weapon: [.06, .75], max: 9, up: .15, cap: { def: .45, cdr: .35 } };
/** 要到几重，才掉得出这一品质。低了就降到够得着的那一等 */
export const FINE = [1, 1, 4, 9, 14];
