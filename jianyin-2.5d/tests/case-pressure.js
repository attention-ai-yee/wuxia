// 逐次核对实扣气血。出手段数、飞刃数量和主角境界都不能替首领多叠攻势。
export function pressureTests({ J, full, begin, steps }) {
  const { game: g, ui, makeFoe, RULES: { PRESSURE: R } } = J(), bad = [];
  const check = (ok, message) => { if (!ok) bad.push(message); };
  const diff = ui.set.diff, random = Math.random;
  try {
    ui.set.diff = 1;
    begin(full({
      map: 'snow', main: 15, lv: 23, inner: 'chunyang', inners: { chunyang: 1 },
      armed: true, weapon: 'sand', weapons: { fist: 0, sand: 3 }, gear: { n: 0, bag: [], on: {} }, jades: [],
    }));
    const p = g.player, b = g.map.boss;
    g.place(p, b.x - 2, b.z);
    g.keys.clear();
    g.mouse.l = g.mouse.r = false;
    const make = kind => {
      const f = makeFoe(kind, p.x + 2, p.z, 23, { aggro: true, seen: 99, leashless: true });
      g.foes = [f];
      g.boss = f.boss ? f : null;
      f.hp = Math.floor(f.maxHp * (1 - R.loss - .01));
      return f;
    };
    const swing = f => (f.act = { m: f.moves[0], t: 0, wind: .5, ang: Math.PI, n: 0 });
    const hit = from => {
      const hp = p.hp;
      p.inv = p.hurt = p.kx = p.kz = 0;
      p.aim = 0;
      g.hurtPlayer(24, from, { shot: !!from.sender });
      return Math.round(hp - p.hp);
    };
    for (const [kind, mode] of [['thug', 1], ['ghost', 1], ['duniang', 2], ['master', 0]]) {
      ui.set.diff = mode;
      const f = make(kind);
      swing(f); hit(f);
      check(!f.pressure, kind + ' 在不适用的战斗里得势');
    }
    ui.set.diff = 1;
    const f = make('master');
    f.hp = Math.ceil(f.maxHp * (1 - R.loss + .01));
    swing(f); const normal = hit(f);
    check(!f.pressure, '尚未削去三成气血便得势');
    f.hp = Math.floor(f.maxHp * (1 - R.loss - .01));
    f.act = null;
    f.rest = 15;
    steps(1);
    const waiting = g.hitFoe(f, { type: 'dot', mul: .1 });
    check(waiting > 0 && f.pressUntil > g.time && !f.pressure, '提示反扑时已经减伤或结算异常');
    swing(f);
    p.shield = 100;
    check(!hit(f) && !f.pressure, '护盾全挡仍得势');
    p.shield = 0;
    check(hit(f) === normal && hit(f) === normal && f.pressure === 1, '同一轮追斩重复叠加或给自己增伤');
    const volley = swing(f);
    swing(f);
    const shot = { sender: f, attack: volley, x: p.x + 1, z: p.z, vx: -1 };
    const first = hit(shot);
    check(Math.abs(first - normal * (1 + R.power.master)) <= 1 && first > normal && hit({ ...shot }) === normal && f.pressure === 2, '同招飞刃重复增伤或重复叠层');
    check(hit(f) > first && hit(f) === normal && f.pressure === 3, '新招没有继承攻势，或余段也吃到加成');
    swing(f); hit(f);
    check(f.pressure === 3, '攻势超过三层');
    Math.random = () => .5;
    // 楼主自带护甲。穿甲只排除原有护甲，保留攻势减伤，比较同一击。
    const attack = () => g.hitFoe(f, { type: 'dot', mul: 1, pierce: true });
    p.hp = g.stats.maxHp * .6;
    const before = p.hp, reduced = attack();
    check(g.stats.leech > 0 && p.hp === before, '满势仍能吸血');
    f.stagger = 1;
    const exposed = attack();
    f.stagger = 0;
    p.guard = true; p.qi = g.stats.maxQi;
    const blocked = hit(f);
    p.guard = false;
    check(blocked < normal && !f.pressure, '格挡没破势');
    const hp = p.hp, direct = attack();
    check(Math.abs(direct * (1 - R.max * R.guard) - reduced) <= 1 && p.hp > hp && Math.abs(exposed / 1.35 - direct) < 2, '破绽没有绕过减伤，或破势后伤害、吸血没有恢复');
    swing(f); hit(f);
    check(!f.pressure, '破势后没有重新计算两次防守之间的气血差');

    const prime = () => {
      const q = make('xie');
      swing(q); hit(q);
      check(q.pressure === 1, '谢孤鸿未得势');
      return q;
    };
    const parry = prime();
    swing(parry);
    p.parry = .1;
    check(!hit(parry) && !parry.pressure, '弹反没破势');
    p.parry = 0;
    const roll = prime();
    swing(roll);
    p.inv = p.dashT = .15;
    const hp0 = p.hp;
    g.hurtPlayer(24, roll);
    p.inv = p.dashT = 0;
    check(p.hp === hp0 && !roll.pressure, '闪避命中判定没破势');
    const broken = prime();
    p.qi = 0; p.guard = true;
    swing(broken); hit(broken);
    check(!p.guard && broken.pressure === 2, '内力不足被破防也清了攻势');
    const switched = prime();
    ui.set.diff = 0;
    switched.act = null;
    switched.rest = 20;
    steps(1);
    ui.set.diff = 1;
    check(!switched.pressure && switched.calmHp === switched.hp, '切回侠客沿用了闲游前的攻势');
    const timed = prime();
    timed.act = null;
    timed.rest = 20;
    g.paused = true;
    const now = g.time;
    steps(3);
    g.paused = false;
    check(g.time === now && timed.pressure === 1, '暂停时攻势计时仍推进');
    g.time += R.seconds + .1;
    steps(1);
    check(!timed.pressure, '拉开距离八息未消势');

    const last = make('thug');
    last.hp = 1;
    const prev = p.hp;
    check(g.hitFoe(last, { mul: 5, type: 'dot', leech: .04 }) === 1 &&
      Math.abs(p.hp - prev - g.stats.leech - .04) < .001, '致命一击按溢出伤害吸血');

    // 同样一击在两段反扑中分别核对，两位首领都不许给余段重复加伤。
    for (const kind of ['xie', 'master']) {
      const boss = make(kind);
      // 两人护体不同。在同一人身上先测零攻势，再核对三层追击的比例。
      const baseline = g.hitFoe(boss, { type:'dot', mul:1, pierce:true });
      p.hp = g.stats.maxHp;
      swing(boss); hit(boss);
      swing(boss);
      const first = hit(boss);
      boss.hp = Math.floor(boss.maxHp * (1 - R.pursuit.loss));
      swing(boss);
      const next = hit(boss);
      check(Math.abs(first - normal * (1 + R.power[kind])) <= 1 &&
        Math.abs(next - normal * (1 + 2 * R.pursuit.power[kind])) <= 1 &&
        hit(boss) === normal && boss.pressure === 3, kind + ' 反扑转追击时增伤或层数不符');
      const guarded = g.hitFoe(boss, { type: 'dot', mul: 1, pierce: true });
      check(baseline>0 && Math.abs(guarded - baseline * (1 - R.max * R.pursuit.guard)) <= 1, kind + ' 追击减伤取值不符');
    }
    // 开碑仍有原来的威力。只有追击中刚站稳的首领保留站稳削韧保护。
    const opening = (chasing, steady) => {
      const boss = make('master');
      boss.hp = Math.floor(boss.maxHp * (chasing ? .35 : .65));
      swing(boss); hit(boss);
      boss.steady = steady;
      g.src = { open: true };
      const loss = g.hitFoe(boss, { type: 'fist', mul: .1, poise: 10, el: null });
      g.src = null;
      return [boss.poise - boss.poiseV, loss];
    };
    const free = opening(true, 0), firm = opening(true, 1), plain = opening(false, 1);
    check(free[0] > 0 && Math.abs(firm[0] - free[0] * J().RULES.PACE.boss.firm) < .001 &&
      free[0] === plain[0] && free[1] === firm[1], '开碑与站稳保护的取值不符');

    const prepare = () => Object.assign(p, { hp: g.stats.maxHp / 2, hurt: 0, act: null, pillCd: 0 });
    const chase = make('master');
    chase.hp = Math.floor(chase.maxHp * (1 - R.pursuit.loss));
    swing(chase); hit(chase);
    const strike = extra => g.hitFoe(chase, { type: 'fist', mul: .1, el: null, ...extra });
    prepare();
    g.src = { id: 'luohan', n: 1 };
    const from = g.texts.length;
    strike(); strike();
    check(Number.isFinite(chase.gy) && g.texts.slice(from).some(q => Number.isFinite(q.y)), '首帧命中没有可用的飘字位置');
    g.src = null;
    check(g.drink(), '同一招的两段被算成连续抢攻');
    prepare();
    strike();
    const pills = g.save.pill;
    check(g.canAct() && !g.drink() && g.save.pill === pills && !p.pillCd, '追击中贴身连打可以抢药，或拦下时扣了药');
    chase.stagger = .5;
    check(g.drink(), '打出破绽也不能疗伤');
    chase.stagger = 0;
    prepare();
    p.qi = 1;
    g.save.meds.breath = 1;
    g.save.secondary = 'breath';
    check(g.second() && p.qi > 1 && !g.save.meds.breath, '追击误拦回气散');
    prepare();
    g.time += R.pursuit.rest;
    strike({ type: 'dot' }); strike({ echo: true }); strike({ payoff: true });
    check(g.drink() && g.save.pill === pills - 2, '停手后仍不能疗伤，或持续伤害和余波重置了等待');
    prepare();
    strike(); strike();
    const x = p.x;
    p.x = chase.x - R.pursuit.reach;
    check(g.drink(), '退到追击距离以外仍不能疗伤');
    prepare();
    g.time += R.pursuit.rest;
    strike(); strike();
    p.x = x;
    check(g.drink(), '远处命中后靠近也被拦药');
    prepare();
    strike(); strike();
    p.guard = true; p.qi = g.stats.maxQi;
    swing(chase); hit(chase);
    p.guard = false; prepare();
    check(!chase.pressure && g.drink(), '挡住破势后不能立刻疗伤');

    // 等到实际出伤，顺着冲锋退可能在免伤结束后被追上。挥刀则要算上出手后的判定延时。
    for (const [t, distance, lead, key, layers, hurt] of [
      ['slam', 7, .1, 'KeyA', 1, false], ['slam', 2.8, .3, 'KeyD', 2, true], ['slam', 2.8, .1, 'KeyS', 0, false],
      ['charge', 3, .11, 'KeyA', 2, true], ['charge', 3, .05, 'KeyW', 0, false],
      ['charge', 11.8, .12, 'KeyW', 1, false], ['combo', 2.8, .16, 'KeyA', 0, false],
      ['rain', 3, .1, 'KeyW', 0, false], ['palm', 6, .05, 'KeyW', 1, false],
    ]) {
      begin(full({ map: 'fort', main: 9, lv: 11, inner: 'chunyang' }));
      const hero = g.player, at = g.map.boss;
      const boss = makeFoe(t === 'palm' ? 'luohan' : 'chief', at.x, at.z, 11, { aggro: true, seen: 99, leashless: true });
      g.foes = [boss]; g.boss = boss;
      g.place(hero, at.x - distance, at.z);
      boss.pressure = 1; boss.pressUntil = g.time + R.seconds;
      const m = [...boss.moves, ...boss.rage].find(x => x.t === t);
      const a = boss.act = { m, t: m.wind - lead, wind: m.wind, ang: Math.PI, n: 0, super: 1 };
      if (t === 'rain') {
        a.pts = [{ x: hero.x, y: hero.gy, z: hero.z, d: 0 }];
        a.t += .85;
      }
      const before = hero.hp;
      g.keys.add(key); g.dash(); g.keys.clear();
      steps(1);
      check(boss.pressure === 1, t + ' 尚未命中就被空闪破势');
      steps(t === 'charge' ? 32 : 24);
      check(boss.pressure === layers && (hero.hp < before) === hurt, t + ' 闪避结算错误 ' + key + '，剩余攻势 ' + boss.pressure);
    }
    // 飞刃由发出它的招式结算。即使首领已换招，也要等飞刃穿过原位。
    const hero = g.player, boss = g.boss;
    g.shots = [];
    const volley2 = swing(boss);
    swing(boss);
    Object.assign(hero, { dashT: .1, inv: .1, dashFrom: { x: hero.x, z: hero.z + 2 } });
    g.shoot({ team: 'e', sender: boss, attack: volley2, x: hero.x + .3, z: hero.z + 2, vx: -12, vz: 0, dmg: 30 });
    g.stepCombat(1 / 60);
    check(boss.pressure === 1 && !volley2.checked, '飞刃未越过就误破势');
    g.stepCombat(1 / 60);
    check(!boss.pressure && volley2.checked && !boss.act.checked, '飞刃越过后没有按原招式破势');
  } finally {
    g.paused = false;
    Math.random = random;
    ui.set.diff = diff;
  }
  return bad;
}
