// 一步只认一种凭据。步骤顺序也用于存档，已有步骤不能重排。
export const TRACES = [
  ['wudang', -6, 6, '云台松下', '松根压着一枚铜钱。师父算卦，从来只肯算晴雨。'],
  ['temple', -3, 13, '少室前院', '石缝里还有半截扫帚柄。那年他替我扫了三个月的雪。'],
  ['town', -12, 2, '酒肆门前', '门槛上深一道浅一道，是他教我量步子留下的。'],
  ['valley', -14, -9, '草庐外', '药方背面写着一行小字，苦药里，多加一钱甘草。'],
  ['grove', -40, 14, '竹林药圃', '老竹上刻了两道身高。矮的那道，已经够不着我肩膀。'],
  ['fort', -33, 5, '山寨西道', '刀痕只有半寸深。那一剑落下时，他还是收了手。'],
  ['snow', -34, 6, '雪岭西坡', '雪落在掌心，一下就化了。师父，我来过了。'],
];

const visit = (npc, text, lines, extra = {}) => ({ type: 'talk', npc, text, lines, ...extra });
const hunt = (map, kind, n, text) => ({ type: 'kill', map, kind, n, text });
export const SIDE = {
  letter: {
    title: '未寄的信', npc: 'scholar', gate: 5, reward: { silver: 45, sp: 1 },
    intro: ['三年前我进京赶考，半道叫人劫了书箱。', '功名早没了。可箱底有封信，怕还在竹林弓手身上。'],
    steps: [
      hunt('grove', 'archer', 1, '在听竹林的弓手身上找回旧信'),
      visit('scholar', '把沾泥的信带回陆书生处', [
        '信封还认得出字么？', '苏姑娘亲启。原来是写给回春谷的。', '三年了。少侠替我做个主吧。'
      ], { choice: 'letter' }),
      visit('doctor', '把旧信交给回春谷的苏女医', [
        '他连信纸也舍不得换一张。', '回信就免了。我要问他的事，等他自己来。'
      ]),
    ],
    withheld: ['替我烧了吧。在我心里，她早已读过千百遍了。', '纸灰散进溪水，书生这才松了手。'],
  },
  blade: {
    title: '断剑', npc: 'smith', gate: 10, reward: { forge: true },
    intro: ['这把断剑，少的那截正好是我的手艺。', '剑主打哪儿去的，问问顾掌柜。'],
    steps: [
      visit('keeper', '向顾掌柜打听断剑主人', ['一个渡船的老头。他拦下了追船的悍匪。', '人已平安。剑尖还嵌在那伙人的盾上。']),
      hunt('fort','brute',1,'在赤沙寨悍匪的盾上寻回剑尖'),
      visit('smith','把断剑交还老陈，挑一件兵器重铸', ['铁能接上，伤也总能好。', '我欠那老头一趟船钱。你的兵器，我替你多打一次。'], { choice:'forge' }),
    ],
  },
  dregs: {
    title: '药渣', npc: 'elder', gate: 8, reward: { recipes: true },
    intro: ['毒娘子死了，谷里却还有人倒下。', '你看这药渣，熬过两回还带着腥气。', '药里有鬼，先去清掉残余的五毒门人。'],
    steps: [
      hunt('valley','poison',3,'清掉回春谷残余的五毒门人'),
      { type:'herbs', npc:'elder', n:5, text:'带五株草药回青溪镇交给白老郎中',
        lines:['新草正好配解药。你也记下这两张方子。','一张护身，一张淬火。','药可以救人，火也一样。只看你怎么用。'] },
    ],
  },
  flag: {
    title:'镖旗', npc:'escortmaster', gate:5, escort:true, reward:{ silver:90, escortBonus:.2 },
    intro:['昨天水上漂来一面威远旗，旗角的针脚却不对。','那人自称快刀钟九，拿它收了三道过路钱。','他就在镖局门外。替我把旗拿回来。'],
    steps:[
      { type:'duel', npc:'escortmaster', text:'在镖局门外单挑快刀钟九', kind:'blade', name:'快刀钟九',
        lines:['好一面威远旗。你扛得住这两个字么？'], dye:[.83,.63,.47,0], hp:2.8 },
      visit('escortmaster','向沈镖头交还镖旗',['一面旗沉不沉，压在走镖人的肩上才知道。','往后你来押镖，照旧例多分两成。']),
    ],
  },
  questions: {
    title:'前院三问', npc:'monk', gate:12, reward:{ sp:2 },
    intro:['罗汉堂问你能不能赢，前院问你怎么赢。','拳掌、指法、兵器，各过一场。', '点到为止，只用当场约好的本领。'],
    steps:[
      ...['拳掌','指法','兵器'].map((name,i)=>({
        type:'duel', npc:'monk', name:['净心','净明','净远'][i], kind:'monk', spare:true, hp:1.55,
        text:'找知客弟子，以'+name+'取胜', allow:[['fist'],['finger'],['saber','sword']][i],
        lines:[['第一问，不借寸铁，掌中能容几分力？'],['第二问，指尖一寸，能走多远？'],['第三问，是你使剑，还是剑使你？']][i],
      })),
      visit('monk','找知客弟子复命',['三问已罢，再请施主答一句。','方才最后一招，为何收手？','是了。能收得住，才叫有余力。']),
    ],
  },
  master: {
    title:'故人', npc:'taoist', gate:17, reward:{ sp:2 },
    intro:['陆长风在山上留下几笔旧账。','不欠钱。他欠你七处风景。'],
    steps:[
      ...TRACES.map(([map,x,z,title,say])=>({ type:'place', map,x,z,title,text:'寻旧迹 · '+title,say })),
      visit('taoist','回云台向清虚道长辞行',['七处都看过了？','这条路他陪你走到这里。剩下的，照你自己的意思走。']),
    ],
  },
};

export const SIDE_RULE = { reach: 2.3, forgeMax: 9, duelOffset: 4, granny: 4 };
