// 瞄准、朝向与自动瞄准切换目标检查
export function aim({ J, begin, full, steps }, menu = false) {
  const { game: g, ui, view, makeFoe } = J();
  const bad = [];
  const check = (ok, msg) => { if (!ok) bad.push(msg); };
  const setMouse = (x, z) => {
    const p = g.player;
    view.look(p.x, p.gy, p.z - 1.6, 0, true);
    const q = view.project(x, view.ground(x, z) + .6, z);
    g.mouse.x = q.x;
    g.mouse.y = q.y;
  };
  const makeDummyFoe = (kind, x, z, over = {}) => {
    const f = makeFoe(kind, x, z, 1, { hp: 1e6, maxHp: 1e6, poise: 1e6, poiseV: 1e6, stun: 99, block: 0, armor: 0, ...over });
    g.place(f, x, z);
    f.hx0 = f.x;
    f.hz0 = f.z;
    return f;
  };
  const clearInput = () => {
    g.keys.clear();
    g.mouse.l = g.mouse.r = false;
  };
  const origAuto = ui.set.autoAim;
  check(origAuto === true, '新设置没有默认开启自动瞄准');

  try {
    ui.set.autoAim = false;
    if (menu) {
      ui.applySet2();
      begin(full({ map: 'fort', main: 12, weapon: 'hunt', armed: true, inner: 'chunyang', slots: ['feihuang', 'luohan', null, null, null, null], weapons: { fist: 0, iron: 2, hunt: 1 } }));
      clearInput();
      ui.settings();
      const sel = ui.win?.querySelector('[data-setting="autoAim"]');
      check(!!sel && ui.set.autoAim === false, '设置中缺少自动瞄准开关或关闭后未保留');
      if (sel) {
        sel.value = 'true';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      check(ui.set.autoAim === true, '切换自动瞄准开关未生效');
      const stored = JSON.parse(localStorage.getItem('jianyin25-set') || '{}');
      check(stored.autoAim === true, '自动瞄准开关未持久化');
      // 切到按键页签确认存在「切换目标」
      const keyTab = [...(ui.win?.querySelectorAll('.pref-tabs button') || [])].find(b => b.textContent === '按键');
      keyTab?.click();
      check(!!ui.win?.querySelector('[data-bind="target-0"]'), '设置按键页签缺少「切换目标」');
      ui.close();

      const switchKey = () => {
        for (const type of ['keydown', 'keyup'])
          window.dispatchEvent(new KeyboardEvent(type, { code: 'Backquote', cancelable: true }));
      };
      const p = g.player;
      g.place(p, -26, 1);
      const a = makeDummyFoe('brute', p.x + 5, p.z);
      const b = makeDummyFoe('brute', p.x + 4.5, p.z + 5.5);
      g.foes = [a, b];
      steps(2);
      switchKey();
      check(p.autoTarget === b, '按键没有切换到第二名敌人');
      switchKey();
      check(p.autoTarget === a, '再次按键没有切回第一名敌人');
      return bad;
    }

    // 1. 敌人贴在身后、鼠标指着另一边：普攻与近战武学都能自动转身命中
    for (const [label, weapon, armed, slot, fn] of [
      ['青锋剑普攻', 'iron', true, null, () => g.tap()],
      ['双拳普攻', 'fist', false, null, () => g.tap()],
      ['罗汉拳', 'fist', false, 'luohan', () => g.cast(0)],
      ['点穴手', 'iron', true, 'dianxue', () => g.cast(0)],
      ['铁山靠', 'fist', false, 'tieshan', () => g.cast(0)],
    ]) {
      begin(full({
        map: 'fort',
        main: 12,
        weapon,
        armed,
        inner: 'chunyang',
        slots: slot ? [slot, null, null, null, null, null] : [null, null, null, null, null, null],
      }));
      clearInput();
      const p = g.player;
      g.place(p, -28, 1);
      const behind = makeDummyFoe('brute', p.x - 1.7, p.z);
      g.foes = [behind];
      p.qi = g.stats.maxQi;
      p.cds = {};
      p.act = null;
      p.step = 0;
      p.comboGap = 9;
      p.comboFoe = null;
      p.faceHold = 0;
      setMouse(p.x + 6, p.z);
      steps(2, () => { p.inv = 1; behind.stun = 9; });
      const hp0 = behind.hp;
      fn();
      let turned = false;
      steps(42, () => {
        p.inv = 1;
        behind.stun = 9;
        if (p.face === -1) turned = true;
      });
      check(behind.hp < hp0, `${label}未能自动打中身后敌人`);
      check(turned, `${label}打身后敌人时没有转身`);
    }

    // 2. 两人在场时连段不换人（即使另一人更近且鼠标指过去）
    {
      begin(full({ map: 'fort', main: 12, weapon: 'iron', armed: true, inner: 'chunyang', slots: [] }));
      clearInput();
      const p = g.player;
      g.place(p, -28, 1);
      const fA = makeDummyFoe('brute', p.x + 1.8, p.z);
      const fB = makeDummyFoe('brute', p.x - 1.5, p.z);
      g.foes = [fA, fB];
      p.act = null;
      p.step = 0;
      p.comboGap = 9;
      p.comboFoe = null;
      p.faceHold = 0;
      setMouse(fA.x + 2, fA.z);
      steps(2, () => { p.inv = 1; fA.stun = fB.stun = 9; });
      // 第一击锁定 A
      g.tap();
      steps(16, () => {
        p.inv = 1;
        fA.stun = fB.stun = 9;
        setMouse(fA.x + 2, fA.z);
        fA.kx = fA.kz = fB.kx = fB.kz = 0;
      });
      check(fA.hp < 1e6, '连段测试第一击未打中 A');
      // 鼠标甩向更近的 B，连续打完剩余三击
      const b0 = fB.hp;
      const a1 = fA.hp;
      for (let hit = 0; hit < 3; hit++) {
        g.place(fA, p.x + 1.8, p.z);
        g.place(fB, p.x - 1.5, p.z);
        setMouse(fB.x - 2, fB.z);
        g.tap();
        steps(28, () => {
          p.inv = 1;
          fA.stun = fB.stun = 9;
          setMouse(fB.x - 2, fB.z);
          fA.kx = fA.kz = fB.kx = fB.kz = 0;
        });
      }
      check(fA.hp < a1, '连段后续招式没有继续打中 A');
      check(fB.hp === b0, '连段期间误切换到了更近的 B');
    }

    // 行走后停在空地。鼠标坐标没变，镜头移动不能让人物转身。
    {
      begin(full({ map: 'fort', main: 12, slots: [] }));
      clearInput();
      const p = g.player;
      g.place(p, -26, 1);
      g.foes = [];
      for (const [key, sign] of [['KeyD', 1], ['KeyA', -1]]) {
        setMouse(p.x - sign * 6, p.z);
        g.keys.add(key);
        steps(9);
        g.keys.delete(key);
        steps(60);
        check(p.face === sign, key + ' 停步后被旧光标拉回');
        setMouse(p.x - sign * 5, p.z + 1);
        steps(2);
        check(p.face === -sign, '停步后主动移动鼠标不能转身');
      }
      g.press('Backquote');
      check(!p.autoTarget && g.toasts.some(t => t.s.includes('自动瞄准')), '关闭自动瞄准时切换目标没有说明');
      ui.set.autoAim = true;
      g.press('Backquote');
      check(!p.autoTarget && g.toasts.some(t => t.s === '附近没有目标'), '空地切换目标没有说明');
      ui.set.autoAim = false;
    }

    // 3. 走左看左；出招转向目标；收招约 0.3s 后转回；站定朝鼠标；闪避方向不变
    {
      begin(full({ map: 'fort', main: 12, weapon: 'iron', armed: true, inner: 'chunyang', slots: [] }));
      clearInput();
      const p = g.player;
      g.place(p, -26, 1);
      const rightFoe = makeDummyFoe('brute', p.x + 1.8, p.z);
      g.foes = [rightFoe];
      p.faceHold = 0;
      g.keys.add('KeyA');
      steps(24, () => {
        p.inv = 1;
        rightFoe.stun = 9;
        setMouse(p.x + 6, p.z);
      });
      check(p.face === -1, `鼠标在右、向左走时应朝左看，实际 face=${p.face}`);

      // 把敌人放到当前主角右侧够得着的位置，边往左走边出手
      g.place(rightFoe, p.x + 1.8, p.z);
      setMouse(p.x + 6, p.z);
      g.tap();
      let facedRight = false;
      steps(18, () => {
        p.inv = 1;
        rightFoe.stun = 9;
        setMouse(p.x + 6, p.z);
        if (!p.act && p.faceHold > 0) facedRight = facedRight || p.face === 1;
        if (p.act && p.face === 1) facedRight = true;
      });
      check(facedRight, '向左走时出招未转向右侧目标');

      // 等动作结束但仍在 0.3s 保持期内
      steps(6, () => {
        p.inv = 1;
        rightFoe.stun = 9;
        setMouse(p.x + 6, p.z);
      });
      check(p.face === 1, `收招 0.1s 内应短暂保持朝向目标，实际 face=${p.face}`);

      // 继续向左走超过 0.3s 后转回看左
      steps(24, () => {
        p.inv = 1;
        rightFoe.stun = 9;
        setMouse(p.x + 6, p.z);
      });
      check(p.face === -1, `收招 0.3s 后向左走未转回朝左，实际 face=${p.face}`);

      // 停步站定朝鼠标（右侧）
      g.keys.clear();
      steps(25, () => {
        p.inv = 1;
        rightFoe.stun = 9;
        setMouse(p.x + 6, p.z);
      });
      check(p.face === 1, `停步站定时未朝向鼠标方向，实际 face=${p.face}`);

      // 闪避方向不变：按左就往左闪
      const x0 = p.x;
      g.keys.add('KeyA');
      g.dash();
      steps(20, () => {
        p.inv = 1;
        rightFoe.stun = 9;
      });
      g.keys.clear();
      check(p.x < x0 - 2, `按左闪避方向异常（${x0.toFixed(1)} -> ${p.x.toFixed(1)}）`);
    }

    // 4. 关闭自动瞄准时，弓仍听鼠标（身后不射、小角度内轻微对准）
    {
      begin(full({ map: 'fort', main: 12, weapon: 'hunt', armed: true, inner: 'chunyang', slots: [], weapons: { fist: 0, hunt: 0 } }));
      clearInput();
      const p = g.player;
      g.place(p, -26, 1);
      const back = makeDummyFoe('brute', p.x - 6, p.z);
      g.foes = [back];
      setMouse(p.x + 6, p.z);
      steps(2, () => { p.inv = 1; back.stun = 9; });
      g.mouse.l = true;
      steps(60, () => {
        p.inv = 1;
        back.stun = 9;
        setMouse(p.x + 6, p.z);
      });
      g.mouse.l = false;
      check(back.hp === 1e6, '关闭自动瞄准时，弓不应回头射身后敌人');

      // 鼠标在敌人方向小角度（0.2 rad）内轻微对准命中
      const front = makeDummyFoe('brute', p.x + 7, p.z);
      g.foes = [front];
      p.act = null;
      p.step = 0;
      p.comboGap = 9;
      const aimX = p.x + Math.cos(.2) * 7;
      const aimZ = p.z + Math.sin(.2) * 7;
      setMouse(aimX, aimZ);
      steps(2, () => { p.inv = 1; front.stun = 9; });
      g.mouse.l = true;
      steps(55, () => {
        p.inv = 1;
        front.stun = 9;
        setMouse(aimX, aimZ);
      });
      g.mouse.l = false;
      check(front.hp < 1e6, '弓在鼠标小角度偏差内未轻微对准命中');
    }

    // 5. 自动瞄准开关、切换目标与不动鼠标打赢一场小兵
    {
      begin(full({ map: 'fort', main: 12, weapon: 'hunt', armed: true, inner: 'chunyang', slots: ['feihuang', 'luohan', null, null, null, null], weapons: { fist: 0, iron: 2, hunt: 1 } }));
      clearInput();
      ui.set.autoAim = true;
      const switchKey = () => {
        const c = g.controls;
        c.perform(c.action('Backquote'), 'Backquote');
        c.release('Backquote');
      };
      // 鼠标固定在反方向不动，测试切换目标 + 弓 + 飞蝗石（f1 与 f2 错开射线避免遮挡）
      const p = g.player;
      g.place(p, -26, 1);
      const f1 = makeDummyFoe('brute', p.x + 5, p.z);
      const f2 = makeDummyFoe('brute', p.x + 4.5, p.z + 5.5);
      g.foes = [f1, f2];
      p.autoTarget = null;
      setMouse(p.x - 10, p.z - 6);
      steps(2, () => { p.inv = 1; f1.stun = f2.stun = 9; });

      // 两侧敌人距离仅差一点，保持原目标，按键必须从眼下选中的人开始切。
      const x2 = f2.x, z2 = f2.z;
      g.place(f2, p.x - 4.8, p.z);
      steps(3, () => { p.inv = 1; f1.stun = f2.stun = 9; });
      check(p.autoFocus === f1, '敌人只近一点就跳目标');
      g.press('Backquote');
      check(p.autoTarget === f2, '两敌等距时未从当前目标切换');
      p.autoTarget = null;
      g.place(f2, x2, z2);
      steps(2, () => { p.inv = 1; f1.stun = f2.stun = 9; });
      check(p.autoFocus === f1, '目标远离后没有转向近敌');

      // 按切换目标从最近 f1 切到 f2
      switchKey();
      check(p.autoTarget === f2, '按切换目标未轮换到第二名敌人');
      steps(30, () => { p.inv = 1; f1.stun = f2.stun = 9; });
      check(p.face === 1 && p.autoTarget === f2, '切换目标后站定又转回旧鼠标方向');
      const f1hp0 = f1.hp;
      const f2hp0 = f2.hp;
      g.cast(0); // 飞蝗石
      steps(45, () => { p.inv = 1; f1.stun = f2.stun = 9; });
      check(f2.hp < f2hp0, '自动瞄准开启且切到 f2 后，飞蝗石未命中 f2');
      check(f1.hp === f1hp0, '自动瞄准切到 f2 后，飞蝗石误打了 f1');

      // 弓射 f2（鼠标全程在反方向不动）
      const f1hp1 = f1.hp;
      const f2hp1 = f2.hp;
      g.mouse.l = true;
      steps(55, () => { p.inv = 1; f1.stun = f2.stun = 9; });
      g.mouse.l = false;
      check(f2.hp < f2hp1, '自动瞄准开启后，不动鼠标弓未命中锁定目标');
      check(f1.hp === f1hp1, '自动瞄准切到 f2 后，弓误打了 f1');

      // 再次切换目标应回到 f1
      g.press('Backquote');
      check(p.autoTarget === f1, '再次按切换目标未轮换回第一名敌人');

      // 全程不动鼠标，用 WASD + 普攻/武学/闪避打赢一小群小兵
      begin(full({
        map: 'fort',
        main: 12,
        lv: 12,
        weapon: 'iron',
        armed: true,
        inner: 'chunyang',
        slots: ['luohan', 'saotang', 'dianxue', 'feihuang', null, null],
        weapons: { fist: 0, iron: 2 },
      }));
      clearInput();
      const pp = g.player;
      g.place(pp, -26, 1);
      const squad = [
        makeFoe('thug', pp.x + 5, pp.z, 6, { aggro: true, seen: 99, leashless: true }),
        makeFoe('thug', pp.x - 5.5, pp.z + 1.2, 6, { aggro: true, seen: 99, leashless: true }),
        makeFoe('archer', pp.x + 4, pp.z - 5, 6, { aggro: true, seen: 99, leashless: true }),
      ];
      squad.forEach(f => g.place(f, f.x, f.z));
      g.foes = squad;
      pp.hp = g.stats.maxHp;
      pp.qi = g.stats.maxQi;
      // 把鼠标固定在左上角远离敌人的地方，全程不更新
      g.mouse.x = 20;
      g.mouse.y = 20;
      for (let i = 0; i < 60 * 35 && pp.hp > 0 && squad.some(f => !f.dead); i++) {
        const live = squad.filter(f => !f.dead);
        const near = live.reduce((a, b) => Math.hypot(b.x - pp.x, b.z - pp.z) < Math.hypot(a.x - pp.x, a.z - pp.z) ? b : a);
        const d = Math.hypot(near.x - pp.x, near.z - pp.z);
        g.keys.clear();
        g.mouse.l = false;
        if (d > 2.0) {
          if (near.x - pp.x > .3) g.keys.add('KeyD');
          if (near.x - pp.x < -.3) g.keys.add('KeyA');
          if (near.z - pp.z > .3) g.keys.add('KeyS');
          if (near.z - pp.z < -.3) g.keys.add('KeyW');
        } else {
          g.mouse.l = true;
        }
        if (i % 45 === 10) g.cast(0);
        else if (i % 45 === 25) g.cast(1);
        else if (i % 45 === 40) g.cast(2);
        else if (i % 45 === 5 && d > 3.5) g.cast(3);
        if (pp.hp < g.stats.maxHp * .4) g.drink();
        g.update(1 / 60);
      }
      clearInput();
      check(pp.hp > 0 && squad.every(f => f.dead), `自动瞄准不动鼠标未打赢小兵（余血 ${Math.round(pp.hp)}，存活 ${squad.filter(f => !f.dead).length}）`);
    }
  } finally {
    clearInput();
    ui.close();
    ui.set.autoAim = origAuto;
    if (menu) ui.applySet2();
  }
  return bad;
}
