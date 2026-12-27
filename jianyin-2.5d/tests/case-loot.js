// 测试掉落不能消耗战斗随机数。落点要可达，入袋不需要主角走过去。
export async function lootCases({ J, begin, full, steps }) {
  const { game: g, view, hud, ui, STORY, makeFoe } = J();
  const bad = [], check = (ok, msg) => { if (!ok) bad.push(msg); };
  const { loot } = g;
  const read = () => JSON.parse(localStorage.getItem('jianyin25-' + g.slot));
  const frames = n => { for (let i = 0; i < n; i++) loot.step(1 / 60); };
  const key = code => {
    for (const type of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(type, { code }));
  };
  const clear = () => {
    begin(full({ map: 'fort', lv: 28, jades: [], weapons: { iron: 2, fist: 0 } }));
    g.foes = [];
    g.sites = [];
    g.banner = null;
    g.toasts = [];
    g.place(g.player, -27, 1);
    view.look(g.player.x, g.player.gy, g.player.z - 1.6, 0, true);
    return g.save;
  };
  const source = { x: -20.2, z: .2 };
  const scatter = (q, slot = 'wrist') => {
    const gear = { id: ++g.save.gear.n, slot, tier: 3, q, plus: 0,
      lines: [['qi', 12], ['crit', .013], ['leech', .006]].slice(0, q) };
    loot.scatter({ gear }, source);
    return gear;
  };
  const waitForBag = d => {
    const { x, z } = g.player;
    for (let i = 0; i < 60 && loot.ground.includes(d); i++) frames(1);
    check(!loot.ground.includes(d) && x === g.player.x && z === g.player.z, d.name + '原地等候没有自动入袋');
  };
  await window.__setViewport(1024, 600);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  check(view.w === 1024 && view.h === 600, '镜头没有跟随窗口尺寸');
  ui.set.scale = 125;
  const oldPlay = g.audio.play, sounds = [];
  g.audio.play = name => sounds.push(name);
  const quality = ['凡品', '良品', '精品', '珍品', '绝品'];
  const paint = () => {
    const c = hud.g, write = c.fillText, words = [];
    c.fillText = function (s, ...args) { words.push(s); return write.call(this, s, ...args); };
    try { hud.draw(g, 0); } finally { c.fillText = write; }
    return words.join(' ');
  };
  try {
    for (let q = 0; q < quality.length; q++) {
      const s = clear(), name = quality[q], old = g.stats.atk;
      sounds.length = 0;
      const it = scatter(q), d = loot.ground[0];
      check(d?.q === q && !s.gear.bag.length, name + '没有从原地弹出');
      if (!d) continue;
      check((g.slow > 0) === (q === 4), name + '慢拍不对');
      check(g.walkable(d.x, d.z) && !g.solidAt(d.x, d.z), name + '落进水里或墙里');
      g.paused = true;
      steps(3);
      check(!d.t && !s.gear.bag.length, name + '暂停还在落地');
      g.paused = false;
      frames(15);
      check(!s.gear.bag.length && !sounds.some(x => /chime/i.test(x)), name + '半空中就响了或收走了');
      frames(25);
      const ring = sounds.filter(x => /chime/i.test(x)).join(',');
      check(ring === (q === 4 ? 'jadeChime' : q === 3 ? 'chime' : ''), name + '磬声不对 ' + ring);
      check(loot.ground.length === 1 && (q < 2 || paint().includes(name + ' · ' + d.name)), name + '没留在地上或缺名签');
      check(Math.hypot(d.x - g.player.x, d.z - g.player.z) > 3.4, name + '掉得太近，无法检查远距入袋');
      waitForBag(d);
      check(read().gear.bag.some(v => v.id === it.id), name + '未按换装键时没有保存');
      const text = paint();
      check(!g.paused && loot.card?.gear === it && s.gear.bag.length === 1, name + '未入袋或暂停了');
      check(text.includes(name + ' · ' + d.name) && text.includes('攻击 +') && text.includes('换上') &&
        text.includes(g.controls.name('equip')), name + '换装卡缺少名称、差值或按键');
      g.paused = true; key('KeyY'); frames(60);
      check(loot.card?.age === 0 && !s.gear.on.wrist, name + '暂停还在换装或走时');
      g.paused = false; key('KeyY');
      check(s.gear.on.wrist === it && !s.gear.bag.length && g.stats.atk > old && !loot.card, name + '没有当场换上');
      check(read().gear.on.wrist?.id === it.id && !read().gear.bag.length, name + '换装没存好');
    }
  } finally {
    g.audio.play = oldPlay;
  }

  clear();
  const far = g.chests.find(c => Math.hypot(c.x - g.player.x, c.z - g.player.z) > 30);
  loot.scatter({ gear: { id: ++g.save.gear.n, slot: 'head', tier: 3, q: 4, plus: 0, lines: [] } }, far);
  check(loot.ground[0]?.q === 4 && !g.slow, '远处绝品影响眼前的出招节奏');
  frames(60);
  check(!loot.ground.length && g.save.gear.bag.length === 1 && !g.save.gear.on.head, '远处绝品没入袋或自行穿上');

  // 站在落点也要看得见地面特效。卡片出现前按换装键，既不提前收起，也不预订换装。
  const near = clear(), closeGear = scatter(2), closeDrop = loot.ground[0];
  g.place(g.player, closeDrop.x, closeDrop.z);
  frames(30);
  key('KeyY');
  check(loot.ground.includes(closeDrop) && !near.gear.bag.length && !loot.card, '脚下的物品提前收走');
  waitForBag(closeDrop);
  check(near.gear.bag.includes(closeGear) && !near.gear.on.wrist && loot.card?.gear === closeGear,
    '脚下的物品没有自动入袋，或按早的换装键误穿了装备');

  const many = clear();
  for (let i = 0; i < 6; i++) scatter(2 + i % 3);
  frames(40);
  const list = [...loot.ground];
  check(list.length === 6 && !many.gear.bag.length, '六件没有一起留下');
  for (const [i, d] of list.entries()) {
    const foot = { rad: g.player.rad, ...source };
    g.move(foot, d.x - source.x, d.z - source.z);
    check(Math.hypot(d.x - foot.x, d.z - foot.z) < .05, '落点走不到 ' + i);
    const a = view.project(d.x, d.gy, d.z);
    for (const e of list.slice(0, i)) {
      const b = view.project(e.x, e.gy, e.z);
      check(Math.hypot(d.x - e.x, d.z - e.z) > 1.5 &&
        Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) > 33 * hud.u, '同处掉落图标重叠 ' + [view.w, view.h, a.x, a.y, b.x, b.y, hud.u].join(' '));
    }
  }
  check((paint().match(/品 · /g) || []).length === 6, '六件名签未显示齐');
  // 用相同场景交替画空地和六件。预热后取中位数，避开软件光栅和垃圾回收的偶发慢帧。
  const sample = show => {
    // 每轮都从同一帧开始，测量期间六件都要在地面显示。
    loot.ground = show ? list.map(d => ({ ...d })) : [];
    const t = performance.now();
    for (let i = 0; i < 8; i++) { frames(1); hud.draw(g, 1 / 60); }
    const elapsed = (performance.now() - t) / 8;
    if (show) check(loot.ground.length === 6 && !many.gear.bag.length, '计时期间有物品被提前收走');
    return elapsed;
  };
  const costs = [];
  sample(false); sample(true);
  const random = Math.random;
  let calls = 0;
  try {
    Math.random = () => { calls++; return random(); };
    for (let i = 0; i < 7; i++) costs.push(i % 2 ? sample(true) - sample(false) : -sample(false) + sample(true));
  } finally {
    Math.random = random;
    loot.ground = list;
  }
  check(!calls, '掉落光效改变战斗随机序列');
  const extra = costs.sort((a, b) => a - b)[3];
  check(extra < 1000 / 60 / 4, '六件掉落额外绘制超过四分之一帧 ' + extra.toFixed(2) + ' 毫秒');
  g.persist(true); g.persist(true);
  const disk = read();
  check(!many.gear.bag.length && loot.ground.length === 6 && disk.gear.bag.length === 6, '保存污染当前地面或丢件');
  begin(disk);
  const unique = s => new Set(s.gear.bag.map(d => d.id)).size;
  check(!loot.ground.length && unique(g.save) === 6 && g.toasts.some(t => t.s.includes('代收')), '读档没有代收或没有提示');
  g.persist(true); begin(read());
  check(g.save.gear.bag.length === 6 && unique(g.save) === 6 && !read().flags.tip_recovered, '再次读档重复代收');

  clear();
  g.give({ item: 'jade_heart', silver: 20, pill: 1 }, source);
  g.giveWeapon('sand', source);
  g.give({ item: 'jade_heart' }, source);
  g.giveWeapon('sand', source);
  check(g.save.silver === 5290 && g.save.pill === 10 && loot.ground.length === 2, '药、银两或重复装备结算错误');
  g.enter('town');
  g.persist(true);
  check(!loot.ground.length && g.save.jades.join() === 'jade_heart' && read().weapons.sand === 0 &&
    g.toasts.some(t => t.s.includes('代收')), '离图丢了兵器、玉佩或没有提示');
  check(!g.save.jade && g.save.weapon === 'iron', '代收强行换装');

  clear();
  STORY.BOSS.chief.reward(g, source);
  STORY.BOSS.duniang.reward(g, source);
  frames(48);
  check(loot.ground.length === 2 && g.save.herbs === 8 && g.save.weapon === 'iron', '首领剧情奖励没有落地');
  const [saber, jade] = loot.ground;
  if (saber && jade) {
    waitForBag(saber); check(paint().includes('赤沙断岳') && paint().includes('吸血'), '看不到兵器差值');
    key('KeyY');
    check(g.save.weapon === 'sand' && g.save.armed, '赤沙断岳没换上');
    waitForBag(jade); check(paint().includes('回春佩'), '看不到玉佩');
    key('KeyY');
    check(g.save.jade === 'jade_heart' && read().jades.length === 1, '玉佩没有换上或重复');
  }

  clear();
  for (const id of ['fort', 'grove', 'valley', 'temple', 'wudang', 'snow']) {
    g.enter(id);
    for (const chest of g.chests) {
      const count = loot.ground.length;
      g.near = { t: 'chest', o: chest };
      g.interact(); g.interact();
      const batch = loot.ground.slice(count);
      check(chest.open && batch.filter(d => d.gear).length === 1, chest.id + '木匣重复开启或无护具');
      if (chest.loot.item) check(batch.some(d => d.jade === chest.loot.item), chest.id + '玉佩没有落地');
      for (const d of batch) {
        const hero = { x: chest.x, z: chest.z, rad: g.player.rad };
        g.move(hero, d.x - hero.x, d.z - hero.z);
        check(g.walkable(d.x, d.z) && !g.solidAt(d.x, d.z) &&
          Math.hypot(d.x - hero.x, d.z - hero.z) < .05, chest.id + '的落点走不到');
      }
    }
  }
  const finalChest = read();
  begin(finalChest);
  check(g.chests.every(c => c.open) && !loot.ground.length && unique(g.save) === finalChest.gear.bag.length, '木匣读档后可重复开或重复收取');

  clear();
  const elite = makeFoe('brute', source.x, source.z, 9);
  g.promote(elite, 'quick');
  g.place(elite, source.x, source.z);
  g.foes = [elite];
  try {
    Math.random = () => .2;
    g.killFoe(elite, {});
  } finally { Math.random = random; }
  check(loot.ground[0]?.x0 === elite.x && read().gear.bag.length === 1, '精英未从倒下处掉落或读档会丢');
  clear();
  const it = scatter(3);
  frames(30); waitForBag(loot.ground[0]);
  frames(310); key('KeyY');
  check(!loot.card && g.save.gear.bag[0] === it && !g.save.gear.on.wrist, '卡片没收起或过期仍能换装');

  // 让木匣抽中最高一档，验证降档边界和掉落场所都没有放宽境界门槛。
  for (const [lv, q] of [[3, 1], [4, 2], [8, 2], [9, 3], [13, 3], [14, 4]]) {
    begin(full({ map: 'snow', lv, jades: [] }));
    const box = g.chests.find(c => c.id === 'n1');
    try {
      Math.random = () => .999;
      g.near = { t: 'chest', o: box };
      g.interact();
    } finally { Math.random = random; }
    check(loot.ground.find(d => d.gear)?.q === q && !loot.ground.some(d => d.q > q), lv + '重开匣越级或提前降档');
  }

  begin(full({ map: 'fort', lv: 27 }));
  const camp = g.sites.find(k => k.type === 'camp');
  const chief = g.foes.find(f => f.site === camp.id && f.elite);
  try {
    Math.random = () => .2;
    g.killFoe(chief, {});
  } finally { Math.random = random; }
  check(!camp.done && loot.ground.length === 1 && read().gear.bag[0]?.id === loot.ground[0]?.gear.id,
    '营地还剩人时，精英掉落没有随行迹保存');

  begin(full({ map: 'fort', lv: 27 }));
  const gate = g.sites.find(k => k.type === 'guard');
  const guard = gate && g.foes.find(f => f.site === gate.id);
  check(guard, '缺少守关强敌');
  if (guard) {
    g.place(guard, source.x, source.z);
    // 倒地后还会向后滑，取中招时的位置。
    const { x, z } = guard;
    g.killFoe(guard, {});
    steps(2);
    check(gate.done && loot.ground.length > 0 && loot.ground.every(d => d.x0 === x && d.z0 === z),
      '守关掉落没有跟随倒下地点');
    check(read().gear.bag.length === loot.ground.length, '守关奖励存档和地面件数不同');
  }

  clear();
  const first = scatter(2), second = scatter(3, 'boots');
  frames(60);
  check(!loot.ground.length && g.save.gear.bag.length === 2, '两件没有一起自动入袋');
  check(loot.cards.length === 2 && loot.card?.gear === first, '连捡两件没有按先后显示');
  for (const mode of ['rematch', 'escort', 'arena']) {
    g[mode] = {};
    const age = loot.card?.age;
    frames(20); loot.equip();
    check(loot.card?.age === age && !g.save.gear.on.wrist, mode + '误用了野外换装');
    g[mode] = null;
  }
  key('KeyY');
  check(g.save.gear.on.wrist === first && loot.card?.gear === second, '换上第一件后第二件没有接上');
  const pad = pressed => g.controls.poll(1 / 60, { axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i) })) });
  pad([7]);
  check(paint().includes('RT+L3'), '缺少手柄换装键');
  pad([7, 10]);
  check(g.save.gear.on.boots === second && !loot.card && !g.keys.has('ShiftLeft'), '手柄换装误疾跑或没有穿上');
  pad([]); g.controls.poll(1 / 60, null);

  // 只提示升级。较差和同分护具、低攻击兵器、不同用途的玉佩都留下来，但不能抢换装键。
  clear();
  const worn = scatter(4);
  frames(60);
  key('KeyY');
  const weak = scatter(0), equal = scatter(4);
  g.save.armed = true;
  g.save.weapons.iron = 3;
  g.giveWeapon('hunt', source);
  g.save.jades.push('jade_heart');
  g.save.jade = 'jade_heart';
  g.give({ item: 'jade_wind' }, source);
  frames(61);
  key('KeyY');
  check(!loot.card && g.save.gear.on.wrist === worn && [weak, equal].every(it => g.save.gear.bag.includes(it)) &&
    g.save.weapon === 'iron' && g.save.weapons.hunt === 0 &&
    g.save.jade === 'jade_heart' && g.save.jades.includes('jade_wind'), '非升级物品丢失或抢了换装键');
  clear();
  const high = scatter(4), low = scatter(1);
  frames(60);
  key('KeyY');
  frames(1);
  key('KeyY');
  check(g.save.gear.on.wrist === high && g.save.gear.bag.includes(low) && !loot.card, '第二张卡过时却能换回较差装备');

  const s = clear();
  for (let i = 0; i < 40; i++) s.gear.bag.push({ id: ++s.gear.n, slot: 'wrist', tier: 0, q: 0, plus: 0, lines: [] });
  const rare = scatter(4);
  g.persist(true); g.persist(true);
  check(s.silver === 5000 && s.gear.bag[0].id === 1, '满袋时提前折价');
  const preview = read();
  check(preview.silver === 5008 && preview.gear.bag.length === 40 && preview.gear.bag.at(-1).id === rare.id, '满袋时折价不符');
  g.playerDown();
  check(!loot.ground.length && !loot.card && g.toasts.some(t => t.s.includes('代收')) &&
    s.silver === preview.silver && JSON.stringify(s.gear.bag) === JSON.stringify(preview.gear.bag), '倒下时物品丢失或重复折银');
  g.revive();
  check(s.gear.bag.length === 40 && s.gear.bag.filter(x => x.id === rare.id).length === 1, '复起后绝品丢失或重复');
  return bad;
}
