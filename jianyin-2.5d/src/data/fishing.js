// 钓鱼（顺水而得）：四处水边各两个钓点，每处四种常鱼与一种难得珍鱼，可在酒肆卖鱼或烹菜

export const FISHING_RULE = {
  castSpeed: 118,       // 蓄力抛竿摆动速度（每秒）
  castSweet: [76, 94],  // 深潭完美落竿金区（触发「落竿如针」）
  waitMin: 1.0,
  waitMax: 2.2,
  biteWindow: 2.4,
  perfectBite: .55,     // 咬钩前 0.55 秒提竿触发「神钩破水」
  start: 24,            // 普通提竿初始起鱼进度
  perfectCastBonus: 10, // 落竿如针初始进度加成
  perfectBiteBonus: 16, // 神钩破水初始进度加成
  zoneMax: 28,          // 简单鱼控鱼气圈宽度（0-100 轨）
  zoneMin: 21,          // 最难鱼王控鱼气圈宽度
  zoneAccel: 220,       // 按住向右控竿加速度
  zoneDrag: 205,        // 松手向左回落加速度
  zoneMaxV: 76,         // 控鱼气圈最大移速
  pullBase: 20,         // 套中鱼影时基础每秒起鱼进度
  pullStreakMax: 7,     // 连续套中额外增速上限
  loseProgress: 5.5,    // 脱出气圈时进度缓慢回落
  strainBase: 12,       // 脱出气圈基础线力增长
  strainDiff: 8,        // 难度线力系数
  strainSurge: 11,      // 鱼猛冲且脱圈时额外线力
  ease: 44,             // 套中鱼时线力回落速度
  qiFill: 34,           // 套中鱼时内劲蓄积速度（满 100 可抖竿破劲）
  joltProgress: 16,     // 抖竿破劲立即推进的起鱼进度
  joltEase: 36,         // 抖竿破劲卸去的线力
  joltStun: 1.25,       // 抖竿破劲定鱼秒数
  rareChance: .16,
  perfectRareChance: .30,
  streakRareStep: .03,
};

export const STYLE_LABEL = {
  calm: '稳游',
  dart: '疾窜',
  lurk: '突袭',
  king: '鱼王',
};

/** 鱼重格式化（单位：两，十两为一斤） */
export function formatWeight(liang) {
  const w = Math.max(1, Math.round(liang || 0));
  if (w < 10) return `${w}两`;
  const jin = Math.floor(w / 10);
  const rem = w % 10;
  return `${jin}斤${rem ? `${rem}两` : ''}`;
}

/** 四张水图各两个钓点（均位于干岸水边，避开桥头、出口与人物） */
export const FISH_SPOTS = [
  { id: 'town_1', face: -1, map: 'town',   name: '青溪北岸钓台', x: 2.5,  z: 7.6 },
  { id: 'town_2',   map: 'town',   name: '南岸柳荫水湾', x: 6.5,  z: 20.6 },
  { id: 'grove_1', face: -1,  map: 'grove',  name: '听竹东岸浅滩', x: 14.2, z: 4.6 },
  { id: 'grove_2', face: -1,  map: 'grove',  name: '竹林东溪回水', x: 11.2, z: -6.5 },
  { id: 'valley_1', map: 'valley', name: '瀑布西潭石畔', x: 11.5, z: -7.5 },
  { id: 'valley_2', face: -1, map: 'valley', name: '花溪东岸曲湾', x: 29.2, z: 15.0 },
  { id: 'snow_1', face: -1,   map: 'snow',   name: '冰湖北岸冰窟', x: -6.0, z: 4.2 },
  { id: 'snow_2',   map: 'snow',   name: '冰湖南岸雪畔', x: -5.5, z: 17.8 },
];

/** 二十种鱼：四地各四种常鱼 + 一种稀鱼，鱼名与习性贴合水土 */
export const FISH = {
  // 青溪镇
  town_crucian: { map: 'town', name: '青溪鲫鱼', price: 12, diff: .9, style: 'calm', shape: 'broad', wt: [6, 16], note: '喜栖缓流浅草间，秋后腹肥，最宜切姜清炖。' },
  town_dace:    { map: 'town', name: '宽鳍鱲',   price: 15, diff: 1.0, style: 'dart', shape: 'slim', wt: [3, 9], note: '体侧泛青红细纹，成群游在清溪石砾上方。' },
  town_loach:   { map: 'town', name: '溪泥鳅',   price: 10, diff: .85, style: 'calm', shape: 'long', wt: [3, 8], note: '伏于驳岸淤泥缝里，阴雨前最爱浮头觅食。' },
  town_perch:   { map: 'town', name: '青溪鳜',   price: 22, diff: 1.25, style: 'lurk', shape: 'perch', wt: [12, 28], note: '常藏身石桥桩下伺机扑食，咬钩力道很猛。' },
  town_silver:  { map: 'town', name: '秋水银鱼', price: 52, diff: 1.5, rare: true, style: 'king', shape: 'slim', wt: [4, 11], note: '通体透明如细针，只在秋高水清时掠过渡口。' },

  // 听竹林
  grove_chub:     { map: 'grove', name: '竹溪白条', price: 14, diff: .95, style: 'dart', shape: 'slim', wt: [4, 10], note: '性急爱跃出水面，见竹叶落水也会追着啄。' },
  grove_goby:     { map: 'grove', name: '石爬子',   price: 16, diff: 1.0, style: 'calm', shape: 'long', wt: [4, 10], note: '胸鳍宽厚能吸附溪石，专拣急流背水处藏身。' },
  grove_catfish:  { map: 'grove', name: '溪涧土鲶', price: 20, diff: 1.2, style: 'lurk', shape: 'long', wt: [14, 34], note: '长须无鳞，白天蜷在竹根暗洞里，傍晚才出洞。' },
  grove_carp:     { map: 'grove', name: '青竹草鱼', price: 24, diff: 1.25, style: 'lurk', shape: 'broad', wt: [18, 46], note: '啃食落入溪中的嫩竹芽与水草，拉线耐力很足。' },
  grove_mandarin: { map: 'grove', name: '墨斑鳜',   price: 64, diff: 1.55, rare: true, style: 'king', shape: 'perch', wt: [16, 38], note: '背脊花纹深如浓墨，藏在竹影最密处的深潭里。' },

  // 回春谷
  valley_bitterling: { map: 'valley', name: '彩鳑鲏', price: 16, diff: .95, style: 'calm', shape: 'broad', wt: [2, 6], note: '身披淡青粉光，借溪蚌产卵，花溪浅湾随处可见。' },
  valley_bream:      { map: 'valley', name: '花溪团鲂', price: 22, diff: 1.15, style: 'calm', shape: 'broad', wt: [14, 32], note: '身阔背厚，常在瀑布下游回水处慢悠悠游弋。' },
  valley_eel:        { map: 'valley', name: '石缝溪鳗', price: 28, diff: 1.35, style: 'lurk', shape: 'long', wt: [10, 26], note: '身滑如油，中钩后会死命往石头缝里钻。' },
  valley_barbel:     { map: 'valley', name: '桃花鱼',   price: 26, diff: 1.2, style: 'dart', shape: 'slim', wt: [8, 20], note: '春落桃花时最肥美，爱贴着落花水面吞食浮虫。' },
  valley_golden:     { map: 'valley', name: '金线鲃',   price: 78, diff: 1.6, rare: true, style: 'king', shape: 'king', wt: [12, 30], note: '体侧隐有金线，常年潜居瀑布潭底暗泉旁，极难上钩。' },

  // 寒山雪岭
  snow_minnow:   { map: 'snow', name: '寒溪柳根鱼', price: 22, diff: 1.05, style: 'calm', shape: 'slim', wt: [5, 13], note: '耐得住冰下严寒，肉细刺少，雪岭猎户常烤着吃。' },
  snow_trout:    { map: 'snow', name: '细鳞鲑',     price: 30, diff: 1.3, style: 'dart', shape: 'perch', wt: [14, 34], note: '只在清冷山涧活水里生长，挣扎起来翻腾极急。' },
  snow_grayling: { map: 'snow', name: '山溪茴鱼',   price: 34, diff: 1.35, style: 'dart', shape: 'perch', wt: [10, 24], note: '背鳍高展如旗，刚出水时带着一股清淡草香。' },
  snow_burbot:   { map: 'snow', name: '冰潭江鳕',   price: 38, diff: 1.4, style: 'lurk', shape: 'long', wt: [20, 48], note: '越冷越活跃，天寒结冰时反而游近岸边觅食。' },
  snow_icefish:  { map: 'snow', name: '冰湖哲罗鱼', price: 110, diff: 1.75, rare: true, style: 'king', shape: 'king', wt: [48, 120], note: '寒山冰湖里的霸主，力大如牛，稍不松线便会崩断鱼丝。' },
};

/** 酒肆烹鱼五道菜：同时只留一种食效，带固定时限 */
export const FISH_DISHES = {
  dish_soup: {
    name: '姜丝鲫鱼汤', map: 'town', cost: 6, dur: 180,
    desc: '三分钟内步履轻快（移速 +15%）。',
    effect: { speed: .15 },
  },
  dish_steamed: {
    name: '竹笋蒸溪鱼', map: 'grove', cost: 8, dur: 180,
    desc: '三分钟内气息悠长（内力回复 +35%）。',
    effect: { regen: .35 },
  },
  dish_broth: {
    name: '药草花溪鱼羹', map: 'valley', cost: 12, dur: 180,
    desc: '三分钟内温养经脉（气血缓慢回复，攻势微增）。',
    effect: { hpRegen: .012, dmg: .05 },
  },
  dish_hotpot: {
    name: '寒山红焖雪鱼', map: 'snow', cost: 15, dur: 180,
    desc: '三分钟内驱寒护体（减轻寒意迟滞，攻击 +8%）。',
    effect: { cold: .7, dmg: .08 },
  },
  dish_feast: {
    name: '鲜味珍鱼烩', rare: true, cost: 20, dur: 240,
    desc: '四分钟内身轻气足且御寒（移速 +12%、回气 +30%、御寒）。',
    effect: { speed: .12, regen: .30, cold: .6 },
  },
};

export function fishOfMap(mapId) {
  return Object.entries(FISH).filter(([, f]) => f.map === mapId);
}
