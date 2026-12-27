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
  } finally {
    g.paused = false;
    Math.random = random;
    ui.set.diff = diff;
  }
  return bad;
}
