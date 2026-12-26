export function side({J,begin,full,steps}) {
  const {game:g,ui,SIDE,TRACES,makeFoe,tick}=J();
  const bad=[], expect=(ok,m)=>{if(!ok) bad.push(m);};
  const save=()=>JSON.parse(localStorage.getItem('jianyin25-3'));
  function option(label) {
    for(let i=0;ui.dlg && !ui.dlg.querySelector('.ch button') && i<30;i++) ui.dlgNext();
    if (!label) return;
    const buttons=[...(ui.dlg?.querySelectorAll('.ch button') || [])];
    const b=buttons.find(q=>q.textContent.includes(label));
    if(!b) throw Error(label+' 未出现，可选 '+buttons.map(q=>q.textContent).join('、'));
    b.click();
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
  begin(full({escorts:1,flags:{granny:1}}));
  for(const id of ['letter','blade','dregs','flag']) accept(id);
  ui.open('journal');
  expect(ui.win.querySelector('.completed').textContent.includes('采药阿婆'),'旧存档缺少阿婆');
  expect(ui.win.querySelectorAll('.quest-row button').length===4,'多件任务未共存');
  const buttons=ui.win.querySelectorAll('.quest-row button');
  buttons[2].click();
  expect(g.save.tracked==='dregs' && g.quests.target()?.to==='valley','追踪换图标记错误');
  expect(g.quests.detail().includes('0/3'),'追踪目标未显示初始计数');
  ui.close(); tick(1/60);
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
  meet('dregs','elder');
  expect(!g.save.side.dregs.done && g.save.herbs===4,'草药不足时也能交差');
  g.save.herbs=5;
  meet('dregs','elder','交出');
  expect(g.save.herbs===0 && g.save.side.dregs.done,'药渣未扣药');
  g.enter('grove');
  g.save.bounty={kind:'archer',map:'grove',k:0,n:2};
  const oldMain=g.save.main;
  g.save.main=3; g.save.mainN=0;
  win('archer');
  expect(g.save.mainN===1 && g.save.bounty.k===1 && g.save.side.letter.step===1,'共用击杀漏记');
  g.save.main=oldMain;
  g.enter('town'); meet('letter','scholar','送去');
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
  for(const id of Object.keys(SIDE)) expect(g.save.side[id]?.done,id+' 未了结');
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
