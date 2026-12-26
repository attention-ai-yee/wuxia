// 路上的事（奇遇）：六张野外地图各六件一次性奇遇（共三十六件），另有十件可反复遇上。
// 不给武学与内功；报酬不超过同图一只木匣的两倍；至少八件带后续。

export const ENCOUNTER_RULE = {
  perVisit: 2,     // 每次进图最多出现几件
  repeatGap: 3,    // 可反复奇遇至少隔几次进图再出
  maxFoes: 4,      // 奇遇开打最多几人
  capByMap: { grove: 180, valley: 160, fort: 240, temple: 240, wudang: 300, snow: 360 },
};

/** 36 件一次性奇遇（每张野外图 6 件），含 10 件带后续的因果事件 */
export const ENCOUNTERS = [
  // ================= 听竹林（6） =================
  {
    id: 'g_escort', map: 'grove', x: -34, z: 6, minMain: 0,
    sprite: 'escort', name: '受伤的镖师', title: '竹林伤镖',
    intro: ['路边竹根下靠着一名威远镖师，肩头渗着血，怀里紧紧护着一只铁盒。', '「少侠留步……我叫周平，押货被劫了。若有金创药，可否救急？」'],
    choices: [
      { text: '赠他一瓶金创药', need: { pill: 1 }, flag: ['escort_saved', 'helped'], reward: { silver: 55, herbs: 1 },
        say: ['周平服下药，长舒一口气：「大恩不言谢！我在赤沙寨西坡石缝里藏了点盘缠，日后你在那儿见着我，定当相报。」'] },
      { text: '帮他包扎，不给药', flag: ['escort_saved', 'bandaged'], reward: { silver: 30 },
        say: ['你撕下布条替他勒住伤口。周平拱手道：「多谢少侠照应，这点碎银不成敬意。」'] },
      { text: '追问劫匪去向并搜查铁盒', fight: { foes: [['thug', 2.4, .8], ['blade', -2.2, 1.2]] }, reward: { silver: 95, ore: { shutie: 1 } },
        say: ['话音未落，竹丛后窜出两道黑影：「铁盒留下！」'], after: ['击退伏兵后，周平惭愧道谢，塞给你一包银两和熟铁。'] },
    ],
  },
  {
    id: 'g_peddler', map: 'grove', x: -16, z: 11, minMain: 0,
    sprite: 'porter', dye: [.86, .84, .96, 0], name: '被围的货郎', title: '货郎遇劫',
    intro: ['竹林岔口翻倒一只货担，货郎缩在担子后头，两名混混正伸手抢他的药包。', '「救命啊！这是送回青溪镇的货！」'],
    choices: [
      { text: '出手救下货郎', fight: { foes: [['thug', 2.2, .6], ['thug', -2, 1.1]] }, flag: ['peddler_saved', 'yes'], reward: { silver: 70, pill: 1 },
        say: ['混混骂咧咧地亮出短刀：「哪来的多管闲事！」'], after: ['货郎连连作揖：「恩公日后去青溪镇杂货摊，报我名号一律九折！到了回春谷我再好好谢你。」'] },
      { text: '掏二十两替他打发混混', need: { silver: 20 }, flag: ['peddler_saved', 'paid'], reward: { herbs: 2, ore: { shutie: 1 } },
        say: ['混混掂了掂银子转身走远。货郎感激涕零，塞给你几株药材，承诺镇上杂货摊往后给你九折。'] },
      { text: '趁乱捡两包散落的草药就走', flag: ['peddler_saved', 'looted'], reward: { herbs: 2, silver: 25 },
        say: ['你顺手抄起地上两包草药离开，背后只剩货郎的叹息。'] },
    ],
  },
  {
    id: 'g_chess', map: 'grove', x: -4, z: -9, minMain: 1,
    sprite: 'scholar', dye: [.88, .92, .84, 0], name: '石上棋客', title: '竹林残局',
    intro: ['一名青衫棋客坐在扁石前，面前摆着一盘只剩七子的围棋残局。', '「黑棋气紧，白棋虎口已成。少侠若肯落一子，输赢都有彩头。」'],
    choices: [
      { text: '弃边取中，扑入白棋眼位', flag: ['chess_met', 'sharp'], reward: { silver: 65, sp: 1 },
        say: ['棋客抚掌大笑：「好一招倒脱靴！少侠眼力过人，这局算我输。日后武当云台若再相逢，必请你续下全盘。」'] },
      { text: '稳守角地，先求活棋', flag: ['chess_met', 'steady'], reward: { silver: 45, pill: 1 },
        say: ['棋客颔首：「不贪不躁，倒像练内家拳的性子。这瓶药和碎银拿去润喉。」'] },
    ],
  },
  {
    id: 'g_box', map: 'grove', x: 21, z: 13, minMain: 2,
    sprite: 'youth', dye: [.92, .82, .72, 0], name: '争匣的汉子', title: '竹林争匣',
    intro: ['两伙人在溪东空地剑拔弩张，中间摆着一只上了铜锁的旧木匣。', '「这匣子是我们先寻到的！」「放屁，明明是从我们船上掉的！」'],
    choices: [
      { text: '帮穿青衣的船伙夺回木匣', fight: { foes: [['thug', 2.4, -.5], ['archer', 3.4, 1.2]] }, reward: { silver: 85, pill: 1 },
        say: ['另一伙人怒道：「敢插手，连你一块收拾！」'], after: ['船伙打开木匣分出一份谢礼，抱拳离去。'] },
      { text: '两伙人一看就不地道，一并拿下', fight: { foes: [['thug', 2.2, .4], ['blade', -2.2, .6], ['archer', 3.2, -1.2]] }, reward: { silver: 120, ore: { shutie: 1 } },
        say: ['两伙人竟临时联手扑了上来！'], after: ['两伙人作鸟兽散，你撬开木匣收下里面的银两与锻铁。'] },
      { text: '趁两边骂阵，顺手抱走木匣', reward: { silver: 90, herbs: 1 },
        say: ['你借竹影绕到石后，快手抄起木匣飞奔脱身，远远听见身后骂声一片。'] },
    ],
  },
  {
    id: 'g_woodcut', map: 'grove', x: 33, z: 6, minMain: 0,
    sprite: 'porter', dye: [.95, .9, .78, 0], name: '折斧的樵夫', title: '老竹折斧',
    intro: ['老樵夫对着一捆粗毛竹发愁，手里的柴斧崩了个大口子。', '「这几根十年老竹硬得像铁，少侠兵器利，肯帮老汉削断么？」'],
    choices: [
      { text: '拔刃替他劈开老竹', reward: { silver: 40, ore: { shengtie: 2 } },
        say: ['你运劲连劈数下，竹节应声而断。老樵夫喜笑颜开，把竹根下挖出的两块生铁硬塞给你。'] },
      { text: '给十两银子让他去南岸换把新斧', need: { silver: 10 }, reward: { herbs: 3 },
        say: ['老樵夫推辞不过，把背篓里刚采的三株草药全数相赠。'] },
    ],
  },
  {
    id: 'g_bell', map: 'grove', x: -39, z: 12, minMain: 1,
    sprite: 'lady', dye: [.86, .92, .96, 0], name: '寻铃的旅人', title: '竹畔铜铃',
    intro: ['一名妇人在竹丛里四处摸索，神色焦急：「家里孩子的长命铃掉在这片竹林了，少侠眼尖，帮着找找？」'],
    choices: [
      { text: '替她在竹根石缝细找一番', reward: { silver: 50, pill: 1 },
        say: ['你在青苔缝里摸出一枚小铜铃。妇人喜极而泣，把随身带的金创药和银两塞进你手里。'] },
      { text: '提醒她竹林东头危险，送她出林口', reward: { silver: 35, herbs: 2 },
        say: ['妇人点头称谢，临走把采来的两把草药留给你。'] },
    ],
  },

  // ================= 回春谷（6） =================
  {
    id: 'v_peddler_gift', map: 'valley', x: -27, z: 17, minMain: 2, followOf: 'g_peddler',
    sprite: 'porter', dye: [.86, .84, .96, 0], name: '来谷进药的货郎', title: '货郎重逢',
    intro: g => {
      const st = g.save.enc?.chain?.peddler_saved;
      if (st === 'yes' || st === 'paid') return ['正是先前在听竹林救下的那位货郎，挑着满担药草朝你笑。', '「恩公又见面啦！我收了批好料，一直留着想报答你。」'];
      if (st === 'looted') return ['挑着药担的货郎认出了你，脸色微变：「那天竹林里顺走我草药的，不就是你么？」'];
      return ['一名过路货郎在谷口歇脚，担子里装着药草与熟铁：「少侠要换点路上用的物件么？」'];
    },
    choices: [
      { text: '接下他的谢礼 / 买一份行囊药包', reward: { silver: 65, herbs: 2, ore: { shutie: 1 } },
        say: ['货郎爽快地塞给你一包好药材与碎银：「青溪镇杂货摊随时欢迎少侠！」'] },
      { text: '让他把多出的药草送去苏女医草庐', reward: { silver: 45, sp: 1 },
        say: ['货郎竖起大拇指：「少侠仁义！我这就送去草庐，这番心意老天都记着。」'] },
    ],
  },
  {
    id: 'v_herb_thief', map: 'valley', x: -18, z: 22, minMain: 1,
    sprite: 'youth', dye: [.76, .86, .68, 0], name: '抱药篮的采药童', title: '灵猴盗药',
    intro: ['草坡边一名采药童气喘吁吁地指着树影：「一只灰毛猴儿叼走了我两株忍冬，还把药篮踹翻了！」'],
    choices: [
      { text: '拿一株草药引猴儿放下药包', need: { herbs: 1 }, flag: ['monkey_fed', 'kind'], reward: { silver: 55, herbs: 3 },
        say: ['那猴儿嗅了嗅草药，乖乖把药包放下，临走冲你作了个揖，跃进桃林。采药童把多采的药分给你。'] },
      { text: '纵步追赶吓跑猴儿夺回药包', flag: ['monkey_fed', 'chased'], reward: { silver: 75, pill: 1 },
        say: ['你疾步截住去路，猴儿丢下药包吱吱逃走。采药童连声道谢，送你银两与伤药。'] },
    ],
  },
  {
    id: 'v_monk_fake', map: 'valley', x: -5, z: 6, minMain: 3,
    sprite: 'monk', dye: [.82, .76, .62, 0], name: '化缘的胖和尚', title: '真假化缘',
    intro: ['一名满面油光的和尚摇着木鱼拦在路中：「阿弥陀佛，贫僧乃少室山云游僧，施主印堂发暗，化三十两银子消灾如何？」'],
    choices: [
      { text: '拆穿他满嘴酒气，逼他现出原形', fight: { foes: [['thug', 2.2, .5], ['blade', -2.2, .8]] }, flag: ['fakemonk_exposed', 'beat'], reward: { silver: 110, pill: 1 },
        say: ['假和尚扯下僧袍抽出钢刀，唤出藏在花丛后的同伙：「不识抬举！」'], after: ['假和尚跪地求饶，发誓上少室山真去扫地赎罪，留下骗来的银子逃了。'] },
      { text: '给二十两打发他走', need: { silver: 20 }, flag: ['fakemonk_exposed', 'paid'], reward: { herbs: 2 },
        say: ['假和尚眉开眼笑地塞给你两把不知哪拔的草药，一溜烟跑得没影。'] },
      { text: '冷眼戳破后放他一条生路', flag: ['fakemonk_exposed', 'warned'], reward: { silver: 40, sp: 1 },
        say: ['假和尚被你一眼看穿底细，讪讪丢下一串铜钱，念叨着去少室山改过自新。'] },
    ],
  },
  {
    id: 'v_poison_well', map: 'valley', x: 4, z: 19, minMain: 3,
    sprite: 'picker', dye: [.74, .88, .74, 0], name: '发抖的采花人', title: '碧磷残毒',
    intro: ['一名采花人捂着发紫的手腕坐在路边：「刚碰了毒娘子留下的花枝，半条胳膊都没知觉了……」'],
    choices: [
      { text: '分他两株草药外敷解毒', need: { herbs: 2 }, reward: { silver: 90, pill: 1 },
        say: ['你嚼碎草药敷在伤口，紫气渐渐褪去。采花人感激不尽，奉上珍藏的碎银与金创药。'] },
      { text: '运内力替他逼出淤血', reward: { silver: 60, ore: { shengqi: 1 } },
        say: ['你以指点穴逼出毒血，采花人脸色转红，送你一小罐谷里采的生漆。'] },
    ],
  },
  {
    id: 'v_tea_girl', map: 'valley', x: 32, z: 16, minMain: 2,
    sprite: 'herbgirl', name: '迷路的采茶女', title: '花溪迷途',
    intro: ['河东桃林里，采茶女背着竹篓东张西望：「桥东头起雾了，我绕了两圈没走出去，前面还有五毒门的人……」'],
    choices: [
      { text: '护送她清开前面碍事的五毒门人', fight: { foes: [['poison', 2.4, -.8], ['assassin', -2.4, .8]] }, reward: { silver: 115, herbs: 2 },
        say: ['林间跃出两名毒门弟子，甩手就是寒光！'], after: ['采茶女连声称谢，分给你一半刚摘的新芽与银两。'] },
      { text: '替她指明南桥方向先绕回去', reward: { silver: 45, pill: 1 },
        say: ['采茶女记下路标，留下随身备着的伤药匆匆往西桥去了。'] },
    ],
  },
  {
    id: 'v_snake_box', map: 'valley', x: 31, z: 4, minMain: 4,
    sprite: 'elder', dye: [.84, .9, .8, 0], name: '守石缝的老药农', title: '石缝旧匣',
    intro: ['老药农指着崖边一块青石：「石头后头卡着一只五毒门的旧药匣，我年纪大了不敢伸手，里头怕有机关。」'],
    choices: [
      { text: '小心撬开木匣，与老药农平分', reward: { silver: 80, herbs: 3 },
        say: ['你用剑梢挑开暗扣，里头是晒干的好药材与散银，两人各取一半。'] },
      { text: '独自硬撬，惊动巡逻毒徒', fight: { foes: [['poison', 2.4, .5], ['blade', 2.6, -1.2]] }, reward: { silver: 135, ore: { shengqi: 1 } },
        say: ['咔哒一声警铃响，两名巡逻匪徒闻声杀来！'], after: ['收拾完匪徒，匣子里的一百多两银子和生漆全归了你。'] },
    ],
  },

  // ================= 赤沙寨（6） =================
  {
    id: 'f_escort_map', map: 'fort', x: -30, z: -2, minMain: 5, followOf: 'g_escort',
    sprite: 'escort', name: '候在坡边的周平', title: '镖师报恩',
    intro: g => {
      const st = g.save.enc?.chain?.escort_saved;
      if (st === 'helped') return ['石坡下站着伤愈的镖师周平，远远便朝你招手。', '「少侠！多亏当年你那瓶金创药。藏银就在坡后，只是有几个寨兵守着。」'];
      return ['一名威远镖师蹲在西坡打探动静：「听说寨兵把抢来的镖银埋在坡后，少侠敢不敢一起取回来？」'];
    },
    choices: [
      { text: '清掉守卫，取回藏银', fight: { foes: [['thug', 2.4, .5], ['brute', -2.2, 1.0], ['archer', 3.4, -.8]] }, reward: { silver: 190, pill: 2 },
        say: ['坡后冲出三名赤沙守卫：「谁敢动寨里的银子！」'], after: ['周平起出铁盒，把大半赏银和伤药交到你手上。'] },
      { text: '请他先回青溪镇报平安', reward: { silver: 95, ore: { tuangang: 1 } },
        say: ['周平郑重抱拳，把一块护身用的团钢留给你便动身回镇。'] },
    ],
  },
  {
    id: 'f_box_dispute', map: 'fort', x: -8, z: 3, minMain: 6,
    sprite: 'blade', dye: [.92, .76, .62, 0], name: '抱匣的寨兵', title: '残寨分赃',
    intro: ['两拨穿不同号衣的汉子在沙道上争一只漆黑铁匣：一拨是赤沙寨兵，另一拨自称寒山派来的使者。', '「这匣子是寨主让送去北边的！」「笑话，这是楼主点名要的！」'],
    choices: [
      { text: '帮赤沙寨兵赶走寒山使者', fight: { foes: [['assassin', 2.3, .6], ['blood', -2.4, .9]] }, flag: ['box_side', 'fort'], reward: { silver: 150, ore: { tuangang: 1 } },
        say: ['寒山使者冷笑抽刀：「连血衣楼的账也敢管！」'], after: ['寨兵松了口气，分出赏银，说匣子原主在寒山雪岭等着交接。'] },
      { text: '两拨都不是好人，全数拿下', fight: { foes: [['blade', 2.2, .4], ['brute', -2.2, .7], ['blood', 3.1, -1.1]] }, flag: ['box_side', 'both'], reward: { silver: 210, pill: 2 },
        say: ['两拨人同时拔刃围了过来！'], after: ['扫清两拨人后，你打开铁匣收下银两，里面还有一张寒山雪岭的旧地契。'] },
      { text: '趁双方厮打，偷走铁匣里的散银', flag: ['box_side', 'steal'], reward: { silver: 130, herbs: 2 },
        say: ['你贴着沙石摸近，顺手取走匣外系着的银袋与药包，悄然退走。'] },
    ],
  },
  {
    id: 'f_deserter', map: 'fort', x: -24, z: -8, minMain: 6,
    sprite: 'youth', dye: [.84, .74, .64, 0], name: '躲在屋后的逃兵', title: '朔北家书',
    intro: ['破屋后躲着个满脸尘土的年轻士卒，怀里揣着一封沾血的布信。', '「我不想再当山贼了……少侠若往武当云台去，能替我把这封平安信带给守山道的老娘么？」'],
    choices: [
      { text: '接下家书，答应顺路捎去武当', flag: ['deserter_letter', 'carry'], reward: { silver: 75, pill: 1 },
        say: ['士卒磕了个头，把攒下的碎银硬塞给你：「只要让老娘知道我还活着就行！」'] },
      { text: '劝他亲自下山回家，给三十两盘缠', need: { silver: 30 }, flag: ['deserter_letter', 'sent_home'], reward: { sp: 1, ore: { niupi: 2 } },
        say: ['士卒咬咬牙，解下护身旧皮甲递给你：「好！我今晚就走，堂堂正正回去见老娘！」'] },
    ],
  },
  {
    id: 'f_cage', map: 'fort', x: 25, z: 10, minMain: 7,
    sprite: 'keeper', dye: [.86, .8, .72, 0], name: '被绑的商旅', title: '寨场救商',
    intro: ['东侧空地木桩上绑着一名行商，嘴里塞着麻布，脚边散落着一地丝绸。'],
    choices: [
      { text: '砍断绳索，击退扑来的看守', fight: { foes: [['thug', 2.4, .5], ['blade', -2.4, .9]] }, reward: { silver: 170, ore: { cansi: 1 } },
        say: ['两个看守拎刀冲出：「有人劫肉票！」'], after: ['商旅获救后千恩万谢，赠你一束上好蚕丝与重金。'] },
      { text: '悄悄松绑趁夜风带他溜走', reward: { silver: 110, pill: 1 },
        say: ['你挑开绳结，趁巡逻转角护着商旅脱身，他留下银两与金创药致谢。'] },
    ],
  },
  {
    id: 'f_wine_bet', map: 'fort', x: 8, z: 5, minMain: 5,
    sprite: 'guard', dye: [.96, .8, .66, 0], name: '抱坛的独眼汉', title: '赤沙赌酒',
    intro: ['独眼大汉抱着半坛烈酒坐在石墩上：「敢不敢跟老子过两招？接住我三刀不退，这袋赏银归你！」'],
    choices: [
      { text: '应战切磋', fight: { foes: [['brute', 2.6, 0]] }, reward: { silver: 165, ore: { shutie: 2 } },
        say: ['独眼汉大喝一声提刀劈来！'], after: ['独眼汉哈哈大笑：「好俊的功夫！银子和熟铁都是你的！」'] },
      { text: '陪他喝一碗，听他讲朔北旧事', reward: { silver: 60, herbs: 2 },
        say: ['独眼汉喝得眼眶发红，聊起当年朔北风雪，临走赠你两株止血药和碎银。'] },
    ],
  },
  {
    id: 'f_broken_spear', map: 'fort', x: 2, z: -5, minMain: 6,
    sprite: 'elder', dye: [.88, .78, .68, 0], name: '寻枪的老卒', title: '断枪遗恨',
    intro: ['一名白发老卒在沙土里翻找：「当年撤离朔北时，我把队长留下的精铁枪头埋在寨西了，如今叫山贼挖了出来。」'],
    choices: [
      { text: '替他从附近山贼手里抢回枪头', fight: { foes: [['blade', 2.4, .4], ['archer', -2.8, 1.1]] }, reward: { silver: 145, ore: { tuangang: 1 } },
        say: ['两名寨兵冷笑现身：「东西到了赤沙寨就是寨里的！」'], after: ['你把精铁枪头交还老卒，他含泪回赠一块军中团钢。'] },
      { text: '劝他莫再冒险，送他一瓶伤药', need: { pill: 1 }, reward: { silver: 85, sp: 1 },
        say: ['老卒叹了口气收下药瓶：「罢了，人活着比铁器要紧。这点体己钱你收着。」'] },
    ],
  },

  // ================= 少室山（6） =================
  {
    id: 's_monkey_fruit', map: 'temple', x: -28, z: 22, minMain: 8, followOf: 'v_herb_thief',
    sprite: 'picker', dye: [.8, .9, .78, 0], name: '看猴的采药僧', title: '灵猴衔草',
    intro: g => {
      const st = g.save.enc?.chain?.monkey_fed;
      if (st === 'kind') return ['山道石阶旁，一只灰毛猴儿冲你吱吱叫个不停，嘴里竟衔着一包雪白药根。', '旁边僧人笑道：「这猴儿认得你！刚才从崖边采了药专等你呢。」'];
      return ['一名山道僧人指着树梢：「那只淘气猴儿不知从哪衔来几株山药，谁靠近它就扔松果。」'];
    },
    choices: [
      { text: '伸手接过猴儿衔来的药草', reward: { silver: 80, herbs: 4 },
        say: ['猴儿把药包放到你掌心，翻了两个跟头窜上银杏树。'] },
      { text: '把药草分一半给山寺药房', reward: { silver: 60, pill: 2, sp: 1 },
        say: ['僧人合十致谢，回赠两瓶少林金创药。'] },
    ],
  },
  {
    id: 's_monk_repent', map: 'temple', x: -12, z: 26, minMain: 8, followOf: 'v_monk_fake',
    sprite: 'monk', dye: [.86, .82, .72, 0], name: '扫阶的新僧', title: '浪子回头',
    intro: g => {
      const st = g.save.enc?.chain?.fakemonk_exposed;
      if (st === 'beat' || st === 'warned') return ['山门外拿着扫帚的新僧抬头见了你，连忙合十低头。', '「施主……当年在回春谷行骗的正是我。如今真在少室山剃度扫阶，多谢施主那日当头棒喝。」'];
      return ['山门外一名新剃度的僧人正卖力扫着银杏叶，额头全是汗。', '「施主远道而来，山路难行，可要讨碗素茶？」'];
    },
    choices: [
      { text: '勉励几句，收下他供的平安香银', reward: { silver: 110, pill: 2 },
        say: ['新僧合十微笑，递上几瓶寺里熬的金创药与先前退还香客后剩的盘缠。'] },
      { text: '与他切磋几招检验基本功', fight: { foes: [['monk', 2.4, .4]] }, reward: { silver: 140, sp: 1 },
        say: ['新僧丢下扫帚摆开架势：「请施主指点！」'], after: ['几招过后新僧甘拜下风，赞叹你功力精纯。'] },
    ],
  },
  {
    id: 's_pilgrim', map: 'temple', x: 16, z: 26, minMain: 7,
    sprite: 'lady', dye: [.94, .88, .78, 0], name: '迷路的香客', title: '古刹迷香',
    intro: ['一名妇人提着香篮站在东坡岔口：「山路雾重，我绕了半个时辰也没见着正殿，林子里还有黑衣人晃悠。」'],
    choices: [
      { text: '清开林边游荡的刺客，送她上石板路', fight: { foes: [['assassin', 2.3, -.6], ['blood', -2.3, .8]] }, flag: ['pilgrim_guided', 'escorted'], reward: { silver: 155, pill: 2 },
        say: ['银杏林后闪出两道黑影扑向香客！'], after: ['香客安然上阶，道谢说下月还要去武当还愿，届时定请少侠喝茶。'] },
      { text: '告诉她沿中轴石阶直上即可', flag: ['pilgrim_guided', 'told'], reward: { silver: 65, herbs: 2 },
        say: ['香客记牢路径，留下两把山间顺手摘的草药答谢。'] },
    ],
  },
  {
    id: 's_blade_smith', map: 'temple', x: 28, z: 18, minMain: 9,
    sprite: 'guard', dye: [.76, .8, .9, 0], name: '背断刀的客', title: '少室求铁',
    intro: ['东坡石上坐着一名佩断刀的江湖客：「在山下与血衣卫交手崩了刀口。少侠身上若有生铁或银两，可否匀一点救急？」'],
    choices: [
      { text: '赠他四十两银子修刀', need: { silver: 40 }, flag: ['smith_helped', 'funded'], reward: { ore: { bintie: 1 }, pill: 1 },
        say: ['刀客大喜：「好爽快！这块镔铁留给你锻兵器，待我修好刀上寒山找血衣楼算账，再见时定助你一臂之力！」'] },
      { text: '与他空手比划，借劲印证刀意', fight: { foes: [['blade', 2.5, 0]] }, flag: ['smith_helped', 'sparred'], reward: { silver: 135, ore: { tuangang: 1 } },
        say: ['刀客眼放精光：「来！让我看看你的手法！」'], after: ['切磋罢，刀客大笑赠你一块团钢，约在寒山再会。'] },
    ],
  },
  {
    id: 's_sutra', map: 'temple', x: -26, z: 4, minMain: 9,
    sprite: 'scholar', dye: [.9, .86, .74, 0], name: '拾经的书生', title: '风吹残经',
    intro: ['风卷起几页泛黄经纸挂在西坡树枝上，一名抄经书生够不着，急得团团转。'],
    choices: [
      { text: '跃起替他摘下全部残页', reward: { silver: 95, sp: 1 },
        say: ['你轻身跃起稳稳收拢经页。书生赞叹不已，将临摹经文的心得与银两相赠。'] },
      { text: '帮他收拾地面散页并清走捣乱匪徒', fight: { foes: [['blood', 2.3, .5], ['assassin', -2.3, .7]] }, reward: { silver: 175, pill: 2 },
        say: ['两名血衣楼探子冲出来抢经：「藏经阁的东西都得带走！」'], after: ['击退探子后，书生把寺里赏的银两与伤药全数谢你。'] },
    ],
  },
  {
    id: 's_almsgiver', map: 'temple', x: 25, z: -10, minMain: 10,
    sprite: 'elder', dye: [.92, .84, .72, 0], name: '施粥的老行者', title: '古刹素斋',
    intro: ['东侧小道旁支着一口粥锅，老行者笑眯眯道：「山风寒，少侠走累了，喝碗热米粥再走？」'],
    choices: [
      { text: '喝碗热粥，捐二十两香火钱', need: { silver: 20 }, reward: { pill: 3, herbs: 2 },
        say: ['热粥下肚气血舒畅。老行者笑着塞给你几瓶寺中秘制伤药与干草药。'] },
      { text: '谢过老行者，顺手帮他劈完柴火', reward: { silver: 70, ore: { shutie: 2 } },
        say: ['老行者赞你手脚麻利，把锅底压炉用的两块熟铁送给了你。'] },
    ],
  },

  // ================= 武当云台（6） =================
  {
    id: 'w_chess_rematch', map: 'wudang', x: -29, z: 14, minMain: 10, followOf: 'g_chess',
    sprite: 'scholar', dye: [.88, .92, .84, 0], name: '云台棋客', title: '云海续局',
    intro: g => {
      const st = g.save.enc?.chain?.chess_met;
      if (st) return ['云台松下，当年听竹林那位棋客正对着云海摆棋。', '「真有缘！竹林那盘残局，今天可算能续完了。」'];
      return ['松树石桌边坐着一名青衫棋客，邀你对弈一局：「云海起落，正好听子。」'];
    },
    choices: [
      { text: '凝神破局，直指大龙', reward: { silver: 150, sp: 1 },
        say: ['棋客收子叹服：「数月不见，少侠杀气更收放自如了。这袋银两与几句心法感悟，请笑纳。」'] },
      { text: '以和棋收官，品茶论剑', reward: { silver: 110, pill: 2, ore: { bintie: 1 } },
        say: ['棋客微笑举杯：「和而不争，倒是武当真意。这块压棋谱的镔铁归你了。」'] },
    ],
  },
  {
    id: 'w_deserter_kin', map: 'wudang', x: -5, z: 9, minMain: 10, followOf: 'f_deserter',
    sprite: 'granny', dye: [.86, .9, .96, 0], name: '望山的阿婆', title: '云台候信',
    intro: g => {
      const st = g.save.enc?.chain?.deserter_letter;
      if (st === 'carry') return ['石道边一位老妇人望着东面发呆。你递出赤沙寨那封平安信，她双手直抖。', '「活着……我儿还活着！少侠是大好人啊！」'];
      if (st === 'sent_home') return ['老妇人满脸笑意地拉住你：「昨晚我儿真逃回来了！说是多亏赤沙寨一位少侠给的盘缠！」'];
      return ['老妇人提着竹篮在山道边问人：「少侠从赤沙寨那边来么？可见过一个瘦高个的后生？」'];
    },
    choices: [
      { text: '细说平安近况，安抚老人', reward: { silver: 120, pill: 2, herbs: 3 },
        say: ['阿婆擦干眼泪，把攒下的药材和银钱硬塞进你行囊。'] },
      { text: '推辞银两，只收一包山间新草', reward: { herbs: 4, sp: 1 },
        say: ['阿婆连声道谢，祝你一路平安，把一束罕见山草塞给你。'] },
    ],
  },
  {
    id: 'w_pilgrim_tea', map: 'wudang', x: 24, z: 15, minMain: 11, followOf: 's_pilgrim',
    sprite: 'lady', dye: [.94, .88, .78, 0], name: '还愿的香客', title: '武当还愿',
    intro: g => {
      const st = g.save.enc?.chain?.pilgrim_guided;
      if (st) return ['东峰石亭边，少室山遇过的那位香客笑着迎了上来：「我就知道会在武当再见少侠！还愿茶早就备好了。」'];
      return ['一名香客在东峰石桌边沏茶：「山高风冷，少侠喝口姜茶暖暖身子吧。」'];
    },
    choices: [
      { text: '喝茶叙旧，收下谢礼', reward: { silver: 130, pill: 3 },
        say: ['茶汤醇厚回甘，香客送你几瓶在山脚买的伤药与盘缠。'] },
      { text: '替她赶走附近骚扰的血衣探子', fight: { foes: [['blood', 2.4, -.5], ['disciple', -2.4, .8]] }, reward: { silver: 220, ore: { bintie: 1 } },
        say: ['两名探子冷笑着拔剑围上：「这妇人身上值钱物件不少！」'], after: ['击退歹人后，香客千恩万谢，奉上重金与一块镔铁。'] },
    ],
  },
  {
    id: 'w_scholar_poem', map: 'wudang', x: -13, z: -13, minMain: 11,
    sprite: 'scholar', dye: [.78, .86, .98, 0], name: '落魄书生', title: '云台借墨',
    intro: ['北侧孤峰上，一名冻得发抖的书生守着半张画卷：「盘缠丢在山脚了，少侠可否借三十两？我要上寒山画雪，日后定还！」'],
    choices: [
      { text: '借他三十两银子并添一瓶暖身药', need: { silver: 30 }, flag: ['poet_helped', 'generous'], reward: { sp: 1, herbs: 2 },
        say: ['书生感激涕零：「寒山破屋若再相逢，我一定烧好热姜汤等你！」'] },
      { text: '只给他十两够下山回镇', need: { silver: 10 }, flag: ['poet_helped', 'small'], reward: { silver: 45, herbs: 1 },
        say: ['书生连连道谢，把随身的一小包干药赠你作抵。'] },
      { text: '劝他雪山凶险，早些归家', flag: ['poet_helped', 'warned'], reward: { silver: 60 },
        say: ['书生叹息收卷，留下一块旧砚换的碎银作谢礼。'] },
    ],
  },
  {
    id: 'w_sword_test', map: 'wudang', x: -9, z: 4, minMain: 12,
    sprite: 'disciple', dye: [.76, .9, 1, 0], name: '青衣问剑客', title: '云台试剑',
    intro: ['一名青衣剑客负手立在石桥旁：「听闻少侠一路从青溪打上武当，可敢与我试三招剑法？」'],
    choices: [
      { text: '欣然接招', fight: { foes: [['disciple', 2.5, .2], ['disciple', -2.5, -.6]] }, reward: { silver: 230, ore: { bintie: 1 } },
        say: ['青衣客与师弟双双拔剑：「请赐教！」'], after: ['收剑拱手，青衣客佩服道：「名不虚传，这袋银两与镔铁当作彩头！」'] },
      { text: '以口头拆招代战，各谈一式破绽', reward: { silver: 110, pill: 2 },
        say: ['两人就地比划拆招，青衣客若有所悟，赠你两瓶好药。'] },
    ],
  },
  {
    id: 'w_herbal_mist', map: 'wudang', x: 14, z: -9, minMain: 11,
    sprite: 'girl', dye: [.8, .94, .98, 0], name: '采露的小道童', title: '云松采露',
    intro: ['小道童提着瓷瓶在松下发愁：「师父要三滴朝露配两味草药，可我的草药被山风吹落崖边了。」'],
    choices: [
      { text: '送他两株草药救急', need: { herbs: 2 }, reward: { silver: 145, pill: 2 },
        say: ['小道童眉开眼笑，从怀里掏出丹房赏的伤药和碎银塞给你。'] },
      { text: '替他去崖边稳稳拾回药篮', reward: { silver: 95, herbs: 2, ore: { cansi: 1 } },
        say: ['你贴石拾回药篮，小道童欢喜得连连作揖，回赠一卷蚕丝与草药。'] },
    ],
  },

  // ================= 寒山雪岭（6） =================
  {
    id: 'n_box_owner', map: 'snow', x: -29, z: 18, minMain: 13, followOf: 'f_box_dispute',
    sprite: 'guard', dye: [.74, .82, .94, 0], name: '雪道寻匣客', title: '雪岭旧匣',
    intro: g => {
      const side = g.save.enc?.chain?.box_side;
      if (side === 'fort') return ['风雪中一名独行客拦住去路：「听说赤沙寨那只黑铁匣是你帮着护下来的？那里面是我家传的地契，多谢！」'];
      if (side === 'both') return ['风雪中一名独行客拱手道：「你手里那张旧地契，莫非是从赤沙寨黑铁匣里得来的？」'];
      if (side === 'steal') return ['风雪中一名独行客盯住你：「赤沙寨铁匣丢的那份银袋，是不是在你这儿？」'];
      return ['雪道旁一名独行客焦急张望：「我从赤沙寨托运的黑铁匣一直没到，不知路上出了什么事。」'];
    },
    choices: [
      { text: '归还消息与地契，交个朋友', reward: { silver: 210, ore: { bintie: 2 } },
        say: ['独行客大喜过望，解下两块上等镔铁与重金相赠。'] },
      { text: '一言不合，雪地交手见真章', fight: { foes: [['blood', 2.4, .5], ['brute', -2.4, .9]] }, reward: { silver: 290, pill: 3 },
        say: ['独行客冷哼一声，挥手唤出暗中随从扑来！'], after: ['雪地停手，对方留下银两与丹药狼狈退走。'] },
    ],
  },
  {
    id: 'n_blade_ally', map: 'snow', x: -18, z: 21, minMain: 13, followOf: 's_blade_smith',
    sprite: 'guard', dye: [.76, .8, .9, 0], name: '佩新刀的豪客', title: '雪岭共敌',
    intro: g => {
      const st = g.save.enc?.chain?.smith_helped;
      if (st) return ['雪坡上那名曾在少室山遇见的刀客已换上雪亮新刀，朝你大笑：「我说到做到！前面有血衣卫设卡，咱俩一块端了！」'];
      return ['一名背刀豪客正盯着前方的血衣卫哨卡：「一个人冲太吃亏，少侠可愿搭把手？」'];
    },
    choices: [
      { text: '并肩拔掉血衣卫哨卡', fight: { foes: [['blood', 2.4, .6], ['assassin', -2.3, .8], ['archer', 3.4, -1.0]] }, reward: { silver: 280, ore: { bintie: 1, cansi: 1 } },
        say: ['三名血衣卫杀声震雪，刀光劈面而来！'], after: ['豪客收刀痛快大笑，把缴获的银两和上等锻材全让给了你。'] },
      { text: '交换哨位情报，各自绕行', reward: { silver: 140, pill: 2 },
        say: ['豪客把探明的雪道暗哨细细讲给你听，临别赠你两瓶好药。'] },
    ],
  },
  {
    id: 'n_poet_shelter', map: 'snow', x: 30, z: 14, minMain: 13, followOf: 'w_scholar_poem',
    sprite: 'scholar', dye: [.78, .86, .98, 0], name: '煮姜汤的书生', title: '雪屋姜汤',
    intro: g => {
      const st = g.save.enc?.chain?.poet_helped;
      if (st === 'generous') return ['东侧小屋檐下飘出姜汤香，竟是武当借过银子的书生！', '「恩公快进屋暖暖！雪画完了，银子加倍奉还，还有刚采的雪草！」'];
      return ['寒山破屋檐下支着炭盆，一名书生正画雪景：「风雪太大，少侠喝碗热姜汤再走吧。」'];
    },
    choices: [
      { text: '喝碗姜汤，收下还银与草药', reward: { silver: 200, herbs: 3, pill: 2 },
        say: ['姜汤滚烫驱寒，书生郑重还上盘缠，并赠你三株耐寒草药。'] },
      { text: '赏他一卷雪景画，多留一息聊江湖', reward: { silver: 150, sp: 1 },
        say: ['书生欣喜若狂，提笔在画角记下你的名号，另赠一袋润笔银。'] },
    ],
  },
  {
    id: 'n_frozen_courier', map: 'snow', x: -26, z: 4, minMain: 14,
    sprite: 'porter', dye: [.76, .84, .95, 0], name: '冻僵的驿卒', title: '雪岭急信',
    intro: ['一名驿卒蜷缩在雪松下嘴唇发紫：「给山脚送急报，半道踩滑扭了脚……少侠有伤药么？」'],
    choices: [
      { text: '赠他一瓶金创药并生火暖身', need: { pill: 1 }, reward: { silver: 220, ore: { cansi: 2 } },
        say: ['驿卒缓过劲来连连磕头，把随身官驿补贴的银两与两匹保温蚕丝奉上。'] },
      { text: '替他击退寻迹追来的血衣杀手', fight: { foes: [['assassin', 2.4, .5], ['blood', -2.4, .8]] }, reward: { silver: 270, pill: 2 },
        say: ['雪雾里钻出两名追杀驿卒的血衣杀手！'], after: ['驿卒得救后感激不尽，留下重赏急奔下山。'] },
    ],
  },
  {
    id: 'n_snow_hunter', map: 'snow', x: 12, z: 14, minMain: 13,
    sprite: 'guard', dye: [.84, .88, .92, 0], name: '雪岭老猎户', title: '雪原猎获',
    intro: ['老猎户拖着几张厚兽皮歇在路旁：「今年雪深，下山路被血衣楼的人堵着，我一个人带不走这些皮料。」'],
    choices: [
      { text: '替他清出一段下山雪道', fight: { foes: [['blood', 2.3, -.4], ['brute', -2.5, .9]] }, reward: { silver: 250, ore: { niupi: 2, cansi: 1 } },
        say: ['两名拦路血衣卫大喝冲来！'], after: ['老猎户喜笑颜开，把最好的皮料、蚕丝和银两分给你。'] },
      { text: '出五十两买下他手里的珍稀锻材', need: { silver: 50 }, reward: { ore: { bintie: 2, cansi: 1 } },
        say: ['老猎户爽快成交，还多送了你一束雪蚕丝。'] },
    ],
  },
  {
    id: 'n_lost_ledger', map: 'snow', x: -16, z: -2, minMain: 14,
    sprite: 'youth', dye: [.7, .74, .86, 0], name: '翻雪找册的叛徒', title: '血衣旧账',
    intro: ['一名血衣楼杂役正惊慌地在雪堆里扒拉：「账册掉这儿了！要是叫管事知道，我小命休矣！」'],
    choices: [
      { text: '夺下账册，顺势收拾追兵', fight: { foes: [['blood', 2.2, .5], ['assassin', -2.2, .7], ['poison', 3.2, -.9]] }, reward: { silver: 300, pill: 2 },
        say: ['话音刚落，三名血衣楼执事已循声合围！'], after: ['清理完追兵，账册夹层里竟藏着三百两暗银与好药。'] },
      { text: '把账册烧进雪堆，放杂役下山逃命', reward: { silver: 160, herbs: 3, sp: 1 },
        say: ['杂役愣了半晌，噗通跪谢，把怀里藏着的药材与碎银全留给了你。'] },
    ],
  },
];

/** 10 件可反复遇上的奇遇（每件至少隔三次进图才能再遇） */
export const REPEAT_ENCOUNTERS = [
  {
    id: 'r_g_monkey', map: 'grove', x: -25, z: 5, minMain: 0, repeat: true,
    sprite: 'youth', dye: [.84, .76, .66, 0], name: '被猴偷袋的旅人', title: '顽猴窃袋',
    intro: ['路人指着竹梢急道：「一只野猴顺走了我的钱袋，就躲在前面竹丛里！」'],
    choices: [
      { text: '追上去夺回钱袋还给旅人', reward: { silver: 45, herbs: 1 }, say: ['你身手矫健截回钱袋，旅人欣喜道谢，分出一份谢银与草药。'] },
      { text: '扔一株草药换猴儿丢下钱袋', need: { herbs: 1 }, reward: { silver: 65 }, say: ['野猴接住草药把钱袋扔了下来，旅人连声夸你机灵。'] },
    ],
  },
  {
    id: 'r_g_vendor', map: 'grove', x: 18, z: -11, minMain: 1, repeat: true,
    sprite: 'elder', dye: [.86, .92, .84, 0], name: '过路的游方郎中', title: '林间行医',
    intro: ['游方郎中背着药箱在溪北歇脚：「少侠气色不错，要拿草药换伤药，还是打听林中动静？」'],
    choices: [
      { text: '以两株草药换一瓶金创药和碎银', need: { herbs: 2 }, reward: { pill: 1, silver: 35 }, say: ['郎中仔细验过药草，爽快换给你新炼的金创药。'] },
      { text: '讨教一招调息诀窍', reward: { silver: 25, herbs: 1 }, say: ['郎中笑着递上一株宁神草：「常走竹林，莫忘调匀呼吸。」'] },
    ],
  },
  {
    id: 'r_v_picker', map: 'valley', x: -30, z: 12, minMain: 2, repeat: true,
    sprite: 'picker', dye: [.92, .96, .84, 0], name: '谷口采药人', title: '以银换草',
    intro: ['采药人满载而归：「谷里草药旺，少侠若赶时间，二十两银子我匀你两株新鲜的。」'],
    choices: [
      { text: '花二十两买两株草药', need: { silver: 20 }, reward: { herbs: 2 }, say: ['采药人利索地包好两株鲜草递给你。'] },
      { text: '帮他赶开附近游荡的毒蛇', reward: { silver: 35, herbs: 1 }, say: ['采药人连声道谢，塞给你一株草药与些许零钱。'] },
    ],
  },
  {
    id: 'r_v_wanderer', map: 'valley', x: 11, z: 22, minMain: 3, repeat: true,
    sprite: 'youth', dye: [.78, .88, .92, 0], name: '求切磋的游侠', title: '谷畔问拳',
    intro: ['一名年轻游侠拦路抱拳：「听说少侠身手了得，可愿指点几招？」'],
    choices: [
      { text: '点到为止过两招', fight: { foes: [['blade', 2.4, 0]] }, reward: { silver: 85, pill: 1 }, say: ['游侠拔刃笑道：「请！」'], after: ['游侠收刃佩服，奉上一瓶伤药与切磋彩头。'] },
      { text: '婉拒比试，聊几句见闻', reward: { silver: 30 }, say: ['游侠略显惋惜，仍爽快赠你一份路费银。'] },
    ],
  },
  {
    id: 'r_f_scout', map: 'fort', x: -22, z: 5, minMain: 5, repeat: true,
    sprite: 'thug', dye: [.96, .82, .72, 0], name: '落单的赤沙探子', title: '沙道截探',
    intro: ['一名赤沙寨探子背着鼓鼓囊囊的包袱撞进你眼里，扭头就想跑！'],
    choices: [
      { text: '截下来搜出赃物', fight: { foes: [['thug', 2.2, .4], ['archer', -2.4, .9]] }, reward: { silver: 120, ore: { shutie: 1 } }, say: ['探子吹哨叫来一名弓手同伴：「别想抢！」'], after: ['击退二人，你收下包袱里的银两与熟铁。'] },
      { text: '喝退他，捡起他吓掉的碎银', reward: { silver: 55 }, say: ['探子魂飞魄散，丢下钱袋撒腿就跑。'] },
    ],
  },
  {
    id: 'r_f_merchant', map: 'fort', x: 18, z: 9, minMain: 6, repeat: true,
    sprite: 'porter', dye: [.9, .82, .7, 0], name: '过路的铁匠学徒', title: '沙寨换铁',
    intro: ['一名挑着废铁的学徒缩在石后：「山寨外捡了不少好铁料，三十两银子换一块团钢，少侠要不？」'],
    choices: [
      { text: '花三十两换一块团钢', need: { silver: 30 }, reward: { ore: { tuangang: 1 } }, say: ['学徒掂了掂银子，递给你一块沉甸甸的团钢。'] },
      { text: '提醒他赶紧下山避开寨兵', reward: { silver: 40, ore: { shengtie: 1 } }, say: ['学徒道谢离开，顺手留下一块生铁。'] },
    ],
  },
  {
    id: 'r_s_monk', map: 'temple', x: 12, z: 27, minMain: 7, repeat: true,
    sprite: 'monk', dye: [.94, .82, .56, 0], name: '云游化缘僧', title: '山道结缘',
    intro: ['云游僧双手合十：「施主行色匆匆，若舍得一株草药或十两香火，老衲赠你一瓶自炼药膏。」'],
    choices: [
      { text: '施舍十两香火换伤药', need: { silver: 10 }, reward: { pill: 2 }, say: ['僧人微笑奉上两瓶金创药：「善哉善哉。」'] },
      { text: '合十问安，讨一句禅偈', reward: { silver: 35, herbs: 1 }, say: ['僧人赠你一株清心草：「步稳则心安。」'] },
    ],
  },
  {
    id: 'r_s_porter', map: 'temple', x: -20, z: 26, minMain: 7, repeat: true,
    sprite: 'porter', dye: [.86, .88, .82, 0], name: '担香油的挑夫', title: '山阶搭手',
    intro: ['挑夫把扁担搁在石阶上擦汗：「山路陡，油罐太沉了，少侠能帮搭把手抬上这截坡么？」'],
    choices: [
      { text: '替他把油罐稳稳拎上坡', reward: { silver: 75, pill: 1 }, say: ['挑夫感激不尽，塞给你工钱与一瓶备用的金创药。'] },
      { text: '替他看管担子歇一盏茶', reward: { silver: 45, herbs: 1 }, say: ['挑夫歇足了气，送你一点谢银和山草。'] },
    ],
  },
  {
    id: 'r_w_taoist', map: 'wudang', x: -25, z: 18, minMain: 10, repeat: true,
    sprite: 'elder', dye: [.76, .88, .98, 0], name: '采风的云游道人', title: '云台论道',
    intro: ['云游道人拂尘一甩：「山上云深，少侠若有兴致，切磋两式或交换丹药皆可。」'],
    choices: [
      { text: '以武会友过两招', fight: { foes: [['disciple', 2.4, 0]] }, reward: { silver: 145, pill: 2 }, say: ['道人挥袖应招：「请！」'], after: ['道人抚须大笑，赠你丹药与盘缠。'] },
      { text: '聊半盏茶功夫道家养气', reward: { silver: 65, herbs: 2 }, say: ['道人听得投机，赠你两株山上采的草药。'] },
    ],
  },
  {
    id: 'r_n_hunter', map: 'snow', x: 4, z: 20, minMain: 12, repeat: true,
    sprite: 'guard', dye: [.82, .86, .94, 0], name: '烤火的雪山猎户', title: '雪原烤火',
    intro: ['雪岭猎户在石背烤火：「雪大路滑，少侠烤会儿火再走？我这儿还有多出来的暖身药和铁料。」'],
    choices: [
      { text: '花四十两换两瓶金创药和一块熟铁', need: { silver: 40 }, reward: { pill: 2, ore: { shutie: 1 } }, say: ['猎户乐呵呵地递上药瓶与熟铁：「雪山上可别省着药！」'] },
      { text: '坐下烤火，帮他添几把枯枝', reward: { silver: 85, herbs: 2 }, say: ['火光暖融融的，猎户临别送你两株雪地草药和碎银。'] },
    ],
  },
];

export const ALL_ENCOUNTERS = [...ENCOUNTERS, ...REPEAT_ENCOUNTERS];
export const ENCOUNTER_BY_ID = Object.fromEntries(ALL_ENCOUNTERS.map(e => [e.id, e]));
