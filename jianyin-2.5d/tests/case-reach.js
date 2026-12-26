// 兵器距离：开局的刀剑要贴近才砍得到，越好的够得越远；离得远时不会自己扑过去打中
export function reach({ J, begin, full, steps }) {
  const { game: g, view, makeFoe } = J(), bad = [], check = (ok, m) => { if (!ok) bad.push(m); }, far = {};
  /** 站着不动打完一整套，敌人在 d 步外不动，打没打中 */
  const hits = (weapon, d) => {
    begin(full({ map: 'fort', weapon, armed: weapon !== 'vajra', inner: 'chunyang', slots: [], weapons: { fist: 0, [weapon]: 0 } }));
    const p = g.player; g.place(p, -28, 1);
    const f = makeFoe('brute', p.x + d, p.z, 1, { stun: 99 }), x = f.x, z = f.z; f.hp = f.maxHp = 1e6; f.armor = f.block = 0; f.poise = f.poiseV = 1e9; g.foes = [f];
    const px = p.x, pz = p.z; let act = null; g.mouse.l = true;
    steps(110, () => { const q = view.project(x, .6, z); g.mouse.x = q.x; g.mouse.y = q.y; f.x = x; f.z = z; f.stun = 9; p.inv = 1; if (p.act !== act) { act = p.act; p.x = px; p.z = pz; } });
    g.mouse.l = false; return f.hp < 1e6;
  };
  for (const w of ['iron', 'lake', 'frost', 'heaven', 'wild', 'sand', 'dragon', 'vajra']) { let d = 1.6; while (d < 7 && hits(w, d + .2)) d += .2; far[w] = +d.toFixed(1); }
  console.log('兵器距离 ' + JSON.stringify(far));
  check(far.iron <= 3.8 && far.wild <= 3.8, `开局的刀剑 ${far.iron}、${far.wild} 步外就打得到，太远`);
  for (const [a, b] of [['iron', 'lake'], ['lake', 'frost'], ['frost', 'heaven'], ['wild', 'sand'], ['sand', 'dragon']]) check(far[b] > far[a], `${b} 没比 ${a} 够得远`);
  check(far.heaven >= far.iron + 1, '神兵只比开局的剑远一点点，换剑没感觉');
  return bad;
}
