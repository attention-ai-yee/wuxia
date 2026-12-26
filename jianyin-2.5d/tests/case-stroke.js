// 形状来自同一批特效。单独重画一遍，检查片元实际落在画布上。
function visible(view, list, f) {
  const fx = view.fx, gl = view.r.getContext(), old = fx.list;
  try {
    view.look(f.x, f.gy, f.z, 0, true);
    const read = effects => {
      fx.list = effects;
      fx.begin();
      view.render();
      const a = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, a);
      return a;
    };
    const p = read(list), q = read([]);
    let changed = 0;
    for (let i = 0; i < p.length; i += 4) {
      if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 37) changed++;
    }
    return changed > 14 && gl.getError() === gl.NO_ERROR;
  } finally {
    fx.begin();
    fx.list = old;
  }
}

export function stroke({ J, begin, full, steps }) {
  const { game: g, view, ui, makeFoe, T } = J(), fx = g.fx, old = ui.set.dim;
  const bad = [], check = (v, message) => { if (!v) bad.push(message); };
  function place(dim = false) {
    ui.set.dim = dim;
    begin(full({ map: 'fort', main: 12, inner: 'chunyang', weapon: 'iron', armed: true }));
    g.keys.clear();
    g.mouse.l = g.mouse.r = g.cine = g.paused = false;
    const p = g.player;
    g.place(p, -27, 1);
    const f = makeFoe('thug', p.x + 3, p.z, 1, { rest: 99, aggro: true, leashless: true, block: 0 });
    g.place(f, f.x, f.z);
    g.foes = [f];
    g.freeze = g.slow = p.inv = p.parry = 0;
    p.aim = 0;
    p.hp = g.stats.maxHp;
    g.stats.crit = 0;
    g.update(0);
    fx.list.length = 0;
    return { p, f };
  }
  const instances = type => Array.from({ length: fx.n }, (_, i) => i).filter(i => fx.at.iSize.getZ(i) === type);
  const arc = () => fx.list.find(e => e.type === T.BEARING);
  const knock = (f, el, type = 'sword') => {
    f.hp = 1;
    g.hitFoe(f, { type, mul: 1.5, dir: 0, kb: 8, el });
    g.freeze = 0;
  };
  try {
    let fullIce = 0;
    for (const [name, el, kind, type] of [
      ['chill', 'chill', T.CRYSTAL], ['burn', 'burn', T.EMBER], ['poison', 'poison', T.SMOKE],
      ['steel', null, T.SPARK], ['palm', null, T.ROCK, 'fist'],
    ]) {
      const { f } = place();
      knock(f, el, type);
      check(f.fall?.finish === name, name + ' 收势归类错误');
      const bits = () => fx.list.filter(e => e.type === kind && e.floor !== undefined);
      steps(23);
      check(!bits().length, name + ' 未落地先扬起碎屑');
      g.paused = true;
      steps(18);
      check(!bits().length, name + ' 暂停也在推进');
      g.paused = false;
      steps(13);
      const impact = bits();
      check(impact.length && impact.some(e => e.age > 0) && impact.every(e => Number.isFinite(e.y)), name + ' 落地没有碎屑');
      if (name === 'chill' || name === 'burn') check(visible(view, impact, f), name + ' 特效未画出');
      if (name === 'chill') fullIce = impact.length;
      steps(96);
      check(impact.every(e => !fx.list.includes(e)), name + ' 退场残留');
    }
    for (const [id, kind] of [['saber', T.SPARK], ['staff', T.SMOKE]]) {
      const { f } = place();
      f.wpn = id;
      steps(1);
      knock(f, null);
      steps(27);
      const w = f.fall.weapon;
      check(w && fx.list.some(e => e.type === kind && e.floor !== undefined && e.zb === 1
        && Math.hypot(e.x - w.endX, e.z - w.endZ) < .26), id + ' 触地位置或材质不符');
    }
    for (const [el, kind] of [['burn', T.EMBER], ['chill', T.CRYSTAL], ['poison', T.SMOKE]]) {
      const { f } = place();
      f.hp = 5000;
      g.hitFoe(f, { mul: .45, type: 'sword', el, dir: 0 });
      check(!f.dead && fx.list.some(e => e.type === kind), el + ' 敌人受击表现缺失');
      fx.list.length = 0;
      g.hurtPlayer(10, f, { el });
      check(fx.list.some(e => e.type === kind), el + ' 主角受击表现缺失');
    }
    const quiet = place(true);
    knock(quiet.f, 'chill');
    steps(36);
    const ice = fx.list.filter(e => e.type === T.CRYSTAL);
    check(ice.length > 0 && ice.length < fullIce && ice.every(e => e.a < .7), '减闪没有缩减冰棱');
    const duel = place();
    duel.f.spare = true;
    knock(duel.f, 'burn');
    steps(36);
    check(!duel.f.fall?.finish && !fx.list.some(e => e.type === T.EMBER), '留手切磋不该焚身');
    const dot = place();
    dot.f.burn = 2;
    knock(dot.f, 'poison', 'dot');
    check(dot.f.fall?.finish === 'poison', '火毒同时在身时认错最后一击');

    const { p, f } = place();
    g.hurtPlayer(g.stats.maxHp * .24, f);
    const hit = arc();
    check(hit && Math.cos(hit.rot) > .99 && hit.follow === p && visible(view, [hit], p), '主角受击方向未画在右侧');
    g.hurtPlayer(30, f);
    check(fx.list.filter(e => e.type === T.BEARING).length === 1, '免伤期重复标记');
    steps(40);
    check(!arc(), '来招提示未消退');
    const reverse = place(true);
    g.hurtPlayer(10, { x: reverse.p.x - .15, z: reverse.p.z, vx: -10, vz: 0 }, { shot: true });
    steps(1);
    check(arc()?.cue && Math.cos(arc().rot) > .99 && arc().a < hit.a, '飞矢越过主角后误报来处或减闪抹掉提示');
    const freeze = (type, title) => {
      const read = () => instances(type).map(i => [fx.at.iPos.getX(i), fx.at.iPos.getZ(i),
        fx.at.iPos.getW(i), fx.at.iSize.getW(i)]);
      const before = JSON.stringify(read()), count = fx.list.length;
      g.paused = true;
      steps(16);
      check(before !== '[]' && before === JSON.stringify(read()), title + ' 暂停消失或移位');
      check(count === fx.list.length, title + ' 暂停时仍生成额外粒子');
      g.paused = false;
    };
    const { f: enemy } = place(true);
    enemy.act = { t: .33, ang: Math.PI, n: 0, wind: .5,
      m: { t: 'fan', el: 'poison', n: 3, range: 9, dmg: 1 } };
    steps(1);
    const lines = instances(T.LINE).map(i => fx.at.iPos.getW(i));
    check(lines.length === 3 && lines.every(a => Math.cos(a) < -.95), '扇射预警没有逐道朝向主角');
    freeze(T.LINE, '预警');
    steps(12);
    const incoming = instances(T.NEEDLE);
    check(incoming.length === 3 && incoming.every(i => Math.cos(fx.at.iPos.getW(i)) < -.9), '毒针朝向与预告不符');
    freeze(T.NEEDLE, '飞针');
    // 实际按住格挡，对准出手者。前一帧的朝向会被本帧鼠标位置更新。
    steps(3);
    g.mouse.r = true;
    for (let i = 0; i < 12 && !g.shots.some(s => s.team === 'p'); i++) {
      const q = view.project(enemy.x, enemy.gy + .6, enemy.z);
      g.mouse.x = q.x;
      g.mouse.y = q.y;
      steps(1);
    }
    check(g.shots.some(s => s.team === 'p' && s.vx > 0) &&
      instances(T.NEEDLE).some(i => Math.cos(fx.at.iPos.getW(i)) > .9), '弹回的飞针仍朝向主角');
    check(arc() && arc().color !== hit.color, '弹反与挨打的提示未分色');

    const castBell = () => {
      const { p, f } = place();
      g.save.skills.jinzhong = p.skills.jinzhong = 1;
      g.save.slots[0] = 'jinzhong';
      p.qi = g.stats.maxQi;
      g.cast(0);
      steps(28);
      return { p, f };
    };
    const shield = castBell();
    const mask = () => instances(T.BELL)[0];
    check(shield.p.shield > 0 && mask() !== undefined && fx.at.iEx.getZ(mask()) === 1, '金钟罩没有随护体显形');
    const hp = shield.p.hp;
    g.hurtPlayer(shield.p.shield * .45, shield.f);
    steps(3);
    const ring = () => fx.at.iSize.getW(mask());
    const phase = ring();
    check(hp === shield.p.hp && mask() !== undefined && fx.at.iEx.getZ(mask()) < 1 &&
      phase > 0 && phase < .5 && !arc(), '护体未按余量变淡，或挡住伤害仍算挨打');
    g.paused = true;
    steps(24);
    check(mask() !== undefined && ring() === phase, '暂停时钟声波纹仍在推进');
    g.paused = false;
    shield.p.inv = 0;
    g.hurtPlayer(hp * .48, shield.f);
    steps(1);
    check(!shield.p.shield && mask() === undefined && shield.p.hp < hp, '护体耗尽后仍有完整金钟');
    const natural = castBell();
    natural.f.rest = 99;
    steps(371);
    check(!natural.p.shield && mask() === undefined, '六息后金钟没有散去');
    for (const hz of [30, 60, 120]) {
      ui.set.dim = false;
      begin(full({ map: 'snow', main: 17, inner: 'chunyang', lv: 40 }));
      g.foes = [];
      fx.list.length = 0;
      g.cine = g.paused = g.mouse.r = false;
      g.freeze = g.slow = 0;
      g.keys.clear();
      const player = g.player;
      for (let i = 0; i < hz * 5; i++) g.update(1 / hz);
      const snow = fx.list.filter(e => e.weather && e.type === T.SOFT).length;
      check(snow >= 490 && snow < 520, hz + ' 帧时雪量异常 ' + snow);
      const target = makeFoe('thug', player.x + 2, player.z, 1, { block: 0, rest: 99 });
      g.foes.push(target);
      g.place(target, target.x, target.z);
      target.gy = view.ground(target.x, target.z);
      knock(target, 'chill');
      for (let i = 0; i < hz * .6; i++) g.update(1 / hz);
      check(fx.list.filter(e => e.type === T.CRYSTAL).length === fullIce, hz + ' 帧时冰棱被风雪挤掉');
      const n = fx.list.length, random = Math.random;
      player.rage = 100;
      g.paused = true;
      let uses = 0;
      try {
        Math.random = () => { uses++; return .01; };
        steps(30);
      } finally { Math.random = random; }
      check(fx.list.length === n && !uses, '雪中暂停长出火星或改变战斗随机数');
    }
  } finally {
    ui.set.dim = old;
    fx.dim = old;
    g.paused = g.mouse.l = g.mouse.r = false;
    g.keys.clear();
  }
  return bad;
}
