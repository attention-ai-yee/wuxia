// 武学从哪里来、一招能打多重，以及套路与拖动换位
const POWER = { skill: 8, ult: 13 };   // 对单个敌人，一招最多打出几倍攻击
const SOURCE = { luohan: 1 };

export function arts({ J, begin, full, steps }) {
  const { game: g, ui, view, makeFoe, SKILLS, INNER } = J(), bad = [], check = (ok, m) => { if (!ok) bad.push(m); };
  // 开局逛遍所有人物的买卖，一门武学、内功都买不到
  const poor = () => full({ main: 0, silver: 99999, skills: { luohan: 1 }, inners: { chunyang: 1 }, inner: 'chunyang', slots: ['luohan'] });
  for (const map of ['town', 'valley', 'temple', 'wudang']) {
    begin(poor()); g.enter(map);
    for (const n of g.npcs.filter(q => q.talk)) for (let k = 0; k < 12; k++) {
      ui.close(); ui.dlg?.remove(); ui.dlg = null; g.save.main = 0;
      g.near = { t: 'npc', o: n }; g.interact();
      for (let i = 0; ui.dlg && !ui.dlg.querySelector('.ch button') && i < 30; i++) ui.dlgNext();
      const c = ui.dlg?.querySelectorAll('.ch button')[k]; if (!c || /论剑|比试|歇一晚|护镖/.test(c.textContent)) continue;
      c.click(); for (let i = 0; ui.win && i < 12; i++) { const q = ui.win.querySelectorAll('button')[i]; if (q && !q.disabled) q.click(); }
    }
    const got = [...Object.keys(g.save.skills), ...Object.keys(g.save.inners)].filter(k => !['luohan', 'chunyang'].includes(k));
    check(!got.length, `${map} 开局就能得到 ${got}`);
  }
  for (const [k, d] of Object.entries(SKILLS)) check(SOURCE[k] || d.src, k + ' 没写来历');
  // 单招强度：不带护具、不计会心
  const set = o => { begin(full({ map: 'grove', skills: Object.fromEntries(Object.keys(SKILLS).map(k => [k, 1])), weapons: { fist: 0, iron: 0, wild: 0 }, jades: [], ...o })); const p = g.player; g.place(p, -17, -11); const f = makeFoe('brute', p.x + 2.2, p.z, 1, { stun: 99 }); f.hp = f.maxHp = 1e6; f.armor = f.block = 0; f.poise = f.poiseV = 1e9; g.foes = [f]; const q = view.project(f.x, .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y; g.stats.crit = 0; p.inv = 9; return f; };
  const run = f => { steps(330, () => { f.stun = 9; f.frozen = 0; g.stats.crit = 0; g.player.inv = 1; }); return (1e6 - f.hp) / g.stats.atk; };
  // 独孤九剑自带会心，随机数固定在中间，量的是平常一招，不看运气
  const max = {}, random = Math.random; Math.random = () => .5;
  try {
  for (const inner of Object.keys(INNER)) for (const id of Object.keys(SKILLS)) { const f = set({ inner, slots: [id] }); g.player.qi = 999; g.cast(0); const v = run(f); if (v > (max[id] || 0)) max[id] = +v.toFixed(1); if (v > POWER.skill) bad.push(`${inner}+${id} 一招打出 ${v.toFixed(1)} 倍攻击，上限 ${POWER.skill}`); }
  for (const weapon of ['fist', 'iron', 'wild']) { const f = set({ weapon, armed: weapon !== 'fist', inner: 'chunyang' }); g.player.rage = 100; g.ult(); const v = run(f); check(v < POWER.ult, `${weapon} 绝技打出 ${v.toFixed(1)} 倍攻击，上限 ${POWER.ult}`); }
  } finally { Math.random = random; }
  window.__power = max;
  return bad;
}

export function sets({ J, begin, full, steps }) {
  const { game: g, ui } = J(), bad = [], check = (ok, m) => { if (!ok) bad.push(m); }, s = () => g.save;
  // 0.10 的旧档只有五格、没有套路
  begin(full()); check(s().slots.length === 6 && s().sets.list.length === 3, '旧存档没有补到六格三组');
  ui.open('arts');
  const row = i => ui.win.querySelectorAll('.set-tab')[i], slot = i => ui.win.querySelector(`.sl[data-i="${i}"]`);
  const drag = (from, to) => {
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), at = (r, type) => new PointerEvent(type, { bubbles: true, button: 0, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 });
    from.dispatchEvent(at(a, 'pointerdown')); dispatchEvent(at(b, 'pointermove')); dispatchEvent(at(b, 'pointerup'));
  };
  const [a, b] = s().slots; drag(slot(0), slot(1));
  check(s().slots[0] === b && s().slots[1] === a, '按住拖动没有换位');
  drag(slot(0), slot(5)); check(s().slots[5] === b && !s().slots[0], '拖到空格没有挪过去');
  drag(slot(5), ui.win.querySelector('.cols h3')); check(!s().slots.includes(b), '拖出栏外没有卸下');
  const first = [...s().slots], inner = s().inner;
  row(1).click(); check(s().sets.at === 1, '没有新建套路二');
  s().inner = 'jiuyin'; s().slots = ['liumai', 'huayu', null, null, null, null]; s().weapon = 'wild'; s().armed = false; g.calc(); ui.close();
  g.player.act = null; g.press('KeyC'); steps(2);
  check(s().sets.at === 0 && s().inner === inner && s().slots.join() === first.join(), '按 C 没有整套换回');
  steps(30); g.press('KeyC'); steps(2);
  check(s().inner === 'jiuyin' && s().slots[0] === 'liumai' && s().weapon === 'wild', '套路二没有记住内功、武学和兵器');
  g.persist(true); begin(JSON.parse(localStorage.getItem('jianyin25-3')));
  check(s().sets.at === 1 && s().sets.list[0].inner === inner, '读档后套路丢失');
  s().slots[5] = 'luohan'; g.player.cds = {}; g.player.qi = 99; g.player.act = null; g.press('Digit6'); steps(2); check(g.player.cds.luohan > 0, '第六格按键没有出招');
  return bad;
}
