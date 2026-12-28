// 用成品着色器读回轮廓。单看角度和透明度，发现不了倒地后只剩一条线的情况。
export function impact({ J, begin, full, steps }) {
  const { game: g, view, ui, makeFoe, T } = J();
  const bad = [], check = (ok, msg) => { if (!ok) bad.push(msg); };
  const start = () => {
    begin(full({ map: 'fort', main: 12, inner: 'chunyang', weapon: 'iron', armed: true }));
    g.foes = [];
    g.fx.list.length = 0;
    g.freeze = g.slow = 0;
    g.keys.clear();
    g.mouse.l = g.mouse.r = false;
    const p = g.player;
    g.place(p, -27, 1);
    p.gy = view.ground(p.x, p.z);
    p.inv = p.parry = 0;
    p.aim = 0;
    p.face = 1;
    p.hp = g.stats.maxHp;
    g.stats.crit = 0;
    return p;
  };
  const foe = (p, opts = {}) => {
    const f = makeFoe('thug', p.x + 3, p.z, 1, { rest: 99, aggro: true, leashless: true, ...opts });
    g.place(f, f.x, f.z);
    f.gy = view.ground(f.x, f.z);
    g.foes = [f];
    return f;
  };
  const gl = view.r.getContext();
  const pixels = () => {
    view.render();
    const a = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, a);
    return a;
  };
  const silhouette = f => {
    view.look(f.x, f.gy, f.z, 0, true);
    g.update(0);
    const a = pixels();
    const batch = view.batch(f.sheet);
    const old = batch.n;
    batch.n = 0;
    const b = pixels();
    batch.n = old;
    const width = gl.drawingBufferWidth, scale = gl.drawingBufferHeight / 360;
    const pt = view.project(f.x, f.gy, f.z);
    const x0 = pt.x * width / view.w, y0 = (view.h - pt.y) * gl.drawingBufferHeight / view.h;
    let count = 0;
    for (let y = Math.round(y0 - 54 * scale); y < y0 + 54 * scale; y++)
      for (let x = Math.round(x0 - 62 * scale); x < x0 + 62 * scale; x++) {
        const i = (y * width + x) * 4;
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i+1] - b[i+1]) + Math.abs(a[i+2] - b[i+2]) > 34) count++;
      }
    return count / (scale * scale);
  };

  const wasDim = ui.set.dim;
  try {
    for (const [dir, name] of [[0, '右'], [Math.PI, '左'], [-Math.PI / 2, '后'], [Math.PI / 2, '前']]) {
      const p = start(), f = foe(p, { hp: 1, air: .32 });
      const x = f.x, z = f.z;
      const attack = { type: 'sword', mul: 1.6, kb: 8, dir, poise: 30 };
      g.hitFoe(f, attack);
      const reward = [g.save.silver, g.save.xp].join();
      check(f.dead && f.fall && !f.act, '击倒后仍在行动');
      check(g.hitFoe(f, attack) === 0 && reward === [g.save.silver, g.save.xp].join(), '倒地后能重复结算');
      g.freeze = 0;
      steps(13);
      check(f.fall?.turn > 0 && f.fall.turn < .85 && f.air > 0, '没有经过失衡到落地的过渡');
      check((f.x - x) * Math.cos(dir) + (f.z - z) * Math.sin(dir) > .25, '击退方向与来招不符');
      const age = f.deadT;
      g.paused = true;
      steps(12);
      check(f.deadT === age, '暂停时倒地动作仍前进');
      g.paused = false;
      steps(29);
      check(f.air === 0 && f.fall?.turn > .97 && f.alpha > .95, '落地后仍浮空或提前消失');
      const area = silhouette(f);
      check(area > 154, `向${name}倒下后只剩 ${Math.round(area)} 点像素`);
      steps(42);
      check(f.alpha > 0 && f.alpha < .8, '倒地后没有逐渐淡出');
      steps(36);
      check(!g.foes.includes(f) && !g.fx.list.some(e => e.follow === f), '退场后还留着敌人或跟随特效');
    }
    // 只增减画面上的粒子，下一次会心或掉落不该因此改变。
    const rnd = Math.random;
    let calls = 0;
    try {
      Math.random = () => { calls++; return .5; };
      g.fx.burst(8, (i, random) => ({ type: T.SPARK, x: random(), y: 0, z: 0, w: .1 }));
    } finally { Math.random = rnd; }
    check(!calls, '粒子消耗了战斗随机数');
    let p = start(), f = foe(p, { wpn: 'saber' });
    // 镜头外的人不提交，先把镜头移到人身上
    view.look(p.x, p.gy, p.z, 0, true);
    steps(1);
    f.hp = 1;
    g.hitFoe(f, { type: 'sword', dir: 0, mul: 1, poise: 10 });
    steps(19);
    check(f.fall?.weapon?.id === 'saber' && view.batch('wpn_saber').n === 1, '持刀敌人倒下时兵器消失');
    steps(60);
    check(!view.batch('wpn_saber').n, '兵器落地后仍留在画面上');
    p = start(); f = foe(p);
    g.hurtPlayer(g.stats.maxHp * .24, f);
    check(p.impact?.kind === 'heavy' && p.face === 1 && p.kx < 0, '主角受重击时未向后卸力');
    check(g.fx.list.some(e => e.type === T.BURST), '主角挨打缺少命中反馈');
    const lock = p.impact;
    const hp = p.hp;
    g.hurtPlayer(15, f);
    check(p.impact === lock && p.hp === hp, '免伤期间重复抖动或扣血');
    steps(26);
    check(!p.impact, '挨打后没有恢复站姿');
    p = start(); f = foe(p);
    p.guard = true; p.qi = 50;
    g.hurtPlayer(30, f);
    check(p.impact?.kind === 'block' && !p.hurt, '接住攻击却进入受伤动作');
    p.inv = p.qi = 0;
    g.hurtPlayer(30, f);
    check(!p.guard && p.impact?.kind === 'break', '内力不足时缺少破防反馈');
    p.guard = false;
    f.poiseV = 1;
    g.hitFoe(f, { dir: 0, type: 'sword', mul: .9, poise: 10 });
    check(f.stagger > 0 && f.impact?.kind === 'break', '破防没有单独的姿态');
    ui.set.dim = true;
    p = start(); f = foe(p);
    g.hitFoe(f, { dir: 0, type: 'sword', mul: .56, poise: 2 });
    steps(1);
    check(g.fx.list.some(e => e.type === T.IMPACT && e.dimmed), '减少闪光未压低剑锋');
    p = start();
    f = foe(p);
    f.act = { t: .2, ang: Math.PI, n: 0, wind: .5, m: { t: 'slash', r: 2.6, dmg: 1 } };
    steps(1);
    const fx = g.fx;
    const cone = Array.from({ length: fx.n }, (_, i) => i).find(i => fx.at.iSize.getZ(i) === T.CONE);
    check(cone !== undefined && fx.at.iEx.getZ(cone) >= 1.04 && fx.at.iSize.getX(cone) > 5.88,
      '横斩预警比命中角度或距离小');
    steps(10);
    check(f.act?.cue && fx.list.some(e => e.type === T.WAKE && e.grow < 1 && !e.dimmed), '敌招出手前没有收束亮圈');
    f.act = { t: .74, ang: Math.PI, n: 1, wind: .5, m: { t: 'combo', n: 3, r: 2.6, dmg: 1 } };
    steps(4);
    check(f.act?.followCue === 0 && Array.from({ length: fx.n }, (_, i) => fx.at.iSize.getZ(i)).includes(T.CONE),
      '敌人的第二刀没有预告');
    check(gl.getError() === gl.NO_ERROR, '战斗特效触发图形错误');
  } finally {
    ui.set.dim = wasDim;
    g.mouse.l = g.mouse.r = g.paused = false;
    g.keys.clear();
  }
  return bad;
}
