// 江湖阅历：七张地图探索进度、全局四十条事迹（战斗/武学搭配/游历/生计），以及称号与衣服颜色奖赏。
// 称号与衣服颜色只做外观展示，不加任何属性。

import { BYWAYS } from './byways.js';
import { MAP_IDS } from './maps.js';
import { ENCOUNTERS } from './encounters.js';
import { FISH } from './fishing.js';
import { SIDE } from './side.js';

export const DEED_CATS = [
  ['combat', '战斗'],
  ['combo', '武学搭配'],
  ['travel', '游历'],
  ['life', '生计'],
];

/** 七张地图的箱、药、首领总数与地标定义，和 maps.js、wilds.js 对得上，由「阅历」检查 */
export const MAP_META = {
  town: {
    chests: ['t1'], herbs: 1, boss: null,
    landmarks: [
      { id: 'town_tavern', name: '青溪酒肆', x: -17, z: -7.2, r: 5 },
      { id: 'town_dock', name: '青溪渡口', x: -19, z: 7.5, r: 5 },
      { id: 'town_smithy', name: '南岸铁匠铺', x: 29, z: 24, r: 5.5 },
    ],
  },
  grove: {
    chests: ['g1', 'g2', 'g3', 'g4', 'g5'], herbs: 10, boss: 'ghost',
    landmarks: [
      { id: 'grove_shrine', name: '竹林口小碑', x: -42.6, z: 4.5, r: 5 },
      { id: 'grove_bridge', name: '溪上木桥', x: 8, z: -.4, r: 5.5 },
      { id: 'grove_camp', name: '竹林东营', x: 42, z: -4, r: 6 },
      { id: 'grove_rest', name: '竹庐', x: 28.4, z: 66.2, r: 5 },
    ],
  },
  valley: {
    chests: ['v1', 'v2', 'v3', 'v4'], herbs: 12, boss: 'duniang',
    landmarks: [
      { id: 'valley_cottage', name: '回春草庐', x: -15, z: -11.5, r: 5.5 },
      { id: 'valley_falls', name: '瀑布潭畔', x: 11, z: -10, r: 6 },
      { id: 'valley_east', name: '谷东药田', x: 35, z: -2, r: 6 },
      { id: 'valley_rest', name: '溪边茶座', x: 53.6, z: -9.6, r: 5 },
    ],
  },
  fort: {
    chests: ['f1', 'f2', 'f3', 'f4'], herbs: 5, boss: 'chief',
    landmarks: [
      { id: 'fort_gate', name: '赤沙寨门', x: 18, z: -5.4, r: 6 },
      { id: 'fort_hall', name: '聚义厅前', x: 20, z: -14.6, r: 6 },
      { id: 'fort_rest', name: '枯井', x: 60.6, z: 24, r: 5 },
    ],
  },
  temple: {
    chests: ['s1', 's2', 's3', 's4', 's5', 's6'], herbs: 9, boss: 'luohan',
    landmarks: [
      { id: 'temple_gate', name: '少室山门', x: 0, z: 17.4, r: 6 },
      { id: 'temple_yard', name: '罗汉前院', x: 0, z: 2, r: 7 },
      { id: 'temple_hall', name: '藏经阁前', x: 0, z: -13, r: 6 },
      { id: 'temple_rest', name: '山泉', x: -46.6, z: -10.6, r: 5 },
    ],
  },
  wudang: {
    chests: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'], herbs: 9, boss: 'xie',
    landmarks: [
      { id: 'wudang_stone', name: '云台试剑石', x: -6, z: 6, r: 6 },
      { id: 'wudang_arena', name: '论剑台畔', x: 8, z: -5.4, r: 6 },
      { id: 'wudang_hall', name: '三清殿前', x: 18, z: -15, r: 6 },
      { id: 'wudang_rest', name: '松风石桌', x: 48.2, z: -11.2, r: 5 },
    ],
  },
  snow: {
    chests: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'], herbs: 8, boss: 'master',
    landmarks: [
      { id: 'snow_lake', name: '寒山冰湖', x: -6, z: 4, r: 6 },
      { id: 'snow_peak', name: '血衣楼台', x: 20, z: -14.6, r: 6.5 },
      { id: 'snow_rest', name: '猎户小屋', x: 62.6, z: 25.8, r: 5 },
    ],
  },
};

/** 每张地图关联的支线（按主要发生地归类，供阅历统计完成度） */
export const MAP_SIDES = {
  town: ['letter', 'blade', 'flag', 'sugar', 'ironshoulder'],
  grove: ['hunter', 'tale_bamboo_flute', 'tale_tea_smuggle'],
  valley: ['dregs', 'spring', 'steps', 'forty8', 'tale_bitter_root', 'tale_wine_jar'],
  fort: ['hundred', 'bloodsaber', 'badges', 'tale_salt_cart', 'tale_banner_ash'],
  temple: ['questions', 'stair', 'tale_bell_crack', 'tale_night_sutra'],
  wudang: ['purple', 'sixveins', 'master', 'tale_cloud_ink', 'tale_sword_sheath'],
  snow: ['ninefold'],
};

for (const [id, path] of Object.entries(BYWAYS)) {
  const info = MAP_META[id];
  info.chests.push(path.chest[0]);
  info.herbs += path.herbs.length;
  info.landmarks.push({ id: id + '_trail', name: path.name, x: path.zone[0], z: path.zone[1], r: 5.5 });
  MAP_SIDES[id].push('road_' + id);
}

/** 衣服颜色表（仅改变主角衣身染色，不加属性，偏向旧布与矿物色） */
export const DEED_DYES = {
  dye_town:   { name: '秋杏衫',   dye: [.84, .73, .58, .72] },
  dye_grove:  { name: '竹青衣',   dye: [.60, .74, .61, .78] },
  dye_valley: { name: '桃溪袍',   dye: [.82, .67, .69, .72] },
  dye_fort:   { name: '赤沙褐',   dye: [.80, .61, .50, .78] },
  dye_temple: { name: '暮钟缁',   dye: [.75, .67, .52, .75] },
  dye_wudang: { name: '云青道服', dye: [.60, .71, .80, .78] },
  dye_snow:   { name: '寒山雪氅', dye: [.74, .79, .88, .72] },
  dye_t10:    { name: '青衫客',   dye: [.63, .73, .70, .75] },
  dye_t20:    { name: '玄墨劲装', dye: [.54, .56, .60, .82] },
  dye_t30:    { name: '绛霞长袍', dye: [.82, .56, .53, .80] },
  dye_t40:    { name: '千山素雪', dye: [.84, .82, .76, .75] },
};

/** 每张图走满的奖赏：称号、修为、衣服颜色 */
export const MAP_REWARDS = {
  town:   { title: '青溪旧友', sp: 1, dye: 'dye_town' },
  grove:  { title: '竹影听风', sp: 1, dye: 'dye_grove' },
  valley: { title: '杏林春暖', sp: 1, dye: 'dye_valley' },
  fort:   { title: '沙场遗铁', sp: 1, dye: 'dye_fort' },
  temple: { title: '少室闻钟', sp: 1, dye: 'dye_temple' },
  wudang: { title: '云海问道', sp: 1, dye: 'dye_wudang' },
  snow:   { title: '寒山踏雪', sp: 1, dye: 'dye_snow' },
};

/** 每攒够十条事迹的阶梯奖赏 */
export const DEED_TIERS = [
  { need: 10, title: '初入江湖客', sp: 1, dye: 'dye_t10' },
  { need: 20, title: '名动青溪',   sp: 1, dye: 'dye_t20' },
  { need: 30, title: '纵横七境',   sp: 2, dye: 'dye_t30' },
  { need: 40, title: '剑隐千山',   sp: 2, dye: 'dye_t40' },
];

const BOSS_KINDS = ['ghost', 'duniang', 'chief', 'luohan', 'xie', 'master'];
const chestCount = s => Object.keys(s.flags || {}).filter(k => k.startsWith('chest_') && s.flags[k]).length;
const encDoneCount = s => ENCOUNTERS.filter(e => s.enc?.done?.[e.id]).length;
const sideDoneCount = s => Object.keys(SIDE).filter(id => s.side?.[id]?.done).length + (s.flags?.granny ? 1 : 0);
const st = s => s.deeds?.stat || {};

/** 全局四十条事迹（战斗 10、武学搭配 10、游历 10、生计 10） */
export const DEEDS = [
  // ---- 战斗（10） ----
  { id: 'c_first_win',    cat: 'combat', name: '初试锋芒', desc: '击败第一名对手。',                   test: s => (st(s).kills || 0) >= 1 },
  { id: 'c_kill_30',      cat: 'combat', name: '百战不殆', desc: '累计击败三十名敌人。',               test: s => (st(s).kills || 0) >= 30 },
  { id: 'c_parry_5',      cat: 'combat', name: '听劲化锋', desc: '实战弹反成功五次。',                 test: s => (st(s).parries || 0) >= 5 },
  { id: 'c_nohit_boss',   cat: 'combat', name: '滴水不漏', desc: '一场不挨打胜过任意一位首领。',       test: s => (st(s).perfectBoss || 0) >= 1 || Object.values(s.best || {}).some(b => (b?.clean || 0) >= 1) },
  { id: 'c_boss_all',     cat: 'combat', name: '尽败群雄', desc: '胜过江湖全部六位首领。',             test: s => BOSS_KINDS.every(k => (s.book?.foes?.[k]?.wins || 0) >= 1) },
  { id: 'c_boss_mastery', cat: 'combat', name: '了然于胸', desc: '对任意一位首领胜过三次补全心得。',   test: s => BOSS_KINDS.some(k => (s.book?.foes?.[k]?.wins || 0) >= 3) },
  { id: 'c_arena_5',      cat: 'combat', name: '初登论剑', desc: '论剑台连战至第五阵。',               test: s => (s.arenaBest || 0) >= 5 },
  { id: 'c_arena_10',     cat: 'combat', name: '剑压云台', desc: '论剑台连战至第十阵。',               test: s => (s.arenaBest || 0) >= 10 },
  { id: 'c_bounty_1',     cat: 'combat', name: '揭榜除恶', desc: '完成一次官差悬赏并领赏。',           test: s => (st(s).bounties || 0) >= 1 },
  { id: 'c_lv_15',        cat: 'combat', name: '登堂入室', desc: '自身境界修炼至第十五重。',           test: s => (s.lv || 1) >= 15 },

  // ---- 武学搭配（10） ----
  { id: 'm_finish_1',     cat: 'combo',  name: '趁虚而入', desc: '成功施展一次破绽收尾。',             test: s => Object.keys(st(s).finishers || {}).length >= 1 },
  { id: 'm_finish_3_one', cat: 'combo',  name: '三收定局', desc: '一场交手中用三种不同收尾结束战斗。', test: s => (st(s).maxFightFinishes || 0) >= 3 },
  { id: 'm_finish_all',   cat: 'combo',  name: '破绽通明', desc: '累计打出全部八种破绽收尾。',         test: s => Object.keys(st(s).finishers || {}).length >= 8 },
  { id: 'm_pair_1',       cat: 'combo',  name: '招随势转', desc: '触发一次武学互相接应变化。',         test: s => Object.keys(st(s).pairs || {}).length >= 1 },
  { id: 'm_pair_all',     cat: 'combo',  name: '环环相扣', desc: '三种武学互相接应变化皆触发过。',     test: s => Object.keys(st(s).pairs || {}).length >= 3 },
  { id: 'm_reso_1',       cat: 'combo',  name: '内外相生', desc: '亲自使出一种内功共鸣。',             test: s => Object.keys(s.book?.links || {}).length >= 1 },
  { id: 'm_reso_6',       cat: 'combo',  name: '融会贯通', desc: '亲自使出六种不同共鸣。',             test: s => Object.keys(s.book?.links || {}).length >= 6 },
  { id: 'm_skills_12',    cat: 'combo',  name: '博采众长', desc: '习得十二门不同武学。',               test: s => Object.keys(s.skills || {}).length >= 12 },
  { id: 'm_inners_4',     cat: 'combo',  name: '气海兼修', desc: '习得四门不同内功。',                 test: s => Object.keys(s.inners || {}).length >= 4 },
  { id: 'm_sets_3',       cat: 'combo',  name: '三套成竹', desc: '在武学窗口配齐三组套路。',           test: s => (s.sets?.list || []).filter(Boolean).length >= 3 },

  // ---- 游历（10） ----
  { id: 't_maps_all',     cat: 'travel', name: '踏遍七境', desc: '走遍青溪至寒山全部七张地图。',       test: s => MAP_IDS.every(m => (s.seen || []).includes(m)) },
  { id: 't_chests_5',     cat: 'travel', name: '顺手开匣', desc: '打开五只木匣。',                     test: s => chestCount(s) >= 5 },
  { id: 't_chests_all',   cat: 'travel', name: '寸匣不留', desc: '打开江湖全部三十二只木匣。',           test: s => chestCount(s) >= 32 },
  { id: 't_enc_5',        cat: 'travel', name: '路上多事', desc: '了结三件野外一次性奇遇。',           test: s => encDoneCount(s) >= 3 },
  { id: 't_enc_18',       cat: 'travel', name: '见多识广', desc: '了结九件野外一次性奇遇。',           test: s => encDoneCount(s) >= 9 },
  { id: 't_enc_all',      cat: 'travel', name: '十八奇遇', desc: '了结全部十八件野外一次性奇遇。',     test: s => encDoneCount(s) >= ENCOUNTERS.length },
  { id: 't_side_5',       cat: 'travel', name: '侠骨热肠', desc: '了结五件江湖支线。',                 test: s => sideDoneCount(s) >= 5 },
  { id: 't_side_15',      cat: 'travel', name: '义满江湖', desc: '了结十五件江湖支线。',               test: s => sideDoneCount(s) >= 15 },
  { id: 't_people_10',    cat: 'travel', name: '广结善缘', desc: '在见闻录记下十位江湖人物。',         test: s => Object.keys(s.book?.people || {}).length >= 10 },
  { id: 't_main_end',     cat: 'travel', name: '寒山雪霁', desc: '走完十七步主线归来青溪。',           test: s => (s.main || 0) >= 17 },

  // ---- 生计（10） ----
  { id: 'l_herb_all',     cat: 'life',   name: '遍识百草', desc: '十种药材皆采过或收过。',             test: s => Object.keys(st(s).herbKinds || {}).length >= 10 },
  { id: 'l_fish_1',       cat: 'life',   name: '初试垂纶', desc: '在水边钓上第一尾鱼。',               test: s => (st(s).fishCaught || 0) >= 1 || Object.keys(s.fish?.caught || {}).length >= 1 },
  { id: 'l_fish_10',      cat: 'life',   name: '四水渔客', desc: '累计钓过十种不同的鱼。',             test: s => Object.keys(s.fish?.caught || {}).length >= 10 },
  { id: 'l_fish_rare',    cat: 'life',   name: '稀有水鲜', desc: '钓上任意一种难得珍鱼。',             test: s => Object.keys(s.fish?.caught || {}).some(id => FISH[id]?.rare) },
  { id: 'l_meal_1',       cat: 'life',   name: '鲜鱼入馔', desc: '在青溪酒肆烹食一次鱼菜。',           test: s => (st(s).meals || 0) >= 1 },
  { id: 'l_escort_1',     cat: 'life',   name: '镖行千里', desc: '成功护送一趟威远镖局药车。',         test: s => (s.escorts || 0) >= 1 },
  { id: 'l_forge_1',      cat: 'life',   name: '炉火纯青', desc: '锻造过任意兵器或护具。',             test: s => (st(s).forged || 0) >= 1 || Object.values(s.weapons || {}).some(v => v > 0) },
  { id: 'l_craft_1',      cat: 'life',   name: '丹炉试手', desc: '炼制或备齐过续断膏等精炼丹药。',     test: s => (st(s).crafted || 0) >= 1 || Object.values(s.meds || {}).some(v => v > 0) },
  { id: 'l_silver_1000',  cat: 'life',   name: '囊中丰裕', desc: '随身银两达到一千两。',               test: s => (s.silver || 0) >= 1000 },
  { id: 'l_weapons_6',    cat: 'life',   name: '兵器满架', desc: '收藏六件不同兵器。',                 test: s => Object.keys(s.weapons || {}).length >= 6 },
];
