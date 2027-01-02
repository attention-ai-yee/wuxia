// 路上的事（奇遇）：六张野外地图共十三件，都只遇一次。收进来的事要留下后果，或者交代一个人、一段江湖。
// 全部放在清静路侧，远离大路、首领、怪堆与营地；不给武学与内功，报酬不超过同图一只木匣的两倍。

export const ENCOUNTER_RULE = {
  maxFoes: 4,      // 奇遇开打最多几人
  capByMap: { grove: 180, valley: 160, fort: 240, temple: 240, wudang: 300, snow: 360 },
};

/** 六组前后相接，其余各自成事 */
export const ENCOUNTERS = [
  // ================= 听竹林 =================
  {
    id: 'g_escort', map: 'grove', x: -35, z: 9, minMain: 0,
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
    id: 'g_peddler', map: 'grove', x: -6, z: 7, minMain: 0,
    sprite: 'porter', dye: [.86, .84, .96, 0], name: '被围的货郎', title: '货郎遇劫',
    intro: ['竹林边翻倒一只货担，货郎缩在担子后头，两名混混正伸手抢他的药包。', '「救命啊！这是送回青溪镇的货！」'],
    choices: [
      { text: '出手救下货郎', fight: { foes: [['thug', 2.2, .6], ['thug', -2, 1.1]] }, flag: ['peddler_saved', 'yes'], reward: { silver: 70, pill: 1 },
        say: ['混混骂咧咧地亮出短刀：「哪来的多管闲事！」'], after: ['货郎连连作揖：「恩公日后去青溪镇杂货摊，报我名号一律九折！」'] },
      { text: '掏二十两替他打发混混', need: { silver: 20 }, flag: ['peddler_saved', 'paid'], reward: { herbs: 2, ore: { shutie: 1 } },
        say: ['混混掂了掂银子转身走远。货郎感激涕零，塞给你几株药材，承诺镇上杂货摊往后给你九折。'] },
      { text: '趁乱捡两包散落的草药就走', flag: ['peddler_saved', 'looted'], reward: { herbs: 2, silver: 25 },
        say: ['你顺手抄起地上两包草药离开，背后只剩货郎的叹息。'] },
    ],
  },

  // ================= 回春谷 =================
  {
    id: 'v_monk_fake', map: 'valley', x: 14, z: 14, minMain: 3,
    sprite: 'hero', dye: [.92, .72, .36, 1], name: '化缘的胖和尚', title: '真假化缘',
    intro: ['一名满面油光的和尚摇着木鱼倚在溪畔大树下：「阿弥陀佛，贫僧乃少室山云游僧，施主印堂发暗，化三十两银子消灾如何？」'],
    choices: [
      { text: '拆穿他满嘴酒气，逼他现出原形', fight: { foes: [['thug', 2.2, .5], ['blade', -2.2, .8]] }, flag: ['fakemonk_exposed', 'beat'], reward: { silver: 110, pill: 1 },
        say: ['假和尚扯下僧袍抽出钢刀，唤出藏在花丛后的同伙：「不识抬举！」'], after: ['假和尚跪地求饶，发誓上少室山真去扫地赎罪，留下骗来的银子逃了。'] },
      { text: '给二十两打发他走', need: { silver: 20 }, flag: ['fakemonk_exposed', 'paid'], reward: { herbs: 2 },
        say: ['假和尚眉开眼笑地塞给你两把不知哪拔的草药，一溜烟跑得没影。'] },
      { text: '冷眼戳破后放他一条生路', flag: ['fakemonk_exposed', 'warned'], reward: { silver: 40, sp: 1 },
        say: ['假和尚被你一眼看穿底细，讪讪丢下一串铜钱，念叨着去少室山改过自新。'] },
    ],
  },

  // ================= 赤沙寨 =================
  {
    id: 'f_escort_map', map: 'fort', x: -37, z: 12, minMain: 5, followOf: 'g_escort',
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
    id: 'f_deserter', map: 'fort', x: -33, z: -13, minMain: 6,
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
    id: 'f_box_dispute', map: 'fort', x: -5, z: -4, minMain: 6,
    sprite: 'blade', dye: [.92, .76, .62, 0], name: '抱匣的寨兵', title: '残寨分赃',
    intro: ['两拨穿不同号衣的汉子在沙石边争一只漆黑铁匣：一拨是赤沙寨兵，另一拨自称寒山派来的使者。', '「这匣子是寨主让送去北边的！」「笑话，这是楼主点名要的！」'],
    choices: [
      { text: '帮赤沙寨兵赶走寒山使者', fight: { foes: [['assassin', 2.3, .6], ['blood', -2.4, .9]] }, flag: ['box_side', 'fort'], reward: { silver: 150, ore: { tuangang: 1 } },
        say: ['寒山使者冷笑抽刀：「连血衣楼的账也敢管！」'], after: ['寨兵松了口气，分出赏银，说匣子原主在寒山雪岭等着交接。'] },
      { text: '两拨都不是好人，全数拿下', fight: { foes: [['blade', 2.2, .4], ['brute', -2.2, .7], ['blood', 3.1, -1.1]] }, flag: ['box_side', 'both'], reward: { silver: 210, pill: 2 },
        say: ['两拨人同时拔刃围了过来！'], after: ['扫清两拨人后，你打开铁匣收下银两，里面还有一张寒山雪岭的旧地契。'] },
      { text: '趁双方厮打，偷走铁匣里的散银', flag: ['box_side', 'steal'], reward: { silver: 130, herbs: 2 },
        say: ['你贴着沙石摸近，顺手取走匣外系着的银袋与药包，悄然退走。'] },
    ],
  },

  // ================= 少室山 =================
  {
    id: 's_monk_repent', map: 'temple', x: -12, z: 23, minMain: 8, followOf: 'v_monk_fake',
    sprite: 'hero', dye: [.9, .74, .42, 1], name: '扫阶的新僧', title: '浪子回头',
    intro: g => {
      const st = g.save.enc?.chain?.fakemonk_exposed;
      if (st === 'beat' || st === 'warned') return ['树下拿着扫帚的新僧抬头见了你，连忙合十低头。', '「施主……当年在回春谷行骗的正是我。如今真在少室山剃度扫阶，多谢施主那日当头棒喝。」'];
      return ['树下一名新剃度的僧人正卖力扫着银杏叶，额头全是汗。', '「施主远道而来，山路难行，可要讨碗素茶？」'];
    },
    choices: [
      { text: '勉励几句，收下他供的平安香银', reward: { silver: 110, pill: 2 },
        say: ['新僧合十微笑，递上几瓶寺里熬的金创药与先前退还香客后剩的盘缠。'] },
      { text: '与他切磋几招检验基本功', fight: { foes: [['monk', 2.4, .4]] }, reward: { silver: 140, sp: 1 },
        say: ['新僧丢下扫帚摆开架势：「请施主指点！」'], after: ['几招过后新僧甘拜下风，赞叹你功力精纯。'] },
    ],
  },
  {
    id: 's_blade_smith', map: 'temple', x: 34, z: 9, minMain: 9,
    sprite: 'guard', dye: [.76, .8, .9, 0], name: '背断刀的客', title: '少室求铁',
    intro: ['东坡石上坐着一名佩断刀的江湖客：「在山下与血衣卫交手崩了刀口。少侠身上若有生铁或银两，可否匀一点救急？」'],
    choices: [
      { text: '赠他四十两银子修刀', need: { silver: 40 }, flag: ['smith_helped', 'funded'], reward: { ore: { bintie: 1 }, pill: 1 },
        say: ['刀客大喜：「好爽快！这块镔铁留给你锻兵器，待我修好刀上寒山找血衣楼算账，再见时定助你一臂之力！」'] },
      { text: '与他空手比划，借劲印证刀意', fight: { foes: [['blade', 2.5, 0]] }, flag: ['smith_helped', 'sparred'], reward: { silver: 135, ore: { tuangang: 1 } },
        say: ['刀客眼放精光：「来！让我看看你的手法！」'], after: ['切磋罢，刀客大笑赠你一块团钢，约在寒山再会。'] },
    ],
  },

  // ================= 武当云台 =================
  {
    id: 'w_deserter_kin', map: 'wudang', x: -16, z: 5, minMain: 10, followOf: 'f_deserter',
    sprite: 'granny', dye: [.86, .9, .96, 0], name: '望山的阿婆', title: '云台候信',
    intro: g => {
      const st = g.save.enc?.chain?.deserter_letter;
      if (st === 'carry') return ['石畔一位老妇人望着东面发呆。你递出赤沙寨那封平安信，她双手直抖。', '「活着……我儿还活着！少侠是大好人啊！」'];
      if (st === 'sent_home') return ['老妇人满脸笑意地拉住你：「昨晚我儿真逃回来了！说是多亏赤沙寨一位少侠给的盘缠！」'];
      return ['老妇人提着竹篮在坡边问人：「少侠从赤沙寨那边来么？可见过一个瘦高个的后生？」'];
    },
    choices: [
      { text: '细说平安近况，安抚老人', reward: { silver: 120, pill: 2, herbs: 3 },
        say: ['阿婆擦干眼泪，把攒下的药材和银钱硬塞进你行囊。'] },
      { text: '推辞银两，只收一包山间新草', reward: { herbs: 4, sp: 1 },
        say: ['阿婆连声道谢，祝你一路平安，把一束罕见山草塞给你。'] },
    ],
  },
  {
    id: 'w_scholar_poem', map: 'wudang', x: 0, z: 12, minMain: 11,
    sprite: 'scholar', dye: [.78, .86, .98, 0], name: '落魄书生', title: '云台借墨',
    intro: ['南侧松石旁，一名冻得发抖的书生守着半张画卷：「盘缠丢在山脚了，少侠可否借三十两？我要上寒山画雪，日后定还！」'],
    choices: [
      { text: '借他三十两银子并添一瓶暖身药', need: { silver: 30 }, flag: ['poet_helped', 'generous'], reward: { sp: 1, herbs: 2 },
        say: ['书生感激涕零：「寒山破屋若再相逢，我一定烧好热姜汤等你！」'] },
      { text: '只给他十两够下山回镇', need: { silver: 10 }, flag: ['poet_helped', 'small'], reward: { silver: 45, herbs: 1 },
        say: ['书生连连道谢，把随身的一小包干药赠你作抵。'] },
      { text: '劝他雪山凶险，早些归家', flag: ['poet_helped', 'warned'], reward: { silver: 60 },
        say: ['书生叹息收卷，留下一块旧砚换的碎银作谢礼。'] },
    ],
  },

  // ================= 寒山雪岭 =================
  {
    id: 'n_box_owner', map: 'snow', x: -24, z: 27, minMain: 13, followOf: 'f_box_dispute',
    sprite: 'guard', dye: [.74, .82, .94, 0], name: '雪道寻匣客', title: '雪岭旧匣',
    intro: g => {
      const side = g.save.enc?.chain?.box_side;
      if (side === 'fort') return ['风雪中一名独行客在雪松下抱拳相迎：「听说赤沙寨那只黑铁匣是你帮着护下来的？那里面是我家传的地契，多谢！」'];
      if (side === 'both') return ['风雪中一名独行客拱手道：「你手里那张旧地契，莫非是从赤沙寨黑铁匣里得来的？」'];
      if (side === 'steal') return ['风雪中一名独行客盯住你：「赤沙寨铁匣丢的那份银袋，是不是在你这儿？」'];
      return ['雪松下一名独行客焦急张望：「我从赤沙寨托运的黑铁匣一直没到，不知路上出了什么事。」'];
    },
    choices: [
      { text: '归还消息与地契，交个朋友', reward: { silver: 210, ore: { bintie: 2 } },
        say: ['独行客大喜过望，解下两块上等镔铁与重金相赠。'] },
      { text: '一言不合，雪地交手见真章', fight: { foes: [['blood', 2.4, .5], ['brute', -2.4, .9]] }, reward: { silver: 290, pill: 3 },
        say: ['独行客冷哼一声，挥手唤出暗中随从扑来！'], after: ['雪地停手，对方留下银两与丹药狼狈退走。'] },
    ],
  },
  {
    id: 'n_blade_ally', map: 'snow', x: 9, z: 26, minMain: 13, followOf: 's_blade_smith',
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
    id: 'n_poet_shelter', map: 'snow', x: 35, z: 22, minMain: 13, followOf: 'w_scholar_poem',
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
];

export const ENCOUNTER_BY_ID = Object.fromEntries(ENCOUNTERS.map(e => [e.id, e]));
