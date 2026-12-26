// 短仇恨、大图片区与区内中转检查

export function zonesAndAggro({ J, begin, full, steps }) {
  const { game: g, ui, hud, makeFoe, ZONE_DATA, ZONE_SYS } = J();
  const { ZONES, TRANSITS, zoneAt } = ZONE_DATA;
  const { transitOpen, openTransit, transitTo } = ZONE_SYS;
  const bad = [];
  const check = (ok, m) => { if (!ok) bad.push(m); };

  // 1. 短仇恨与短追击
  {
    begin(full({ map: 'fort', main: 9 }));
    const p = g.player;
    const f = makeFoe('thug', -26, 5, 10, { hx0: -26, hz0: 5 });
    g.foes = [f];
    g.place(f, -26, 5);
    f.hx0 = f.x;
    f.hz0 = f.z;
    g.place(p, f.x + 7.8, f.z);
    steps(30, () => { p.inv = 1; });
    check(!f.aggro, `普通小兵在 7.8m 处不应发觉（当前 ${Math.hypot(p.x - f.x, p.z - f.z).toFixed(1)}m）`);

    g.place(p, f.x + 6.2, f.z);
    steps(3, () => { p.inv = 1; });
    check(f.aggro, '普通小兵在 6.2m 处没有发觉');

    g.place(p, f.x + 13.5, f.z);
    steps(240, () => {
      g.place(p, f.x + 13.5, f.z);
      p.inv = 1;
    });
    check(!f.aggro && f.back != null, '普通小兵拉远 13m 以上 4 秒仍未脱战回巢');

    const boss = makeFoe('chief', -26, 5, 12);
    g.foes = [boss];
    g.place(boss, -26, 5);
    boss.hx0 = boss.x;
    boss.hz0 = boss.z;
    g.place(p, boss.x + 8.2, boss.z);
    steps(3, () => { p.inv = 1; });
    check(boss.aggro, '首领在 8.2m 处没有保持发觉');
  }

  // 2. 七张地图的片区与中转点完整性与站位安全
  const allMaps = ['town', 'grove', 'valley', 'fort', 'temple', 'wudang', 'snow'];
  for (const id of allMaps) {
    begin(full({ map: id, main: 17, flags: {} }));
    const zs = ZONES[id] || [];
    const trs = TRANSITS[id] || [];
    check(zs.length >= 3, `${id} 片区不足 3 个`);
    check(trs.length >= 3, `${id} 中转点不足 3 处`);
    for (const z of zs) {
      check(zoneAt(id, z.x, z.z)?.id === z.id, `${id} 片区 ${z.name} 定位错误`);
    }
    for (const t of trs) {
      check(g.walkable(t.x, t.z), `${id} 中转点 ${t.name} (${t.x}, ${t.z}) 不可走`);
      check(!g.solidAt(t.x, t.z), `${id} 中转点 ${t.name} (${t.x}, ${t.z}) 卡在景物里`);
      for (const r of g.map.rests || []) {
        const d = Math.hypot(t.x - r.x, t.z - r.z);
        check(d >= 3, `${id} 中转点 ${t.name} 离歇脚点 ${r.name} 过近（${d.toFixed(1)}m）`);
      }
      for (const n of g.npcs || []) {
        if (!n.talk) continue;
        const d = Math.hypot(t.x - n.x, t.z - n.z);
        check(d >= 3, `${id} 中转点 ${t.name} 离人物 ${n.name} 过近（${d.toFixed(1)}m）`);
      }
    }
  }

  // 3. 青溪镇默认全通，野图远端走近打通，战斗中拦截，非战斗可中转
  {
    begin(full({ map: 'town', main: 1, flags: {} }));
    check(TRANSITS.town.every(t => transitOpen(g, t)), '青溪镇中转点未默认全通');
    const dst = TRANSITS.town[2];
    const okTown = transitTo(g, dst);
    check(okTown && Math.hypot(g.player.x - dst.x, g.player.z - dst.z) < 2.2, '青溪镇中转传送失败');
    check(g.mapZone?.id === zoneAt('town', g.player.x, g.player.z)?.id, '中转后当前片区未更新');

    begin(full({ map: 'temple', main: 14, flags: {} }));
    const remote = TRANSITS.temple[2];
    check(!transitOpen(g, remote), '少室山远端中转点开局不应已通');
    g.foes = [];
    g.place(g.player, remote.x, remote.z);
    steps(3);
    check(transitOpen(g, remote) && g.save.flags['tr_' + remote.id] === 1, '走近中转点没有自动打通');

    // 战斗中拦截
    const f = makeFoe('monk', remote.x + 2, remote.z, 13, { aggro: true, seen: 9 });
    g.foes = [f];
    const x0 = g.player.x;
    openTransit(g, remote);
    check(!ui.dlg, '战斗中还能打开中转对话');
    check(!transitTo(g, TRANSITS.temple[0]) && Math.abs(g.player.x - x0) < .1, '战斗中仍能执行区内中转');

    // 清场后正常中转 + 小地图与舆图底栏无异常文字
    g.foes = [];
    check(transitTo(g, TRANSITS.temple[0]), '脱战后无法中转回入口');
    ui.open('map');
    const barTxt = ui.win?.querySelector('.atlas-local')?.textContent || '';
    check(barTxt.includes('本图片区') && barTxt.includes('区内中转') && !/undefined|null|NaN/.test(barTxt), '舆图底栏缺少片区/中转信息或含异常字样');
    ui.close();

    const said = [];
    const raw = hud.text;
    hud.text = function (s, ...rest) { said.push(String(s)); return raw.call(this, s, ...rest); };
    try { hud.draw(g, 1 / 60); } finally { hud.text = raw; }
    check(said.some(s => s.includes(g.map.name) && s.includes(g.mapZone.name)), '小地图下方未显示片区名称');
  }

  return bad;
}
