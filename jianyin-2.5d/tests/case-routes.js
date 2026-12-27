// 每段从真实命中开始。看头顶和技能栏，再按键，不能看到一招却打出另一招。
export function routeTests({ J, begin, full, steps }) {
  const { game: g, hud, ui, makeFoe, SKILLS } = J(), bad = [];
  const run = n => { for (let i = 0; i < n; i++) { g.freeze = 0; steps(1); } };
  function setup(slots, distance = 2, weapon = 'iron', lv = 20, grade = 1) {
    begin(full({ map: 'fort', main: 14, slots, lv, weapon, armed: weapon !== 'fist',
      weapons: { fist: 0, iron: 0, sand: 0, hunt: 0 }, inner: 'chunyang', inners: { chunyang: 1 },
      skills: Object.fromEntries(slots.map(k => [k, grade])), gear: { n: 0, bag: [], on: {} }, jades: [] }));
    const p = g.player;
    g.keys.clear();
    g.mouse.l = g.mouse.r = false;
    g.foes = [];
    g.initCombat();
    g.place(p, -27, 1);
    g.near = g.want = null;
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
  const expect = (id, label) => {
    hud.draw(g, 0);
    const lit = hud.states.filter(q => q?.target);
    if ((hud.next?.id || '') !== id || lit.length !== (id ? 1 : 0) ||
        (id && hud.states[g.save.slots.indexOf(id)]?.target?.f !== hud.next?.f))
      bad.push(label + ' 应只提示 ' + (SKILLS[id]?.name || '无') + '，实际 ' + (hud.next?.id || '无') + '，亮 ' + lit.length + ' 招');
  };
  const sweep = ['saotang', 'luohan', 'tieshan'];
  let { p, f } = setup(sweep);
  g.cast(0);
  run(36);
  const labels = [], drawText = hud.text;
  try {
    hud.text = function (word, ...args) {
      labels.push(word);
      return drawText.call(this, word, ...args);
    };
    expect('tieshan', '扫堂腿后');
  } finally {
    hud.text = drawText;
  }
  if (labels.filter(s => s === '铁山靠').length < 2 || labels.includes('靠山崩'))
    bad.push('铁山靠当中段时，头顶和技能栏的招名不一致');
  p.cds.tieshan = 3;
  expect('', '铁山靠冷却中');
  g.press('KeyE');
  run(52);
  if (p.cds.luohan || !g.texts.some(t => t.input && t.s.includes('铁山靠') && t.s.includes('冷却')))
    bad.push('冷却时没有说明铁山靠，或跳过它用了罗汉拳');
  p.cds.tieshan = 0;
  p.qi = SKILLS.luohan.cost;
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
  expect('', '三招打完');
  ({ p, f } = setup(['saotang', 'luohan']));
  g.cast(0);
  run(33);
  expect('luohan', '没装铁山靠');
  g.press('KeyE');
  run(48);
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
    g.cast(0);
    run(times[0]);
    for (let i = 1; i < ids.length; i++) {
      expect(ids[i], label);
      g.press('KeyE');
      run(times[i]);
      if (!(p.cds[ids[i]] > 0)) bad.push(label + ' 没有接出 ' + SKILLS[ids[i]].name);
    }
    if (!f.mark?.spent) bad.push(label + ' 收尾打空了');
  }
  const both = ['chaoshui', 'xuefeng', 'podao', 'dugu', 'feihuang', 'luohan'];
  for (const [weapon, next] of [['sand', 'xuefeng'], ['iron', 'dugu']]) {
    ({ p, f } = setup([...both], 4, weapon));
    g.cast(0);
    run(30);
    expect(next, '刀剑都在栏中时沿用手中兵器');
    g.press('KeyE');
    run(35);
    if (g.save.weapon !== weapon || !(p.cds[next] > 0)) bad.push('抄水接招时换掉了手中兵器');
  }
  ({ p, f } = setup(['chaoshui', 'feihuang', 'chuanyun', 'huayu'], 4));
  g.cast(0);
  run(30);
  expect('', '燕子抄水不应提示弓和暗器');
  g.press('KeyE');
  run(53);
  if (p.cds.chuanyun || p.cds.feihuang || p.cds.huayu || g.save.weapon !== 'iron')
    bad.push('贴身后切到远程');
  // 两招都是封穴收尾。用数字键提前放六脉仍能打中，但不能把前一段的封穴直接结算掉。
  ({ p, f } = setup(['dianxue', 'jingang', 'liumai'], 2, 'fist'));
  g.cast(0);
  run(40);
  const before = f.hp;
  g.cast(2);
  run(68);
  if (!(f.hp < before) || f.mark?.spent || p.comboTrail) bad.push('跳过大力金刚指提前收尾，或数字键没能打中');
  expect('jingang', '提前手动施展六脉神剑');

  // 两人同时失衡，手动切换到另一人后，亮框、头顶和铁山靠的方向也跟过去。
  const savedAim = ui.set.autoAim;
  try {
    ui.set.autoAim = true;
    ({ p, f } = setup(sweep, 1.5));
    const other = makeFoe('thug', p.x - 2, p.z, 20, {
      hp: 1e6, maxHp: 1e6, poiseV: 1e6, poise: 1e6, stun: 20, aggro: true, seen: 99, leashless: true,
    });
    g.place(other, other.x, other.z);
    g.foes.push(other);
    g.cast(0);
    run(35);
    expect('tieshan', '两人失衡');
    if (!other.mark || !f.mark || hud.next?.f !== f) bad.push('两人同时失衡没有先选近处');
    g.press('Backquote');
    run(1);
    expect('tieshan', '切换失衡目标');
    if (hud.next?.f !== other) bad.push('切换后仍在提示前一人');
    const oldHp = f.hp, newHp = other.hp;
    g.press('KeyE');
    run(25);
    expect('luohan', '选中者被击飞');
    if (f.hp !== oldHp || !(other.hp < newHp) || !other.mark?.follow || hud.next?.f !== other)
      bad.push('接招与选中目标不一致');
  } finally {
    ui.set.autoAim = savedAim;
  }

  // 以同重刀客的实际气血核对开局短线和三招。既要击飞，也不能靠一次额外命中直接取胜。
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
    // 只升人物境界不该解锁段数。练到三层后，满劲由余波逐层增至集中伤害。
    for (const [lv, grade] of [[8, 1], [11, 1], [14, 1], [14, 2], [14, 3], [14, 4], [14, 5]]) for (const id of sweep) {
      ({ p, f } = setup([id], 1.65, 'fist', lv, grade));
      pulses.length = 0;
      g.cast(0);
      run(72);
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
      g.cast(0);
      run(34);
      g.press('KeyE');
      run(22);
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
