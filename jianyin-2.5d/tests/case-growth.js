// 实际开局与首领奖励走同一条路径，标题和结算窗口只在成品里核对。
function opening({ J, begin, steps }, fresh, check, visitCamp) {
  const { game: g, ui, STORY } = J();
  begin(fresh);
  const s = g.save;
  for (const who of ['keeper', 'elder', 'escortmaster']) {
    STORY.talk(g, who).done();
    ui.close();
  }
  check(s.main === 3 && s.lv === 1 && s.sp === 1 && s.xp > 0, '出镇前就升重或没有历练');
  check(!g.upgrade('inner', 'chunyang') && s.sp === 1, '初学就能提升内功或被扣修为');
  const firstTrip = structuredClone(s);
  g.enter('grove');
  const fall = f => {
    g.killFoe(f, {});
    g.freeze = g.slow = 0;
    steps(1);
  };
  const pack = g.foes.filter(f => !f.site && !f.boss && !f.elite && !f.minion && !f.dummy);
  pack.sort((a, b) => a.lv - b.lv).slice(0, 8).forEach(fall);
  check(s.main === 4 && s.lv === 2, '竹影藏刀打完八人应到第二重');
  const toBoss = structuredClone(g.save);
  if (visitCamp) {
    const camp = g.sites.find(q => q.type === 'camp'), guard = g.sites.find(q => q.type === 'guard');
    for (const f of g.foes.filter(f => f.site === camp.id)) fall(f);
    check(camp.done && s.lv === 3 && s.sp === 6, '第一处营地历练或修为不对');
    const foe = g.foes.find(f => f.site === guard.id);
    fall(foe);
    check(guard.done && s.lv === 3 && s.sp === 8 && s.inners.chunyang === 1,
      '听竹林守关后跳重、漏给修为或自动升了内功');
    const after = [s.lv, s.sp, s.xp].join();
    fall(foe);
    check([s.lv, s.sp, s.xp].join() === after, '守关奖励重复结算');
    check(g.upgrade('inner', 'chunyang') && s.sp === 7 && !g.upgrade('inner', 'chunyang') &&
      s.inners.chunyang === 2 && s.sp === 7, '过守关后可连点到三层或修为不对');
    check(g.upgrade('skill', 'luohan') && s.skills.luohan === 2, '内功门槛挡住了武学');

    begin(firstTrip);
    g.enter('grove');
    const lone = g.sites.find(q => q.type === 'guard');
    fall(g.foes.find(f => f.site === lone.id));
    check(lone.done && g.save.lv === 2 && g.save.sp === 5 && g.save.inners.chunyang === 1 &&
      !g.upgrade('inner', 'chunyang'), '只胜刘七就连跳几重或内功提前开放');
  }

  // 直奔杜三更时，击倒、拆招和交回主线合起来也应留在听竹林的境界内。
  begin(toBoss);
  const ghost = g.foes.find(f => f.kind === 'ghost');
  g.bossStart(ghost);
  g.toasts = [];
  g.killFoe(ghost, {});
  check(g.save.lv === 4 && g.save.xp === 0 && g.toasts.filter(q => q.s.includes('修为 +')).length === 1 &&
    g.toasts.some(q => q.s.includes('修为 +4')), '首领与拆招重复报数或补得过多');
}

export function growthCases(ctx) {
  const { J, begin, full } = ctx;
  const { game: g, ui, NEW } = J(), bad = [];
  const check = (ok, why) => { if (!ok) bad.push(why); };
  opening(ctx, NEW(), check, true);

  for (const [i, lv] of [3, 6, 10, 18].entries()) {
    const cost = i + 1;
    begin(full({ map: 'town', lv: lv - 1, sp: 99, herbs:40, herb:{sanqi:10,xuduan:10,fuling:10,huangjing:10},
      inner: 'chunyang', inners: { chunyang: cost, yijin: cost } }));
    const save = g.save;
    check(!g.upgrade('inner', 'yijin') && save.sp === 99 && save.inners.yijin === cost,
      lv + ' 重前换一派就能绕过境界');
    save.lv = lv;
    save.sp = cost - 1;
    check(!g.upgrade('inner', 'chunyang') && save.sp === cost - 1, '修为不足也能练 ' + lv);
    save.sp = cost;
    check(g.upgrade('inner', 'chunyang'), lv + ' 重不能提升内功');
    check(save.sp === 0 && save.inners.chunyang===cost+1 && save.inners.yijin===cost &&
      save.silver===5000-[0,120,320,680][i] && save.herbs===40-[0,2,3,6][i],
      lv+' 重用料、修为或逐门修炼错误');
  }

  begin(full({ lv: 3, inner: 'chunyang', inners: { chunyang: 5, yijin: 5 } }));
  g.learnInner('beiming');
  check(g.save.inners.chunyang===5 && g.save.inners.yijin===5 && !g.save.inners.beiming &&
    g.save.flags.manual_beiming && !g.studyArt('beiming') && !g.upgrade('inner','chunyang'),
    '已练层数被收回，或领取功谱就自动学会');
  ui.close();
  begin(full({ lv: 1, xp: 0, sp: 1 }));
  g.toasts = [];
  g.gainXp(200);
  check(g.save.lv === 3 && g.save.sp === 5 && g.toasts.filter(q => q.s.includes('修为 +')).length === 1 &&
    g.toasts.some(q => q.s.includes('修为 +4')), '一次跨两重应合并报数，修为照给');
  return bad;
}

export async function growthMenu(ctx) {
  const { J, begin, full, until } = ctx;
  const { game: g, ui } = J(), bad = [];
  const check = (ok, why) => { if (!ok) bad.push(why); };
  let fresh;
  const start = ui.begin;
  try {
    ui.showTitle();
    ui.begin = s => { fresh = s; };
    await [...ui.tEl.querySelectorAll('button')].find(b => b.textContent === '新的旅程').onclick();
  } finally { ui.begin = start; }
  opening(ctx, fresh, check, false);
  if (!await until(() => ui.dlg)) return [...bad, '杜三更没有交代令牌'];
  for (let i = 0; i < 40 && ui.dlg; i++) {
    const pick = ui.dlg.querySelector('.ch button');
    if (pick) pick.click();
    else ui.dlgNext();
  }
  check(g.save.main === 5 && g.save.lv === 4 && g.save.xp > 0 && g.save.inners.chunyang === 1,
    '交出令牌时再次跳重或自动练了内功');
  ui.close();

  for (const [i, lv] of [3, 6, 10, 18].entries()) {
    const cost = i + 1;
    begin(full({ map: 'town', lv: lv - 1, sp: 99, herbs:40, herb:{sanqi:10,xuduan:10,fuling:10,huangjing:10},
      inner: 'chunyang', inners: { chunyang: cost, yijin: cost } }));
    const save = g.save;
    ui.art = 'chunyang';
    ui.open('arts');
    const button = () => ui.win.querySelector('.info .bs button:nth-child(2)');
    check(button().disabled && button().textContent.includes(lv + ' 重') &&
      button().textContent.includes(cost + ' 修为'), '未写清门槛与修为 ' + lv);
    ui.close();
    save.lv = lv;
    save.sp = cost;
    ui.open('arts');
    button().click();
    if (cost>1) {
      check(save.sp===cost && ui.kind==='training','高层未经确认直接扣费');
      ui.win.querySelector('[data-confirm]')?.click();
    }
    check(save.sp === 0 && save.inners.chunyang===cost+1 && save.inners.yijin===cost &&
      save.silver===5000-[0,120,320,680][i] && save.herbs===40-[0,2,3,6][i],
      lv+' 重用料、修为或逐门修炼错误');
    if (lv === 18) check(button().disabled && button().textContent === '圆满', '五层还能再练');
    ui.close();
  }
  return bad;
}

// 从实画的路径取样，不能用删掉提示代替去字。
export function markCases({ J, begin, full }) {
  const { game: g, hud, SCHOOL, view } = J(), bad = [], ink = hud.g;
  const check = (ok, why) => { if (!ok) bad.push(why); };
  const colors = new Set();
  function paint(n) {
    const p = g.player, color = SCHOOL.SCHOOLS[p.inner].mark;
    const fills = [], words = [], text = hud.text, fill = ink.fill, move = ink.moveTo;
    let at;
    hud.text = function(s, ...args) {
      words.push(s);
      return text.call(this, s, ...args);
    };
    ink.moveTo = function(x, y) {
      at = { x, y };
      return move.call(this, x, y);
    };
    ink.fill = function(...args) {
      if (this.fillStyle === color) fills.push({ ...at, alpha: this.globalAlpha });
      return fill.apply(this, args);
    };
    try { hud.draw(g, 0); } finally {
      hud.text = text;
      ink.fill = fill;
      ink.moveTo = move;
    }
    const name = p.inner;
    check(!words.some(w => ['满', '聚', '劲', '势', '吸'].includes(w)), name + ' 脚下还带字');
    check(fills.length === n, name + ' 亮了 ' + fills.length + ' 点，应为 ' + n);
    if (n) {
      const foot = view.project(p.x, p.gy, p.z);
      for (const q of fills) {
        check(q.alpha > .3 && q.alpha < .95, name + ' 标记太亮或不可见');
        check(Math.abs(q.x - foot.x) < 16 * hud.u && q.y > foot.y && q.y < foot.y + 20 * hud.u,
          name + ' 标记不在脚边');
      }
      colors.add(color);
    }
    return JSON.stringify(fills);
  }
  for (const inner of ['chunyang', 'yijin', 'taijixin', 'beiming']) {
    begin(full({ map: 'town', inner }));
    const p = g.player;
    g.near = null;
    p.combatT = 1;
    if (inner === 'chunyang') {
      p.qi = g.stats.maxQi * .8 - .01;
      paint(0);
      p.qi = g.stats.maxQi * .8;
      const ready = paint(1);
      g.time += .24;
      check(ready === paint(1), '纯阳满劲反复闪动');
      p.combatT = 0;
      paint(1);
      g.near = { t: 'npc', o: g.npcs[0] };
      paint(0);
      continue;
    }
    paint(0);
    if (inner === 'beiming') {
      g.flow.sips = 2;
      paint(2);
    } else {
      for (let i = 1; i <= g.flow.max; i++) {
        g.flow.gain();
        paint(i);
      }
    }
  }
  check(colors.size === 4, '脚下标记没有跟随内功换色');
  return bad;
}

// 三套八格都放满，右边轮流打开每门功夫，不能把滚动条挪进内层。
export async function trainingPanel({ J, begin, full }) {
  const { game: g, ui, SKILLS, RESO } = J(), bad = [];
  const width = innerWidth, height = innerHeight, scale = ui.set.scale;
  const slots = ['xianglong', 'chaoshui', 'jingang', 'taiji', 'huayu', 'liumai', 'qinna', 'chuanyun'];
  try {
    if (window.__setViewport) await window.__setViewport(1024, 600);
    ui.set.scale = 125;
    ui.size();
    begin(full({ lv: 24, sp: 40, inner: 'chunyang', slots,
      skills: Object.fromEntries(Object.keys(SKILLS).map(k => [k, 2])),
      book: { links: Object.fromEntries(Object.keys(RESO).map(k => [k, 1])) } }));
    const sets = g.save.sets.list;
    sets[1] = structuredClone(sets[0]);
    sets[2] = structuredClone(sets[0]);
    ui.open('arts');
    await document.fonts.ready;
    const win = ui.win;
    for (const tile of win.querySelectorAll('.tile')) {
      tile.click();
      const k = tile.dataset.k;
      for (const box of win.querySelectorAll('.body, .pool, .info, .bs, .sets-row')) {
        if (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1)
          bad.push(k + ' 的' + box.className + '需滚动或按钮挤出');
      }
      if (k === 'beiming' && /回气/.test(win.querySelector('.info .dim').textContent))
        bad.push('北冥不自回，提升却写了回气');
    }
    if (win.querySelector('.sets-row p, .bar p') || !win.querySelector('.arts-summary'))
      bad.push('武学页仍有常驻说明或看不到修为');
    const s = g.save;
    for (const tile of win.querySelectorAll('.inners .tile')) {
      tile.click();
      const id = tile.dataset.k, table = win.querySelector('.layers');
      if (!table) { bad.push(id + ' 没有逐层效果'); continue; }
      const cap = {chunyang:5,zixia:7,yijin:7,jiuyin:9,taijixin:9,beiming:9}[id];
      const body = [...table.tBodies[0].rows];
      const rows = Object.fromEntries([...table.tHead.rows[0].cells].map((th,i) =>
        [th.getAttribute('aria-label') || th.textContent, body.map(tr=>tr.cells[i].textContent)]));
      if (rows['层数'].join() !== [...'一二三四五六七八九'].slice(0,cap).map(k=>k+'层').join() ||
          rows['所需境界'].join() !== ['初学','3重','6重','10重','18重','21重','24重','28重','32重'].slice(0,cap).join() ||
          rows['所需修为'].join() !== ['—',1,2,3,4,5,6,7,8].slice(0,cap).join() ||
          Number(table.querySelector('tr.current')?.dataset.level) !== s.inners[id])
        bad.push(id + ' 层数、门槛、消耗或当前层有误');
      const active = s.inner, rank = s.inners[id];
      s.inner = id;
      for (let i = 0; i < cap; i++) {
        s.inners[id] = i + 1;
        g.calc();
        if (Number(rows['气血上限'][i]) !== g.stats.maxHp ||
            (id !== 'beiming' && Number(rows['每息回气'][i]) !== Number(g.stats.regen.toFixed(2))))
          bad.push(id + ' 第' + (i + 1) + '层效果与实战不符');
      }
      s.inner = active;
      s.inners[id] = rank;
      g.calc();
      if (id === 'zixia' && (rows['灼烧时长'].join() !== '3.3息,3.6息,3.9息,4.2息,4.5息,4.8息,5.1息' ||
          rows['每息灼伤'].join() !== '6.7%,7.9%,9.1%,10.3%,11.5%,12.7%,13.9%')) bad.push('紫霞灼烧有误');
      if (id === 'jiuyin' && rows['冻结时长'].join() !== '1.36息,1.42息,1.48息,1.54息,1.60息,1.66息,1.72息,1.78息,1.84息')
        bad.push('九阴冻结时长有误');
      if (id === 'yijin' && rows['额外削韧'].join() !== '+4,+5,+6,+7,+8,+9,+10') bad.push('易筋削韧有误');
      if (id === 'taijixin' && rows['借势威力'].slice(5).join() !== '1.86倍,1.92倍,1.98倍,2.04倍')
        bad.push('太极高层借势倍率有误');
      if (id === 'beiming' && rows['吸气加成'].slice(5).join() !== '+8%,+16%,+24%,+32%')
        bad.push('北冥高层吸气加成有误');
    }
  } finally {
    ui.close();
    ui.set.scale = scale;
    ui.size();
    if (window.__setViewport) await window.__setViewport(width, height);
  }
  return bad;
}
