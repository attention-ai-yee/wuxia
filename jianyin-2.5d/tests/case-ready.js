// 按实际快捷键与手动出招对照。只改显示时，武学栏也不能先替玩家拔刀或付气血。
export function readyCases({ J, begin, full, steps }) {
  const { game: g, view, hud, makeFoe, SKILLS } = J();
  const bad = [];
  const setup = (slots, mark, options = {}) => {
    const skills = Object.fromEntries(slots.filter(Boolean).map(id => [id, 1]));
    const hearts = { own: { nimai: 1 }, on: { beiming: ['nimai'] }, art: { beiming: 3 } };
    begin(full({ map: 'fort', main: 17, lv: 32, slots, skills, inner: 'chunyang',
      weapon: 'iron', weapons: { fist: 0, iron: 2 }, armed: true, hearts, ...options }));
    const p = g.player;
    g.place(p, -27, 1);
    g.foes = [];
    g.initCombat();
    g.near = g.want = null;
    g.keys.clear();
    g.mouse.l = g.mouse.r = false;
    const f = makeFoe('thug', p.x + 2, p.z, 12, {
      aggro: true, hp: 10000, maxHp: 10000, stun: 9, rest: 99, leashless: true, seen: 99,
    });
    g.place(f, f.x, f.z);
    g.foes = [f];
    f.mark = { k: mark, t: 4, life: 4, tick: 9 };
    view.look(p.x, p.gy, p.z - 1.6, 0, true);
    Object.assign(p, { qi: 90, cds: {}, hurt: 0, inv: 9, act: null });
    return { p, f };
  };
  function read() {
    hud.draw(g, 0);
    const art = [], labels = [];
    const draw = hud.icons.draw, text = hud.text;
    try {
      hud.icons.draw = function(key, id, x, y, size, state, now) {
        if (key.startsWith('art')) art[Number(key.slice(3))] = { id, ...state };
        return draw.call(this, key, id, x, y, size, state, now);
      };
      hud.text = function(label, ...rest) {
        labels.push(String(label));
        return text.call(this, label, ...rest);
      };
      hud.draw(g, 0);
      return { art, labels, next: hud.next?.id };
    } finally {
      hud.icons.draw = draw;
      hud.text = text;
    }
  }
  const feedback = (expected, key = 'KeyE') => {
    g.press(key);
    steps(52);
    const hint = g.texts.find(t => t.input && String(t.s).includes(expected));
    if (!hint || read().labels.filter(s => s.includes(hint.s)).length !== 1) bad.push('收尾提示数量不对 ' + expected);
  };

  let { p, f } = setup(['podao', 'dugu', 'chuanyun'], 'bleed');
  let bar = read();
  if (bar.art[0].ready || bar.art[0].glow || bar.art[2].ready || bar.art[2].glow) bad.push('缺刀或弓仍然亮招');
  if (!bar.art[1].ready || !bar.art[1].glow || bar.next !== 'dugu') bad.push('漏掉能用的剑法');
  if (!hud.hotbar.info(g, { act: 'art', i: 0 }).lines.some(([s]) => s.includes('需要刀'))) bad.push('悬停没说明缺刀');
  g.press('KeyE');
  if (!(p.cds.dugu > 0) || p.cds.podao || p.cds.chuanyun) bad.push('按键和能用的兵器不符');

  ({ p } = setup(['podao'], 'bleed', { armed: false, weapons: { fist: 0, iron: 0, wild: 1, sand: 0 } }));
  if (!read().art[0].ready || g.save.armed || g.save.weapon !== 'iron') bad.push('预览时拔刀或漏算行囊');
  g.press('KeyE');
  if (g.save.weapon !== 'sand' || !g.save.armed || !(p.cds.podao > 0)) bad.push('没自动拔出攻击最高的刀');

  ({ p } = setup(['chuanyun'], 'bleed', { weapons: { fist: 0, iron: 2, hunt: 1 } }));
  if (read().next !== 'chuanyun') bad.push('行囊有弓没提示穿云箭');
  g.press('KeyE');
  if (g.save.weapon !== 'hunt' || !(p.cds.chuanyun > 0)) bad.push('收尾没有自动取弓');

  ({ p } = setup(['luohan'], 'off', { inner: 'taijixin' }));
  p.qi = 0;
  g.flow.n = 1;
  if (read().next !== 'luohan') bad.push('借力免耗时没亮招');
  g.press('KeyE');
  if (!(p.cds.luohan > 0)) bad.push('借力免耗时没收尾');

  ({ p } = setup(['tieshan', 'luohan'], 'off', { inner: 'beiming' }));
  p.qi = SKILLS.luohan.cost;
  if (read().next || hud.choices?.[0]?.id !== 'tieshan' || hud.choices?.[1]?.id !== 'luohan' || !hud.choices?.[1]?.ready) bad.push('逆脉改变了固定键位或漏亮 R');
  g.press('KeyE');
  if (p.cds.tieshan || p.cds.luohan) bad.push('逆脉欠气时按 E 误放了别的招');
  g.press('KeyR');
  if (p.cds.tieshan || !(p.cds.luohan > 0)) bad.push('按 R 未能放出够气的罗汉拳');

  ({ p } = setup(['luohan', 'saotang'], 'off', { inner: 'beiming' }));
  p.qi = 0;
  const hp = p.hp;
  bar = read();
  if (!bar.art[0].ready || !bar.art[0].glow || bar.next || p.hp !== hp) bad.push('逆脉显示和自动收尾混在一起');
  const key = g.controls.name('art1');
  feedback('按 ' + key);
  if (p.hp !== hp || p.cds.luohan) bad.push('逆脉自动花了气血');
  g.cast(0);
  if (!(p.hp < hp && p.cds.luohan > 0)) bad.push('逆脉手动出招失败');
  if (read().labels.some(s => s.includes('手动按'))) bad.push('已经出招还提示手动按键');

  ({ p } = setup(['luohan'], 'off', { inner: 'beiming' }));
  p.qi = 0;
  p.hp = 1;
  if (read().art[0].ready) bad.push('逆脉不能再扣气血时还亮招');
  feedback('气血不足');
  ({ p } = setup(['luohan'], 'off'));
  p.qi = 0;
  feedback('内力还差');

  ({ p, f } = setup(['luohan'], 'off'));
  g.place(f, p.x + SKILLS.luohan.reach + 2, p.z);
  feedback('再靠近');
  setup(['saotang'], 'off');
  feedback('没有对应招式');
  setup(['podao'], 'bleed');
  feedback('需要刀');
  ({ p } = setup(['luohan'], 'off'));
  p.cds.luohan = .01;
  if (read().labels.includes('0.0')) bad.push('冷却还有时间却显示零');
  p.cds.luohan = 2.4;
  g.press('Digit1');
  if (!g.texts.some(t => String(t.s).includes('罗汉拳 还需'))) bad.push('按下冷却中的招式没有回音');
  feedback('冷却');

  ({ p, f } = setup(['luohan'], 'off'));
  f.hidden = true;
  if (read().next || read().art[0].glow) bad.push('给隐身对手露了破绽');
  f.hidden = false;
  f.mark.spent = true;
  if (read().next || read().art[0].glow) bad.push('打完的破绽还亮招');
  f.mark.spent = false;
  p.cds.luohan = .45;
  g.press('KeyE');
  steps(6);
  const left = g.want?.t;
  if (!(left > 0) || !read().labels.some(s => s.includes('待接招'))) bad.push('提前按键没有回音');
  g.paused = true;
  steps(30);
  if (g.want?.t !== left) bad.push('暂停时收尾还在倒数');
  g.paused = false;
  steps(28);
  if (g.want || !(p.cds.luohan > 2) || read().labels.some(s => s.includes('待接招'))) bad.push('提前按键没有及时出招或提示未消失');
  return bad;
}
