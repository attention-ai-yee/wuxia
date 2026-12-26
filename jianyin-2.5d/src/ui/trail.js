// 线画在人物、敌人与采集点下面。手动路标用金色，任务路线沿用青色。
export function drawTrail(g, G, u, cx, cy, scale, radius) {
  const r = G.trail;
  if (!r) return;
  const p = G.player, manual = G.pin, color = manual ? '#ffe29c' : '#a6ffe4';
  g.save();
  g.translate(cx, cy);
  if (r.line?.length) {
    g.beginPath();
    g.moveTo(0, 0);
    for (let k = r.at; k < r.line.length; k++) {
      const q = r.line[k], x = (q.x - p.x) * scale, y = (q.z - p.z) * scale;
      g.lineTo(x, y);
      if (Math.hypot(x, y) > radius + 10 * u) break;
    }
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 4.2 * u;
    g.strokeStyle = manual ? '#63431f' : '#1d5149';
    g.stroke();
    g.setLineDash([4.5 * u, 3.5 * u]);
    g.lineWidth = 2.4 * u;
    g.strokeStyle = color;
    g.stroke();
    g.setLineDash([]);
  }
  if (manual) {
    const x = (manual.x - p.x) * scale, y = (manual.z - p.z) * scale;
    const f = Math.min(1, (radius - 9 * u) / Math.hypot(x, y));
    g.translate(x * f, y * f);
    g.scale(u, u);
    g.beginPath();
    g.moveTo(0, 6); g.lineTo(0, -7); g.lineTo(9, -4); g.lineTo(0, 0);
    g.lineWidth = 3; g.strokeStyle = '#49351c'; g.stroke();
    g.lineWidth = 1.25; g.fillStyle = g.strokeStyle = color; g.fill(); g.stroke();
  }
  g.restore();
}
