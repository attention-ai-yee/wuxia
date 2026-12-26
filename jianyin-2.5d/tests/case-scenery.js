// 画面和碰撞要对得上。贴图载入时已沿纵轴翻转，采样高度从地面算起。
export function scenery({ J, begin, full }) {
  const { game: g, A } = J(), bad = [];
  const check = (ok, msg) => { if (!ok) bad.push(msg); };
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  for (const key of ['b_gate_fort', 'b_archway']) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.drawImage(A.tex[key].image, 0, 0, 128, 128);
    const alpha = (x, y) => ctx.getImageData(x * 128, y * 128, 1, 1).data[3];
    const x = key === 'b_gate_fort' ? .58 : .5;
    for (const h of [.2, .28, .36]) {
      check(alpha(x, h) < 12, key + ' 门洞没有抠空');
      check(alpha(x - .19, h) > 160 && alpha(x + .19, h) > 160, key + ' 门柱丢失');
    }
  }
  for (const key of ['p_wagon', 'p_packhorse', 'p_dummy', 'p_fishing_spot', 'p_tent', 'p_watchtower', 'p_cage', 'p_stele', 'p_pagoda']) {
    check(A.tex[key] && A.tex['deep_' + key], key + ' 缺贴图或进深');
  }
  const scenes = [
    ['town', 0, 'escort', 'manor', 'weapons'], ['grove', 4, 'tent', 'flag', 'stele'],
    ['valley', 7, 'cage', 'incense', 'ruin'], ['fort', 9, 'tower', 'fortgate', 'weapons'],
    ['temple', 11, 'temple', 'pagoda', 'pavilion'], ['wudang', 13, 'tao', 'pavilion', 'stone'],
    ['snow', 15, 'tent', 'tower', 'ruin'],
  ];
  let spots = 0, gates = 0;
  for (const [map, main, ...kinds] of scenes) {
    begin(full({ map, main }));
    const items = g.map.props;
    for (const k of kinds) check(items.some(p => p.k === k), map + ' 缺少布景 ' + k);
    for (const p of items) {
      if (p.k !== 'archway' && p.k !== 'fortgate') continue;
      const x = p.k === 'fortgate' ? 18 : p.x;
      for (const dir of [-1, 1]) {
        const rider = { x, z: p.z - dir * 2.2, rad: g.player.rad };
        g.move(rider, 0, dir * 4.4);
        check(Math.abs(rider.z - p.z - dir * 2.2) < .05, map + ' 门洞挡路 ' + x);
      }
      gates++;
    }
    for (const sp of g.fishSpots) {
      const gear = items.find(p => p.k === 'angling' && Math.hypot(p.x - sp.x, p.z - sp.z) < 1.3);
      check(gear && g.walkable(gear.x, gear.z) && !g.solidAt(gear.x, gear.z), sp.name + ' 钓具悬空或埋在障碍物里');
      check(g.walkable(sp.x, sp.z) && !g.solidAt(sp.x, sp.z), sp.name + ' 脚下有障碍');
      spots++;
    }
  }
  check(spots === 8 && gates >= 6, '钓点或门洞缺失');
  return bad;
}
