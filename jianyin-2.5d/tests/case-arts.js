// 武学从哪里来、一招能打多重，以及套路与拖动换位
const POWER = { skill: 8, ult: 13 };   // 对单个敌人，一招最多打出几倍攻击
const SOURCE = { luohan: 1, saotang: 1 };

export function arts({ J, begin, full, steps }) {
  const { game: g, ui, SKILLS } = J(), bad = [], check = (ok, m) => { if (!ok) bad.push(m); };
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
    const got = [...Object.keys(g.save.skills), ...Object.keys(g.save.inners)].filter(k => !['luohan', 'saotang', 'chunyang'].includes(k));
    check(!got.length, `${map} 开局就能得到 ${got}`);
  }
  for (const [k, d] of Object.entries(SKILLS)) check(SOURCE[k] || d.src, k + ' 没写来历');
  return bad;
}

export function artPower({ J, begin, full, steps }) {
  const { game: g, view, makeFoe, SKILLS, INNER } = J(), bad = [], check = (ok, m) => { if (!ok) bad.push(m); };
  // 单招强度：不带护具、不计会心
  const set = o => { begin(full({ map: 'fort', skills: Object.fromEntries(Object.keys(SKILLS).map(k => [k, 1])), weapons: { fist: 0, iron: 0, wild: 0, hunt: 0 }, jades: [], ...o })); const p = g.player; g.place(p, -28, 1); const f = makeFoe('brute', p.x + 2.2, p.z, 1, { stun: 99 }); f.hp = f.maxHp = 1e6; f.armor = f.block = 0; f.poise = f.poiseV = 1e9; g.foes = [f]; const q = view.project(f.x, .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y; g.stats.crit = 0; p.inv = 9; return f; };
  const run = f => { steps(330, () => { f.stun = 9; f.frozen = 0; g.stats.crit = 0; g.player.inv = 1; }); return (1e6 - f.hp) / g.stats.atk; };
  // 独孤九剑自带会心，随机数固定在中间，量的是平常一招，不看运气
  const max = {}, random = Math.random; Math.random = () => .5;
  try {
  for (const inner of Object.keys(INNER)) for (const id of Object.keys(SKILLS)) { const f = set({ inner, slots: [id] }); g.player.qi = 999; g.cast(0); const v = run(f); if (v > (max[id] || 0)) max[id] = +v.toFixed(1); if (v > POWER.skill) bad.push(`${inner}+${id} 一招打出 ${v.toFixed(1)} 倍攻击，上限 ${POWER.skill}`); }
  for (const weapon of ['fist', 'iron', 'wild', 'hunt']) { const f = set({ weapon, armed: weapon !== 'fist', inner: 'chunyang' }); g.player.rage = 100; g.ult(); const v = run(f); check(v < POWER.ult, `${weapon} 绝技打出 ${v.toFixed(1)} 倍攻击，上限 ${POWER.ult}`); }
  } finally { Math.random = random; }
  globalThis.__power = max;
  return bad;
}

export function sets({ J, begin, full, steps }) {
  const { game: g, ui } = J(), bad = [], check = (ok, m) => { if (!ok) bad.push(m); }, s = () => g.save;
  for (const [lv, n] of [[1, 6], [9, 6], [10, 7], [17, 7], [18, 8]]) { begin(full({ lv })); check(s().slots.length === n, `第 ${lv} 重应有 ${n} 格，实有 ${s().slots.length}`); }
  begin(full({ lv: 9, xp: 0 })); g.gainXp(1e4); check(s().slots.length > 6, '升到第 10 重没有多出一格');
  begin(full({ lv: 18 })); check(s().sets.list.length === 3, '没有备齐三组');
  for (const [i, k] of [[6, 'KeyZ'], [7, 'KeyV']]) { s().slots[i] = 'luohan'; g.player.cds = {}; g.player.qi = 99; g.player.act = null; g.press(k); steps(2); check(g.player.cds.luohan > 0, `第 ${i + 1} 格按键没有出招`); s().slots[i] = null; steps(60); }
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
  g.map.id !== 'town' || g.enter('grove'); const f = g.foes[0]; g.foes = [f]; f.aggro = true; g.player.act = null; g.press('KeyC'); steps(2);
  check(s().sets.at === 1 && s().inner === 'jiuyin', '战斗中换得了内功'); g.foes = [];
  g.persist(true); begin(JSON.parse(localStorage.getItem('jianyin25-3')));
  check(s().sets.at === 1 && s().sets.list[0].inner === inner, '读档后套路丢失');
  s().slots[5] = 'luohan'; g.player.cds = {}; g.player.qi = 99; g.player.act = null; g.press('Digit6'); steps(2); check(g.player.cds.luohan > 0, '第六格按键没有出招');
  return bad;
}

// 标准窗口默认一屏放下。缩短两栏，实际读到半页后再滚另一边。
function checkReading(ui, check) {
  const root = ui.win, pool = root.querySelector('.pool'), info = root.querySelector('.info');
  const cols = root.querySelector('.arts .cols'), before = cols.style.height;
  cols.style.height = '10em';
  const key = (node, code) => node.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
  const point = (node, type, y = 80) => node.dispatchEvent(new PointerEvent(type, {
    bubbles: true, pointerId: 5, pointerType: 'touch', isPrimary: true, clientX: 75, clientY: y,
  }));
  for (const [list, confirm] of [['skills', 'Enter'], ['inners', ui.set.keys.use[0]]]) {
    const [a, b] = pool.querySelectorAll('.' + list + ' .tile');
    a.click();
    const detail = info.firstElementChild, id = a.dataset.k;
    info.scrollTop = (info.scrollHeight - info.clientHeight) / 2;
    const top = info.scrollTop, text = detail.textContent;
    const same = event => check(ui.art === id && info.firstElementChild === detail && detail.textContent === text &&
      info.scrollTop === top && a.getAttribute('aria-pressed') === 'true', id + event + '改变了详情或阅读位置');
    check(top > 0 && top < info.scrollHeight - info.clientHeight && pool.scrollHeight > pool.clientHeight, id + ' 没有读到中段');
    for (const y of [0, pool.scrollHeight, 0]) {
      pool.scrollTop = y;
      pool.dispatchEvent(new WheelEvent('wheel', { deltaY: y ? 120 : -120, bubbles: true }));
      point(b, 'pointerover'); same('滚动或悬停');
    }
    a.focus(); key(a, 'ArrowRight');
    check(document.activeElement === b, id + ' 方向键没有移动焦点');
    same('移动焦点');
    point(b, 'pointerdown'); point(b, 'pointermove', 46); point(b, 'pointerup', 46);
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    same('拖动松手');
    point(b, 'pointerdown'); point(b, 'pointercancel');
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    same('取消触摸');
    a.click(); same('重选本条');
    key(b, confirm);
    check(ui.art === b.dataset.k && info.firstElementChild.dataset.show === b.dataset.k && info.scrollTop === 0,
      id + ' 确认后没从新详情开头阅读');
    a.click();
    check(ui.art === id && info.firstElementChild.dataset.show === id, id + ' 点击选定无效');
  }
  cols.style.height = before;
}

/** 武学窗口：一屏放得下，选定后看详情，搭得上的会标出来 */
export function panel({ J, begin, full }) {
  const { game: g, ui, SKILLS, INNER } = J(), bad = [], check = (ok, m) => { if (!ok) bad.push(m); };
  const all = o => Object.fromEntries(Object.keys(o).map(k => [k, 1]));
  begin(full({ skills: all(SKILLS), inners: all(INNER), inner: 'yijin', slots: ['luohan', 'saotang', 'dianxue', 'chaoshui', 'jingang', null], book: { foes: {}, places: {}, links: { 'yijin+luohan': 1 } } }));
  const s = () => g.save, $ = q => ui.win.querySelector(q), tile = k => $(`.tile[data-k="${k}"]`), shown = () => $('[data-show]').dataset.show;
  const over = n => n.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
  const button = t => [...ui.win.querySelectorAll('.info button')].find(b => b.textContent === t);
  ui.art = ui.artFilter = undefined; ui.open('arts');
  // 放入、卸下、运转、提升、换套路都在原来那扇窗里生效，不能整扇重开
  { g.save.sp = 99; const shell = ui.win; let pops = 0; const eye = new MutationObserver(l => { for (const r of l) pops += r.addedNodes.length; }); eye.observe(ui.root, { childList: true });
    const tap = (k, t) => { tile(k).click(); button(t)?.click(); }; tap('luohan', '卸下'); check(!s().slots.includes('luohan'), '卸下没有当场生效'); tap('luohan', '放入'); check(s().slots.includes('luohan'), '放入没有当场生效'); tap('chunyang', '运转'); check(s().inner === 'chunyang', '运转没有当场生效'); tap('yijin', '运转');
    tile('luohan').click(); [...ui.win.querySelectorAll('.info button')].find(q => q.textContent.startsWith('提升')).click(); check(s().skills.luohan === 2 && $('.info').textContent.includes('2 层'), '提升没有当场显示'); s().skills.luohan = 1;
    pops += eye.takeRecords().reduce((n, r) => n + r.addedNodes.length, 0); eye.disconnect(); check(ui.win === shell && shell.isConnected && !pops, `武学窗口操作一次就重开了一次（${pops} 次）`); ui.close(); ui.art = undefined; ui.open('arts'); }
  // 检查用的画面很小，按 1024×600 窗口的大小撑开再量
  Object.assign($('.win').style, { width: '858px', maxHeight: '528px' });
  for (const k of [...Object.keys(SKILLS), ...Object.keys(INNER)]) {
    if (!tile(k)) { bad.push(k + ' 没有图标'); continue; }
    tile(k).click(); check(shown() === k, k + ' 点了不出详情');
    const b = $('.body'); check(b.scrollHeight <= b.clientHeight + 1, k + ' 的详情让窗口出现滚动条');
  }
  checkReading(ui, check);
  tile('luohan').click(); over($('.sl[data-i="2"]')); check(shown() === 'luohan', '悬停已装配的武学换了详情');
  over($('.set-tab [data-k="yijin"]')); check(shown() === 'luohan', '悬停套路里的内功换了详情');
  over($('.info')); check(shown() === 'luohan', '移到详情上换了条目');
  $('.sl[data-i="2"]').click(); check(shown() === 'dianxue', '点击已装配的武学没换详情');
  tile('luohan').click();
  const lit = k => tile(k).classList.contains('mate');
  check(lit('saotang') && lit('qinna') && !lit('dianxue') && lit('yijin') && !lit('zixia'), '搭得上的标得不对');
  $('[data-f="seal"]').click(); check(!tile('jingang').classList.contains('fade') && tile('luohan').classList.contains('fade'), '筛选封穴不对');
  $('[data-f="seal"]').click(); check(!ui.win.querySelector('.tile.fade'), '再点一次没有取消筛选');
  $('.info [data-go="saotang"]').click(); check(shown() === 'saotang', '点能接的武学没有跳过去');
  tile('xianglong').click(); button('放入').click(); check(s().slots[5] === 'xianglong', '放入没有进空格');
  $('.info [data-to="0"]').click(); check(s().slots[0] === 'xianglong' && s().slots[5] === 'luohan', '放到第一格没有对调');
  button('卸下').click(); check(!s().slots.includes('xianglong'), '没有卸下');
  tile('xianglong').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); check(s().slots.includes('xianglong'), '双击没有放入');
  tile('zixia').click(); button('运转').click(); check(s().inner === 'zixia' && $('.info button').textContent !== '运转', '没有换内功');
  ui.close();
  return bad;
}
