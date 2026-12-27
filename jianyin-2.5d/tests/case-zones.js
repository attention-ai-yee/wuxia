// 原来的落点只作回归样本，旧行迹仍能在这些坐标继续走。
const LANDINGS = {
  town: [
    { id: 't_west', name: '西市茶坊', x: -45, z: 3.2 },
    { id: 't_east', name: '东街镖坊', x: 36, z: 3.5 },
    { id: 't_south', name: '南岸渡坊', x: 21, z: 24.5 },
  ],
  grove: [
    { id: 'g_entry', name: '竹林西口', x: -45, z: 2 },
    { id: 'g_hut', name: '溪畔竹庐', x: 24.5, z: 65.8 },
    { id: 'g_south', name: '竹寨外道', x: -24, z: 56.5 },
  ],
  valley: [
    { id: 'v_entry', name: '草庐石阶', x: -33, z: 18.5 },
    { id: 'v_tea', name: '溪边茶座', x: 50, z: -8.5 },
    { id: 'v_east', name: '东谷花径', x: 65, z: 24.5 },
  ],
  fort: [
    { id: 'f_entry', name: '寨西官道', x: -37, z: 6.5 },
    { id: 'f_mid', name: '寨场中口', x: 11, z: 5.5 },
    { id: 'f_well', name: '枯井歇处', x: 57, z: 23.2 },
  ],
  temple: [
    { id: 's_entry', name: '山门石阶', x: 3.5, z: 29 },
    { id: 's_spring', name: '后山山泉', x: -43, z: -10.2 },
    { id: 's_south', name: '南麓茶亭', x: 14, z: 53.6 },
  ],
  wudang: [
    { id: 'w_entry', name: '云台前阶', x: -32, z: 18.5 },
    { id: 'w_pine', name: '松风石桌', x: 45, z: -10 },
    { id: 'w_south', name: '松涛石座', x: 53.5, z: 38 },
  ],
  snow: [
    { id: 'n_entry', name: '雪岭西口', x: -33, z: 21.5 },
    { id: 'n_hut', name: '猎户小屋', x: 59, z: 26.2 },
    { id: 'n_south', name: '雪松木棚', x: 16, z: 56.4 },
  ],
};

export function zonesAndAggro({ J, begin, full, steps }) {
  const { game: g, ui, hud, makeFoe, ZONE_DATA, ZONE_SYS } = J();
  const { ZONES, zoneAt } = ZONE_DATA;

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

  // 2. 七张地图的片区与原落点完整性与站位安全
  const allMaps = ['town', 'grove', 'valley', 'fort', 'temple', 'wudang', 'snow'];
  for (const id of allMaps) {
    const zs = ZONES[id] || [];
    const landing = LANDINGS[id][0];
    begin(full({ map: id, at: [landing.x, landing.z], main: 17, flags: { ['tr_' + landing.id]: 1 } }));
    const owner = g.map, foot = g.player;
    check(Math.hypot(foot.x - landing.x, foot.z - landing.z) < .1, id + ' 旧落点变化');
    g.foes = [];
    const path = LANDINGS[id];
    for (const to of [path[1], path[2], path[1], path[0]]) {
      g.pin = { ...to, label: to.name, tracked: g.save.tracked };
      g.trail = null;
      for (let i = 0; i < 480; i++) {
        ZONE_SYS.stepZones(g);
        if (!g.trail?.work) break;
      }
      const line = g.trail?.line || [];
      for (const point of line) {
        const x = foot.x, z = foot.z;
        if (Math.hypot(point.x - x, point.z - z) > 2.6) break;
        g.move(foot, point.x - x, point.z - z);
        g.stepWorld(1 / 60);
        if (g.near?.t === 'transit' || g.moving || g.map !== owner || ui.dlg) {
          bad.push(id + ' 步行时触发跳转或对话');
          break;
        }
      }
      check(Math.hypot(foot.x - to.x, foot.z - to.z) <= ZONE_DATA.ROUTE.arrive, id + ' 走不到' + to.name);
    }
    for (const e of owner.exits) {
      check(e.to !== id && J().makeMap(e.to).exits.some(r => r.to === id), id + ' 出口无法往返 ' + e.label);
    }
    check(g.save.main === 17 && g.save.flags['tr_' + landing.id] && !g.save.flags['tr_' + path[1].id], id + ' 步行改动了进度');
    const trs = LANDINGS[id];
    check(zs.length >= 3, `${id} 片区不足 3 个`);
    check(trs.length >= 3, `${id} 原落点不足 3 处`);
    for (const z of zs) {
      check(zoneAt(id, z.x, z.z)?.id === z.id, `${id} 片区 ${z.name} 定位错误`);
    }
    for (const t of trs) {
      check(g.walkable(t.x, t.z), `${id} 原落点 ${t.name} (${t.x}, ${t.z}) 不可走`);
      check(!g.solidAt(t.x, t.z), `${id} 原落点 ${t.name} (${t.x}, ${t.z}) 卡在景物里`);
      for (const r of g.map.rests || []) {
        const d = Math.hypot(t.x - r.x, t.z - r.z);
        check(d >= 3, `${id} 原落点 ${t.name} 离歇脚点 ${r.name} 过近（${d.toFixed(1)}m）`);
      }
      for (const n of g.npcs || []) {
        if (!n.talk) continue;
        const d = Math.hypot(t.x - n.x, t.z - n.z);
        check(d >= 3, `${id} 原落点 ${t.name} 离人物 ${n.name} 过近（${d.toFixed(1)}m）`);
      }
    }
  }

  // 同图只能指路。旧的打通标记不能重新开出跳转按钮。
  {
    begin(full({ map: 'temple', flags: { tr_s_spring: 1 } }));
    steps(2);
    ui.atlas();
    const bar = ui.win.querySelector('.atlas-local');
    check(bar?.textContent.includes('本图片区') && !/中转|已通|未到|undefined|null|NaN/.test(bar.textContent) &&
      !ui.win.querySelector('[data-transit]'), '舆图仍有中转或丢失指路');
    check(!ZONE_DATA.TRANSITS && !ZONE_SYS.transitTo, '仍有同图跳转入口');
    ui.close();
    const said = [];
    const raw = hud.text;
    hud.text = function (s, ...rest) { said.push(String(s)); return raw.call(this, s, ...rest); };
    try { hud.draw(g, 1 / 60); } finally { hud.text = raw; }
    check(said.some(s => s.includes(g.map.name) && s.includes(g.mapZone.name)), '小地图下方未显示片区名称');
  }

  return bad;
}
