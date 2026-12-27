// 武学搭配：前一招打出破绽，后一招趁破绽收尾。改搭配只改本文件，规则见 docs/规范.md
export const MARKS = {
  off:   { name: '失衡', life: 4, color: [1, .72, .3], c: '#ffbe62', desc: '脚下不稳，走得慢，最怕重手撞上来。' },
  seal:  { name: '封穴', life: 4, color: [.72, .56, 1], c: '#c9b0ff', desc: '穴道被制，气血不通，指力最易透入。' },
  bleed: { name: '流血', life: 5, color: [.95, .2, .16], c: '#ff8a78', desc: '伤口不收，每息掉一点气血，刀剑见血更狠。' },
};
/** 铺垫：这些武学命中后留下破绽 */
export const MAKE = { saotang: 'off', qinna: 'off', taiji: 'off', dianxue: 'seal', yiyang: 'seal', chaoshui: 'bleed', xuefeng: 'bleed', lianzhu: 'bleed' };
/** 普攻连招的最后一下也留破绽，但不盖掉武学铺好的，不记搭配的人照样能打出收尾 */
export const STRIKE = { fist: 'off', sword: 'seal', saber: 'bleed', bow: 'bleed' };
/** 收尾：遇到对应破绽就吃掉它。mul 这一招对他的威力；其余是各招自己的好处 */
export const FINISH = {
  luohan:    { mark: 'off',   name: '趁虚而入', mul: 2.2, qi: 14, desc: '拳拳到肉，并收回十四点内力。' },
  tieshan:   { mark: 'off',   name: '靠山崩', mul: 2.3, bowl: .7, desc: '撞飞对手，沿途撞倒的人也会失衡。' },
  xianglong: { mark: 'off',   name: '亢龙有悔', mul: 1.7, cd: 3, desc: '威力大增，本招冷却缩短三息。' },
  jingang:   { mark: 'seal',  name: '破穴穿石', mul: 1.75, stun: 1, desc: '指力透穴，再定住一息。' },
  liumai:    { mark: 'seal',  name: '剑走空门', mul: 1.8, qi: 12, desc: '剑气循穴而入，并收回十二点内力。' },
  podao:     { mark: 'bleed', name: '血溅江心', mul: 1.7, burst: .6, desc: '伤口迸裂，伤及周围的人。' },
  dugu:      { mark: 'bleed', name: '寻隙而进', mul: 1.45, trim: 2, desc: '其余武学的冷却各缩短两息。' },
  chuanyun:  { mark: 'bleed', name: '血引长虹', mul: 1.6, qi: 10, desc: '箭循血气而至，并收回十点内力。' },
  huayu:     { mark: 'bleed', name: '见血封喉', mul: 1.5, venom: 2.2, desc: '针毒随血而行，毒伤翻倍有余。' },
};
// 按起手和栏里的招式确定顺序。缺少中段才走短线，冷却和内力不改变顺序。
export const ROUTES = {
  saotang:  [['tieshan', 'luohan'], ['xianglong']],
  qinna:    [['tieshan', 'xianglong'], ['luohan']],
  taiji:    [['luohan', 'xianglong'], ['tieshan']],
  dianxue:  [['jingang', 'liumai']],
  yiyang:   [['liumai', 'jingang']],
  chaoshui: [['xuefeng', 'podao'], ['dugu'], ['tieshan', 'luohan']],
  xuefeng:  [['podao'], ['dugu']],
  lianzhu:  [['feihuang', 'chuanyun'], ['feihuang', 'huayu']],
  fist:     [['tieshan', 'luohan'], ['xianglong']],
  sword:    [['jingang'], ['liumai']],
  bow:      [['chuanyun'], ['huayu']],
  saber:    [['podao'], ['dugu']],
};
export const RELAY = {
  // 中段要让对手飞起来，横向不能把人一直撞出拳距。
  push: 9, middle: 1.12,
  // 按顺序打完第三招才增加末段补伤，前八重不加。
  follow: 1.2,
  // 前八重以击飞和回气为主，之后六重逐步恢复收尾威力。
  early: { luohan: 1.15, tieshan: 1.12 },
  first: 8, full: 14, bonus: .25,
};

/** 每次收尾都有的回报：再补一记重创（倍数按攻击算，只算一次）、削韧，并让铺垫类武学早些转好 */
export const PAYOFF = { mul: 3.3, poise: 22, trim: 3.5 };
/** 飞蝗石不制造也不消耗破绽，只把已有的破绽续上，并传给身边的人 */
export const SPREAD = { id: 'feihuang', name: '飞石传讯', range: 4.5, n: 2, desc: '接连珠箭聚敌，延长破绽并传给身边两人。' };
/** 连环：不同武学接连施展。gap 两招之间最多隔几息；到第 n 招时的回报 */
export const CHAIN = { gap: 4, qi: [0, 0, 5, 12], trim: 1, max: 3 };

/** 收尾键。wait 早按几息内破绽一露就接上；lock 出手时盯住那个敌人几息，不必先对准 */
export const CLOSER = { wait: .8, lock: .45, range: 9 };
/** 两门武学互相接应的变化：各自带不同的实战效果，不靠单纯加伤害 */
export const PAIRS = {
  'qinna+saotang': {
    first: 'qinna', second: 'saotang', name: '连环绊倒', effect: 'knock', range: 3.4, stun: .9,
    color: [1, .78, .36], c: '#ffd06e',
    desc: '撞倒旁人，周围的人失衡、发晕。',
  },
  'qinna+dianxue': {
    first: 'qinna', second: 'dianxue', name: '拿脉破甲', effect: 'sunder', sunder: 3.5, cd: 2,
    color: [.72, .88, 1], c: '#9fe2ff',
    desc: '破去重甲，闪避立回一次，点穴手早两息转好。',
  },
  'lianzhu+feihuang': {
    first: 'lianzhu', second: 'feihuang', name: '飞石聚影', effect: 'pull', range: 4.5, slow: 2.5,
    color: [.95, .42, .34], c: '#ff9682',
    desc: '把周围的人聚到一处，流血并放慢。',
  },
};

export const roleOf = id => MAKE[id] ? { kind: '铺垫', text: `留下「${MARKS[MAKE[id]].name}」。${MARKS[MAKE[id]].desc}`, mark: MAKE[id] }
  : FINISH[id] ? { kind: '收尾', text: `遇「${MARKS[FINISH[id].mark].name}」化为「${FINISH[id].name}」：${FINISH[id].desc}`, mark: FINISH[id].mark }
  : id === SPREAD.id ? { kind: '承接', text: SPREAD.desc } : null;
