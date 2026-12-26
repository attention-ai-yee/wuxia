// 钓鱼检查：四处水边共八个钓点均可到达；收线可成也可断；酒肆卖鱼与烹菜有时限且只留一种；见闻录与存档保留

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

  // 1. 钓点与鱼种数据完整性
  check(F.FISH_SPOTS.length === 8, `钓点应为 8 个，实际 ${F.FISH_SPOTS.length}`);
  for (const m of maps) {
    const sp = F.FISH_SPOTS.filter(q => q.map === m);
    check(sp.length === 2, `${m} 应有 2 个钓点，实际 ${sp.length}`);
    const list = F.fishOfMap(m);
    const common = list.filter(([, f]) => !f.rare);
    const rare = list.filter(([, f]) => f.rare);
    check(common.length === 4 && rare.length === 1, `${m} 鱼种应为 4 常 1 珍，实际 ${common.length}/${rare.length}`);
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
    }
  }

  // 3. 收线能成也能断
  begin(full({ map: 'town', main: 17, silver: 200 }));
  const spot = g.fishSpots[0];
  // 3a. 一直按住不松 → 断线
  const sBreak = ui.openFishing(spot, { id: 'town_perch', ...F.FISH.town_perch });
  sBreak.hook();
  check(sBreak.phase === 'wait', '没咬钩时按一下不该算失败');
  sBreak.wait = .05;
  sBreak.step(.1, false);
  check(sBreak.phase === 'bite', '等漂后未进入咬钩状态');
  sBreak.hook();
  check(sBreak.phase === 'reel', '提竿后未进入收线状态');
  for (let i = 0; i < 200 && !sBreak.done; i++) sBreak.step(.05, true);
  check(sBreak.phase === 'snapped', `一直死拉未断线（状态 ${sBreak.phase}）`);
  ui.close();

  // 3b. 控制松紧收线 → 起鱼成功并记入鱼篓与见闻录，且行囊鱼篓与结果卡均可见
  const sWin = ui.openFishing(spot, { id: 'town_crucian', ...F.FISH.town_crucian });
  check(!!ui.win?.querySelector('.fish-canvas') && !!ui.win?.querySelector('.fish-bar.prog') && !!ui.win?.querySelector('.fish-bar.tens'), '垂钓界面缺少水墨画布或进度/张力条');
  sWin.wait = .05;
  sWin.step(.1, false);
  sWin.hook();
  for (let i = 0; i < 400 && !sWin.done; i++) {
    sWin.step(.05, !sWin.surging);
  }
  check(sWin.phase === 'caught', `控制松紧收线未能起鱼（状态 ${sWin.phase}，进度 ${sWin.progress.toFixed(0)}）`);
  check((g.save.fish?.bag?.town_crucian || 0) >= 1, '钓上的鱼未入鱼篓');
  check((g.save.fish?.caught?.town_crucian || 0) >= 1, '钓上的鱼未记入鱼获图鉴');
  // 等一帧让结果卡渲染并验证「再钓一竿」按钮及关闭防泄漏
  await new Promise(r => requestAnimationFrame(r));
  const resText = ui.win?.querySelector('.fish-result')?.textContent || '';
  check(resText.includes(F.FISH.town_crucian.name) && resText.includes(F.FISH.town_crucian.note), '起鱼结果卡未显示鱼名与说明');
  const retryBtn = ui.win?.querySelector('.fish-act');
  retryBtn?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }));
  check(g.fishing && g.fishing !== sWin && g.fishing.phase === 'wait', '点击再钓一竿未能立即开启新一轮');
  ui.close();
  check(g.fishing === null, '关闭垂钓窗口后未清理会话');
  dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true }));
  check(g.fishing === null && !ui.win, '关闭垂钓窗口后按空格仍触发了垂钓监听');

  // 行囊「鱼篓」页签可见刚钓上的鱼名、数量、市价与习性说明
  ui.open('bag');
  const bagFishTab = [...(ui.win?.querySelectorAll('.pref-tabs button') || [])].find(b => b.textContent.includes('鱼篓'));
  check(!!bagFishTab, '行囊缺少鱼篓页签');
  bagFishTab?.click();
  const bagFishText = ui.win?.querySelector('.fish-bag .r')?.textContent || '';
  check(bagFishText.includes(F.FISH.town_crucian.name) && bagFishText.includes('×1') && bagFishText.includes(`${F.FISH.town_crucian.price} 两`) && bagFishText.includes(F.FISH.town_crucian.note), '行囊鱼篓未正确显示钓上的鱼名、数量、市价或习性');
  ui.close();

  // 3c. 照着颜色按：从提竿算起，常鱼、珍鱼都要在十三秒内起鱼；反应慢半秒也不断线
  const bag = JSON.stringify(g.save.fish), silver = g.save.silver;
  for (const [id, f] of Object.entries(F.FISH)) for (const late of [0, .5]) {
    const s = new S.FishingSession(g, spot, { id, ...f });
    s.wait = .01; s.step(.02, false); s.hook();
    let t = 0, since = 0, was = false;
    while (!s.done && t < 30) { since = s.surging === was ? since + .05 : 0; was = s.surging; s.step(.05, since < late ? s.surging : !s.surging); t += .05; }
    check(s.phase === 'caught' && t > 2.5 && t < 13, `「${f.name}」慢 ${late} 秒反应，结果 ${s.phase}，用了 ${t.toFixed(1)} 秒`);
  }
  g.save.fish = JSON.parse(bag); g.save.silver = silver;

  // 见闻录里能看到钓过的鱼和一句习性
  ui.open('notebook');
  const fishTab = ui.win.querySelector('[data-book="fish"]');
  check(!!fishTab, '见闻录缺少鱼鲜页签');
  fishTab?.click();
  check(ui.win.querySelector('.note-body')?.textContent.includes(F.FISH.town_crucian.note), '见闻录未显示钓上过的鱼说明');
  ui.close();

  // 4. 酒肆卖鱼、烹菜效果有时限且同时只留一种、存档读档不丢
  g.save.fish.bag.grove_chub = 1;
  g.save.fish.bag.town_loach = 1;
  const speed0 = g.stats.speed;
  const ok1 = S.cookFishDish(g, 'dish_soup');
  check(ok1 && g.buffs.meal?.name === F.FISH_DISHES.dish_soup.name, '烹食姜丝鲫鱼汤未生效');
  check(g.stats.speed > speed0 * 1.1, '姜丝鲫鱼汤未提高移速');

  // 吃第二道菜顶替第一道菜（同时只留一种）
  const regenBefore = g.stats.regen;
  const ok2 = S.cookFishDish(g, 'dish_steamed');
  check(ok2 && g.save.fish.meal?.id === 'dish_steamed' && g.buffs.meal?.name === F.FISH_DISHES.dish_steamed.name, '第二道鱼菜未顶替前一道');
  check(Math.abs(g.stats.speed - speed0) < .05, '顶替后旧移速效果未清除');
  check(g.stats.regen > regenBefore * 1.2, '竹笋蒸溪鱼未提高内力回复');

  // 卖鱼得银
  const silverBefore = g.save.silver;
  const earned = S.sellFish(g, 'town_loach');
  check(earned === F.FISH.town_loach.price && g.save.silver === silverBefore + earned, '卖鱼所得银两不对');

  // 存档读档保留鱼篓、见闻录鱼鲜与剩余食效
  g.save.fish.bag.snow_icefish = 1;
  g.persist(true);
  const saved = JSON.parse(localStorage.getItem('jianyin25-3'));
  begin(saved);
  check(g.save.fish?.bag?.snow_icefish === 1 && g.save.fish?.caught?.town_crucian >= 1, '读档后鱼获或鱼鲜见闻丢失');
  check(g.save.fish?.meal?.id === 'dish_steamed' && !!g.buffs.meal, '读档后鱼菜食效丢失');

  // 时限到期后食效消失
  g.buffs.meal.t = .05;
  steps(10);
  check(!g.buffs.meal && !g.save.fish.meal, '鱼菜食效到期后未自动消失');
  check(Math.abs(g.stats.regen - regenBefore) < .2, '鱼菜食效到期后属性未恢复');

  return bad;
}
