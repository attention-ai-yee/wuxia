export function oldFights({ J, begin, full, steps }) {
  const { ui, game: g, SUMMIT: { DUEL, REPRISE }, STORY: { END } } = J(), bad = [];
  const check = (v, why) => { if (!v) bad.push(why); };
  const locate = () => {
    const { x, z, kind } = g.map.boss;
    g.place(g.player, x, z);
    g.stepWorld(1 / 60);
    check(g.near?.t === 'memory', kind + ' 战场没有旧战入口，实际 ' + g.near?.t);
    g.interact();
  };
  const start = i => {
    locate();
    const b = ui.win?.querySelector('[data-reprise="' + i + '"]');
    if (!b || b.disabled) { bad.push('不能选择 ' + REPRISE[i].name); return false; }
    b.click();
    if (!g.rematch) { bad.push('点击后没有进入旧战'); return false; }
    return true;
  };
  const settle = () => {
    for (let n = 0; n < 160 && g.rematch; n++) g.update(.05);
    check(!g.rematch && !g.boss && !g.shots.length && !g.zones.length && !g.queue.length, '旧战退场不干净');
  };
  const win = () => {
    for (const f of [...g.foes]) g.killFoe(f, {});
    steps(1);
    check(g.rematch && g.foes.some(f => f.dead), '未等对手倒地即收场');
    settle();
  };
  begin(full({ map: 'grove', main: END - 1 }));
  const { x, z } = g.map.boss;
  g.place(g.player, x, z);
  g.stepWorld(1 / 60);
  check(g.near?.t !== 'memory', '主线尚未结束就可再战');

  let count = 0;
  const save = full({ lv: 40, main: END });
  for (const map of ['grove', 'valley', 'fort', 'temple', 'wudang', 'snow']) {
    begin(Object.assign(save, { map, at: null }));
    const s = g.save, p = g.player, { kind } = g.map.boss, enemies = g.foes;
    const progress = () => JSON.stringify([s.book.foes, s.best, s.main, s.side, s.bounty, s.enc, s.deeds]);
    check(DUEL[kind], '地点与守关人不符 ' + kind);
    ui.open('map');
    const pin = ui.win?.querySelector('[data-zone="return-' + kind + '"]');
    pin?.click();
    check(g.pin?.id === 'return-' + kind, '舆图不能指路 ' + kind);
    ui.close();
    for (const f of enemies) f.aggro = false;
    for (let i = 0; i < REPRISE.length; i++) {
      const q = REPRISE[i];
      if (!i) {
        locate();
        check(ui.win?.querySelector('[data-reprise="1"]')?.disabled, '允许跳档 ' + kind);
        ui.close();
      }
      // 走到双剑时会正常记下附近的江湖见闻。以开战前这一步为准。
      const before = s.silver, stock = s.pill, original = progress();
      if (!start(i)) return bad;
      count++;
      const lead = g.boss;
      check(lead?.kind === kind && !!lead.phase === !!q.phase && lead.lv === q.level,
        kind + ' ' + q.name + ' 的招式或重数不对');
      check(g.foes.length === (q.aid ? 2 : 1) && (!q.aid || g.foes[1].kind === DUEL[kind].ally),
        kind + ' 缺少同伴或多了同伴');
      for (const a of [g.player, ...g.foes]) {
        check(g.walkable(a.x, a.z) && !g.solidAt(a.x, a.z), kind + ' ' + q.name + ' 落点受阻');
        for (const e of g.foes) if (e !== a) check(Math.hypot(a.x - e.x, a.z - e.z) > 1.25,
          kind + ' ' + q.name + ' 人物重叠');
      }
      const prior = localStorage.getItem('jianyin25-3');
      g.player.hp -= 100;
      const used = g.drink();
      check(q.lone ? !used : used, kind + ' ' + q.name + ' 服药条件不符');
      g.save.silver += 99;
      g.persist(true);
      check(localStorage.getItem('jianyin25-3') === prior, kind + ' 旧战中改了行迹');
      const alive = g.foes[1];
      g.killFoe(lead, {});
      if (alive) {
        steps(2);
        check(g.rematch && !g.rematch.result && !alive.dead, kind + ' 同伴还没倒下就判胜');
      }
      win();
      check(s === g.save && g.player === p && g.foes === enemies && s.pill === stock, kind + ' 没有还原江湖');
      check(s.silver === before + q.silver && s.lv === 40 && !s.xp, kind + ' 初胜奖励或封顶不对');
      check(progress() === original, kind + ' 旧战串入主线、战绩或见闻');
    }
  }
  check(count === 24, '旧战数量不符');
  const earned = g.save.silver;
  if (!start(3)) return bad;
  win();
  check(earned === g.save.silver, '重复领奖');
  begin(full({ lv: 25, main: END, map: 'grove' }));
  if (!start(0)) return bad;
  const lost = g.save.silver;
  g.playerDown();
  settle();
  check(g.player.hp > 0 && lost === g.save.silver && !g.save.flags.return_ghost_0, '失手扣钱、领赏或未起身');
  if (!start(0)) return bad;
  ui.open('menu');
  [...ui.win.querySelectorAll('button')].find(b => b.textContent === '收招回身')?.click();
  check(!g.rematch && !g.paused && !g.save.flags.return_ghost_0, '收招不能回到原地');
  if (!start(0)) return bad;
  win();
  check(g.save.lv === 26 && g.save.xp > 0, '初胜没有历练');
  locate();
  check(ui.win?.querySelector('[data-reprise="1"]')?.disabled, '境界不够仍能变招');
  ui.close();
  g.gainXp(1e7);
  check(g.save.lv === 40 && !g.save.xp, '历练溢出四十重');
  return bad;
}
