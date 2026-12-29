// 先救车，再在风闻里接亲护，最后检查当面领药与追兵。用同一份行迹验证因果。
export function favor({ J,begin,full }) {
  const {game:g,ui}=J(),bad=[];
  const check=(ok,msg)=>{if(!ok)bad.push(msg);};
  const pass=t=>{for(let i=0;i<Math.ceil(t*30);i++)g.update(1/30);};
  function quiet() {
    g.foes=g.foes.filter(f=>f.raid||f.hunter);
    g.sites=[];g.scenes.off=true;g.cine=false;
  }
  const board=()=>{
    ui.roadNews();
    const tabs=ui.win.querySelectorAll('.road-tabs button');
    tabs[1]?.click();
    check(ui.win.querySelectorAll('.favor-row').length===3,'人情页缺少一家');
  };
  const claim=()=>{
    g.near={t:'npc',o:g.npcs.find(o=>o.talk==='elder')};
    g.interact();
    for(let i=0;i<25 && !ui.dlg?.querySelector('.ch button');i++)ui.dlgNext?.();
    const give=[...ui.dlg.querySelectorAll('button')].find(b=>b.textContent.includes('谢礼'));
    if(give)give.click();
    else [...ui.dlg.querySelectorAll('button')].find(b=>b.textContent.includes('告辞'))?.click();
    return !!give;
  };
  const help=()=>{
    g.place(g.player,-31,5);
    for(let i=0;i<690&&!g.foes.some(f=>f.raid);i++)g.update(1/30);
    for(const f of g.foes)if(f.raid)g.killFoe(f,{type:'sword',mul:1});
    pass(11);
  };
  let s=full({main:3,map:'grove',at:[-46,3],lv:6});
  begin(s);quiet();
  pass(.2);
  board();
  check(!ui.win.querySelector('.favor-action button'),'未结交就能领药或接委托');
  ui.close();
  help();
  board();
  ui.win.querySelector('.favor-action button')?.click();
  check(s.flags.waybill===2 && !ui.win.querySelector('.favor-action button'),'不能接委托或能重复接');
  ui.close();
  s.road.next=s.road.time+.1;
  const cash=s.silver;
  help();
  check(s.road.rescued===2 && s.silver===cash+80 && s.flags.waybillPaid===1 && !s.flags.waybill,'亲护未交差或谢银不对');
  g.enter('town');quiet();pass(7);
  check(!g.foes.some(f=>f.hunter),'追兵闯入青溪镇');
  const pills=s.pill;
  check(claim() && s.pill===pills+2,'药行没有托白老郎中赠药');
  s=JSON.parse(localStorage.getItem('jianyin25-3'));begin(s);quiet();
  check(!claim()&&s.pill===pills+2,'读档后能重复领药');
  g.enter('grove',[-12,4]);quiet();
  pass(.3);
  check(s.flags.huntWarned && !g.foes.some(f=>f.hunter),'没有先发追杀预告');
  pass(5);
  const h=g.foes.find(f=>f.hunter);
  check(h,'赤沙追兵没有现身');
  if(h) {
    g.killFoe(h,{type:'sword',mul:1});pass(.3);
    check(s.flags.huntersBeaten===1 && !s.flags.huntStarted && !s.mainN,'追兵未结算或误计主线');
  }
  // 山寨占优时，足够的个人交情仍能换来快马支援。本人未到场不发谢银。
  g.enter('town');quiet();s.road.power=[25,80,50];s.road.next=s.road.time+.1;
  const balance=s.silver;
  pass(2);check(s.road.cart?.help,'镖局没有派出援手');
  pass(39);
  check(s.flags.helpedLoad===3,'援手没有随药车压阵');
  check(s.road.passed===3 && s.silver===balance,'援兵未守住药车或冒领谢银');
  return bad;
}
