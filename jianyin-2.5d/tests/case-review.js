// 从同一处重新挑战，力竭窗口、历练、静态场景和可交互物件一起核对。
export async function reviewCases({ J, begin, full, until }) {
  const { game: g, ui, view } = J(), bad = [];
  const check = (ok, why) => { if (!ok) bad.push(why); };
  begin(full({ map: 'temple', main: 11, lv: 12 }));
  const s = g.save, ter = view.ter, first = g.foes.find(e => e.boss);
  const fight = async () => {
    const f = g.foes.find(e => e.boss);
    g.bossStart(f);
    f.block = 0;
    f.hp = Math.ceil(f.maxHp * .5);
    g.hitFoe(f, { type: 'dot', mul: .5 });
    f.hp = f.maxHp;
    g.player.inv = 0;
    g.hurtPlayer(1e6, f);
    if (!await until(() => ui.win?.querySelector('.big'))) { bad.push('力竭后没有再起按钮'); return; }
    const info = ui.win.querySelector('.review-notes');
    check(info?.textContent.includes('圆觉') && info.textContent.includes('拆招 2 / 4'), '未保留对手恢复前的最低气血');
    ui.win.querySelector('.big').click();
    check(await until(() => g.player.hp > 0), '没有回到战场');
  };
  await fight();
  check(s.flags.study_luohan_0 && s.flags.study_luohan_1 && !s.flags.study_luohan_2, '拆招关口不符');
  check(s.lv > 12 || s.xp > 0, '没有结算第一次拆招');
  check(g.foes.every(f => f !== first && f.hp === f.maxHp) && !g.boss && view.ter === ter, '复起时没有重设敌群或重复建立地形');
  const progress = [s.lv, s.xp, s.sp].join(',');
  await fight();
  check([s.lv, s.xp, s.sp].join(',') === progress, '反复挑战同一段可以刷历练');
  g.enter('wudang');
  check(view.ter !== ter && view.map.id === 'wudang', '换图后仍显示旧地形');
  return bad;
}
