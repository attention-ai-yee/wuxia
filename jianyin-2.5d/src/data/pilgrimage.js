// 每派两块石头和一处守关，各留下两条心诀。头两块跟着出镇的路走。
export const STONES = [
  ['town', 6, -26, '北市井南', 'juqi', 'ningshen'],
  ['grove', -10.6, 72.2, '筏场路旁', 'guiyuan', 'yiqi'],
  ['valley', -26.5, .6, '药谷西口', 'shuangbu', 'xuanbing'],
  ['valley', 89.4, 37.8, '药渡断墙', 'lianhuan', 'bingying'],
  ['fort', -33, 13, '赤沙西道', 'huoyu', 'juyan'],
  ['fort', 39.5, 43.1, '旧窑西营', 'tuihuo', 'yujin'],
  ['temple', -11.1, 20.9, '山门石阶', 'huanjin', 'budong'],
  ['temple', 13.4, 72.1, '经道石祠', 'kaishan', 'qianjin'],
  ['wudang', 102, 24.3, '东崖桥头', 'jieli', 'qianyin'],
  ['wudang', 138, 30.5, '试剑台东', 'mianzhang', 'yuanrong'],
  ['snow', -28.4, 18.7, '冰湖西岸', 'tiegu', 'huajin'],
  ['snow', 42.8, 75.4, '雪道南端', 'nimai', 'daoliu'],
].map(([map, x, z, name, ...ids]) => ({ map, x, z, name, ids }));

export const GUARD_HEARTS = {
  liu: ['huti', 'changhong'], heng: ['hanmang', 'chegu'], huo: ['shunfeng', 'xiazhao'],
  jieseng: ['fanzhen', 'cuicheng'], qingfeng: ['liushi', 'boqian'], xuejian: ['jingtun', 'tonggui'],
};

export const RANK = ['未入门', '入门', '小成', '大成'];
export const PRACTICE = {
  slots: [1, 10, 18],
  chain: 3, rapid: 3, target: 3, twice: 2, brace: 6, close: 3, weak: .45,
  offSchool: .48, sunGap: 4, cold: 1, heavy: 26,
};

export const LESSONS = {
  chunyang: [
    '内力八成时，以满劲武学打中敌人。',
    '普攻第三下回气，四息内接满劲武学命中。',
    '以满劲武学接破绽收尾，打中首领。',
  ],
  yijin: [
    '攒足三重劲，以开碑一击打中敌人。',
    '用开碑一击打破敌人架势。',
    '正面接下首领重招，六息内开碑破其架势。',
  ],
  taijixin: [
    '弹反或贴身闪过后，借势反击命中。',
    '一战中连续三次借势反击命中，期间不受伤。',
    '弹反首领来招，借势一击以破绽收尾。',
  ],
  jiuyin: [
    '积满八重寒，用重手碎冰。',
    '一次碎冰伤到三人，含被打碎冰的敌人。',
    '一战内两度冻结同一首领，分别起重招打碎寒缚。',
  ],
  zixia: [
    '点燃敌人，退到三步半外以收尾招引爆。',
    '一次爆燃波及两名旁人。',
    '在六步外引爆首领身上的火种。',
  ],
  beiming: [
    '贴近到三步以内，命中吸取内力。',
    '气血四成半以下，连续三次吸到内力。',
    '在首领身上吸取内力，三息内贴身收尾。',
  ],
};

export function stones(m) {
  m.stones = STONES.filter(s => s.map === m.id);
  for (const s of m.stones) {
    if (!m.props.some(p => p.k === 'stone' && p.x === s.x && p.z === s.z)) m.add('stone', s.x, s.z);
    m.sight.push(s);
  }
}
