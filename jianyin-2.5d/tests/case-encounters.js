// 奇遇检查：18 件一次性奇遇 + 6 件可反复奇遇（每次进图至多 1 位）；
// 全部位于远离大路、首领、怪堆与营地的清静路侧；逐件触发与全选项验证、读档去重、首领战隐身

function segDist(px, pz, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
    best = Math.min(best, Math.hypot(px - (ax + dx * t), pz - (az + dz * t)));
  }
  return best;
}

function reachable(g, tx, tz) {
  const S = .8, C = g.paths, p = g.player;
  const key = (i, j) => i * 1000 + j;
  const start = [Math.round(p.x / S), Math.round(p.z / S)];
  const goal = [Math.round(tx / S), Math.round(tz / S)];
  const seen = new Set([key(...start)]);
  const q = [start];
  while (q.length) {
    const [i, j] = q.shift();
    if (Math.hypot(i - goal[0], j - goal[1]) <= 2.2) return true;
    const y = C.cell(i, j) ?? p.gy;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
      if (!a && !c) continue;
      const ni = i + a, nj = j + c, k = key(ni, nj);
      if (seen.has(k)) continue;
      const h = C.cell(ni, nj);
      if (h === null || Math.abs(h - y) > .72) continue;
      seen.add(k);
      q.push([ni, nj]);
    }
  }
  return false;
}

export function encounters({ J, begin, full, steps }) {
  const { game: g, ui, ENCOUNTERS: E, ENC_SYS: S } = J(), bad = [];
  const check = (ok, m) => { if (!ok) bad.push(m); };
  const wildMaps = ['grove', 'valley', 'fort', 'temple', 'wudang', 'snow'];

  // 1. 数量、分布、后续、人数与报酬规范
  check(E.ENCOUNTER_RULE.perVisit === 1, `每次进图奇遇上限应为 1，实际 ${E.ENCOUNTER_RULE.perVisit}`);
  check(E.ENCOUNTERS.length === 18, `一次性奇遇应为 18 件，实际 ${E.ENCOUNTERS.length}`);
  check(E.REPEAT_ENCOUNTERS.length === 6, `可反复奇遇应为 6 件，实际 ${E.REPEAT_ENCOUNTERS.length}`);
  for (const m of wildMaps) {
    const n = E.ENCOUNTERS.filter(e => e.map === m).length;
    const rn = E.REPEAT_ENCOUNTERS.filter(e => e.map === m).length;
    check(n === 3 && rn === 1, `${m} 奇遇应为 3 一次 + 1 可反复，实际 ${n}+${rn}`);
  }
  const followUps = E.ENCOUNTERS.filter(e => e.followOf);
  check(followUps.length >= 8, `带后续奇遇不足 8 件（只有 ${followUps.length} 件）`);
  for (const e of E.ALL_ENCOUNTERS) {
    const cap = E.ENCOUNTER_RULE.capByMap[e.map] || 200;
    check(!!J().A.meta.char[e.sprite], `${e.id} 使用了不存在的立绘表 ${e.sprite}`);
    check(e.choices.length >= 2, `${e.id} 选项不足 2 个`);
    for (const ch of e.choices) {
      if (ch.fight) check(ch.fight.foes.length <= 4, `${e.id} 战斗人数超过 4 人`);
      if (ch.reward) {
        check(!ch.reward.book && !ch.reward.learn && !ch.reward.inner && !ch.reward.weapon, `${e.id} 不得奖励武学内功或兵器`);
        check((ch.reward.silver || 0) <= cap, `${e.id} 银两报酬 ${ch.reward.silver} 超过上限 ${cap}`);
      }
    }
  }

  // 2. 24 处奇遇位置可达性 + 远离大路、首领、怪堆、营地、桥头、出口、固定人物
  for (const m of wildMaps) {
    begin(full({ map: m, main: 17 }));
    check(g.encounters.length <= 1, `${m} 进图刷出了超过 1 位奇遇人物（${g.encounters.length}）`);
    const list = E.ALL_ENCOUNTERS.filter(e => e.map === m);
    for (const def of list) {
      const a = S.spawnEncounter(g, def);
      check(g.walkable(a.x, a.z), `${m}/${def.id} 落点 (${a.x.toFixed(1)},${a.z.toFixed(1)}) 不可行走`);
      check(reachable(g, a.x, a.z), `${m}/${def.id} 从入口走不到 (${a.x.toFixed(1)},${a.z.toFixed(1)})`);
      if (g.map.roads[0]) {
        const md = segDist(a.x, a.z, g.map.roads[0][0]) - g.map.roads[0][1] / 2;
        check(md >= 2.0, `${m}/${def.id} 站得离大路太近（距路边 ${md.toFixed(1)}m）`);
      }
      const ad = Math.min(...g.map.roads.map(([p, w]) => segDist(a.x, a.z, p) - w / 2));
      check(ad >= 1.5, `${m}/${def.id} 站在道路上（距路边 ${ad.toFixed(1)}m）`);
      if (g.map.boss) {
        const bd = Math.hypot(a.x - g.map.boss.x, a.z - g.map.boss.z);
        check(bd >= 20, `${m}/${def.id} 站得离首领太近（${bd.toFixed(1)}m）`);
      }
      for (const [, sx, sz] of g.map.spawns) {
        const sd = Math.hypot(a.x - sx, a.z - sz);
        check(sd >= 7, `${m}/${def.id} 站得离怪堆太近（${sd.toFixed(1)}m）`);
      }
      for (const c of g.map.camps || []) {
        const cd = Math.hypot(a.x - c.x, a.z - c.z);
        check(cd >= 14, `${m}/${def.id} 站得离营地太近（${cd.toFixed(1)}m）`);
      }
      for (const gd of g.map.guards || []) {
        const gdDist = Math.hypot(a.x - gd.x, a.z - gd.z);
        check(gdDist >= 11, `${m}/${def.id} 站得离守关强敌太近（${gdDist.toFixed(1)}m）`);
      }
      for (const ex of g.map.exits) check(Math.hypot(a.x - ex.x, a.z - ex.z) > 3, `${m}/${def.id} 挡住出口 ${ex.label}`);
      for (const n of g.map.npcs) if (n.id !== 'walker') check(Math.hypot(a.x - n.x, a.z - n.z) > 2.5, `${m}/${def.id} 挡住人物 ${n.id}`);
      for (const d of g.map.decks || []) {
        const hw = (d.axis === 'x' ? d.len : d.wid) / 2 + 1.5;
        const hd = (d.axis === 'x' ? d.wid : d.len) / 2 + 1.5;
        check(Math.abs(a.x - d.c[0]) > hw || Math.abs(a.z - d.c[1]) > hd, `${m}/${def.id} 挡在桥头`);
      }
    }
  }

  // 3. 18 件一次性奇遇逐件触发、每个选项全部走一遍
  const drainDlg = () => {
    for (let i = 0; i < 20 && ui.dlg; i++) ui.dlgNext?.();
  };
  for (const def of E.ENCOUNTERS) {
    for (let idx = 0; idx < def.choices.length; idx++) {
      begin(full({ map: def.map, main: 17, silver: 500, pill: 10, herbs: 10 }));
      g.foes = [];
      const actor = S.spawnEncounter(g, def);
      g.encounters = [actor];
      g.place(g.player, actor.x - 1.2, actor.z);
      const opened = S.triggerEncounter(g, actor);
      check(opened && !!ui.dlg, `${def.id} 选项 ${idx} 未弹出对话`);
      drainDlg();
      const btns = ui.dlg?.querySelectorAll('.ch button') || [];
      check(btns.length >= def.choices.length, `${def.id} 选项按钮数量不足`);
      btns[idx]?.click();
      drainDlg();
      if (def.choices[idx].fight) {
        check(!!g.activeEnc && g.activeEnc.foes.length <= 4, `${def.id} 选项 ${idx} 未刷出奇遇敌人`);
        for (const f of g.activeEnc.foes) f.dead = true;
        steps(2);
        drainDlg();
      }
      check(actor.resolved && !!g.save.enc?.done?.[def.id], `${def.id} 选项 ${idx} 完成后未记入存档`);
    }
  }

  // 4. 读档后已做奇遇不再出现；可反复奇遇按 repeatGap 间隔重出
  {
    begin(full({ map: 'grove', main: 17, silver: 500, pill: 10, herbs: 10 }));
    g.foes = [];
    const first = g.encounters[0];
    check(!!first, '进听竹林未刷出奇遇');
    if (first) {
      S.pickEncounterChoice(g, first, 0);
      drainDlg();
      if (g.activeEnc) { for (const f of g.activeEnc.foes) f.dead = true; steps(2); drainDlg(); }
      const doneId = first.id;
      g.persist(true);
      const saved = JSON.parse(localStorage.getItem('jianyin25-3'));
      begin(saved);
      check(!g.encounters.some(e => e.id === doneId), `读档后已做的奇遇 ${doneId} 再次出现`);
    }
    begin(full({
      map: 'grove', main: 17,
      enc: { done: Object.fromEntries(E.ENCOUNTERS.filter(e => e.map === 'grove').map(e => [e.id, { choice: 0, at: 1 }])), rep: {}, visits: 0, chain: {} },
    }));
    const repActor = g.encounters.find(e => e.enc.repeat);
    check(!!repActor, '一次性做完后未刷出可反复奇遇');
    if (repActor) {
      const repId = repActor.id, gap = E.ENCOUNTER_RULE.repeatGap;
      S.pickEncounterChoice(g, repActor, 0);
      drainDlg();
      for (let i = 1; i < gap; i++) {
        g.enter('grove');
        check(!g.encounters.some(e => e.id === repId), `可反复奇遇隔 ${i} 次进图就重出了`);
      }
      g.enter('grove');
      check(g.encounters.some(e => e.id === repId), `可反复奇遇隔满 ${gap} 次进图后未重新出现`);
    }
  }

  // 5. 战斗、首领、押镖、比试时不触发奇遇且首领/押镖期间退场隐身；救货郎后镇上杂货摊九折
  {
    begin(full({ map: 'grove', main: 17 }));
    const a = g.encounters[0];
    if (a) {
      check(S.encVisible(g), '平时奇遇人物未正常显示');
      g.boss = { dead: false };
      check(!S.encVisible(g), '首领在场时奇遇人物未隐去');
      check(!S.triggerEncounter(g, a), '有首领在场时触发了奇遇');
      g.boss = null;
      g.escort = { hp: 100 };
      check(!S.encVisible(g), '押镖时奇遇人物未隐去');
      check(!S.triggerEncounter(g, a), '押镖时触发了奇遇');
      g.escort = null;
      const f = g.foes[0];
      if (f) { f.aggro = true; f.dead = false; check(!S.triggerEncounter(g, a), '交战时触发了奇遇'); }
    }
    begin(full({ map: 'town', main: 17, enc: { done: { g_peddler: { choice: 0, at: 1 } }, rep: {}, visits: 1, chain: { peddler_saved: 'yes' } } }));
    ui.grocerShop();
    check(ui.win?.textContent.includes('九折'), '救下货郎后镇上杂货摊未享九折');
    ui.close();
  }

  return bad;
}
