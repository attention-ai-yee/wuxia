// 流派：内功自带的心法，和能装上去的心诀。数值只放这里，效果在 src/game/schools.js

/** 心法。how 一句话打法，short 脚边提示的字，max 攒几重 */
export const SCHOOLS = {
  yijin: {
    name: '易筋', how: '以硬碰硬：挨打、重手打中都攒劲，有劲在身出招不断。三重劲满，下一门武学化为开碑，威力加八成，震开一圈。',
    cost: '闪避回得慢两成半。',
    short: '劲', max: 3, color: [1, .82, .4], c: '#ffd76a',
    /** heavy 削韧到这个数或倍率到 mul 算重手；fade 脱战几秒后散去 */
    heavy: 30, mul: 1.4, fade: 8, dash: 1.25,
    open: { power: 1.8, poise: 3, range: 3.2, self: .3, mul: .9, shock: 24, kb: 7 },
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
    name: '九阴', how: '先冻后碎：命中积寒，八重冻住，再用重手打碎，冰片伤及周围。首领冻不住，改为寒缚，出手变慢。',
    cost: '单打一个硬对手时来得慢。',
    short: '寒', max: 0, color: [.62, .86, 1], c: '#a8e4ff',
    heavy: 22, mul: 1.4, bind: 5, thaw: 9, slow: .62,
    /** boss 打碎首领身上的寒缚，比冻住的杂兵伤得更重 */
    shatter: { self: 1.2, boss: 5, range: 3.4, mul: .85 },
  },
};

/** 心诀。school 属于哪派，数值跟着自己 */
export const HEARTS = {
  fanzhen:  { school: 'yijin', name: '反震', desc: '出招时挨打，把力道震回对手身上，并削他的架势。', mul: .7, poise: 26 },
  huanjin:  { school: 'yijin', name: '以守换劲', desc: '格挡住一击，也攒一重劲。' },
  budong:   { school: 'yijin', name: '不动如山', desc: '交手时站定半息，得一重劲。动过之后才能再得。', wait: .5 },
  jieli:    { school: 'taijixin', name: '借力', desc: '弹反时，身边的敌人一起失衡。', range: 3.8 },
  qianyin:  { school: 'taijixin', name: '牵引', desc: '贴身闪过，把对手带到身后，露出背来。', gap: 1.6, stun: .7, boss: .35 },
  liushi:   { school: 'taijixin', name: '留势', desc: '势能存两重。存满再出手，这一招打两遍。', max: 2 },
  lianhuan: { school: 'jiuyin', name: '连环碎', desc: '碎冰时，周围的敌人各积四重寒。', chill: 4 },
  shuangbu: { school: 'jiuyin', name: '霜步', desc: '闪避走过的地方结霜，踩上去积寒。', life: 2.4, range: 1, every: .4 },
  hanmang:  { school: 'jiuyin', name: '寒芒', desc: '碎冰时飞出三枚冰针，去找旁边的敌人。', n: 3, mul: .55, chill: 2 },
};
export const heartsOf = school => Object.keys(HEARTS).filter(k => HEARTS[k].school === school);
/** 论剑台：开场选一派和一条心诀，过了这几阵各再选一条 */
export const TRIAL = { schools: ['yijin', 'taijixin', 'jiuyin'], more: [2, 4] };
