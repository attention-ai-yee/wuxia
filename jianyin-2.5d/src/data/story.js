import { owing } from './favor.js';
import { TRAVELERS, greeting } from './roadTales.js';
// 人物、主线、对话。台词与奖励都在这里；主线进度在 save.main，支线独立保存
import { POST } from './post.js';
import { SKILLS, INNER, WEAPONS, JADES, INNER_SRC, reachWord } from './arts.js';
import { board, describe as bountyText } from '../game/orders.js';
import { MAP_IDS } from './maps.js';
import { cargoList } from './escort.js';
import { REALM } from './realm.js';
import { stayNight } from '../game/realm.js';
import { newsFor } from './scenes.js';
import { chatFor, scholarRumour } from './chatter.js';
import { takeAny } from '../game/materials.js';
import { addMedicine } from '../game/medicine.js';

const drugs = s => ['pill', 'pill5', ...(s.lv >= 5 ? ['pill2'] : []), ...(s.lv >= 10 ? ['pill3'] : [])];

/** 陆书生听来的传闻：武学下落、野外奇遇与四处钓鱼 */
function rumour(g) { return scholarRumour(g); }

export const NPC = {
  ...TRAVELERS,
  escortguard: { name: '受伤的镖师', sheet: 'escort', role: '威远镖局' }, keeper: { name: '顾掌柜', sheet: 'keeper', role: '青溪酒肆' }, escortmaster: { name: '沈镖头', sheet: 'escort', role: '威远镖局' }, smith: { name: '老陈', sheet: 'guard', role: '南岸铁匠铺' }, elder: { name: '白老郎中', sheet: 'elder', role: '上街药铺' },
  scholar: { name: '陆书生', sheet: 'scholar', role: '上街书摊' }, granny: { name: '采药阿婆', sheet: 'granny', role: '古井边' }, ferryman: { name: '船家', sheet: 'porter', role: '青溪渡' }, board: { name: '悬赏官差', sheet: 'youth', role: '悬赏榜' },
  doctor: { name: '苏女医', sheet: 'doctor', role: '回春草庐' }, duan: { name: '段公子', sheet: 'scholar', role: '潭边饮酒', dye: [.95, .9, .7, 0] }, abbot: { name: '扫地老僧', sheet: 'elder', role: '少室山', dye: [.9, .82, .7, 0] }, monk: { name: '知客弟子', sheet: 'hero', role: '少室山', dye: [.95, .7, .3, 1] },
  taoist: { name: '清虚道长', sheet: 'elder', role: '武当', dye: [.72, .86, 1, 0] }, post: { name: '驿夫', sheet: 'porter', role: '驿站', dye: [1, .9, .74, 0] }, arena: { name: '论剑执事', sheet: 'lady', role: '论剑台', dye: [.85, .95, 1, 0] },
};
export const HERO = '沈行舟';
/** 主线。type: talk 找人 / kill 击败若干 / boss 首领 / herb 采药 */
export const MAIN = [
  { map: 'town', type: 'talk', to: 'keeper', title: '半块玉', text: '去青溪酒肆，向顾掌柜打听师父的下落' },
  { map: 'town', type: 'talk', to: 'elder', title: '故人之托', text: '出酒肆往东，上大石阶，去药铺找白老郎中' },
  { map: 'town', type: 'talk', to: 'escortmaster', title: '镖局旧剑', text: '去威远镖局见沈镖头，取师父留下的剑' },
  { map: 'grove', type: 'kill', n: 8, title: '竹影藏刀', text: '从镇东进听竹林，击退劫匪' },
  { map: 'grove', type: 'boss', to: 'ghost', title: '鬼手杜三更', text: '在竹林东头击败杜三更' },
  { map: 'valley', type: 'talk', to: 'doctor', title: '血衣令', text: '令牌上有毒。过石桥往南，去回春谷找苏女医' },
  { map: 'valley', type: 'herb', n: 3, title: '三味青草', text: '在回春谷采三株草药解毒' },
  { map: 'valley', type: 'boss', to: 'duniang', title: '五毒门', text: '毒源在谷东。找出毒娘子' },
  { map: 'valley', type: 'talk', to: 'duan', title: '潭边饮酒人', text: '到潭边找段公子问问令牌' },
  { map: 'fort', type: 'boss', to: 'chief', title: '赤沙落日', text: '穿过听竹林向东，闯赤沙寨，击败雷震天' },
  { map: 'temple', type: 'talk', to: 'abbot', title: '一封旧信', text: '信上提到少室山。出镇西，拜访扫地老僧' },
  { map: 'temple', type: 'boss', to: 'luohan', title: '罗汉堂试武', text: '在前殿广场接受圆觉首座的考校' },
  { map: 'temple', type: 'talk', to: 'abbot', title: '易筋经', text: '回去见扫地老僧' },
  { map: 'wudang', type: 'boss', to: 'xie', title: '云海问剑', text: '由少室山东路上武当，与白衣剑谢孤鸿一战' },
  { map: 'wudang', type: 'talk', to: 'taoist', title: '真相', text: '听清虚道长说完那段往事' },
  { map: 'snow', type: 'boss', to: 'master', title: '寒山血衣', text: '过武当后山，上寒山雪岭，面对血衣楼主' },
  { map: 'town', type: 'talk', to: 'keeper', title: '归来', text: '回青溪镇，把半块玉交给顾掌柜' },
];
export const END = MAIN.length;
/** 地图一开始就能随意走，只有寒山雪岭要先胜过守山的谢孤鸿（主线第 14 步） */
export const UNLOCK = { town: 0, grove: 0, valley: 0, fort: 0, temple: 0, wudang: 0, snow: 14 };
/** 各地敌人最低多少重，和 maps.js 的 lv 一致；最高见 rules.js 的 LEVEL.top */
export const DANGER = { town: 0, grove: 1, valley: 5, fort: 9, temple: 13, wudang: 17, snow: 21 };

const S = (...t) => t.map(x => Array.isArray(x) ? { who: x[0], say: x[1] } : { say: x });
const me = t => ['me', t];

/** 返回 { pages, choices }。choices: [文字, 回调] */
export function talk(g, id) {
  const s = g.save, m = MAIN[s.main], go = () => g.advance(), leave = ['告辞', null];
  const main = m?.type === 'talk' && m.to === id && m.map === g.map.id;
  if (main) switch (s.main) {
    case 0: return { pages: S('沈少侠？你师父陆长风三个月前来过。喝了一夜的酒，留下半块玉，说若你寻来，便叫你回去。', me('他去了哪里？'), '出镇往东，进了听竹林。那以后林子里就不太平，天天有人劫道。', '你若执意要找，先去上街药铺见白老，出门往东，那道大石阶上去就是。你师父有东西托他转交。', '桌上这几瓶金创药，带着。'), done: () => { g.give({ pill: 3, silver: 30 }); go(); } };
    case 1: return { pages: S('你的罗汉拳是陆长风教的吧。架子正，火候还欠些。', '老夫认了四十年穴道，救人用它，保命也用它。你师父走前托我，把这手「点穴」教给你。', '人被封了穴，气血不通，这时再使重手，一分力抵得上两分。先铺垫，后收尾，别一上来就拼命。', me('多谢前辈。')), done: () => { g.learn('dianxue'); go(); g.tip('skill'); } };
    case 2: return { pages: S('陆大侠押在我这儿的，是一口剑，名叫青锋。', '走镖的人没有什么高明剑法，只有一招「燕子抄水」。贴着地掠过去，划一道就走，不缠斗。', '镖车在听竹林被劫了两回，我的人不敢再走。少侠若要进林，烦请顺手清一清路。', me('分内之事。')), done: () => { g.giveWeapon('iron'); g.learn('chaoshui'); go(); g.tip('weapon'); } };
    case 5: return { pages: S('别碰那块令牌！', '上面淬了五毒门的「碧磷砂」。你已经中毒了，自己没觉得手指发麻么？', '谷里长着解毒的草，采三株来，我替你拔毒。小心些，近来谷中有蒙面人出没。'), done: go };
    case 8: return { pages: S('血衣令……这东西该烧掉的。', me('公子认得？'), '血衣楼收买亡命之徒，令牌换人头。赤沙寨的雷震天是他们在青溪的钱袋子。要查，就从他查起。', '雷震天的刀沉，等他出手再闪。'), done: go };
    case 10: return { pages: S('施主手里那封信，老僧认得字迹。陆长风，三十年前在藏经阁抄过经。', me('信里说「少室山债未清」，是什么意思？'), '他抄走了一卷不该抄的东西。', '老僧可以都告诉你。但寺里有寺里的规矩，先去前殿，过了圆觉那一关再说。'), done: () => { go(); } };
    case 12: return { pages: S('好。圆觉三十年没输过了。', '陆长风抄走的是「北冥神功」残篇。此功吸人内力，练到深处，便分不清自己是谁。', '他自知有错，所以把你送走，又四处寻压制之法。最后一次有人见他，是在武当。', '这部「易筋经」你带走。它能护住心脉。若真到了那一步，你要比他更清醒。'), done: () => { g.learnInner('yijin'); go(); g.tip('inner'); } };
    case 14: return { pages: S('谢孤鸿守在这里，就是不想让人过后山。他和你一样，是陆长风的徒弟。', me('师父……就是血衣楼主？'), '陆长风练功走火，清醒的时候少，发狂的时候多。血衣楼是他发狂时建的，谢孤鸿守山，是他清醒时求的。', '这是「太极心法」。圆转如意，借力打力，正是北冥神功的克星。', '你若还想学「太极剑」，待定下心神后再来云台试剑。去吧，后山的路开了。'), done: () => { g.learnInner('taijixin'); go(); } };
    case 16: if (s.flags.homeEnd) return { pages: S('回来了？……门外那个，怎么不进来？', me('他说没有脸见你。'), ['master', '……掌柜的，还有酒么？'], '有。先把三十年前的账结了。', ['master', '身上没带钱。只有这半块玉。'], '玉我收着。钱慢慢还，后院正好缺个洗碗的。', '行舟，你也坐。三十年前他说要带我去看寒山的雪。看这样子，雪是他一个人看够了。', '往后有什么打算？镖局缺人，悬赏榜天天换，武当的论剑台也开了。江湖这么大，慢慢走，记得回来吃饭。'), done: () => { g.give({ silver: 800 }); go(); g.ending(); } };
      return { pages: S('回来了？……你师父呢？', me('他让我把这半块玉还给你。他说，欠你的酒钱，下辈子再算。'), '……这个老混账。', '三十年前他说要带我去看寒山的雪。罢了，雪你替我看过了，也一样。', '往后有什么打算？镖局缺人，悬赏榜天天换，武当的论剑台也开了。江湖这么大，慢慢走。'), done: () => { g.give({ silver: 800 }); go(); g.ending(); } };
  }
  const day = everyday(g, id, leave), line = chatFor(id, s) || newsFor(id, s); if (line) day.pages = S(line);
  if (id==='elder' && owing(s)) {
    day.pages=S('药行托我捎句话，路上多亏有你。这几瓶金创药收好。');
    day.choices.splice(-1,0,['领取药行谢礼',()=>g.ui.medicineGift()]);
  }
  return g.quests.decorate(id, day);
}

function everyday(g, id, leave) {
  if (TRAVELERS[id]) return { pages: S(greeting(id, g.save)), choices: [leave] };
  const s = g.save;
  const shop = (t, list) => [t, () => g.ui.shop(t, list)];
  switch (id) {
    case 'keeper': return { pages: S(s.main >= END ? '老位子给你留着呢。' : '江湖路远，累了就回来坐坐。'), choices: [['歇一晚（回满气血内力，存档）', () => g.rest()], ...(s.main >= REALM.unlock ? [['住到下一旬（江湖往前走一旬）', () => stayNight(g)]] : []), shop('买酒菜', ['pill', 'wine']), ['烹鱼与卖鱼', () => g.ui.openFishKitchen()], ['打听江湖风闻', () => g.ui.roadNews(true)], leave] };
    case 'elder': return { pages: S('药材都是苏丫头从谷里送来的，放心用。'), choices: [['炼药', () => g.ui.pharmacy()], shop('买药', drugs(s)), ['买药材', () => g.ui.herbShop()], ['卖掉身上的药材', () => g.sellHerbs()], leave] };
    case 'escortmaster': return { pages: S(s.main > 4 ? '竹林太平多了。只是镖车照旧要有人押，少侠可愿走一趟？' : '竹林不清，镖车不敢动啊。'), choices: s.main > 4 ? [...cargoList(s).map(([id, c]) => [`${c.tag}：${c.name}${c.time ? '（限时）' : ''}`, () => g.startEscort(id)]), leave] : [leave] };
    case 'smith': return { pages: S('兵器这东西，三分看料，七分看火候。'), choices: [shop('看看兵器', ['hunt', 'wild', 'glove', 'lake', 'horn', ...(s.main >= 12 ? ['frost', 'iron_bow'] : []), ...(s.main >= 13 ? ['vajra'] : []), ...(s.main >= 15 ? ['heaven'] : []), ...(s.main >= END ? ['dragon', 'sunset'] : [])]), ['看看护具', () => g.ui.gearShop()], ['锻造', () => g.ui.forge()], leave] };
    case 'scholar': return { pages: S('真本从来不摆在街边卖。我这儿只有前人练功的批注，和一肚子道听途说。'), choices: [['打听武学下落', () => rumour(g)], shop('翻翻批注', ['note1', 'note2', 'note3']), leave] };
    case 'granny': return !s.flags.granny ? { pages: S('年轻人，眼神好不好使？我这老腰弯不下去啦。', '替我采四株草药来，我把老头子留下的玉佩给你，再教你一手扔石子的功夫。'), choices: [[s.herbs >= 4 ? '给她四株草药' : `还差几株（${s.herbs}/4）`, () => { if (s.herbs >= 4) { takeAny(s, 4); s.flags.granny = 1; if (s.tracked === 'granny') s.tracked = null; g.give({ item: 'jade_wind', silver: 40 }); g.learn('feihuang'); g.persist(true); } }], leave] } : { pages: S('那玉佩可还合用？老头子年轻时，走路带风哩。') };
    case 'ferryman': return { pages: S('我这条船只在镇前这段水上摆渡。', '要出远门，去镇东找驿夫，他那里有马。') };
    case 'board': return board(g);
    case 'doctor': return { pages: S(s.main > 6 ? '毒已经拔干净了。别逞强，伤了就来。' : s.main > 5 ? '先去采药，三株就够。' : '谷里近来不太平，东边别走太深。伤了就来找我。'), choices: [['请她疗伤', () => g.rest(true)], ['炼药', () => g.ui.pharmacy()], ['买药材', () => g.ui.herbShop()], shop('买药', drugs(s)), leave] };
    case 'duan': return { pages: S(s.main >= END ? '听说你把天捅了个窟窿？来，喝酒。' : s.main > 8 ? '剑气练得如何？配上寒性或者吸力的内功，另有一番味道。' : '花好，酒好，人嘛……还没到时候。') };
    case 'abbot': return { pages: S(s.main > 12 ? '内功是根，武学是叶。根换了，叶子的样子也会变。' : s.main > 10 ? '圆觉在前殿等你。' : '扫地，扫心地。') };
    case 'monk': return { pages: S('寺中弟子在前院练武，施主若想切磋，直接上前便是，点到为止。') };
    case 'taoist': return { pages: S('山上风大，云海倒是好看。') };
    case 'post': return { pages: S(POST.say[g.map.id]), choices: [['选去处', () => g.ui.atlas(true)], leave] };
    case 'arena': return { pages: S(`论剑台上不问来历，只问胜负。每五阵有一位高手压阵。${s.arenaBest ? `你最好的成绩是第 ${s.arenaBest} 阵。` : ''}`), choices: [['登台论剑', () => g.startArena()], leave] };
  }
  return { pages: S('……') };
}
export { bountyText };
/** 首领败后：台词与奖励 */
export const BOSS = {
  ghost: { open: '又来一个送死的。令牌在我手里，有本事来拿。', pages: [['ghost', '咳……令牌……血衣楼不会放过你……'], ['me', '血衣楼？']], reward: g => { g.give({ silver: 60 }); g.learn('huayu'); g.save.flags.token = 1; } },
  duniang: { open: '哪里来的俊俏郎君，陪姐姐玩玩？', pages: [['duniang', '你师父……也中过我的毒。他可比你能忍。']], reward: (g, from) => { g.give({ item: 'jade_heart', herbs: 2 }, from); } },
  chief: { open: '好胆！老子的刀，正缺人磨！', pages: [['chief', '痛快……刀给你。信……也给你。'], ['me', '（信上只有一行字：少室山债未清，勿念。是师父的笔迹。）']], reward: (g, from) => { g.giveWeapon('sand', from); g.learn('podao'); } },
  luohan: { open: '施主请。贫僧手重，得罪了。', pages: [['luohan', '好身手。这门「大力金刚指」，施主当得起。'], ['luohan', '再看贫僧脚下。前脚未落，后脚已起。这一式「踏水步」，能连避两招。']], reward: g => { g.learn('jingang'); g.give({ silver: 180 }); } },
  xie: { open: '师弟，回去吧。这条路，我守着就够了。', pages: [['xie', '……你比我强。那便由你去见他。'], ['xie', '这套剑，是他清醒时教我的。现在给你。']], reward: g => { g.learn('dugu'); if (!g.save.flags.studiedUlt) g.toast('绝技总诀已解锁，请在武学中研习','gold'); } },
  master: { open: '行舟……快走……不，既然来了，就把内力留下！', pages: [['master', '行舟？……是你啊。你长高了。'], ['me', '师父。'], ['master', '北冥这门功夫，错不在它。错在我想要的太多。你拿去，替我把它练正了。'], ['master', '还有，那半块玉……替我还给酒肆的掌柜。']], reward: (g, from) => { g.learnInner('beiming'); g.give({ item: 'jade_frost' }, from); } },
};
function note(g, id) { const n = +id.slice(-1); g.save.flags[id] = 1; g.save.sp += n; g.toast(`修为 +${n}`, 'gold'); }
export const GOODS = {
  pill: { name: '金创药', desc: '恢复 70 点气血。', price: 22, buy: g => { g.save.pill++; } }, pill5: { name: '金创药 ×5', desc: '一次备齐，划算些。', price: 95, buy: g => { g.save.pill += 5; } },
  pill2: { name: '续断膏', desc: '恢复 160 点气血。', price: 58, buy: g => addMedicine(g.save, 'pill2') }, pill3: { name: '九花玉露丸', desc: '恢复 320 点气血。', price: 130, buy: g => addMedicine(g.save, 'pill3') },
  wine: { name: '杏花酒', desc: '回满内力，三分钟内伤害 +10%。', price: 30, buy: g => { g.player.qi = g.stats.maxQi; g.buff('wine', 180, '杏花酒'); g.calc(); } },
note1: { name: '《拳经批注》', desc: '前人练功的心得。修为 +1。', price: 160, own: g => !!g.save.flags.note1, buy: g => note(g, 'note1') }, note2: { name: '《行气图解》', desc: '画得潦草，道理不差。修为 +2。', price: 480, own: g => !!g.save.flags.note2, buy: g => note(g, 'note2') }, note3: { name: '《剑隐手札》', desc: '不知何人所留。修为 +3。', price: 1100, own: g => !!g.save.flags.note3, buy: g => note(g, 'note3') },
};
export function good(id) {
  const d = GOODS[id]; if (d) return d;
  if (WEAPONS[id]) return { ...WEAPONS[id], own: g => id in g.save.weapons, buy: g => g.giveWeapon(id), sub: `攻击 +${WEAPONS[id].atk}　${reachWord(WEAPONS[id])}` }; const j = JADES[id]; return { ...j, own: g => g.save.jades.includes(id), buy: g => g.give({ item: id }) };
}
export { MAP_IDS };
