// 战斗界面：文字里不能漏出 undefined 之类；冷却中图标变暗，好了变亮
export function hudCheck({ J, begin, full }) {
  const { game: g, hud, SIDE, SKILLS } = J(), bad = [], text = hud.text;
  const paint = where => {
    const said = []; hud.text = function (s, ...rest) { said.push(String(s)); return text.call(this, s, ...rest); };
    try { hud.draw(g, 1 / 60); } finally { hud.text = text; }
    for (const s of said) if (/undefined|null|NaN|\[object/.test(s)) bad.push(`${where} 显示了「${s}」`);
    return said;
  };
  begin(full()); paint('平时');
  for (const id in SIDE) SIDE[id].steps.forEach((step, i) => {
    g.save.side = { [id]: { step: i, count: 0 } }; g.save.tracked = id;
    const said = paint(`支线「${SIDE[id].title}」第 ${i + 1} 步`);
    if (g.quests.target() && step.n && !said.some(s => s.includes(`/${step.n}）`))) bad.push(`支线「${SIDE[id].title}」第 ${i + 1} 步没有显示进度`);
  });
  g.save.tracked = null;
  // 逐门武学量图标亮度
  const lum = i => {
    const u = hud.u, S = 58 * u, x = innerWidth / 2 - (5 * S + 48 * u) / 2 + i * (S + 12 * u), y = innerHeight - S - 34 * u, k = hud.d;
    const d = hud.g.getImageData((x + S * .1) * k, (y + S * .1) * k, S * .5 * k, S * .25 * k).data; let v = 0; for (let q = 0; q < d.length; q += 4) v += d[q] + d[q + 1] + d[q + 2]; return v / d.length / 3 * 4;
  };
  const p = g.player;
  for (const id in SKILLS) {
    g.save.slots[0] = id; p.qi = 999; p.cds = {}; g.time += 9; paint(SKILLS[id].name); const on = lum(0);
    p.cds[id] = SKILLS[id].cd; paint(SKILLS[id].name + '冷却'); const off = lum(0);
    if (on < off * 1.5) bad.push(`${SKILLS[id].name} 冷却前后亮度差不够：${on.toFixed(0)} 对 ${off.toFixed(0)}`);
  }
  return bad;
}
