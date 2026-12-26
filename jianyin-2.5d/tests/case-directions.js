export function directions({ J, begin, full }) {
  const { game: g, ui, ZONE_SYS, ZONE_DATA, SIDE } = J();
  const bad = [], run = () => ZONE_SYS.stepZones(g, 1 / 60, () => {});
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function follow(name, point, advance) {
    const p = g.player;
    run();
    for (let n = 0; n < 360 && g.trail?.work; n++) run();
    const line = g.trail?.line;
    if (!line?.length) {
      if (dist(p, point) > ZONE_DATA.ROUTE.arrive) bad.push(name + ' 未找到路线');
      return;
    }
    const foot = advance ? p : { x: p.x, z: p.z, rad: p.rad };
    for (const q of line) {
      const d = dist(q, foot);
      if (d > 2.5) { bad.push(name + ' 路线中断'); break; }
      if (advance && (point.talk || point.type === 'place') && dist(point, foot) > 2.4 && dist(point, q) <= 2.4) {
        // 最后一格分成小步，免得一次走过收线与交谈之间的空隙。
        const dx = (q.x - foot.x) / 16, dz = (q.z - foot.z) / 16;
        for (let i = 0; i < 16; i++) {
          g.move(foot, dx, dz);
          g.stepWorld(1 / 60);
          if (dist(point, foot) > 2.3 && !g.trail) {
            bad.push(name + ' 走到交谈或调查范围前就收起路线');
            break;
          }
        }
      }
      g.move(foot, q.x - foot.x, q.z - foot.z);
      if (dist(q, foot) > .08) { bad.push(name + ' 路标穿墙或踏空'); break; }
    }
    if (dist(point, foot) > ZONE_DATA.ROUTE.arrive) bad.push(name + ' 路标不到终点');
    if (advance) run();
  }

  for (const [map, zones] of Object.entries(ZONE_DATA.ZONES)) {
    begin(full({ map, main: 17, tracked: null, side: {} }));
    if (g.pin || g.trail) bad.push(map + ' 换图未清除路标');
    const p = g.player;
    for (const s of g.map.stairs) {
      for (const sign of [-1, 1]) {
        const start = sign > 0 ? s.z0 - .6 : s.z1 + .6;
        const end = sign > 0 ? s.z1 + .6 : s.z0 - .6;
        const actor = { x: s.x, z: start, rad: p.rad };
        g.move(actor, 0, end - start);
        if (Math.abs(end - actor.z) > .1) bad.push(map + ' 台阶卡脚 ' + s.x + ',' + s.z0 + ' 方向 ' + sign);
      }
    }
    for (const z of zones) {
      const before = { x: p.x, z: p.z };
      ui.open('map');
      const btn = ui.win.querySelector('[data-zone="' + z.id + '"]');
      if (!btn) { bad.push(z.name + ' 缺少按钮'); ui.close(); continue; }
      btn.click();
      if (!g.pin || ui.win || dist(before, p) > 0) { bad.push(z.name + ' 标路误传送或未收起舆图'); continue; }
      const target = g.pin;
      follow(z.name, target, !!z.guide);
      if (!z.guide) {
        ui.open('map');
        ui.win.querySelector('[data-zone="' + z.id + '"]').click();
        if (g.pin) bad.push(z.name + ' 重选未取消');
        continue;
      }
      const npc = g.npcs.find(n => n.talk === z.guide);
      if (g.pin || !npc || dist(npc, p) > 2.5) bad.push(z.name + ' 没有走到引路人身边');
      g.stepWorld(1 / 60);
      if (!npc || g.near?.o !== npc) bad.push(z.name + ' 收起路标后不能交谈');
      const id = 'road_' + map;
      g.save.tracked = id;
      const list = SIDE[id].steps;
      for (const [step, s] of list.entries()) {
        if (s.type === 'kill') continue;
        g.save.side[id] = { step, count: 0 };
        const dest = g.quests.target();
        if (!dest) { bad.push(s.text + ' 没有目标'); continue; }
        follow(s.text, dest, true);
      }
    }
  }
  return bad;
}
