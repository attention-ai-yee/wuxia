export function medicine({J,full,begin,steps}) {
  const {game:g,ui,makeFoe,view}=J();
  const bad=[], check=(v,m)=>{if(!v)bad.push(m);};
  begin(full({herbs:0}));
  const recipe=name=>[...ui.win.querySelectorAll('.card')].find(c=>c.textContent.includes(name)).querySelector('button');
  ui.pharmacy();
  check(recipe('回气散').disabled && recipe('铁骨膏').disabled,'缺草药或未得方仍可制药');
  g.save.herbs=16; g.save.silver=0; ui.pharmacy();
  check(recipe('解毒丹').disabled,'无银可制药');
  g.save.silver=200;g.save.side.dregs={done:true};ui.pharmacy();
  for(const name of ['金创药','回气散','解毒丹','铁骨膏','火油']) recipe(name).click();
  check(g.save.pill===10 && g.save.herbs===7 && g.save.silver===142,'炼药材料或银两结算错误');
  ui.bag();recipe('火油').click();ui.close();
  begin(JSON.parse(localStorage.getItem('jianyin25-3')));
  const p=g.player,s=g.save;
  check(s.secondary==='oil' && Object.keys(s.meds).length===4,'副药未保存');
  const grass=g.herbs[0], before=s.herbs;
  g.near={t:'herb',o:grass};g.interact();g.interact();
  check(!grass.on && s.herbs===before+1,'同一株药被重复采集');
  grass.wait=.04; steps(4);check(grass.on,'草药没有再生');
  p.hp=100;g.press('KeyQ');g.press('KeyT');
  check(p.hp>100 && p.act?.dose && p.pillCd>0 && s.meds.oil===1,'喝药动作、共用冷却');
  function use(k) {
    steps(25);p.pillCd=0;p.inv=0;p.hurt=0;s.secondary=k;g.press('KeyT');
    check(!s.meds[k] && p.pillCd>0,'未消耗 '+k);
  }
  p.qi=1;use('breath');check(p.qi>50,'回气散无效');
  p.chill=p.poison=p.burn=5;p.burnD=p.poisonD=1;
  use('clear');g.hurtPlayer(20,null,{el:'poison'});
  check(!p.chill && !p.poison && !p.burn,'解毒或免疫无效');
  g.buffs.clear.t=.02;steps(8);p.inv=0;g.hurtPlayer(20,null,{el:'chill'});
  check(p.chill>0 && !g.buffs.clear,'免疫过期无效');
  use('iron');const hp=p.hp;g.hurtPlayer(50,null);
  check(hp-p.hp<36 && !p.hurt && p.act?.dose,'铁骨膏未减伤或仍被击断');
  g.buffs.iron.t=.01;steps(10);check(!g.buffs.iron,'铁骨膏未过期');
  use('oil');steps(32);
  const f=makeFoe('thug',p.x+1,p.z,1,{hp:2000,maxHp:2000,stun:5});
  g.foes=[f];
  const q=view.project(f.x,p.gy+.6,f.z);
  g.mouse.x=q.x;g.mouse.y=q.y;g.tap();steps(24);
  check(f.burn>0,'火油未附在普通攻击上');
  g.buffs.oil.t=.05;steps(15);check(!g.buffs.oil,'火油未结束');
  return bad;
}
