// 只改立绘是否绘制，保留同一帧的投影、灯光和地面。单看不透明度查不出未开多重采样时整个人消失。
function silhouette(v, actor) {
  const gl = v.r.getContext(), mesh = v.dyn[actor.sheet].mesh;
  const top = v.project(actor.x, actor.gy + 2, actor.z);
  const bottom = v.project(actor.x, actor.gy, actor.z);
  const scale = gl.drawingBufferHeight / v.h;
  const h = (bottom.y - top.y) * scale;
  const side = Math.ceil(h * 1.45);
  const x = Math.round(bottom.x * scale - side / 2);
  const y = Math.round(gl.drawingBufferHeight - (top.y + bottom.y) * scale / 2 - side / 2);
  const { cn, ln } = v, fx = v.fx.n;
  const grab = visible => {
    const frame = new Uint8Array(side * side * 4);
    v.cn = cn;
    v.ln = ln;
    v.fx.n = fx;
    mesh.visible = visible;
    v.render();
    gl.readPixels(x, y, side, side, gl.RGBA, gl.UNSIGNED_BYTE, frame);
    return frame;
  };
  const bg = grab(false), body = grab(true);
  let n = 0, contrast = 0;
  for (let i = 0; i < bg.length; i += 4) {
    const d = Math.abs(bg[i] - body[i]) + Math.abs(bg[i + 1] - body[i + 1]) + Math.abs(bg[i + 2] - body[i + 2]);
    if (d > 30) n++;
    contrast += d;
  }
  return { area: n / (h * h), contrast };
}

// 屋顶行不参与墙脚投影。和原来整面投影逐像素对照。
function checkShadow(v, bad) {
  const { cn, ln } = v, fx = v.fx.n;
  const feet = v.static.filter(b => b.base).map(b => b.base);
  const range = feet.map(m => ({ ...m.geometry.drawRange }));
  const { width, height } = v.rtShadow;
  const draw = () => {
    v.cn = cn;
    v.ln = ln;
    v.fx.n = fx;
    v.render();
    const image = new Uint8Array(width * height * 4);
    v.r.readRenderTargetPixels(v.rtShadow, 0, 0, width, height, image);
    return { image, triangles: v.r.info.render.triangles };
  };
  try {
    const current = draw();
    for (const m of feet) m.geometry.setDrawRange(0, Infinity);
    const full = draw();
    if (current.triangles >= full.triangles) bad.push('墙脚投影没有省去屋顶');
    if (!full.image.some(Boolean) || current.image.some((x, i) => x !== full.image[i])) {
      bad.push('前景淡开时，阴影与原画法不符');
    }
  } finally {
    feet.forEach((m, i) => m.geometry.setDrawRange(range[i].start, range[i].count));
  }
}

// 同一帧切换画质，不推进消散。无多重采样时需要混合，有覆盖率时不用重复画整批人物。
function checkFall({ J, begin, full, steps }, bad) {
  begin(full({ map: 'town', lv: 28, main: 17 }));
  const { game: g, view: v, makeFoe } = J(), p = g.player;
  const f = makeFoe('blade', p.x + 2.1, p.z, 5, { aggro: true, stun: 9, rest: 99, leashless: true });
  g.place(f, f.x, f.z);
  g.foes = [f];
  f.hp = 1;
  steps(1);
  g.hitFoe(f, { mul: 4, type: 'sword', dir: .2 });
  for (let i = 0; i < 150 && !(f.alpha > 0 && f.alpha < .8); i++) steps(1);
  if (!f.fall || !(f.alpha > 0 && f.alpha < .8)) {
    bad.push('没有走到敌人倒地消散时');
    return;
  }
  g.paused = true;
  const start = f.alpha;
  for (const q of [0, 2, 1, 0]) {
    v.setQuality(q);
    g.update(0);
    v.render();
    const split = !v.rtMain.samples || !v.r.capabilities.maxSamples;
    if (v.dyn[f.sheet].layer.visible !== split || f.alpha !== start || v.r.getContext().getError()) {
      bad.push('倒地途中切画质有误，画质' + q);
    }
  }
  g.paused = false;
}

export function occlusion({ J, full, begin, steps }) {
  const { game: g, view: v, makeFoe } = J(), bad = [];
  const cases = [
    ['town', 21, -12.95, 0], ['town', 21, -12.95, 1], ['town', 21, -12.95, 2],
    ['town', -31.4, -4.53, 0], ['town', -31.4, -4.53, 1], ['town', -31.4, -4.53, 2],
    ['town', 11.5, -46.43, 0, 5], ['town', 18.63, 37.28, 2],
    ['grove', -40.73, 34.33, 0], ['valley', 67.14, 28.45, 1],
    ['fort', 58.55, 26.68, 0, 5], ['temple', -73, -14.8, 2],
    ['wudang', 55.51, 16.61, 1], ['snow', 3, -24.75, 0],
  ];
  for (const [map, x, z, quality, dx = 0] of cases) {
    begin(full({ map }));
    const p = g.player;
    g.foes = [];
    g.paused = true;
    g.place(p, x, z);
    const at = map + '（' + x + '，' + z + '）画质' + quality;
    if (Math.hypot(p.x - x, p.z - z) > .05) bad.push(at + ' 站位已变');
    v.setQuality(quality);
    // 镜头外的人物不提交，要先把镜头移过去再摆人。
    v.look(x + dx, p.gy, z - 1.6, 0, true);
    g.update(0);
    v.look(x + dx, p.gy, z - 1.6, 0, true);
    // 首次走到屋后也不能为了创建网格而消耗战斗随机数。
    const random = Math.random;
    let draws = 0;
    try {
      Math.random = () => { draws++; return random(); };
      v.occlude([p], 0, true);
    } finally {
      Math.random = random;
    }
    if (draws) bad.push(at + ' 遮挡改变随机序列');
    const { area } = silhouette(v, p);
    if (!(area > .16)) bad.push(at + ' 主角轮廓太少 ' + area.toFixed(3));
    if (v.r.getContext().getError()) bad.push(at + ' 绘制报错');
  }

  begin(full({ map: 'town' }));
  const p = g.player, f = makeFoe('thug', 21, -12.95, 8, { aggro: true, rest: 99, leashless: true });
  g.place(p, 21, -5.1);
  g.place(f, f.x, f.z);
  g.foes = [f];
  g.banner = null;
  v.look(p.x, p.gy, p.z - 1.6, 0, true);
  v.occlude([p], 0, true);
  const gate = v.occl.find(o => o.x === 21 && o.z === -8.8);
  if (!gate || gate.a !== 1) return bad.concat('站在镖局前，门不该淡开');
  steps(4);
  const a = gate.a;
  if (!(a < 1 && a > 0)) bad.push('镖局没有为正在交手的敌人淡开');
  g.paused = true;
  steps(30);
  if (gate.a !== a) bad.push('暂停后还在改变前景');
  g.paused = false;
  steps(20);
  checkShadow(v, bad);
  g.update(0);
  const solid = silhouette(v, f);
  if (!(solid.area > .16)) bad.push('屋后敌人被挡住');
  // 同一个人逐渐隐去时画面对比应随之减弱，不能一直挡到最后一帧才消失。
  g.paused = true;
  for (const alpha of [.35, 0]) {
    f.alpha = alpha;
    g.update(0);
    const ratio = silhouette(v, f).contrast / solid.contrast;
    if (!(Math.abs(ratio - alpha) < .2)) bad.push('淡出时轮廓不符 ' + alpha + ' / ' + ratio.toFixed(2));
  }
  g.paused = false;
  f.aggro = false;
  g.foes = [];
  steps(60);
  if (gate.a !== 1) bad.push('脱离交手后镖局没有复原');
  checkFall({ J, full, begin, steps }, bad);
  v.setQuality(g.ui.set.q);
  return bad;
}
