// 路要有弯有岔，敌人隔着坡坎会绕过来
const WIND = 1.02;   // 实走距离与直线距离之比的下限。只求不是一条直线，弯多少看地势

export function detour({ J, begin, full, steps }) {
  const g = J().game, bad = [], S = .8;
  for (const id of ['grove', 'valley', 'fort', 'snow']) {
    begin(full({ map: id })); const p = g.player, b = g.map.boss, C = g.paths, key = (i, j) => i * 1000 + j;
    const start = [Math.round(p.x / S), Math.round(p.z / S)], goal = [Math.round(b.x / S), Math.round(b.z / S)], best = new Map([[key(...start), 0]]), heap = [[0, ...start]];
    // 走八个方向，斜走按 1.41 计
    let found = 0; while (heap.length && !found) {
      let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i;
      const [d, i, j] = heap.splice(m, 1)[0]; if (d > best.get(key(i, j))) continue; if (Math.hypot(i - goal[0], j - goal[1]) < 2) { found = d; break; }
      const y = C.cell(i, j) ?? p.gy;
      for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) if (a || c) { const h = C.cell(i + a, j + c); if (h === null || Math.abs(h - y) > .72) continue; const e = d + Math.hypot(a, c), k = key(i + a, j + c); if (e < (best.get(k) ?? 1e9)) { best.set(k, e); heap.push([e, i + a, j + c]); } }
    }
    const ratio = found * S / Math.hypot(p.x - b.x, p.z - b.z); (globalThis.__wind ||= {})[id] = +ratio.toFixed(2);
    if (!(ratio >= WIND)) bad.push(`${id} 从入口到首领实走只有直线的 ${ratio.toFixed(2)} 倍，路太直`);
    const loops = g.map.roads.length; if (loops < 3) bad.push(`${id} 只有 ${loops} 条路`);
  }
  // 坡坎两侧
  for (const [id, x, z, fx, fz] of [['grove', -27, -7, -15, -7], ['valley', -10, 9, -10, 20], ['fort', -22, -6, -6, -6]]) {
    begin(full({ map: id })); const p = g.player, f = J().makeFoe('thug', fx, fz, 1, { aggro: true, seen: 99, leashless: true, atk: 0 }); g.foes = [f]; g.place(p, x, z); g.place(f, fx, fz);
    if (g.paths.clear(f.x, f.z, p.x, p.z)) bad.push(`${id} 选的位置没有隔着坡`);
    let t = 0; while (Math.hypot(f.x - p.x, f.z - p.z) > 3.8 && t < 14) { steps(10, () => { p.hp = 999; p.inv = 1; }); t += 1 / 6; }
    if (t >= 14) bad.push(`${id} 敌人绕不过坡来，停在 ${f.x.toFixed(1)},${f.z.toFixed(1)}`);
  }
  return bad;
}

/** 地形要讲得通：坡有来处，桥接得上岸，水边的树不压桥不悬空，镇子不止一条街 */
export function terrain({ J }) {
  const { makeMap, cover } = J(), bad = [];
  for (const id of ['town', 'grove', 'valley', 'fort', 'temple', 'wudang', 'snow']) {
    const m = makeMap(id), W = m.w / 2, D = m.d / 2, rise = (x, z) => m.rise?.(x, z) || 0, dry = m.water ? m.water.y + .3 : -.5;
    for (const [p] of m.ridges || []) {
      const [x, z, w] = p[0], rooted = Math.abs(x - m.ox) > W - 3 || Math.abs(z - m.oz) > D - 3 || [-w / 2, 0, w / 2].some(b => m.height(x, z + b) - rise(x, z + b) > 1);
      if (!rooted && Math.min(...p.map(q => q[2])) < 6) bad.push(`${id} 有一道坡孤零零立在 ${x},${z}`);
      for (let i = 1; i < p.length; i++) if (p[i][2] > p[i - 1][2] + .7) bad.push(`${id} ${x},${z} 的坡越往前越宽`);
    }
    for (const k of m.decks) for (const s of [-1, 1]) {
      const at = (a, b) => k.axis === 'x' ? [k.c[0] + s * a, k.c[1] + b] : [k.c[0] + b, k.c[1] + s * a], L = k.len / 2, name = `${id} ${k.c} 的桥`;
      for (const b of [-k.wid / 2, 0, k.wid / 2]) { const h = m.height(...at(L, b)); if (h < dry || Math.abs(h - k.ends[s < 0 ? 0 : 1]) > .3) bad.push(`${name} 桥头没有落在岸上（差 ${(h - k.ends[s < 0 ? 0 : 1]).toFixed(2)}）`); }
      for (let a = 0; a <= 3.5; a += .5) for (const b of [-1, 0, 1]) { const [x, z] = at(L + a, b); if (rise(x, z) > .05) { bad.push(`${name} 桥头有坡挡着`); a = 9; break; } if (m.props.some(p => !['bush', 'hills', 'bank'].includes(p.k) && !p.float && Math.hypot(p.x - x, p.z - z) < .7)) { bad.push(`${name} 桥头有东西挡着`); a = 9; break; } }
      let wet = 0; for (let a = -L; a <= L; a += .25) if (m.height(...at(a, 0)) < dry) wet++; if (wet < 6) bad.push(`${name} 底下没有水`);
    }
    for (const e of m.exits) for (let a = 0; a < 6.3; a += .5) if (rise(e.x + Math.cos(a) * 2.5, e.z + Math.sin(a) * 2.5) > .8) { bad.push(`${id} 去${e.label}的路口被坡堵着`); break; }
    for (const p of m.props) {
      if (!['pine', 'ginkgo', 'bamboo', 'peach', 'willow', 'maple', 'bamboo2', 'camphor', 'rock'].includes(p.k) || p.y !== undefined) continue;
      const c = cover(m, p), at = `${id} ${p.k} ${p.x.toFixed(1)},${p.z.toFixed(1)}`;
      if (c.deck) bad.push(at + ' 压在桥上'); if (!c.root) bad.push(at + ' 根悬在岸外'); if (c.wet > .25) bad.push(at + ' 大半映在水面上');
    }
  }
  const t = makeMap('town'), who = t.npcs.filter(n => n.id !== 'walker'), part = { 上街: n => n.z < -8, 主街: n => n.z >= -8 && n.z < 4.5, 河街南岸: n => n.z >= 4.5 };
  for (const k in part) { const n = who.filter(part[k]).length; if (!n) bad.push(`青溪镇 ${k} 没有人`); if (n > who.length * .6) bad.push(`青溪镇的人都挤在${k}`); }
  return bad;
}
