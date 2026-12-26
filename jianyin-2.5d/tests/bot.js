// 浏览器里自动试玩：按主线一路打完，记录每一步的用时、等级与倒下次数
export function installBot() {
  const { game: g, ui, view } = window.__jy, B = window.__bot = { log: [], deaths: 0, t: 0, err: [], stepT: 0 };
  const aim = f => { const q = view.project(f.x, (f.gy || 0) + .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y; };
  const keys = (dx, dz) => { g.keys.clear(); if (dx > .35) g.keys.add('KeyD'); if (dx < -.35) g.keys.add('KeyA'); if (dz > .35) g.keys.add('KeyS'); if (dz < -.35) g.keys.add('KeyW'); };
  const near = () => { let b = null, d = 1e9; for (const f of g.foes) { if (f.dead || f.hidden || f.dummy) continue; const e = Math.hypot(f.x - g.player.x, f.z - g.player.z); if (e < d) { d = e; b = f; } } return [b, d]; };
  let react = 0, seenAct = null;
  B.fight = dt => {
    const p = g.player, [f, d] = near(); g.mouse.l = g.mouse.r = false; if (!f || d > 13) return false; aim(f);
    // 贴身前先护体。过桥时有敌人卡在崖边，优先用能打到的指法。
    const bell = g.save.slots.indexOf('jinzhong');
    if (bell >= 0 && !p.shield && !(p.cds.jinzhong > 0) && g.canAct()) g.cast(bell);
    if (d > 4.5 && g.canAct()) {
      const ranged = g.save.slots.findIndex(k => ['jingang', 'liumai'].includes(k) && !(p.cds[k] > 0));
      if (ranged >= 0) g.cast(ranged);
    }
    // 反应：看见红圈后延迟约 0.3 秒闪避，成功率约六成五
    const th = g.foes.find(q => q.act && !q.dead && Math.hypot(q.x - p.x, q.z - p.z) < 4.2); if (th && th.act !== seenAct) { seenAct = th.act; react = Math.random() < .65 ? Math.max(.28, th.act.wind - .12) : 0; } if (react > 0) { react -= dt; if (react <= 0) { keys(p.x - f.x + (Math.random() - .5) * 3, p.z - f.z + (Math.random() - .5) * 3); g.dash(); } }
    if (p.hp < g.stats.maxHp * .4) g.drink(); if (p.rage >= 100) g.ult(); if (Math.random() < dt * 1.6) { const i = Math.random() * 6 | 0; const id = g.save.slots[i]; if (id && (d < 4 || ['jingang', 'liumai', 'xianglong', 'huayu', 'yiyang'].includes(id))) g.cast(i); }
    if (d > 2.4) keys(f.x - p.x, f.z - p.z); else { g.keys.clear(); g.mouse.l = true; } return true;
  };
  B.step = () => {
    const dt = 1 / 60; B.t += dt; const p = g.player;
    if (ui.dlg) { const c = ui.dlg.querySelectorAll('.ch button'); if (c.length) c[c.length - 1].click(); else { ui.dlgNext(); ui.dlgNext?.(); } return; }
    if (ui.win) { const b = ui.win.querySelector('.big'); if (b) { B.deaths++; b.click(); B.again = true; } else ui.close(); return; }
    if (g.guide.active) { document.querySelector('[data-skip]').click(); return; }
    if (g.paused || g.moving) return; if (p.hp <= 0) { g.update(dt); return; }
    if (B.again) { B.again = false; B.prepare(); B.grow(); return; }   // 倒下之后重新备药、升级再去
    const mk = g.marker(); if (!B.fight(dt) && mk && !g.cine) { if (Math.random() < .04) aim(mk); const d = Math.hypot(mk.x - p.x, mk.z - p.z); if (d < 1.6) { g.keys.clear(); if (g.near) { g.interact(); } } else if (d > 6) { // 省去跑路时间，按步速折算
      g.place(p, mk.x + (p.x > mk.x ? 1.2 : -1.2), mk.z + .6); B.t += d / 6; } else { keys(mk.x - p.x, mk.z - p.z); if (Math.random() < .02) g.place(p, mk.x + 1, mk.z + 1); } }
    g.update(dt);
  };
  // 只换上实际学到的武学。罗汉堂之后的招式不会自动放进已满的快捷栏。
  B.prepare = () => {
    const s = g.save;
    // 有铺垫有收尾地配满各格，兵器不合手的不带
    if (s.skills.podao && s.weapons.sand !== undefined) {
      s.weapon = 'sand';
      s.armed = true;
      g.calc();
    }
    const kind = g.kind(), fit = k => { const n = window.__jy.SKILLS[k].need; return !n || n === kind || (n === 'blade' && kind !== 'fist'); };
    const n = s.slots.length; s.slots = ['liumai', 'jingang', 'dianxue', 'podao', 'chaoshui', 'xianglong', 'tieshan', 'luohan', 'saotang', 'qinna', 'taiji', 'dugu', 'huayu'].filter(k => s.skills[k] && fit(k)).slice(0, n);
    while (s.slots.length < n) s.slots.push(null);
    // 拣到好护具就换上，走的是装备窗口里的同一个按钮
    if (s.gear.bag.length) { ui.close(); ui.open('bag'); [...ui.win.querySelectorAll('button')].find(b => b.textContent === '换上最好的').click(); ui.close(); }
    // 像玩家一样花钱：先补药，剩下的锻兵器。按的是商店和铁匠铺里的按钮
    const spend = (open, want) => { for (let i = 0; i < 12 && want(); i++) { open(); const b = [...ui.win.querySelectorAll('.card button')].find(q => !q.disabled); if (!b) break; b.click(); } ui.close(); };
    // 到了十重，药铺已有九花玉露丸。优先把银两留给能扛住后期重招的药。
    if (s.lv >= 10) spend(() => ui.shop('药铺', ['pill3']), () => (s.meds.pill3 || 0) < 2);
    if (s.main > 1) spend(() => ui.shop('药铺', ['pill']), () => s.pill < 4);
    if (s.main > 6) spend(() => ui.shop('药铺', ['pill2']), () => (s.meds.pill2 || 0) < 3);
    spend(() => ui.forge(), () => s.silver > 150);
    if (s.jades.includes('jade_heart')) s.jade = 'jade_heart';
  };
  B.grow = () => {
    const s = g.save;
    for (const k of ['yijin', 'beiming']) if (s.inners[k]) s.inner = k;
    while (s.sp > 0) {
      if (s.inners[s.inner] < 3 && g.upgrade('inner', s.inner)) continue;
      if (s.slots.some(k => k && g.upgrade('skill', k))) continue;
      if (!g.upgrade('inner', s.inner)) break;
    }
    g.calc();
  };
}
