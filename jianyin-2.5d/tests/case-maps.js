// 路要有弯有岔，敌人隔着坡坎会绕过来
const WIND = 1.15;   // 实走距离与直线距离之比的下限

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
    const ratio = found * S / Math.hypot(p.x - b.x, p.z - b.z); (window.__wind ||= {})[id] = +ratio.toFixed(2);
    if (!(ratio >= WIND)) bad.push(`${id} 从入口到首领实走只有直线的 ${ratio.toFixed(2)} 倍，路太直`);
    const loops = g.map.roads.length; if (loops < 3) bad.push(`${id} 只有 ${loops} 条路`);
  }
  // 坡坎两侧
  for (const [id, x, z, fx, fz] of [['grove', -17, 0, -17, 11], ['valley', 0, 11, 0, 19], ['fort', 5, 0, 3, 8]]) {
    begin(full({ map: id })); const p = g.player, f = J().makeFoe('thug', fx, fz, 1, { aggro: true, seen: 99, leashless: true, atk: 0 }); g.foes = [f]; g.place(p, x, z); g.place(f, fx, fz);
    if (g.paths.clear(f.x, f.z, p.x, p.z)) bad.push(`${id} 选的位置没有隔着坡`);
    let t = 0; while (Math.hypot(f.x - p.x, f.z - p.z) > 3.8 && t < 14) { steps(10, () => { p.hp = 999; p.inv = 1; }); t += 1 / 6; }
    if (t >= 14) bad.push(`${id} 敌人绕不过坡来，停在 ${f.x.toFixed(1)},${f.z.toFixed(1)}`);
  }
  return bad;
}
