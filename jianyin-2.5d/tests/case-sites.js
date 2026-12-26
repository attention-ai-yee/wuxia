/** 野地：每处营地、强敌、歇脚处都在能走到的地方，清光有赏，过几趟才被占回，敌人等级每张图固定 */
export function sites({ J, begin, full, steps }) {
  const { game: g, makeMap, DANGER, RULES: { SITE, foeLevel, bossLevel, xpFade, LEVEL } } = J(), bad = [], check = (ok, m) => { if (!ok) bad.push(m); }, kill = id => { for (const f of g.foes) if (f.site === id && !f.dead) g.killFoe(f, {}); };
  for (const id of ['grove', 'valley', 'fort', 'temple', 'wudang', 'snow']) {
    begin(full({ map: id, main: 17, lv: 20 })); const m = g.map; check(m.camps.length && m.guards.length && m.rests.length, id + ' 少了营地、强敌或歇脚处');
    for (const c of [...m.camps, ...m.guards]) {
      const mine = g.foes.filter(f => f.site === c.id); check(mine.length, `${id} ${c.name} 没有人`); check(mine.every(f => g.walkable(f.x, f.z) && !g.solidAt(f.x, f.z)), `${id} ${c.name} 有人站在走不到的地方`);
      const s = g.save, silver = s.silver, sp = s.sp; kill(c.id); steps(2); check(s.silver > silver && s.sp > sp, `${id} ${c.name} 清光没有赏`); const again = s.silver; steps(5); check(s.silver === again, `${id} ${c.name} 重复给赏`);
    }
    g.enter(id); check(!g.foes.some(f => f.site), id + ' 刚清过的又有人');
    for (let i = 0; i < SITE.back; i++) g.enter(id); check(m.camps.every(c => g.foes.some(f => f.site === c.id)), id + ' 营地过了几趟没有被占回'); check(!m.guards.some(c => g.foes.some(f => f.site === c.id)), id + ' 守关强敌胜过后又回来了');
    const r = m.rests[0]; g.foes = []; g.sites = []; g.place(g.player, r.x, r.z + 1); g.player.hp = 1; steps(3); check(g.near?.t === 'rest', `${id} ${r.name} 走近没有歇脚提示`); let rested = 0; g.rest = () => rested++; g.press('KeyF'); delete g.rest; check(rested, `${id} ${r.name} 按了没有歇脚`);
  }
  // 等级：每张图固定，不随境界和主线变；越往后越高；再入江湖整体更高
  const seen = [];
  for (const id of ['grove', 'valley', 'fort', 'temple', 'wudang', 'snow']) {
    const lvs = [[1, 0], [15, 12], [40, 17]].map(([lv, main]) => { begin(full({ map: id, lv, main })); return g.foes.map(f => f.lv).sort().join(); });
    check(new Set(lvs).size === 1, `${id} 的敌人等级跟着主角变了 ${lvs}`); check(g.foes.every(f => f.lv >= g.map.lv && f.lv <= g.map.lv + LEVEL.top), id + ' 有敌人等级越界'); check(DANGER[id] === g.map.lv, id + ' 舆图写的等级和实际不符'); seen.push(g.map.lv);
  }
  for (const id of ['grove', 'snow']) { begin(full({ map: id, main: 17 })); const mob = g.foes.filter(f => !f.site && !f.boss).map(f => f.lv); check(Math.min(...mob) < Math.max(...mob), id + ' 小兵没有高低'); }
  check(seen.every((v, i) => !i || v > seen[i - 1]), '后面的图等级没有更高 ' + seen); check(foeLevel(2, 1) > bossLevel(21) && foeLevel(2, 2) > foeLevel(2, 1), '再入江湖的敌人没有更强');
  check(xpFade(1, 20) < .5 && xpFade(18, 20) === 1, '打低手的历练没有减少');
  return bad;
}

/** 物件不闪：人从石碑旁走过，石碑自己的明暗不能跳 */
export function still({ J, begin, full }) {
  const { game: g, view } = J(), bad = [], gl = document.getElementById('gl'), c = gl.getContext('webgl2'); begin(full({ map: 'grove', main: 4 })); g.foes = []; g.banner = null;
  const s = g.map.props.find(p => p.k === 'shrine'), y = view.ground(s.x, s.z); let last, worst = 0; view.look(s.x, y, s.z, 0, true); const look = view.look; view.look = () => {}; view.fx.spawn = () => {};
  try {
    for (const dz of [-2.4, -1.7, -1, -.4]) for (let i = last = 0; i < 24; i++) {
      Object.assign(g.player, { x: s.x - 2.8 + i * .2, z: s.z + dz }); g.time = 5; g.paused = true; g.update(0); view.render();
      const k = gl.width / view.w, q = view.project(s.x, y + 1.1, s.z), d = new Uint8Array(12 * 12 * 4); c.readPixels(Math.round(q.x * k) - 6, Math.round((view.h - q.y) * k) - 6, 12, 12, c.RGBA, c.UNSIGNED_BYTE, d); let v = 0; for (let j = 0; j < d.length; j += 4) v += d[j] + d[j + 1] + d[j + 2]; v /= 12 * 12 * 3;
      if (last) worst = Math.max(worst, Math.abs(v - last) / last); last = v;
    }
  } finally { view.look = look; delete view.fx.spawn; g.paused = false; }
  window.__still = worst; if (worst > .06) bad.push(`人走过石碑时，石碑明暗跳了 ${(worst * 100).toFixed(0)}%`);
  return bad;
}
