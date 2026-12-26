// 青溪镇的日常：时段、路人去处、闲聊对答、摊子交互与杂货货单

/** 十分钟一轮（秒），随存档时间走，不改画面明暗 */
export const TOWN_CYCLE = 600;

export const TOWN_PERIODS = [
  { id: 'morning', name: '晨市' },
  { id: 'noon', name: '午后' },
  { id: 'evening', name: '傍晚' },
];

export function townPeriod(time = 0) {
  const k = ((time % TOWN_CYCLE) + TOWN_CYCLE) % TOWN_CYCLE;
  const idx = Math.min(2, Math.floor((k / TOWN_CYCLE) * TOWN_PERIODS.length));
  return { ...TOWN_PERIODS[idx], index: idx };
}

/** 茶摊回内力比例与下限（每次进镇一次） */
export const TEA_HEAL = { ratio: .35, min: 30 };

/** 可交互的摊位 */
export const TOWN_STALLS = [
  { id: 'tea', name: '茶摊', label: '茶摊喝碗茶', x: -31.4, z: -1.1 },
  { id: 'grocer', name: '杂货摊', label: '逛杂货摊', x: -38.4, z: -.9 },
];

/** 镖局院里练功木桩位置：可试招、可挂破绽，不掉东西也不涨修为 */
export const TOWN_DUMMY = { x: 27.2, z: -6.8, name: '练功木桩' };

/** 杂货摊货单：[类别, 物品id, 所需主线步数, 价格倍率(可省略)] */
export const GROCER_STOCK = [
  ['ore', 'shengtie', 0],
  ['ore', 'niupi', 0],
  ['herb', 'gancao', 0],
  ['herb', 'sanqi', 0],
  ['ore', 'shutie', 4],
  ['herb', 'rendong', 4],
  ['herb', 'xuduan', 4],
  ['ore', 'shengqi', 7],
  ['herb', 'gusuibu', 7],
  ['herb', 'fuling', 10],
  ['herb', 'zirantong', 10],
  ['herb', 'shizhi', 10],
  ['ore', 'cansi', 13],
  ['herb', 'huangjing', 13],
];

/** 镇上十二名路人：早聚西市，午聚茶摊，晚回南岸 */
export const TOWN_FOLK = [
  {
    id: 'lady', sprite: 'lady', name: '赏秋的娘子',
    spots: { morning: [-36.2, 1.8, 2.0], noon: [-28.4, 1.4, 1.6], evening: [-15.2, 25.0, 2.0] },
  },
  {
    id: 'flower', sprite: 'girl', name: '卖花姑娘',
    spots: { morning: [-33.6, 2.2, 1.8], noon: [1.6, 7.4, 1.8], evening: [-21.4, 25.0, 1.8] },
  },
  {
    id: 'porter', sprite: 'porter', name: '挑夫',
    spots: { morning: [-26.2, 1.6, 2.0], noon: [-34.6, 1.5, 1.5], evening: [-7.6, 25.0, 2.0] },
  },
  {
    id: 'youth', sprite: 'youth', name: '镇上后生',
    spots: { morning: [-40.4, 1.8, 1.8], noon: [-31.4, 2.1, 1.5], evening: [3.2, 24.8, 1.8] },
  },
  {
    id: 'wife', sprite: 'picker', name: '南岸的妇人',
    spots: { morning: [-35.8, 3.2, 1.5], noon: [-5.8, 7.2, 1.8], evening: [-11.4, 25.0, 1.8] },
  },
  {
    id: 'clerk', sprite: 'youth', name: '药铺伙计', dye: [.84, .95, .82, 0],
    spots: { morning: [5.4, -14.6, 1.6], noon: [-25.6, 1.2, 1.6], evening: [5.4, -14.6, 1.6] },
  },
  {
    id: 'teagirl', sprite: 'herbgirl', name: '采茶阿妹',
    spots: { morning: [-29.0, .9, 1.4], noon: [-28.8, -.4, 1.2], evening: [-24.6, 24.8, 1.6] },
  },
  {
    id: 'oldman', sprite: 'elder', name: '买米的老伯', dye: [.92, .88, .78, 0],
    spots: { morning: [-23.4, 1.6, 1.6], noon: [26.8, 1.8, 1.8], evening: [21.6, 24.8, 1.6] },
  },
  {
    id: 'aunt', sprite: 'granny', name: '河边阿嫂', dye: [.88, .92, .86, 0],
    spots: { morning: [-8.8, 7.2, 1.8], noon: [-1.4, -14.8, 1.6], evening: [-2.4, 25.0, 1.8] },
  },
  {
    id: 'waiter', sprite: 'keeper', name: '跑堂小二', dye: [.94, .88, .8, 0],
    spots: { morning: [-16.2, 1.8, 1.8], noon: [-6.4, 1.6, 2.0], evening: [-16.2, 1.8, 1.8] },
  },
  {
    id: 'peddler', sprite: 'porter', name: '货郎', dye: [.86, .84, .96, 0],
    spots: { morning: [28.4, 1.8, 2.0], noon: [25.6, 7.2, 2.0], evening: [36.2, 25.0, 1.6] },
  },
  {
    id: 'pupil', sprite: 'girl', name: '书院童子', dye: [.82, .9, 1, 0],
    spots: { morning: [-10.8, -14.6, 1.5], noon: [-10.8, -14.6, 1.5], evening: [-18.4, 25.0, 1.6] },
  },
];

/** 路人之间的头顶闲聊：[甲说, 乙答] */
export const TOWN_CHATS = {
  morning: [
    ['今早的嫩笋新鲜，称两把？', '来二斤，再搭把葱。'],
    ['听说竹林东头不太平。', '少往那边走就是。'],
    ['早起过桥，露水重得很。', '去茶摊喝碗热茶暖暖。'],
    ['杂货摊今儿上了新料。', '一会儿顺路瞧瞧。'],
  ],
  noon: [
    ['这碗秋茶泡得真香。', '走累了歇脚正好。'],
    ['白老郎中的药最稳妥。', '街坊都认他的方子。'],
    ['河风吹着倒凉快。', '再坐半盏茶工夫。'],
    ['晌午太阳大，慢些走。', '不急，喝完茶再动身。'],
  ],
  evening: [
    ['收摊啦，今儿卖得还成。', '明早西市再见。'],
    ['南岸炉火还没熄呢。', '老陈活计多，手艺好。'],
    ['炊烟起来了，回家做饭。', '快走，别让家里等。'],
    ['渡口的船都靠岸了。', '天擦黑，谁还过河呀。'],
  ],
};
