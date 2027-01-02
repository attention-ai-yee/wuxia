// 战斗界面：文字里不能漏出 undefined 之类；冷却中图标变暗，好了变亮；连招记录、舆图统计、药材分组与三种窗口下不溢出
export async function hudCheck({ J, begin, full }) {
  const { game: g, ui, hud, view, SIDE, SKILLS, makeFoe } = J(), bad = [], text = hud.text;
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
    const n = g.save.slots.length, u = hud.u, S = 58 * u, x = innerWidth / 2 - (n * S + (n - 1) * 12 * u) / 2 + i * (S + 12 * u), y = innerHeight - S - 34 * u, k = hud.d;
    const d = hud.g.getImageData((x + S * .1) * k, (y + S * .1) * k, S * .5 * k, S * .25 * k).data; let v = 0; for (let q = 0; q < d.length; q += 4) v += d[q] + d[q + 1] + d[q + 2]; return v / d.length / 3 * 4;
  };
  const p = g.player;
  for (const id in SKILLS) {
    g.save.slots[0] = id; p.qi = 999; p.cds = {}; g.time += 9; paint(SKILLS[id].name); const on = lum(0);
    p.cds[id] = SKILLS[id].cd; paint(SKILLS[id].name + '冷却'); const off = lum(0);
    if (on < off * 1.5) bad.push(`${SKILLS[id].name} 冷却前后亮度差不够：${on.toFixed(0)} 对 ${off.toFixed(0)}`);
  }

  // 连招记录：收尾打中时在技能栏上方显示最近三招图标，两息后淡去
  {
    begin(full({ map: 'fort', slots: ['saotang', 'luohan', 'tieshan', null, null, null] }));
    const pp = g.player, f = makeFoe('thug', -26, 1, 1, { hp: 1e6, maxHp: 1e6, poise: 1e6, poiseV: 1e6, stun: 9 });
    g.foes = [f]; g.initCombat(); Object.assign(pp, { x: -28, z: 1, act: null, qi: 99, cds: {}, inv: 9, hurt: 0, aim: 0, kx: 0, kz: 0 });
    pp.gy = g.view.ground(pp.x, pp.z); f.gy = g.view.ground(f.x, f.z);
    const aimF = () => { view.look(pp.x, f.gy, pp.z, 0, true); const pt = view.project(f.x, f.gy + .6, f.z); g.mouse.x = pt.x; g.mouse.y = pt.y; };
    for (let i = 0; i < 2; i++) {
      f.x = pp.x + 1.8; f.z = pp.z; f.gy = g.view.ground(f.x, f.z); f.kx = f.kz = 0;
      aimF(); g.update(1 / 60); aimF(); g.cast(i);
      for (let k = 0; k < 36; k++) { aimF(); g.freeze = 0; pp.inv = 1; g.update(1 / 60); }
    }
    paint('连招记录');
    if (!hud.trailBox || hud.trailBox.ids.length < 2) bad.push('收尾打中后技能栏上方未出现连招记录');
    else {
      g.time += 2.6;
      paint('连招记录淡去');
      if (hud.trailBox) bad.push('连招记录超过两息后未淡去');
    }
  }

  // 舆图：标出每张图未做支线与未开木匣数量
  {
    const beforeTea = full({ map: 'town', main: 17, flags: {}, side: {} });
    // 这次要把船家的「私茶旧账」计在可接支线里。全武学样本已经有铁蒺藜。
    delete beforeTea.skills.jili;
    begin(beforeTea);
    ui.open('map');
    const counts = { town: 2, grove: 6, valley: 5, fort: 5, temple: 7, wudang: 7, snow: 7 };
    for (const [id, n] of Object.entries(counts)) {
      const info = ui.win.querySelector('.pin[data-map="' + id + '"] .pin-meta')?.textContent || '';
      if (id === 'town' && !info.includes('支线 16')) bad.push('舆图青溪镇未标出支线 ' + info);
      if (!info.split(' · ').includes('木匣 ' + n)) bad.push('舆图 ' + id + ' 应有木匣 ' + n + '，实际显示 ' + info);
    }
    ui.close();
    g.learn('jili');
    ui.open('map');
    const afterTea = ui.win.querySelector('.pin[data-map="town"] .pin-meta')?.textContent || '';
    if (!afterTea.split(' · ').includes('支线 15')) bad.push('已有铁蒺藜后仍计入私茶旧账 ' + afterTea);
    ui.close();
  }

  // 行囊：药材按「能炼什么药」分组，缺哪味一眼能看见
  {
    begin(full({ map: 'town', lv: 12, herb: { sanqi: 2, rendong: 1 }, herbs: 3 }));
    ui.bag();
    const groups = ui.win.querySelectorAll('.herb-group');
    if (groups.length < 5) bad.push(`行囊药材未按可炼药物分组（只有 ${groups.length} 组）`);
    const pillGrp = ui.win.querySelector('.herb-group[data-remedy="pill"]');
    const pill3Grp = ui.win.querySelector('.herb-group[data-remedy="pill3"]');
    if (!pillGrp?.classList.contains('ready')) bad.push('三七足够时金创药组未标可炼');
    if (!pill3Grp?.querySelector('.hg-chip.miss')?.textContent.includes('缺')) bad.push('缺料时未标出缺少哪味药材');
    ui.close();
  }

  // 三种窗口分辨率下（1024×600、1920×1080、3440×1440）不溢出
  if (typeof window.__setViewport === 'function') {
    const checkBox = (tag, node, container) => {
      const r = node.getBoundingClientRect();
      const lim = container ? container.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
      if (r.left < lim.left - 2 || r.top < lim.top - 2 || r.right > lim.right + 2 || r.bottom > lim.bottom + 2) {
        bad.push(`${tag} 溢出边界 (${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)} vs ${Math.round(lim.left)},${Math.round(lim.top)},${Math.round(lim.right)},${Math.round(lim.bottom)})`);
      }
    };
    try {
      for (const [W, H] of [[1024, 600], [1920, 1080], [3440, 1440]]) {
        await window.__setViewport(W, H);
        view.resize(); hud.resize();
        begin(full({ map: 'town', lv: 12, herb: { sanqi: 1 }, herbs: 1 }));
        g.player.comboTrail = { ids: ['saotang', 'luohan', 'tieshan'], name: '靠山崩', color: '#ffbe62', at: g.time };
        paint(`HUD ${W}x${H}`);
        const tb = hud.trailBox;
        if (!tb || tb.x < 0 || tb.y < 0 || tb.x + tb.w > W || tb.y + tb.h > H) bad.push(`${W}x${H} 连招记录条溢出`);
        // 舆图窗口与全部图钉
        ui.open('map');
        const winMap = ui.win.querySelector('.win'), atlas = ui.win.querySelector('.atlas'), img = atlas.querySelector('img');
        if (img && !img.complete) await new Promise(r => { img.onload = img.onerror = r; });
        checkBox(`${W}x${H} 舆图窗口`, winMap);
        for (const pin of ui.win.querySelectorAll('.pin')) checkBox(`${W}x${H} 舆图图钉 ${pin.dataset.map}`, pin, atlas);
        ui.close();
        // 行囊窗口（药品与鱼篓页签）
        ui.bag();
        const winBag = ui.win.querySelector('.win');
        checkBox(`${W}x${H} 行囊窗口`, winBag);
        const bodyBag = winBag.querySelector('.body');
        if (bodyBag.scrollWidth > bodyBag.clientWidth + 4) bad.push(`${W}x${H} 行囊内容横向溢出`);
        ui.fishBag();
        const winFishBag = ui.win.querySelector('.win');
        checkBox(`${W}x${H} 鱼篓页签`, winFishBag);
        if (winFishBag.querySelector('.body').scrollWidth > winFishBag.querySelector('.body').clientWidth + 4) bad.push(`${W}x${H} 鱼篓内容横向溢出`);
        ui.close();
        // 垂钓窗口
        if (g.fishSpots?.length) {
          ui.openFishing(g.fishSpots[0]);
          const winFish = ui.win.querySelector('.win');
          checkBox(`${W}x${H} 垂钓窗口`, winFish);
          const bodyFish = winFish.querySelector('.body');
          if (bodyFish.scrollWidth > bodyFish.clientWidth + 4) bad.push(`${W}x${H} 垂钓内容横向溢出`);
          ui.close();
        }
        // 武学窗口
        ui.open('arts');
        const winArts = ui.win.querySelector('.win');
        checkBox(`${W}x${H} 武学窗口`, winArts);
        ui.close();
      }
    } finally {
      await window.__setViewport(640, 360);
      view.resize(); hud.resize();
    }
  }
  return bad;
}
