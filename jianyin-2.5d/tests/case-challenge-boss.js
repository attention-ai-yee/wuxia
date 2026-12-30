// 难度的底线：随便打过不了首领，看招、应对、按破绽接招才过得去。
// 三种打法用同一身装备和药。乱打只管往上凑、想起什么放什么；会打的人看见兵器闪光才应对，也有失手的时候。
export const DUELS = [
  ['grove', 'ghost', 4, 5, ['saotang', 'luohan', 'dianxue', 'chaoshui']],
  ['valley', 'duniang', 7, 8, ['saotang', 'luohan', 'chaoshui', 'dianxue', 'tieshan']],
  ['fort', 'chief', 10, 12, ['saotang', 'luohan', 'chaoshui', 'tieshan', 'qinna']],
  ['temple', 'luohan', 12, 15, ['saotang', 'luohan', 'dianxue', 'chaoshui', 'tieshan', 'qinna']],
  ['wudang', 'xie', 15, 19, ['dianxue', 'jingang', 'tieshan', 'qinna', 'taiji', 'xianglong', 'jinzhong']],
  ['snow', 'master', 16, 23, ['dianxue', 'jingang', 'tieshan', 'qinna', 'taiji', 'xianglong', 'jinzhong']],
];

/** 平砍 hold、乱打 mash、只会闪 half、会打 read */
export function duel({ J, begin, full }, row, style, n, over = {}) {
  const { game: g, ui, view, makeFoe, rng, closerChoices, RULES } = J();
  const [map, kind, main, lv, slots] = row, k = Math.min(4, 1 + Math.floor(lv / 5)), late = lv > 11;
  const input = rng(41 + n);
  Math.random = rng(900 + n);
  begin(full({ map, main, lv, gear: null, pill: 3, meds: lv < 6 ? {} : { [lv < 12 ? 'pill2' : 'pill3']: 3 },
    slots: [...slots], skills: Object.fromEntries(slots.map(s => [s, k])),
    inners: { [late ? 'yijin' : 'chunyang']: 1 }, inner: late ? 'yijin' : 'chunyang',
    weapons: { fist: 0, iron: k }, jades: [], ...over }));
  const p = g.player, b = g.map.boss;
  const f = makeFoe(kind, b.x, b.z, RULES.bossLevel(g.map.lv), { base: g.map.lv, aggro: true, seen: 99, leashless: true });
  g.foes = [f]; g.place(f, b.x, b.z); g.place(p, b.x, b.z + 5); g.boss = f; p.hp = g.stats.maxHp; g.taken = 0;
  const dt = 1 / 60, seen = new Map();
  let t = 0, think = 0, plan = null, hold = 0;
  const walk = (x, z) => {
    if (Math.abs(x) > .35) g.keys.add(x > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(z) > .35) g.keys.add(z > 0 ? 'KeyS' : 'KeyW');
  };
  const limit=kind==='xie'?RULES.PACE.duel.xieTimeout:150;
  while (t < limit && !f.dead && p.hp > 0) {
    t += dt; ui.close(); ui.dlg?.remove(); ui.dlg = null; g.cine = g.paused = false;
    const live = g.foes.filter(q => !q.dead), far = q => Math.hypot(q.x - p.x, q.z - p.z);
    const foe = live.reduce((a, q) => far(q) < far(a) ? q : a, f), d = far(foe), q = view.project(foe.x, (foe.gy || 0) + .6, foe.z);
    g.mouse.x = q.x; g.mouse.y = q.y; g.keys.clear(); g.mouse.l = false;
    if ((hold -= dt) <= 0) g.mouse.r = false;
    if (style === 'half') for (const e of live) if (e.act && !seen.has(e.act) && far(e) < 4.5) {
      seen.set(e.act, 1);
      if (input() < .5) plan = { t: Math.max(.3, e.act.wind - .1), e, dash: true };
    }
    if (style === 'read') for (const e of live) {
      const a = e.act, id = a && a.cue ? (a.followCue ?? -1) : null;
      if (id === null || seen.get(a) === id || far(e) > (a.m.t === 'charge' ? 9 : a.m.t === 'palm' ? 8 : 4.6)) continue;
      seen.set(a, id);
      // 看见闪光到按下约一成半到两成秒；八成五反应得过来
      if (input() < .85) plan = { t: .14 + input() * .05, e, dash: ['slam', 'spin'].includes(a.m.t) || p.parryCd > .1 };
    }
    if (plan && (plan.t -= dt) <= 0) {
      const side = p.x > plan.e.x ? 1 : -1;
      if (plan.dash && p.dashN > 0) { walk(side, .5); g.dash(); }
      else if (style === 'read') { if (p.act && !p.act.super && p.dashN > 0) { walk(side, .5); g.dash(); } else { g.mouse.r = true; hold = .16; } }
      plan = null;
    }
    if (hold > 0) { g.update(dt); continue; }
    const low = p.hp < g.stats.maxHp * (style === 'read' ? .5 : .35);
    if (low && (style !== 'read' || !f.act || d > 5)) g.drink();
    if (style !== 'hold' && (think -= dt) <= 0 && d < 4.8 && g.canAct()) {
      think = style === 'read' ? .22 + input() * .25 : .5 + input() * .8;
      if (style === 'read') {
        const c = closerChoices(g).find(c => c.ready);
        if (c) g.pressClose(c.idx);
        else if (!(foe.mark?.t > .3 && !foe.mark.spent && closerChoices(g).some(c => c.cd < 1.5))) {
          const i = slots.findIndex(id => id && J().COMBOS.MAKE[id] && !(p.cds[id] > 0));
          if (i >= 0) g.cast(i);
        }
      } else { const i = input() * slots.length | 0; if (slots[i]) g.cast(i); }
    }
    if (d > 2.3) walk(foe.x - p.x, foe.z - p.z); else g.mouse.l = true;
    g.update(dt);
  }
  g.mouse.r = g.mouse.l = false; g.keys.clear();
  return { t, win: p.hp > 0 && !!f.dead, left: Math.max(0, f.hp / f.maxHp), taken: g.taken / g.stats.maxHp };
}

/** 每位首领各打八场：乱打最多赢两场，会看招的最多输两场 */
export function duels(ctx, n = 8) {
  const bad = [];
  for (const row of DUELS) {
    const wins = style => Array.from({ length: n }, (_, i) => duel(ctx, row, style, i)).filter(r => r.win).length;
    const mash = wins('mash'), read = wins('read');
    if (mash > 2) bad.push(`${row[1]} 乱打 ${n} 场赢了 ${mash} 场`);
    if (read < n - 2) bad.push(`${row[1]} 看招应对 ${n} 场只赢 ${read} 场`);
  }
  return bad;
}
