// 从真正的新行迹开始，镖师只传一招。保留敌人的气血、护甲、架势和会心判定。
export async function starters({ J, begin, steps, until }) {
  const { game: g, ui, view, makeFoe, STORY } = J();
  const bad = [], check = (ok, why) => { if (!ok) bad.push(why); };
  const random = Math.random, hit = g.hitFoe, { diff, autoAim } = ui.set;
  const sweep = 'saotang', ram = 'tieshan', fist = 'luohan';
  const pair = [sweep, ram], chain = [...pair, fist];
  const single = [['thug', 1, 1.65, 0]];
  const pack = [['thug', 1, 1.18, 0], ['thug', 1, 1.92, .52], ['archer', 2, 1.94, -.52], ['blade', 2, 2.72, 0]];
  try {
    Math.random = () => .5;
    ui.set.diff = 1;
    ui.set.autoAim = true;
    ui.begin({}, 3);
    if (!await until(() => g.player && !ui.title)) return ['未能开始新的旅程'];
    g.enter('grove');
    check(!STORY.SCENES.grove_guard.run, '听竹林过场不应白送铁山靠');
    g.learn('tieshan');
    ui.close();
    const fresh = structuredClone(g.save);
    check(fresh.lv === 1 && fresh.sp === 1 && chain.every(k => fresh.skills[k] === 1), '新档武学层数不符');
    let hits;
    g.hitFoe = function (foe, o) {
      const broken = foe.stagger > 0, id = this.src?.id;
      const damage = hit.call(this, foe, o);
      if (damage) hits.push({ id, foe, damage, broken, echo: o.echo, payoff: o.payoff });
      return damage;
    };
    function tryArts(ids, { foes = single, stock = false, active = false, grades = {}, short = false } = {}) {
      const start = structuredClone(fresh);
      if (Object.keys(grades).length) {
        start.lv=18; start.silver=12000;
        start.herb={gancao:20,sanqi:20,xuduan:20}; start.herbs=60; start.ore.niupi=20;
      }
      if (!stock) start.gear = { n: 0, bag: [], on: {} };
      if (short) start.slots[start.slots.indexOf(fist)] = null;
      begin(start);
      g.sites = [];
      for (const [id, rank] of Object.entries(grades)) {
        start.sp = rank * (rank - 1) / 2;
        for (let i = 1; i < rank; i++) check(g.upgrade('skill', id), id + ' 升层失败');
        check(start.sp === 0 && start.skills[id] === rank, id + ' 修为或层数不对');
      }
      const p = g.player;
      if (!stock) p.qi = 48;
      g.place(p, -12, 4);
      view.look(p.x, p.gy, p.z - 1.6, 0, true);
      const targets = foes.map(([kind, lv, x, z]) => {
        const f = makeFoe(kind, p.x + x, p.z + z, Math.max(lv, start.lv), { aggro: true, seen: 99, leashless: true });
        if (!active) f.stun = 8;
        g.place(f, f.x, f.z);
        return f;
      });
      g.foes = [...targets];
      hits = [];
      const label = ids.map(id => J().SKILLS[id].name).join('、');
      ids.forEach((id, i) => {
        g.press(i ? 'KeyE' : 'Digit' + (start.slots.indexOf(id) + 1));
        steps(i === ids.length - 1 ? 106 : id === sweep ? 34 : 26);
        check(p.cds[id] > 0, label + ' 没有使出 ' + id);
      });
      return targets.map(foe => {
        const events = hits.filter(h => h.foe === foe);
        const damage = foe.maxHp - foe.hp;
        check(events.reduce((n, h) => n + h.damage, 0) === damage, label + ' 还有未计入的伤害');
        return { events, damage, foe };
      });
    }

    // 持续按住普攻。从实际气血读末击，防止浮字把溢出的伤害也算进去。
    for (const [weapon, lv, expected] of [['iron', 2, [15, 15, 17, 30]], ['wild', 4, [26, 26, 48]]]) {
      const start = structuredClone(fresh);
      start.weapons[weapon] = 0;
      Object.assign(start, { lv, weapon, armed: true });
      begin(start);
      const p = g.player;
      g.place(p, -12, 4);
      const f = makeFoe('thug', p.x + 1.55, p.z, 1, { stun: 10 });
      g.foes = [f];
      g.sites = [];
      hits = [];
      g.mouse.l = true;
      let last;
      try {
        for (let i = 0; i < 450 && !f.dead; i++) {
          last = f.hp;
          steps(1);
        }
      } finally { g.mouse.l = false; }
      const numbers = g.texts.filter(t => typeof t.s === 'number');
      check(hits.slice(0, expected.length).map(h => h.damage).join() === expected.join(), weapon + ' 前期普攻倍率不对');
      check(f.dead && hits.length > expected.length && numbers.at(-1)?.s === last, weapon + ' 末击气血和浮字不符');
    }

    // 逐段检查，既防补伤混入，也防一段的招式因少算一段而打空。
    for (const [ids, amounts] of [
      [[sweep], [5]], [[ram], [10]], [[fist], [4, 4, 10]], [pair, [5, 11]], [chain, [5, 11, 6, 6, 15]],
    ]) {
      const [{ events, foe }] = tryArts(ids);
      const actual = events.map(h => h.damage);
      check(foe.maxHp === 221 && actual.join() === amounts.join(), ids.join('、') + ' 实伤 ' + actual);
      if (ids === chain) check(events.slice(2).every(h => h.broken), '三拳未接上破势');
    }
    for (const stock of [false, true]) for (const ids of [pair, [fist], chain]) {
      const group = tryArts(ids, { foes: pack, stock });
      for (const { events, foe, damage } of group) {
        const cap = ids === pair ? 2 : ids.length === 1 ? 3 : 5;
        check(ids.every(id => events.some(h => h.id === id)) && events.length <= cap && !events.some(h => h.echo || h.payoff),
          foe.name + ' 初学时漏打或重复结算 ' + events.length + ' 段');
        check(damage < foe.maxHp / 2 && !foe.dead, foe.name + ' 初学时掉血过多 ' + damage);
      }
    }
    for (const [kind, lv] of Object.entries({ thug: 1, archer: 2, blade: 2, brute: 3, assassin: 3 })) {
      for (const ids of [pair, [fist]]) {
        const [{ damage, foe }] = tryArts(ids, { foes: [[kind, lv, 1.65, 0]], active: true });
        check(damage > 0 && !foe.dead && damage < foe.maxHp / 2, kind + ' 实战掉血不对 ' + damage);
      }
    }

    for (const ids of [pair, [fist]]) {
      const crowd = tryArts(ids, { foes: pack, active: true });
      check(crowd.filter(q => q.damage > 0).length >= 2 && crowd.every(q => !q.foe.dead), '敌群交手时漏打或秒杀');
    }

    begin(structuredClone({ ...fresh, lv: 2, sp: 3 }));
    check(g.upgrade('skill', fist) && !g.upgrade('skill', fist) && g.save.sp === 2,
      '二重时提前拿到六拳，或境界不足仍扣修为');

    // 只练一门，检查其他两门没有跟着长段数。满劲、撞伤和收尾各自只能结算一次。
    const prior = {};
    for (const rank of [1, 2, 3, 4, 5]) {
      for (const id of chain) {
        const [{ events, damage }] = tryArts([id], { grades: { [id]: rank } });
        const count = id === fist ? [3, 4, 6, 6, 6][rank - 1] : id === sweep && rank === 5 ? 2 : 1;
        check(events.length === count && damage > (prior[id] || 0), id + rank + ' 层 ' + events.length + ' 段，实伤 ' + damage);
        prior[id] = damage;
      }
      const group = tryArts(pair, { foes: pack, grades: { [ram]: rank } });
      check(group.every(q => q.foe.mark?.path?.[0] === fist && q.foe.mark.follow),
        rank + ' 层铁山靠的撞伤打断了接拳');
      const counts = group.map(q => q.events.filter(h => h.id === ram && h.echo).length);
      check(Math.max(...counts) === (rank >= 3 ? 1 : 0), rank + ' 层铁山靠撞伤次数 ' + counts);
      const [{ events }] = tryArts(pair, { short: true, stock: true, grades: { [ram]: rank } });
      const n = rank >= 3 ? 1 : 0;
      check(events.filter(h => h.payoff).length === n && events.filter(h => h.echo).length === n &&
        events.filter(h => h.id === sweep).length === 1, rank + ' 层靠山崩补伤不对');
    }
    const [{ events }] = tryArts(chain, { stock: true, grades: { [sweep]: 5 } });
    check(events.map(h => h.id).join() === [sweep, sweep, sweep, ram, fist, fist, fist].join() &&
      events.filter(h => h.echo).length === 2 && !events.some(h => h.payoff), '练满扫堂腿带出了未练的拳靠补伤');
  } finally {
    Math.random = random;
    g.hitFoe = hit;
    Object.assign(ui.set, { diff, autoAim });
  }
  return bad;
}
