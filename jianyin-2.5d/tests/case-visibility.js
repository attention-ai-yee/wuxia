// 同一时刻重画两次。旧顺序先画倒影、地面，再画前景，等深处由后画的覆盖。
function reference(view, THREE, draw) {
  const { ter, rtMain, clip } = view;
  const ground = ter.mesh;
  const mirrors = [...view.static, ...Object.values(view.dyn)].map(b => b.refl).filter(Boolean);
  const parts = [ground, ...view.static.flatMap(b => [b.mesh, b.shadow, b.base]).filter(Boolean), ...mirrors];
  const state = parts.map(m => [m.visible, m.renderOrder, m.material.depthFunc]);
  const { start, count } = ground.geometry.drawRange;
  const depth = rtMain.resolveDepthBuffer;
  try {
    view.clip = null;
    rtMain.resolveDepthBuffer = true;
    ground.geometry.setDrawRange(0, Infinity);
    for (const part of parts) part.visible = true;
    // 显存里平时只有看得见的几件，参考画面要把全图都交上去。下一次裁剪会重新挑选。
    for (const batch of view.static) batch.showAll();
    ground.renderOrder = 2;
    ground.material.depthFunc = THREE.LessEqualDepth;
    for (const mirror of mirrors) {
      mirror.renderOrder = 1;
      mirror.material.depthFunc = THREE.LessEqualDepth;
    }
    return draw();
  } finally {
    parts.forEach((m, i) => { [m.visible, m.renderOrder, m.material.depthFunc] = state[i]; });
    ground.geometry.setDrawRange(start, count);
    rtMain.resolveDepthBuffer = depth;
    view.clip = clip;
  }
}

function differs(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return true;
  return false;
}

export function visibility({ J, begin, full }) {
  const { game: g, view: v, THREE } = J(), gl = v.r.getContext(), bad = [];
  const maps = ['town', 'grove', 'valley', 'fort', 'temple', 'wudang', 'snow'];
  const { width, height } = v.rtShadow;
  const shadows = [new Uint8Array(width * height * 4), new Uint8Array(width * height * 4)];
  for (const [i, map] of maps.entries()) {
    begin(full({ map, main: 17 }));
    v.setQuality([2, 1, 0][i % 3]);
    v.cam.aspect = [16 / 9, 21 / 9, 4 / 3][i % 3];
    v.cam.updateProjectionMatrix();
    v.fx.list.length = 0;
    // 镇民与主角站在同一处时，水里的倒影不能颠倒。再把镜头移回岸边，检查布景能否重新出现。
    const ferryman = g.map.npcs.find(n => n.id === 'ferryman');
    const points = map === 'town' ? [[-31, 36], [-9, -24.5], [ferryman.x, ferryman.z], [-31, 36]] :
      [[g.player.x, g.player.z], [g.map.ox + g.map.w * .3, g.map.oz - g.map.d * .3]];
    let saved = 0;
    for (const [x, z] of points) {
      const y = v.ground(x, z);
      g.place(g.player, x, z);
      g.player.gy = y;
      g.time = 7 + i * .71;
      g.paused = true;
      g.update(0);
      v.shake = .6;
      v.look(x, y, z, 0, true);
      v.occlude([g.player], 0, true);
      const { cn, ln } = v, fx = v.fx.n;
      const draw = shadow => {
        // render 会追加灯光、接触暗部和粒子。两次都从同一批人物开始。
        v.cn = cn;
        v.ln = ln;
        v.fx.n = fx;
        v.render();
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const pixels = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        v.r.readRenderTargetPixels(v.rtShadow, 0, 0, width, height, shadow);
        return { pixels, shadow, triangles: v.r.info.render.triangles };
      };
      const current = draw(shadows[0]), original = reference(v, THREE, () => draw(shadows[1]));
      const where = map + '（' + x + '，' + z + '）';
      if (!original.shadow.some(Boolean) || !original.pixels.some((c, j) => c !== original.pixels[j % 4])) {
        bad.push(where + ' 参考画面或投影为空');
      }
      if (differs(current.pixels, original.pixels)) bad.push(where + ' 前景、地面或倒影与全图不符');
      if (differs(current.shadow, original.shadow)) bad.push(where + ' 阴影或墙脚与全图不符');
      if (gl.getError() !== gl.NO_ERROR) bad.push(where + ' 显卡绘制出错');
      saved += original.triangles - current.triangles;
    }
    if (saved <= 0) bad.push(map + ' 未减少镜头外的绘制');
  }
  return bad;
}
