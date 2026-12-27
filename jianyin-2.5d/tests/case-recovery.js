// 只计普攻出手，武学、流血和敌人的命中不能算作下一套起手。
export function recovery({ J, begin, full, steps }) {
  const { game: g, ui, view, makeFoe } = J(), c = g.controls;
  const bad = [], expect = (ok, message) => { if (!ok) bad.push(message); };
  const hit = g.hitFoe, act = g.act, random = Math.random;
  const { diff, autoAim, hold } = ui.set;
  const modes = [['fist', 1, 4, .7], ['iron', 2, 4, .8], ['wild', 4, 3, .9]];
  let starts, hits, frame;
  const reset = ([weapon, lv], kind = 'thug', still = false) => {
    begin(full({
      map: 'grove', main: 3, lv, armed: weapon !== 'fist', weapon, weapons: { fist: 0, [weapon]: 0 },
      gear: null, inner: 'chunyang', inners: { chunyang: 1 }, skills: { luohan: 1, saotang: 1 },
      slots: ['luohan', 'saotang', null, null, null, null],
    }));
    const p = g.player;
    g.sites = [];
    g.place(p, -12, 4);
    view.look(p.x, p.gy, p.z - 1.6, 0, true);
    const f = makeFoe(kind, p.x + 1.55, p.z, kind === 'thug' ? 1 : 2, { aggro: true, seen: 99, leashless: true });
    if (still) f.stun = 9;
    g.place(f, f.x, f.z);
    g.foes = [f];
    starts = []; hits = []; frame = 0;
    return p;
  };
  const tick = () => { frame++; steps(1); };
  // DOM 按下和松开的映射在「键位」里实测。这里覆盖各兵器的真实输入队列。
  const key = (down, code = 'KeyK') => {
    if (down) {
      c.deviceIs('keys');
      c.perform(c.action(code), code);
    } else c.release(code);
  };
  const pad = down => c.poll(1 / 60, { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down && i === 5 })) });
  try {
    Math.random = () => .5;
    Object.assign(ui.set, { diff: 1, autoAim: true, hold: true });
    g.hitFoe = function(f, o) {
      const d = hit.call(this, f, o);
      if (d && o.normal) hits.push({ i: o.normal, frame });
      return d;
    };
    g.act = function(o) { if (o.normal) starts.push(frame); return act.call(this, o); };
    for (const mode of modes) {
      const [weapon, , n, gap] = mode;
      for (const kind of ['thug', 'blade']) for (const stop of [n, n - 1, 1]) {
        const p = reset(mode, kind), hp = p.hp, f = g.foes[0];
        const label = weapon + ' 对 ' + f.name + (stop === n ? ' 长按' : ' 只打前 ' + stop + ' 击');
        for (; frame < 300 && !f.dead && p.hp === hp;) {
          g.mouse.l = stop === n || p.step < stop || p.comboGap > gap + .025;
          tick();
        }
        expect(p.hp > 0 && p.hp < hp && !f.dead, label + ' 没有实际反击');
        expect(hits.some(h => h.i === stop) && !hits.some(h => h.i > stop), label + ' 实际命中次序不对');
        if (stop === n) expect(starts.length === n, label + ' 第二套起手前没能还击');
      }
      for (const method of ['长按', '连点', '松开再按', '手柄']) {
        const p = reset(mode, 'thug', true), label = weapon + method;
        ui.set.hold = method !== '连点';
        if (method === '手柄') pad(true);
        else if (ui.set.hold) key(true);
        let switched = false;
        while (starts.length <= n && frame < 200) {
          if (!ui.set.hold && frame % 3 === 0) { key(true); key(false); }
          if (!switched && method === '松开再按' && p.normalRest > 0 && hits.length >= n) {
            key(false); tick(); key(true); switched = true;
          }
          tick();
        }
        if (method === '手柄') { pad(false); c.deviceIs('keys'); }
        else key(false);
        const end = hits[n - 1];
        const rest = weapon === 'fist' ? 54 : 60;
        expect(end?.i === n && starts[n] - end.frame >= rest && starts[n] - end.frame <= rest + 9, label + ' 收招过短或没再起手');
        expect(starts.slice(1, n).every((t, i) => t - starts[i] < 36), label + ' 套内出现停顿');
      }
    }
    ui.set.hold = true;
    const p = reset(modes[1], 'thug', true);
    key(true);
    while (hits.length < 4 && frame < 130) tick();
    key(false);
    const rest = p.normalRest;
    g.paused = true; steps(16); g.paused = false;
    expect(rest > 0 && p.normalRest === rest, '暂停消耗了收招');
    key(true, 'KeyL'); steps(12);
    expect(p.guard, '收招不能格挡');
    key(false, 'KeyL');
    const x = p.x;
    g.keys.add('KeyD'); steps(10); g.keys.clear();
    expect(p.x > x, '收招不能移动');
    g.toggleArm(); g.tap(); g.press('Space'); steps(2);
    expect(p.dashT > 0 && p.normalRest > 0 && starts.length === 4, '闪避或换兵器绕过了收招');
    steps(16);
    g.press('Digit1'); steps(3);
    expect(p.cds.luohan > 0 && p.normalRest > 0, '普攻收招挡住武学');
  } finally {
    c.reset(true);
    g.hitFoe = hit; g.act = act;
    Math.random = random;
    Object.assign(ui.set, { diff, autoAim, hold });
  }
  return bad;
}
