// 三家争营：势力、营地归属和江湖事件。这里只放数值和台词，流程在 game/realm.js。
// 威远镖局、赤沙寨的强弱沿用商路的 road.power，只有五毒门另记一份，免得同一家有两套数。

/** 一旬多少秒行路时间；事件最多同时两件，同一件隔几旬再来；keep 空营几趟后有人来占 */
export const REALM = {
  unlock: 3, xun: 480, maxEvents: 2, rest: 4, keep: 6, log: 8,
  floor: 12, ceiling: 88, pull: .14, tall: 72, ally: 4,
  /** 一家手里三处全占时，别家联手夺回一处 */
  poison: 45, strong: 70, weak: 30,
  friend: 2, hostile: 3, hunted: 5,
  /** 赔礼：base 起价，step 每赔过一次多加几两，ease 一次消几点旧怨 */
  amends: { base: 60, step: 60, ease: 3 },
  /** 清掉别人的营地却不替谁出头 */
  raid: { force: -6, grudge: 1 },
  helper: { n: 2, reach: 9, hit: 1.5, every: 1.5, mul: .4, speed: 4.6, gap: 2.4 },
  wave: 3.2, clue: 2.6, talk: 2.8, xp: .7,
  /** 营地换了主人，锻材与药材跟着涨跌 */
  price: { ore: { escort: .85, fort: 1, poison: 1.15 }, herb: { escort: .85, fort: 1.1, poison: 1 } },
  stall: {
    escort: { text: '买一份备好的团钢', ore: 'tuangang', silver: 40 },
    fort: { text: '买一块来路不明的镔铁', ore: 'bintie', silver: 130 },
    poison: { text: '买两丸解毒丹', med: 'clear', n: 2, silver: 24 },
  },
};

export const FORCES = {
  escort: { name: '威远镖局', want: '路通，镖不丢', color: '#395b55', sheet: 'escort', helper: '镖师', wpn: 'saber' },
  fort: { name: '赤沙寨', want: '养活寨里的人', color: '#9b3e2a', sheet: 'blade', helper: '赤沙刀手', wpn: 'saber' },
  poison: { name: '五毒门', want: '药材和试药的地方', color: '#5f6f2c', sheet: 'youth', dye: [.72, .98, .7, 0], helper: '五毒门人', wpn: 'dagger' },
};
export const FORCE_IDS = Object.keys(FORCES);

/** 现在谁当家。主线打败了头领，这一家还在，只是换了人 */
export const leader = (s, id) => id === 'escort' ? '沈镖头' :
  id === 'fort' ? (s.main > 9 ? '矿头' : '雷震天') : (s.main > 7 ? '五毒执事' : '花想容');

export const CAMPS = {
  zhuzhai: { map: 'grove', name: '竹寨', owner: 'fort' },
  wudu: { map: 'valley', name: '五毒洞口', owner: 'poison' },
  kuang: { map: 'fort', name: '私矿', owner: 'fort' },
};
export const CAMP_IDS = Object.keys(CAMPS);

/** 来人站在大路边，离怪堆和营地都有一段路 */
export const SPOTS = { grove: [-10, 45], valley: [59.8, .2], fort: [53, 20], town: [9, 5.6] };

/** 换了主人以后的守军 [种类, 相对 x, 相对 z, 人数] 与头目 [种类, 特长, 名号] */
export const GARRISON = {
  escort: { foes: [['blade', -3, 2, 3], ['blade', 4, 0, 2]], chief: ['brute', 'lead', '带队镖头'] },
  fort: { foes: [['blade', -3, 2, 3], ['archer', 4, -1, 2], ['thug', 0, 4, 2]], chief: ['brute', 'lead', '赤沙头目'] },
  poison: { foes: [['poison', -3, 2, 3], ['assassin', 4, 0, 2], ['poison', 0, 4, 1]], chief: ['poison', 'lead', '五毒管事'] },
};
/** 事件里动手的人，每拨 [种类, 相对 x, 相对 z] */
export const SQUADS = {
  escort: [['blade', 2.6, 1], ['blade', -2.6, 1.2], ['brute', .4, -2.6]],
  fort: [['blade', 2.6, 1], ['thug', -2.6, 1.2], ['archer', .4, -3.4]],
  poison: [['poison', 2.8, 1], ['assassin', -2.6, 1.2], ['poison', .4, -3.2]],
};

/** 主线换了当家的人，各家强弱跟着变，只算一次 */
export const TURNS = [
  { id: 'poison', main: 8, force: { poison: -18 }, news: () => '花想容败走，五毒执事接了门户。五毒门不再给血衣楼供药。' },
  {
    id: 'fort', main: 10, force: { fort: -18 },
    extra: s => s.flags.spare ? { force: { escort: 10 }, bond: { escort: 1 } } : { grudge: { fort: 3 } },
    news: s => s.flags.spare ? '雷震天带人回朔北，改行走镖，与威远镖局结了盟。剩下的人跟了矿头，仍叫赤沙寨。'
      : '雷震天见了官，残部归了矿头，仍叫赤沙寨。寨里的人都记着是谁送他去的。',
  },
];

const ENVOY = {
  escort: { sheet: 'escort', name: '威远镖师' }, fort: { sheet: 'blade', name: '赤沙来人' },
  poison: { sheet: 'youth', name: '五毒门人', dye: [.72, .98, .7, 0] },
};
export const envoyOf = id => ENVOY[id];

const N = id => FORCES[id].name;
/** 事件。e.a 是来找你的一家，e.b 是对头，e.site 是相争的营地，w 是局势（见 game/realm.js 的 view）。
 *  when 返回 { a, b, site, map } 或 null；choices 里 assault 去清营地、fight 就地动手、clues 查线索、need 花费；
 *  out 是结果，force、bond、grudge 可以写 a、b 或势力名，camp 写归谁；auto 是你不管时的结果 */
export const EVENTS = {
  seize: {
    title: '营寨易手', kind: '争营', rest: 3,
    when: w => {
      // 手里营地少的先动手，一样多才看谁强。头一回争的总是竹寨，离青溪最近。
      const held = f => CAMP_IDS.filter(k => w.camp[k] === f).length;
      const list = (w.first ? ['zhuzhai'] : ['zhuzhai', 'wudu']).map(site => {
        const b = w.camp[site]; if (!b || w.truce) return null;
        const a = w.rank.filter(f => f !== b && w.force[f] >= 30).sort((p, q) => held(p) - held(q))[0]; return a && { a, b, site, map: CAMPS[site].map };
      }).filter(Boolean);
      return list[w.pick(list.length)];
    },
    intro: e => [`${N(e.a)}看中了${N(e.b)}手里的${CAMPS[e.site].name}，人已经到了山口。`, '「寨里守得紧，还缺个能打头阵的。少侠站哪边？」'],
    ask: e => `${N(e.a)}想夺${CAMPS[e.site].name}，${N(e.b)}不肯让。`,
    stay: e => '两家自己打，强的一家得营地。',
    choices: [
      { text: e => `替${N(e.a)}攻寨`, hint: e => `营地归${N(e.a)}，${N(e.b)}记仇`, assault: true,
        out: e => ({ camp: 'a', force: { a: 8, b: -10 }, bond: { a: 2 }, grudge: { b: 2 }, silver: 90, line: `你替${N(e.a)}打下${CAMPS[e.site].name}，寨门换了旗号。` }) },
      { text: e => `替${N(e.b)}把人拦下`, hint: e => `营地不变，${N(e.a)}记仇`, fight: { by: 'a', waves: 2 },
        out: e => ({ force: { a: -8, b: 4 }, bond: { b: 2 }, grudge: { a: 2 }, silver: 90, line: `你在山口拦下${N(e.a)}，${CAMPS[e.site].name}仍归${N(e.b)}。` }) },
    ],
    auto: (e, w) => w.contest(e.a, e.b, 1.2)
      ? { camp: 'a', force: { a: 4, b: -6 }, line: `${N(e.a)}趁夜夺了${CAMPS[e.site].name}，${N(e.b)}的人退下山去。` }
      : { force: { a: -5, b: 2 }, line: `${N(e.a)}攻${CAMPS[e.site].name}不下，折了人手，退了回去。` },
  },
  mine: {
    title: '私矿断粮', kind: '取舍',
    when: w => {
      if (w.camp.kuang !== 'fort' || w.force.fort > 52) return null;
      const b = w.rank.find(f => f !== 'fort'); return { a: 'fort', b, site: 'kuang', map: 'fort' };
    },
    sprite: { sheet: 'porter', name: '矿上的伙夫' },
    intro: e => ['矿上三天没开火，伙夫背着空米袋蹲在路边。', `「没有粮，弟兄们就守不住。${N(e.b)}的人早在山下等着了。」`],
    ask: e => `赤沙寨缺粮，${N(e.b)}等着接手私矿。`,
    stay: () => '赤沙寨再弱下去，私矿可能换主。',
    choices: [
      { text: () => '出六十两买粮送去', hint: () => '矿还是赤沙寨的，他们记你的情', need: { silver: 60 },
        out: () => ({ force: { fort: 9 }, bond: { fort: 2 }, ore: { shutie: 3 }, line: '你买粮送上私矿，矿上重新开火，挑了几块好铁回你。' }) },
      { text: e => `带${N(e.b)}的人夺矿`, hint: e => `私矿归${N(e.b)}，赤沙寨记仇`, assault: true, ally: 'b',
        out: e => ({ camp: 'b', force: { b: 8, fort: -10 }, bond: { b: 2 }, grudge: { fort: 2 }, silver: 120, line: `你带${N(e.b)}的人上了私矿，炉子换了东家。` }) },
    ],
    auto: (e, w) => w.contest(e.b, 'fort', .9)
      ? { camp: 'b', force: { b: 4, fort: -6 }, line: `私矿断了粮，守矿的散了一半，${N(e.b)}接了手。` }
      : { force: { fort: -4 }, line: '矿上的人宰了拉车的骡子，硬撑过这一旬。' },
  },
  herb: {
    title: '洞口采药', kind: '护人',
    when: w => w.stock < 46 ? { a: 'escort', b: 'poison', site: 'wudu', map: 'valley' } : null,
    sprite: { sheet: 'picker', name: '采药女' },
    intro: () => ['药行断了货，采药女背着篓子在谷口来回走。', '「好药都长在洞口那一片。五毒门的人守着，我不敢过去。」'],
    ask: () => '药行缺药，五毒门不许人进洞口一带采药。',
    stay: () => '采药女自己去碰运气，多半空手而回。',
    choices: [
      { text: () => '护她采完这一篓', hint: () => '药行补货，五毒门记仇', fight: { by: 'poison', waves: 2 },
        out: () => ({ stock: 16, force: { poison: -5 }, herbBond: 2, grudge: { poison: 2 }, herbs: 3, line: '你护着采药女满载而回，青溪药行补了一批货。' }) },
      { text: () => '劝她回去，替五毒门守住洞口', hint: () => '五毒门记情，药价难降', bond: 'poison',
        out: () => ({ stock: -8, force: { poison: 5 }, bond: { poison: 2 }, meds: { clear: 2 }, line: '采药女空着篓子下了山。五毒门托人给你送来两丸解毒丹。' }) },
    ],
    auto: (e, w) => w.contest('escort', 'poison', 1)
      ? { stock: 8, line: '镖局派人陪采药女走了一趟，药行收了半篓药。' }
      : { stock: -6, line: '采药女在洞口被拦了回来，药行又少一批货。' },
  },
  captive: {
    title: '镖师被扣', kind: '救人',
    when: w => {
      const site = CAMP_IDS.find(k => w.camp[k] && w.camp[k] !== 'escort' && !w.friend[w.camp[k]]);
      return site && (w.lost > 0 || w.force.escort < 50) ? { a: 'escort', b: w.camp[site], site, map: CAMPS[site].map } : null;
    },
    intro: e => ['镖师的胳膊吊在胸前，说话还带着喘。', `「周平落在${CAMPS[e.site].name}，${N(e.b)}开价八十两。镖局眼下拿不出人，也拿不出钱。」`],
    ask: e => `${N(e.b)}在${CAMPS[e.site].name}扣了一名镖师。`,
    stay: () => '镖局凑钱赎人，人手更紧。',
    choices: [
      { text: e => `闯${CAMPS[e.site].name}救人`, hint: e => `营地空出来，${N(e.b)}记仇`, assault: true,
        out: e => ({ camp: null, force: { escort: 6, b: -8 }, bond: { escort: 3 }, grudge: { b: 2 }, fact: ['saved', 'escort'], silver: 70, line: '你闯进营里救出周平。他说这条命往后记在你名下。' }) },
      { text: () => '出八十两赎人', hint: e => `人回来了，${N(e.b)}得了银子`, need: { silver: 80 },
        out: () => ({ force: { escort: 3, b: 4 }, bond: { escort: 2 }, fact: ['saved', 'escort'], line: '银子过了手，周平自己走下山来，脚上少了一只鞋。' }) },
    ],
    auto: e => ({ force: { escort: -2, b: 2 }, line: `镖局凑了银子把人赎回，${N(e.b)}得了好处。` }),
  },
  well: {
    title: '井水发苦', kind: '查访',
    when: w => w.force.poison >= 44 ? { a: 'escort', b: 'poison', map: 'town' } : null,
    sprite: { sheet: 'granny', name: '打水的阿婆' },
    intro: () => ['几个街坊围在水桶边，谁也不肯先喝。', '「北边的井水这两天发苦。昨晚有人看见生面孔，在镇上转了三处地方。」'],
    ask: () => '有人在青溪镇的井里试药。',
    stay: () => '镇上人自己淘井，药行贴进去不少药材。',
    clues: [
      { x: 4, z: -30, name: '北市水井', say: '井沿上有一圈青色的粉末，还没干透。来人是从河边提水时顺手撒的。' },
      { x: -24.5, z: 7, name: '渡口石阶', say: '石阶缝里塞着半截草纸，包过药，闻着发苦。船家说那人往西边磨坊去了。' },
      { x: -30, z: -32.6, name: '西头磨坊', say: '草垛里缩着个五毒门的少年，怀里抱着记水色的小册子。「执事叫我记的，我没想害人……」' },
    ],
    choices: [
      { text: () => '答应去查', hint: () => '镇上三处地方，最后决定抓还是放', clues: true },
    ],
    verdict: [
      { text: () => '交给药行处置', hint: () => '药行记情，五毒门记仇',
        out: () => ({ stock: 8, force: { poison: -9 }, herbBond: 2, grudge: { poison: 2 }, silver: 70, line: '少年供出解药方子，井水清了。药行凑了一份谢银。' }) },
      { text: () => '让他淘净井水再走', hint: () => '五毒门记情，药行贴些药材',
        out: () => ({ stock: -4, bond: { poison: 2 }, fact: ['boy', 'poison'], line: '少年淘了一夜的井，天亮前走了。井沿上多了一包解毒的药粉。' }) },
    ],
    auto: () => ({ stock: -9, force: { poison: 2 }, line: '街坊自己淘了井，药行贴进去半柜子药材。' }),
  },
  parley: {
    title: '茶桌说和', kind: '人情',
    when: w => {
      const list = FORCE_IDS.filter(f => w.bond[f] >= 1).sort((p, q) => w.bond[q] - w.bond[p]);
      return list.length > 1 && !w.truce ? { a: list[0], b: list[1], map: 'town' } : null;
    },
    intro: e => [`${N(e.a)}和${N(e.b)}都来了人，茶碗摆了两排，谁也不先坐。`, '「两边都认你这张脸。你说个章程，我们听听。」'],
    ask: e => `${N(e.a)}和${N(e.b)}想找个两边都认的中人。`,
    stay: () => '没有中人，这桌茶多半喝不成。',
    choices: [
      { text: () => '出三十两茶钱，劝两家停手', hint: () => '两旬之内没有人攻营', need: { silver: 30 },
        out: e => ({ truce: 2, bond: { a: 1, b: 1 }, line: `${N(e.a)}和${N(e.b)}喝了你的茶，约好停手两旬。` }) },
      { text: e => `偏帮${N(e.a)}`, hint: e => `${N(e.a)}占便宜，${N(e.b)}记仇`,
        out: e => ({ force: { a: 7, b: -5 }, bond: { a: 2 }, grudge: { b: 2 }, line: `${N(e.b)}的人摔了茶碗，说这笔账也有你一份。` }) },
      { text: () => '两头各收一份谢礼，什么也不说', hint: () => '得银一百二十两，两家都记仇',
        out: e => ({ silver: 120, grudge: { a: 1, b: 1 }, line: `茶凉了才散。${N(e.a)}和${N(e.b)}对了账，发现你收了两份礼。` }) },
    ],
    auto: (e, w) => w.roll(7) < .35 ? { truce: 1, line: `${N(e.a)}和${N(e.b)}自己谈拢了，这一旬不动手。` }
      : { force: { a: -2, b: -2 }, line: `${N(e.a)}和${N(e.b)}不欢而散，茶摊赔了六只碗。` },
  },
  mercy: {
    title: '头目求饶', kind: '恩怨', first: true,
    when: w => w.fallen ? { a: w.fallen.by, b: w.fallen.by, site: w.fallen.site, map: CAMPS[w.fallen.site].map } : null,
    sprite: { sheet: 'raider', name: '落单的头目' },
    intro: e => [`${CAMPS[e.site].name}的头目拄着半截刀坐在路边，是你上回打散的那一个。`, '「要杀要剐随你。我只求一碗水。」'],
    ask: e => `你打散了${CAMPS[e.site].name}，头目落了单。`,
    stay: e => `他自己走回${N(e.a)}。`,
    choices: [
      { text: () => '给他水，让他走', hint: e => `${N(e.a)}记情，日后有人还你`,
        out: e => ({ bond: { a: 2 }, fact: ['spared', e.a], line: '头目喝完水，把碗倒扣在石头上，冲你抱了抱拳。' }) },
      { text: () => '送去见官', hint: e => `得赏银九十两，${N(e.a)}记仇`,
        out: e => ({ silver: 90, force: { a: -6 }, grudge: { a: 2 }, line: `头目进了衙门，${N(e.a)}少了一条臂膀。` }) },
      { text: () => '荐他去镖局', hint: () => '镖局多一名好手，往后助你攻营', need: { silver: 40 },
        out: () => ({ force: { escort: 6 }, bond: { escort: 1 }, fact: ['recruit', 'escort'], line: '沈镖头看了他的手，留他管马。他第一天就把马鞍全修了一遍。' }) },
    ],
    auto: e => ({ force: { a: 3 }, line: `落单的头目走回${N(e.a)}，又拉起一队人。` }),
  },
  bounty: {
    title: '悬赏到你头上', kind: '恩怨', first: true,
    when: w => {
      const a = [['poison', REALM.hostile, 'valley'], ['fort', REALM.hunted, 'fort'], ['escort', REALM.hostile, 'grove']].find(([f, n]) => w.grudge[f] >= n);
      return a ? { a: a[0], b: FORCE_IDS.find(f => f !== a[0] && w.bond[f] >= 2) || null, map: a[2] } : null;
    },
    intro: e => [`路边树上钉着你的画像，画得不大像，价钱却写得清楚。出榜的是${N(e.a)}。`, '「画上这位，说的就是你吧？」树后有人慢慢站了起来。'],
    ask: e => `${N(e.a)}出钱买你的人头。`,
    stay: e => `${N(e.a)}的声势更盛，旧怨还在。`,
    choices: [
      { text: () => '揭了榜，跟他们打', hint: () => '打赢消去四点旧怨', fight: { by: 'a', waves: 2 },
        out: e => ({ force: { a: -5 }, grudge: { a: -4 }, silver: 80, line: `你揭下画像，打退了来领赏的人。${N(e.a)}不再提这张榜。` }) },
      { text: (e, w) => `花${w.amends(e.a)}两撤榜`, hint: () => '消去三点旧怨，下回更贵', amends: true,
        out: () => ({ line: '银子送到，画像当晚就撤了下来。' }) },
      { text: e => `请${N(e.b)}出面说和`, hint: e => `消去三点旧怨，用掉${N(e.b)}一点交情`, if: e => !!e.b,
        out: e => ({ bond: { b: -1 }, grudge: { a: -3 }, line: `${N(e.b)}的人去喝了一顿酒，${N(e.a)}撤了榜。` }) },
    ],
    auto: e => ({ force: { a: 3 }, line: `你的画像在路口挂了一旬，${N(e.a)}又多了几个来投奔的人。` }),
  },
  cargo: {
    title: '红货借道', kind: '取舍',
    when: w => w.bond.fort >= 1 && w.camp.zhuzhai ? { a: 'fort', b: 'escort', map: 'grove' } : null,
    intro: () => ['三只箱子盖着草席，抬箱子的人都把手按在刀上。', '「一点货，天亮前过林子。少侠只当没看见，这一百五十两是你的。」'],
    ask: () => '赤沙寨有一批来路不正的货要过听竹林。',
    stay: () => '货照样过去，赤沙寨得利。',
    choices: [
      { text: () => '收钱，转过身去', hint: () => '得银一百五十两，镖局记仇',
        out: () => ({ silver: 150, force: { fort: 8 }, bond: { fort: 1 }, grudge: { escort: 1 }, line: '红货过了竹林。沈镖头认出箱子上的封条，是他们丢的那一趟。' }) },
      { text: () => '把箱子截下来', hint: () => '得银和锻材，赤沙寨记深仇', fight: { by: 'fort', waves: 2 },
        out: () => ({ silver: 120, ore: { tuangang: 1, shutie: 2 }, force: { fort: -8 }, bond: { escort: 2 }, grudge: { fort: 3 }, line: '你截下三只箱子，镖局认回了自己的货。' }) },
      { text: () => '答应下来，转头报给镖局', hint: () => '镖局记情，赤沙寨起疑',
        out: () => ({ force: { fort: -6, escort: 5 }, bond: { escort: 2 }, grudge: { fort: 1 }, line: '镖局在林子口等着，红货一箱没少地拿了回来。' }) },
    ],
    auto: () => ({ force: { fort: 5, escort: -2 }, line: '一批红货夜里过了竹林，赤沙寨发了笔小财。' }),
  },
  ring: {
    title: '擂台定寨', kind: '比武',
    when: w => {
      if (w.truce || !w.camp.kuang) return null;
      const b = w.camp.kuang, a = w.rank.find(f => f !== b);
      return Math.abs(w.force[a] - w.force[b]) <= 14 ? { a, b, site: 'kuang', map: 'fort' } : null;
    },
    intro: e => [`${N(e.a)}和${N(e.b)}在枯井边划了个圈，输的一家让出私矿。`, '「各出一人，点到为止。我们这边还缺个压阵的。」'],
    ask: e => `${N(e.a)}和${N(e.b)}约好比武，赌的是私矿。`,
    stay: () => '两家各出一人，胜者得矿。',
    choices: [
      { text: e => `替${N(e.a)}上场`, hint: e => `赢了私矿归${N(e.a)}`, fight: { by: 'b', one: 3.4 },
        out: e => ({ camp: 'a', truce: 2, force: { a: 5, b: -4 }, bond: { a: 2 }, silver: 110, line: `你替${N(e.a)}赢下擂台，${N(e.b)}按约让出私矿。` }) },
      { text: e => `替${N(e.b)}上场`, hint: e => `赢了私矿仍归${N(e.b)}`, fight: { by: 'a', one: 3.4 },
        out: e => ({ truce: 2, force: { b: 5, a: -4 }, bond: { b: 2 }, silver: 110, line: `你替${N(e.b)}守住擂台，私矿没有换手。` }) },
      { text: e => `押五十两，赌${N(e.a)}赢`, hint: () => '赢了得一百二十两', need: { silver: 50 },
        out: (e, w) => w.contest(e.a, e.b, 1)
          ? { camp: 'a', truce: 2, silver: 120, force: { a: 3, b: -3 }, line: `${N(e.a)}赢了擂台，私矿换手，你的注也赢了。` }
          : { truce: 2, force: { b: 3, a: -3 }, line: `${N(e.b)}守住擂台，你的五十两打了水漂。` } },
    ],
    auto: (e, w) => w.contest(e.a, e.b, 1)
      ? { camp: 'a', truce: 2, force: { a: 3, b: -3 }, line: `${N(e.a)}赢了擂台，私矿按约换手，两家停手两旬。` }
      : { truce: 2, force: { b: 3, a: -3 }, line: `${N(e.b)}守住擂台，两家停手两旬。` },
  },
};
