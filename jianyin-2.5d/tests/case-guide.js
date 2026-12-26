export async function guide({J,begin,full,steps,until}) {
  const {ui,game:g,view}=J(),bad=[];
  const check=(v,m)=>{if(!v)bad.push(m);};
  const at=stage=>g.guide.stage===stage;
  const advance=(frames,stage)=>{
    for(let i=0;i<frames && !at(stage);i++) steps(1);
    check(at(stage),'应到 '+stage+'，实际 '+g.guide.stage);
  };
  const point=()=>{
    const f=g.guide.trainer;
    if(!f) return;
    const q=view.project(f.x,g.player.gy+.6,f.z);
    g.mouse.x=q.x;g.mouse.y=q.y;
  };
  const fresh=()=>full({main:0,lv:1,weapon:'fist',armed:false,inner:'chunyang',
    slots:['luohan',null,null,null,null],skills:{luohan:1},inners:{chunyang:1},sp:1});
  ui.begin(fresh(),3,true);
  if(!await until(()=>ui.dlg)) return ['未见开场对话'];
  for(let i=0;i<12 && ui.dlg;i++) ui.dlgNext();
  if(!at('walk') || ui.win) return ['开场没有就地习武'];
  const hp=g.player.hp;
  steps(100);
  check(at('walk'),'未动先过');
  g.keys.add('KeyD');advance(90,'hit');g.keys.clear();
  g.mouse.l=true;steps(50,point);g.mouse.l=false;
  check(at('dash'),'普通攻击未命中');
  g.keys.add('KeyA');g.press('Space');g.keys.clear();
  advance(70,'guard');
  steps(270,point);
  check(at('guard') && g.player.hp===hp,'未格挡却完成，或陪练扣血');
  g.mouse.r=true;
  for(let i=0;i<270 && at('guard');i++) {point();steps(1);}
  check(at('parry'),'未接住一击');
  steps(200,point);
  check(at('parry'),'一直按住也能弹反');
  g.mouse.r=false;steps(3,point);
  for(let i=0;i<280 && !g.guide.trainer?.cued;i++) {point();steps(1);}
  check(g.guide.trainer?.cued,'未提示弹反时机');
  g.mouse.r=true;advance(90,'skill');g.mouse.r=false;steps(120,point);
  g.press('Digit1');steps(130,point);
  check(at('pair') && !g.save.book.links['chunyang+luohan'],'拳法练习提前揭开共鸣');
  ui.open('arts');
  const button=()=>[...ui.win.querySelectorAll('button')].find(b=>b.textContent==='运转');
  if(!button()) return [...bad,'找不到运转纯阳功'];
  const tile=id=>ui.win.querySelector('.tile[data-k="'+id+'"]');
  const brush=id=>{
    tile(id).dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));
    tile(id).focus();
  };
  const action=()=>ui.win.querySelector('.info .bs button');
  const run=button();
  brush('liumai');
  check(button()===run && action()===run,'指针或焦点经过别的武学后运转按钮消失');
  tile('luohan').click();
  if(action()?.textContent!=='卸下') return [...bad,'教学时不能主动查看已学武学'];
  action().click();
  g.guide.render();
  check(document.querySelector('.practice p').textContent.includes('放入'),'卸下罗汉拳后没有指路');
  ui.close();
  ui.open('arts');
  brush('chunyang');
  if(action()?.textContent!=='放入') return [...bad,'不能放回罗汉拳'];
  action().click();
  if(!button() || !g.save.slots.includes('luohan')) return [...bad,'放回罗汉拳后不能继续运转'];
  button().click();
  check(at('echo') && !g.paused,'未接上最后一拳');
  steps(70,point);g.press('Digit1');steps(150,point);
  check(g.save.guide==='done' && g.save.book.links['chunyang+luohan'],'未凭共鸣收招');
  check(!g.foes.length && !g.guide.active && !g.queue.length && !g.paused,`练习结束后有残留 敌人 ${g.foes.map(f=>f.kind)} 引导 ${g.guide.stage} 招式 ${g.queue.length} 停住 ${g.paused} ${ui.win?.className||''}${ui.dlg?'对话':''}`);
  check(g.save.main===0 && !g.save.book.foes.thug && g.npcs.filter(n=>n.talk==='escortmaster').length===1,'练习改动主线或见闻');
  begin(JSON.parse(localStorage.getItem('jianyin25-3')));
  check(!g.guide.active && g.save.guide==='done','完成后读档又开始');
  begin(fresh());g.guide.begin();steps(5);g.persist(true);
  begin(JSON.parse(localStorage.getItem('jianyin25-3')));
  check(at('walk') && document.querySelectorAll('.practice').length===1,'未续上未完练习');
  document.querySelector('[data-skip]').click();
  check(g.save.guide==='skipped' && !g.foes.length && !g.paused && !g.guide.active,'跳过后没有回镇');
  begin(JSON.parse(localStorage.getItem('jianyin25-3')));
  check(!g.guide.active && !document.querySelector('.practice'),'跳过后读档仍弹出');
  return bad;
}
