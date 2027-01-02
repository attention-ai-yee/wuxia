// 三家争营：推演平衡、每件事每种选择的结果、营地换人、重读不变。
export function realmBalance({ J, full }) {
  const { REALM: M } = J(), bad = [], { nextXun, ensureRealm, forceOf } = M;
  const ids = ['escort', 'fort', 'poison'], seen = {}, changes = [];
  let allThree = 0, turns = 0, idle = 0;
  const share = { escort: 0, fort: 0, poison: 0 };
  for (let n = 0; n < 200; n++) {
    const s = full({ main: 3 }); ensureRealm(s).seed = 7919 * n + 13;
    let hold = 0, moved = 0, was = '';
    for (let x = 0; x < 60; x++) {
      nextXun(s); turns++;
      const c = Object.values(s.realm.camp), now = c.join(); if (was && now !== was) moved++; was = now;
      if (c.some(v => !v)) bad.push('翻旬以后还有空营');
      for (const v of c) share[v]++;
      hold = new Set(c).size === 1 ? hold + 1 : 0; allThree = Math.max(allThree, hold);
      if (!s.realm.events.length) idle++;
      if (s.realm.events.length > 2 || new Set(s.realm.events.map(e => e.map)).size !== s.realm.events.length) bad.push('同一旬事太多或挤在一张图');
      for (const e of s.realm.events) seen[e.id] = (seen[e.id] || 0) + 1;
      for (const f of ids) { const v = forceOf(s, f); if (!(v >= 5 && v <= 95)) bad.push(`${f} 强弱失控 ${v}`); }
      if (bad.length > 4) return bad;
    }
    changes.push(moved);
  }
  const total = turns * 3; for (const f of ids) { const k = share[f] / total; if (k < .15 || k > .55) bad.push(`${f} 占营 ${(k * 100).toFixed(0)}%，一家独大或没了影`); }
  if (allThree > 1) bad.push(`一家连占三处 ${allThree} 旬`);
  const mean = changes.reduce((a, b) => a + b) / changes.length; if (mean < 8) bad.push(`六十旬平均只换手 ${mean.toFixed(1)} 次`);
  if (idle / turns > .25) bad.push(`没有事的旬太多 ${(idle / turns * 100).toFixed(0)}%`);
  for (const id of ['seize', 'mine', 'herb', 'captive', 'well', 'ring']) if (!seen[id]) bad.push('推演里没出现过 ' + id);
  globalThis.__realm = { share, allThree, mean, idle: idle / turns, seen };
  return bad;
}

/** 每件事、每个选择都在游戏里走一遍，按真实的对话与战斗结算 */
export function realmEvents({ J, begin, full, steps }) {
  const { game: g, ui, REALM: M } = J(), bad = [], { EVENTS, CAMPS } = M;
  const kill = pick => { for (const f of [...g.foes]) if (!f.dead && pick(f)) g.killFoe(f, { type: 'sword', mul: 1 }); };
  const PARTY = {
    seize: { a: 'escort', b: 'fort', site: 'zhuzhai', map: 'grove' }, mine: { a: 'fort', b: 'poison', site: 'kuang', map: 'fort' },
    herb: { a: 'escort', b: 'poison', site: 'wudu', map: 'valley' }, captive: { a: 'escort', b: 'poison', site: 'wudu', map: 'valley' },
    well: { a: 'escort', b: 'poison', map: 'town' }, parley: { a: 'escort', b: 'fort', map: 'town' }, mercy: { a: 'fort', b: 'fort', site: 'kuang', map: 'fort' },
    bounty: { a: 'fort', b: 'escort', map: 'fort' }, cargo: { a: 'fort', b: 'escort', map: 'grove' }, ring: { a: 'poison', b: 'fort', site: 'kuang', map: 'fort' },
  };
  const pick = word => {
    for (let i = 0; i < 20 && !ui.dlg?.querySelector('.ch button'); i++) ui.dlgNext?.();
    const b = [...(ui.dlg?.querySelectorAll('.ch button') || [])].find(q => q.textContent.startsWith(word)); b?.click(); return !!b;
  };
  const near = a => { g.place(g.player, a.x, a.z + 1); g.foes = g.foes.filter(f => f.site || f.realm); steps(2); };
  for (const [id, d] of Object.entries(EVENTS)) d.choices.forEach((c, i) => (c.clues ? d.verdict : [c]).forEach((v, k) => {
    const s = full({ main: 9, lv: 12, map: PARTY[id].map, side: Object.fromEntries(['letter'].map(q => [q, { done: true }])) }), name = `${d.title}·${c.text(PARTY[id], { amends: () => 60 })}${c.clues ? '·' + v.text() : ''}`;
    M.ensureRealm(s); s.realm.told = { poison: 1, fort: 1 }; s.realm.seed = 5; s.realm.grudge.fort = 5; s.realm.bond = { escort: 3, fort: 0, poison: 0 };
    s.realm.events = [{ id, salt: 1, ...PARTY[id] }];
    begin(s); g.scenes.off = true; g.quests.update = () => {}; steps(2);
    try {
      const man = g.realm.people.find(a => a.event); if (!man) return void bad.push(name + ' 来人没到');
      if (!g.walkable(man.x, man.z) || g.solidAt(man.x, man.z)) bad.push(name + ' 来人站不住');
      near(man); if (g.near?.t !== 'realm') return void bad.push(name + ' 走近没有提示 ' + g.near?.t);
      const silver = s.silver, log = s.realm.log.length, before = JSON.stringify([s.realm, s.road.power]);
      g.interact(); if (!pick(c.text(PARTY[id], { amends: () => M.amendsPrice(s, PARTY[id].a) }))) return void bad.push(name + ' 对话里没有这个选择');
      if (c.need && s.silver > silver - c.need.silver + 200) bad.push(name + ' 没有收钱');
      if (c.assault) {
        if (!g.realm.allies.length) bad.push(name + ' 没有帮手'); const mine = f => f.site === PARTY[id].site;
        if (!g.foes.some(mine)) bad.push(name + ' 营里没有守军'); steps(20); kill(mine); steps(3);
      }
      for (let w = 0; c.fight && w < 4; w++) { if (!w && !g.foes.some(f => f.realm)) bad.push(name + ' 没有人动手'); steps(5); kill(f => f.realm); steps(3); }
      if (c.clues) for (let n = 0; n < 3; n++) {
        const spot = g.realm.people.find(a => a.clue); if (!spot) return void bad.push(name + ` 没有第 ${n + 1} 处线索`);
        near(spot); if (g.near?.t !== 'realm') return void bad.push(name + ' 线索走近没有提示 ' + spot.name); g.interact();
        if (n === 2) { if (!pick(v.text())) bad.push(name + ' 没有处置的选择'); } else { for (let q = 0; q < 8 && ui.dlg; q++) ui.dlgNext?.(); }
      }
      if (s.realm.events.length) bad.push(name + ' 没有了结');
      if (s.realm.log.length <= log || JSON.stringify([s.realm, s.road.power]) === before) bad.push(name + ' 江湖没有变化');
      const want = c.assault || id === 'ring' && i === 0; if (want) { const o = c.out(PARTY[id], M.view(s, 1)), to = o.camp === null ? null : PARTY[id][o.camp]; if (s.realm.camp[PARTY[id].site] !== to) bad.push(name + ' 营地没有换主'); }
      if (Object.values(s.realm.bond).some(n => n < 0) || ['escort', 'poison'].some(f => s.realm.grudge[f] < 0) || M.grudgeOf(s, 'fort') < 0) bad.push(name + ' 人情成了负数');
    } finally { delete g.quests.update; ui.dlg?.remove(); ui.dlg = null; g.paused = false; g.cine = false; }
  }));

  // 同一处竹寨，三家各有各的样子；等级不变。
  const kinds = [], levels = [];
  for (const who of ['fort', 'escort', 'poison']) {
    const s = full({ main: 9, map: 'grove' }); M.ensureRealm(s).camp.zhuzhai = who; begin(s);
    const foes = g.foes.filter(f => f.site === 'zhuzhai'); kinds.push(foes.map(f => f.kind).sort().join() || 'friends ' + g.realm.people.filter(a => !a.event).length); if (foes.length) levels.push(Math.max(...foes.map(f => f.lv)));
    if (who === 'escort') {
      const k = g.realm.people.find(a => a.keeper); if (!k) bad.push('镖局占的营地没有人接待');
      else { near(k); g.interact(); if (!pick('买一份')) bad.push('镖局营地没有货'); if (s.realm.bought.escort !== s.realm.xun) bad.push('买货没有记账'); }
      ui.dlg?.remove(); ui.dlg = null; g.paused = false;
    }
  }
  if (new Set(kinds).size !== 3) bad.push('竹寨换了主人却没有变样 ' + kinds); if (new Set(levels).size !== 1) bad.push('换主以后敌人等级变了 ' + levels);

  // 自己挑了营地：空着，原主记仇；不换图不换旬；读档重来，结果一样。
  const s = full({ main: 9, map: 'grove' }); M.ensureRealm(s).seed = 99; s.realm.told = { poison: 1, fort: 1 }; begin(s); g.scenes.off = true; steps(2);
  const sore = M.grudgeOf(s, 'fort'); kill(f => f.site === 'zhuzhai'); steps(3);
  if (s.realm.camp.zhuzhai !== null || M.grudgeOf(s, 'fort') !== sore + 1) bad.push('挑了营地没有空出来，或原主不记仇');
  s.realm.time = 1e4; steps(60); if (s.realm.xun !== 1) bad.push('没换图就翻了旬');
  const copy = structuredClone(s); M.turnPage(g); const first = JSON.stringify(s.realm); const was = g.save; g.save = copy; M.turnPage(g); if (JSON.stringify(copy.realm) !== first) bad.push('读档重来，翻旬的结果变了'); g.save = was;
  if (s.realm.xun !== 2 || !s.realm.camp.zhuzhai) bad.push('翻旬以后竹寨还空着'); if (!s.realm.events.some(e => e.id === 'mercy')) bad.push('打散头目以后没有下文');
  // 赔礼一次比一次贵
  const p1 = M.amendsPrice(s, 'fort'); M.makeAmends(g, 'fort'); if (M.amendsPrice(s, 'fort') <= p1) bad.push('赔礼没有越来越贵');
  // 主线换当家只算一次
  const t = full({ main: 10, map: 'grove', flags: { spare: 1 } }); begin(t); steps(3); const pw = t.road.power.join(); steps(30); if (!t.realm.told.fort || t.road.power.join() !== pw) bad.push('雷震天之后的变化没有算，或算了不止一次');
  void CAMPS; return bad;
}

/** 风闻窗口与舆图：有事件、有归属、能标路、能赔礼 */
export function realmPanel({ J, begin, full }) {
  const { game: g, ui, REALM: M } = J(), bad = [];
  const s = full({ main: 9, map: 'grove' }); M.ensureRealm(s); s.realm.grudge.poison = 3;
  s.realm.events = [{ id: 'seize', salt: 1, a: 'escort', b: 'fort', site: 'zhuzhai', map: 'grove' }, { id: 'well', salt: 5, a: 'escort', b: 'poison', map: 'town' }]; begin(s);
  ui.roadNews(); const q = k => [...ui.win.querySelectorAll(k)];
  if (q('.realm-events article').length !== 2 || q('.realm-houses article').length !== 3) bad.push('风声页缺事件或缺一家');
  const body = ui.win.querySelector('.body'); if (body && body.scrollWidth > body.clientWidth + 1) bad.push('风声页横向放不下');
  const pay = q('.realm-houses button')[0], silver = s.silver; pay?.click(); if (!pay || s.silver >= silver) bad.push('不能赔礼');
  q('.realm-events button')[0].click(); if (g.pin?.id !== 'realm-seize' || ui.win) bad.push('标不出来人的位置');
  ui.atlas(); if (!q('.pin-realm').some(e => e.textContent.includes('竹寨：赤沙寨'))) bad.push('舆图没有写营地归谁'); ui.close();
  return bad;
}
