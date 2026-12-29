// 同一批失药分别验证半途截回和回镇寻药，两条路线都要能落脚。
export function pursuit({J,begin,full}) {
  const {game:g,ui}=J(), bad=[];
  const check=(ok,msg)=>{if(!ok) bad.push(msg);};
  const pass=t=>{for(let i=0;i<Math.round(t*30);i++)g.update(1/30);};
  function quiet() {
    g.foes=g.foes.filter(f=>f.courier||f.raid);
    g.sites=[]; g.scenes.off=true; g.cine=false;
  }
  function start(serial) {
    const s=full({main:3,map:'grove',at:[-46,3]});
    s.road.serial=serial-1;
    begin(s);quiet();pass(18);
    const c=s.road.cart;
    check(c?.phase==='raid','药车未遇袭');
    c.help=false;c.hp=1;
    pass(2.65);
    check(!s.road.cart&&s.flags.stolenLoad===serial,'失货没有留下追赃机会');
    g.place(g.player,-28,4);
    pass(.1);
    return s;
  }
  for (const serial of [1,2]) {
    const s=start(serial);
    const runner=()=>g.foes.find(f=>f.courier&&!f.dead);
    check(runner(),'没有携药逃匪');
    const x=runner()?.x;
    pass(4);
    check(runner()?.x>x,'逃匪没有沿车辙离开');
    const money=s.silver;
    if (runner())g.killFoe(runner(),{type:'sword',mul:1});
    pass(.2);
    check(!s.flags.stolenLoad && s.flags.recoveredLoads===1 && s.silver===money+30,'追赃奖励有误');
    check(!s.mainN && s.road.power[2]===50,'追赃误计主线或没有补货');
    check(!runner(),'追回后又刷出逃匪');
  }
  const s=start(1);
  g.enter('town');quiet();
  pass(28);
  check(s.flags.buriedLoad===1&&!s.flags.cargoTip,'错过追逐未留下线索');
  const n=g.npcs.find(q=>q.talk==='keeper');
  g.near={t:'npc',o:n};g.interact();
  for(let i=0;i<25 && !ui.dlg?.querySelector('.ch button');i++)ui.dlgNext?.();
  const ask=[...(ui.dlg?.querySelectorAll('button')||[])].find(b=>b.textContent.includes('风闻'));
  check(!!ask,'顾掌柜没有打听选项');ask?.click();
  check(s.flags.cargoTip===1 && !!ui.win?.querySelector('.trace-load'),'顾掌柜未指出藏药点');
  ui.close();
  g.enter('grove');quiet();g.ui.roadNews();
  g.ui.win.querySelector('.trace-load')?.click();
  check(g.pin?.id==='lost-load','没有标出藏药点');
  if(g.pin) {
    g.place(g.player,g.pin.x,g.pin.z);pass(.1);
    const near=g.near;
    check(near?.t==='lost-load','不能取回药箱');
    const money=s.silver;
    g.interact(); g.near=near; g.interact();
    check(s.silver===money+30 && !s.flags.stolenLoad,'同一箱药重复结算');
    const saved=JSON.parse(localStorage.getItem('jianyin25-3'));
    check(saved.flags.recoveredLoads===1 && !saved.flags.stolenLoad,'追赃没有持久化');
  }
  return bad;
}
