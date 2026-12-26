// 江湖阅历检查：七图进度、全局四十条事迹全部可达成、满图与十条阶梯奖赏不重复发、称号不加属性、1024×600 放得下

export async function deeds({ J, begin, full }) {
  const { game: g, ui, view, hud, DEED_DATA: D, DEED_SYS: S, ENCOUNTERS: E, FISHING: F, SIDE, RESO, HERB_KINDS } = J(), bad = [];
  const check = (ok, m) => { if (!ok) bad.push(m); };

  // 1. 事迹数量与四分类均衡
  check(D.DEEDS.length === 40, `全局事迹应为 40 条，实际 ${D.DEEDS.length}`);
  for (const [cat] of D.DEED_CATS) {
    const n = D.DEEDS.filter(x => x.cat === cat).length;
    check(n === 10, `${cat} 分类事迹应为 10 条，实际 ${n}`);
  }

  // 2. 构造达成全部 40 条事迹 + 七图走满的状态，逐条校验均可达成且奖赏不重复发
  const allMaps = ['town', 'grove', 'valley', 'fort', 'temple', 'wudang', 'snow'];
  for (const m of allMaps) { const q = J().makeMap(m), t = D.MAP_META[m]; check(q.chests.map(c => c.id).join() === t.chests.join() && q.herbs.length === t.herbs, `${m} 阅历登记的木匣或药丛和地图对不上`); }
  const flags = { granny: 1 };
  for (const m of allMaps) for (const cid of D.MAP_META[m].chests) flags['chest_' + cid] = 1;
  const sideDone = Object.fromEntries(Object.keys(SIDE).map(id => [id, { step: 9, count: 0, done: true }]));
  const encDone = Object.fromEntries(E.ENCOUNTERS.map(e => [e.id, { choice: 0, at: 1 }]));
  const marks = {};
  const herbs = {};
  for (const m of allMaps) {
    for (const lm of D.MAP_META[m].landmarks) marks[lm.id] = 1;
    for (let i = 0; i < D.MAP_META[m].herbs; i++) herbs[`${m}:${i}`] = 1;
  }
  const bossBook = Object.fromEntries(['ghost', 'duniang', 'chief', 'luohan', 'xie', 'master'].map(k => [k, { at: 'town', wins: 3 }]));
  const links = Object.fromEntries(Object.keys(RESO).slice(0, 6).map(k => [k, 1]));
  const people = Object.fromEntries(Object.keys(J().STORY.NPC).slice(0, 10).map(k => [k, 'town']));
  const fishCaught = Object.fromEntries(Object.keys(F.FISH).slice(0, 12).map(k => [k, 1]));
  fishCaught.town_silver = 1;
  const finishers = Object.fromEntries(Object.keys(J().COMBOS.FINISH).map(k => [k, 1]));
  const pairs = Object.fromEntries(Object.keys(J().COMBOS.PAIRS).map(k => [k, 1]));
  const herbKinds = Object.fromEntries(HERB_KINDS.map(k => [k, 1]));

  begin(full({
    map: 'town', lv: 16, main: 17, silver: 1500, sp: 0, escorts: 2, arenaBest: 12,
    seen: [...allMaps], flags, side: sideDone,
    weapons: { fist: 0, iron: 2, wild: 1, hunt: 1, sand: 1, heaven: 1 },
    meds: { pill2: 2 },
    sets: { at: 0, list: [{ inner: 'yijin', slots: ['luohan'], weapon: 'iron', armed: true }, { inner: 'chunyang', slots: ['saotang'], weapon: 'iron', armed: true }, { inner: 'zixia', slots: ['dianxue'], weapon: 'iron', armed: true }] },
    book: { foes: bossBook, links, people },
    enc: { done: encDone, rep: {}, visits: 5, chain: {} },
    fish: { bag: {}, caught: fishCaught, meal: null },
    deeds: {
      done: {}, maps: {}, tiers: {}, marks, herbs, titles: [], title: null, dyes: [], dye: null,
      stat: { kills: 35, parries: 6, perfectBoss: 1, finishers, pairs, herbKinds, maxFightFinishes: 3, bounties: 1, fishCaught: 12, meals: 1, forged: 1, crafted: 1 },
    },
  }));

  S.syncDeeds(g);
  const d = g.save.deeds;
  for (const item of D.DEEDS) {
    check(!!d.done[item.id], `事迹「${item.name}」(${item.id}) 未达成`);
  }
  for (const m of allMaps) {
    const p = S.mapProgress(g.save, m);
    check(p.full && p.pct === 100, `地图 ${m} 未显示走满`);
    check(!!d.maps[m], `地图 ${m} 满探索未发奖`);
  }
  for (const t of D.DEED_TIERS) {
    check(!!d.tiers[t.need], `满 ${t.need} 条事迹阶梯奖未发放`);
  }

  // 不重复发奖
  const spAfter = g.save.sp, titlesAfter = d.titles.length, dyesAfter = d.dyes.length;
  check(spAfter === 7 + 6, `满图与四档奖赏总修为应为 13，实际 ${spAfter}`);
  S.syncDeeds(g);
  check(g.save.sp === spAfter && d.titles.length === titlesAfter && d.dyes.length === dyesAfter, '重复核对阅历时重复发奖了');

  // 称号与衣服颜色不加属性
  const st0 = JSON.stringify(g.stats);
  d.title = d.titles[0];
  d.dye = d.dyes[0];
  g.calc();
  check(JSON.stringify(g.stats) === st0, '佩戴称号或衣服颜色改变了战斗属性');
  check(Array.isArray(g.player.dye), '换衣服颜色未同步到主角染色');

  // 3. 最小窗口 1024×600 下见闻录「阅历」页不溢出，且未满图时给出尚缺类别但不写坐标
  begin(full({ map: 'town', main: 5, flags: {}, side: {}, deeds: null }));
  if (typeof window.__setViewport === 'function') {
    try {
      await window.__setViewport(1024, 600);
      view.resize(); hud.resize();
      ui.open('notebook');
      const tab = ui.win.querySelector('[data-book="deeds"]');
      check(!!tab, '见闻录缺少阅历页签');
      tab?.click();
      const win = ui.win.querySelector('.win');
      const r = win.getBoundingClientRect();
      check(r.left >= -2 && r.top >= -2 && r.right <= 1026 && r.bottom <= 602, `1024×600 下阅历窗口溢出 (${Math.round(r.right)}x${Math.round(r.bottom)})`);
      ui.win.querySelector('[data-note="map:grove"]')?.click();
      const txt = ui.win.querySelector('.note-body')?.textContent || '';
      check(txt.includes('尚缺：') && !txt.includes('-42.6'), '地图阅历未标尚缺类别或泄露了坐标');
      ui.win.querySelector('[data-note="cat:combat"]')?.click();
      check(ui.win.querySelectorAll('.deed-row').length === 10, '分类事迹未列出 10 条');
      ui.close();
    } finally {
      await window.__setViewport(640, 360);
      view.resize(); hud.resize();
    }
  }
  return bad;
}
