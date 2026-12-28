// 同一个角色、同一套内功。对照组仅撤下这一对共鸣，保留内功本身的加成。
export function resonance({ J, begin, full }) {
  const { game: g, view, makeFoe, RESO, INNER, SKILLS, COMBOS } = J();
  const bad = [], keys = Object.keys(RESO);
  const expect = (ok, text) => { if (!ok) bad.push(text); };
  expect(keys.length === 40, '共鸣数量不符');
  // 基础武学不挑内功，靠破绽搭配；其余每门至少两种共鸣
  for (const id in SKILLS) expect(keys.filter(k => k.endsWith('+' + id)).length >= 2 || (COMBOS.roleOf(id) && !keys.some(k => k.endsWith('+' + id))), id + ' 既没有两种共鸣，也没有破绽搭配');
  for (const id in INNER) expect(keys.filter(k => k.startsWith(id + '+')).length >= 4, id + ' 不足四种');
  const fresh = new Set(['jiuyin+luohan','chunyang+luohan','chunyang+jinzhong','beiming+xianglong',
    'zixia+lianzhu','zixia+chuanyun','yijin+chuanyun','jiuyin+lianzhu',
    'taijixin+podao','zixia+huayu','yijin+yiyang','taijixin+xuefeng','jiuyin+lingbo']);
  const random = Math.random, hit = g.hitFoe, shoot = g.shoot;
  begin(full({ map: 'fort' }));
  const p = g.player;
  function cast(key, enabled, grade = 5) {
    const [inner, id] = key.split('+'), original = RESO[key];
    const pos = SKILLS[id].type === 'bow' ? 5 : id === 'podao' ? 5 : id === 'lingbo' ? .8 : 1.55;
    const start = { x: -28, z: 1 };
    const target = (dx, dz = 0) => makeFoe('thug', start.x + dx, start.z + dz, 1,
      { hp: 1e6, maxHp: 1e6, poiseV: 1e6, poise: 1e6, stun: 10, block: 0 });
    const f = target(pos), second = target(6), flank = target(4, 2.4);
    g.foes = [f];
    if (id === 'yiyang') g.foes.push(second);
    if (key === 'zixia+lianzhu') { flank.x = f.x + .1; flank.z = f.z + .97; g.foes.push(flank); }
    if (id === 'xianglong') g.foes.push(flank);
    g.initCombat();
    g.buffs = {}; g.flow.reset(); g.want = null; p.chain = null;
    // 每次已换了木桩，不能回头追打上一次的目标。
    p.comboFoe = null;
    if (id === 'luohan') g.save.skills[id] = grade;
    g.save.slots[0] = id;
    g.save.inner = inner;
    g.save.armed = false; g.save.weapon = 'iron';
    g.calc();
    Object.assign(p, start, { act: null, leap: null, dashT: 0, hurt: 0, kx: 0, kz: 0, air: 0, aim: 0, shield: 0,
      qi: 63, hp: 50, inv: 15, cds: {}, combo: 0, combatT: 8, gy: view.ground(start.x, start.z) });
    g.aimAt = { x: start.x + 4, z: start.z };
    const o = { hits: [], count: 0, burn: 0, ice: 0, field: false, frozen: false, pulled: false, slow: false };
    g.hitFoe = function (enemy, args) {
      const n = hit.call(this, enemy, args);
      if (enemy === f && n && args.type !== 'dot') {
        o.hits.push(n);
        o.ice = Math.max(o.ice, enemy.chill || 0);
        o.burn = Math.max(o.burn, enemy.burnD || 0);
      }
      return n;
    };
    g.shoot = function (s) { if (s.team === 'p') o.count++; shoot.call(this, s); };
    if (['taiji','xuefeng'].includes(id)) {
      g.shoot({ team:'e', x:p.x+2, z:p.z+1, vx:0, vz:0, life:3, dmg:1, ghost:true, color:[1,.4,.2] });
      o.arrow = g.shots[0];
    }
    if (!enabled) delete RESO[key];
    try {
      // 狮子吼要吼在起手上才有回报
      if (id === 'shihou') f.stun = 0, f.act = { m: { t: 'slash', wind: 9, act: .2, rec: .2, dmg: 1 }, t: .1, wind: 9, dir: Math.PI };
      g.cast(0);
      if (id === 'douzhuan') { p.inv = 0; g.hurtPlayer(10, f, { act: { m: { t: 'slash' } } }); p.inv = 15; }
      o.shield = p.shield;
      o.duration = p.act?.dur;
      o.radius = g.zones[0]?.R;
      if (id === 'yiyang') f.stun = second.stun = .17;
      for (let i=0; i<({ jinzhong:501, huayu:360, lingbo:307, huagu:220, xuefeng:180, taiji:370 }[id] || 152); i++) {
        // 固定木桩，排除击退改变命中次数的干扰。单独观察牵引方向。
        if (id !== 'dugu') {
          f.x = id === 'luohan' ? p.x + pos : start.x + pos; f.z = start.z;
          if (id === 'podao') f.x += 2;
          if (id === 'xuefeng') f.z += 1;
          f.kx = f.kz = 0; f.vy = undefined;
        }
        const old = f.x;
        if (id === 'yiyang' && i === 11) { o.stun = f.stun; o.back = second.stun; }
        if (id === 'lingbo' && i === 19) p.z += 2;
        if (id === 'lingbo' && i === 27) o.slow = f.slow > 0;
        const a = view.project(id === 'luohan' ? p.x + 4 : start.x + 4, p.gy + .6, start.z);
        g.mouse.x = a.x; g.mouse.y = a.y;
        g.freeze = 0; g.update(1/60);
        if (!o.frozen && f.frozen > 0) o.freezeAt = i;
        o.frozen ||= f.frozen > 0;
        o.trail ||= g.zones.some(q => q.id === 'ash');
        o.spread ||= flank.burn > 0;
        o.sunder ||= f.sunder > 0;
        o.field ||= g.zones.some(q => !q.follow && q.every === .5);
        o.pulled ||= f.x < old - .001;
        if (i === 18) o.firstQi = p.qi;
        if (i === 58) { o.earlyQi = p.qi; o.earlyHp = p.hp; o.shattered = o.frozen && !f.frozen; }
      }
      o.damage = g.foes.reduce((total, q) => total + q.maxHp - q.hp, 0);
      o.hp=p.hp; o.qi=p.qi; o.flank=flank.z;
      return o;
    } finally { RESO[key] = original; g.hitFoe=hit; g.shoot=shoot; }
  }
  const checks = {
    'zixia+lianzhu': (a,b) => a.spread && !b.spread,
    'zixia+chuanyun': (a,b) => a.trail && !b.trail,
    'jiuyin+lianzhu': (a,b) => a.frozen && !b.frozen,
    'yijin+chuanyun': (a,b) => a.sunder && !b.sunder,
    'yijin+jingang': (a,b) => a.hits.length>b.hits.length,
    'yijin+luohan': a => a.hits.length===9,
    'yijin+jinzhong': (a,b) => a.shield>b.shield,
    'yijin+xianglong': a => a.count===3,
    'zixia+dugu': a => a.field,
    'zixia+podao': a => a.field,
    'zixia+jingang': (a,b) => a.burn>b.burn && a.field,
    'jiuyin+huayu': a => a.count===20 && a.ice>=2,
    'jiuyin+liumai': a => a.ice>=2,
    'jiuyin+taiji': (a,b) => a.frozen && a.freezeAt<b.freezeAt,
    'taijixin+taiji': (a,b) => a.radius>b.radius && a.arrow.team==='p',
    'taijixin+dugu': a => a.hits.length===8,
    'chunyang+taiji': (a,b) => a.earlyQi>b.earlyQi,
    'chunyang+yiyang': (a,b) => a.earlyHp>b.earlyHp && a.stun>b.stun,
    'beiming+liumai': a => a.count===12,
    'beiming+xuefeng': (a,b) => a.duration>b.duration && a.earlyHp>b.earlyHp,
    'beiming+lingbo': (a,b) => a.firstQi>b.firstQi && a.hp>b.hp,
    'jiuyin+luohan': (a,b) => a.hits.length===6 && a.shattered && a.hits[5]>=b.hits[5]*1.95,
    'chunyang+luohan': (a,b) => a.hits.length===6 && a.firstQi>b.firstQi && a.earlyQi-b.earlyQi>a.firstQi-b.firstQi,
    'chunyang+jinzhong': (a,b) => a.shield===b.shield && a.earlyHp>b.earlyHp && a.hp>a.earlyHp,
    'beiming+xianglong': (a,b) => a.count===1 && a.earlyQi>b.earlyQi && a.flank<b.flank,
    'taijixin+podao': a => a.pulled && a.hits.length===2 && !a.field,
    'zixia+huayu': a => a.count===12 && a.burn>0 && a.field && !a.ice,
    'yijin+yiyang': (a,b) => a.back>1 && b.back<.3 && a.earlyHp===b.earlyHp,
    'taijixin+xuefeng': (a,b) => a.arrow.dead && a.pulled && a.duration===b.duration,
    'taijixin+douzhuan': (a,b) => a.duration>b.duration && a.damage>b.damage*1.3,
    'beiming+douzhuan': (a,b) => a.earlyQi>b.earlyQi,
    'yijin+qishang': (a,b) => a.earlyHp>b.earlyHp && a.damage===b.damage,
    'beiming+qishang': (a,b) => a.earlyHp>b.earlyHp && a.damage===b.damage,
    'zixia+jili': (a,b) => a.burn>b.burn,
    'jiuyin+jili': (a,b) => a.ice>=3 && a.ice>b.ice,
    'chunyang+shihou': (a,b) => a.earlyQi>b.earlyQi,
    'yijin+shihou': (a,b) => a.sunder && !b.sunder,
    'jiuyin+huagu': (a,b) => a.ice>b.ice,
    'chunyang+huagu': (a,b) => a.hp>b.hp,
    'jiuyin+lingbo': (a,b) => a.slow && a.ice>=2 && a.earlyQi===b.earlyQi,
  };
  try {
    Math.random = () => .55;
    // 入门时易筋只重末拳，九阴仍能积寒，纯阳仍能回气。圆满层沿用下方完整共鸣检查。
    for (const grade of [1, 2, 3, 4]) {
      const n = [3, 4, 6, 6][grade - 1];
      const monk = cast('yijin+luohan', true, grade), plain = cast('yijin+luohan', false, grade);
      expect(plain.hits.length === n && monk.hits.length === [3, 4, 7, 8][grade - 1] &&
        monk.hits.at(-1) > plain.hits.at(-1), grade + ' 层十八罗汉段数或重手不对');
      const ice = cast('jiuyin+luohan', true, grade);
      expect(ice.hits.length === n && ice.ice >= 6 && ice.shattered === (grade >= 3), grade + ' 层积寒或碎冰异常');
      const warm = cast('chunyang+luohan', true, grade), cold = cast('chunyang+luohan', false, grade);
      expect(warm.hits.length === n && warm.earlyQi > cold.earlyQi, grade + ' 层童子功没有回气');
    }
    for (const k of keys) {
      const b=cast(k,false), a=cast(k,true);
      const show = o => JSON.stringify({ ...o, arrow:o.arrow?.team });
      if (!checks[k]?.(a,b)) bad.push(k+' 效果未生效 '+show(a)+' 对照 '+show(b));
      if (fresh.has(k)) expect(b.damage>0 && a.damage>=b.damage && a.damage<=b.damage*2,
        k+' 伤害 '+a.damage+'，无共鸣 '+b.damage);
    }
  } finally { Math.random = random; }
  return bad;
}
