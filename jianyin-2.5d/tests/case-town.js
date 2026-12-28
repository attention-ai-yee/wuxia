// 青溪镇的日常检查：三个时段换位、可行走与不堵桥阶人物、头顶闲聊、茶摊与杂货摊

function onBridgeHead(map, x, z) {
  for (const d of map.decks || []) {
    const L = d.len / 2 + 3.5, W = d.wid / 2 + 1.0;
    const [a, b] = d.axis === 'x' ? [x - d.c[0], z - d.c[1]] : [z - d.c[1], x - d.c[0]];
    if (Math.abs(a) < L && Math.abs(b) < W) return true;
  }
  return false;
}

function onStairs(map, x, z) {
  for (const s of map.stairs || []) {
    if (Math.abs(x - s.x) < s.wid / 2 + .8 && z > s.z0 - 1.2 && z < s.z1 + 1.2) return true;
  }
  return false;
}

export function townDaily({ J, begin, full, steps }) {
  const bad = [], { game: g, ui, view, A } = J();
  begin(full({ map: 'town', time: 20, main: 0, silver: 500 }));
  // 同图两处茶摊共用原画，不能把西市的进深也套给北市。
  const stalls = view.occl.filter(o => o.b.mesh.material.uniforms.map.value === A.tex.p_teastall);
  if (stalls.length !== 2 || stalls.some(o => o.b.a.aPup.getX(o.i) !== Number(o.x < 0)))
    bad.push('茶摊的进深通道与摆放位置不符');
  const west = stalls.find(o=>o.x<0);
  const part = view.sections.find(s=>s.key==='west'), before = JSON.stringify(g.cols);
  const townKeys = view.sections.map(s=>s.key).sort().join();
  if (townKeys!=='inn,northFair,northHall,northTea,stoneBridge,west,woodBridge')
    bad.push('青溪镇街段与登记不符');
  if(!part || !west?.replaced || !part.main.material.depthWrite || !part.main.material.depthTest ||
      stalls.some(o=>!o.replaced || !view.sections.find(s=>s.key===(o.x>0?'northTea':'west'))?.rows.some(r=>r.o===o))) bad.push('立体布景接管了错误的摊位或关闭了深度');
  else {
    const original = view.options;
    for(const scenery of [false,true]) {
      view.setQuality(ui.set.q, { ...original, scenery });
      g.update(0);
      view.render();
      if(stalls.some(o=>o.replaced!==scenery || o.b.a.aFx.getW(o.i)!==Number(!scenery)) ||
          part.enabled!==scenery || view.r.getContext().getError()) bad.push('切换布景后原画投影或立体场景有误');
      if(JSON.stringify(g.cols)!==before) bad.push('布景开关改变碰撞');
    }
    view.setQuality(ui.set.q,original);
  }
  const depth = A.tex.deep_p_teastall.image;
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  ctx.canvas.width = depth.width; ctx.canvas.height = depth.height;
  ctx.drawImage(depth, 0, 0);
  const sample = (x, y) => ctx.getImageData(Math.round(depth.width * x), depth.height - 1 - Math.round(depth.height * y), 1, 1).data[1];
  const bench = sample(.39, .79), counter = sample(.41, .72), shelf = sample(.55, .46);
  if (!(bench < counter && counter < shelf && sample(.16, .50) < shelf && sample(.66, .328) < shelf))
    bad.push('茶摊的檐口、柱子、货架、台面或长凳前后不对');
  const folk = () => g.npcs.filter(n => !n.talk);
  const fixed = () => g.npcs.filter(n => n.talk);

  if (folk().length < 10) bad.push(`青溪镇路人只有 ${folk().length} 个，应不少于 10 个`);

  const light0 = JSON.stringify(g.map.light);
  const snaps = {};
  for (const [label, time] of [['晨市', 30], ['午后', 260], ['傍晚', 480]]) {
    g.save.time = time;
    steps(150);
    if (JSON.stringify(g.map.light) !== light0) bad.push(`${label} 改动了画面明暗`);
    const list = folk(), talkers = fixed();
    snaps[label] = list.map(n => [n.x, n.z]);
    for (const n of list) {
      if (!g.walkable(n.x, n.z)) bad.push(`${label} ${n.name} 站在不能走的地方 (${n.x.toFixed(1)}, ${n.z.toFixed(1)})`);
      if (g.solidAt(n.x, n.z)) bad.push(`${label} ${n.name} 卡在景物里`);
      if (onBridgeHead(g.map, n.x, n.z)) bad.push(`${label} ${n.name} 堵在桥头`);
      if (onStairs(g.map, n.x, n.z)) bad.push(`${label} ${n.name} 堵在石阶`);
      for (const t of talkers) {
        if (Math.hypot(n.x - t.x, n.z - t.z) < 2.0) bad.push(`${label} ${n.name} 挡住了 ${t.name}`);
      }
    }
    // 站在每位固定人物身旁，必须能正常触发对话
    for (const t of talkers) {
      g.place(g.player, t.x, t.z + .9);
      steps(2);
      if (g.near?.t !== 'npc' || g.near.o !== t) bad.push(`${label} 靠近 ${t.name} 时交互被挡住`);
    }
  }

  // 三个时段要有明显的聚集迁移：早上西市、午后茶摊、傍晚南岸
  const westMorning = snaps['晨市'].filter(([x, z]) => x < -20 && z < 8 && z > -6).length;
  const teaNoon = snaps['午后'].filter(([x, z]) => Math.hypot(x - (-31.4), z - (-1.1)) < 8).length;
  const southEvening = snaps['傍晚'].filter(([, z]) => z > 20).length;
  if (westMorning < 4) bad.push(`晨市西市只有 ${westMorning} 个路人`);
  if (teaNoon < 4) bad.push(`午后茶摊附近只有 ${teaNoon} 个路人`);
  if (southEvening < 6) bad.push(`傍晚回南岸的路人只有 ${southEvening} 个`);

  // 路人头顶对话：浮在头顶，不暂停、不弹对话框
  g.save.time = 260;
  steps(10);
  if (g.town) g.town.chatCd = .05;
  let sawChat = false;
  for (let i = 0; i < 200; i++) {
    steps(1);
    if (folk().some(n => n.chat && n.chat.s)) {
      sawChat = true;
      if (g.paused || ui.dlg) bad.push('路人头顶对话挡住了操作或触发了对话框');
      break;
    }
  }
  if (!sawChat) bad.push('路人之间没有冒出头顶对话');

  // 茶摊喝茶：回少量内力，每次进镇仅一次
  g.place(g.player, -31.4, -.5);
  g.player.qi = 10;
  steps(2);
  if (g.near?.t !== 'stall' || g.near.o.id !== 'tea') bad.push('靠近茶摊没有交互提示');
  else {
    g.interact();
    const q1 = g.player.qi;
    if (!(q1 > 30)) bad.push(`茶摊喝茶没回内力（${q1.toFixed(1)}）`);
    g.player.qi = 10;
    g.interact();
    if (g.player.qi > 15) bad.push('同一次进镇茶摊能反复回内力');
    // 离开再进镇可再喝一回
    view.look(-31.4,0,-2.1,0,true);
    view.render();
    g.enter('grove');
    if (view.sections.some(s=>s.def.map!=='grove') || part?.main.parent || part?.shadow.parent || part?.rows) bad.push('离镇后西市仍在场景里');
    g.enter('town');
    if (!part || view.sections.map(s=>s.key).sort().join()!==townKeys || !view.sections.includes(part)) bad.push('回镇后没有复用西市网格');
    g.place(g.player, -31.4, -.5);
    g.player.qi = 10;
    steps(2);
    g.interact();
    if (!(g.player.qi > 30)) bad.push('重新进镇后茶摊没重置');
  }

  // 杂货摊：卖锻材与药材，货随主线变
  const counts = [];
  for (const main of [0, 7, 14]) {
    begin(full({ map: 'town', main, silver: 500 }));
    g.place(g.player, -38.4, -.3);
    steps(2);
    if (g.near?.t !== 'stall' || g.near.o.id !== 'grocer') { bad.push(`主线 ${main} 靠近杂货摊没有交互提示`); continue; }
    g.interact();
    if (!ui.win) { bad.push(`主线 ${main} 杂货摊窗口没打开`); continue; }
    const cards = [...ui.win.querySelectorAll('.card')];
    const titles = [...ui.win.querySelectorAll('h3')].map(h => h.textContent);
    if (!titles.includes('锻材') || !titles.includes('药材')) bad.push(`主线 ${main} 杂货摊缺少锻材或药材`);
    counts.push(cards.length);
    if (main === 14) {
      const s0 = g.save.silver, b = ui.win.querySelector('.card button:not([disabled])');
      if (!b) bad.push('杂货摊买不了东西');
      else { b.click(); if (!(g.save.silver < s0)) bad.push('杂货摊买东西没扣银两'); }
    }
    ui.close();
  }
  if (counts.length === 3 && !(counts[0] < counts[1] && counts[1] < counts[2])) {
    bad.push(`杂货摊货品未随主线递增：${counts.join(' -> ')}`);
  }
  return bad;
}
