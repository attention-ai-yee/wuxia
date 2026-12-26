// 流派：内功自带的心法，和能装上去的心诀。数值只放这里，效果在 src/game/schools.js

/** 心法。how 一句话打法，short 脚边提示的字，max 攒几重 */
export const SCHOOLS = {
  chunyang: {
    name: '纯阳', how: '普攻命中回气。蓄到八成，下一招满劲，打得更远，还能震出一道余劲。',
    cost: '连着出招，气没聚好就没有余劲。',
    short: '满', max: 0, color: [1, .77, .31], c: '#ffcf70',
    threshold: .8, qi: 1.25, reach: .38, radius: 2.4, after: .16,
    pulse: .48, focus: 1.02, poise: 9,
  },
  beiming: {
    name: '北冥', how: '命中吸取内力。三步内吸满三口，反推一道掌劲。气血越低，吸得越多。',
    cost: '内力不会自行回复。离开对手就要靠普攻再起手。',
    short: '吸', max: 0, color: [.71, .58, 1], c: '#ceb0ff',
    qi: 5.6, low: 1.4, wait: .24, blood: .45, close: 3, heal: .002,
    surge: { charges: 3, life: 2.2, mul: 1.75, poise: 16, wait: .1 },
  },
  yijin: {
    name: '易筋', how: '以硬碰硬：挨打、重手打中都攒劲，有劲在身出招不断。三重劲满，下一门武学化为开碑，威力翻倍，震开一圈。',
    cost: '闪避回得慢两成半。',
    short: '劲', max: 3, color: [1, .82, .4], c: '#ffd76a',
    /** heavy 削韧到这个数或倍率到 mul 算重手；fade 脱战几秒后散去 */
    heavy: 30, mul: 1.4, fade: 8, dash: 1.25,
    // 首领已有单独的击退抵抗。只收住小怪的余波，避免连弓手也被抛到拳路之外。
    open: { power: 2, poise: 3, range: 3.2, self: .5, mul: .9, shock: 24, kb: 7, mobKb: 5 },
  },
  taijixin: {
    name: '太极', how: '后发先至：弹反或贴身闪过得一重势，下一门武学不耗内力、威力加八成，还能打断自己的动作抢先出手。',
    cost: '四息不用就散。',
    short: '势', max: 1, color: [.55, .95, .92], c: '#a8f0e6',
    life: 4, mul: 1.8,
    /** 闪避起步时，这么近、再过这么久就要打到的招，躲开也算贴身闪过 */
    slip: { range: 1.2, soon: .42 },
  },
  jiuyin: {
    name: '九阴', how: '先冻后碎：命中积寒，八重冻住。另起重招碎冰，能更早积寒。冻住后立刻接上，削韧回气，伤害更高。冰片伤及周围。首领受寒缚，出手变慢。',
    cost: '单打一个硬对手时来得慢。',
    short: '寒', max: 0, color: [.62, .86, 1], c: '#a8e4ff',
    heavy: 30, mul: 1.5, bind: 5, thaw: 7.5, slow: .62,
    /** boss 打碎首领身上的寒缚，比冻住的杂兵伤得更重 */
    shatter: { self: 1.2, boss: 8, range: 3.4, mul: .85, follow: 1.1, incidental: .74, trim: 3, early: 1, quick: 1.6, regain: 8, poise: 48 },
  },
  zixia: {
    name: '紫霞', how: '三步半外可点燃和引爆火种。距离越远，追击和爆燃越强。六步时火种亮金。',
    cost: '贴身命中会散掉火种，原有灼烧留下。',
    short: '火', max: 0, color: [1, .46, .16], c: '#ffaf65',
    reach: 3.5, range: 3.15, mul: 1.85, boss: 3.65, fullRange: 6, far: .96, sparks: .98, qi: 11, splash: 1.05, poise: 18,
    volley: { step: 1.25, spark: 1.1 }, arrow: { range: 1.14, life: 1.95, every: .5, mul: .13, gap: 1.95 },
  },
};

/** 心诀。school 属于哪派，数值跟着自己 */
export const HEARTS = {
  juqi:      { school: 'chunyang', name: '聚气', desc: '普攻连到第三下，回气翻倍。', mul: 2 },
  huti:      { school: 'chunyang', name: '护体', desc: '内力全满，耗去一成半内力挡下一次伤害。', cost: .15, wait: 9 },
  guiyuan:   { school: 'chunyang', name: '归元', desc: '满劲一招打中三人，返还一半内力。', count: 3, part: .5 },
  ningshen:  { school: 'chunyang', name: '凝神', desc: '站稳半息，回气加快。运转北冥时改为多吸内力。', wait: .5, mul: 1.6 },
  changhong: { school: 'chunyang', name: '长虹', desc: '满劲接破绽收尾，向前补一道剑气。', mul: 1.35, speed: 17, range: 9, width: .85 },
  yiqi:      { school: 'chunyang', name: '一气', desc: '满劲出招，不会被打断。' },
  jingtun:   { school: 'beiming', name: '鲸吞', desc: '武学打中两步外的对手，把人往身前扯。', pull: 12, boss: 4, reach: 2 },
  huajin:    { school: 'beiming', name: '化劲', desc: '被吸过内力的敌人，接下来两息出手轻两成。', life: 2, mul: .8 },
  nimai:     { school: 'beiming', name: '逆脉', desc: '内力不足时用气血补足，至少留两成气血。', cost: 1.5, floor: .2 },
  tiegu:     { school: 'beiming', name: '贴骨', desc: '三步之内换招，吸取内力翻倍。', mul: 2 },
  daoliu:    { school: 'beiming', name: '倒流', desc: '内力满后将溢出的气转为护盾，最多护住一成气血。', cap: .1, ratio: .8, life: 4 },
  tonggui:   { school: 'beiming', name: '同归', desc: '气血不足三成时打倒敌人，回一成气血。', low: .3, heal: .1 },
  fanzhen:  { school: 'yijin', name: '反震', desc: '出招时挨打，把力道震回对手身上，并削他的架势。', mul: .7, poise: 26 },
  huanjin:  { school: 'yijin', name: '以守换劲', desc: '格挡住一击，也攒一重劲。' },
  budong:   { school: 'yijin', name: '不动如山', desc: '交手时站定半息，得一重劲。动过之后才能再得。', wait: .5 },
  jieli:    { school: 'taijixin', name: '借力', desc: '弹反时身边的敌人一起失衡，还能震退其他围攻的喽啰。', range: 3.8, gap: .45, push: 5 },
  qianyin:  { school: 'taijixin', name: '牵引', desc: '贴身闪过，把对手带到身后，露出背来。', gap: 1.6, stun: .7, boss: .35 },
  liushi:   { school: 'taijixin', name: '留势', desc: '势能存两重。存满再出手，这一招打两遍。', max: 2 },
  lianhuan: { school: 'jiuyin', name: '连环碎', desc: '碎冰时，周围的敌人各积四重寒。', chill: 4 },
  shuangbu: { school: 'jiuyin', name: '霜步', desc: '闪避走过的地方结霜，踩上去积寒。', life: 2.4, range: 1, every: .4 },
  hanmang:  { school: 'jiuyin', name: '寒芒', desc: '碎冰时飞出三枚冰针，去找旁边的敌人。', n: 3, mul: .55, chill: 2 },
  kaishan:  { school: 'yijin', name: '开山', desc: '开碑命中，地裂沿拳路向前，震伤后排。', length: 5.4, width: 1.18, mul: .83, poise: 26 },
  cuicheng: { school: 'yijin', name: '摧城', desc: '开碑打破架势，立刻攒满三重劲。', refund: 3 },
  qianjin:  { school: 'yijin', name: '千斤坠', desc: '闪避落地时震开脚边的敌人。', range: 2.25, kb: 6.5, mul: .35, poise: 17 },
  boqian:   { school: 'taijixin', name: '拨千斤', desc: '弹开近身攻击时，借来招的力道还给对手。', power: .56, cap: 1.3 },
  mianzhang:{ school: 'taijixin', name: '绵掌', desc: '有势在身时，三步以内的对手出手变慢。', range: 3, pace: .76 },
  yuanrong: { school: 'taijixin', name: '圆融', desc: '弹开的飞矢转向，追击最近的对手。', turn: 10, reach: 13, life: 1.4 },
  bingying: { school: 'jiuyin', name: '冰影', desc: '闪避时留下冰影，诱敌追击。冰影碎裂时积寒。', life: 1.05, range: 4.6, burst: 2.45, chill: 2, wait: 3 },
  chegu:    { school: 'jiuyin', name: '彻骨', desc: '碎冰后寒气稍留，再补一记重手可多碎一次。', life: 1.35, mul: .43 },
  xuanbing: { school: 'jiuyin', name: '玄冰', desc: '被近身击中时，对手也会积寒。', chill: 2, wait: 1.6 },
  huoyu:    { school: 'zixia', name: '火羽', desc: '箭矢和暗器射中带火的敌人，携火穿过一人。', lamp: 2.5 },
  yujin:    { school: 'zixia', name: '余烬', desc: '爆燃之处留下炭火，踏进来的人也会着火。', life: 2.45, range: 2.15, every: .58, mul: .16 },
  tuihuo:   { school: 'zixia', name: '退火', desc: '背向对手闪避时，回身射出一枚火星。', reach: 10, angle: .5, speed: 15, mul: .44, life: .85 },
  juyan:    { school: 'zixia', name: '聚焰', desc: '火种可叠三重，层数越高，爆燃范围越大。', max: 3, range: .58, mul: .65 },
  shunfeng: { school: 'zixia', name: '顺风', desc: '爆燃时，火沿出手的方向再烧出一路。', length: 6.2, width: 1.24 },
  xiazhao:  { school: 'zixia', name: '霞照', desc: '隔得越远，爆燃后收尾招回转越快。', reach: 8, trim: 4.2 },
};
export const heartsOf = school => Object.keys(HEARTS).filter(k => HEARTS[k].school === school);
/** 论剑台：开场选一派和一条心诀，过了这几阵各再选一条 */
export const TRIAL = { schools: ['yijin', 'taijixin', 'jiuyin', 'zixia', 'chunyang', 'beiming'], choices: 3, more: [2, 4] };
