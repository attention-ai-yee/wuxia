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
  foe: { hp: 2.5, atk: 2.4, rest: .55, flinch: 1, stagger: 1.6, steady: 3, firm: .5 },
  boss: { hp: 4.9, atk: 2, grow: { hp: .022, atk: .012 }, stagger: 2, steady: 9, firm: .2, parry: 48 },
  /** 首领的下盘：take 吃进几成削韧，hold 破绽留几成时间，yield 弹反能不能打断他正在出的招 */
  grit: {
    loose: { take: 1, hold: 1, yield: true, note: '下盘虚浮，弹反能断他的招，容易打出破绽。' },
    even: { take: .72, hold: .8, yield: true, note: '身法稳当，要连着打中才露破绽。' },
    firm: { take: .62, hold: .8, yield: false, note: '下盘极稳，弹反断不了他的招，破绽难得，露出来就别放过。' },
  },
  /** 主角到这几重时，同时出手的敌人各多一个 */
  crowd: [2, 5, 9],
  // 云台和雪岭分别统计，留够观察余量，不能把到点未分胜负算成过关。
  duel: { mid: [14, 70], xie: [120, 150], xieTimeout: 270, last: [165, 210], lastTimeout: 360, held: .3, lose: .4 },
};
export const duelTimeout = kind => kind==='master' ? PACE.duel.lastTimeout :
  kind==='xie' ? PACE.duel.xieTimeout : 150;
// 前两战留给玩家熟悉招式。从赤沙寨起，连续削去三成气血就要提防反扑。
export const PRESSURE = {
  loss: .3, max: 3, seconds: 8,
  power: { chief: .12, luohan: .18, xie: .22, master: .24 },
  guard: .07,
  // 后两战连续打掉六成气血仍未破势，近身抢攻就得先收手再疗伤。
  pursuit: { loss: .6, guard: .11, power: { xie: .4, master: .45 }, reach: 4.5, rest: 1.2 },
};
/** 弹反。rest 弹空后隔几秒才能再弹；hit 弹中后只隔这么久，接得住连招；rash 没缓过来就又按，至少再等这么久，所以连按弹不出来 */
export const PARRY = { rest: .9, hit: .25, rash: .5 };
/** 闪避。inv 免伤秒数，比位移短，早按晚按都会挨打；learn 主线走到第几步多闪一次，最多两次 */
export const DODGE = {
  inv: .2,
  learn: [
    { main: 12, name: '踏水步', from: '圆觉首座传你踏水步' },
  ],
};
/** 瞄准与朝向：hold 收招后保持朝向的秒数；meleePad 近战选人比攻击半径多出的余量；comboStick 连段保持同一目标的距离宽容；prefer 多目标时优先鼠标方向的半角；rangedSpread 远程轻微对准的半角；pointSnap 落点武学吸附半径 */
export const AIM = {
  hold: .3,
  meleePad: .75,
  comboStick: .55,
  prefer: .95,
  rangedSpread: .42,
  pointSnap: 2.2,
  rangedRange: 13,
  autoRange: 14,
  guardRange: 8,
};
/** 三档难度：hurt 主角受伤，dealt 主角造成的伤害，pace 敌人出手的快慢。改了立刻生效 */
export const MODE = [
  { name: '闲游', hurt: .48, dealt: 1.25, pace: .75, note: '敌人出手慢，伤害减半，适合看剧情' },
  { name: '侠客', hurt: 1, dealt: 1, pace: 1, note: '要会闪避，记得备药' },
  { name: '宗师', hurt: 1.45, dealt: .85, pace: 1.35, note: '敌人更耐打、更凶，出手更密' },
];
/** 人物与身边地面的明度差下限（0 到 1），低于它就看不清人 */
export const SCENE_RULE = { contrast: .06 };
/** 人物融入场景的上下限：hi 亮部与周围景物亮部之差，peak 非雪地亮部上限，color 与周围景物的平均色差上下限，chroma 五档衣色与环境的色偏上限，shade 进阴影后亮部至少降多少，flash 发招闪白至少提亮多少 */
export const BLEND_RULE = {
  hi: [-.5, .1],
  peak: .86,
  snowPeak: .9,
  color: [.06, .68],
  chroma: .105,
  shade: .08,
  flash: .08,
};
/** 建筑道具与人的比例。man 是主角在画面上的身高；part 是图里可量的部位占整图高度的比例；range 是该部位该有几个人高 */
export const PROP_RULE = {
  man: 1.79, door: [1.1, 1.8], counter: [.4, .62], fence: [.45, .9],
  part: {
    tavern: ['door', .285], manor: ['door', .252], herbshop: ['door', .288], cottage: ['door', .407], escort: ['door', .315], fortgate: ['door', .38], winestreet: ['door', .325], archway: ['gate', .448], clothshop: ['door', .368], smithy: ['door', .4],
    temple: ['door', .246], tao: ['door', .255], pavilion: ['counter', .172], tower: ['fence', .143], incense: ['counter', .63],
    apothecary: ['counter', .185], stall: ['counter', .45], teastall: ['counter', .28], table: ['counter', .57], well: ['counter', .36], millstone: ['counter', .58], shrine: ['counter', .48], fence: ['fence', .95], rail: ['fence', .95], quay: ['fence', .95], drying_rack: ['fence', .78],
  },
  gate: [1.8, 3], level: .3,
};

/** 弓。shots 三箭一轮 [倍率, 时长, 拉弦, 击退]；near 以内算贴身，伤害乘 tight；walk 拉弓时的脚步 */
export const BOW = { shots: [[.54, .46, .18, 1.4], [.54, .46, .18, 1.4], [1.0, .65, .32, 5]], reset: 1, range: 12.5, speed: 26, near: 2.3, tight: .5, walk: .6 };

/** 敌人等级。每张图一段固定的区间，从 maps.js 的 lv 起，不随主角的境界或主线进度变。deep 离入口最远的小兵高几重，camp 营地、boss 首领、top 守关强敌高几重
 *  again 再入江湖时敌人从几重起，round 之后每一轮再加几重，spread 各图原来的差距留几成
 *  opening 首轮镇里起步和听竹林杀敌的历练成数，sp 每升一重所得修为
 *  tale 主线一步、败一位首领、了结一件支线，各给升一重所需的几成；stage 是主线每一步大致该有的境界，支线对手照它定等级
 *  fade 敌人低过主角 slack 重之后，每再低一重历练少几成，最少留 least */
export const LEVEL = { opening: .5, sp: 2, deep: 2, camp: 2, boss: 2, top: 3, again: 26, round: 12, spread: .5, slack: 3, fade: .15, least: .2, tale: { talk: .35, boss: 1.1, side: .35 }, stage: [1, 1, 1, 2, 3, 5, 5, 7, 8, 11, 13, 15, 15, 19, 19, 24, 26] };
export const foeLevel = (base, cycle = 0) => cycle ? LEVEL.again + LEVEL.round * (cycle - 1) + Math.round(base * LEVEL.spread) : base;
export const bossLevel = (base, cycle) => foeLevel(base, cycle) + LEVEL.boss;
/** 支线对手的等级，按这件支线几时能接来定 */
export const duelLevel = (gate = 0) => LEVEL.stage[Math.min(gate, LEVEL.stage.length - 1)];
export const xpFade = (foe, lv) => Math.max(LEVEL.least, Math.min(1, 1 - (lv - foe - LEVEL.slack) * LEVEL.fade));

/** 野地。back 营地清掉后再出几趟远门会被占回去，again 第二次起赏银打几折；near 多近报名号
 *  guard 守关强敌在精英之上再乘几倍，borrow 各从哪个敌人那里借一招；gear 按哪种来源掉护具 */
export const SITE = {
  back: 6, again: .4, near: 13, sp: { camp: 1, guard: 2 }, gear: { camp: 'elite', guard: 'boss' }, xp: { base: 40, lv: 26 },
  guard: { hp: 1.7, atk: 1.12, poise: 1.6, xp: 2, borrow: { blade: ['assassin', 0], brute: ['monk', 0], blood: ['brute', 0], monk: ['disciple', 1], disciple: ['assassin', 0] } },
};
