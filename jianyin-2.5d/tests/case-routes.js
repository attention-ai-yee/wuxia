// 每段从真实命中开始。验证 E/R/F 固定键位选招、不补位、早按记忆、F 熄灭防误触、G 放绝技、改键手柄及六首领对比。
const sweep = ['saotang', 'luohan', 'tieshan'];
function routeSetup({ J, begin, full, steps }) {
  const { game: g, makeFoe } = J();
  const run = n => { for (let i = 0; i < n; i++) { g.freeze = 0; steps(1); } };
  function setup(slots, distance = 2, weapon = 'iron', lv = 20, grade = 1) {
    begin(full({ map: 'fort', main: 14, slots, lv, weapon, armed: weapon !== 'fist',
      weapons: { fist: 0, iron: 0, sand: 0, hunt: 0 }, inner: 'chunyang', inners: { chunyang: 1 },
      skills: Object.fromEntries(slots.filter(Boolean).map(k => [k, grade])), gear: { n: 0, bag: [], on: {} }, jades: [] }));
    const p = g.player;
    g.keys.clear();
    g.mouse.l = g.mouse.r = false;
    g.foes = [];
    g.initCombat();
    g.place(p, -27, 1);
    g.near = g.want = null;
    g._closeLitAt = [-9, -9, -9];
    const f = makeFoe('thug', p.x + distance, p.z, lv, {
      ...(lv > 8 && { hp: 1e6, maxHp: 1e6, poise: 1e6, poiseV: 1e6 }),
      aggro: true, stun: 30, seen: 99, leashless: true,
    });
    g.place(f, f.x, f.z);
    g.foes = [f];
    Object.assign(p, { qi: g.stats.maxQi, cds: {}, inv: 20, hurt: 0, act: null, kx: 0, kz: 0 });
    g.view.look(p.x, p.gy, p.z - 1, 0, true);
    const q = g.view.project(f.x, f.gy + .6, f.z);
    g.mouse.x = q.x;
    g.mouse.y = q.y;
    run(1);
    return { p, f };
  }
  return { run, setup };
}

export function routeTests(ctx) {
  const { J, steps, begin, full } = ctx;
  const { game: g, hud, ui, makeFoe, SKILLS } = J(), bad = [];
  const { run, setup } = routeSetup(ctx);
  const expectChoices = (expectedIds, label) => {
    hud.draw(g, 0);
    const got = (hud.choices || []).map(c => c.id);
    if (got.join(',') !== expectedIds.join(',')) {
      bad.push(`${label} 应亮 [${expectedIds.map(k => SKILLS[k]?.name).join('、')}]，实际 [${got.map(k => SKILLS[k]?.name).join('、')}]`);
    }
    return hud.choices || [];
  };
  const expect = (id, label) => {
    hud.draw(g, 0);
    const got0 = hud.choices?.[0]?.id || '';
    if (got0 !== (id || '') || (hud.next?.id || '') !== (id && hud.choices?.[0]?.ready ? id : '')) {
      if (id) bad.push(label + ' 主路线应为 ' + (SKILLS[id]?.name || '无') + '，实际 ' + (SKILLS[got0]?.name || '无'));
      else if (hud.next) bad.push(label + ' 主路线应不可用，实际仍亮 ' + SKILLS[hud.next.id].name);
    }
  };

  // --- A. 扫堂腿 → 铁山靠（击飞）→ 罗汉拳（回内力）固定顺序 & 冷却/缺气不补位 ---
  let { p, f } = setup(sweep);
  g.cast(0);
  run(36);
  const labels = [], drawText = hud.text;
  try {
    hud.text = function (word, ...args) { labels.push(word); return drawText.call(this, word, ...args); };
    expect('tieshan', '扫堂腿后');
  } finally { hud.text = drawText; }
  if (!labels.includes('击飞') || labels.includes('靠山崩'))
    bad.push('铁山靠当中段时，头顶或技能栏提示不对');
  p.cds.tieshan = 3;
  expectChoices(['tieshan', 'luohan'], '铁山靠冷却中不补位');
  expect('', '铁山靠冷却中');
  g.press('KeyE');
  run(52);
  if (p.cds.luohan || !g.texts.some(t => t.input && t.s.includes('铁山靠') && t.s.includes('冷却')))
    bad.push('冷却时没有说明铁山靠，或跳过它用了罗汉拳');
  p.cds.tieshan = 0;
  p.qi = SKILLS.luohan.cost;
  expectChoices(['tieshan', 'luohan'], '只够罗汉拳内力时不补位');
  expect('', '只够罗汉拳的内力');
  p.qi = g.stats.maxQi;
  g.press('KeyE');
  run(22);
  if (!(f.air > 0) || !(p.cds.tieshan > 0) || p.cds.luohan) bad.push('第一下 E 没有只用铁山靠击飞');
  expect('luohan', '铁山靠后');
  g.press('KeyE');
  run(62);
  if (!(p.cds.luohan > 0 && f.mark?.spent && p.comboTrail?.name === '趁虚而入'))
    bad.push('第二下 E 没有接上罗汉拳');
  expectChoices([], '三招打完');

  // --- B. 任务 8 核心：抄水 + 铁山靠 + 罗汉拳 + 漫天花雨（E 主路线 / R 见血封喉） ---
  ({ p, f } = setup(['chaoshui', 'tieshan', 'luohan', 'huayu'], 3.5));
  g.cast(0);
  run(30);
  expectChoices(['tieshan', 'huayu'], '抄水后 E=铁山靠 R=漫天花雨');
  g.press('KeyE');
  run(26);
  if (!(f.air > 0) || !(p.cds.tieshan > 0)) bad.push('抄水按 E 未打出铁山靠击飞');
  expect('luohan', '抄水接铁山靠后');
  g.press('KeyE');
  run(60);
  if (!(p.cds.luohan > 0 && f.mark?.spent && p.comboTrail?.name === '趁虚而入'))
    bad.push('抄水按 E、E 未接上罗汉拳');

  ({ p, f } = setup(['chaoshui', 'tieshan', 'luohan', 'huayu'], 3.5));
  g.cast(0);
  run(30);
  g.press('KeyR');
  run(45);
  if (!(p.cds.huayu > 0 && f.mark?.spent && p.comboTrail?.name === '见血封喉'))
    bad.push('抄水按 R 未打出漫天花雨「见血封喉」');

  // 早按 R，破绽一露放出的是 R 那招（漫天花雨），不是 E（铁山靠）
  ({ p, f } = setup(['chaoshui', 'tieshan', 'luohan', 'huayu'], 3.5));
  g.cast(0);
  run(2);
  g.press('KeyR');
  run(58);
  if (!(p.cds.huayu > 0) || p.cds.tieshan > 0)
    bad.push('早按 R 放出不是 R 那招');

  // --- C. 1、2、3、4 个候选测试；第 4 招按数字键仍有效 ---
  ({ p, f } = setup(['chaoshui', 'tieshan'], 3.5));
  g.cast(0); run(30);
  expectChoices(['tieshan'], '1 个候选');

  ({ p, f } = setup(['chaoshui', 'tieshan', 'huayu'], 3.5));
  g.cast(0); run(30);
  expectChoices(['tieshan', 'huayu'], '2 个候选');

  ({ p, f } = setup(['chaoshui', 'tieshan', 'huayu', 'xuefeng'], 3.5, 'sand'));
  g.cast(0); run(30);
  expectChoices(['tieshan', 'huayu', 'xuefeng'], '3 个候选');

  ({ p, f } = setup(['chaoshui', 'tieshan', 'huayu', 'xuefeng', 'dugu'], 3.5, 'iron'));
  g.save.weapons.sand = 1;
  g.cast(0); run(30);
  expectChoices(['tieshan', 'huayu', 'xuefeng'], '4 个候选只亮前 3 个');
  g.press('Digit5'); // 第 4 个候选 dugu 在第 5 格
  run(68);
  if (!(p.cds.dugu > 0 && f.mark?.spent && p.comboTrail?.name === '寻隙而进'))
    bad.push('4 个候选时第 4 招按数字键未吃到破绽');

  // --- D. F 键：亮着接招、没亮交互、刚熄灭 0.3 秒不误触 ---
  ({ p, f } = setup(['chaoshui', 'tieshan', 'huayu', 'xuefeng'], 3.5, 'sand'));
  g.cast(0); run(30);
  let used = 0; const realInt = g.interact; g.interact = () => { used++; };
  g.near = { t: 'herb', o: {} };
  g.press('KeyF'); // F 亮着，应接 xuefeng 不采药
  run(12);
  if (used || !(p.cds.xuefeng > 0)) bad.push('F 亮着接招时误触了交互或未出招');
  // 刚熄灭 0.3 秒内再按 F 不应采药
  f.mark = null;
  steps(2); // 远小于 0.3 秒
  g.press('KeyF');
  if (used) bad.push('F 刚熄灭 0.3 秒内按下误触了交互');
  steps(30); // 超过 0.3 秒
  g.near = { t: 'herb', o: {} };
  g.press('KeyF');
  if (!used) bad.push('F 熄灭超过 0.3 秒后不能交互');
  g.interact = realInt;

  // --- E. 绝技改 G，R 不再放绝技，R 没亮时无反应 ---
  ({ p, f } = setup(['saotang', 'tieshan'], 2));
  g.save.main = 17;
  p.rage = 100;
  g.press('KeyR');
  run(6);
  if (p.rage < 100 || g.ultT) bad.push('R 键仍能放绝技');
  g.press('KeyG');
  run(4);
  if (p.rage > 0 || !g.ultT) bad.push('G 键未能放绝技');

  // --- F. 改键允许接招键与交互同键，且不同接招键之间互斥 ---
  const c = g.controls;
  if (c.bind('use', 0, 'KeyE')) bad.push('交互与接招一共用 E 不应报冲突');
  if (c.bind('use', 0, 'KeyF')) bad.push('交互与接招三共用 F 不应报冲突');
  if (!c.bind('close', 0, 'KeyF')) bad.push('接招一与接招三抢同一键应报冲突');
  c.restore();

  ({ p, f } = setup(['chaoshui', 'tieshan', 'huayu', 'xuefeng'], 3.5, 'sand'));
  g.cast(0); run(30);
  const pad = (list = []) => c.poll(1 / 60, { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: list.includes(i) })) });
  // Y (3) 亮着放 huayu
  pad([3]); pad();
  run(12);
  if (!(p.cds.huayu > 0) || ui.win) bad.push('手柄 Y 未能接第二招或误开了武学窗');
  // 破绽消失但仍在交手：Y 和 B 不弹窗口
  f.mark = null;
  steps(25);
  pad([3]); pad();
  if (ui.win) { bad.push('交手时手柄 Y 弹出了武学窗口'); ui.close(); }
  pad([1]); pad();
  if (ui.win) { bad.push('交手时手柄 B 弹出了行囊窗口'); ui.close(); }
  c.poll(1 / 60, null);

  // --- G. 其余固定路线照旧顺畅 ---
  ({ p, f } = setup(['saotang', 'luohan']));
  g.cast(0); run(33);
  expect('luohan', '没装铁山靠');
  g.press('KeyE'); run(48);
  if (!f.mark?.spent) bad.push('开局两招接不上');

  for (const [ids, distance, weapon, times] of [
    [['qinna', 'tieshan', 'xianglong'], 5, 'fist', [38, 38, 52]],
    [['taiji', 'luohan', 'xianglong'], 2, 'iron', [55, 65, 56]],
    [['dianxue', 'jingang', 'liumai'], 2, 'fist', [40, 55, 65]],
    [['yiyang', 'liumai', 'jingang'], 5, 'fist', [45, 76, 58]],
    [['chaoshui', 'xuefeng', 'podao'], 4, 'sand', [30, 115, 56]],
    [['chaoshui', 'dugu'], 4, 'iron', [30, 65]],
    [['chaoshui', 'tieshan', 'luohan'], 4, 'iron', [30, 32, 65]],
    [['lianzhu', 'feihuang', 'chuanyun'], 5, 'hunt', [58, 44, 52]],
    [['lianzhu', 'feihuang', 'huayu'], 5, 'hunt', [58, 44, 52]],
  ]) {
    const label = ids.map(k => SKILLS[k].name).join('、');
    ({ p, f } = setup([...ids], distance, weapon));
    g.cast(0); run(times[0]);
    for (let i = 1; i < ids.length; i++) {
      expect(ids[i], label);
      g.press('KeyE'); run(times[i]);
      if (!(p.cds[ids[i]] > 0)) bad.push(label + ' 没有接出 ' + SKILLS[ids[i]].name);
    }
    if (!f.mark?.spent) bad.push(label + ' 收尾打空了');
  }

  // 两招都是封穴收尾：数字键跳过大力金刚指提前放六脉仍能打中，但不能吃掉封穴
  ({ p, f } = setup(['dianxue', 'jingang', 'liumai'], 2, 'fist'));
  g.cast(0); run(40);
  const before = f.hp;
  g.cast(2); run(68);
  if (!(f.hp < before) || f.mark?.spent || p.comboTrail) bad.push('跳过大力金刚指提前收尾，或数字键没能打中');
  expect('jingang', '提前手动施展六脉神剑');

  // 两人同时失衡，手动切换目标后三键选项也跟过去
  const savedAim = ui.set.autoAim;
  try {
    ui.set.autoAim = true;
    ({ p, f } = setup(sweep, 1.5));
    const other = makeFoe('thug', p.x - 2, p.z, 20, {
      hp: 1e6, maxHp: 1e6, poiseV: 1e6, poise: 1e6, stun: 20, aggro: true, seen: 99, leashless: true,
    });
    g.place(other, other.x, other.z);
    g.foes.push(other);
    g.cast(0); run(35);
    expect('tieshan', '两人失衡');
    if (!other.mark || !f.mark || hud.next?.f !== f) bad.push('两人同时失衡没有先选近处');
    g.press('Backquote'); run(1);
    expect('tieshan', '切换失衡目标');
    if (hud.next?.f !== other) bad.push('切换后仍在提示前一人');
    const oldHp = f.hp, newHp = other.hp;
    g.press('KeyE'); run(25);
    expect('luohan', '选中者被击飞');
    if (f.hp !== oldHp || !(other.hp < newHp) || !other.mark?.follow || hud.next?.f !== other)
      bad.push('接招与选中目标不一致');
  } finally {
    ui.set.autoAim = savedAim;
  }

  return bad;
}

export function starterRoutes(ctx) {
  const { J } = ctx, { game: g, ui, SKILLS } = J(), bad = [];
  const { run, setup } = routeSetup(ctx);
  let p, f;
  // 以同重刀客实际气血核对开局短线和三招
  const original = g.hitFoe, random = Math.random, { autoAim, diff } = ui.set;
  try {
    Math.random = () => .5;
    ui.set.diff = 1;
    let payoffs = 0;
    const pulses = [];
    g.hitFoe = function (enemy, hit) {
      if (hit.payoff && enemy === f) payoffs++;
      if (hit.echo && enemy === f) pulses.push(hit.mul);
      return original.call(this, enemy, hit);
    };
    const { pulse, focus } = J().SCHOOL.SCHOOLS.chunyang;
    for (const [lv, grade] of [[8, 1], [11, 1], [14, 1], [14, 2], [14, 3], [14, 4], [14, 5]]) for (const id of sweep) {
      ({ p, f } = setup([id], 1.65, 'fist', lv, grade));
      pulses.length = 0;
      g.cast(0); run(72);
      const expected = grade < 3 ? [] : [pulse + (focus - pulse) * [0, 0, .9, .95, 1][grade - 1]];
      if (id === 'saotang' && grade === 5) expected.unshift(g.sk(id) * .5);
      if (pulses.length !== expected.length || expected.some((v, i) => Math.abs(pulses[i] - v) > 1e-6))
        bad.push(lv + ' 重' + grade + ' 层' + SKILLS[id].name + '的满劲余劲异常 ' + pulses);
    }
    const ranks = [[1, 1], [3, 1], [5, 1], [6, 2], [8, 2], [14, 1], [14, 2], [14, 3], [14, 4], [14, 5]];
    for (const [lv, grade] of ranks) for (const ids of [['saotang', 'luohan'], ['saotang', 'tieshan'], sweep]) {
      ui.set.autoAim = lv !== 3;
      ({ p, f } = setup([...ids], 1.65, 'fist', lv, grade));
      payoffs = 0;
      g.cast(0); run(34);
      g.press('KeyE'); run(22);
      const label = lv + ' 重' + grade + ' 层 ' + ids.map(k => SKILLS[k].name).join('、');
      if (ids.includes('tieshan') && !(f.air > 0)) bad.push(label + ' 没有击飞');
      if (ids.length === 3) {
        if (payoffs) bad.push(label + ' 中段重复补伤');
        g.press('KeyE');
      }
      run(36);
      if (!f.mark?.spent) bad.push(label + ' 收尾没有消耗破绽');
      run(54);
      if (f.dead || !(f.hp > 0 && f.hp < f.maxHp) || payoffs !== (grade >= 3 ? 1 : 0) || !p.comboTrail)
        bad.push(label + ' 剩 ' + f.hp + '/' + f.maxHp + '，补伤 ' + payoffs + ' 次');
    }
  } finally {
    Math.random = random;
    g.hitFoe = original;
    Object.assign(ui.set, { autoAim, diff });
  }

  return bad;
}

export function routePower({ J, begin, full }) {
  const { game: g, ui, makeFoe, SKILLS, RULES, closerChoices } = J(), bad = [];
  // --- H. 六首领对比：会选的人能过全部首领，也比只按 E 快，但不超两成；无单一选项全最快 ---
  const bosses = [
    ['grove', 'ghost', 6, 6, ['chaoshui', 'tieshan', 'luohan', 'huayu', 'dianxue', 'jingang'], 3],
    ['valley', 'duniang', 8, 9, ['chaoshui', 'tieshan', 'luohan', 'huayu', 'dianxue', 'jingang'], 3],
    ['fort', 'chief', 10, 12, ['chaoshui', 'tieshan', 'luohan', 'huayu', 'dugu', 'dianxue', 'jingang'], 3],
    ['temple', 'luohan', 12, 15, ['chaoshui', 'tieshan', 'luohan', 'huayu', 'dugu', 'dianxue', 'jingang'], 4],
    ['wudang', 'xie', 15, 19, ['chaoshui', 'tieshan', 'luohan', 'huayu', 'dugu', 'dianxue', 'jingang', 'liumai'], 4],
    ['snow', 'master', 17, 23, ['chaoshui', 'tieshan', 'luohan', 'huayu', 'dugu', 'dianxue', 'jingang', 'liumai'], 4],
  ];
  // 单场胜负全看运气，每种选法打三场取平均
  const SEEDS = [77, 177, 277];
  const simFight = (mode, row) => {
    const all = SEEDS.map(seed => simOne(mode, row, seed));
    return { wins: all.filter(r => r.ok).length, t: all.reduce((n, r) => n + r.t, 0) / all.length };
  };
  const simOne = (mode, [map, kind, main, lv, slots, k], seed) => {
    const rnd = Math.random;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    try {
      begin(full({
        map, main, lv, gear: null, pill: 5,
        meds: { [lv > 11 ? 'pill3' : 'pill2']: 4 },
        slots: [...slots],
        skills: Object.fromEntries(slots.map(s => [s, k])),
        inners: { [lv > 11 ? 'yijin' : 'chunyang']: 1 },
        inner: lv > 11 ? 'yijin' : 'chunyang',
        weapons: { fist: 0, iron: k },
        weapon: 'iron', armed: true, jades: [],
      }));
      const b = g.map.boss;
      const boss = makeFoe(kind, b.x, b.z, RULES.bossLevel(g.map.lv), { base: g.map.lv, aggro: true, seen: 99, leashless: true });
      g.foes = [boss];
      g.place(boss, b.x, b.z);
      g.place(g.player, b.x, b.z + 4.2);
      g.boss = boss;
      g.player.hp = g.stats.maxHp;
      let t = 0, think = 0;
      const limit=kind==='xie'?RULES.PACE.duel.xieTimeout:150;
      while (t < limit && !boss.dead && g.player.hp > 0) {
        t += 1 / 60;
        ui.close(); ui.dlg?.remove(); ui.dlg = null; g.cine = g.paused = false;
        const d = Math.hypot(boss.x - g.player.x, boss.z - g.player.z);
        const q = g.view.project(boss.x, (boss.gy || 0) + .6, boss.z);
        g.mouse.x = q.x; g.mouse.y = q.y; g.keys.clear(); g.mouse.l = false;
        if (boss.act && d < 4.4 && boss.act.t > boss.act.wind - .22) { g.keys.add(g.player.x > boss.x ? 'KeyD' : 'KeyA'); g.dash(); }
        if (g.player.hp < g.stats.maxHp * .4) g.drink();
        if ((think -= 1 / 60) <= 0 && d < 4.5 && g.canAct()) {
          think = .28;
          const cs = closerChoices(g);
          const ready = cs.filter(c => c.ready);
          let pick = null;
          if (ready.length) {
            if (mode === 'E') pick = cs[0]?.ready ? cs[0] : null;
            else if (mode === 'R') pick = cs.length >= 2 ? (cs[1]?.ready ? cs[1] : null) : (cs[0]?.ready ? cs[0] : null);
            else if (mode === 'F') pick = cs.length >= 3 ? (cs[2]?.ready ? cs[2] : null) : (cs[0]?.ready ? cs[0] : null);
            else if (mode === 'smart') {
              const rHuayu = ready.find(c => c.id === 'huayu');
              const rDugu = ready.find(c => c.id === 'dugu');
              if (rHuayu && !(boss.poison > 1)) pick = rHuayu;
              else if (rDugu && (g.player.cds.chaoshui || 0) > 2.5) pick = rDugu;
              else pick = cs[0]?.ready ? cs[0] : null;
            }
          }
          if (pick) {
            g.press(['KeyE', 'KeyR', 'KeyF'][pick.idx]);
          } else {
            const starter = slots.findIndex(id => ['chaoshui', 'dianxue'].includes(id) && !(g.player.cds[id] > 0) && g.player.qi >= SKILLS[id].cost);
            if (starter >= 0) g.cast(starter);
          }
        }
        if (d > 2.6) {
          if (boss.x - g.player.x > .35) g.keys.add('KeyD');
          if (boss.x - g.player.x < -.35) g.keys.add('KeyA');
          if (boss.z - g.player.z > .35) g.keys.add('KeyS');
          if (boss.z - g.player.z < -.35) g.keys.add('KeyW');
        } else g.mouse.l = true;
        g.update(1 / 60);
      }
      return { ok: boss.dead && g.player.hp > 0, t };
    } finally { Math.random = rnd; g.keys.clear(); g.mouse.l = false; }
  };

  let sumE = 0, sumS = 0;
  const rows = [], winners = [];
  for (const row of bosses) {
    const rE = simFight('E', row);
    const rR = simFight('R', row);
    const rF = simFight('F', row);
    const rS = simFight('smart', row);
    // 2026-12-29 起不保证只按 E 能过关，会选的人要过得去
    if (rS.wins < 2) bad.push(`会选的人对首领 ${row[1]} 三场只赢 ${rS.wins} 场`);
    const best = [['E', rE.t], ['R', rR.t], ['F', rF.t]].sort((a, b) => a[1] - b[1])[0][0];
    winners.push(best);
    sumE += rE.t;
    sumS += rS.t;
    rows.push([row[1], +rE.t.toFixed(1), +rR.t.toFixed(1), +rF.t.toFixed(1), +rS.t.toFixed(1), best]);
  }
  const ratio = 1 - sumS / (sumE || 1);
  console.log(`接招对比 ${JSON.stringify(rows)} E=${sumE.toFixed(1)}s smart=${sumS.toFixed(1)}s (${(ratio * 100).toFixed(1)}%)`);
  if (ratio <= 0 || ratio > .20) bad.push(`会选与只按 E 差距为 ${(ratio * 100).toFixed(1)}%，应在 0% 到 20% 之间`);
  if (new Set(winners).size < 2) bad.push(`单一选项 ${winners[0]} 在所有首领上都最快：${JSON.stringify(rows)}`);

  return bad;
}
