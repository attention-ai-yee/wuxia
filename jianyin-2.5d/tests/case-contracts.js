export function contracts({J,begin,full,steps}) {
  const {game:g,ui}=J(),bad=[];
  const expect=(ok,t)=>{if(!ok)bad.push(t);};
  begin(full());
  const board=(choice)=>{
    g.near={t:'npc',o:g.npcs.find(n=>n.talk==='board')};
    g.interact();
    for(let i=0;i<8 && !ui.dlg?.querySelector('.ch button');i++) ui.dlgNext();
    const b=[...ui.dlg.querySelectorAll('button')].find(n=>n.textContent.includes(choice));
    if(!b) throw Error('官差没有 '+choice);
    b.click();
  };
  const offers=g.bountyOffers();
  expect(new Set(offers.map(o=>o.type)).size===3,'榜上差事重复');
  board('缉拿');
  const hunt=g.save.bounty;
  g.enter(hunt.map);
  const elite=g.foes.find(f=>f.wanted);
  expect(!!elite && g.foes.filter(f=>f.elite && !f.site).length===1,'没找到通缉目标');
  const ordinary=g.foes.find(f=>!f.wanted);
  g.killFoe(ordinary,{type:'sword'});expect(hunt.k===0,'路人冒领缉拿赏金');
  g.killFoe(elite,{type:'sword'});expect(hunt.k===1,'精英未计入');
  g.enter('town');const silver=g.save.silver;board('领赏');g.claimBounty();
  expect(!g.save.bounty && g.save.silver===silver+hunt.silver,'重复领赏或少给银两');
  board('息内清剿');
  const rush=g.save.bounty, budget=rush.left;
  steps(4);expect(rush.left===budget,'尚未进图就开始计时');
  g.enter(rush.map);
  g.paused=true;steps(20);g.paused=false;
  expect(rush.left===budget,'暂停仍计时');
  rush.left=.06;steps(8);expect(rush.failed,'超时没有失败');
  g.enter('town');board('重新揭榜');
  expect(!rush.failed && rush.left===budget && !rush.k,'重试没有重置');
  g.enter(rush.map);
  g.foes.filter(f=>!f.boss).slice(0,rush.n).forEach(f=>g.killFoe(f,{type:'fist'}));
  expect(rush.k===rush.n && !rush.failed,'清剿未完成');
  for(const limit of ['dry','fist','alive']){
    begin(full({map:'grove',bounty:{type:'limit',limit,n:2,k:0,map:'grove',silver:55,xp:3}}));
    const b=g.save.bounty;
    if(limit==='dry') { g.player.hp=10;g.drink(); }
    if(limit==='fist') { g.cast(1); }
    if(limit==='alive') { g.player.inv=0;g.hurtPlayer(1e5,null); }
    expect(b.failed,'违反条件没失败 '+limit);
    g.killFoe(g.foes[0],{type:'fist'});expect(!b.k,'失败后还在计数');
  }
  return bad;
}
