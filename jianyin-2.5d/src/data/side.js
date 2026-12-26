// 一步只认一种凭据。步骤顺序也用于存档，已有步骤不能重排。
export const TRACES = [
  ['wudang', -6, 6, '云台松下', '松根压着一枚铜钱。师父算卦，从来只肯算晴雨。'],
  ['temple', -3, 13, '少室前院', '石缝里还有半截扫帚柄。那年他替我扫了三个月的雪。'],
  ['town', -16, 1.6, '酒肆门前', '门槛上深一道浅一道，是他教我量步子留下的。'],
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
    title:'镖旗', npc:'escortmaster', gate:5, escort:true, reward:{ silver:90, escortBonus:.2, learn:'qinna' },
    intro:['昨天水上漂来一面威远旗，旗角的针脚却不对。','那人自称快刀钟九，拿它收了三道过路钱。','他就在镖局门外。替我把旗拿回来。'],
    steps:[
      { type:'duel', npc:'escortmaster', text:'在镖局门外单挑快刀钟九', kind:'blade', name:'快刀钟九',
        lines:['好一面威远旗。你扛得住这两个字么？'], dye:[.83,.63,.47,0], hp:2.8 },
      visit('escortmaster','向沈镖头交还镖旗',['一面旗沉不沉，压在走镖人的肩上才知道。','往后你来押镖，照旧例多分两成。','这手「缠丝擒拿」你也学去。镖旗叫人夺了，隔着几步也要夺得回来。']),
    ],
  },
  questions: {
    title:'前院三问', npc:'monk', gate:12, reward:{ sp:1, learn:'jinzhong' },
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

export const FAR = {
  spring: {
    title:'指上春风', npc:'doctor', gate:8, reward:{ learn:'yiyang' },
    intro:['毒是拔了，谷里却还躺着六个中了刺客暗手的人。','穴道封死，汤药灌不进去。得有人用指力替他们解开。','先替我把谷中的刺客赶走，再采些新草来。'],
    steps:[
      hunt('valley','assassin',2,'赶走回春谷中的血衣刺客'),
      { type:'herbs', npc:'doctor', n:6, text:'带六株草药给回春谷的苏女医',
        lines:['够了。你看好，这一指要落在膻中，三分力，七分意。','能救人的指法，也能定住人。它叫「一阳指」。'] },
    ],
  },
  steps: {
    title:'水上足迹', npc:'duan', gate:9, reward:{ learn:'lingbo' },
    intro:['你可曾见过有人踩着水走路？','我见过。她每到一处水边，就留下一只湿脚印，等我去找。','我找了三处就懒了。剩下的，你替我走完？'],
    steps:[
      { type:'place', map:'valley', x:12, z:-9, title:'潭边', text:'水上足迹 · 回春谷的瀑布潭边', say:'石上一只浅浅的脚印，脚尖朝西。水从上面淌过，它却不散。' },
      { type:'place', map:'grove', x:3.5, z:12, title:'溪畔', text:'水上足迹 · 听竹林的溪流西岸', say:'第二只脚印落在溪石上。两步之间，隔着整条溪。' },
      { type:'place', map:'town', x:-21, z:7.4, title:'渡口', text:'水上足迹 · 青溪镇的渡口', say:'第三只脚印踏在渡口木板边，后面再没有了。她是从水面上走的。' },
      visit('duan','回潭边把足迹的走法告诉段公子',['左三右二，进一退半……原来是照着卦位走的。','她哪里是等我，分明是在教我。可惜我太懒。','这套步子叫「凌波微步」。你记住了，就算我也走过。']),
    ],
  },
  bloodsaber: {
    title:'血刀残谱', npc:'smith', gate:10, reward:{ learn:'xuefeng' },
    intro:['雷震天那口刀我看过，刀背上有血槽，不是中原的打法。','他手下还有几个刀手偷学过，招式不全，倒把自己人伤了。','把他们清了，免得祸害旁人。残谱若找得到，带来我看看。'],
    steps:[
      hunt('fort','blade',5,'在赤沙寨击退偷练血刀的刀手'),
      { type:'duel', npc:'smith', text:'在铁匠铺外迎战追来的血刀传人', kind:'blood', name:'血刀传人',
        lines:['谱子交出来！那是我师门的东西。','（来人提刀堵在铺子门口，满身酒气。）'], hp:2.4 },
      visit('smith','把残谱交给老陈',['这谱子缺的是收势，难怪越练越疯。','我打了一辈子刀，懂一点：刀转得起来，更要停得下来。','收势我替你补上了。拿去，别学他们。']),
    ],
  },
  purple: {
    title:'紫气东来', npc:'taoist', gate:11, reward:{ inner:'zixia' },
    intro:['有一门功夫，要在日出时看着东边练。','我年轻时看过三处日出，每一处都写了半句口诀。','字还在不在，我也说不准。你若肯走，走到了自然明白。'],
    steps:[
      { type:'place', map:'fort', x:30, z:11, title:'寨东', text:'紫气东来 · 赤沙寨东头望日处', say:'石上刻着：「气如朝霞，初起最淡。」' },
      { type:'place', map:'temple', x:18, z:3, title:'银杏下', text:'紫气东来 · 少室山前院东侧银杏旁', say:'树身上刻着：「淡而不断，方能燎原。」' },
      { type:'place', map:'wudang', x:27, z:-6, title:'崖东', text:'紫气东来 · 武当云台东崖', say:'崖边刻着：「火候到时，不必催它。」天边正好亮起来。' },
      { type:'duel', npc:'taoist', text:'找清虚道长的弟子印证口诀', kind:'disciple', name:'守炉弟子', spare:true, hp:2.4,
        lines:['口诀齐了，就差一场真打。','我这弟子守了十年丹炉，火气正旺。你去试试他。'] },
      visit('taoist','听清虚道长讲完口诀',['看见了么？他越急，你越稳。','这便是「紫霞神功」。别拿它烧屋子。']),
    ],
  },
  ninefold: {
    title:'九阴残卷', npc:'scholar', gate:15, reward:{ inner:'jiuyin' },
    intro:['我收过一页残纸，寒气重得墨都结冰。','上面三个字，九阴经。其余的，听说在血衣卫手里，藏在寒山。','少侠，这回我不问价。我只想知道后面写了什么。'],
    steps:[
      hunt('snow','blood',6,'从寒山雪岭的血衣卫身上夺回残页'),
      { type:'place', map:'snow', x:-6, z:4, title:'冰湖边', text:'九阴残卷 · 寒山雪岭冰湖北岸', say:'残页贴在冰面上，字迹一点点浮出来：「至阴处，有一线阳。」' },
      { type:'place', map:'temple', x:9, z:-11, title:'藏经处', text:'九阴残卷 · 少室山大殿东侧', say:'老僧扫到这里就停了扫帚，留下半页压在石缝里的经文。' },
      visit('scholar','把残卷带回给陆书生拼合',['合上了！原来第一页是劝人别练的。','我抄一份留着读，真本你拿走。这样的东西，不该摆在摊子上。']),
    ],
  },
};
Object.assign(SIDE, FAR);

export const SIDE_RULE = { reach: 2.3, forgeMax: 9, duelOffset: 4, granny: 4 };
