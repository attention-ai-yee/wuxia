import { checkRunAxis } from './case-axis.js';

// 在同一帧只平移镜头。读回角色轮廓，头和脚应一起平移，不能越靠屏幕边缘越歪。
function checkProjection({ THREE, view: v }, actor, check) {
  const r = v.r, batch = v.dyn[actor.sheet], camera = v.cam.clone();
  const scene = new THREE.Scene(), target = new THREE.WebGLRenderTarget(640, 360);
  const old = r.getRenderTarget(), color = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha();
  batch.flush(false);
  scene.add(batch.mesh.clone(false));
  const image = new Uint8Array(target.width * target.height * 4);
  const foot = new THREE.Vector3(actor.x, actor.gy, actor.z).applyMatrix4(camera.matrixWorldInverse);
  const scale = -target.width * camera.projectionMatrix.elements[0] / (2 * foot.z);
  const axis = offset => {
    camera.position.x = actor.x - offset / scale;
    r.clear();
    r.render(scene, camera);
    r.readRenderTargetPixels(target, 0, 0, target.width, target.height, image);
    const rows = [];
    for (let y = 0; y < target.height; y++) {
      let count = 0, sum = 0;
      for (let x = 0; x < target.width; x++) if (image[4 * (y * target.width + x) + 3] > 127) {
        count++;
        sum += x;
      }
      if (count) rows.push(sum / count);
    }
    return rows;
  };
  try {
    r.setRenderTarget(target);
    r.setClearColor(0, 0);
    const mid = axis(0);
    check(mid.length > 20, actor.sheet + ' 纵跑轮廓不完整');
    for (const delta of [-220, 220]) {
      const side = axis(delta);
      const error = mid.reduce((sum, x, i) => sum + Math.abs(side[i] - x - delta), 0) / mid.length;
      check(error < 1, actor.sheet + ' 屏幕边缘横向偏差 ' + error.toFixed(2) + ' 像素');
    }
  } finally {
    r.setRenderTarget(old);
    r.setClearColor(color, alpha);
    target.dispose();
  }
}

// 用真实移动和追击选帧。只看图集宽度，查不出整段动作都偏向同一边。
export function posture({ J, begin, full, steps }) {
  const { game: g, view, A, POSE, FOES, makeFoe } = J();
  const bad = [], check = (ok, reason) => { if (!ok) bad.push(reason); };
  const original = view.sprite;
  let actor, samples;
  view.sprite = function (key, s) {
    if (actor && key === actor.sheet && Math.abs(s.x - actor.x) < .01 && Math.abs(s.z - actor.z) < .01) {
      const { cols, rows } = A.meta.char[key];
      const frame = Math.round((1 - s.uv[1]) * rows - 1) * cols + Math.round(s.uv[0] * cols);
      samples.push({ frame, dir: actor.dir, pose: actor.pose, face: s.face,
        hem: s.hem, drive: s.drive, rot: s.rot, upright: s.upright });
    }
    return original.call(this, key, s);
  };
  const capture = (a, n) => {
    actor = a;
    samples = [];
    steps(n);
    actor = null;
    return samples;
  };
  const start = (armed = false) => {
    begin(full({ map: 'grove', main: 3, lv: 2, armed }));
    g.sites = []; g.foes = []; g.keys.clear();
    const p = g.player;
    g.place(p, -12, 4);
    return p;
  };
  const verify = (name, rows, dir, frames) => {
    check(rows.length > 12 && rows.every(r => r.pose === 'run' && r.dir === dir && frames.includes(r.frame)),
      name + ' 没有用纵跑帧');
    check(rows.every(r => r.upright && !r.rot && Math.abs(r.drive) < .001), name + ' 躯干仍有侧倾');
    const hem = rows.map(r => r.hem);
    check(Math.min(...hem) < -.002 && Math.max(...hem) > .002, name + ' 衣摆没有随步子往两侧摆动');
    check(new Set(rows.map(r => r.frame)).size >= 4, name + ' 没有迈步');
  };
  try {
    for (const [key, dir] of [['KeyW', 'back'], ['KeyS', 'front']]) {
      const { stride } = POSE.hero;
      const frames = Array.from({ length: stride.count }, (_, i) => stride[dir][1] + i);
      const runs = ['KeyA', 'KeyD'].map(side => {
        const p = start();
        g.keys.add(side); steps(12);
        g.keys.clear(); g.keys.add(key); steps(14);
        const rows = capture(p, 36);
        verify(side + ' 转 ' + key, rows, dir, frames);
        return rows;
      });
      check(runs[0].every((r, i) => r.face === runs[1][i]?.face), key + ' 纵跑仍按上一次横向输入翻面');
      if (dir === 'back') checkProjection(J(), g.player, check);
      g.dash();
      const dash = capture(g.player, 5);
      check(dash.length && dash.every(r => frames.includes(r.frame)) &&
        g.player.ghosts.length && g.player.ghosts.every(q => q.dir === dir), key + ' 闪避或残影切回了侧身');
    }
    const runner = start(true);
    runner.combatT = 3;
    g.keys.add('KeyD');
    steps(16);
    checkRunAxis(J(), runner, check);
    for (const { sheet, wpn } of Object.values(FOES)) {
      if (sheet === 'hero') continue;
      const m = A.meta.char[sheet], [first, n] = m.depthRun || [];
      check(n >= 8 && first + n <= m.n, sheet + ' 缺少纵跑动作');
      if (wpn) for (let i = 0; i < n; i++)
        check(m.hand?.[first + i]?.length >= 3, sheet + ' 纵跑第 ' + i + ' 帧缺少握点');
    }
    // 持弓图在下半张，握点在正中央。只查人物的手位会漏掉弓把悬空。
    const p = start();
    const archer = makeFoe('archer', p.x, p.z - 10, 2, { aggro: true, rest: 8, leashless: true });
    g.foes = [archer]; g.place(archer, archer.x, archer.z);
    const shot = capture(archer, 10);
    check(shot.some(r => r.dir === 'front' && r.pose === 'run'), '弓手没有向下跑');
    const bow = view.dyn.wpn_bow.mesh.material.uniforms.map.value.image;
    const grip = bow.getContext('2d').getImageData(bow.width / 2, bow.height * .75, 1, 1);
    check(grip.data[3] > 127, '持弓跑动时弓把没有落在掌心');
    for (const kind of ['thug', 'blade', 'disciple']) for (const sign of [-1, 1]) {
      const p = start(), dir = sign < 0 ? 'front' : 'back';
      // 同一段直路两头对跑，在敌人进入减速绕行距离前取样。
      if (sign > 0) g.place(p, -12, -6);
      const f = makeFoe(kind, p.x, p.z + sign * 10, 2, { aggro: true, rest: 8, leashless: true });
      g.foes = [f]; g.place(f, f.x, f.z);
      const meta = A.meta.char[f.sheet];
      const first = (meta.bout || POSE.hero.stride)[dir][1];
      const frames = Array.from({ length: POSE.hero.stride.count }, (_, i) => first + i);
      steps(5);
      const rows = capture(f, 42);
      verify(kind + ' ' + dir, rows, dir, frames);
      if (kind === 'thug' && dir === 'front') checkProjection(J(), f, check);
      check(Math.abs(f.z - p.z) < 9, kind + ' 纵跑没有接近主角');
    }
  } finally {
    view.sprite = original;
    g.keys.clear();
  }
  return bad;
}
