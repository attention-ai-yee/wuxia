export function trialCases({ J, begin, full, steps }) {
  const { game: g, ui, SUMMIT: { CHALLENGE } } = J(), bad = [];
  const check = (ok, why) => { if (!ok) bad.push(why); };
  const click = sel => {
    const el = ui.win?.querySelector(sel);
    if (!el || el.disabled) { bad.push('找不到按钮 ' + sel); return; }
    el.click();
  };
  begin(full({ main: 11, map: 'wudang', lv: 19 }));
  g.startArena(); steps(1);
  check(!ui.win?.querySelector('[data-challenge]'), '过早开启论剑加试');
  g.school.choose(null);
  g.school.leave();
  begin(full({ map: 'wudang', lv: 30, inner: 'beiming', pill: 3 }));
  const s = g.save, silver = s.silver;
  g.startArena(); steps(1);
  const original = localStorage.getItem('jianyin25-3');
  const a = g.arena;
  for (const k of ['escort', 'lone', 'quick', 'lone', 'lone']) click('[data-challenge="' + k + '"]');
  check(a.rules.length === 3 && ui.win?.querySelectorAll('[data-challenge][aria-pressed="true"]').length === 3,
    '三种条件不能叠加或无法取消');
  click('[data-school="chunyang"]');
  steps(1); click('[data-heart]');
  g.stepArena(2);
  check(a.wave === 1 && a.left === CHALLENGE.quick.crowd && g.foes.length === 4, '第一阵没有限时或护卫');
  g.player.hp -= 100;
  check(!g.drink() && s.pill === 3 && !g.player.pillCd, '背水仍能服药或扣药');
  g.paused = true; steps(4);
  check(a.left === CHALLENGE.quick.crowd, '暂停时仍在倒数');
  g.paused = false; steps(3);
  check(a.left < CHALLENGE.quick.crowd, '催锋没有倒数');
  g.persist(true);
  check(localStorage.getItem('jianyin25-3') === original, '加试中途写入了行迹');
  for (let wave = 1; wave <= 4; wave++) {
    for (const f of g.foes) if (!f.dead) g.killFoe(f, {});
    const before = s.silver;
    g.stepArena(3);
    if (wave === 1) check(s.silver - before === 56, '第一阵三项同选的过阵银两不对');
    if (a.ask === 'heart') { g.stepArena(0); click('[data-heart]'); g.stepArena(.05); }
  }
  const pair = g.foes.filter(f => !f.dead);
  check(a.wave === 5 && pair.length === 2 && pair.some(f => f.boss) && a.left === CHALLENGE.quick.boss,
    '第五阵缺少压阵高手、护卫或时限');
  check(s.arenaRecords.chunyang === 4 && s.arenaRecords['chunyang+lone+quick+escort'] === 4 &&
    s.arenaRecords.beiming === undefined && s.silver > silver, '条件顺序改变了战绩或写错门派');
  a.left = .005;
  const cash = s.silver;
  g.freeze = 0; steps(1);
  check(!g.arena && !g.boss && g.save.inner === 'beiming' && !g.paused, '限时到没有收剑、还原内功');
  check(s.silver === cash && s.arenaBest === 4, '超时仍发放奖励');
  g.startArena(); steps(1);
  check(!g.arena.rules.length && !ui.win?.querySelector('[data-challenge][aria-pressed="true"]'),
    '加试条件带到下一场');
  click('[data-school=""]');
  g.stepArena(2);
  check(g.foes.length === 3 && g.arena.left == null, '原难度被改变');
  g.player.hp -= 100;
  check(g.drink() && s.pill === 2, '离开背水后不能服药');
  g.school.leave();
  return bad;
}
