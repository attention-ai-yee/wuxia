// 剧情过场、抉择、闲话；人物走路上身稳不稳、转身会不会变薄

export function story({ J, begin, full }) {
  const { game: g, ui, FOES, STORY } = J(), { FATE, HALF, NEWS, SCENES, MAIN, NPC, talk } = STORY, bad = [], known = id => id === 'me' || NPC[id] || FOES[id];
  const skip = () => { for (let i = 0; ui.dlg && !ui.dlg.querySelector('.ch button') && i < 60; i++) ui.dlgNext(); };
  for (const [id, c] of Object.entries(SCENES)) for (const spare of [0, 1]) {
    begin(full({ main: c.main[0], map: c.map, flags: spare ? { spare } : {} })); g.foes = []; g.scenes.off = false;
    // 站到能触发的地方：沿地图找一个满足条件的点
    const { w, d } = g.map; let spot;
    for (let x = -w / 2 + 3; x < w / 2 && !spot; x += 3) for (let z = -d / 2 + 3; z < d / 2; z += 3) if (c.at({ x, z })) { spot = [x, z]; break; }
    if (!spot) { bad.push(`${id} 没有能触发的地方`); continue; }
    g.scenes.wait = 0; for (const k of Object.keys(SCENES)) if (k !== id) g.save.flags['sc_' + k] = 1;
    g.place(g.player, ...spot); g.player.act = null; const real = g.player.x; g.scenes.update(.3);
    if (!ui.dlg) { if (c.at(g.player)) bad.push(`${id} 没有出现（${real.toFixed(0)}）`); else g.scenes.play(id); }
    skip(); if (ui.dlg) bad.push(`${id} 说不完`); if (g.next && g.scenes.next()) bad.push(`${id} 会重复出现`);
    for (const p of typeof c.pages === 'function' ? c.pages(g) : c.pages) if (p.who && !known(p.who)) bad.push(`${id} 不认识 ${p.who}`);
  }
  for (const [kind, f] of Object.entries(FATE)) for (const [i, pick] of f.picks.entries()) {
    begin(full({ main: MAIN.findIndex(m => m.to === kind) })); let done = 0; g.scenes.fate(kind, () => done++); skip();
    const b = ui.dlg?.querySelectorAll('.ch button'); if (b?.length !== f.picks.length) { bad.push(`${kind} 没有给出选项`); continue; }
    b[i].click(); skip(); if (done !== 1) bad.push(`${kind} 选「${pick.text}」后没有继续`);
  }
  for (const homeEnd of [0, 1]) { begin(full({ main: MAIN.length - 1, flags: { homeEnd } })); const t = talk(g, 'keeper'); if (!t.done || t.pages.some(p => p.who && !known(p.who))) bad.push(`结局 ${homeEnd} 的对白不对`); }
  for (const k of Object.keys(HALF)) if (!FOES[k]?.boss) bad.push(`${k} 不是首领`);
  for (const k of Object.keys(NEWS)) if (!NPC[k]) bad.push(`${k} 不是镇上的人`);
  // 人物有话说：主要人物至少六组对话、路人闲话至少三十句、每个进度不空白且不连说三遍、陆书生传闻接上奇遇与钓鱼
  const { CHATTER } = J();
  const mainNpcs = ['keeper', 'elder', 'escortmaster', 'smith', 'scholar', 'granny', 'ferryman', 'board', 'doctor', 'duan', 'abbot', 'monk', 'taoist', 'arena'];
  for (const id of mainNpcs) {
    const groups = CHATTER.NPC_CHAT[id] || [];
    if (groups.length < 6) bad.push(`${id} 平时对话不足 6 组（只有 ${groups.length} 组）`);
  }
  const walkerLines = Object.values(CHATTER.WALKER_CHATS).flat().flat().filter(s => s && s.trim());
  if (new Set(walkerLines).size < 30) bad.push(`路人闲话不足 30 句（只有 ${new Set(walkerLines).size} 句）`);
  for (const prog of [0, 4, 8, 11, 14, 17]) {
    begin(full({ main: prog, map: 'town', escorts: 2, flags: { spare: 1, granny: 1 }, book: { foes: { ghost: { wins: 1 }, duniang: { wins: 1 }, luohan: { wins: 1 }, xie: { wins: 1 } }, people: {}, links: {} }, enc: { done: { g_peddler: { choice: 0, at: 1 } }, rep: {}, visits: 3, chain: { peddler_saved: 'yes' } }, fish: { bag: {}, caught: { town_crucian: 1, grove_chub: 1, valley_barbel: 1 }, meal: null } }));
    for (const id of mainNpcs) {
      const seen = [];
      for (let k = 0; k < 6; k++) {
        // 避开主线 talk 步，直接查平时对白
        const line = CHATTER.chatFor(id, g.save);
        if (!line || !line.trim() || /undefined|null|NaN/.test(line)) { bad.push(`进度 ${prog} ${id} 对话空白或异常`); break; }
        seen.push(line);
        if (seen.length >= 3 && seen.at(-1) === seen.at(-2) && seen.at(-2) === seen.at(-3)) {
          bad.push(`进度 ${prog} ${id} 连续三遍重复同一句：${line}`);
          break;
        }
      }
    }
  }
  // 陆书生传闻接上奇遇与钓鱼
  begin(full({ main: 12, map: 'town', enc: { done: {}, rep: {}, visits: 0, chain: {} }, fish: { bag: {}, caught: {}, meal: null } }));
  const rumours = [];
  for (let i = 0; i < 12; i++) { rumours.push(CHATTER.scholarRumour(g)); ui.dlg?.remove(); ui.dlg = null; }
  if (!rumours.some(r => r.includes('奇遇'))) bad.push('陆书生传闻未接上奇遇');
  if (!rumours.some(r => r.includes('垂钓') || r.includes('鱼'))) bad.push('陆书生传闻未接上钓鱼');
  begin(full()); return bad;
}

const HEAD = 6, SHOULDER = 14;   // 走一圈，头顶高低和肩膀左右最多移动这么多像素（人高约 290）
export function steady({ J }) {
  const { A, POSE } = J(), bad = [];
  for (const [name, m] of Object.entries(A.meta.char)) {
    const im = A.tex[name].image, c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true }); x.translate(0, im.height); x.scale(1, -1); x.drawImage(im, 0, 0);
    const cw = im.width / m.cols, ch = im.height / m.rows, P = POSE[name] || {}, sets = Object.fromEntries(['walk', 'warm', 'wfront', 'wback'].filter(k => Array.isArray(P[k])).map(k => [k, P[k]]));
    if (!sets.walk && m.walk) sets.walk = Array.from({ length: m.walk[1] }, (_, i) => m.walk[0] + i);
    for (const [k, frames] of Object.entries(sets)) {
      const q = frames.map(f => {
        const d = x.getImageData(f % m.cols * cw, Math.floor(f / m.cols) * ch, cw, ch).data, row = j => { let n = 0, s = 0; for (let i = 0; i < cw; i++) if (d[(j * cw + i) * 4 + 3] > 128) { n++; s += i; } return [n, s]; };
        let top = 0; while (row(top)[0] < 6) top++;
        let n = 0, s = 0; for (let j = top + 62; j < top + 84; j++) { const [a, b] = row(j); n += a; s += b; } return [top, s / n];
      }), span = i => Math.max(...q.map(v => v[i])) - Math.min(...q.map(v => v[i]));
      if (span(0) > HEAD) bad.push(`${name} ${k} 走路时头上下晃 ${span(0).toFixed(1)}`);
      if (span(1) > SHOULDER) bad.push(`${name} ${k} 走路时肩膀左右晃 ${span(1).toFixed(1)}`);
    }
  }
  return bad;
}

/** 来回转身时，每一帧画出来的宽度都一样 */
export function solid({ J, begin, full }) {
  const { game: g, view, tick } = J(), bad = [], raw = view.sprite, wide = new Set(); begin(full({ map: 'town' }));
  view.sprite = function (key, s) { if (key === 'hero') wide.add(Math.abs(s.w * s.face).toFixed(3)); return raw.call(this, key, s); };
  try { for (const k of ['KeyD', 'KeyA', 'KeyW', 'KeyD', 'KeyS', 'KeyA', 'KeyD', 'KeyS', 'KeyW']) { g.keys.clear(); g.keys.add(k); for (let i = 0; i < 9; i++) tick(1 / 60); } } finally { view.sprite = raw; g.keys.clear(); }
  if (wide.size !== 1) bad.push(`转身时人物宽度有 ${wide.size} 种：${[...wide].slice(0, 6)}`); return bad;
}
