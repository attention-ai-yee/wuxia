// 钓鱼检查：四处水边共八个钓点均可到达；蓄力抛竿、黄金提竿、收放线、抖竿破劲与断线；酒肆卖鱼烹菜与存档保留

function reachable(g, tx, tz) {
  const S = .8, C = g.paths, p = g.player;
  const key = (i, j) => i * 1000 + j;
  const start = [Math.round(p.x / S), Math.round(p.z / S)];
  const goal = [Math.round(tx / S), Math.round(tz / S)];
  const seen = new Set([key(...start)]);
  const q = [start];
  while (q.length) {
    const [i, j] = q.shift();
    if (Math.hypot(i - goal[0], j - goal[1]) <= 2.4) return true;
    const y = C.cell(i, j) ?? p.gy;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
      if (!a && !c) continue;
      const ni = i + a, nj = j + c, k = key(ni, nj);
      if (seen.has(k)) continue;
      const h = C.cell(ni, nj);
      if (h === null || Math.abs(h - y) > .72) continue;
      seen.add(k);
      q.push([ni, nj]);
    }
  }
  return false;
}

export async function fishing({ J, begin, full, steps }) {
  const { game: g, ui, FISHING: F, FISH_SYS: S } = J(), bad = [];
  const check = (ok, m) => { if (!ok) bad.push(m); };
  const maps = ['town', 'grove', 'valley', 'snow'];

  // 1. 钓点与鱼种数据完整性（含性格、体型、斤两范围）
  check(F.FISH_SPOTS.length === 8, `钓点应为 8 个，实际 ${F.FISH_SPOTS.length}`);
  for (const m of maps) {
    const sp = F.FISH_SPOTS.filter(q => q.map === m);
    check(sp.length === 2, `${m} 应有 2 个钓点，实际 ${sp.length}`);
    const list = F.fishOfMap(m);
    const common = list.filter(([, f]) => !f.rare);
    const rare = list.filter(([, f]) => f.rare);
    check(common.length === 4 && rare.length === 1, `${m} 鱼种应为 4 常 1 珍，实际 ${common.length}/${rare.length}`);
    for (const [id, f] of list) {
      check(!!F.STYLE_LABEL[f.style] && !!f.shape && Array.isArray(f.wt) && f.wt[0] < f.wt[1], `${id} 缺少性格/体型/斤两数据`);
    }
  }

  // 2. 八个钓点都站得到、从入口可达、能按 F 弹出垂钓界面
  for (const m of maps) {
    begin(full({ map: m, main: 17 }));
    g.foes = [];
    for (const sp of g.fishSpots) {
      check(g.walkable(sp.x, sp.z), `${sp.id} 钓点不可站立`);
      check(reachable(g, sp.x, sp.z), `${sp.id} 钓点从入口走不到`);
      g.place(g.player, sp.x, sp.z);
      steps(2);
      check(g.near?.t === 'fish' && g.near.o.id === sp.id, `${sp.id} 站到钓点未出现下竿提示`);
      const savedZoom=g.view.cam.zoom,savedFocus=g.view.focus.clone(),savedProjection=g.view.cam.projectionMatrix.clone();
      const originalLook=g.view.look,originalRender=g.view.render;
      let calls=0,sess;
      g.view.look=function(...args){calls++;return originalLook.apply(this,args);};
      g.view.render=function(...args){calls++;return originalRender.apply(this,args);};
      try { sess=ui.openFishing(sp); J().tick(1/60); } finally {g.view.look=originalLook;g.view.render=originalRender;}
      check(calls===0,`${sp.id} 水墨钓场打开与推进不应调用主地图取景或绘制`);
      const cv=ui.win?.querySelector('.fish-canvas'), box=ui.win?.querySelector('.win')?.getBoundingClientRect();
      check(cv?.dataset.scene==='ink' && cv.dataset.paint===m && cv.width>=880 && cv.height>=396,`${sp.id} 未显示独立水墨钓场`);
      const paint=new Image();paint.src='assets/fishing/water-'+m+'.webp';
      try {await paint.decode();}catch{}
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      check(paint.naturalWidth>=880&&paint.naturalHeight>=396&&cv.dataset.paintReady==='true',`${sp.id} 水墨画本未完整载入`);
      check(ui.win?.querySelector('.fish-ui')?.dataset.phase==='cast' && !ui.win.querySelector('.fish-cast-control').hidden,`${sp.id} 未显示抛竿操作`);
      check(box && box.left>=0 && box.right<=innerWidth+1 && box.top>=0 && box.bottom<=innerHeight+1,`${sp.id} 垂钓窗口超出视口`);
      check(box&&box.width>=innerWidth-1&&box.height>=innerHeight-1,`${sp.id} 未进入全屏水岸`);
      check(Math.abs(g.view.cam.zoom-savedZoom)<.001&&g.view.focus.distanceTo(savedFocus)<.1&&g.view.cam.projectionMatrix.equals(savedProjection),`${sp.id} 进入独立钓场改变原地图镜头`);
      ui.close();
      check(!g.fishing && sess.phase==='cast',`${sp.id} 关闭后仍推进垂钓`);
    }
  }

  // 3. 四步流程：蓄力抛竿 → 候漂 → 提竿 → 收放线/抖竿破劲与断线
  begin(full({ map: 'town', main: 17, silver: 200 }));
  const spot = g.fishSpots[0];

  // 3a. 不理会挣扎预兆，持续强收应断线
  const sBreak = ui.openFishing(spot, { id: 'town_perch', ...F.FISH.town_perch });
  check(sBreak.phase === 'cast', `初始应为 cast 阶段，实际 ${sBreak.phase}`);
  sBreak.releaseCast(85);
  check(sBreak.perfectCast && sBreak.phase === 'wait', '金区落竿应触发完美抛竿并进入 wait');
  await new Promise(r=>requestAnimationFrame(r));
  check(ui.win.querySelector('.fish-ui').dataset.phase==='wait' && !ui.win.querySelector('.fish-wait-control').hidden && ui.win.querySelector('.fish-reel-control').hidden,'候漂期显示了不相关的操作');
  sBreak.hook();
  check(sBreak.phase === 'wait', '没咬钩时按一下不该算失败');
  sBreak.wait = .05;
  sBreak.step(.1, false);
  check(sBreak.phase === 'bite', '等漂后未进入咬钩状态');
  await new Promise(r=>requestAnimationFrame(r));
  check(!ui.win.querySelector('.fish-water-hint').hidden,'浮漂咬钩没有及时提示');
  sBreak.hook();
  check(sBreak.phase === 'reel' && sBreak.perfectBite, '咬钩初期提竿应进入 reel 并触发神钩破水');
  await new Promise(r=>requestAnimationFrame(r));
  check(!ui.win.querySelector('.fish-reel-control').hidden && !ui.win.querySelector('.fish-track') && ui.win.querySelector('.fish-cast-control').hidden && !ui.win.querySelector('.fish-water-hint').hidden,'收线期控鱼操作不完整');
  for (let i = 0; i < 400 && !sBreak.done; i++) {
    sBreak.step(.05, true);
  }
  check(sBreak.phase === 'snapped', `一直死拉未断线（状态 ${sBreak.phase}）`);
  ui.close();

  // 3b. 完美落竿 + 神钩破水 + 稳收蓄满内劲抖竿破劲 → 起鱼、纪录与界面校验
  const sWin = ui.openFishing(spot, { id: 'town_crucian', ...F.FISH.town_crucian });
  check(!!ui.win?.querySelector('.fish-canvas') && !!ui.win?.querySelector('.fish-jolt'), '垂钓界面缺少水墨画布或抖竿按钮');
  sWin.releaseCast(85);
  sWin.wait = .05;
  sWin.step(.1, false);
  sWin.hook();
  let jolted = false;
  for (let i = 0; i < 400 && !sWin.done; i++) {
    if (!jolted && sWin.qi >= 100) jolted = sWin.jolt();
    if (!sWin.done) sWin.step(.05, sWin.resistance==='calm' && sWin.tension<70);
  }
  check(sWin.phase === 'caught', `合理收放线未能起鱼（状态 ${sWin.phase}，进度 ${sWin.progress.toFixed(0)}）`);
  check(jolted, '未能蓄满内劲并触发抖竿破劲');
  check(sWin.weight > 0 && (g.save.fish?.best?.town_crucian || 0) === sWin.weight, '起鱼后未记录斤两与最重纪录');
  check((g.save.fish?.bag?.town_crucian || 0) >= 1, '钓上的鱼未入鱼篓');
  check((g.save.fish?.caught?.town_crucian || 0) >= 1, '钓上的鱼未记入鱼获图鉴');

  await new Promise(r => requestAnimationFrame(r));
  const resText = ui.win?.querySelector('.fish-result')?.textContent || '';
  check(resText.includes(F.FISH.town_crucian.name) && resText.includes(F.formatWeight(sWin.weight)) && resText.includes(F.FISH.town_crucian.note), '起鱼结果卡未显示鱼名、斤两与说明');
  const art=ui.win.querySelector('.fish-catch-art img');
  try { await art?.decode(); } catch {}
  check(art?.naturalWidth>100 && art?.naturalHeight>30,'鱼获画稿未正常显示');
  for(const shape of ['broad','slim','long','perch','king']){
    const image=new Image();image.src='assets/fishing/'+shape+'.webp';
    try {await image.decode();}catch{}
    check(image.naturalWidth>100&&image.naturalHeight>30,shape+' 鱼形画稿缺失');
  }

  // 浏览鱼获时点水面不应误开下一竿，只有明确的再抛操作才重开。
  ui.win.querySelector('.fish-stage').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,button:0}));
  check(g.fishing===sWin&&sWin.phase==='caught','点水面意外关闭鱼获');
  const retryBtn = ui.win?.querySelector('.fish-act');
  retryBtn?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }));
  check(g.fishing && g.fishing !== sWin && g.fishing.phase === 'cast', '点击再抛一竿未能立即开启新一轮');
  ui.close();
  check(g.fishing === null, '关闭垂钓窗口后未清理会话');
  dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true }));
  check(g.fishing === null && !ui.win, '关闭垂钓窗口后按空格仍触发了垂钓监听');

  // 行囊「鱼篓」页签可见刚钓上的鱼名、数量、市价、最重纪录与习性说明
  ui.open('bag');
  const bagFishTab = [...(ui.win?.querySelectorAll('.pref-tabs button') || [])].find(b => b.textContent.includes('鱼篓'));
  check(!!bagFishTab, '行囊缺少鱼篓页签');
  bagFishTab?.click();
  const bagFishText = ui.win?.querySelector('.fish-bag .r')?.textContent || '';
  check(
    bagFishText.includes(F.FISH.town_crucian.name) &&
    bagFishText.includes('×1') &&
    bagFishText.includes(`${F.FISH.town_crucian.price} 两`) &&
    bagFishText.includes(F.formatWeight(sWin.weight)) &&
    bagFishText.includes(F.FISH.town_crucian.note),
    '行囊鱼篓未正确显示钓上的鱼名、数量、市价、最重纪录或习性'
  );
  ui.close();

  // 3c. 二十种鱼仍应在 2–15 秒内起鱼。分别按真实预兆延迟 0.18、0.5 秒操作，
  // 不借抖竿、不调低要求；连续按住或一直放手都不能轻易成功。
  const bag = JSON.stringify(g.save.fish), silver = g.save.silver, streak0 = g._fishStreak;
  for (const [id, f] of Object.entries(F.FISH)) {
    for(const delay of [.18,.5]){
      const s = new S.FishingSession(g, spot, { id, ...f });
      s.releaseCast(60);s.wait=.01;s.step(.02,false);s.biteElapsed=.7;s.hook();
      const dt=.05,hist=[];let t=0;
      while(!s.done&&t<20){
        hist.push(s.resistance==='calm'&&s.tension<70);
        const hold=hist[Math.max(0,hist.length-1-Math.round(delay/dt))];
        s.step(dt,hold);t+=dt;
      }
      check(s.phase==='caught'&&t>2&&t<15,`「${f.name}」延迟 ${delay} 秒收放线：${s.phase}，用 ${t.toFixed(1)} 秒`);
    }
  }
  const slack=new S.FishingSession(g,spot,{id:'town_crucian',...F.FISH.town_crucian});
  slack.releaseCast(60);slack.wait=.01;slack.step(.02,false);slack.hook();
  for(let i=0;i<500&&!slack.done;i++)slack.step(.05,false);
  check(slack.phase==='escaped','中钩后一直松手不收线，应脱钩');
  g.save.fish = JSON.parse(bag); g.save.silver = silver; g._fishStreak = streak0;

  // 见闻录里能看到钓过的鱼、最重纪录和一句习性
  ui.open('notebook');
  const fishTab = ui.win.querySelector('[data-book="fish"]');
  check(!!fishTab, '见闻录缺少鱼鲜页签');
  fishTab?.click();
  const noteTxt = ui.win.querySelector('.note-body')?.textContent || '';
  check(noteTxt.includes(F.FISH.town_crucian.note) && noteTxt.includes(F.formatWeight(sWin.weight)), '见闻录未显示钓上过的鱼说明或最重纪录');
  ui.close();

  // 4. 酒肆卖鱼、烹菜效果有时限且同时只留一种、存档读档不丢
  g.save.fish.bag.grove_chub = 1;
  g.save.fish.bag.town_loach = 1;
  const speed0 = g.stats.speed;
  const ok1 = S.cookFishDish(g, 'dish_soup');
  check(ok1 && g.buffs.meal?.name === F.FISH_DISHES.dish_soup.name, '烹食姜丝鲫鱼汤未生效');
  check(g.stats.speed > speed0 * 1.1, '姜丝鲫鱼汤未提高移速');

  const regenBefore = g.stats.regen;
  const ok2 = S.cookFishDish(g, 'dish_steamed');
  check(ok2 && g.save.fish.meal?.id === 'dish_steamed' && g.buffs.meal?.name === F.FISH_DISHES.dish_steamed.name, '第二道鱼菜未顶替前一道');
  check(Math.abs(g.stats.speed - speed0) < .05, '顶替后旧移速效果未清除');
  check(g.stats.regen > regenBefore * 1.2, '竹笋蒸溪鱼未提高内力回复');

  const silverBefore = g.save.silver;
  const earned = S.sellFish(g, 'town_loach');
  check(earned === F.FISH.town_loach.price && g.save.silver === silverBefore + earned, '卖鱼所得银两不对');

  g.save.fish.bag.snow_icefish = 1;
  g.persist(true);
  const saved = JSON.parse(localStorage.getItem('jianyin25-3'));
  begin(saved);
  check(g.save.fish?.bag?.snow_icefish === 1 && g.save.fish?.caught?.town_crucian >= 1 && g.save.fish?.best?.town_crucian === sWin.weight, '读档后鱼获、鱼鲜见闻或最重纪录丢失');
  check(g.save.fish?.meal?.id === 'dish_steamed' && !!g.buffs.meal, '读档后鱼菜食效丢失');

  g.buffs.meal.t = .05;
  steps(10);
  check(!g.buffs.meal && !g.save.fish.meal, '鱼菜食效到期后未自动消失');
  check(Math.abs(g.stats.regen - regenBefore) < .2, '鱼菜食效到期后属性未恢复');

  return bad;
}
