// 药材与锻材。名目、产地、用法取自史料，出处与核对情况见 docs/史料.md
/** 药材：在哪几张图长，买价；note 写给玩家看 */
export const HERBS = {
  gancao: { name: '甘草', price: 14, note: '根甜，入药最常见的一味。古人说它解百药毒，能调和诸药。' },
  sanqi: { name: '三七', price: 18, note: '又叫山漆。《本草纲目》说它止血定痛，刀箭伤嚼烂涂上，血就止住。' },
  rendong: { name: '忍冬', price: 18, note: '花初开是白的，过两三天变黄，所以又叫金银花。清热解毒。' },
  xuduan: { name: '续断', price: 20, note: '名字就是用处：接续折断的筋骨。《神农本草经》列为上品。' },
  gusuibu: { name: '骨碎补', price: 22, note: '附在老树和石壁上的蕨根。相传唐明皇见它能治骨折，赐了这个名字。' },
  fuling: { name: '茯苓', price: 24, note: '长在松根上，剥开里面雪白。安神，养气。' },
  huangjing: { name: '黄精', price: 26, note: '山中道士常吃的根茎，九蒸九晒，久服不饥。' },
  zirantong: { name: '自然铜', price: 26, ore: true, note: '一种金黄发亮的方块矿石，烧红醋淬后研末，散瘀接骨。' },
  shizhi: { name: '石脂水', price: 22, ore: true, note: '从地里渗出的黑油，沈括叫它石油。军中取作猛火油，水泼不灭。' },
  xuelian: { name: '雪莲', price: 70, rare: true, note: '生在雪线上，数年才开一回花。可以顶替任何一味药。' },
};
/** 每张图的药材，按地图上药丛的次序轮着长 */
export const HERB_MAP = {
  town: ['gancao'], grove: ['sanqi', 'rendong', 'gancao', 'sanqi', 'xuduan', 'rendong'], valley: ['sanqi', 'rendong', 'xuduan', 'gusuibu', 'rendong', 'gancao', 'sanqi'],
  fort: ['zirantong', 'shizhi', 'gancao', 'shizhi'], temple: ['fuling', 'gusuibu', 'xuduan'], wudang: ['huangjing', 'fuling', 'gusuibu'], snow: ['xuelian', 'xuelian'],
};

/** 锻材 */
export const ORES = {
  shengtie: { name: '生铁', price: 12, note: '刚出炉的铁，硬而脆，一敲就裂，做不了刀剑。' },
  shutie: { name: '熟铁', price: 18, note: '生铁化开后不停搅炒，去了杂质，软而韧，古人叫柔铁。' },
  tuangang: { name: '团钢', price: 0, note: '熟铁片束紧，生铁放在上面，入炉烧熔，再锤成一体。《梦溪笔谈》叫灌钢。' },
  bintie: { name: '镔铁', price: 190, note: '从波斯传来的好铁，磨光后现出雪花般的纹理，极锋利。' },
  niupi: { name: '熟牛皮', price: 16, note: '硝过的牛皮，结实柔软，做护腕、甲片和靴底。' },
  shengqi: { name: '生漆', price: 44, note: '割漆树得来。皮甲一层层髹上，防潮，也更坚硬。' },
  cansi: { name: '蚕丝', price: 110, note: '多层密织，箭头射进来会被丝裹住，不容易扎深。' },
};
/** 团钢的炼法：熟铁一份、生铁一份 */
export const SMELT = { out: 'tuangang', need: { shutie: 1, shengtie: 1 }, silver: 10 };
/** 第几锻用什么料：前三锻、中三锻、后三锻 */
export const FORGE_MATS = { weapon: ['shutie', 'tuangang', 'bintie'], gear: ['niupi', 'shengqi', 'cansi'] };
export const forgeNeed = (kind, plus) => FORGE_MATS[kind][Math.min(2, Math.floor(plus / 3))];
/** 敌人掉锻材：各图的常见料与好料，以及机会；首领必掉两份好料 */
export const ORE_DROP = {
  chance: .16, fine: .25, boss: 2,
  maps: { town: ['shengtie', 'shutie'], grove: ['shutie', 'niupi'], valley: ['niupi', 'shengqi'], fort: ['shengtie', 'tuangang'], temple: ['shutie', 'shengqi'], wudang: ['cansi', 'tuangang'], snow: ['cansi', 'bintie'] },
};
/** 铁匠铺卖的料，走到主线第几步才进货 */
export const ORE_SHOP = [['shengtie', 0], ['shutie', 0], ['niupi', 0], ['shengqi', 6], ['cansi', 10], ['bintie', 10]];
