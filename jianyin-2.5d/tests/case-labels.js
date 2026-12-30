// 量实际画上去的字和血条。不能靠少画伤害、台词或按键来消除重叠。
export async function labelCases({ J, begin, full }) {
  const { game: g, ui, view, hud, makeFoe } = J();
  const bad = [], prev = [innerWidth, innerHeight, ui.set.scale, ui.set.numbers];
  const text = hud.text, bar = hud.bar;
  hud.field.reset(innerWidth, innerHeight, 1);
  if (hud.field.fit(90, NaN, 20, 10, 45) !== null) bad.push('无效的飘字位置仍参与排版');
  const capture = () => {
    const words = [], bars = [];
    hud.text = function(s, x, y, size, color, opt) {
      text.call(this, s, x, y, size, color, opt);
      if (this.g.globalAlpha < .14) return;
      const m = this.g.measureText(String(s));
      words.push({ s, size, color, x: x - m.actualBoundingBoxLeft, r: x + m.actualBoundingBoxRight,
        y: y - m.actualBoundingBoxAscent, b: y + m.actualBoundingBoxDescent });
    };
    hud.bar = function(x, y, w, h, ...args) {
      bars.push({ x, y, r: x + w, b: y + h });
      bar.call(this, x, y, w, h, ...args);
    };
    try { hud.draw(g, 0); } finally { hud.text = text; hud.bar = bar; }
    return { words, bars };
  };
  const overlap = (a, b, pad = 0) =>
    Math.min(a.r, b.r) - Math.max(a.x, b.x) > pad && Math.min(a.b, b.b) - Math.max(a.y, b.y) > pad;
  const resize = async (w, h) => {
    if (typeof window.__setViewport === 'function') await window.__setViewport(w, h);
    view.resize(); hud.resize();
  };
  try {
    for (const [w, h, scale] of [[1024, 600, 125], [1920, 1080, 100], [3440, 1440, 80]]) {
      await resize(w, h);
      const name = w + '×' + h;
      const slots = ['luohan', 'saotang', 'podao', 'dugu', 'lianzhu', 'chuanyun', 'taiji', 'jinzhong'];
      begin(full({ map: 'fort', main: 17, lv: 32, inner: 'chunyang', slots }));
      ui.set.scale = scale;
      ui.set.numbers = true;
      const p = g.player;
      g.place(p, -27, 1);
      g.initCombat();
      g.near = g.want = null;
      g.toasts = [];
      view.look(p.x, p.gy, p.z - 1.6, 0, true);
      const f = makeFoe('xie', p.x + 2, p.z - 1, 12, { aggro: true });
      g.place(f, f.x, f.z);
      g.foes = [f];
      g.bossStart(f);
      f.mark = { k: 'off', t: 3, life: 4, tick: 1 };
      p.qi = 100;
      p.combo = 16;
      p.comboT = 1;
      g.banner.t = f.say.t = .6;
      const tip = '敌人露出破绽，趁机收尾。';
      g.toast(tip, 'tip');
      g.toast('达成事迹「内外相生」', 'gold');
      for (const t of g.toasts) t.t = .6;
      const effects = ['弹反', '破绽', 121, 71, 47, 42, 92, 68, 39, 56];
      effects.forEach((s, i) => {
        g.text(p.x + i % 3 * .25, p.gy + 2.6, p.z + i % 2 * .32, s,
          { big: i < 3, c: i === 2 ? '#ff6a55' : '#ffd76a' });
        g.texts.at(-1).t = .15;
      });
      const { words, bars } = capture(), key = g.controls.name('close');
      const expected = [...effects, tip, f.say.s, g.banner.name, key, '回内力', '趁虚而入', '连击'];
      for (const s of expected) if (!words.some(a => a.s === s)) bad.push(name + ' 没画出 ' + s);
      if (bars.length < 3 || bars.some((a, i) => bars.slice(i + 1).some(b => overlap(a, b))))
        bad.push(name + ' 首领和主角的气血或内力条相压');
      if (words.filter(a => typeof a.s === 'number').length !== effects.length - 2)
        bad.push(name + ' 伤害数字数量不对');
      for (const [i, a] of words.entries()) {
        if (a.x < -1 || a.r > w + 1 || a.y < -1 || a.b > h + 1) bad.push(name + ' 文字超出窗口 ' + a.s);
        if (String(a.s).includes('行囊') && a.size < 11 * hud.u) bad.push(name + ' 菜单字太小');
        const other = words.slice(i + 1).find(b => overlap(a, b, 2));
        if (other) bad.push(name + ' 「' + a.s + '」压住「' + other.s + '」');
      }
      if (JSON.stringify(words) !== JSON.stringify(capture().words)) bad.push(name + ' 同一帧重画时位置改变');
      ui.set.numbers = false;
      const hidden = capture().words;
      if (hidden.some(a => typeof a.s === 'number') || ['弹反', '破绽', tip, key].some(s => !hidden.some(a => a.s === s)))
        bad.push(name + ' 关闭数字时漏掉提示或仍在画数字');
      if (g.texts.length !== effects.length || g.texts.some(t => t.t !== .15)) bad.push(name + ' 绘制改变了战况');

      // 兼修两种心诀时，火种、积寒和可碎冰提示不能占同一个位置。
      const sayTime = f.say.t;
      g.paused = true;
      hud.draw(g, 1 / 60);
      g.paused = false;
      if (f.say.t !== sayTime) bad.push(name + ' 暂停时首领台词还在计时');
      g.texts = [];
      g.save.hearts.on.chunyang = ['juyan', 'hanmang'];
      Object.assign(f, { burn: 3, embers: 3, bind: 1 });
      g.ultT = { name: '万剑归宗', t: .5 };
      const active = capture().words;
      for (const s of ['火', '碎', '万', '剑', '归', '宗', f.say.s, '趁虚而入']) {
        const a = active.find(b => b.s === s);
        if (!a || active.some(b => b !== a && overlap(a, b, 2))) bad.push(name + ' 兼修和绝技时看不清 ' + s);
      }
      f.hidden = true;
      if (capture().words.some(a => ['火', '碎', '趁虚而入', f.say.s].includes(a.s))) bad.push(name + ' 隐去后还跟着头顶提示');

      // 雪岭的储气、攻势和收掌指引要能同时读到，尤其是两位数储气。
      const last = makeFoe('master', p.x+2, p.z, 23, {aggro:true});
      g.boss=last;
      g.foes=[last];
      last.pressure=3;
      last.pressUntil=g.time+6;
      last.reckless=4;
      last.sea={phase:1,stored:36,channel:{m:{stage:1},wind:1.55,t:.5}};
      const sea=capture().words;
      const labels=['逆流 吸气36','攻势 3/3 · 将转守','收尾或退圈'].map(s=>sea.find(q=>q.s===s));
      if (labels.some(v=>!v) || labels[0].r+2>labels[1].x || labels[1].r+2>labels[2].x)
        bad.push(name+' 寒山决战的蓄气、攻势或收掌提示缺失或挤在一起');
      begin(full({ map: 'town', main: 17, lv: 32, slots }));
      g.place(g.player, 21, -13.35);
      view.look(g.player.x, g.player.gy, g.player.z - 1.6, 0, true);
      const atGate = capture().words;
      for (const a of atGate) {
        if (a.s !== '沈镖头' && a.s !== '练功木桩') continue;
        if (hud.hotbar.spots.some(q => overlap(a, {
          x: q.x - q.size / 2, r: q.x + q.size / 2, y: q.cy - q.size / 2, b: q.cy + q.size / 2,
        }))) bad.push(name + ' 武学图标盖住了 ' + a.s);
      }
    }
  } finally {
    ui.set.scale = prev[2];
    ui.set.numbers = prev[3];
    await resize(prev[0], prev[1]);
  }
  return bad;
}
