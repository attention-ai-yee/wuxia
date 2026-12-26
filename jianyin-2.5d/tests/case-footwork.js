export function footwork({ J, begin, full, steps }) {
  const { game: g, ui } = J();
  const bad = [], expect = (yes, msg) => { if (!yes) bad.push(msg); };
  begin(full({ map: 'town', main: 17, slots: ['luohan', 'saotang'] }));
  const p = g.player, c = g.controls;
  g.foes = []; g.cine = false; c.reset();
  const reset = () => {
    c.reset();
    p.act = p.leap = null;
    p.vel = p.hurt = p.dashT = p.parryCd = p.parry = p.guardTap = p.kx = p.kz = 0;
    p.gHeld = p.guard = false; p.cds = {}; p.qi = g.stats.maxQi;
    p.dashN = 2; g.queue = []; g.want = null; g.place(p, 6, 2);
  };
  const shortGuard = () => { c.perform('guard', 'Mouse2'); c.release('Mouse2'); };
  reset();
  shortGuard(); steps(1);
  expect(p.parry > 0 && p.guard, '帧间轻按漏了弹反');
  steps(1); expect(!p.guard, '松手后还在防守');
  const cd = p.parryCd;
  shortGuard(); steps(1);
  expect(p.parryCd < cd, '连续轻按刷新了弹反');
  reset(); g.tap(); steps(5); shortGuard(); steps(3);
  expect(!p.act && p.parry > 0, '轻按没有接住普攻收招');
  reset(); p.cds.luohan = .09; g.cast(0); steps(4);
  expect(!p.act && p.qi === g.stats.maxQi, '提前消耗了内力或绕过冷却');
  steps(3); expect(p.cds.luohan > .2 && !g.want, '冷却快结束时漏接武学');
  reset(); p.cds.luohan = .5; g.cast(0); steps(35);
  expect(!p.act && !g.want && p.qi === g.stats.maxQi, '过早按下武学仍自动出招');
  reset(); p.hurt = .1; g.cast(0);
  const slots = g.save.slots;
  [slots[0], slots[1]] = [slots[1], slots[0]];
  steps(10);
  expect(!p.act && !g.want, '换招后误用新格子里的招');
  [slots[0], slots[1]] = [slots[1], slots[0]];
  reset(); p.hurt = .1; g.cast(0); shortGuard();
  ui.open('map'); ui.close(); steps(12);
  expect(!p.act && !p.guard && !(p.parry > 0), '关窗口后带出了旧指令');
  reset(); p.hurt = .16; g.keys.add('KeyA'); p.aim = 0; g.dash(); g.keys.clear(); steps(7);
  expect(p.dashT > 0 && Math.cos(p.dashA) < -.99 && p.dashN === 1, '受击后闪避丢了按下时的方向');
  reset(); g.dash(); steps(4); g.tap(); steps(14);
  expect(p.act?.normal && !g.want, '落地未接上短按普攻');
  const rows = [];
  for (const hz of [30, 60, 120]) {
    reset();
    const tick = n => { for (let j = 0; j < n; j++) g.stepPlayer(1 / hz); };
    g.keys.add('KeyD'); tick(hz / 3);
    const x = p.x, z = p.z;
    g.keys.clear(); g.keys.add('KeyA'); tick(hz / 10);
    const turn = x - p.x, side = Math.abs(p.z - z);
    expect(turn > .18 && side < .01, hz + ' 帧掉头横移或卡步');
    g.keys.clear(); const end = p.x;
    tick(hz / 3); const stop = Math.abs(p.x - end);
    expect(stop < .23 && p.vel === 0, hz + ' 帧松键滑行过远');
    reset(); const initial = p.x;
    g.keys.add('KeyA'); g.dash(); g.keys.clear();
    for (let i = 0; i < hz && p.dashT > 0; i++) tick(1);
    const dash = initial - p.x;
    expect(Math.abs(dash - 3.85) < .01, hz + ' 帧闪避距离 ' + dash);
    rows.push([hz, ...[turn, side, stop, dash].map(v => +v.toFixed(3))]);
  }
  for (const row of rows.slice(1)) {
    expect(row.slice(1).every((n, i) => Math.abs(n - rows[0][i + 1]) <= .01), row[0] + ' 帧下落脚位置不一致');
  }
  console.log('转向与急停 ' + JSON.stringify(rows));
  return bad;
}
