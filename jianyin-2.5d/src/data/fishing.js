// 钓鱼（顺水而得）：四处水边各两个钓点，每处四种常鱼与一种难得珍鱼，可在酒肆卖鱼或烹菜

export const FISHING_RULE = {
  waitMin: 1.2,
  waitMax: 2.6,
  biteWindow: 2.6,
  start: 30,            // 提竿时已收了三成
  pull: 24,             // 绿的时候按住，每秒收多少（满 100 起鱼）
  slack: 4,             // 绿的时候不按，鱼往回拖
  calm: [1.5, .5],      // 鱼歇着的秒数：底数 + 随机
  surge: [.75, .3],     // 鱼猛挣的秒数：底数 + 按鱼的力气加
  strain: 115,          // 红的时候还按着，线每秒绷紧多少（满 100 断线）
  ease: 90,             // 其余时候线每秒松多少
  rareChance: .16,
};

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
  town_crucian: { map: 'town', name: '青溪鲫鱼', price: 12, diff: .9, note: '喜栖缓流浅草间，秋后腹肥，最宜切姜清炖。' },
  town_dace:    { map: 'town', name: '宽鳍鱲',   price: 15, diff: 1.0, note: '体侧泛青红细纹，成群游在清溪石砾上方。' },
  town_loach:   { map: 'town', name: '溪泥鳅',   price: 10, diff: .85, note: '伏于驳岸淤泥缝里，阴雨前最爱浮头觅食。' },
  town_perch:   { map: 'town', name: '青溪鳜',   price: 22, diff: 1.25, note: '常藏身石桥桩下伺机扑食，咬钩力道很猛。' },
  town_silver:  { map: 'town', name: '秋水银鱼', price: 52, diff: 1.5, rare: true, note: '通体透明如细针，只在秋高水清时掠过渡口。' },

  // 听竹林
  grove_chub:     { map: 'grove', name: '竹溪白条', price: 14, diff: .95, note: '性急爱跃出水面，见竹叶落水也会追着啄。' },
  grove_goby:     { map: 'grove', name: '石爬子',   price: 16, diff: 1.0, note: '胸鳍宽厚能吸附溪石，专拣急流背水处藏身。' },
  grove_catfish:  { map: 'grove', name: '溪涧土鲶', price: 20, diff: 1.2, note: '长须无鳞，白天蜷在竹根暗洞里，傍晚才出洞。' },
  grove_carp:     { map: 'grove', name: '青竹草鱼', price: 24, diff: 1.25, note: '啃食落入溪中的嫩竹芽与水草，拉线耐力很足。' },
  grove_mandarin: { map: 'grove', name: '墨斑鳜',   price: 64, diff: 1.55, rare: true, note: '背脊花纹深如浓墨，藏在竹影最密处的深潭里。' },

  // 回春谷
  valley_bitterling: { map: 'valley', name: '彩鳑鲏', price: 16, diff: .95, note: '身披淡青粉光，借溪蚌产卵，花溪浅湾随处可见。' },
  valley_bream:      { map: 'valley', name: '花溪团鲂', price: 22, diff: 1.15, note: '身阔背厚，常在瀑布下游回水处慢悠悠游弋。' },
  valley_eel:        { map: 'valley', name: '石缝溪鳗', price: 28, diff: 1.35, note: '身滑如油，中钩后会死命往石头缝里钻。' },
  valley_barbel:     { map: 'valley', name: '桃花鱼',   price: 26, diff: 1.2, note: '春落桃花时最肥美，爱贴着落花水面吞食浮虫。' },
  valley_golden:     { map: 'valley', name: '金线鲃',   price: 78, diff: 1.6, rare: true, note: '体侧隐有金线，常年潜居瀑布潭底暗泉旁，极难上钩。' },

  // 寒山雪岭
  snow_minnow:   { map: 'snow', name: '寒溪柳根鱼', price: 22, diff: 1.05, note: '耐得住冰下严寒，肉细刺少，雪岭猎户常烤着吃。' },
  snow_trout:    { map: 'snow', name: '细鳞鲑',     price: 30, diff: 1.3, note: '只在清冷山涧活水里生长，挣扎起来翻腾极急。' },
  snow_grayling: { map: 'snow', name: '山溪茴鱼',   price: 34, diff: 1.35, note: '背鳍高展如旗，刚出水时带着一股清淡草香。' },
  snow_burbot:   { map: 'snow', name: '冰潭江鳕',   price: 38, diff: 1.4, note: '越冷越活跃，天寒结冰时反而游近岸边觅食。' },
  snow_icefish:  { map: 'snow', name: '冰湖哲罗鱼', price: 110, diff: 1.75, rare: true, note: '寒山冰湖里的霸主，力大如牛，稍不松线便会崩断鱼丝。' },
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
