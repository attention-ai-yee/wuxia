// 全局规范：人物、武学、敌招、场景都从这里取值，tests/ 里的检查也按这里的数判定。说明见 docs/规范.md
/** 立绘单元 640×512，脚底线 y=500，腰线中点在 x=320（素材缩放前的像素） */
export const BODY_RULE = { height: [430, 492], sole: [492, 507], walkSole: [486, 508], waist: 6, frames: { villager: ['walk'], fighter: ['walk', 'run', 'wind', 'strike', 'hurt'] } };
/** 步频上限（每秒几个完整步态）。速度再快就放大步幅，腿不会抡成风车 */
export const GAIT = { walk: 2.1, run: 2.6 };
/** 武学分量。wind 起手时长范围；cue 聚气光团；star 出手闪光；ring 脚下气环；shake 震屏 */
export const TIER = {
  light: { wind: [.05, .16], cue: .9, star: 1.2, ring: 0, shake: .14 },
  mid:   { wind: [.16, .25], cue: 1.5, star: 1.9, ring: 2.6, shake: .42 },
  heavy: { wind: [.25, .45], cue: 2.1, star: 2.6, ring: 4, shake: .85 },
  move:  { wind: [0, .1], cue: 0, star: 0, ring: 2.2, shake: 0 },
};
/** 敌招：起手至少这么久，出手前 flash 秒兵器闪光提示，收招至少 recover */
export const FOE_RULE = { wind: .36, flash: .17, recover: .18 };
/** 打斗节奏。hp 气血倍率；stagger 破绽秒数；steady 破绽之后站稳几秒，期间削韧只剩 firm 成；[下限, 上限] 供自动对战检查：
 *  模拟玩家（三成秒反应、一半闪得开）打一场的用时，以及敌人受制不能动的时间占比上限 */
export const PACE = {
  /** 越往后的地图，默认主角护具越好，敌人每一重多加几成气血和伤害 */
  gear: { hp: .024, atk: .022 },
  /** hp、atk 倍率；rest 收招后歇多久；flinch 连着能被轻招打断几次；grow 首领每高出本图一重再加几成气血、伤害，免得练高了首领就成了靶子 */
  foe: { hp: 2.5, atk: 2, rest: .6, flinch: 1, stagger: 1.6, steady: 3, firm: .5 },
  boss: { hp: 4.4, atk: 2, grow: { hp: .03, atk: .02 }, stagger: 2, steady: 9, firm: .2, parry: 48 },
  /** 首领的下盘：take 吃进几成削韧，hold 破绽留几成时间，yield 弹反能不能打断他正在出的招 */
  grit: {
    loose: { take: 1, hold: 1, yield: true, note: '下盘虚浮，弹反能断他的招，容易打出破绽。' },
    even: { take: .72, hold: .8, yield: true, note: '身法稳当，要连着打中才露破绽。' },
    firm: { take: .62, hold: .8, yield: false, note: '下盘极稳，弹反断不了他的招，破绽难得，露出来就别放过。' },
  },
  /** 主角到这几重时，同时出手的敌人各多一个 */
  crowd: [2, 5, 9],
  duel: { mid: [14, 60], last: [38, 75], held: .3, lose: .4 },
};
/** 弹反。rest 弹空后隔几秒才能再弹；hit 弹中后只隔这么久，接得住连招；rash 没缓过来就又按，至少再等这么久，所以连按弹不出来 */
export const PARRY = { rest: .9, hit: .25, rash: .5 };
/** 闪避。inv 免伤秒数，比位移短，早按晚按都会挨打；learn 主线走到第几步多闪一次，最多两次 */
export const DODGE = {
  inv: .2,
  learn: [
    { main: 9, name: '踏水步', from: '段公子传你踏水步' },
  ],
};
/** 三档难度：hurt 主角受伤，dealt 主角造成的伤害，pace 敌人出手的快慢。改了立刻生效 */
export const MODE = [
  { name: '闲游', hurt: .55, dealt: 1.25, pace: .75, note: '敌人出手慢，伤害减半，适合看剧情' },
  { name: '侠客', hurt: 1, dealt: 1, pace: 1, note: '要会闪避，记得备药' },
  { name: '宗师', hurt: 1.45, dealt: .85, pace: 1.35, note: '敌人更耐打、更凶，出手更密' },
];
/** 人物与身边地面的明度差下限（0 到 1），低于它就看不清人 */
export const SCENE_RULE = { contrast: .06 };
/** 建筑道具与人的比例。man 是主角在画面上的身高；part 是图里可量的部位占整图高度的比例；range 是该部位该有几个人高 */
export const PROP_RULE = {
  man: 1.79, door: [1.1, 1.8], counter: [.4, .62], fence: [.45, .9],
  part: {
    tavern: ['door', .285], manor: ['door', .311], herbshop: ['door', .288], cottage: ['door', .407], escort: ['door', .414], fortgate: ['door', .449], winestreet: ['door', .325], archway: ['gate', .77], clothshop: ['door', .368], smithy: ['door', .4],
    apothecary: ['counter', .185], stall: ['counter', .45], teastall: ['counter', .28], table: ['counter', .57], well: ['counter', .36], millstone: ['counter', .58], shrine: ['counter', .48], fence: ['fence', .95], rail: ['fence', .95], quay: ['fence', .95], drying_rack: ['fence', .78],
  },
  gate: [1.8, 3], level: .3,
};

/** 弓。shots 三箭一轮 [倍率, 时长, 拉弦, 击退]；near 以内算贴身，伤害乘 tight；walk 拉弓时的脚步 */
export const BOW = { shots: [[.62, .44, .17, 1.4], [.62, .44, .17, 1.4], [1.15, .62, .3, 5]], reset: 1, range: 12.5, speed: 26, near: 2.3, tight: .5, walk: .6 };
