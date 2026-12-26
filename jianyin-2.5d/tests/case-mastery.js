// 火候走战斗实际回调。每派从没入门起，不能直接写进度越关。
export function lessonTests({ J, setup, run, check }) {
  const { game: g } = J();
  let p, a, b, c, F, serial = 100;
  const start = school => {
    [p, a, b, F] = setup(school, [], 1);
    c = { ...b, x: b.x + .6, z: b.z - .5 };
    g.foes.push(c);
  };
  const cast = (id = 'jingang') => {
    g.src = { id, n: ++serial };
    F.spend(g.src);
  };
  const hit = (extra = {}) => {
    g.hitFoe(a, { type: 'finger', dir: 0, mul: .5, poise: 5, kb: 0, ...extra });
    g.src = null;
  };
  const seal = () => { a.mark = { k: 'seal', life: 3, t: 3 }; };
  const step = n => check((g.save.hearts.art[p.inner] || 0) === n, p.inner + ' 的第 ' + n + ' 关进度不对，实际 ' +
    (g.save.hearts.art[p.inner] || 0));
  start('chunyang');
  const fullSun = () => { p.qi = g.stats.maxQi; cast(); hit(); };
  p.qi = 5;
  cast(); hit(); step(0);
  a.dummy = true; fullSun(); step(0);
  a.dummy = false; fullSun(); step(1);
  fullSun(); step(1);
  hit({ normal: 3, swing: {} });
  fullSun(); step(2);
  seal(); fullSun(); step(3);

  start('yijin');
  const stone = () => {
    F.gain(); F.gain(); F.gain();
    cast(); hit();
  };
  stone(); step(1);
  a.poiseV = 1;
  stone(); step(2);
  g.hurtPlayer(37, a);
  a.poiseV = 1; a.stagger = 0;
  stone(); step(3);

  start('taijixin');
  const lend = () => { F.parry(a, 12); cast(); hit(); };
  lend(); step(1);
  lend(); lend(); g.hurtPlayer(15, a);
  lend(); step(1);
  lend(); lend(); step(2);
  seal(); lend(); step(3);

  start('jiuyin');
  const ice = () => {
    a.thawAt = 0;
    g.applyEl(a, 'chill', { elx: 9 });
    cast(); hit({ poise: 40 });
    run(8);
  };
  ice(); step(1);
  ice(); step(2);
  ice(); step(2);
  ice(); step(3);

  start('zixia');
  const fire = d => {
    for (const [i, f] of [a, b, c].entries()) {
      g.place(f, p.x + d, p.z + i * .6);
      f.gy = g.view.ground(f.x, f.z);
    }
    hit();
    seal(); cast(); hit();
    run(10);
  };
  fire(2); step(0);
  fire(4); step(1);
  fire(4); step(2);
  fire(4); step(2);
  fire(6.6); step(3);

  start('beiming');
  p.qi = 0; hit(); step(1);
  for (let i = 0; i < 3; i++) {
    run(20);
    p.hp = g.stats.maxHp * .4;
    hit();
  }
  step(2);
  run(21);
  hit(); seal(); cast(); hit(); step(3);
}
