// 武学、内功、共鸣搭配、兵器与佩玉。数值集中放在这里，调平衡只改本文件
const gold = [1, .74, .26], cyan = [.55, .9, 1], ink = [.12, .12, .14], jade = [.5, .95, .75];
export const COL = { gold, cyan, ink, jade, red: [1, .28, .16], fire: [1, .5, .16], ice: [.62, .88, 1], purple: [.72, .5, 1], green: [.5, .92, .35], white: [1, 1, 1], blood: [.86, .1, .1] };

// 三门入门拳脚各按自己的层数取值。三层起才有余劲、撞伤和收尾补伤。
const FIST_LEVELS = [
  { hits: 3, monk: 3, link: 0 },
  { hits: 4, monk: 4, link: .3 },
  { hits: 6, monk: 7, link: .9, extra: { luohan: 1.7, tieshan: 1 } },
  { hits: 6, monk: 8, link: .95, extra: { luohan: 1.9, tieshan: 1 } },
  { hits: 6, monk: 9, link: 1, extra: { luohan: 2.2, tieshan: 1 }, sweep: .5, last: 3.2 },
];

/** need: 需要的兵器类型；type 决定受哪些内功加成 */
export const SKILLS = {
  luohan:   { name: '罗汉拳', tier: 'light', glyph: '拳', type: 'fist', reach: 3.4, cost: 16, cd: 5.5, mul: .28, grow: .25, levels: FIST_LEVELS, color: gold, desc: '末拳震退。初学三拳，二层四拳，三层六拳，五层末拳加重。', src: '自幼所学' },
  saotang:  { name: '扫堂腿', tier: 'light', glyph: '扫', type: 'fist', reach: 3, cost: 12, cd: 6, mul: .4, grow: .3, levels: FIST_LEVELS, color: gold, desc: '横扫一圈。三层满劲补一击，五层回扫。', src: '自幼所学' },
  dianxue:  { name: '点穴手', tier: 'light', glyph: '点', type: 'finger', reach: 4.6, cost: 14, cd: 7, mul: .6, color: [.74, .6, 1], desc: '连点三处穴道，定住一人片刻。', src: '白老郎中' },
  chaoshui: { name: '燕子抄水', tier: 'light', glyph: '燕', type: 'blade', need: 'blade', reach: 5, cost: 14, cd: 6, mul: .75, color: [.82, .93, 1], desc: '持刀剑贴地掠过，划伤沿路敌人。', src: '沈镖头' },
  feihuang: { name: '飞蝗石', tier: 'light', glyph: '石', type: 'hidden', cost: 8, cd: 6.5, mul: .24, color: [.9, .85, .72], desc: '连掷三枚石子，打断远处敌人的射箭、暗器、召唤和疗伤。', src: '古井边的采药阿婆' },
  tieshan:  { name: '铁山靠', tier: 'mid', glyph: '靠', type: 'fist', reach: 4, cost: 18, cd: 7, mul: .75, grow: .3, levels: FIST_LEVELS, color: [1, .8, .45], desc: '沉肩前撞，击飞对手。三层起撞伤旁人，五层收尾最重。', src: '支线「铁肩扛山」，沈镖头' },
  qinna:    { name: '缠丝擒拿', tier: 'light', glyph: '擒', type: 'fist', reach: 7, cost: 14, cd: 9, mul: .45, color: [.74, .95, .84], desc: '缠住远处一人，扯到身前。', src: '支线「镖旗」，沈镖头' },
  jingang:  { name: '大力金刚指', tier: 'mid', glyph: '指', type: 'finger', cost: 28, cd: 10, mul: 1.45, color: gold, desc: '凝劲一指，金芒贯穿一线之敌，破去护体与架势。', src: '击败罗汉堂首座' },
  taiji:    { name: '太极剑', tier: 'mid', glyph: '太', type: 'sword', need: 'sword', cost: 36, cd: 18, mul: .22, color: cyan, desc: '剑圈随身三息，牵敌、挡两箭。每升一层多挡一箭。', src: '支线「问剑云台」，清虚道长' },
  liumai:   { name: '六脉神剑', tier: 'light', glyph: '脉', type: 'finger', cost: 34, cd: 12, mul: .40, color: cyan, desc: '六道无形剑气自指端连发，追索敌人。', src: '奇遇「家传六脉」，段公子' },
  huayu:    { name: '漫天花雨', tier: 'light', glyph: '雨', type: 'hidden', cost: 22, cd: 9.5, mul: .29, color: [.7, .9, .5], desc: '十二枚飞针扇面撒出，中者染毒。', src: '击败鬼手杜三更' },
  yiyang:   { name: '一阳指', tier: 'light', glyph: '阳', type: 'finger', cost: 26, cd: 16, mul: .75, color: [1, .9, .55], desc: '隔空点穴，定住敌人一息半，并为自己略疗伤势。', src: '支线「指上春风」，苏女医' },
  lingbo:   { name: '凌波微步', tier: 'move', glyph: '凌', type: 'move', cost: 30, cd: 22, mul: 0, color: jade, desc: '初学疾行四息，每层多零点二息。闪避不限次数，擦身伤敌，使人失衡。', src: '奇遇「水上足迹」，段公子' },
  podao:    { name: '破军刀', tier: 'heavy', glyph: '破', type: 'saber', need: 'saber', cost: 30, cd: 11, mul: 2.0, color: [1, .5, .25], desc: '起跳一瞬可避招，滞空仍会受伤。抓住空门一刀劈落，震裂大地。', src: '击败赤沙寨主' },
  xuefeng:  { name: '血刀旋风', tier: 'mid', glyph: '旋', type: 'saber', need: 'saber', cost: 36, cd: 14, mul: .36, color: [1, .25, .2], desc: '人刀合一旋身疾斩，每次命中吸取气血。', src: '支线「血刀残谱」，老陈' },
  xianglong:{ name: '降龙掌', tier: 'heavy', glyph: '龙', type: 'fist', cost: 42, cd: 14, mul: 1.85, color: gold, desc: '亢龙有悔，龙形掌劲横贯而出，沿途之敌尽被掀飞。', src: '支线「伏虎试掌」，知客弟子' },
  jinzhong: { name: '金钟罩', tier: 'mid', glyph: '钟', type: 'guard', cost: 40, cd: 28, mul: 1.2, color: gold, desc: '金钟护体六息，替你挡下一小截伤害。破碎或期满时震荡四周，使人失衡。', src: '支线「前院三问」，知客弟子' },
  lianzhu:  { name: '连珠箭', tier: 'light', glyph: '珠', type: 'bow', need: 'bow', cost: 16, cd: 8.5, mul: .28, color: [1, .9, .66], desc: '退步连发五箭，贴身威力减半。', src: '支线「猎户的弓」，老陈' },
  chuanyun: { name: '穿云箭', tier: 'heavy', glyph: '云', type: 'bow', need: 'bow', cost: 30, cd: 14, mul: 1.55, color: [.95, .98, 1], desc: '一箭贯穿一线，贴身威力减半。', src: '支线「百步之约」，沈镖头' },
  dugu:     { name: '独孤九剑', tier: 'light', glyph: '独', type: 'sword', need: 'sword', cost: 46, cd: 22, mul: .44, color: [.86, .92, 1], desc: '有进无退，身化剑光在众敌之间连闪数剑。', src: '击败谢孤鸿' },
  douzhuan: { name: '斗转星移', tier: 'light', glyph: '转', type: 'guard', cost: 22, cd: 13, mul: 1, color: [.66, .72, 1], desc: '摆开架势，把打来的招数和飞矢奉还原主，使他失衡。没人出手就白费。', src: '支线「无主剑鞘」，清虚道长' },
  qishang:  { name: '七伤拳', tier: 'mid', glyph: '伤', type: 'fist', reach: 3.4, cost: 12, cd: 9, mul: 1.55, color: [1, .3, .24], desc: '先伤己，再伤人。自损当前气血近一成，三重劲透过护体。伤得越重，拳越重。', src: '支线「裂钟余响」，知客弟子' },
  jili:     { name: '铁蒺藜', tier: 'light', glyph: '刺', type: 'hidden', cost: 14, cd: 10, mul: .4, color: [.72, .8, .84], desc: '撒下一片铁刺，留七息。踩中的人流血慢行，冲来的人被绊住。', src: '支线「私茶旧账」，船家' },
  shihou:   { name: '狮子吼', tier: 'mid', glyph: '吼', type: 'fist', cost: 30, cd: 18, mul: .6, color: [1, .78, .4], desc: '震晕四周喽啰，震碎飞矢。赶在首领起手时吼，能断他的招。', src: '支线「暗夜抄经」，扫地老僧' },
  huagu:    { name: '化骨绵掌', tier: 'light', glyph: '绵', type: 'fist', reach: 3.4, cost: 20, cd: 14, mul: .55, color: [.45, .92, .86], desc: '种下掌劲，三息后发作。这三息里打得越多，发作越重。', src: '支线「云台题壁」，清虚道长' },
};
export const SKILL_MAX = 5;

// 初到听竹林时刀剑已有兵器加成。普攻五重起逐步加力，八重恢复全力。
const OPENING = { sword: .86, saber: .72, first: 4, full: 8 };
export function normalPower(kind, lv) {
  const base = OPENING[kind] ?? 1;
  const t = Math.max(0, Math.min(1, (lv - OPENING.first) / (OPENING.full - OPENING.first)));
  return base + (1 - base) * t;
}
/** 从第一层起，每层所需的境界。气血上限和内力自回按基础值逐层累加。 */
export const INNER_OPEN = [1, 3, 6, 10, 18];
export const INNER_GROW = .06;
/** 每精进一层，招式威力加几成 */
export const SKILL_GROW = .09;
export const skillFactor = (id, n) => 1 + (SKILLS[id].grow ?? SKILL_GROW) * (n - 1);
export const deflections = n => ART_RULE.deflect + n - 1;
export const bellRatio = n => ART_RULE.bell + ART_RULE.bellGrow * (n - 1);
export const rayHeal = n => .04 * (1 + .12 * (n - 1));
/** 劲力的上限。freeze 积几重寒冻住，thaw 解冻后几秒内冻不住（首领更久） */
export const FORCE = { freeze: 8, frozen: 1.3, thaw: 6, burn: .055, burnGrow: .012 };
/** 太极剑圈能化去几枚飞矢，金钟罩能挡气血上限的几成，凌波时两次闪避至少隔多久 */
export const ART_RULE = { deflect: 2, deflectHeart: 3, bell: .17, bellGrow: .025, bellWide: 1.3, bellTime: 6, glide: .6 };
/** 击败谢孤鸿后取得绝技总诀，须另行研习。gain 怒气积攒快慢，inv 起手时有几秒打不断 */
export const ULT_RULE = { main: 14, gain: .55, inv: .7 };

/** el: 命中附带的劲力 */
export const INNER = {
  chunyang: { name: '纯阳功', glyph: '纯', color: gold, desc: '普攻回气，内力回复快 25%。满八成时出招更远，命中有余劲。扫堂腿、铁山靠、罗汉拳三层起才有余劲。', el: null, regen: 1.25 },
  zixia:    { name: '紫霞神功', glyph: '霞', color: COL.fire, desc: '三步半外点火，灼伤按攻击力算。武学追击，收尾引爆。六步起火种亮金，威力最强。', el: null },
  jiuyin:   { name: '九阴真经', glyph: '阴', color: COL.ice, desc: '积寒八重冻结，首领受寒缚。另出重招碎冰，一息内接上可回气、削韧。', el: 'chill' },
  yijin:    { name: '易筋经', glyph: '易', color: [1, .82, .4], desc: '气血上限 +12%。受击或重击命中攒劲。攒满三点，下一招开碑，威力翻倍、削韧三倍。闪避调息多 25%。', el: 'force', hp: 1.12 },
  taijixin: { name: '太极心法', glyph: '极', color: cyan, desc: '格挡耗气减半，弹反更易。弹反或贴身闪避得势，四息内抢招免耗气，初学威力加八成，六层起逐层增强。', el: null, regen: 1.15, parry: 1.35 },
  beiming:  { name: '北冥神功', glyph: '冥', color: COL.purple, desc: '内力不自回。命中吸气回血，血越少吸得越多。三步内连吸三口，反推一掌。', el: 'drain', regen: 0 },
};
/** 内功 × 武学 共鸣：装备了对应内功，招式会变 */
export const RESO = {
  'jiuyin+luohan':     ['九阴神爪', '每拳积寒。若对手已冻结，末拳碎冰，伤害翻倍。'],
  'chunyang+luohan':   ['童子功', '快拳命中回气，末拳回得更多。'],
  'chunyang+jinzhong': ['纯阳护体', '钟声未散，气血渐复。'],
  'beiming+xianglong': ['鲸吞龙吟', '沿途的敌人被吸向掌劲，命中吸取内力。'],
  'taijixin+podao':    ['举重若轻', '落地收劲牵敌近身，再震一次。'],
  'jiuyin+lianzhu':    ['五霜齐发', '前三箭额外积寒，五箭皆中可冻住对手。'],
  'yijin+chuanyun':    ['重弦破甲', '箭劲透甲，沿途削弱敌人的护体。'],
  'zixia+lianzhu':     ['飞火连星', '退步更远，末箭带火，引燃近旁的敌人。'],
  'zixia+chuanyun':    ['长虹贯日', '箭路留下余火，追来的敌人踏火受灼。'],
  'zixia+huayu':       ['流火飞花', '飞针引火，落处留下灼地。'],
  'yijin+yiyang':      ['一指禅', '指力透过身前敌人，定住一线之敌。'],
  'taijixin+xuefeng':  ['刀随势转', '旋斩化去飞矢，牵引身边敌人。'],
  'jiuyin+lingbo':     ['踏雪无痕', '擦身积寒，足迹留下减速的寒气。'],
  'yijin+jingang':    ['金刚伏魔', '指劲沿途炸开金芒，落点再起一重震荡。'],
  'yijin+luohan':     ['十八罗汉', '末拳化为重手。三层七拳，四层八拳，五层九拳。'],
  'yijin+jinzhong':   ['金身不坏', '金钟护盾厚度提升三成，震荡范围更大。'],
  'yijin+xianglong':  ['双龙出海', '左右各再分出一道龙形掌劲。'],
  'zixia+dugu':       ['紫电青霜', '每一次闪击留下一片灼地。'],
  'zixia+podao':      ['火烧连营', '劈落处烈焰四起。'],
  'zixia+jingang':    ['烈阳指', '指芒化作火线，灼烧加倍。'],
  'jiuyin+huayu':     ['冰魄银针', '飞针加至二十枚，积寒加倍。'],
  'jiuyin+liumai':    ['寒脉剑气', '剑气命中直接积寒两重。'],
  'jiuyin+taiji':     ['玄冰剑圈', '剑圈之内寒气弥漫，持续积寒。'],
  'taijixin+taiji':   ['圆转如意', '剑圈扩大、延长，并把飞矢原路奉还。'],
  'taijixin+dugu':    ['无招胜有招', '闪击次数 +3。'],
  'chunyang+taiji':   ['纯阳剑圈', '剑圈期间持续回复内力。'],
  'chunyang+yiyang':  ['先天一阳', '疗伤效果翻倍，定身延长一息。'],
  'beiming+liumai':   ['六脉归元', '剑气增至十二道，命中返还内力。'],
  'beiming+xuefeng':  ['饮血狂刀', '旋斩时间延长，吸血翻倍。'],
  'beiming+lingbo':   ['逍遥游', '凌波期间每次擦身都吸取内力。'],
  'taijixin+douzhuan': ['以彼之道', '架势更久，奉还的力道重六成。'],
  'yijin+qishang':    ['易筋护脉', '自损减半，拳劲不减。'],
  'zixia+jili':       ['火蒺藜', '铁刺带火，踩中便着。'],
  'chunyang+shihou':  ['声震百里', '吼声传得更远，断招后收回内力。'],
  'jiuyin+huagu':     ['寒掌', '掌劲发作时，再积寒三重。'],
  'beiming+douzhuan': ['借力归海', '每化开一招，收回少许内力。'],
  'beiming+qishang':  ['以战养伤', '拳劲入身，吸回自损的气血。'],
  'jiuyin+jili':      ['寒铁刺', '头一脚踩中就积寒三重。'],
  'yijin+shihou':     ['伏魔吼', '被吼中的人五息内护甲失效。'],
  'chunyang+huagu':   ['温养', '掌劲发作时，自己回复少许气血。'],
};
export const RESONANCE = {
  iceCircle: 2,
  frostArrow: { count: 3, chill: 2 },
  ironArrow: { sunder: 3.5 },
  fist: { qi: 1.5, lastQi: 5, shatter: 2, last: 2.6, monkLast: 4 },
  bell: { regen: .01, pulse: .8 },
  dragon: { width: 3.6, ahead: 3.8, speed: 8, qi: 5 },
  drop: { radius: 4.4, speed: 7.5, delay: .46, mul: .52 },
  needles: { radius: 1.12, life: 2.05, mul: .21 },
  ray: { width: .68, length: 11, shared: .78, stun: 1.5 },
  spin: { radius: 3.6, speed: 1.85 },
  trail: { radius: 1.28, life: 1.35, gap: .24, slow: .42, chill: 2 },
};
/** 高阶武学的来历：学会之前在武学窗口和陆书生口中给出线索 */
export const INNER_SRC = { zixia: '奇遇「紫气东来」，清虚道长', jiuyin: '奇遇「九阴残卷」，陆书生', yijin: '少室山扫地老僧', taijixin: '武当清虚道长', beiming: '血衣楼主' };
export const reso = (inner, skill) => RESO[`${inner}+${skill}`];

/** reach：普攻够得着多远，乘在连段的半径上。开局的刀剑要贴近才砍得到，越好的越长 */
export const WEAPONS = {
  fist:    { name: '双拳', kind: 'fist', atk: 0, reach: .82, desc: '赤手空拳，出手最快。' },
  iron:    { name: '青锋剑', kind: 'sword', atk: 6, reach: .72, price: 80, desc: '师父留在镖局的旧剑。' },
  lake:    { name: '秋水剑', kind: 'sword', atk: 13, reach: .84, price: 380, crit: .06, desc: '剑身如一泓秋水。会心 +6%。' },
  frost:   { name: '听雪剑', kind: 'sword', atk: 21, reach: .97, price: 1200, crit: .1, desc: '寒铁所铸，剑鸣如雪落。会心 +10%。' },
  heaven:  { name: '倚天', kind: 'sword', atk: 27, reach: 1.14, price: 2400, crit: .14, desc: '倚天不出，谁与争锋。会心 +14%。' },
  wild:    { name: '雁翎刀', kind: 'saber', atk: 10, reach: .74, price: 160, desc: '走镖人常用的快刀。' },
  sand:    { name: '赤沙断岳', kind: 'saber', atk: 18, reach: .88, leech: .02, desc: '雷震天的佩刀。吸血 2%，挡闪后对来敌再吸 2.5%。敌人架住时不能吸血。' },
  dragon:  { name: '屠龙', kind: 'saber', atk: 31, reach: 1.08, price: 2600, leech: .04, bleed: true, desc: '武林至尊。命中吸血 4%，末刀附流血。' },
  hunt:    { name: '猎弓', kind: 'bow', atk: 5, price: 120, desc: '听竹林猎户的旧弓。远射，近身吃亏。' },
  horn:    { name: '角弓', kind: 'bow', atk: 12, price: 460, crit: .05, desc: '牛角贴胎，弦响箭到。会心 +5%。' },
  iron_bow:{ name: '铁胎弓', kind: 'bow', atk: 20, price: 1380, crit: .08, desc: '军中强弓，寻常人拉不开。会心 +8%。' },
  sunset:  { name: '落日', kind: 'bow', atk: 28, price: 2600, crit: .1, bleed: true, desc: '一箭出，江面静。会心 +10%，末箭附流血。' },
  glove:   { name: '缠丝铁手', kind: 'fist', atk: 11, reach: .86, price: 260, desc: '精铁护手，仍算徒手。' },
  vajra:   { name: '伏魔金刚拳套', kind: 'fist', atk: 21, reach: .96, price: 1650, crit: .08, desc: '少室山重宝。会心 +8%。' },
};
/** 兵器卡片上的一句：够得着多远 */
export const reachWord = w => w.kind === 'bow' ? '远射' : w.reach < .8 ? '距离短' : w.reach < .92 ? '距离中等' : w.reach < 1.05 ? '距离长' : '距离很长';
/** 这类兵器使不使得出这门武学。「刀剑」不含弓 */
export const NEED_NAME = { sword: '剑', saber: '刀', blade: '刀或剑', bow: '弓' };
export const fits = (kind, need) => !need || (need === 'blade' ? kind === 'sword' || kind === 'saber' : kind === need);
export const JADES = {
  jade_wind:  { name: '竹风佩', desc: '身法 +12%，闪避回复更快。', speed: .12, dash: .3, price: 220 },
  jade_heart: { name: '回春佩', desc: '每息回复 0.6% 气血。', hpRegen: .006, price: 300 },
  jade_blood: { name: '赤血佩', desc: '气血低于四成时伤害 +22%。', rage: .22, price: 360 },
  jade_mind:  { name: '明心佩', desc: '武学冷却缩短 15%。', cdr: .15, price: 420 },
  jade_cloud: { name: '云纹佩', desc: '内力上限 +50，弹反回复更多内力。', qi: 50, price: 480 },
  jade_frost: { name: '玄霜佩', desc: '所有伤害 +12%，会心 +6%。', dmg: .12, crit: .06, price: 900 },
};
/** 升到下一重要多少历练。后段更陡，免得一张图没走完就练到顶 */
// 主线、拆招按各地建议境界给历练，后期重复刷低重敌人的收益会逐步落后。
export const xpNeed = lv => Math.round(46 * lv ** 1.42 * (1+lv*.05) *
  (1+Math.min(1,Math.max(0,lv-5)/20)*.65));
