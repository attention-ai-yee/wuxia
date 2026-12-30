// 在成品点按功谱、预览第九层。确认前改变库存，应重新核算，不照抄窗口打开时的结果。
export async function trainingMenu({J,begin,full}) {
  const {game:g,ui}=J(), bad=[];
  const check=(ok,msg)=>{ if(!ok) bad.push(msg); };
  const find=q=>ui.win?.querySelector(q);
  const pick=q=>{
    const node=find(q);
    if(!node || node.disabled) throw Error('无法点选 '+q);
    node.click();
  };
  const checkBox=kind=>{
    const box=find('.body'), card=find('.study-room'), btn=find('[data-confirm]');
    check(box && card && btn && g.paused && box.scrollHeight<=box.clientHeight+1 &&
      box.scrollWidth<=box.clientWidth+1 && btn.getBoundingClientRect().bottom<=innerHeight,
      kind+' 研习内容被裁切或未暂停游戏 '+[g.paused,box?.scrollHeight,box?.clientHeight,box?.scrollWidth,box?.clientWidth,btn?.getBoundingClientRect().bottom,innerHeight]);
  };
  const scale=ui.set.scale;
  try {
    await window.__setViewport(1024,600);
    begin(full({
      map:'town',main:15,lv:32,sp:20,flags:{manual_podao:true},inner:'taijixin',
      inners:{chunyang:5,taijixin:8},skills:{luohan:3},slots:['luohan'],
      silver:6500,herbs:15,herb:{huangjing:12,xuelian:1,fuling:2},ore:{shutie:2,tuangang:2},
    }));
    const s=g.save;
    ui.set.scale=125; ui.size();
    ui.art='luohan';
    ui.open('arts');
    await document.fonts.ready;
    check(find('[data-manual]')?.textContent.includes('1') && find('[data-learn="ult"]') &&
      !g.hasUlt(),'待研习秘籍和绝技入口未分清');
    const snapshot=JSON.stringify([s.inners,s.skills,s.sp,s.silver,s.herb,s.ore]);
    pick('.tile[data-k="jiuyin"]');
    check(find('[data-ninth="jiuyin"]')?.textContent.includes('寒封经脉'),'未得到秘籍前看不到九层新效果');
    const high=find('.info [data-level="9"]');
    check(high?.textContent.includes('1.84息'),'未得九阴真经，不能直接看到九层冻结效果');
    pick('.info [data-level="9"] button');
    checkBox('九阴九层');
    check(find('.ninth-detail')?.textContent.includes('换重招碎冰'),'九阴预览未写明触发方法');
    check(find('[data-rank="9"].chosen') && find('[data-confirm]').disabled &&
      find('.study-cost').textContent.includes('5200'),'未得功谱时不能看九层用料，或直接能学');
    pick('[data-return]');
    pick('.tile[data-k="taiji"]');
    check(find('.info [aria-label="九层可挡飞矢 10枚"]') &&
      find('.info [aria-label="九层每击威力为初学的 172%"]'),'未学太极剑时未列明九层威力与挡箭数');
    pick('.info [data-level="9"] button');
    check(find('.study-result').textContent.includes('172%') && find('[data-confirm]').disabled,
      '太极剑高层预览有误或允许越级');
    pick('[data-return]');
    check(snapshot===JSON.stringify([s.inners,s.skills,s.sp,s.silver,s.herb,s.ore]),'未确认预览改变行迹');
    pick('[data-manual]');
    check(!find('.info [data-to]') && !find('.info [data-train]'),'未学秘籍能直接装配或突破');
    pick('[data-learn="podao"]');
    checkBox('刀谱');
    check(find('[data-study="podao"]') && find('.study-room').querySelectorAll('[data-rank]').length===7,
      '刀谱没有列出七层');
    pick('[data-rank="7"]');
    check(find('[data-confirm]').disabled && find('.study-cost').textContent.includes('镔铁'),
      '预览七层时可以跳级，或没有展示后期材料');
    pick('[data-rank="1"]');
    s.ore.shutie=1;
    pick('[data-confirm]');
    check(!s.skills.podao && s.silver===6500 && s.sp===20 && find('[data-confirm]').disabled,
      '确认时没有复核用料');
    pick('[data-return]');
    s.ore.shutie=2;
    pick('[data-learn="podao"]');
    const stale=find('[data-confirm]');
    pick('[data-confirm]');
    stale.click();
    check(s.skills.podao===1 && !s.slots.includes('podao') && !find('[data-manual]') &&
      find('[data-show="podao"]') && s.silver===6320 && s.sp===19,'研习后没有留在原招式、擅自装入或重复扣费');
    pick('[data-learn="ult"]');
    checkBox('绝技');
    check(!g.hasUlt() && find('.study-cost').textContent.includes('900'),'绝技未确认就学会或没写费用');
    pick('[data-confirm]');
    check(g.hasUlt() && !find('[data-learn="ult"]') && s.silver===5420,'确认后绝技没有独立生效');
    pick('.tile[data-k="taijixin"]');
    pick('[data-train="taijixin"]');
    checkBox('九层');
    check(find('.ninth-detail')?.textContent.includes('回风步'),'太极心法第九层未标出新能力');
    check(find('.study-room').querySelectorAll('[data-rank]').length===9 &&
      find('[data-confirm]').disabled && find('.study-cost').textContent.includes('缺 2') &&
      find('.study-cost').textContent.includes('悬赏'),'雪莲不足时未显示缺口或没有给出来源');
    pick('[data-return]');
    s.herbs+=2; s.herb.xuelian+=2;
    pick('.rank-link');
    pick('[data-confirm]');
    check(find('[data-ninth="taijixin"].learned') && s.inners.taijixin===9 && s.silver===220 && s.sp===8 && !s.herbs &&
      find('[data-train="taijixin"]').disabled,'突破九层未扣正确费用或仍可突破');
  } finally {
    ui.close(); ui.set.scale=scale; ui.size();
  }
  return bad;
}

export function handInMenu({J,begin,full}) {
  const {game:g,ui,hud,view,tick}=J(), bad=[];
  const check=(ok,msg)=>{ if(!ok) bad.push(msg); };
  begin(full({map:'town',main:15,tracked:null,herbs:5,side:{dregs:{step:1,count:0}}}));
  const n=g.npcs.find(q=>q.talk==='elder'), p=g.player, s=g.save;
  g.foes=[]; g.banner=null;
  g.place(p,n.x+2,n.z+2);
  view.look(p.x,p.gy,p.z-1.6,0,true);
  tick(1/60);
  const marked=()=>{
    const lines=[], text=hud.text;
    hud.text=function(label,...args) {
      lines.push({label,x:args[0],y:args[1],color:args[3]});
      return text.call(this,label,...args);
    };
    try { hud.draw(g,0); }
    finally { hud.text=text; }
    check(!lines.some(q=>q.label==='可交'),'头顶仍绘制交付文字');
    const name=lines.find(q=>q.label===n.name);
    return !!name && lines.some(q=>q.label==='!' && q.color==='#ffcf52' &&
      Math.abs(q.x-name.x)<1 && q.y<name.y);
  };
  check(marked() && !s.tracked,'未追踪时实际画面没画出交付人和金色感叹号');
  ui.open('journal');
  const hasGold=node=>node && getComputedStyle(node,'::before').content==='"!"' &&
    !node.textContent.includes('可交');
  check(hasGold(ui.win.querySelector('.active .hand-in')),'任务簿没有用感叹号标出交差人');
  ui.close();
  s.herbs=4;
  check(!marked(),'用掉草药后仍有金色感叹号');
  s.herbs=5;
  g.near={t:'npc',o:n};
  g.interact();
  const first=()=>{
    for(let i=0;ui.dlg && !ui.dlg.querySelector('.ch button') && i<30;i++)ui.dlgNext();
    return ui.dlg?.querySelector('.ch button');
  };
  const option=first();
  check(hasGold(option) && option.textContent.includes('药渣'),'交付选项没有排在可接委托前面');
  option?.click(); first()?.click();
  check(s.side.dregs.done && !marked(),'交付完成仍未清除头顶标识');
  return bad;
}
