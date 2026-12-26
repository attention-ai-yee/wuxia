// 敌人配合检查：竹林之后两类小兵配合（先绊后重手、间隔 >= 0.6s、均有预兆闪光）；主角可闪避/格挡脱身且不被连控超 1 秒

export function foePair({ J, begin, full, steps }) {
  const bad = [], { game: g, makeFoe, RULES: { FOE_RULE } } = J();

  // 1. 听竹林内不触发双兵配合
  begin(full({ map: 'grove', main: 4 }));
  const p0 = g.player;
  g.place(p0, -28, 1);
  const g1 = makeFoe('archer', p0.x + 3.5, p0.z, 1, { aggro: true, seen: 99, leashless: true, rest: 0 });
  const g2 = makeFoe('brute', p0.x + 2.4, p0.z + .6, 1, { aggro: true, seen: 99, leashless: true, rest: 0 });
  g.foes = [g1, g2]; g.pairCd = 0; g.pairLog = [];
  steps(180, () => { p0.hp = g.stats.maxHp; p0.inv = 1; });
  if (g.pairLog.length > 0 || g.foePair) bad.push('听竹林不应触发敌人配合');

  // 2. 赤沙寨（竹林之后）：两类小兵配合，先绊后重手，均带预兆与闪光，出手间隔 >= 0.6s
  begin(full({ map: 'fort', main: 9 }));
  const p = g.player;
  g.place(p, -26, 4);
  const f1 = makeFoe('archer', p.x + 4.2, p.z, 7, { aggro: true, seen: 99, leashless: true, rest: 0 });
  const f2 = makeFoe('brute', p.x + 2.4, p.z + .5, 7, { aggro: true, seen: 99, leashless: true, rest: 0 });
  g.foes = [f1, f2]; g.pairCd = 0; g.pairLog = [];
  let sawSnare = false;
  for (let i = 0; i < 240; i++) {
    p.hp = g.stats.maxHp;
    steps(1);
    if (p.snare > 0) sawSnare = true;
    if (g.pairLog.length) break;
  }
  if (!g.pairLog.length) bad.push('竹林之后两种小兵没有打出配合');
  else {
    const rec = g.pairLog[0];
    if (rec.snareWind < FOE_RULE.wind - .01) bad.push(`先手绊人预兆太短：${rec.snareWind}`);
    if (rec.heavyWind < FOE_RULE.wind - .01) bad.push(`后手重手预兆太短：${rec.heavyWind}`);
    if (!rec.snareCue) bad.push('先手绊人缺少出手闪光');
    if (!rec.heavyCue) bad.push('后手重手缺少出手闪光');
    if (rec.gap < .6) bad.push(`配合两次出手间隔只有 ${rec.gap.toFixed(2)} 秒，应不少于 0.6 秒`);
  }
  if (!sawSnare) bad.push('先手绊人招未能绊住主角');

  // 3. 主角被绊住时可以闪避脱身
  p.snare = .8; p.snareImmune = 0; p.dashN = 1; p.dashT = 0; p.act = null; p.hurt = 0;
  const x0 = p.x;
  g.keys.add('KeyD'); g.dash(); steps(10); g.keys.clear();
  if (p.snare > 0) bad.push('被绊住时闪避没有脱身');
  if (!(Math.hypot(p.x - x0, 0) > 1.2)) bad.push('被绊住时闪避没有拉开距离');

  // 4. 主角被绊住时可以格挡脱身
  p.snare = .8; p.snareImmune = 0; p.act = null; p.hurt = 0; p.dashT = 0;
  g.mouse.r = true; steps(2); g.mouse.r = false;
  if (p.snare > 0) bad.push('被绊住时格挡没有脱身');

  // 5. 不能连着被控超过一秒（即便是连续触发）
  p.snare = 0; p.snareImmune = 0; p.inv = 0; p.guard = false; p.dashT = 0;
  g.foes = [f1, f2];
  f1.act = null; f2.act = null;
  let held = 0, maxHeld = 0;
  for (let i = 0; i < 180; i++) {
    p.hp = g.stats.maxHp; p.inv = 0;
    // 不断尝试重置配合冷却，测试免控保护是否守住 1 秒上限
    if (i % 20 === 0 && p.snare <= 0) {
      g.pairCd = 0;
      g.foePair = null;
      f1.act = null;
      f1.rest = 0;
    }
    steps(1);
    if (p.snare > 0) { held += 1 / 60; maxHeld = Math.max(maxHeld, held); }
    else held = 0;
  }
  if (maxHeld > 1.0) bad.push(`主角连续被绊控了 ${maxHeld.toFixed(2)} 秒，超过一秒上限`);

  return bad;
}
