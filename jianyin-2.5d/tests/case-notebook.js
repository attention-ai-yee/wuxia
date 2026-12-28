export async function notebook({J,begin,full,steps,until}) {
  const {ui,game:g,RESO,FOES,makeFoe}=J(),bad=[];
  const check=(v,m)=>{if(!v) bad.push(m);};
  const plain=full({main:3,flags:{granny:1},silver:831});
  // 样本存档不带后添的五门，否则教它们的支线不会出现。见闻录要看全，这里补上
  for(const k of Object.keys(J().SKILLS)) plain.skills[k] ??= 2;
  for(const k of ['guide','book','cycle','best','side','meds','secondary','tracked','escorts']) delete plain[k];
  ui.begin(plain,3);
  if(!await until(()=>g.save?.silver===831)) return ['行迹未读入'];
  const b=g.save.book;
  delete g.save.inners.jiuyin;
  g.learnInner('jiuyin');
  const found=ui.root.querySelector('.scroll')?.textContent || '';
  check(ui.root.querySelector('.scroll .g .ic'),'内功卷轴缺少图标');
  check(found.includes('九阴真经') && found.includes('罗汉拳'),'习得内功时未提示可以搭配的武学');
  for(const [id,[name,effect]] of Object.entries(RESO)) {
    if(id.startsWith('jiuyin+')) check(!found.includes(name) && !found.includes(effect),'习得内功时提前揭开 '+name);
  }
  check(!g.guide.active && g.save.main===3 && g.save.meds && g.save.side,'行迹缺的字段没有补上');
  check(!Object.keys(b.links).length && !Object.keys(b.foes).length,'凭空多出战绩');
  const open=page=>{
    if(!ui.win) ui.open('notebook');
    ui.win.querySelector('[data-book="'+page+'"]').click();
  };
  const entry=id=>{
    ui.win.querySelector('[data-note="'+id+'"]').click();
    return ui.win.querySelector('.note-body').textContent;
  };
  open('skills');
  check(ui.win.querySelectorAll('[data-note]').length===Object.keys(J().SKILLS).length,'武学不全');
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

  // 江湖名录：存档空、半满、全满三种均显示正常，未见过不透露名字，未胜过只露前一句，1024×600 放得下
  const { LORE, view, hud } = J();
  const checkRoster = (label, saveOver, fn) => {
    begin(full(saveOver));
    ui.open('notebook');
    const tab = ui.win.querySelector('[data-book="roster"]');
    check(!!tab, `${label} 缺少名录页签`);
    tab?.click();
    fn();
    ui.close();
  };
  // 1) 空档（只见过青溪镇，无 sites）
  checkRoster('名录空档', { seen: ['town'], sites: null }, () => {
    const idxTxt = ui.win.querySelector('.note-index').textContent;
    const sumTxt = ui.win.querySelector('.note-body').textContent;
    check(sumTxt.includes('尚未听说'), '空档名录未写尚未听说');
    for (const c of Object.values(LORE.CAMP_LORE)) check(!idxTxt.includes(c.name) && !sumTxt.includes(c.name), `空档泄露营地名 ${c.name}`);
    for (const gd of Object.values(LORE.GUARD_LORE)) check(!idxTxt.includes(gd.name) && !sumTxt.includes(gd.name), `空档泄露守关名 ${gd.name}`);
    ui.win.querySelector('[data-note="schools"]')?.click();
    check(ui.win.querySelector('.note-body').textContent.includes('六派'), '六派留空页未显示');
  });
  // 2) 半满档（听竹林已清已胜，回春谷见过未打，寒山未去）
  checkRoster('名录半满', { seen: ['town', 'grove', 'valley'], sites: { camp: { zhuzhai: 1 }, guard: { liu: 1 } } }, () => {
    const sumTxt = ui.win.querySelector('.note-body').textContent;
    check(sumTxt.includes('竹寨') && sumTxt.includes('断刀客刘七'), '半满档未显示已破营地与守关');
    check(!sumTxt.includes('雪中客燕三') && !sumTxt.includes('血衣卫所'), '半满档泄露了未去地图的名号');
    // 未胜过的守关（heng）只看得到前一句
    ui.win.querySelector('[data-note="guard:heng"]')?.click();
    const hengTxt = ui.win.querySelector('.note-body').textContent;
    check(hengTxt.includes(LORE.GUARD_LORE.heng.origin[0]) && !hengTxt.includes(LORE.GUARD_LORE.heng.origin[1]), '未胜守关泄露了第二句来历');
    // 已胜过的守关（liu）看得到完整三句与败后一段
    ui.win.querySelector('[data-note="guard:liu"]')?.click();
    const liuTxt = ui.win.querySelector('.note-body').textContent;
    check(liuTxt.includes(LORE.GUARD_LORE.liu.origin[2]) && liuTxt.includes(LORE.GUARD_LORE.liu.after), '已胜守关未显示完整来历');
  });
  // 3) 全满档 + 1024×600 放得下
  const fullSites = {
    camp: Object.fromEntries(Object.keys(LORE.CAMP_LORE).map(k => [k, 1])),
    guard: Object.fromEntries(Object.keys(LORE.GUARD_LORE).map(k => [k, 1])),
  };
  if (typeof window.__setViewport === 'function') {
    try {
      await window.__setViewport(1024, 600);
      view.resize(); hud.resize();
      checkRoster('名录全满', { seen: ['town', 'grove', 'valley', 'fort', 'temple', 'wudang', 'snow'], sites: fullSites }, () => {
        const sumTxt = ui.win.querySelector('.note-body').textContent;
        check(!sumTxt.includes('尚未听说') && sumTxt.includes('12 / 12'), '全满档名录统计不对');
        const r = ui.win.querySelector('.win').getBoundingClientRect();
        check(r.left >= -2 && r.top >= -2 && r.right <= 1026 && r.bottom <= 602, `1024×600 下名录窗口溢出`);
      });
    } finally {
      await window.__setViewport(640, 360);
      view.resize(); hud.resize();
    }
  }
  return bad;
}
