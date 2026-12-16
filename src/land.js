import * as T from 'three'
import {
  V,
  C,
  PI,
  TAU,
  sin,
  cos,
  abs,
  clamp,
  lerp,
  rand,
  pick,
  setSeed,
  group,
  put,
  mesh,
  box,
  beam,
  tube,
  orb,
  mat,
  basic,
  bake,
  glow,
  surface,
  texture,
  soft,
} from './art.js'
import { sky, roof, mountain, gate, maple, lantern, tower, autumn } from './world.js'
import { pine } from './foliage.js'
import {
  terrain,
  river,
  floorAt,
  waterline,
  bridges,
  roadDistance,
  objects,
  houses,
  towns,
  people,
  finds,
  camps,
  gap,
  border,
} from './atlas.js'
const wood = 0x653128,
  rich = 0x912a20,
  black = 0x272834,
  brass = 0xc39047,
  rock = 0x726e66
const grass = [0x7d963e, 0x80913d, 0x9d9f45, 0xadb450]
const groundColor = (x, z, h, d) => {
  let grove = x < -65 && z > 68,
    icy = z < -85 && x > 29
  const c = C(icy ? 0xe3eff6 : grove ? 0x789549 : x < -60 && z < 40 ? 0x637f47 : 0x92a35a)
  c.lerp(C(0xbbba76), clamp(0.18 * sin(x * 0.37) + 0.167 * cos(z * 0.44) + 0.32 * sin(x * 0.063 + z * 0.16)))
  if (h < 1.37) c.lerp(C(0xc7b179), clamp(1.37 - h))
  let path = clamp((3.38 - d + rand(-0.18, 0.18)) * 0.88)
  if (icy) path *= 0.53
  if (h < 1) path *= 0.4
  c.lerp(C(icy ? 0xb5c4d3 : 0xd2af78), path)
  return c.multiplyScalar(rand(0.88, 1.1))
}
function makeTerrain(scene) {
  const ground = group(scene)
  let dirt = texture(512, (c, n) => {
    c.fillStyle = '#eeeae6'
    c.fillRect(0, 0, n, n)
    for (let i = 0; i < 39000; i++) {
      c.fillStyle = pick(['#523e2426', '#77552e25', '#ffffffa1', '#4b493025'])
      c.fillRect(rand(0, n), rand(0, n), rand(0.46, 3), rand(0.66, 2))
    }
    for (let i = 0; i < 580; i++) {
      c.fillStyle = pick(['#ffe6bc45', '#4b331c3b', '#ccaa823d'])
      c.fillRect(rand(0, n), rand(0, n), rand(2, 7), rand(1, 4))
    }
  })
  dirt.wrapS = dirt.wrapT = T.RepeatWrapping
  dirt.repeat.set(4, 4)
  let m = new T.MeshStandardMaterial({ map: dirt, vertexColors: true, roughness: 0.99, side: T.DoubleSide })
  const grid = 384,
    rows = grid + 1,
    ys = new Float32Array(rows * rows),
    cs = []
  for (let j = 0; j <= grid; j++)
    for (let i = 0; i <= grid; i++) {
      let x = i - 192,
        z = 192 - j,
        h = terrain(x, z)
      ys[j * rows + i] = h
      cs.push(groundColor(x, z, h, roadDistance(x, z)))
    }
  for (let cz = 0; cz < grid; cz += 32)
    for (let cx = 0; cx < grid; cx += 32) {
      let col = []
      let o = surface(ground, m, 32, 32, (u, v, i, j) => {
        let k = (cz + j) * rows + i + cx
        col.push(...cs[k].toArray())
        return [cx + i - 192, ys[k], 192 - cz - j]
      })
      o.geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3))
      o.receiveShadow = true
    }
  return ground
}
function water(scene) {
  const water = mesh(
    scene,
    new T.PlaneGeometry(392, 392),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 }, night: { value: 0 } },
      vertexShader: `varying vec3 pos; void main(){vec4 p=modelMatrix*vec4(position,1.); pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 pos;uniform float t,night;
 void main(){
 vec2 p=pos.xz;vec3 eye=cameraPosition-pos;
 float r=sin(p.x*4.+p.y*11.+t*2.+sin(p.y*3.1+t))+sin(p.x*8.+p.y*19.+t*3.1)+sin(p.y*5.+1.7*t+sin(p.x*5.));
 float fres=1.-abs(normalize(eye).y);
 vec3 c=mix(vec3(.026,.203,.221),vec3(.43,.69,.64),fres*.83+.044*r);
 c+=vec3(.82,.81,.53)*smoothstep(2.35,2.92,r);
 c=mix(c,vec3(.59,.68,.7),smoothstep(23.,110.,length(eye)));
 c*=1.-.69*night;
 gl_FragColor=vec4(c,.895);
 #include <colorspace_fragment>
 }`,
    }),
    0,
    waterline,
    0,
  )
  water.rotation.x = -PI / 2
  return water.material.uniforms
}
function sign(p, label, x, y, z, w, h) {
  let map = texture(256, (c, n) => {
    c.fillStyle = '#38231d'
    c.fillRect(0, 0, n, n)
    c.strokeStyle = '#d7a464'
    c.lineWidth = 5
    c.strokeRect(7, 7, 242, 242)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#ffdfa0'
    c.font = '64px KaiTi,STKaiti,serif'
    c.scale(1, Math.min(3, w / h))
    c.fillText(label, 128, 128 / Math.min(3, w / h), 225)
  })
  return mesh(p, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, side: T.DoubleSide }), x, y, z)
}
function home(p, count) {
  const wall = pick([0xe9dbbc, 0xe8cea3, 0xd9ceac])
  box(p, rock, 0, -0.31, 0, 8.76, 1.04, 6.7)
  for (let i = 0; i < count; i++) {
    let y = i * 3.68 + 0.19
    box(p, wall, 0, y + 1.57, 0, 7.62, 3.14, 5.42)
    for (let s of [-1, 1]) {
      for (let a = -2; a <= 2; a++) {
        let x = a * 1.84
        tube(p, wood, x, y + 1.51, s * 2.86, 0.114, 0.162, 3.32, 12)
        tube(p, rock, x, y + 0.21, s * 2.86, 0.212, 0.227, 0.42, 10)
        for (let h of [2.66, 2.96]) box(p, rich, x, y + h, s * 2.94, 1.95, 0.17, 0.156)
      }
      box(p, wood, s * 3.84, y + 0.35, 0, 0.22, 0.27, 5.55)
      box(p, wood, s * 3.84, y + 2.72, 0, 0.22, 0.19, 5.55)
      for (let pos of [-2.4, 0, 2.4]) {
        box(p, wood, s * 3.821, y + 1.52, pos, 0.145, 2.85, 0.136)
      }
      for (let a of [-2.78, 2.78]) {
        box(p, wood, a, y + 1.64, s * 2.732, 1.59, 1.51, 0.097)
        box(p, basic(0xf5c874), a, y + 1.64, s * 2.795, 1.37, 1.26, 0.045)
        for (let j = -2; j <= 2; j++) box(p, wood, a + j * 0.24, y + 1.64, s * 2.84, 0.036, 1.26, 0.061)
        for (let j of [-0.44, 0, 0.44]) box(p, wood, a, y + 1.64 + j, s * 2.84, 1.45, 0.049, 0.06)
      }
    }
    for (let s of [-1, 1]) {
      box(p, wood, s * 0.681, y + 1.15, 2.739, 1.345, 2.36, 0.16)
      for (let j = 0; j < 7; j++)
        box(p, 0x4d2720, s * (j * 0.184 + 0.092), y + 1.21, 2.835, 0.018, 2.29, 0.038)
      orb(p, brass, s * 0.155, y + 1.25, 2.881, 0.076, 0.076, 0.072, 2)
      lantern(p, s * 2.23, y + 2.19, 3.23, 0.71)
    }
    roof(p, y + 3.142, 4.98, 3.56)
  }
  for (let j = 0; j < 3; j++) box(p, rock, 0, 0.109 - j * 0.075, 3.41 + j * 0.32, 3.66, 0.17, 0.432)
}
function bridge(p, b) {
  let cx = river(b)
  for (let i = 0; i < 44; i++) {
    const x = cx + (i - 21.5) * 0.575,
      y = floorAt(x, b)
    let plank = box(p, i % 2 ? 0x915632 : 0x895031, x, y - 0.126, b, 0.6, 0.25, 5.11)
    plank.rotation.z = Math.atan2(floorAt(x + 0.24, b) - floorAt(x - 0.24, b), 0.48)
    if (i % 4 === 0 || i === 43)
      for (let a of [-1, 1]) {
        let z = b + a * 2.46
        tube(p, wood, x, (y + 0.32) / 2, z, 0.129, 0.16, y + 1.45)
        box(p, brass, x, y + 0.894, z, 0.29, 0.11, 0.296)
        orb(p, 0x422426, x, y + 1, z, 0.13)
        if (i === 0 || i === 43) {
          beam(p, black, [x, y + 0.92, z], [x, y + 2.49, z], 0.063)
          lantern(p, x, y + 1.84, z, 0.64)
        }
      }
    if (i)
      for (let a of [-1, 1])
        for (let h of [0.42, 0.83]) {
          let z = b + a * 2.46
          beam(p, wood, [x - 0.575, floorAt(x - 0.575, b) + h, z], [x, y + h, z], 0.078)
        }
  }
}
function kiosk(p) {
  for (let s of [-1, 1])
    for (let t of [-1, 1]) {
      tube(p, rich, 2.05 * s, 1.61, t * 1.76, 0.138, 0.168, 3.61)
      lantern(p, 1.61 * s, 2.61, t * 1.74, 0.58)
    }
  roof(p, 3.51, 3.22, 2.78)
}
function stela(g) {
  box(g, rock, 0, 0.21, 0, 1.3, 0.432, 0.82)
  box(g, 0x484a4a, 0, 1.32, 0, 0.91, 1.87, 0.46)
  box(g, rock, 0, 2.32, 0, 1.087, 0.21, 0.622)
  for (let j = 0; j < 14; j++)
    for (let i = 0; i < 4; i++)
      box(g, brass, -0.246 + i * 0.156, 0.526 + 0.115 * j, 0.239, rand(0.041, 0.126), 0.031, 0.013)
}
function item(g, o) {
  if (o.key === 'relic2') {
    box(g, wood, 0, 0.74, 0, 2.15, 0.126, 0.78)
    for (let s of [-1, 1]) for (let t of [-1, 1]) box(g, black, s * 0.87, 0.357, t * 0.24, 0.099, 0.78, 0.114)
    box(g, black, 0, 0.838, 0, 1.88, 0.099, 0.435)
    for (let j = -1; j <= 1; j++) beam(g, brass, [-0.913, 0.92, j * 0.105], [0.913, 0.92, j * 0.105], 0.01)
  } else if (o.key === 'relic0') {
    let o = mesh(g, new T.CircleGeometry(0.329, 32, 0, PI), brass, 0, 0.41, 0)
    o.rotation.z = 0.16
    box(g, rock, 0, 0.22, 0, 0.72, 0.46, 0.437)
  } else if (o.key === 'relic1') {
    orb(g, 0x395364, 0, 0.254, 0, 0.49, 0.289, 0.41, 2)
    for (let i = 0; i < 8; i++) tube(g, brass, sin(i) * 0.58, 0.068, cos(i) * 0.36, 0.084, 0.084, 0.048)
  } else if (o.type === 'chest' || o.type === 'box') {
    box(g, wood, 0, 0.283, 0, 1.09, 0.49, 0.65)
    box(g, o.type === 'box' ? rich : 0xa85f32, 0, 0.589, 0, 1.16, 0.155, 0.722)
    for (let s of [-1, 1]) box(g, brass, 0.396 * s, 0.373, 0, 0.086, 0.617, 0.735)
    box(g, brass, 0, 0.486, 0.368, 0.148, 0.236, 0.04)
  } else if (o.type === 'tablet') stela(g)
  else if (o.type === 'rest') {
    tube(g, 0xd19652, 0, 0.091, 0, 0.62, 0.636, 0.176, 28)
    tube(g, 0x8c3521, 0, 0.161, 0, 0.536, 0.561, 0.074, 28)
  } else if (o.type === 'lore') {
    for (let s of [-1, 1]) box(g, wood, s * 0.48, 0.61, 0, 0.137, 1.34, 0.137)
    box(g, 0x81452a, 0, 1.31, 0, 1.59, 0.83, 0.165)
    box(g, 0xe2c184, 0, 1.31, 0.097, 1.05, 0.668, 0.026)
    for (let j = 0; j < 6; j++) box(g, 0x614635, 0, 1.55 - j * 0.082, 0.115, rand(0.56, 0.864), 0.024, 0.018)
  } else if (o.type === 'fish') {
    beam(g, 0x825230, [-0.58, 0, 0.26], [0.239, 1.88, -0.246], 0.042, 0.015)
    beam(g, black, [0.239, 1.88, -0.246], [0.31, 0.36, -0.39], 0.004)
    orb(g, rich, 0.31, 0.36, -0.39, 0.064, 0.133, 0.064, 1)
  } else {
    for (let i = 0; i < 11; i++) {
      let a = i * 2.39,
        v = orb(g, 0x30834a, sin(a) * 0.16, 0.237, cos(a) * 0.16, 0.08, 0.262, 0.075, 1)
      v.rotation.z = -sin(a) * 0.81
      v.rotation.x = cos(a) * 0.81
      if (i % 2) orb(g, basic(0x85f7a9), sin(a) * 0.142, 0.54, cos(a) * 0.142, 0.081, 0.091, 0.081, 1)
    }
  }
}
function bamboo(g) {
  for (let i = 0; i < 6; i++) {
    let x = rand(-1, 1),
      z = rand(-1, 1),
      h = rand(4, 8)
    tube(g, pick([0x4b6d35, 0x68854f]), x, h * 0.5 - 0.33, z, 0.039, 0.085, h)
    for (let j = 1; j < 7; j++) {
      tube(g, 0x40522b, x, (h * j) / 7 - 0.33, z, 0.089, 0.089, 0.033)
      if (j > 3)
        for (let s of [-1, 1]) {
          let a = [x, (h * j) / 7 - 0.33, z],
            b = [x + s * 0.59, (h * j) / 7 + 0.21, z + rand(-0.36, 0.36)]
          beam(g, 0x436b2c, a, b, 0.023, 0.009, 4)
          for (let n = 0; n < 5; n++)
            orb(
              g,
              pick([0x4c722d, 0x638741, 0x789843]),
              b[0] + s * rand(-0.15, 0.19),
              b[1] + rand(-0.2, 0.16),
              b[2] + rand(-0.34, 0.34),
              0.46,
              0.072,
              0.117,
            ).rotation.z = rand(-0.6, 0.64)
        }
    }
  }
}

function forest(scene, obstacles) {
  const templates = []
  for (let i = 0; i < 8; i++) {
    const g = new T.Group()
    if (i < 3) pine(g, 0, -0.15, 0, 1.36)
    else if (i === 3) bamboo(g)
    else
      maple(
        g,
        0,
        -0.173,
        0,
        1.09,
        i === 4
          ? [0xf7adba, 0xffcad5, 0xed8695, 0xd55669]
          : i === 5
            ? autumn
            : i === 6
              ? [0xe59e29, 0xebad28, 0xf8ca65]
              : [0x557f3a, 0x708f3a, 0x94ac4b],
        2,
      )
    bake(g)
    templates.push(g.children[0])
  }
  let chunks = new Map()
  function add(i, x, z, s) {
    let key = [i, Math.floor(x / 65), Math.floor(z / 65)].join()
    if (!chunks.has(key)) chunks.set(key, { i, trees: [] })
    chunks.get(key).trees.push([x, z, s])
    obstacles.push({ x, z, r: i === 3 ? 0.63 : 0.31 * s })
  }
  for (let i = 0; i < 1490; i++) {
    let x = rand(-179, 179),
      z = rand(-179, 179)
    if (
      roadDistance(x, z) < 4.5 ||
      terrain(x, z) < 1 ||
      towns.some((t) => gap(x, z, t) < t.r + 2) ||
      objects.some((o) => gap(x, z, o) < 2) ||
      camps.some((o) => gap(x, z, o) < 7.5)
    )
      continue
    let kind =
      z < -55 ? pick([0, 1, 2]) : x < -52 && z < 36 ? 3 : x < -59 && z > 61 ? 4 : pick([5, 6, 7, 7, 0, 1])
    add(kind, x, z, rand(0.78, 1.63))
  }
  for (let [x, z, i] of [
    [-16, 51, 5],
    [-4, 43, 6],
    [-4, 30, 5],
    [-17, 21, 6],
    [-19, 18, 7],
    [12, 31, 6],
    [49, 20, 5],
    [55, 33, 6],
    [88, 17, 5],
    [100, 31, 6],
    [-17, -28, 5],
    [-60, -116, 1],
    [-36, -118, 2],
    [77, -142, 1],
    [88, -132, 1],
    [-114, 104, 4],
    [-96, 104, 4],
    [-90, 114, 4],
    [-98, 122, 4],
    [-110, 117, 4],
    [-104, 114, 4],
    [-99, 15, 3],
    [-84, 15, 3],
    [-84, 1, 3],
  ])
    add(i, x, z, rand(1.03, 1.33))
  for (let { i, trees } of chunks.values()) {
    let template = templates[i],
      o = put(scene, new T.InstancedMesh(template.geometry, template.material, trees.length)),
      dummy = new T.Object3D()
    trees.forEach(([x, z, s], j) => {
      dummy.position.set(x, terrain(x, z), z)
      dummy.scale.setScalar(s)
      dummy.rotation.y = rand(0, TAU)
      dummy.updateMatrix()
      o.setMatrixAt(j, dummy.matrix)
    })
    o.castShadow = true
    o.receiveShadow = true
    o.computeBoundingSphere()
  }
  // Small grass tufts and flowers use one coloured instanced mesh each.
  let tuft = new T.Group(),
    stone = new T.Group()
  for (let j = 0; j < 8; j++) {
    let leaf = orb(
      tuft,
      0xffffff,
      rand(-0.164, 0.162),
      0.135,
      rand(-0.14, 0.14),
      0.025,
      rand(0.133, 0.37),
      0.034,
    )
    leaf.rotation.z = rand(-0.69, 0.79)
  }
  orb(stone, 0xffffff, 0, 0.023, 0, 1, 0.762, 0.845, 1)
  for (let [g, n, large] of [
    [bake(tuft), 26000, false],
    [bake(stone), 1800, true],
  ]) {
    let dummy = new T.Object3D(),
      o = put(scene, new T.InstancedMesh(g.children[0].geometry, new T.MeshLambertMaterial(), n)),
      count = 0
    for (let i = 0; i < n; i++) {
      let x = rand(-183, 183),
        z = rand(-183, 183)
      if (
        roadDistance(x, z) < (large ? 4.7 : 2.7) ||
        terrain(x, z) < 0.07 ||
        (large && towns.some((t) => gap(x, z, t) < t.r + 4))
      )
        continue
      let scale = large ? rand(0.18, 1.66) : rand(0.55, 1.32)
      if (large && objects.some((t) => gap(x, z, t) < scale + 2)) continue
      dummy.position.set(x, terrain(x, z) - 0.09, z)
      dummy.rotation.set(0, rand(0, TAU), large ? rand(-0.24, 0.24) : 0)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      o.setMatrixAt(count, dummy.matrix)
      o.setColorAt(
        count,
        C(large ? pick([0x686765, 0x81827b, 0x73747d]) : z < -85 && x > 29 ? 0xe3e8e6 : pick(grass)),
      )
      if (large && scale > 0.848) obstacles.push({ x, z, r: scale * 0.83 })
      count++
    }
    o.count = count
    o.castShadow = large
    o.receiveShadow = true
  }
}
function farm(g, x, z) {
  let y = terrain(x, z)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      box(g, wood, x + i, y + 0.32, z + s * 3, 0.09, 1.12, 0.09)
    }
    for (let h of [0.38, 0.71]) box(g, wood, x + 5, y + h, z + s * 3, 10.1, 0.091, 0.08)
  }
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 6; j++) {
      let a = x + i * 0.87,
        b = z - 2.2 + j * 0.84
      orb(g, 0x578135, a, terrain(a, b) + 0.15, b, 0.27, 0.245, 0.273, 1)
    }
}
function stall(p, x, z, a, c) {
  let g = group(p, x, terrain(x, z), z)
  g.rotation.y = a
  for (let s of [-1, 1]) for (let t of [-1, 1]) box(g, wood, s * 1.42, 1.14, t * 0.792, 0.093, 2.43, 0.084)
  for (let i = 0; i < 8; i++) {
    let x = (i - 3.5) * 0.43
    box(g, i % 2 ? c : 0xf5ce89, x, 2.32, 0, 0.432, 0.09, 2.32).rotation.x = 0.137
    box(g, i % 2 ? c : 0xf5ce89, x, 2.059, 1.12, 0.432, 0.25, 0.097)
  }
  box(g, wood, 0, 0.515, 0, 3.16, 0.912, 1.526)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 17; i++)
      orb(
        g,
        pick([0xdd3120, 0xf3a02e, 0x94a93c]),
        i * 0.165 - 1.35,
        1.01 + rand(0, 0.08),
        j * 0.223 - 0.4,
        0.106,
        0.113,
        0.11,
        1,
      )
}
function riverBoat(g, x, z) {
  let y = 0.22
  let boat = group(g, x, y, z)
  for (let s of [-1, 1]) box(boat, wood, s * 0.967, 0.266, 0, 0.141, 0.628, 5.36)
  box(boat, 0x87492e, 0, 0, 0, 2.02, 0.29, 5.54)
  for(let s of [-1,1]){
    for(let i=0;i<7;i++){
      let t=i/7
      box(boat,0x8a4d2d,0,.092+t*t*.38,s*(2.68+.133*i),1.99-t*1.34,.247,.156)
      for(let side of [-1,1])box(boat,wood,side*(.947-.65*t),.347+t*t*.348,s*(2.68+.133*i),.131,.527,.217)
    }
    for(let i=0;i<5;i++)box(boat,i===4?brass:0x431d14,s*.984,.096+i*.113,0,.137,.022,5.38)
    beam(boat,0x462924,[s*.826,.54,.23],[s*1.27,1.15,3.62],.039,.056)
  }
  for (let j = 0; j <= 10; j++) {
    let a = (j * PI) / 10
    box(
      boat,
      j % 2 ? 0xb4783a : 0x84532f,
      1.01 * cos(a),
      0.69 + 1.18 * sin(a),
      -0.66,
      0.33,
      0.168,
      2.64,
    ).rotation.z = PI / 2 + a
  }
  beam(boat, wood, [0.86, 0.32, 2.29], [0.86, 2.02, 2.29], 0.053)
  lantern(boat, 0.86, 1.61, 2.29, 0.56)
}
export function landscape(scene) {
  setSeed(86397)
  const obstacles = [],
    blocks = [],
    occluders = []
  const { uniforms, dome } = sky(scene),
    ground = makeTerrain(scene),
    wet = water(scene)
  scene.fog = new T.FogExp2(0xffe3bf, 0.012)
  let hemi = put(scene, new T.HemisphereLight(0xfff5e3, 0xc4b298, 1.69))
  const sun = put(scene, new T.DirectionalLight(0xffdaab, 2.63), 12, 24, -11)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.032
  sun.shadow.bias = -0.0003
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 1, far: 90 })
  scene.add(sun.target)
  const rim = put(scene, new T.DirectionalLight(0xffe0ca, 1.08), -3, 7, 6)
  let mountains = group(scene)
  for (let i = 0; i < 42; i++) {
    let a = (i * TAU) / 42,
      r = rand(255, 274) / Math.max(abs(sin(a)),abs(cos(a)))
    mountain(mountains, sin(a) * r, cos(a) * r, rand(26, 49), rand(61, 99), -16, 0x344a54)
  }
  bake(mountains)
  for (let [x, z, a, n, name] of houses) {
    let root = group(scene, x, terrain(x, z), z)
    root.rotation.y = a * PI * 0.5
    let g = group(root)
    home(g, n)
    bake(g, true)
    sign(root, name, 0, 2.876, 3.161, name.length > 1 ? 3.12 : 1.12, 0.784)
    for (let s of [-1, 1]) glow(root, 0xff7324, s * 2.23, 2.36, 3.45, 2.1, 2.1, 0.37)
    let block = { x, z, w: a ? 3 : 4.07, d: a ? 4.07 : 3 }
    blocks.push(block)
    occluders.push({ ...block, root })
  }
  const distant = group(scene),
    settlement = group(scene)
  for (let b of bridges) bridge(settlement, b)
  function special(x, z, fn, scale = 1) {
    let root = group(scene, x, terrain(x, z), z)
    root.scale.setScalar(scale)
    fn(root)
    bake(root, true)
    return root
  }
  for (let [x, z] of [
    [-10, 19],
    [-10, 59],
    [-48, -104],
    [143, -23],
    [93, 48],
  ]) {
    let g = special(x, z, (p) => gate(p, 0, 0, 0), 0.91)
    for (let s of [-1, 1])
      for (let offset of [2.84, 5.61]) obstacles.push({ x: x + s * offset * 0.91, z, r: 0.37 })
  }
  for (let [x, z, k] of [
    [-29, 12, 4],
    [-59, -129, 5],
    [116, 34, 5],
    [136, -46, 3],
    [56, -144, 4],
  ]) {
    let root = special(x, z, (g) => tower(g, 0, -0.28, 0, 1.35, k))
    blocks.push({ x, z, w: 2.88, d: 2.88 })
    occluders.push({ x, z, w: 2.88, d: 2.88, root })
  }
  for (let [x, z] of [
    [-10, -21],
    [79, -136],
    [119, 117],
    [-102, 118],
    [-119, -74],
    [-50, -122],
  ]) {
    let root = special(x, z, kiosk)
    occluders.push({ x, z, w: 2.22, d: 2, root, pavilion: true })
    for (let a of [-1, 1])
      for (let b of [-1, 1]) obstacles.push({ x: x + 2.05 * a, z: z + 1.76 * b, r: 0.14 })
  }
  for (let [x, z, a, c] of [
    [-4.6, 40, -PI / 2, 0x973f25],
    [-15.5, 34.3, PI / 2, 0x275e65],
    [87, 29, PI / 2, 0x953527],
    [100, 30, -PI / 2, 0x395770],
    [100, 34, -PI / 2, 0x557739],
  ]) {
    stall(settlement, x, z, a, c)
    blocks.push({ x, z, w: 0.94, d: 1.66 })
  }
  farm(settlement, -30, 48)
  for (let [x, z] of [
    [-5, 53],
    [-15, 47],
    [-15, 28],
    [-5, 33],
    [85, 22],
    [99, 19],
    [99, 39],
    [89, 37],
    [38, 106],
    [-51, -108],
    [82, -134],
    [-98, 112],
  ]) {
    let y = terrain(x, z)
    beam(settlement, wood, [x, y - 0.22, z], [x, y + 3.29, z], 0.1)
    box(settlement, black, x, y + 3.18, z, 1.36, 0.131, 0.136)
    lantern(settlement, x + 0.4, y + 2.61, z, 0.72)
    glow(scene, 0xff792a, x + 0.4, y + 2.6, z, 2.3, 2.2, 0.41)
    obstacles.push({ x, z, r: 0.14 })
  }
  for (let [x, z] of [
    [river(117) + 2.32, 117],
    [river(100) - 3.14, 100],
    [river(36), 36],
    [134, 141],
  ])
    riverBoat(settlement, x, z)
  // Old manor, stockade and the rock face of the waterfall.
  for (let i = 0; i < 19; i++) {
    let x = -154 + i,
      z = 37
    if (Math.abs(x + 138) < 2.5) continue
    box(distant, rock, x, terrain(x, z) + 0.57, z, 0.99, rand(0.87, 3.79), 0.83)
    obstacles.push({ x, z, r: 0.55 })
  }
  for (let s of [-1, 1])
    for (let i = 0; i < 19; i++) {
      let x = 143 + s * 11.3,
        z = -46 + i * 0.94
      tube(distant, wood, x, terrain(x, z) + 1.05, z, 0.094, 0.32, 3.13)
      obstacles.push({ x, z, r: 0.3 })
    }
  for (let i = 0; i < 18; i++) {
    let x = -139 + i * 1.6,
      z = -92 + rand(-1, 1)
    orb(distant, pick([0x425455, 0x545756, 0x66696e]), x, 6, z, rand(2.1, 4), rand(8, 16), 3.78, 1)
    obstacles.push({ x, z, r: 3.7 })
  }
  let falls = group(scene, -125, 5, -87.4)
  for (let i = 0; i < 22; i++)
    box(
      falls,
      basic(pick([0xc8e3e8, 0x9fcbd6, 0xcddcdd])),
      i * 0.258 - 2.73,
      6,
      rand(-0.25, 0.26),
      0.29,
      rand(11.99, 14),
      0.26,
    )
  bake(falls)
  let pool = mesh(
    scene,
    new T.CircleGeometry(1, 48),
    new T.MeshStandardMaterial({ color: 0x3c978f, roughness: 0.362, transparent: true, opacity: 0.86 }),
    -125,
    5.032,
    -85.53,
  )
  pool.scale.set(6.1, 3.44, 1)
  pool.rotation.x = -PI / 2
  for (let j = 0; j < 62; j++) {
    let a = rand(0, TAU)
    if (cos(a) > 0.17 && cos(a) < 0.81) continue
    orb(
      distant,
      rock,
      -125 + cos(a) * 6.31,
      4.98,
      -85.53 + sin(a) * 3.47,
      rand(0.35, 0.68),
      rand(0.16, 0.39),
      0.53,
      1,
    )
  }
  let streaks = Array.from({ length: 38 }, (_, i) =>
    mesh(
      scene,
      new T.PlaneGeometry(rand(0.037, 0.156), rand(0.88, 2.91)),
      new T.MeshBasicMaterial({ color: 0xeaffff, transparent: true, opacity: 0.52 }),
      rand(-127.58, -122.42),
      10,
      -87.02,
    ),
  )

  const mist = Array.from({ length: 23 }, () =>
    glow(scene, 0xd5f7ff, rand(-128, -122), 5, -87.54, 1.86, 2.46, 0.522),
  )
  bake(distant, true)
  bake(settlement, true)
  forest(scene, obstacles)
  let loot = finds.map((o) => {
    let g = group(scene, o.x, floorAt(o.x, o.z), o.z),
      model = group(g)
    item(model, o)
    bake(model, true)
    let light = glow(g, o.type === 'herb' ? 0x64ffee : 0xffc543, 0, 0.61, 0, 0.84, 1.46, 0.5)
    return { g, o, light }
  })
  let snow = put(
    scene,
    new T.Points(
      new T.BufferGeometry(),
      new T.PointsMaterial({ size: 0.12, map: soft, color: 0xffffff, depthWrite: false, transparent: true }),
    ),
  )
  let flakes = new Float32Array(3600)
  for (let i = 0; i < flakes.length; i++) flakes[i] = rand(-16, 16)
  snow.geometry.setAttribute('position', new T.BufferAttribute(flakes, 3))
  let sparks = put(
    scene,
    new T.Points(
      new T.BufferGeometry(),
      new T.PointsMaterial({
        size: 0.081,
        map: soft,
        color: 0xf5ff86,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  const dust = new Float32Array(1800)
  for (let i = 0; i < dust.length; i += 3) {
    dust[i] = rand(-21, 21)
    dust[i + 1] = rand(-2, 4)
    dust[i + 2] = rand(-21, 21)
  }
  sparks.geometry.setAttribute('position', new T.BufferAttribute(dust, 3))
  function constrain(f) {
    f.x = clamp(f.x, -border, border)
    f.z = clamp(f.z, -border, border)
    for (let o of obstacles) {
      if (abs(o.x - f.x) > o.r + 0.36 || abs(o.z - f.z) > o.r + 0.36) continue
      let d = gap(f.x, f.z, o)
      if (d < o.r + 0.36) {
        let q = (o.r + 0.36) / (d || 1)
        f.x = d ? o.x + (f.x - o.x) * q : o.x + o.r + 0.36
        f.z = o.z + (f.z - o.z) * q
      }
    }
    for (let b of blocks) {
      let dx = f.x - b.x,
        dz = f.z - b.z,
        w = b.w + 0.33,
        h = b.d + 0.33
      if (abs(dx) >= w || abs(dz) >= h) continue
      if (w - abs(dx) < h - abs(dz)) f.x = b.x + (dx > 0 ? w : -w)
      else f.z = b.z + (dz > 0 ? h : -h)
    }
    f.y = floorAt(f.x, f.z)
  }
  // Suppress branches and pillars between the player and the camera.
  const cutoff = { value: 5 }
  scene.traverse((o) => {
    if (
      !o.isMesh ||
      o.parent === ground ||
      (!o.material.vertexColors && !o.isInstancedMesh) ||
      o.material.transparent
    )
      return
    o.material.onBeforeCompile = (shader) => {
      shader.uniforms.fadeDepth = cutoff
      shader.vertexShader =
        'varying vec3 viewPt;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n viewPt=mvPosition.xyz;',
        )
      shader.fragmentShader =
        'varying vec3 viewPt;uniform float fadeDepth;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `
 #include <clipping_planes_fragment>
 if(-viewPt.z < fadeDepth) {
 float k=length(viewPt.xy*vec2(.68,.53))/max(.12,-viewPt.z);
 if(k < .18 || -viewPt.z<1.17)discard;
 }
 `,
        )
    }
  })
  const day = [0x6aa7c5, 0xffe5bf, 0xffcd9b, 0xf5debb, 0xffd297],
    night = [0x0b193d, 0x42617e, 0x627699, 0x456380, 0x96bdff]
  function update(t, camera, p, save, fishing = false) {
    cutoff.value = Math.max(1.5, camera.position.distanceTo(V(p.x, p.y + 1.04, p.z)) - 0.58)
    const local = save.hour,
      moon = clamp((abs(12 - local) - 4.5) * 0.52),
      icy = clamp(Math.min((-p.z - 71) / 32, (p.x - 23) / 25))
    dome.position.copy(camera.position)
    uniforms.time.value = t
    uniforms.moon.value = moon
    wet.t.value = t
    wet.night.value = moon
    const mix = (i) => C(day[i]).lerp(C(night[i]), moon)
    uniforms.zenith.value.copy(mix(0))
    uniforms.horizon.value.copy(mix(1))
    uniforms.cloud.value.copy(mix(2))
    scene.fog.color.copy(mix(3)).lerp(C(0xeaf7ff), icy * 0.5)
    hemi.intensity = 1.53 - 0.72 * moon
    hemi.color.set(0xfff4de).lerp(C(0xadd5ff), moon)
    rim.intensity = 0.84 - 0.36 * moon
    sun.color.copy(mix(4))
    sun.intensity = 2.36 - moon * 1.47
    sun.position.set(p.x + 18, p.y + 31, p.z - 13)
    sun.target.position.set(p.x, p.y, p.z)
    for (let { g, o, light } of loot) {
      g.visible = !(fishing && o.type === 'fish') && !save.found.includes(o.key) && gap(p.x, p.z, o) < 63
      light.material.opacity = 0.44 + 0.19 * sin(t * 2 + o.x)
      light.position.y = 0.77 + sin(t * 2 + o.z) * 0.125
    }
    snow.visible = icy > 0.04
    snow.material.opacity = icy
    snow.position.set(p.x, p.y, p.z)
    if (snow.visible) {
      for (let i = 1; i < flakes.length; i += 3) flakes[i] = 15 - ((t * 1.51 + i * 1.463) % 31)
      snow.geometry.attributes.position.needsUpdate = true
    }
    sparks.visible = moon > 0.15
    sparks.position.set(p.x, p.y, p.z)
    sparks.rotation.y = t * 0.043
    sparks.material.opacity = moon
    streaks.forEach((o, i) => {
      o.position.y = 16.1 - ((t * 7.2 + i * 2.93) % 10.29)
    })
    for (let i = 0; i < mist.length; i++) {
      let k = (t * 0.72 + i * 0.16) % 1
      mist[i].position.y = 5 + k * 1.67
      mist[i].material.opacity = 0.68 * sin(k * PI)
    }
    for (let { x, z, w, d, root, pavilion } of occluders) {
      root.visible = true
      for (let j = pavilion ? 5 : 1; j <= 9; j++) {
        let k = j / 9
        if (
          abs(x - lerp(p.x, camera.position.x, k)) < w + 0.55 &&
          abs(z - lerp(p.z, camera.position.z, k)) < d + 0.55
        ) {
          root.visible = false
          break
        }
      }
    }
  }
  return { update, constrain, blocks, obstacles }
}
