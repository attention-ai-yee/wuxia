/** 押镖：三种镖、两条路都走得到头，三件路上的事都能了结，马一直套在车前 */
export async function escort({ J, begin, full, until, nearest }) {
  const { game: g, ui } = J(), c = g.controls, bad = [], check = (ok, m) => { if (!ok) bad.push(m); };
  const pick = t => { while (ui.dlg && !ui.dlg.querySelector('.ch button')) ui.dlgNext(); const b = ui.dlg && [...ui.dlg.querySelectorAll('.ch button')].find(q => q.textContent.includes(t)); if (!b) return false; b.click(); return true; };
  const run = async (kind, road, pool, toll) => {
    const name = `${kind} ${road} ${pool[0]}`; begin(full({ map: 'town', escorts: 5 })); const sp = g.save.sp; g.startEscort(kind); if (!await until(() => g.escort)) return void bad.push(name + ' 没有开始');
    g.escort.pool = [...pool]; const p = g.player, seen = new Set(); let gone = 0, last = 0;
    for (let i = 0; i < 60 * 400 && g.escort; i++) {
      const e = g.escort; last = e.x; p.hp = g.stats.maxHp; p.inv = 1; e.hp = Math.max(e.hp, e.max * .5);
      if (ui.dlg) { if (!pick(road === 'main' ? '大路' : '南坡') && !pick(toll)) { bad.push(name + ' 对话没有出路'); break; } continue; }
      if (e.halt) seen.add(e.halt);
      if (i % 20 === 0) { const h = e.halt === 'bolt'; g.place(p, h ? e.hx - 1 : e.x - 1.5, h ? e.hz + .6 : e.z + 1.2); const f = nearest(); if (f && f.aggro && Math.hypot(f.x - p.x, f.z - p.z) < 16) g.killFoe(f, {}); }
      if (e.halt === 'axle' || e.halt === 'bolt') { if (i % 20 === 5) c.perform('use', 'KeyF'); } else c.release('KeyF');
      g.update(1 / 60);
      const lead = Math.hypot(e.hx - e.x, e.hz - e.z); if (g.escort && (lead < 1 || lead > 3.4)) gone++;
    }
    c.release('KeyF'); check(!g.escort, `${name} 停在 ${last.toFixed(1)}`); check(g.save.sp > sp, name + ' 没有赏'); check(gone < 90, `${name} 马和车脱开 ${gone} 帧`);
    return seen;
  };
  const a = await run('plain', 'main', ['axle'], '要钱没有'), b = await run('swift', 'south', ['bolt', 'toll'], '图个平安'), d = await run('heavy', 'main', ['toll'], '要钱没有');
  check(a?.has('axle'), '车轴没有断过'); check(b?.has('bolt'), '马没有惊过'); check(d, '重镖没有走完');
  // 车毁算失败
  begin(full({ map: 'town' })); const n = g.save.escorts || 0; g.startEscort('plain'); await until(() => g.escort); g.escort.hp = 0; g.update(1 / 60); check(!g.escort && !g.guard && (g.save.escorts || 0) === n, '车毁了还算送到');
  return bad;
}
