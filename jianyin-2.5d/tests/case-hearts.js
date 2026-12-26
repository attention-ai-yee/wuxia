// 同一片空地比较心诀触发前后，保证一次只用到台上能选的三条。
export function moreHearts({ J, setup, run, check }) {
  const { game: g, SCHOOL } = J();
  for (const k of SCHOOL.TRIAL.schools) check(SCHOOL.heartsOf(k).length === 6, k + ' 心诀不足六条');
  const hit = (f, options = {}) => g.hitFoe(f, { type: 'fist', dir: 0, mul: .6, poise: 8, ...options });
  let [p, a, b, F] = setup('yijin', ['kaishan', 'cuicheng']);
  g.place(b, p.x + 6, p.z);
  a.poiseV = 1;
  const src = g.src = { id: 'luohan', n: 1 };
  F.gain(); F.gain(); F.gain(); F.spend(src);
  hit(a);
  check(F.full && src.refund, '开碑破势没有返劲');
  g.src = null;
  run(22);
  check(b.hp < b.maxHp, '地裂没有打到后排');

  [p, a, b, F] = setup('yijin', ['qianjin']);
  g.place(a, p.x + 3.9, p.z);
  g.keys.add('KeyD'); g.dash(); g.keys.clear();
  check(a.hp === a.maxHp, '千斤坠提前生效');
  run(19);
  check(a.hp < a.maxHp, '闪避落地没有震开敌人');

  [p, a, b, F] = setup('taijixin', ['boqian', 'mianzhang', 'yuanrong']);
  check(F.pace(a, 1) === 1, '无势时绵掌也在拖慢对手');
  p.parry = .2; g.hurtPlayer(88, a);
  check(F.pace(a, 1) < 1 && F.pace(a, 5) === 1, '绵掌没有区分远近');
  run(6);
  check(a.hp < a.maxHp, '拨千斤没还手');
  const shot = { x: p.x + .5, z: p.z, life: 1 };
  F.reflect(shot);
  check(shot.homing > 0 && shot.target && !shot.target.dead, '圆融没有引导弹开的箭');

  [p, a, b, F] = setup('jiuyin', ['bingying', 'chegu', 'xuanbing']);
  g.hurtPlayer(6, a);
  check(a.chill === 2, '玄冰没冻回去');
  g.applyEl(b, 'chill', { elx: 9 });
  hit(b, { mul: 1.65 });
  check(b.frozen > 0 && b.brittle, '彻骨没有留下二次碎冰机会');
  hit(b, { mul: 1.65 });
  check(!b.frozen && !b.brittle, '彻骨能无限碎冰');
  p.hurt = 0;
  g.keys.add('KeyA'); g.dash(); g.keys.clear();
  check(F.shade && F.lure(a) === F.shade, '冰影没有引开近处敌人');
  run(72);
  check(!F.shade && a.chill > 2, '冰影消失时没有碎开');

  const frost = [];
  for (const timing of ['same', 'late', 'early']) {
    [p, a, b, F] = setup('jiuyin', [], 1);
    g.src = { id: 'luohan', n: 21 };
    g.applyEl(a, 'chill', { elx: 9 });
    const thaw = a.thawAt;
    if (timing === 'late') run(76);
    if (timing !== 'same') g.src = { id: 'jingang', n: 22 };
    p.qi = 30;
    hit(a, { mul: 1.6, poise: 33 });
    const hp = a.hp, qi = p.qi;
    if (timing === 'early') check(!a.kx, '追击碎冰时把对手打飞，没能留下接招的距离');
    g.src = null; run(12);
    frost.push([hp - a.hp, thaw - a.thawAt, qi - 30]);
  }
  check(frost[0][0] > 0 && frost[1][0] > frost[0][0] && frost[0][1] === 0 && frost[1][1] > 0,
    '九阴另起重招碎冰没有加重或不能提前积寒 ' + JSON.stringify(frost));
  check(frost[0][2] === 0 && frost[1][2] === 0 && frost[2][0] > frost[1][0] &&
    frost[2][2] === SCHOOL.SCHOOLS.jiuyin.shatter.regain, '一息内追击碎冰回气不对 ' + JSON.stringify(frost));

  [p, a, b, F] = setup('zixia', ['juyan', 'shunfeng', 'xiazhao']);
  hit(a);
  check(!a.embers, '贴身打也点燃了火种');
  g.place(a, p.x + 5, p.z);
  g.place(b, p.x + 10.7, p.z);
  for (let i = 0; i < 5; i++) hit(a);
  check(a.embers === 3 && a.burn > 0, '聚焰层数不对');
  p.cds.chuanyun = 12;
  g.src = { id: 'chuanyun', n: 4 };
  a.mark = { k: 'bleed', t: 2 };
  hit(a, { type: 'bow', mul: 1.5 });
  const cd = p.cds.chuanyun;
  check(p.qi > 90, '紫霞爆燃没有回气');
  check(cd < 12 && !a.embers, '爆燃没有耗火或霞照没有退冷却');
  hit(a, { type: 'bow', mul: 1.5 });
  check(p.cds.chuanyun === cd, '同招能从霞照反复拿冷却');
  g.src = null; run(7);
  check(b.burn > 0, '顺风没有沿出手方向烧到远处');

  [p, a, b, F] = setup('zixia');
  const chases = [];
  for (const d of [2, 3.5, 4.75, 6, 7.5]) {
    a.embers = 1; a.burn = 3; a.mark = null;
    g.place(a, p.x + d, p.z);
    g.src = null;
    const q = g.queue.length;
    hit(a, { type: 'bow' });
    check(g.queue.length === q, '普攻触发了武学追火');
    const src = g.src = { id: 'lianzhu', n: 10 + d };
    hit(a, { type: 'bow' }); hit(a, { type: 'bow' });
    const pending = g.queue.filter(x => x.src === src);
    check(pending.length === (d > 3.5 ? 1 : 0), '远射追火距离或次数不对 ' + d);
    const hp = a.hp;
    for (const x of pending) x.fn();
    chases.push(hp - a.hp);
    g.queue = []; g.src = null;
  }
  check(chases[0] === 0 && chases[1] === 0 && chases[2] > 0 && chases[2] < chases[3] && chases[4] > 0,
    '紫霞追火未按距离增强 ' + chases.join('、'));

  [p, a, b, F] = setup('zixia', ['huoyu', 'yujin', 'tuihuo']);
  g.place(a, p.x + 4, p.z); g.place(b, p.x + 6, p.z);
  hit(a);
  g.shoot({ x: p.x, z: p.z, team: 'p', vx: 23, vz: 0, color: [1, .5, .1], o: { type: 'bow', mul: .5, el: null } });
  run(24);
  check(b.burn > 0 && b.hp < b.maxHp, '火羽没有携火穿过第一个敌人');
  a.mark = { k: 'bleed', t: 2 };
  g.src = { id: 'chuanyun', n: 7 };
  hit(a, { type: 'bow' }); g.src = null;
  check(g.zones.some(z => z.id === 'ash'), '爆燃处没有余烬');
  run(42);
  check(a.burn > 0, '踏进余烬没有着火');
  const close = { id: 'chuanyun', n: 8 };
  g.place(a, p.x + 1.55, p.z); a.mark = { k: 'bleed', t: 2 };
  g.src = close; hit(a, { type: 'bow' }); g.src = null;
  check(!close.fireHit, '贴身也能引爆火种');
  check(!a.embers && a.burn > 0, '贴身命中应散去火种，保留灼烧');
  p.dashA = 0; F.dash();
  check(!g.shots.length, '朝前闪避也射出了退火');
  p.dashA = Math.PI; F.dash();
  check(g.shots.length === 1 && g.shots[0].vx > 0, '退火方向不对');
}
