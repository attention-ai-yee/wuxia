export async function notebook({J,begin,full,steps,until}) {
  const {ui,game:g,RESO,FOES,makeFoe}=J(),bad=[];
  const check=(v,m)=>{if(!v) bad.push(m);};
  const legacy=full({main:3,flags:{granny:1},silver:831});
  for(const k of ['guide','book','cycle','best','side','meds','secondary','tracked','escorts']) delete legacy[k];
  ui.begin(legacy,3);
  if(!await until(()=>g.save?.silver===831)) return ['旧档未读入'];
  const b=g.save.book;
  delete g.save.inners.jiuyin;
  g.learnInner('jiuyin');
  const found=ui.root.querySelector('.scroll')?.textContent || '';
  check(ui.root.querySelector('.scroll .g .ic'),'内功卷轴缺少图标');
  check(found.includes('九阴真经') && found.includes('罗汉拳'),'习得内功时未提示可以搭配的武学');
  for(const [id,[name,effect]] of Object.entries(RESO)) {
    if(id.startsWith('jiuyin+')) check(!found.includes(name) && !found.includes(effect),'习得内功时提前揭开 '+name);
  }
  check(!g.guide.active && g.save.main===3 && g.save.flags.granny && b.people.keeper && b.people.granny,'旧档进度或已见人物遗漏');
  check(!Object.keys(b.links).length && !Object.keys(b.foes).length,'旧档凭空多出战绩');
  const open=page=>{
    if(!ui.win) ui.open('notebook');
    ui.win.querySelector('[data-book="'+page+'"]').click();
  };
  const entry=id=>{
    ui.win.querySelector('[data-note="'+id+'"]').click();
    return ui.win.querySelector('.note-body').textContent;
  };
  open('skills');
  check(ui.win.querySelectorAll('[data-note]').length===12,'武学不全');
  open('links');
  for(const [k,[title,hint]] of Object.entries(RESO)) {
    const t=entry(k);
    check(!t.includes(title) && !t.includes(hint),'未发现就显示 '+title);
  }
  ui.close();ui.open('arts');
  check(!ui.win.textContent.includes(RESO['yijin+luohan'][1]),'武学窗口泄露搭配');
  ui.close();
  g.player.qi=0;g.cast(0);
  check(!b.links['yijin+luohan'],'未出招就揭开共鸣');
  g.player.qi=g.stats.maxQi;g.cast(0);
  open('links');
  check(entry('yijin+luohan').includes(RESO['yijin+luohan'][1]),'共鸣已施展，未记录');
  ui.close();
  g.enter('grove');
  const f=g.foes.find(q=>q.kind==='archer');
  g.place(g.player,f.x+2,f.z);steps(2);
  open('foes');
  const first=entry('archer');
  check(first.includes('冷箭') && !first.includes('弓弦'),'初遇未分层显示招式');
  ui.close();g.killFoe(f,{type:'sword'});
  open('foes');
  check(entry('archer').includes('弓弦') && !ui.win.querySelector('.note-tip'),'初胜没有补拆招');
  ui.close();
  for(const k of Object.keys(FOES)) {
    for(let i=0;i<3;i++) {
      const enemy=makeFoe(k,g.player.x+1,g.player.z,1);
      g.foes=[enemy];g.killFoe(enemy,{type:'fist'});
    }
  }
  open('foes');
  for(const k in FOES) {
    const t=entry(k);
    check(ui.win.querySelector('.note-tip') && !t.includes('undefined'),k+' 没有写全');
  }
  ui.close();g.persist(true);
  begin(JSON.parse(localStorage.getItem('jianyin25-3')));
  check(g.save.book.foes.archer.wins===4 && g.save.book.links['yijin+luohan'],'读档后见闻丢失');
  return bad;
}
