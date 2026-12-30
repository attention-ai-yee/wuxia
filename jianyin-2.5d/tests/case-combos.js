// 武学搭配：每一对铺垫与收尾都要接得上；普通打法能赢，按破绽搭配要赢得更快


import { flashed } from './case-flash.js';
import { routeTests } from './case-routes.js';

const seeded = sd => () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function combos({ J, begin, full, steps }) {
  const C = J().COMBOS;
  const { game: g, makeFoe, SKILLS } = J(), bad = [], P = { x: -28, z: 1 };
  const setup = (id, dist = 2) => {
    begin(full({ map: 'fort', armed: !!SKILLS[id].need, weapon: { saber: 'wild', bow: 'hunt' }[SKILLS[id].need] || 'iron', skills: { [id]: 1 } }));
    const p = g.player, f = makeFoe('thug', P.x + dist, P.z, 1, { hp: 1e6, maxHp: 1e6, poiseV: 1e6, poise: 1e6, stun: 9 });
    g.foes = [f]; g.initCombat(); Object.assign(p, P, { act: null, qi: 90, cds: {}, inv: 9, hurt: 0, aim: 0, kx: 0, kz: 0 }); p.gy = g.view.ground(p.x, p.z);
    f.gy = g.view.ground(f.x, f.z); g.save.slots[0] = id;
    return [p, f];
  };
  const aim = f => { g.view.look(P.x, f.gy, P.z, 0, true); const q = g.view.project(f.x, f.gy + .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y; };
  const cast = (f, n) => { aim(f); steps(1); aim(f); g.cast(0); for (let i = 0; i < n; i++) { aim(f); g.freeze = 0; steps(1); } };
  for (const [id, mark] of Object.entries(C.MAKE)) {
    const [, f] = setup(id); cast(f, 70);
    if (f.mark?.k !== mark) bad.push(`${SKILLS[id].name} 没有留下${C.MARKS[mark].name}`);
  }
  for (const [id, F] of Object.entries(C.FINISH)) {
    const far = id === 'podao' ? 5 : 2, hurt = on => { const [, f] = setup(id, far); if (on) f.mark = { k: F.mark, t: 4, tick: 9 }; const hp = f.hp; cast(f, 40); return [hp - f.hp, f.mark?.spent]; };
    const rnd = Math.random; Math.random = seeded(3); const [plain] = hurt(false); Math.random = seeded(3); const [more, spent] = hurt(true); Math.random = rnd;
    if (!spent) bad.push(`${SKILLS[id].name} 没有吃掉破绽`);
    if (!(more > plain * 1.1)) bad.push(`${F.name} 威力没有变大 ${plain} → ${more}`);
  }
  // 三种「两门武学互相接应」变化：各有不同效果
  {
    const setupPair = (a, b, dist = 2.4) => {
      begin(full({ map: 'fort', main: 15, armed: true, weapon: 'iron', skills: { [a]: 1, [b]: 1 }, slots: [a, b, null, null, null, null] }));
      const p = g.player;
      const f1 = makeFoe('thug', P.x + dist, P.z, 1, { hp: 1e6, maxHp: 1e6, poiseV: 1e6, poise: 1e6, stun: 9 });
      const f2 = makeFoe('thug', P.x + dist + 2.2, P.z + .5, 1, { hp: 1e6, maxHp: 1e6, poiseV: 1e6, poise: 1e6, stun: 0 });
      g.foes = [f1, f2]; g.initCombat();
      Object.assign(p, P, { act: null, qi: 99, cds: {}, inv: 9, hurt: 0, aim: 0, kx: 0, kz: 0, dashN: 0 });
      p.gy = g.view.ground(p.x, p.z); f1.gy = g.view.ground(f1.x, f1.z); f2.gy = g.view.ground(f2.x, f2.z);
      return [p, f1, f2];
    };
    const castSlot = (f, idx, n) => {
      const aim2 = () => { g.view.look(g.player.x, f.gy, g.player.z, 0, true); const q = g.view.project(f.x, f.gy + .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y; };
      aim2(); steps(1); aim2(); g.cast(idx);
      for (let i = 0; i < n; i++) { aim2(); g.freeze = 0; steps(1); }
    };
    // 1. 擒拿 → 扫堂腿：撞倒旁人并留下失衡
    const [, a1, a2] = setupPair('qinna', 'saotang', 2.4);
    a2.x = P.x + 2.8; a2.z = P.z + 1.4; a2.gy = g.view.ground(a2.x, a2.z);
    castSlot(a1, 0, 26); castSlot(a1, 1, 24);
    if (a1.lastPair?.id !== 'qinna+saotang') bad.push('擒拿接扫堂腿未触发连环绊倒');
    if (!(a2.stun > 0 && a2.mark?.k === 'off')) bad.push('连环绊倒未撞倒旁人并留下失衡');
    // 2. 擒拿 → 点穴：破甲并恢复闪避
    const [p2, b1] = setupPair('qinna', 'dianxue', 2.4);
    castSlot(b1, 0, 26); p2.dashN = 0; castSlot(b1, 1, 24);
    if (b1.lastPair?.id !== 'qinna+dianxue') bad.push('擒拿接点穴手未触发拿脉破甲');
    if (!(b1.sunder > 0 && p2.dashN >= 1)) bad.push('拿脉破甲未破甲或未恢复闪避');
    // 3. 连珠箭 → 飞蝗石：远处拉近旁人并减速。燕子抄水走近战。
    const [, old] = setupPair('chaoshui', 'feihuang', 2);
    castSlot(old, 0, 26);
    // 抄水穿过两人，自动瞄准会转向第二人。选回第一人再打飞石，排除打错人。
    if (g.player.autoFocus !== old) g.press('Backquote');
    if ((g.player.autoTarget || g.player.autoFocus) !== old) bad.push('抄水后切回第一人失败');
    castSlot(old, 1, 45);
    if (old.lastPair || old.mark?.path?.includes('feihuang')) bad.push('贴身后还要接远程飞蝗石');
    const [, c1, c2] = setupPair('lianzhu', 'feihuang', 5);
    g.save.weapons.hunt = 1;
    g.save.weapon = 'hunt';
    g.calc();
    c2.x = c1.x + 3.4; c2.z = c1.z; c2.gy = g.view.ground(c2.x, c2.z);
    const d0 = Math.hypot(c2.x - c1.x, c2.z - c1.z);
    castSlot(c1, 0, 58); castSlot(c1, 1, 40);
    const d1 = Math.hypot(c2.x - c1.x, c2.z - c1.z);
    if (c1.lastPair?.id !== 'lianzhu+feihuang') bad.push('连珠箭接飞蝗石未触发飞石聚影');
    if (!(d1 < d0 - .5 && c2.slow > 0)) bad.push(`飞石聚影未聚拢或减速旁人 (${d0.toFixed(1)} -> ${d1.toFixed(1)})`);
  }
  // 镖局院里练功木桩：可试招，不掉东西，不涨修为和经验
  {
    begin(full({ map: 'town', silver: 100, xp: 0, sp: 2, slots: ['saotang', 'luohan', null, null, null, null] }));
    const dummy = g.foes.find(f => f.dummy);
    if (!dummy) bad.push('青溪镇镖局院里缺少练功木桩');
    else {
      const p = g.player, s = g.save, bag0 = s.gear.bag.length, meds0 = JSON.stringify(s.meds), ore0 = JSON.stringify(s.ore);
      g.place(p, dummy.x - 1.6, dummy.z); p.qi = 99; p.cds = {};
      g.view.look(p.x, p.gy, p.z - 1.6, 0, true);
      const q = J().view.project(dummy.x, dummy.gy + .6, dummy.z); g.mouse.x = q.x; g.mouse.y = q.y;
      steps(2); g.cast(0); steps(26);
      if (dummy.mark?.k !== 'off') bad.push('木桩试招未挂上破绽');
      g.cast(1); steps(26);
      if (dummy.dead || dummy.hp <= 0) bad.push('木桩被打死了');
      if (s.silver !== 100 || s.xp !== 0 || s.sp !== 2 || s.gear.bag.length !== bag0 || JSON.stringify(s.meds) !== meds0 || JSON.stringify(s.ore) !== ore0) {
        bad.push('打木桩掉了东西或涨了修为经验');
      }
    }
  }
  return bad;
}

export function comboMenu({ J, begin, full }) {
  // 武学窗口里能看到接应变化，点过去就能装上
  const { game: g, ui } = J(), bad = [];
  begin(full({ skills: { saotang: 1, luohan: 1, qinna: 1 }, slots: ['luohan', null, null, null, null, null] }));
  ui.art = 'saotang'; ui.open('arts');
  if (!ui.win.querySelector('.info').textContent.includes('连环绊倒')) bad.push('武学窗口没写接应变化');
  ui.win.querySelector('.info [data-go="qinna"]').click(); [...ui.win.querySelectorAll('.info button')].find(b => b.textContent === '放入').click();
  if (!g.save.slots.includes('qinna')) bad.push('接应的武学点过去装不上');
  ui.close();
  return bad;
}

/** 同一套武学，两种打法。seq 按破绽出招，否则想起来就放 */
export function styles({ J, begin, full }) {
  const C = J().COMBOS;
  const { game: g, ui, view, makeFoe, RULES } = J(), bad = [], rnd = Math.random, N = 12, log = globalThis.__styles = [];
  const B = [
    ['valley', 'duniang', 7, 8, ['luohan', 'saotang', 'dianxue', 'chaoshui', 'tieshan', null]],
    ['temple', 'luohan', 12, 15, ['luohan', 'dianxue', 'tieshan', 'jingang', 'qinna', 'chaoshui']],
    ['wudang', 'xie', 15, 19, ['dianxue', 'jingang', 'liumai', 'qinna', 'tieshan', 'taiji']],
  ];
  const fight = (seq, [map, kind, main, lv, slots], n) => {
    Math.random = seeded(100 + n); const k = Math.min(4, 1 + Math.floor(lv / 5)), late = lv > 11;
    begin(full({ map, main, lv, gear: null, pill: 3, meds: { [late ? 'pill3' : 'pill2']: 3 }, slots: [...slots], skills: Object.fromEntries(slots.filter(Boolean).map(s => [s, k])), inners: { [late ? 'yijin' : 'chunyang']: 1 }, inner: late ? 'yijin' : 'chunyang', weapons: { fist: 0, iron: k }, jades: [] }));
    const p = g.player, b = g.map.boss, f = makeFoe(kind, b.x, b.z, RULES.bossLevel(g.map.lv), { base: g.map.lv, aggro: true, seen: 99, leashless: true });
    g.foes = [f]; g.place(f, b.x, b.z); g.place(p, b.x, b.z + 5); g.boss = f; p.hp = g.stats.maxHp;
    let paid = 0; const play = g.audio.play; g.audio.play = function (k, ...a) { if (k === 'combo') paid++; return play?.call(this, k, ...a); };
    let t = 0, react = 0, think = 0;
    const seen = new WeakMap();
    const limit=kind==='xie'?RULES.PACE.duel.xieTimeout:150;
    while (t < limit && !f.dead && p.hp > 0) {
      t += 1 / 60; ui.close(); ui.dlg?.remove(); ui.dlg = null; g.cine = g.paused = false;
      const d = Math.hypot(f.x - p.x, f.z - p.z), q = view.project(f.x, (f.gy || 0) + .6, f.z);
      g.mouse.x = q.x; g.mouse.y = q.y; g.keys.clear(); g.mouse.l = false;
      if (d < 4.5 && flashed(f, seen)) react = Math.random() < .85 ? .1 + Math.random() * .05 : 0;
      if (react > 0 && (react -= 1 / 60) <= 0) { g.keys.add(p.x > f.x ? 'KeyD' : 'KeyA'); g.dash(); }
      if (p.hp < g.stats.maxHp * .35) g.drink();
      if ((think -= 1 / 60) <= 0 && d < 4.5) {
        think = .5 + Math.random() * .8;   // 两种打法想招的快慢一样
        const ready = slots.map((id, i) => id && !(p.cds[id] > 0) ? i : -1).filter(i => i >= 0), live = f.mark?.t > .4 && !f.mark.spent && slots.some(id => C.FINISH[id]?.mark === f.mark.k) && f.mark.k;
        let i = ready[Math.random() * ready.length | 0];
        if (seq) {
          const fin = ready.filter(j => live && C.FINISH[slots[j]]?.mark === live), wants = new Set(ready.map(j => C.FINISH[slots[j]]?.mark));
          const make = ready.filter(j => C.MAKE[slots[j]] && (!live || C.MAKE[slots[j]] !== live));
          // 有破绽就收；收招还在冷却就放不冲突的；没破绽先铺垫
          i = fin[0] ?? (live ? ready.find(j => !C.FINISH[slots[j]] && !C.MAKE[slots[j]]) : make.find(j => wants.has(C.MAKE[slots[j]])) ?? make[0] ?? ready[0]);
        }
        if (i !== undefined) { g.cast(i); if (seq && C.MAKE[slots[i]]) think = .5; }   // 铺垫之后心里有数，接得快
      }
      if (d > 2.4) { if (f.x - p.x > .35) g.keys.add('KeyD'); if (f.x - p.x < -.35) g.keys.add('KeyA'); if (f.z - p.z > .35) g.keys.add('KeyS'); if (f.z - p.z < -.35) g.keys.add('KeyW'); } else g.mouse.l = true;
      g.update(1 / 60);
    }
    g.audio.play = play; return [t, p.hp > 0 && !!f.dead, paid];
  };
  try {
    let a = 0, b = 0;
    for (const row of B) {
      const R = [false, true].map(seq => { let t = 0, w = 0, c = 0; for (let n = 0; n < N; n++) { const [s, ok, q] = fight(seq, row, n); t += s; w += ok; c += q; } return [+(t / N).toFixed(1), w, +(c / N).toFixed(1)]; });
      log.push([row[1], ...R]); a += R[0][0]; b += R[1][0];
      // 不接招可以输（2026-12-29 起不保证普通打法过关），会接招的人不能输多
      if (R[1][1] < N * .6) bad.push(`${row[1]} 搭配打法 ${N} 场只赢 ${R[1][1]} 场`);
      if (R[1][1] < R[0][1] - N / 6) bad.push(`${row[1]} 搭配打法反而更容易输 ${JSON.stringify(R)}`);
    }
    const gain = 1 - b / a; console.log('两种打法 ' + JSON.stringify(log)); log.push(+gain.toFixed(2));
    if (gain < .15 || gain > .45) bad.push(`搭配打法快了 ${(gain * 100).toFixed(0)}%，应在 15% 到 45%`);
  } finally { Math.random = rnd; g.keys.clear(); g.mouse.l = false; }
  return bad;
}

/** 收尾键：自动选招、自动对准，早按也接得上；没有破绽时不乱放 */
export function closing({ J, begin, full, steps }) {
  const { game: g, makeFoe } = J(), bad = [], P = { x: -28, z: 1 };
  const setup = (slots, over = {}) => {
    begin(full({ map: 'fort', slots, skills: Object.fromEntries(slots.filter(Boolean).map(s => [s, 1])), ...over }));
    const p = g.player, f = makeFoe('thug', P.x + 2.2, P.z, 1, { hp: 1e6, maxHp: 1e6, poiseV: 1e6, poise: 1e6, stun: 9, aggro: true });
    g.foes = [f]; g.initCombat(); Object.assign(p, P, { act: null, qi: 90, cds: {}, inv: 9, hurt: 0, kx: 0, kz: 0 }); p.gy = g.view.ground(p.x, p.z); f.gy = g.view.ground(f.x, f.z); g.near = null; g.want = null; p.lock = null;
    // 鼠标故意指着反方向
    g.view.look(P.x, f.gy, P.z, 0, true); const q = g.view.project(P.x - 4, f.gy + .6, P.z); g.mouse.x = q.x; g.mouse.y = q.y; g.mouse.l = false; g.keys.clear();
    return [p, f];
  };
  const run = n => { for (let i = 0; i < n; i++) { g.freeze = 0; steps(1); } };
  let [p, f] = setup(['luohan', null, 'saotang', 'tieshan']); f.mark = { k: 'off', t: 4, life: 4, tick: 9 }; g.press('KeyE'); run(40);
  if (!(p.cds.tieshan > 0) || p.cds.luohan > 0) bad.push('没有挑威力最大的收尾');
  if (!(f.hp < 1e6 && (!f.mark || f.mark.spent))) bad.push('鼠标没对准时收尾打空了');
  [p, f] = setup(['tieshan', 'jingang']); f.mark = { k: 'seal', t: 4, life: 4, tick: 9 }; g.press('KeyE'); run(5);
  if (!(p.cds.jingang > 0) || p.cds.tieshan > 0) bad.push('收尾招和破绽对不上');
  [p, f] = setup(['saotang', 'tieshan']); g.press('KeyE'); run(70); if (Object.keys(p.cds).some(k => p.cds[k] > 0)) bad.push('没有破绽也放了招');
  [p, f] = setup(['saotang', 'tieshan']); g.cast(0); run(1); g.press('KeyE'); run(60); if (!(p.cds.tieshan > 0)) bad.push('铺垫之后马上按收尾键接不上');
  [p, f] = setup(['tieshan']); f.mark = { k: 'off', t: 4, life: 4, tick: 9 }; p.cds.tieshan = 5; g.press('KeyE'); run(5); if (p.cds.tieshan > 5) bad.push('冷却没好也放了收尾');
  g.foes = []; let used = 0; const real = g.interact; g.interact = () => { used++; }; g.near = { t: 'chest', o: {} }; g.press('KeyE'); g.interact = real; if (!used) bad.push('平时按收尾键不能交互');
  bad.push(...routeTests({ J, begin, full, steps }));
  return bad;
}
