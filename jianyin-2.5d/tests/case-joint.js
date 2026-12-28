// 借实战的命中、碎冰、爆燃和回掌进入合招，保留挡伤、积寒和暗器的独立判定。
export function jointCases({ J, begin, full, steps }) {
  const { game: g, makeFoe, SCHOOL: { HEARTS }, SUMMIT: { JOINT } } = J(), bad = [];
  const check = (ok, why) => { if (!ok) bad.push(why); };
  let p, f, b, n = 0;
  const hit = (extra = {}) => g.hitFoe(f, { type: 'finger', dir: 0, mul: .5, poise: 5, kb: 0, ...extra });
  function cast(extra) {
    g.src = { id: 'jingang', n: ++n };
    g.flow.spend(g.src);
    hit(extra);
    g.src = null;
  }
  const run = frames => { for (let i = 0; i < frames; i++) { g.freeze = 0; steps(1); } };
  function setup(inner, far = 1.6) {
    const id = JOINT[inner].id, other = HEARTS[id].school;
    check(other !== inner, inner + ' 合招没有跨派');
    begin(full({ lv: 30, map: 'fort', inner,
      hearts: { art: { [inner]: 3, [other]: 2 }, own: { [id]: 1 }, on: { [inner]: [id] } } }));
    p = g.player;
    g.place(p, -28, 1);
    const mk = (x, z) => {
      const e = makeFoe('thug', x, z, 18, { maxHp: 1e5, hp: 1e5, poise: 1e5,
        poiseV: 1e5, block: 0, stun: 50, aggro: true, seen: 99, leashless: true });
      g.place(e, x, z);
      return e;
    };
    f = mk(p.x + far, p.z);
    b = mk(f.x + 2.85, f.z);
    g.foes = [f, b];
    g.flow.last = inner;
    g.flow.reset();
    g.initCombat();
    return g.save;
  }
  const seen = k => check(g.save.flags['joint_' + k] && g.flow.jointAt > g.time, JOINT[k].name + '没有起手');

  const s = setup('chunyang');
  s.lv = 29; cast(); s.lv = 30;
  s.hearts.art.chunyang = 2; cast(); s.hearts.art.chunyang = 3;
  s.hearts.art.yijin = 1; cast(); s.hearts.art.yijin = 2;
  s.hearts.on.chunyang = []; cast(); s.hearts.on.chunyang = ['kaishan'];
  f.dummy = true; cast(); f.dummy = false;
  g.arena = { learned: [], hearts: ['kaishan'] }; cast(); g.arena = null;
  check(!s.flags.joint_chunyang, '境界、火候、心诀不够或试招也能合招');
  g.initCombat();
  cast();
  seen('chunyang');
  const until = g.flow.jointAt;
  g.paused = true; const now = g.time; run(4);
  check(g.time === now && b.hp === b.maxHp, '暂停时地裂仍前进');
  g.paused = false;
  run(23);
  check(b.hp < b.maxHp, '日出层崖没有打中后排');
  cast();
  check(g.flow.jointAt === until, '冷却中重复触发合招');
  g.time = until + .01; cast();
  check(g.flow.jointAt > until, '冷却结束后不能再合招');

  setup('yijin');
  g.place(b, p.x - 2, p.z);
  g.flow.n = g.flow.max; cast(); run(7);
  seen('yijin');
  check(b.kx > 0 && b.mark?.k === 'off', '转石回澜没有卷回背后的敌人');

  setup('taijixin');
  g.flow.n = 1; cast(); run(14);
  seen('taijixin');
  const frost = g.zones.filter(z => z.id === 'frost');
  check(frost.some(z => z.z > f.z) && frost.some(z => z.z < f.z), '霜路没有沿两侧展开');

  setup('jiuyin');
  f.boss = 1;
  g.boss = f;
  g.applyEl(f, 'chill', { elx: 9 });
  const thaw = f.thawAt;
  cast({ poise: 44 }); run(2);
  seen('jiuyin');
  check(f.thawAt < thaw - J().SCHOOL.SCHOOLS.jiuyin.shatter.trim, '冰焰没有加快首领重新受寒');
  check(f.burn > 0 && f.slow > 0 && g.zones.some(z => z.id === 'iceflame'), '碎冰没有留下冰焰');

  setup('zixia', 6);
  hit();
  f.mark = { k: 'seal', life: 3, t: 3 };
  cast(); run(6);
  seen('zixia');
  check(b.kx < 0, '霞卷孤峰没有拉拢周围敌人');
  g.place(b, f.x + .6, f.z); b.kx = 0;
  const hp = b.hp;
  run(23);
  check(b.hp < hp && b.burn > 0, '霞卷孤峰拉拢后没有迸出火星');

  setup('beiming');
  hit(); run(20); hit(); run(20); hit();
  for (const [team, d] of [['e', 2], ['e', 6], ['p', 2]]) {
    g.shoot({ team, x: p.x, z: p.z + d, vx: 0, vz: 0, life: 1, probe: d });
  }
  run(12);
  seen('beiming');
  check(!g.shots.some(e => e.team === 'e' && e.probe === 2), '百川入海没有化开飞矢');
  check(g.shots.filter(e => e.probe).length === 2 && g.shots.filter(e => e.o?.echo).length === 2,
    '百川入海误伤远处或己方箭矢，或缺少分掌');
  return bad;
}

export function jointMenu({ J, begin, full }) {
  const { ui, SUMMIT: { JOINT } } = J(), bad = [];
  const check = (ok, why) => { if (!ok) bad.push(why); };
  const id = JOINT.beiming.id;
  begin(full({ lv: 30, map: 'fort', inner: 'beiming', flags: { joint_beiming: 1 },
    hearts: { art: { beiming: 3, chunyang: 2 }, own: { [id]: 1 }, on: { beiming: [id] } } }));
  ui.hearts(null, 'beiming');
  const joint = ui.win?.querySelector('[data-joint="beiming"]');
  joint?.click();
  check(ui.win?.querySelector('[data-verse="juqi"]')?.getAttribute('aria-pressed') === 'true',
    '从合招不能回查所需心诀');
  ui.close();
  return bad;
}
