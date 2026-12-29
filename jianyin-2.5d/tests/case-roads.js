// 用正式的进图、行迹和商店入口验证，时间只在战斗帧里推进。
export function roads({ J, begin, full }) {
  const {game:g,ui}=J(),bad=[];
  const check=(ok,msg)=>{if(!ok) bad.push(msg);};
  const pass=seconds=>{for(let i=0;i<seconds*30;i++) g.update(1/30);};
  const advance=(until,seconds)=>{
    for(let i=0;i<seconds*30&&!until();i++) g.update(1/30);
    return !!until();
  };
  const quiet=()=>{
    g.foes=g.foes.filter(f=>f.raid);
    g.sites=[];
    g.scenes.off=true;
    g.cine=false;
  };
  const start=()=>{
    begin(full({map:'grove',at:[-46,3],main:3,lv:5}));
    quiet();
    pass(6);
    return g.save.road;
  };
  function price() {
    const before=g.save.silver;
    ui.shop('买药',['pill']);
    ui.win.querySelector('.list button').click();
    ui.close();
    return before-g.save.silver;
  }
  let w=start();
  check(w.cart?.phase==='travel','进入竹林西路后没有发车');
  const x=w.cart?.x;
  pass(1);
  check(w.cart?.x>x,'药车没有自主行进');
  const frozen=JSON.stringify(w);
  ui.open('map');
  ui.win.querySelector('.road-open')?.click();
  check(ui.win.querySelectorAll('.road-houses article').length===3,'舆图没有三家风闻');
  pass(1);check(JSON.stringify(w)===frozen,'看风闻时仍推进时钟');
  ui.win.querySelector('.road-track')?.click();
  check(g.pin?.id==='road-cart' && !g.paused,'不能从风闻标出竹林西路');
  g.place(g.player,-32,4);
  const party=()=>g.foes.filter(f=>f.raid&&!f.dead);
  if(!advance(()=>party().length===2,20))return [...bad,'没有按赤沙寨声势生成劫匪'];
  const first=party()[0];
  g.killFoe(first,{type:'sword',mul:1});
  pass(.2);
  const count=g.save.mainN;
  const before=g.save.silver;
  g.persist(true);
  const data=JSON.parse(localStorage.getItem('jianyin25-3'));
  check(data.v===6 && data.road.cart.kills===1 && count===0,'行迹没有记住击退人数，或误计主线');
  data.at=[-32,4];
  begin(data);quiet();w=g.save.road;
  pass(.1);
  check(party().length===1,'读档后复活劫匪或重复刷人');
  for(const f of party())g.killFoe(f,{type:'sword',mul:1});
  pass(12);
  check(!w.cart && w.passed===1 && w.rescued===1 && w.power[0]>48 && w.power[1]<54,'救车后局势未变化');
  check(g.save.silver===before+45 && g.save.mainN===0,'谢银或主线计数不符');
  check(price()===19,'送达未按优惠药价扣银');
  pass(2);
  check(g.save.silver===before+45-19,'多次领取谢银');
  w=start();
  g.enter('town');quiet();
  pass(52);
  check(w.lost===1 && !w.cart && w.power[1]>54 && !party().length,'离图后劫匪未自行得手或闯入镇内');
  check(price()===26,'遇劫后药价未上涨');
  const now=w.time;
  g.quests.duel={};
  // 特殊玩法有独立战场，不能在其中继续商路结算。
  g.stepWorld(1/30);
  g.quests.duel=null;
  check(w.time===now,'切磋中商路仍在推进');
  w.next=w.time+.1;
  w.power=[90,28,70];
  pass(2);
  check(w.cart?.lives.length===1 && w.cart.help,'强镖局未派人或山寨衰落未减少劫匪');
  pass(47);
  check(w.passed===1 && !w.rescued && w.lost===1,'无人干预时援兵未能独立解围');
  return bad;
}
