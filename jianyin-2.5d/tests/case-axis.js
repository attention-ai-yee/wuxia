// 另画到离屏目标，仅把片元换成量点。沿用成品的顶点着色器、网格、图集坐标和实际镜头。
// 每个通道标一处，在渲染像素上按亮度求重心。截给玩家看的画面不画这些点。
export function axisProbe({ THREE, view }, target, camera = view.cam) {
  const r = view.r, scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    vertexShader: view.dyn.hero.mesh.material.vertexShader,
    fragmentShader: `
      varying vec2 vUv, vFoot;
      uniform vec2 atFoot;
      uniform vec4 cell, dots[3];
      void main() {
        if(distance(vFoot,atFoot)>.0002) discard;
        vec2 p=(vUv-cell.xy)/cell.zw;
        vec3 weight;
        for(int i=0;i<3;i++) {
          vec2 d=(p-dots[i].xy)*dots[i].zw;
          weight[i]=max(0.,1.-dot(d,d));
        }
        gl_FragColor=vec4(weight,1.);
      }`,
    side: THREE.DoubleSide, depthTest: false, depthWrite: false,
  });
  const mesh = new THREE.Mesh(view.dyn.hero.geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const dots = Array.from({ length: 3 }, () => new THREE.Vector4());
  const foot = new THREE.Vector2(), cell = new THREE.Vector4(), color = new THREE.Color();
  const old = r.getRenderTarget(), alpha = r.getClearAlpha();
  r.getClearColor(color);
  const { width, height } = target;
  const side = Math.min(width, height, 420);
  const pixels = new Uint8Array(4 * side * side);
  return {
    read(batch, index, marks) {
      const { aPos, aUv, aFx } = batch.a;
      const layer = aFx.getW(index) < 1 && batch.layer.visible ? batch.layer : batch.mesh;
      if (layer.material.vertexShader !== mat.vertexShader) throw new Error('人物批次切换了投影路径');
      mesh.geometry = batch.geo;
      foot.set(aPos.getX(index), aPos.getZ(index));
      cell.fromBufferAttribute(aUv, index);
      dots.forEach((d, i) => d.fromArray(marks[i] ?? [-1,-1,10,10]));
      Object.assign(mat.uniforms, layer.material.uniforms,
        { cell: { value: cell }, dots: { value: dots }, atFoot: { value: foot } });
      mat.uniformsNeedUpdate = true;
      const base = new THREE.Vector3(foot.x, aPos.getW(index), foot.y).project(camera);
      const start = (n, edge) => Math.max(0, Math.min(edge - side, Math.round(n)));
      const left = start((base.x + 1) * width / 2 - side / 2, width);
      const bottom = start((base.y + 1) * height / 2 - side / 5, height);
      target.scissor.set(left, bottom, side, side);
      target.scissorTest = true;
      r.setRenderTarget(target);
      r.setClearColor(0, 0);
      r.clear();
      r.render(scene, camera);
      r.readRenderTargetPixels(target, left, bottom, side, side, pixels);
      return marks.map((_, ch) => {
        let x = 0, y = 0, sum = 0;
        for (let i = ch; i < pixels.length; i += 4) {
          if (!pixels[i]) continue;
          const p = i >> 2;
          x += pixels[i] * (left + p % side + .5);
          y += pixels[i] * (height - bottom - (p / side | 0) - .5);
          sum += pixels[i];
        }
        if (!sum) throw new Error('量点不在画面内');
        return { x: x / sum, y: y / sum };
      });
    },
    dispose() {
      target.scissorTest = false;
      target.scissor.set(0, 0, width, height);
      mat.dispose();
      r.setRenderTarget(old);
      r.setClearColor(color, alpha);
    },
  };
}

// 横向从腰线中点算，纵向从原图上沿算。
export const dot = (x, y, radius = 18) => [.5 + x / 640, 1 - y / 512, 640 / radius, 512 / radius];

// 选用侧跑手绘帧。原先的平移检查即使整张立绘向一边歪也能通过。
export function checkRunAxis(J, actor, check) {
  const { view: v, THREE, A, POSE } = J;
  const batch = v.dyn.hero, blade = v.dyn.wpn_sword;
  if (!batch?.n || blade?.n !== 1) {
    check(false, '没有取到一个持剑侧跑的主角');
    return;
  }
  const camera = v.cam.clone();
  const target = new THREE.WebGLRenderTarget(1024, 600, { depthBuffer: false });
  camera.aspect = target.width / target.height;
  camera.updateProjectionMatrix();
  const probe = axisProbe(J, target, camera);
  const samples = [
    [24,69,0,213], [29,78,2,221], [30,82,3,226], [26,80,2,224],
    [20,72,0,217], [15,64,-2,209], [15,59,-3,204], [18,62,-2,206],
  ];
  try {
    batch.flush(false);
    blade.flush(false);
    const { cols, rows } = A.meta.char.hero, uv = batch.a.aUv;
    const i = batch.n - 1;
    const frame = Math.round((1-uv.getY(i)) * rows - 1) * cols + Math.round(uv.getX(i) * cols);
    const start=frame>=POSE.hero.trail.stride ? POSE.hero.trail.stride+POSE.hero.stride.count : POSE.hero.stride.side[1];
    const step = frame - start;
    if (step < 0 || step >= POSE.hero.stride.count) {
      check(false, '没有取到一个持剑侧跑的主角');
      return;
    }
    const [x, y, bx, by] = samples[step % 8], h = A.meta.char.hero.hand[frame];
    const foot = new THREE.Vector3(actor.x, actor.gy, actor.z).applyMatrix4(camera.matrixWorldInverse);
    const unit = -.5 * target.width * camera.projectionMatrix.elements[0] / foot.z;
    let middle;
    const measures = [];
    for (const side of [0, -1, 1]) {
      camera.position.x = actor.x - side * 400 / unit;
      camera.updateMatrixWorld();
      const [head, belt, hand] = probe.read(batch, i,
        [dot(x, y), dot(bx, by), dot(h[0], 500-h[1])]);
      const [grip] = probe.read(blade, 0, [[.5, .13, 5, 29]]);
      const width = head.x - belt.x, tilt = Math.atan2(width, belt.y - head.y)*180/Math.PI;
      if (side === 0) middle = { width, x: head.x, y: head.y };
      measures.push([side, tilt, width, Math.hypot(grip.x - hand.x, grip.y - hand.y)].map(n=>+n.toFixed(3)));
      check(tilt >= 6 && tilt <= 13, '侧跑没有自然前倾 ' + tilt.toFixed(2));
      check(Math.abs(width-middle.width) < .6 && Math.abs(head.x-middle.x-side*400) < .6 &&
        Math.abs(head.y-middle.y) < .6, '侧跑同一帧在边缘改变了姿势');
      check(Math.hypot(grip.x - hand.x, grip.y - hand.y) < .6, '侧跑握柄偏离拳心');
    }
    console.log('侧跑 位置、倾角、头腰横差、握点偏差 '+JSON.stringify(measures));
  } finally {
    probe.dispose();
    target.dispose();
  }
}
