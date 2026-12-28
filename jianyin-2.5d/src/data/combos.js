// 武学搭配：前一招打出破绽，后一招趁破绽接招或收尾。改搭配只改本文件，规则见 docs/规范.md
export const MARKS = {
  off:   { name: '失衡', life: 4, color: [1, .72, .3], c: '#ffbe62', desc: '脚下不稳，走得慢，最怕重手撞上来。' },
  seal:  { name: '封穴', life: 4, color: [.72, .56, 1], c: '#c9b0ff', desc: '穴道被制，气血不通，指力最易透入。' },
  bleed: { name: '流血', life: 5, color: [.95, .2, .16], c: '#ff8a78', desc: '伤口不收，每息掉一点气血，刀剑见血更狠。' },
};
/** 铺垫：这些武学命中后留下破绽 */
export const MAKE = { saotang: 'off', qinna: 'off', taiji: 'off', dianxue: 'seal', yiyang: 'seal', chaoshui: 'bleed', xuefeng: 'bleed', lianzhu: 'bleed', jili: 'bleed', shihou: 'seal' };
/** 普攻连招的最后一下也留破绽，但不盖掉武学铺好的，不记搭配的人照样能打出收尾 */
export const STRIKE = { fist: 'off', sword: 'seal', saber: 'bleed', bow: 'bleed' };
/** 收尾：遇到对应破绽就吃掉它。mul 这一招对他的威力；其余是各招自己的好处 */
export const FINISH = {
  luohan:    { mark: 'off',   name: '趁虚而入', mul: 2.2, qi: 14, desc: '收回十四点内力。三层起补一击。' },
  tieshan:   { mark: 'off',   name: '靠山崩', mul: 2.3, bowl: .7, desc: '沿途撞伤的人也会失衡。三层起收尾补一击。' },
  xianglong: { mark: 'off',   name: '亢龙有悔', mul: 1.7, cd: 3, desc: '威力大增，本招冷却缩短三息。' },
  jingang:   { mark: 'seal',  name: '破穴穿石', mul: 1.75, stun: 1, desc: '指力透穴，再定住一息。' },
  liumai:    { mark: 'seal',  name: '剑走空门', mul: 1.8, qi: 12, desc: '剑气循穴而入，并收回十二点内力。' },
  podao:     { mark: 'bleed', name: '血溅江心', mul: 1.7, burst: .6, desc: '伤口迸裂，伤及周围的人。' },
  dugu:      { mark: 'bleed', name: '寻隙而进', mul: 1.45, trim: 2, desc: '其余武学的冷却各缩短两息。' },
  chuanyun:  { mark: 'bleed', name: '血引长虹', mul: 1.6, qi: 10, desc: '箭循血气而至，并收回十点内力。' },
  qishang:   { mark: 'off',   name: '七伤俱至', mul: 1.7, desc: '三重劲一齐透过护体。' },
  huagu:     { mark: 'seal',  name: '透骨', mul: 1.9, qi: 8, desc: '掌劲循穴而入，发作更重。' },
  huayu:     { mark: 'bleed', name: '见血封喉', mul: 1.22, venom: 2.1, desc: '针毒随血而行，毒伤翻倍有余。' },
};

/** 三个接招键位动作名与 F 刚熄灭后的防误触宽限（秒） */
export const CLOSE_KEYS = ['close', 'close2', 'close3'];
export const CLOSE_GRACE = .3;

/** 头顶小牌上显示的 2-4 字作用 */
export const ACTION_TAG = {
  tieshan:   { mid: '击飞', end: '击飞' },
  luohan:    { mid: '回内力', end: '回内力' },
  xianglong: { mid: '缩冷却', end: '缩冷却' },
  jingang:   { mid: '定身', end: '破甲定身' },
  liumai:    { mid: '回内力', end: '回内力' },
  podao:     { mid: '震伤', end: '震伤' },
  dugu:      { mid: '全招缩冷', end: '全招缩冷' },
  chuanyun:  { mid: '回内力', end: '回内力' },
  huayu:     { mid: '见血封喉', end: '见血封喉' },
  xuefeng:   { mid: '吸血', end: '吸血' },
  feihuang:  { mid: '聚敌', end: '聚敌' },
  saotang:   { mid: '绊倒', end: '绊倒' },
  dianxue:   { mid: '破甲回闪', end: '破甲回闪' },
  qishang:   { mid: '伤己破护', end: '伤己破护' },
  huagu:     { mid: '种劲', end: '种劲' },
};

// 按表中固定顺序分配给 E、R、F（最多亮三条）。冷却、内力和距离不改变位置。
// 抄水：E 铁山靠→罗汉拳（主路线），R 漫天花雨（见血封喉），F 合用刀剑招（吸血/震伤/全招缩冷）。
export const ROUTES = {
  saotang:  [['tieshan', 'luohan'], ['xianglong'], ['luohan']],
  qinna:    [['tieshan', 'xianglong'], ['saotang', 'luohan'], ['dianxue', 'jingang'], ['qishang'], ['luohan']],
  taiji:    [['luohan', 'xianglong'], ['tieshan'], ['qishang']],
  dianxue:  [['jingang', 'liumai'], ['huagu', 'jingang'], ['liumai']],
  yiyang:   [['liumai', 'jingang'], ['huagu', 'liumai'], ['jingang']],
  shihou:   [['jingang', 'liumai'], ['huagu', 'jingang'], ['liumai']],
  douzhuan: [['tieshan', 'luohan'], ['xianglong'], ['qishang']],
  jili:     [['huayu'], ['podao'], ['dugu'], ['chuanyun']],
  chaoshui: [['tieshan', 'luohan'], ['huayu'], ['xuefeng', 'podao'], ['dugu'], ['chuanyun']],
  xuefeng:  [['podao'], ['dugu'], ['huayu'], ['chuanyun']],
  lianzhu:  [['feihuang', 'chuanyun'], ['chuanyun'], ['huayu']],
  fist:     [['tieshan', 'luohan'], ['xianglong'], ['qishang']],
  sword:    [['jingang'], ['liumai'], ['huagu']],
  bow:      [['chuanyun'], ['huayu'], ['dugu'], ['podao']],
  saber:    [['podao'], ['dugu'], ['huayu'], ['chuanyun']],
};

/** 接完中段招后，下一步重新按固定顺序选招（作用各不相同） */
export const NEXT_ROUTES = {
  tieshan:  [['luohan'], ['xianglong'], ['qishang']],
  luohan:   [['xianglong'], ['tieshan'], ['qishang']],
  xuefeng:  [['podao'], ['dugu'], ['huayu']],
  feihuang: [['chuanyun'], ['huayu']],
  jingang:  [['liumai'], ['huagu']],
  liumai:   [['jingang'], ['huagu']],
  // 掌劲种下之后要抢着多打几下，三息内打得越多发作越重
  huagu:    [['jingang'], ['liumai']],
};

/** 无明确起手招的通用破绽（例如弹反失衡、靠山崩溅射、直接挂破绽） */
export const MARK_ROUTES = {
  off:   [['tieshan'], ['luohan'], ['xianglong'], ['qishang']],
  seal:  [['jingang'], ['liumai'], ['huagu']],
  bleed: [['podao'], ['dugu'], ['huayu'], ['chuanyun']],
};

export const RELAY = {
  // 中段要让对手飞起来，横向不能把人一直撞出拳距。
  push: 9, middle: 1.12,
  // 按顺序打完第三招才增加末段补伤。
  follow: 1.2,
  // 未精进仍能击飞、回气和缩短调息。
  early: { luohan: 1.15, tieshan: 1.12 },
  bonus: .25,
};

/** 收尾缩短铺垫招的调息。可补伤时，每招只补一次，按攻击力算。 */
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
  : id === 'douzhuan' ? { kind: '反制', text: '奉还之后，对手「失衡」。' + MARKS.off.desc, mark: 'off' }
  : id === SPREAD.id ? { kind: '承接', text: SPREAD.desc } : null;
