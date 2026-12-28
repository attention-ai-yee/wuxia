// 小兵群的底线：贴着人乱打要吃大亏，看见闪光才应对的人能稳赢。
// 听竹林是第一张野外图，放得温和，新手乱打也走得下去。
export const MOBS = [
  ['grove', 3, 4, ['thug', 'thug', 'archer', 'thug'], ['saotang', 'luohan', 'dianxue', 'chaoshui']],
  ['valley', 7, 8, ['poison', 'thug', 'archer', 'thug'], ['saotang', 'luohan', 'chaoshui', 'dianxue', 'tieshan']],
  ['fort', 10, 12, ['blade', 'blade', 'archer', 'brute'], ['saotang', 'luohan', 'chaoshui', 'tieshan', 'qinna']],
  ['temple', 12, 15, ['monk', 'monk', 'thug', 'brute'], ['saotang', 'luohan', 'dianxue', 'chaoshui', 'tieshan', 'qinna']],
  ['wudang', 15, 19, ['disciple', 'disciple', 'monk', 'assassin'], ['dianxue', 'jingang', 'tieshan', 'qinna', 'taiji', 'xianglong', 'jinzhong']],
  ['snow', 16, 23, ['blood', 'blood', 'assassin', 'archer', 'blood'], ['dianxue', 'jingang', 'tieshan', 'qinna', 'taiji', 'xianglong', 'jinzhong']],
];

/** 乱打 mash 只管往上凑；会打 read 看闪光应对、按破绽接招。同一身装备和药 */
export function brawl({ J, begin, full }, [map, main, lv, kinds, slots], style, n, trait) {
  const { game: g, ui, view, makeFoe, rng, closerChoices, RULES, COMBOS } = J();
  const k = Math.min(4, 1 + Math.floor(lv / 5)), late = lv > 11, input = rng(71 + n), read = style === 'read';
  Math.random = rng(300 + n);
  begin(full({ map, main, lv, gear: null, pill: 2, meds: lv < 6 ? {} : { [lv < 12 ? 'pill2' : 'pill3']: 1 },
    slots: [...slots], skills: Object.fromEntries(slots.map(s => [s, k])),
    inners: { [late ? 'yijin' : 'chunyang']: 1 }, inner: late ? 'yijin' : 'chunyang',
    weapons: { fist: 0, iron: k }, jades: [] }));
  const p = g.player, b = g.map.boss;
  g.place(p, b.x, b.z + 5); g.boss = null; p.hp = g.stats.maxHp; g.taken = 0;
  g.foes = kinds.map((q, i) => {
    const f = makeFoe(q, b.x + (i - (kinds.length - 1) / 2) * 1.6, b.z, RULES.foeLevel(g.map.lv) + (i % 2), { base: g.map.lv, aggro: true, seen: 99, leashless: true });
    if (trait) g.promote(f, trait);
    g.place(f, f.x, f.z);
    return f;
  });
  const all = g.foes, dt = 1 / 60, seen = new Map();
  let t = 0, think = 0, plan = null, hold = 0;
  const walk = (x, z) => {
    if (Math.abs(x) > .35) g.keys.add(x > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(z) > .35) g.keys.add(z > 0 ? 'KeyS' : 'KeyW');
  };
  while (t < 120 && p.hp > 0 && all.some(f => !f.dead)) {
    t += dt; ui.close(); ui.dlg?.remove(); ui.dlg = null; g.cine = g.paused = false;
    const live = g.foes.filter(q => !q.dead), far = q => Math.hypot(q.x - p.x, q.z - p.z);
    if (!live.length) break;
    const foe = live.reduce((a, q) => far(q) < far(a) ? q : a), d = far(foe);
    const at = plan?.e && !plan.e.dead && plan.t < .1 ? plan.e : foe, q = view.project(at.x, (at.gy || 0) + .6, at.z);
    g.mouse.x = q.x; g.mouse.y = q.y; g.keys.clear(); g.mouse.l = false;
    if ((hold -= dt) <= 0) g.mouse.r = false;
    if (read) for (const e of live) {
      const a = e.act, id = a && a.cue ? (a.followCue ?? -1) : null;
      const reach = { charge: 7, shoot: 9, fan: 6, snare: 7 }[a?.m.t] || 4.2;
      if (id === null || seen.get(a) === id || far(e) > reach) continue;
      seen.set(a, id);
      if (input() < .85 && !plan) plan = { t: .07 + input() * .05, e, dash: ['slam', 'snare'].includes(a.m.t) || p.parryCd > .1 };
    }
    if (plan && (plan.t -= dt) <= 0) {
      const side = p.x > plan.e.x ? 1 : -1;
      if (p.dashN > 0 && (plan.dash || (p.act && !p.act.super))) { walk(side, .5); g.dash(); }
      else { g.mouse.r = true; hold = .16; }
      plan = null;
    }
    if (hold > 0) { g.update(dt); continue; }
    if (p.hp < g.stats.maxHp * (read ? .45 : .35)) g.drink();
    if ((think -= dt) <= 0 && d < 4.8 && g.canAct()) {
      think = read ? .22 + input() * .25 : .5 + input() * .8;
      if (read) {
        const c = closerChoices(g).find(c => c.ready);
        if (c) g.pressClose(c.idx);
        else {
          const i = slots.findIndex(id => COMBOS.MAKE[id] && !(p.cds[id] > 0));
          const j = slots.findIndex(id => ['xianglong', 'tieshan', 'jinzhong', 'jingang'].includes(id) && !(p.cds[id] > 0));
          if (i >= 0) g.cast(i); else if (j >= 0) g.cast(j);
        }
      } else g.cast(input() * slots.length | 0);
    }
    if (d > 2.3) walk(foe.x - p.x, foe.z - p.z); else g.mouse.l = true;
    g.update(dt);
  }
  g.mouse.r = g.mouse.l = false; g.keys.clear();
  return { t, win: p.hp > 0 && all.every(f => f.dead), taken: g.taken / g.stats.maxHp };
}

const N = 12;
export function round(ctx, row, style) {
  let win = 0, taken = 0, t = 0;
  for (let n = 0; n < N; n++) { const r = brawl(ctx, row, style, n); win += r.win; taken += r.taken / N; t += r.t / N; }
  return [win, +taken.toFixed(2), +t.toFixed(0)];
}

/** 每张图 [乱打至少掉几管血, 至多几管, 乱打最多赢几场] */
const LIMIT = { grove: [.25, .6, 12], valley: [.35, .9, 12], fort: [.55, 1.2, 12], temple: [.9, 2, 10], wudang: [.9, 2, 10], snow: [1, 2.5, 6] };

export function mobWit(ctx) {
  const { J, begin, full, steps } = ctx, { game: g, ui, makeFoe, RULES } = J(), bad = [], rnd = Math.random, diff = ui.set.diff;
  const check = (ok, m) => { if (!ok) bad.push(m); }, log = [];
  try {
    ui.set.diff = 1;
    for (const row of MOBS) {
      const [mw, mt] = round(ctx, row, 'mash'), [rw, rt] = round(ctx, row, 'read'), [lo, hi, most] = LIMIT[row[0]];
      log.push([row[0], mw, mt, rw, rt]);
      check(mt >= lo && mt <= hi, `${row[0]} 乱打掉 ${mt} 管血，应在 ${lo} 到 ${hi}`);
      check(mw <= most, `${row[0]} 乱打 ${N} 场还赢 ${mw} 场`);
      check(rw >= N - 1, `${row[0]} 会应对的只赢 ${rw} 场`);
      check(rt < mt * .7, `${row[0]} 看招没有少挨打，${rt} 对 ${mt}`);
    }
    const [novice] = round(ctx, ['grove', 1, 1, ['thug', 'thug'], ['saotang', 'luohan']], 'mash');
    check(novice === N, `初入听竹林乱打也该过得去，只赢 ${novice} 场`);

    // 单挑精英：只闪一半、乱放武学的打不稳，看招应对的该拿得下
    for (const trait of ['armour', 'quick', 'fire', 'frost', 'lead', 'stand']) {
      const row = ['fort', 9, 10, ['brute'], ['saotang', 'luohan', 'chaoshui', 'tieshan', 'qinna']], tally = { mash: 0, read: 0 };
      for (let n = 0; n < 6; n++) for (const style in tally) tally[style] += brawl(ctx, row, style, n, trait).win;
      log.push([trait, tally.mash, tally.read]);
      check(tally.read >= 5, `精英 ${trait} 会应对的 6 场只赢 ${tally.read} 场`);
    }

    // 闲招各有独到用处
    Math.random = () => .5;
    const setup = (id, kind, dx, extra = {}) => {
      begin(full({ map: 'fort', slots: [id], skills: { [id]: 1 }, inner: 'chunyang', armed: false }));
      const p = g.player;
      g.initCombat(); g.place(p, -28, 1);
      const f = makeFoe(kind, p.x + dx, p.z, RULES.foeLevel(9), { hp: 1e6, maxHp: 1e6, poise: 1e6, poiseV: 1e6, aggro: true, seen: 99, leashless: true, ...extra });
      g.foes = [f]; Object.assign(p, { qi: 99, cds: {}, inv: 9, aim: 0, hurt: 0, act: null });
      steps(1);
      const q = g.view.project(f.x, (f.gy || 0) + .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y;
      return [p, f];
    };
    for (const [kind, t, stop] of [['archer', 'shoot', true], ['chief', 'summon', true], ['master', 'heal', true], ['chief', 'slam', false]]) {
      const [, f] = setup('feihuang', kind, 5), m = [...f.moves, ...(f.rage || [])].find(m => m.t === t);
      f.act = { m, t: 0, wind: 2, ang: Math.PI, n: 0, super: true };
      const a = f.act; g.cast(0); steps(50);
      check((f.act !== a) === stop, `飞蝗石${stop ? '没打断' : '误断了'}${f.name}的 ${t}`);
    }
    { const [p, f] = setup('lingbo', 'thug', 2.4, { stun: 30 }); g.keys.add('KeyD'); g.cast(0); steps(60); g.keys.clear(); check(f.mark?.k === 'off', '凌波擦身没有让人失衡'); void p; }
    { const [p, f] = setup('jinzhong', 'thug', 2, { stun: 30 }); g.cast(0); steps(30); g.bellBurst(); check(f.mark?.k === 'off', '金钟震荡没有让人失衡'); void p; }
    // 站桩按左键：小兵被打断一次后要还手或跳开
    { const [p, f] = setup('luohan', 'blade', 1.6); f.cds = [9, 9]; f.rest = 9; let away = false; g.mouse.l = true; for (let i = 0; i < 150; i++) { p.inv = 9; steps(1); away ||= !!f.act || Math.hypot(f.x - p.x, f.z - p.z) > 3; } g.mouse.l = false; check(away, '小兵被普攻压着打，不还手也不跳开'); }
  } finally { Math.random = rnd; ui.set.diff = diff; g.keys.clear(); g.mouse.l = g.mouse.r = false; g.foes = []; }
  console.log('小兵应对 ' + JSON.stringify(log));
  return bad;
}
