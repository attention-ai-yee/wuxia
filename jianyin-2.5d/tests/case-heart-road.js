// 从地图和按钮走一遍，关卡与心诀的对应关系由成品给出。
export function heartRoad({ J, begin, full, steps }) {
  const { game: g, ui, SCHOOL } = J(), bad = [];
  const check = (ok, why) => { if (!ok) bad.push(why); };
  const query = s => ui.win?.querySelector(s);
  const click = s => {
    const q = query(s);
    if (!q || q.disabled) { bad.push('没有可用的 ' + s); return; }
    q.click();
  };
  const seen = new Set();
  let stones = 0, guards = 0;
  const save = full({ main: 16, lv: 20, inner: 'chunyang' });
  for (const map of ['town', 'grove', 'valley', 'fort', 'temple', 'wudang', 'snow']) {
    begin(Object.assign(save, { map, at: null }));
    const p = g.player;
    for (const s of g.map.stones) {
      stones++;
      check(g.map.props.some(o => o.k === 'stone' && Math.hypot(o.x - s.x, o.z - s.z) < .1),
        s.name + '看不见悟道石');
      const first = s.ids[0];
      ui.hearts(first);
      click('[data-find="' + first + '"]');
      check(g.pin && Math.hypot(g.pin.x - s.x, g.pin.z - s.z) < 2.3, s.name + '指路有误');
      ui.close();
      let best = null;
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, x = s.x + 1.65 * Math.cos(a), z = s.z + 1.65 * Math.sin(a);
        if (!g.place(p, x, z)) continue;
        p.gy = g.view.ground(p.x, p.z);
        g.stepWorld(1 / 60);
        if (g.near?.o === s) { best = g.near; break; }
      }
      check(best, s.name + '周围没有可参悟的位置');
      if (!best) continue;
      const old = Object.keys(save.hearts.own).length;
      g.interact();
      check(ui.kind === 'notebook' && query('[data-verse="' + first + '"]') &&
        save.hearts.own[first] && s.ids.every(id => !seen.has(id) && save.hearts.own[id]), s.name + '没有留下两条新心诀');
      check(Object.keys(save.hearts.own).length === old + 2, s.name + '所得数量错误');
      for (const id of s.ids) seen.add(id);
      ui.close();
      const sp = save.sp, copy = JSON.stringify(save.hearts);
      g.interact();
      check(copy === JSON.stringify(save.hearts) && sp === save.sp, s.name + '重读重复得奖');
      ui.close();
    }
    for (const q of g.map.guards) {
      guards++;
      const f = g.foes.find(o => o.site === q.id);
      if (!f) { bad.push('找不到' + q.name); continue; }
      const old = Object.keys(save.hearts.own).length;
      f.dead = true;
      steps(2);
      const added = Object.keys(save.hearts.own).filter(id => !seen.has(id));
      check(save.sites.guard[q.id] && added.length === 2 && Object.keys(save.hearts.own).length === old + 2, q.name + '没有给两条');
      for (const id of added) seen.add(id);
      steps(2);
      check(Object.keys(save.hearts.own).length === old + 2, q.name + '重复得奖');
    }
  }
  check(stones === 12 && guards === 6 && seen.size === 36 && Object.keys(SCHOOL.HEARTS).every(id => seen.has(id)),
    '悟道石、守关人、心诀数量不符 ' + [stones, guards, seen.size]);
  const stored = JSON.parse(localStorage.getItem('jianyin25-3'));
  check(stored.v === 6 && Object.keys(stored.hearts.own).length === 36, '存档缺心诀或版本有误');
  begin({ ...stored, map: 'town', at: null, lv: 1, inner: 'chunyang' });
  const s = g.save;
  const oldTime = g.time;
  ui.hearts('juqi');
  steps(60);
  check(g.time === oldTime, '翻阅见闻录时战斗计时仍在走');
  check(query('[data-socket="1"]')?.disabled && query('[data-socket="2"]')?.disabled, '一重开了多格');
  click('[data-wear="juqi"]');
  check(g.flow.has('juqi'), '装上心诀后没有生效');
  s.lv = 10;
  ui.hearts('huti');
  check(!query('[data-socket="1"]')?.disabled && query('[data-socket="2"]')?.disabled, '十重格数不对');
  click('[data-wear="huti"]');
  s.lv = 18;
  ui.hearts('kaishan');
  check(!query('[data-wear="kaishan"]'), '未小成可以兼修');
  for (const k of ['yijin', 'taijixin', 'jiuyin']) s.hearts.art[k] = 2;
  for (const [i, id] of ['kaishan', 'jieli', 'shuangbu'].entries()) {
    ui.hearts(id);
    click('[data-socket="' + i + '"]');
    click('[data-school-book="' + SCHOOL.HEARTS[id].school + '"]');
    click('[data-verse="' + id + '"]');
    click('[data-wear="' + id + '"]');
  }
  check(['kaishan', 'jieli', 'shuangbu'].every(id => g.flow.has(id)) && !g.flow.has('huti'), '三格不能全装外派');
  const before = JSON.stringify(s.hearts);
  ui.close();
  const blocker = { aggro: true };
  g.foes.push(blocker);
  ui.hearts('shuangbu');
  click('[data-wear="shuangbu"]');
  check(before === JSON.stringify(s.hearts), '交战能换心诀');
  g.foes.pop();
  ui.close();
  g.enter('wudang', [8, -3.6]);
  g.startArena();
  g.school.choose('jiuyin');
  const sp = s.sp;
  check(!g.upgrade('inner', 'jiuyin') && s.sp === sp, '台上提升了临时内功或扣走了修为');
  check(!g.flow.has('kaishan') && !g.flow.has('shuangbu'), '江湖心诀带进论剑台');
  g.school.take(g.school.hearts()[0]);
  g.school.leave();
  check(JSON.stringify(s.hearts) === before && g.flow.has('kaishan'), '下台没有恢复心诀');
  ui.hearts('shuangbu');
  click('[data-wear="shuangbu"]');
  check(!g.flow.has('shuangbu'), '卸下后还在生效');
  ui.close();
  delete s.inners.beiming;
  s.sp = 18;
  const prior={...s.inners};
  check(g.upgrade('inner','chunyang'),'纯阳功未升层');
  g.learnInner('beiming');
  check(!s.inners.beiming && s.flags.manual_beiming,'到手的秘籍不该自动学成');
  s.herb.fuling=2;s.herbs+=2;
  check(g.studyArt('beiming') && s.inners.beiming===1 && s.inners.chunyang===2 &&
    Object.keys(prior).every(k=>k==='chunyang'||s.inners[k]===prior[k]),'新学内功没有独立修炼');
  ui.close();
  return bad;
}
