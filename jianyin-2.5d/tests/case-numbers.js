// 用正式结算扣血。固定攻击力和伤害浮动，分别断言护甲、会心、破势和过量伤害。
export function numbers({ J, begin, full, steps }) {
  const { game: g, ui, makeFoe, SKILLS, angDiff } = J(), bad = [];
  const check = (ok, why) => { if (!ok) bad.push(why); };
  const random = Math.random;
  try {
    Math.random = () => .5;
    ui.set.diff = 1;
    begin(full({ map: 'grove', main: 3, inner: 'chunyang', armed: false, slots: ['luohan'] }));
    const p = g.player;
    Object.assign(g.stats, { atk: 100, dmg: 1, crit: 0 });
    for (const [label, state, hit, want] of [
      ['平击', {}, {}, 100],
      ['护甲', { armor: 1 }, {}, 72],
      ['破甲', { armor: 1, sunder: 1 }, {}, 100],
      ['穿透', { armor: 1 }, { pierce: true }, 100],
      ['会心', {}, { crit: 1 }, 170],
      ['破势', { armor: 1, stagger: 1 }, {}, 135],
      ['冻结', { frozen: 1 }, {}, 125],
      ['致命', { hp: 7 }, { crit: 1 }, 7],
    ]) {
      const f = makeFoe('thug', p.x + 1, p.z, 1, { hp: 1000, maxHp: 1000, block: 0, ...state });
      g.foes = [f];
      const hp = f.hp;
      const loss = g.hitFoe(f, { type: 'fist', mul: 1, poise: 0, kb: 0, ...hit });
      check(loss === want && hp - f.hp === want, label + ' 应扣 ' + want + '，实扣 ' + (hp - f.hp));
    }

    begin(full({ map: 'grove', main: 3, inner: 'chunyang', armed: false, slots: ['luohan'] }));
    g.foes = [];
    const hero = g.player;
    g.cast(0);
    const cd = SKILLS.luohan.cd * g.stats.cdr;
    check(hero.cds.luohan === cd, '武学冷却没有采用当前属性');
    g.paused = true;
    steps(10);
    check(hero.cds.luohan === cd, '暂停仍消耗冷却');
    g.paused = false;
    steps(15);
    check(Math.abs(hero.cds.luohan - (cd - .25)) < 1e-8, '冷却没有按战斗时间走');

    // 从背后穿过目标时，同一方向相差最后几位小数不能让连斩换边。
    for (const sign of [-1, 1]) {
      for (const offset of [-1e-13, 0, 1e-13]) {
        check(angDiff(sign * Math.PI + offset, 0) === Math.PI, '正后方转向不稳定');
      }
      check(Math.sign(angDiff(sign * (Math.PI - .001), 0)) === sign, '斜后方没有走短边');
    }
  } finally { Math.random = random; }
  return bad;
}

// 同一段输入在源码和成品各走一次。只抽查一次起手、一次受击与冷却，长局不进浏览器。
export function trace({ J, begin, full, steps }) {
  const { game: g, makeFoe, view } = J();
  const random = Math.random, samples = [];
  let state = 7, draws = 0;
  Math.random = () => {
    draws++;
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  try {
    begin(full({ map: 'fort', main: 12, armed: false, inner: 'chunyang', slots: ['luohan'] }));
    const p = g.player;
    g.place(p, -28, 1);
    const f = makeFoe('thug', p.x + 1.5, p.z, 3, { hp: 1000, maxHp: 1000, aggro: true, seen: 99, leashless: true });
    g.foes = [f];
    g.keys.clear();
    g.mouse.l = g.mouse.r = false;
    view.look(p.x, p.gy, p.z - 1.6, 0, true);
    const q = view.project(f.x, .6, f.z);
    g.mouse.x = q.x; g.mouse.y = q.y;
    steps(1);
    g.cast(0);
    for (const n of [1, 15, 30, 30]) {
      steps(n);
      samples.push([draws, p.x, p.z, p.face, p.hp, p.qi, p.cds.luohan, f.x, f.z, f.hp, f.hurt || 0]
        .map(v => +v.toFixed(5)));
    }
    if (!(f.hp < f.maxHp && p.cds.luohan > 0)) throw new Error('对照场景未命中或未开始冷却');
    return samples;
  } finally { Math.random = random; }
}
