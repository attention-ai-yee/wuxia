// 难度：小兵要有威胁，护具再好也不能站着打，三档难度要拉得开

const seeded = sd => () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const N = 6;
const PLACE = {
  valley: { lv: 8, main: 7, boss: 'duniang', mob: ['poison', 'thug', 'archer', 'thug'], slots: ['luohan', 'saotang', 'dianxue', 'chaoshui', 'tieshan'] },
  fort: { lv: 12, main: 10, boss: 'chief', mob: ['blade', 'blade', 'archer', 'brute'], slots: ['luohan', 'dianxue', 'chaoshui', 'tieshan', 'qinna'] },
};

export function hard({ J, begin, full }) {
  const { game: g, ui, view, makeFoe, RULES: { bossLevel, foeLevel } } = J(), bad = [], rnd = Math.random, diff = ui.set.diff;
  /** 打 N 场，返回每场平均掉几管血、赢几场 */
  const run = (map, who, { strong = false, mode = 1 } = {}) => {
    const { lv, main, slots, [who]: foe } = PLACE[map], kinds = [foe].flat(), k = Math.min(4, 1 + Math.floor(lv / 5)); let lost = 0, won = 0, left = 0;
    for (let n = 0; n < N; n++) {
      Math.random = seeded(50 + n); ui.set.diff = mode;
      begin(full({ map, main, lv, gear: null, pill: 3, meds: { pill2: 3 }, slots: [...slots], skills: Object.fromEntries(slots.map(s => [s, k])), inners: { chunyang: 1 }, inner: 'chunyang', weapons: { fist: 0, iron: strong ? k + 3 : k }, jades: [] }));
      Math.random = seeded(150 + n);
      if (strong) for (const it of Object.values(g.save.gear.on)) Object.assign(it, { q: 3, plus: 5 });
      g.calc(); const p = g.player, b = g.map.boss; g.place(p, b.x, b.z + 5); g.taken = 0; p.hp = g.stats.maxHp;
      const all = g.foes = kinds.map((q, i) => { const f = makeFoe(q, b.x + (i - (kinds.length - 1) / 2) * 1.6, b.z, (who === 'boss' ? bossLevel : foeLevel)(g.map.lv), { base: g.map.lv, aggro: true, seen: 99, leashless: true }); g.place(f, f.x, f.z); return f; });
      if (all[0].boss) g.boss = all[0];
      let react = 0, seen = null;
      for (let t = 0; t < 120 && p.hp > 0 && all.some(f => !f.dead); t += 1 / 60) {
        ui.close(); ui.dlg?.remove(); ui.dlg = null; g.cine = g.paused = false;
        const live = g.foes.filter(f => !f.dead), far = f => Math.hypot(f.x - p.x, f.z - p.z), f = live.reduce((a, q) => far(q) < far(a) ? q : a), q = view.project(f.x, (f.gy || 0) + .6, f.z);
        g.mouse.x = q.x; g.mouse.y = q.y; g.keys.clear(); g.mouse.l = false;
        const th = live.find(q => q.act && far(q) < 4.5);
        if (th && th.act !== seen) { seen = th.act; react = Math.random() < .5 ? Math.max(.3, th.act.wind - .1) : 0; }
        if (react > 0 && (react -= 1 / 60) <= 0) { g.keys.add(p.x > f.x ? 'KeyD' : 'KeyA'); g.dash(); }
        if (p.hp < g.stats.maxHp * .35) g.drink();
        if (Math.random() < 1.1 / 60) g.cast(Math.random() * slots.length | 0);
        if (far(f) > 2.4) { if (f.x - p.x > .35) g.keys.add('KeyD'); if (f.x - p.x < -.35) g.keys.add('KeyA'); if (f.z - p.z > .35) g.keys.add('KeyS'); if (f.z - p.z < -.35) g.keys.add('KeyW'); } else g.mouse.l = true;
        g.update(1 / 60);
      }
      lost += g.taken / g.stats.maxHp / N; won += p.hp > 0 && all.every(f => f.dead); left += all[0].dead ? 0 : all[0].hp / all[0].maxHp / N;
    }
    return [+lost.toFixed(2), won, +left.toFixed(2)];
  };
  try {
    const mob = Object.keys(PLACE).map(m => run(m, 'mob')), [easy, mid, high, geared] = [run('fort', 'boss', { mode: 0 }), run('fort', 'boss'), run('fort', 'boss', { mode: 2 }), run('fort', 'boss', { strong: true })];
    console.log('难度 ' + JSON.stringify({ mob, easy, mid, high, geared }));
    mob.forEach(([lost, won], i) => { if (lost < .07 || lost > .9 || won < N - 1) bad.push(`${Object.keys(PLACE)[i]} 一群小兵平均打掉 ${lost} 管血，赢 ${won} 场，应在 0.07 到 0.9`); });
    if (geared[0] < .6) bad.push(`穿好护具后首领只打掉 ${geared[0]} 管血，太轻松`);
    // 这里的人只闪一半招、随手放武学。侠客难度不该让他过关，会看招的人能不能过由「看招与乱打」检查
    if (mid[1] > N / 3) bad.push(`侠客难度随便打首领也赢了 ${mid[1]} 场，太容易`);
    if (easy[1] < N) bad.push(`闲游难度也会输 ${N - easy[1]} 场`);
    if (!(easy[1] >= mid[1] + 3 && high[1] <= mid[1] && high[2] > mid[2] + .05)) bad.push('三档难度拉不开');
  } finally { Math.random = rnd; ui.set.diff = diff; g.keys.clear(); g.mouse.l = false; }
  return bad;
}
