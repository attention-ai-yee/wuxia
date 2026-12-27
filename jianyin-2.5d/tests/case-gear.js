// 护具、疗伤药、地图开放、主角上下走
export function gear({ J, begin, full }) {
  const { game: g, ui } = J(), bad = [], check = (v, m) => { if (!v) bad.push(m); };
  const card = text => [...ui.win.querySelectorAll('.r .card')].find(c => c.textContent.includes(text)), press = (box, text) => [...box.querySelectorAll('button')].find(b => b.textContent.includes(text)).click();
  // 旧行迹没有护具字段：补一身，不能读坏
  begin(full({ gear: undefined })); const s0 = g.save;
  check(Object.keys(s0.gear.on).length === 4, '旧行迹没有补上护具');
  begin(full({ ore: { shengtie: 9, shutie: 9, tuangang: 9, bintie: 9, niupi: 9, shengqi: 9, cansi: 9 } })); const s = g.save, base = { ...g.stats };
  // 首领必掉，而且先补空着的部位
  g.enter('fort'); for (let i = 0; i < 4; i++) { const f = g.foes.find(q => q.boss) || g.foes[0]; f.boss = true; f.dead = false; g.killFoe(f, {}); }
  check(g.loot.ground.length === 4 && !s.gear.bag.length, '四件首领奖励没有先留在地上');
  // 飞行 0.42 秒，落地再留半秒。走过四处落点也不能提前收走。
  const drops = [...g.loot.ground];
  for (let frame = 0; frame < 55; frame++) {
    const d = drops[frame - 30];
    if (d) g.place(g.player, d.x, d.z);
    g.loot.step(1 / 60);
  }
  check(g.loot.ground.length === 4 && !s.gear.bag.length, '首领奖励在地面停留不足半秒');
  g.loot.step(1 / 60);
  check(!g.loot.ground.length && s.gear.bag.length === 4 && drops.every(d => s.gear.bag.includes(d.gear)),
    '四件首领奖励未在第 56 帧全部自动入袋');
  check(s.gear.bag.length >= 4 && s.gear.bag.every(q => q.q >= 2 && q.tier >= 2), '首领掉的护具不对 ' + JSON.stringify(s.gear.bag));
  s.gear.bag = [['head', 1], ['body', 1], ['wrist', 1], ['boots', 1], ['body', 0]].map(([slot, tier], i) => ({ id: 100 + i, slot, tier, q: i === 4 ? 0 : 1, plus: 0, lines: slot === 'wrist' ? [['crit', .02]] : [] }));
  ui.close(); ui.open('bag'); check(!!ui.win?.querySelector('.doll canvas'), '行囊首屏不是装备');
  press(ui.win, '护腕'); press(card('牛皮护腕'), '穿上');
  check(s.gear.on.wrist?.id === 102 && g.stats.atk > base.atk && g.stats.crit > base.crit + .019, '穿上护腕没有生效');
  press(ui.win, '换上最好的');
  check(Object.values(s.gear.on).every(q => q.tier === 1) && s.gear.bag.length === 1, '一键换装不对');
  check(g.stats.maxHp > base.maxHp * 1.08 && g.stats.def > base.def + .04 && g.player.dye, '四件套装或衣色没有生效');
  const silver = s.silver; press(ui.win, '卖掉凡品'); check(!s.gear.bag.length && s.silver > silver, '卖出不对');
  const hp = g.stats.maxHp; ui.close(); ui.forge(); [...ui.win.querySelectorAll('.card')].find(c => c.textContent.includes('镖师劲装')).querySelector('button').click();
  check(s.gear.on.body.plus === 1 && g.stats.maxHp > hp, '护具锻造没有生效');
  ui.close(); ui.gearShop(); ui.win.querySelector('.card button').click(); check(s.gear.bag.length === 1, '铁匠铺买不到护具');
  g.persist(true); check(JSON.parse(localStorage.getItem('jianyin25-3')).gear.on.body.plus === 1, '护具没有存进行迹');
  // 多把兵器：打开行囊默认激活「装备与兵器」页签且不禁用，右侧直接列出全部兵器，支持佩带、收起与切空手
  begin(full({ weapons: { fist: 0, iron: 1, hunt: 0, glove: 0 }, weapon: 'iron', armed: true, fish: { bag: { town_crucian: 1 }, caught: { town_crucian: 1 }, meal: null } }));
  ui.close(); ui.open('bag');
  const activeTab = ui.win?.querySelector('.pref-tabs .on');
  check(!!activeTab && !activeTab.disabled && activeTab.textContent.includes('装备与兵器'), '行囊顶部激活页签样式或状态不对');
  const wText = ui.win?.querySelector('.r')?.textContent || '';
  check(wText.includes('青锋剑') && wText.includes('猎弓') && wText.includes('缠丝铁手'), '行囊首屏未直接列出全部已获兵器');
  press(card('猎弓'), '佩带');
  check(g.save.weapon === 'hunt' && g.save.armed === true, '行囊中佩带猎弓未生效');
  press(card('猎弓'), '收起');
  check(g.save.armed === false, '行囊中收起兵器未生效');
  press(card('猎弓'), '拔出');
  check(g.save.armed === true, '行囊中拔出兵器未生效');
  press(card('缠丝铁手'), '改用空手');
  check(g.save.armed === false, '行囊中切换空手拳套未生效');
  press(ui.win, '鱼篓');
  ui.open('bag');
  check(!ui.win, '切到鱼篓页签后再次按行囊键未能关闭窗口');
  ui.close(); return bad;
}

export function heals({ J, begin, full, steps }) {
  const { game: g } = J(), bad = [], check = (v, m) => { if (!v) bad.push(m); };
  const drink = (over, lost) => { begin(full(over)); const p = g.player; g.foes = []; p.hp = g.stats.maxHp - lost; p.pillCd = 0; const h = p.hp; g.press('KeyQ'); return Math.round(p.hp - h); };
  const low = drink({ lv: 6, pill: 1 }, 90), high = drink({ lv: 20, pill: 1 }, 90);
  check(low === high && low > 0, `金创药回复量随气血变化：${low} 与 ${high}`);
  drink({ lv: 20, pill: 1, meds: { pill2: 1, pill3: 1 } }, 300); check(!g.save.meds.pill3 && g.save.pill === 1, '重伤时没有先用好药');
  drink({ lv: 20, pill: 1, meds: { pill2: 1, pill3: 1 } }, 60); check(g.save.pill === 0 && g.save.meds.pill3 === 1, '轻伤时浪费了好药');
  check(drink({ lv: 20, pill: 0, meds: { pill2: 1 } }, 60) > 0, '没有金创药时喝不到别的药');
  steps(1); return bad;
}

export function roam({ J, begin, full, steps }) {
  const { game: g, ui } = J(), bad = [];
  // 刚入江湖就能走到除雪岭外的每一处，并且走得回来
  const start = { lv: 1, main: 0, seen: ['town'] };
  for (const id of ['grove', 'valley', 'fort', 'temple', 'wudang']) {
    begin(full(start)); const roads = g.map.exits?.length; if (!roads) bad.push(id + ' 没有路口');
    begin(full({ ...start, map: id })); steps(30); if (g.map.id !== id) bad.push(id + ' 进不去');
    for (const n of g.npcs.filter(q => q.talk)) { g.near = { t: 'npc', o: n }; g.interact(); if (/undefined|NaN/.test(document.body.textContent)) bad.push(`${id} ${n.name} 的话里有 undefined`); ui.dlg?.remove(); ui.dlg = null; ui.close(); g.cine = g.paused = false; }
  }
  return bad;
}

export function strides({ J }) {
  const { A, HAND, POSE } = J(), bad = [], m = A.meta.char.hero, im = A.tex.hero.image, c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true }); x.translate(0, im.height); x.scale(1, -1); x.drawImage(im, 0, 0);
  const cw = im.width / m.cols, ch = im.height / m.rows, P = POSE.hero;
  // 一圈要迈两步：脚底一带在第 0、4 帧（两脚着地）张得最开，第 2、6 帧收拢，前后两半圈对称
  for (const k of ['wfront', 'rfront', 'wback', 'rback']) {
    const wide = P[k].map(f => { const d = x.getImageData(f % m.cols * cw, Math.floor(f / m.cols) * ch, cw, ch).data; let a = cw, b = 0; for (let j = Math.round(ch * .84); j < ch; j++) for (let i = 0; i < cw; i++) if (d[(j * cw + i) * 4 + 3] > 128) { a = Math.min(a, i); b = Math.max(b, i); } return b - a; });
    if (!(wide[0] > wide[2] && wide[4] > wide[6])) bad.push(`${k} 没有迈出两步：${wide}`);
  }
  for (const [k, v] of Object.entries(P)) for (const f of [v].flat()) if (typeof f === 'number' && f < m.n && !(HAND.hero?.[f] || m.hand?.[f])) bad.push(`hero ${k} 第 ${f} 帧没有手位`);
  return bad;
}
