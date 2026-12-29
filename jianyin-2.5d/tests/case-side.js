// 只有这五件传武学，别处不许顺手送
const TALE_ARTS = {
  tale_tea_smuggle: 'jili', tale_bell_crack: 'qishang', tale_night_sutra: 'shihou',
  tale_cloud_ink: 'huagu', tale_sword_sheath: 'douzhuan',
};

export function side({J,begin,full,steps}, menu = false) {
  const {game:g,ui,SIDE,TRACES,makeFoe,tick}=J();
  const bad=[], expect=(ok,m)=>{if(!ok) bad.push(m);};
  const save=()=>JSON.parse(localStorage.getItem('jianyin25-3'));
  function option(label) {
    const choices = menu ? buttons() : ui.options();
    if (!label) return;
    const choice = choices.find(([text]) => text.includes(label));
    if (!choice) throw Error(label + ' 未出现，可选 ' + choices.map(([text]) => text).join('、'));
    choice[1]();
  }
  function buttons() {
    for (let i = 0; ui.dlg && !ui.dlg.querySelector('.ch button') && i < 30; i++) ui.dlgNext();
    return [...(ui.dlg?.querySelectorAll('.ch button') || [])].map(b => [b.textContent, () => b.click()]);
  }
  function talk(npc,...labels) {
    g.near={t:'npc',o:g.npcs.find(n=>n.talk===npc)};
    g.interact();
    for(const label of labels) option(label);
  }
  function accept(id) { talk(SIDE[id].npc,'接下 · '+SIDE[id].title,'应下'); }
  function meet(id,npc,decision) { talk(npc,'续谈 · '+SIDE[id].title,decision); }
  const win=kind=>{
    const f=g.foes.find(a=>a.kind===kind && !a.dead);
    if(!f) throw Error('缺少敌人 '+kind);
    g.killFoe(f,{type:'fist'});
  };
  // 学武学、内功的五条支线，从没学过的存档一步步走完
  const FAR=['ironshoulder','hunter','hundred','spring','steps','bloodsaber','purple','ninefold','sixveins','dragonpalm','taijisword'];
  const STORIES=['sugar','forty8','badges','stair'];
  const TALES=['tale_bamboo_flute','tale_tea_smuggle','tale_bitter_root','tale_wine_jar','tale_salt_cart','tale_banner_ash','tale_bell_crack','tale_night_sutra','tale_cloud_ink','tale_sword_sheath',
    'road_town', 'road_grove', 'road_valley', 'road_fort', 'road_temple', 'road_wudang', 'road_snow'];
  function far() {
    for(const id of FAR) expect(!g.quests.available(id),id+' 已学会还能接');
    const s=full();for(const k of ['tieshan','yiyang','lingbo','xuefeng','liumai','lianzhu','chuanyun','xianglong','taiji']) delete s.skills[k];
    s.inners={chunyang:1};s.inner='chunyang';begin(s);
    // 走到人跟前再说话。站在入口时附近的敌人会上前，有敌人在侧不能交谈
    const home=npc=>['town','valley','temple','wudang'].find(id=>{g.enter(id);const n=g.npcs.find(q=>q.talk===npc);if(n){g.foes=[];g.place(g.player,n.x+1.4,n.z+.6);}return !!n;});
    for(const id of FAR) {
      const q=SIDE[id],reward=q.reward.learn ? ['skills',q.reward.learn] : ['inners',q.reward.inner];
      const main=g.save.main;g.save.main=q.gate-1;
      expect(!g.quests.available(id),id+' 进度不到就能接');g.save.main=main;
      home(q.npc);accept(id);
      expect(!!g.save.side[id],id+' 没接到');
      for(const step of q.steps) {
        const now=g.save.side[id].step;
        if(step.type==='kill') { g.enter(step.map);for(let i=0;i<step.n;i++) { if(!g.foes.some(f=>f.kind===step.kind && !f.dead)) g.enter(step.map);win(step.kind); } }
        else if(step.type==='place') { g.enter(step.map);g.place(g.player,step.x,step.z);g.quests.update();expect(!!ui.dlg,id+' '+step.title+' 没有触发');option(); }
        else {
          if(step.type==='herbs') g.save.herbs=step.n;
          home(step.npc);talk(step.npc,'续谈 · '+q.title);
          ui.options()[0]?.[1]();
          if(step.type==='duel') { g.foes[0].block=0;g.hitFoe(g.foes[0],{mul:1000,type:step.allow?.[0] || 'sword'});steps(30);
            if(g.save.side[id].step===now) { talk(step.npc,'续谈 · '+q.title);option(); } }
        }
        ui.options();
        expect(g.save.side[id].step>now || g.save.side[id].done,id+' 停在第 '+(now+1)+' 步');
      }
      const art=reward[1];
      if (g.save.flags['manual_'+art]) {
        expect(!g.save[reward[0]][art] && !g.save.slots.includes(art),id+' 领谱时自动学会或装入');
        g.save.sp=10; g.save.silver=1000; g.save.ore.shutie=4;
        g.save.herb={sanqi:2,fuling:2}; g.save.herbs=4;
        expect(g.studyArt(art) && !g.studyArt(art),id+' 未独立研习或重复扣费');
      }
      expect(g.save.side[id].done && g.save[reward[0]][art]>0,id+' 没学到 '+art);
      ui.close();
    }
  }
  const first=full({escorts:1,flags:{granny:1}});delete first.skills.qinna;begin(first);
  for(const id of ['letter','blade','dregs','flag']) accept(id);
  if (menu) {
    ui.open('journal');
    expect(ui.win.querySelector('.completed').textContent.includes('采药阿婆'),'已了结里缺少阿婆');
    expect(ui.win.querySelectorAll('.quest-row button').length===4,'多件任务未共存');
    const buttons=ui.win.querySelectorAll('.quest-row button');
    buttons[2].click();
    expect(g.save.tracked==='dregs' && g.quests.target()?.to==='valley','追踪换图标记错误');
    expect(g.quests.detail().includes('0/3'),'追踪目标未显示初始计数');
    ui.close(); tick(1/60);
    return bad;
  }
  g.save.tracked = 'dregs';
  steps(1);
  meet('blade','keeper');
  g.enter('valley');
  win('poison');
  g.persist(true);
  begin(save());
  expect(g.save.side.dregs.count===1 && g.save.tracked==='dregs','计数或追踪读档失败');
  expect(g.quests.detail().includes('1/3'),'追踪面板读档后计数丢失');
  g.revive();
  expect(g.save.side.dregs.count===1,'倒下后支线进度丢失');
  win('poison'); win('poison');
  g.enter('town');
  g.save.herbs=4;
  expect(!g.quests.handIns().has('elder'),'材料不足却亮可交');
  meet('dregs','elder');
  expect(!g.save.side.dregs.done && g.save.herbs===4,'草药不足时也能交差');
  g.save.herbs=5;
  expect(g.quests.handIns().has('elder'),'材料已齐没有交付标记');
  meet('dregs','elder','交出');
  expect(g.save.herbs===6 && g.save.herb.fuling===3 && g.save.herb.sanqi===3 &&
    g.save.side.dregs.done && !g.quests.handIns().has('elder'),'药渣未扣药、未给真药或交付标记未消失');
  g.enter('grove');
  g.save.bounty={kind:'archer',map:'grove',k:0,n:2};
  const oldMain=g.save.main;
  g.save.main=3; g.save.mainN=0;
  win('archer');
  expect(g.save.mainN===1 && g.save.bounty.k===1 && g.save.side.letter.step===1,'共用击杀漏记');
  g.save.main=oldMain;
  g.enter('town');
  expect(g.quests.handIns().has('scholar'),'未追踪的支线没有标记');
  meet('letter','scholar','送去');
  g.enter('valley'); const initial=g.save.silver; meet('letter','doctor');
  expect(g.save.side.letter.choice==='deliver' && g.save.silver===initial+SIDE.letter.reward.silver,'未寄的信结局出错');
  g.enter('fort'); win('brute'); g.enter('town');
  const silver=g.save.silver;
  meet('blade','smith','青锋剑');
  expect(g.save.weapons.iron===3 && g.save.silver===silver,'重铸收费或等级错误');
  meet('flag','escortmaster','过招');
  expect(g.foes.length===1 && g.foes[0].name==='快刀钟九','镖旗单挑不独立');
  g.hitFoe(g.foes[0],{mul:1000,type:'sword'});
  steps(30); meet('flag','escortmaster');
  g.enter('temple');
  accept('questions');
  for(const type of ['fist','finger','sword']){
    meet('questions','monk','过招');
    const f=g.foes[0];
    f.block=0;
    expect(!g.hitFoe(f,{mul:1000,type:'hidden'}),'用错武学也能过关');
    g.hitFoe(f,{mul:1000,type});steps(30);
  }
  meet('questions','monk');
  g.enter('wudang');accept('master');
  for(const [map,x,z] of TRACES){
    g.enter(map); g.place(g.player,x,z);
    g.quests.update(); expect(!!ui.dlg,'未触发旧迹 '+map);option();
  }
  g.enter('wudang');meet('master','taoist');
  for(const id of Object.keys(SIDE)) if(!FAR.includes(id) && !STORIES.includes(id) && !TALES.includes(id)) expect(g.save.side[id]?.done,id+' 未了结');
  far();
  // 0.13.1 四条支线从头走到尾（含中途读档，以及六十二块腰牌的见官与放走两条线）
  {
    const homes = Object.fromEntries(Object.entries(J().STORY.NPC).filter(([, n]) => n.map).map(([k, n]) => [k, n.map]));
    const home = npc => (homes[npc] ? [homes[npc]] : ['town', 'valley', 'temple', 'wudang']).find(id => {
      g.enter(id);
      const n = g.npcs.find(q => q.talk === npc);
      if (n) { g.foes = []; g.place(g.player, n.x + 1.2, n.z + .6); }
      return !!n;
    });
    const runStory = (id, opts = {}) => {
      const q = SIDE[id];
      begin(full({ main: q.gate - 1, flags: opts.flags || {}, herbs: 0, herb: {} }));
      expect(!g.quests.available(id), id + ' 进度不到就能接');
      begin(full({ main: q.gate, flags: opts.flags || {}, herbs: 0, herb: {} }));
      home(q.npc);
      accept(id);
      expect(!!g.save.side[id], id + ' 没接到');
      const list = q.alt && g.save.side[id].branch === 'spare' ? q.alt : q.steps;
      for (let i = 0; i < list.length; i++) {
        // 中途存读档一次，确认步骤与分支不丢失
        if (i === 1) {
          g.persist(true);
          begin(save());
          expect(g.save.side[id]?.step === 1, id + ' 中途读档后步骤丢失');
        }
        const step = g.quests.step(id), now = g.save.side[id].step;
        if (step.type === 'place') {
          g.enter(step.map);
          g.foes = [];
          if (!g.walkable(step.x, step.z)) bad.push(`${id} ${step.title} 不可达`);
          g.place(g.player, step.x, step.z);
          g.quests.update();
          expect(!!ui.dlg, `${id} ${step.title} 没有触发`);
          option();
        } else if (step.type === 'herbs') {
          home(step.npc);
          // 寻常草药不够真药材时，不能交差
          g.save.herbs = 5; g.save.herb = {};
          meet(id, step.npc);
          expect(g.save.side[id].step === now, id + ' 没有真药材也能交差');
          g.save.herb = { ...step.need };
          g.save.herbs = Object.values(step.need).reduce((a, b) => a + b, 0);
          meet(id, step.npc, '交出');
        } else {
          home(step.npc);
          meet(id, step.npc);
          option();
        }
        ui.options();
        expect(g.save.side[id].step > now || g.save.side[id].done, `${id} 停在第 ${now + 1} 步`);
      }
      expect(g.save.side[id].done, id + ' 未了结');
      if (id === 'forty8') expect((g.save.meds.pill2 || 0) >= 2, '第四十八次未发续断膏');
    };
    runStory('sugar');
    runStory('forty8');
    runStory('badges', { flags: { jail: 1 } });
    expect(g.save.side.badges.branch === 'jail', '见官结局未走陪葬线');
    runStory('badges', { flags: { spare: 1 } });
    expect(g.save.side.badges.branch === 'spare', '放走结局未走送还线');
    runStory('stair');
    // 第二轮十件支线：每件从头走到尾、每个选择各走一次、中途存读档一次
    for (const id of TALES) {
      const q = SIDE[id];
      expect(q && q.steps.length >= 4 && q.steps.length <= 6, `${id} 步骤数不在 4-6 步`);
      expect(q.reward.learn === TALE_ARTS[id] && !q.reward.inner, `${id} 的武学奖励和约定不符`);
      const pickStep = q.steps.find(st => st.pick);
      expect(!!pickStep && pickStep.pick.length >= 2, `${id} 缺少分支选择`);
      expect(q.steps.some(st => st.type !== 'kill'), `${id} 缺少非战斗步骤`);
      for (const opt of pickStep.pick) {
        const start=full({ main: q.gate, silver: 200, herbs: 10, herb: {} });
        if (q.reward.learn) delete start.skills[q.reward.learn];
        begin(start);
        home(q.npc);
        accept(id);
        expect(!!g.save.side[id], `${id} 未接到`);
        for (let i = 0; i < q.steps.length; i++) {
          if (i === 1) {
            g.persist(true);
            begin(save());
            expect(g.save.side[id]?.step === 1, `${id}(${opt.key}) 中途读档后步骤丢失`);
          }
          const step = g.quests.step(id), now = g.save.side[id].step;
          if (step.type === 'place') {
            g.enter(step.map);
            g.foes = [];
            if (!g.walkable(step.x, step.z)) bad.push(`${id} ${step.title} 不可达`);
            g.place(g.player, step.x, step.z);
            g.quests.update();
            expect(!!ui.dlg, `${id} ${step.title} 未触发`);
            option();
          } else if (step.type === 'kill') {
            g.enter(step.map);
            for (let k = 0; k < step.n; k++) {
              if (!g.foes.some(f => f.kind === step.kind && !f.dead)) g.enter(step.map);
              win(step.kind);
            }
          } else if (step.type === 'herbs') {
            home(step.npc);
            g.save.herbs = step.n;
            meet(id, step.npc, '交出');
          } else if (step.pick) {
            home(step.npc);
            meet(id, step.npc, opt.text);
            option();
          } else {
            home(step.npc);
            meet(id, step.npc);
            option();
          }
          ui.options();
          expect(g.save.side[id].step > now || g.save.side[id].done, `${id}(${opt.key}) 停在第 ${now + 1} 步`);
        }
        expect(g.save.side[id].done && g.save.side[id].choice === opt.key, `${id}(${opt.key}) 未正确记录结局`);
        if (id.startsWith('road_')) {
          const after = J().STORY.talk(g, q.npc);
          expect(after.pages.some(p => p.say === opt.after), id + ' 没记住' + opt.key);
          expect(!g.quests.offer(q.npc), id + ' 交差后还能重接');
        }
      }
    }
  }
  begin(full());accept('letter');g.enter('grove');win('archer');g.enter('town');
  meet('letter','scholar','不送');option();
  expect(g.save.side.letter.done && g.save.side.letter.choice==='keep','未验证留信结局');
  expect(!g.quests.available('flag'),'未押镖就接到了镖旗');
  const e=makeFoe('poison',0,0,1);
  g.save.side.dregs={step:0,count:0};g.map.id='valley';
  g.escort={};g.quests.kill(e);g.escort=null;
  g.arena={};g.quests.kill(e);g.arena=null;
  expect(g.save.side.dregs.count===0,'护镖、论剑台误计入支线');
  return bad;
}
