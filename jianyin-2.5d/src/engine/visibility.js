import * as THREE from 'three';
import { G, PITCH, STRETCH } from './common.js';
import { TERRAIN_STRIP, SCENERY_BOUNDS } from '../data/visibility.js';

function bounds(x1, y1, z1, x2, y2, z2) {
  return new THREE.Box3(new THREE.Vector3(x1, y1, z1), new THREE.Vector3(x2, y2, z2))
    .expandByScalar(SCENERY_BOUNDS.margin);
}

// 每条带含首尾两行顶点，山脊在分界线上也不会被切掉。
function groundStrips({ mesh, H, nx, nz }) {
  const pos = mesh.geometry.attributes.position, stride = (nx - 1) * 6;
  const strips = [];
  for (let j = 0; j < nz - 1; j += TERRAIN_STRIP) {
    const end = Math.min(j + TERRAIN_STRIP, nz - 1);
    let low = Infinity, high = -Infinity;
    for (let i = j * nx; i < (end + 1) * nx; i++) {
      low = Math.min(low, H[i]);
      high = Math.max(high, H[i]);
    }
    const box = bounds(pos.getX(0), low, pos.getZ(j * nx), pos.getX(nx - 1), high, pos.getZ(end * nx));
    strips.push({ box, start: j * stride, end: end * stride });
  }
  return strips;
}

// 静景的脚点、屋顶进深都在顶点着色器里算，不能用原点的单位平面判断可见性。
// 与 sprites.js 的四种投影对应，每件四个范围，逐件取舍。
function addBatch(batch) {
  const { aSize, aPos, aFx } = batch.a;
  const u = batch.mesh.material.uniforms, depth = u.uDeep.value;
  const dir = G.uShadowDir.value, water = G.uWater.value;
  const body = [], shadow = [], base = [], reflection = [];
  for (let i = 0; i < batch.n; i++) {
    const x = aPos.getX(i), y = aPos.getY(i), z = aPos.getZ(i) + aSize.getW(i);
    const wind = Math.abs(aFx.getX(i) * G.uWind.value) * aSize.getY(i);
    const half = Math.abs(aSize.getX(i)) / 2 + wind * SCENERY_BOUNDS.lateralSway;
    const h = aSize.getY(i) + wind * SCENERY_BOUNDS.verticalSway;
    body.push(bounds(x - half, y - depth * Math.tan(PITCH), z - depth, x + half, y + h * STRETCH, z));
    if (batch.refl) {
      const mirror = 2 * water - y;
      reflection.push(bounds(x - half, mirror - h * STRETCH, z - depth, x + half, mirror, z));
    }
    if (batch.base) {
      base.push(bounds(x - half, 0, z - h / Math.sin(PITCH), x + half, 0, z + SCENERY_BOUNDS.contact));
    }
    if (batch.shadow) {
      const reach = (Math.abs(y - aPos.getW(i)) / STRETCH + h + depth * Math.sin(PITCH)) * u.uLen.value;
      const dx = half + reach * Math.abs(dir.x), dz = half + reach * Math.abs(dir.y);
      shadow.push(bounds(x - dx, 0, z - depth - dz, x + dx, 0, z + dz));
    }
  }
  return {
    batch, lens: [], over: [],
    main: [[batch.mesh, flat(body)], [batch.refl, flat(reflection)]].filter(([mesh]) => mesh),
    top: [[batch.shadow, flat(shadow)], [batch.base, flat(base)]].filter(([mesh]) => mesh),
  };
}

// 每帧要比上千个范围，摊成一列数字，不逐个访问对象。
function flat(boxes) {
  const out = new Float64Array(boxes.length * 6);
  boxes.forEach(({ min, max }, i) => out.set([min.x, min.y, min.z, max.x, max.y, max.z], i * 6));
  return out;
}

const planes = new Float64Array(24);
function readPlanes(frustum) {
  frustum.planes.forEach(({ normal, constant }, i) => planes.set([normal.x, normal.y, normal.z, constant], i * 4));
}

// 与 Frustum.intersectsBox 相同的判断。
function inside(boxes, i) {
  for (let p = 0; p < 24; p += 4) {
    const a = planes[p], b = planes[p + 1], c = planes[p + 2];
    if (a * boxes[a > 0 ? i + 3 : i] + b * boxes[b > 0 ? i + 4 : i + 1] + c * boxes[c > 0 ? i + 5 : i + 2] + planes[p + 3] < 0) return false;
  }
  return true;
}

// 同一镜头下的两种画法共用一份名单，任一种看得见就留下。
function select(batch, parts, list) {
  const fx = batch.a.aFx.array;
  list.length = 0;
  for (const part of parts) part[0].visible = false;
  for (let i = 0; i < batch.n; i++) {
    // 接管后原画仍保留在原位，主体、墙脚、投影和倒影一起退出提交。
    if (!(fx[i * 4 + 3] > 0)) continue;
    let seen = false;
    for (const [mesh, boxes] of parts) if (inside(boxes, i * 6)) seen = mesh.visible = true;
    if (seen) list.push(i);
  }
}

export function sceneryVisibility(terrain, batches) {
  const strips = groundStrips(terrain), geometry = terrain.mesh.geometry;
  const items = batches.map(addBatch);
  const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4();
  return (cam, overhead) => {
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let first = -1, last = 0;
    for (const strip of strips) {
      if (!frustum.intersectsBox(strip.box)) continue;
      if (first < 0) first = strip.start;
      last = strip.end;
    }
    const start = Math.max(0, first);
    geometry.setDrawRange(start, last - start);
    readPlanes(frustum);
    for (const { batch, main, lens } of items) select(batch, main, lens);
    // 镜头外的树仍能把影子投进画面，按影子图自己的范围判断。
    readPlanes(frustum.setFromProjectionMatrix(matrix.multiplyMatrices(overhead.projectionMatrix, overhead.matrixWorldInverse)));
    for (const { batch, top, over } of items) select(batch, top, over);
    for (const { batch, lens, over } of items) batch.show(lens, over);
  };
}
