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
  group,
  put,
  mesh,
  box,
  beam,
  tube,
  orb,
  basic,
  bake,
  glow,
  surface,
  texture,
  soft,
} from './art.js'
import { floorAt, river, waterline, byKey } from './atlas.js'
import { angle, distance } from './combat.js'
import { createActor } from './actor.js'

export function fishing(scene) {
  let root = group(scene),
    hook = group(root)
  let red = basic(0xff4f32)
  tube(hook, red, 0, 0.093, 0, 0.052, 0.068, 0.35, 14)
  tube(hook, basic(0xfffeeb), 0, 0.178, 0, 0.038, 0.038, 0.061, 14)
  orb(hook, 0xb83e1e, 0, -0.036, 0, 0.076, 0.146, 0.076, 2)
  const rings = [0, 1, 2, 3].map(() => {
    const o = mesh(
      root,
      new T.RingGeometry(0.95, 1, 64),
      new T.MeshBasicMaterial({ color: 0xffefbf, transparent: true, depthWrite: false, side: T.DoubleSide }),
    )
    o.rotation.x = -PI / 2
    o.renderOrder=4
    return o
  })
  const line = put(root, new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x4d4843 })))
  const rod = group(root)
  for (let i = 0; i < 8; i++) {
    const node = (i) => [0, i * 0.297 - 0.21, -i * 0.497]
    beam(rod, i % 2 ? 0x986937 : 0x5f4229, node(i), node(i + 1), 0.039 - i * 0.004, 0.035 - i * 0.004, 12)
  }
  bake(rod)
  root.visible = false
  function update(p, a, place, elapsed, hero, camera, t) {
    root.visible = true
    hero.sword.visible = false
    const x = place.key === 'fish0' ? 128 : river(115),
      z = place.key === 'fish0' ? 136 : 116
    let aim = angle(p, { x, z })
    hero.root.rotation.y = -aim
    hero.pose(t, 0.05, 'guard')
    let start = hero.sword.getWorldPosition(V()).add(V(-sin(aim)*.242,0,cos(aim)*.242))
    rod.position.copy(start)
    rod.rotation.y = -aim
    let dip =
      elapsed < 0 ? 0.054 * sin(t * 5) : elapsed > 1.65 ? 0.018 * sin(t * 5) : -0.121 + 0.055 * sin(t * 23)
    hook.position.set(x, waterline + dip, z)
    const tip = rod.localToWorld(V(0, 2.166, -3.976))
    const curve = new T.QuadraticBezierCurve3(
      tip,
      tip
        .clone()
        .lerp(hook.position, 0.5)
        .add(V(0, -0.46, 0)),
      hook.position.clone().add(V(0, 0.209, 0)),
    )
    line.geometry.setFromPoints(curve.getPoints(24))
    line.frustumCulled = false
    rings.forEach((r, i) => {
      let k = (i * 0.25 + t * (elapsed < 0 ? 0.28 : 0.62)) % 1
      r.position.set(x, waterline + 0.043, z)
      r.scale.setScalar(0.11 + k * (elapsed < 0 ? 1.32 : 1.9))
      r.material.opacity = (1 - k) * 0.89
    })
    const ahead = V(sin(aim), 0, -cos(aim)),
      side = V(cos(aim), 0, sin(aim))
    camera.position
      .copy(V(p.x, p.y + 2.69, p.z))
      .addScaledVector(ahead, -2.2)
      .addScaledVector(side, 2.05)
    camera.lookAt(x * 0.68 + 0.32 * p.x, waterline + 0.34, z * 0.68 + 0.32 * p.z)
  }
  return {
    update,
    clear(hero) {
      root.visible = false
      hero.sword.visible = true
    },
  }
}

function bird(scene) {
  const g = group(scene)
  orb(g, 0xe1d9c7, 0, 0, 0, 0.127, 0.103, 0.324, 1)
  orb(g, 0xf4e9d1, 0, 0.063, -0.34, 0.071, 0.062, 0.091, 1)
  beam(g, 0xb98446, [0, 0.061, -0.382], [0, 0.059, -0.56], 0.035, 0.002)
  let wings = [-1, 1].map((s) => {
    let w = group(g)
    for (let i = 0; i < 6; i++) {
      const feather = orb(
        w,
        i > 3 ? 0x393734 : 0xe4dfd0,
        s * (0.131 + i * 0.102),
        0.014,
        0.015 + i * 0.034,
        0.221,
        0.027,
        0.159,
        1,
      )
      feather.rotation.y = -s * i * 0.114
    }
    return bake(w)
  })
  return { g, wings }
}
function deer(scene, x, z, size) {
  let root = group(scene, x, floorAt(x, z), z),
    body = group(root, 0, 0.77, 0)
  root.scale.setScalar(size)
  const tawny = 0xaa6938,
    brown = 0x5a3423,
    cream = 0xf7e5bd
  let torso = group(body)
  orb(torso, tawny, 0, 0, 0, 0.206, 0.232, 0.51, 3)
  orb(torso, cream, 0, -0.098, 0, 0.182, 0.161, 0.422, 2)
  orb(torso, 0xf8e4c9, 0, 0.043, 0.488, 0.058, 0.086, 0.103, 2)
  for (let s of [-1, 1])
    for (let i = 0; i < 9; i++)
      orb(
        torso,
        cream,
        s * (0.176 - 0.052 * abs(sin(i))),
        0.111 + 0.032 * cos(i),
        0.306 * sin(i * 3.97),
        0.024,
        0.023,
        0.034,
        1,
      )
  bake(torso, true)
  let neck = group(body, 0, 0.011, -0.33)
  beam(neck, tawny, [0, -0.04, 0], [0, 0.466, -0.194], 0.16, 0.079, 14)
  orb(neck, tawny, 0, 0.455, -0.233, 0.102, 0.114, 0.146, 2)
  orb(neck, cream, 0, 0.43, -0.368, 0.07, 0.053, 0.114, 2)
  orb(neck, brown, 0, 0.451, -0.457, 0.053, 0.029, 0.044, 2)
  for (let s of [-1, 1]) {
    orb(neck, 0x1c1411, 0.086 * s, 0.47, -0.276, 0.021, 0.026, 0.026, 2)
    orb(neck, tawny, 0.128 * s, 0.54, -0.196, 0.102, 0.051, 0.047, 2).rotation.z = 0.49 * s
    if (size >= 1) {
      beam(neck, brown, [0.06 * s, 0.524, -0.191], [s * 0.153, 0.799, -0.102], 0.023, 0.011)
      beam(neck, brown, [0.134 * s, 0.728, -0.123], [0.207 * s, 0.841, -0.184], 0.016, 0.003)
      beam(neck, brown, [0.083 * s, 0.601, -0.166], [0.101 * s, 0.729, -0.232], 0.012, 0.004)
    }
  }
  bake(neck, true)
  let legs = []
  for (let side of [-1, 1])
    for (let f of [-1, 1]) {
      let leg = group(body, 0.114 * side, -0.052, f * 0.312)
      beam(leg, tawny, [0, 0, 0], [0, -0.357, f * 0.075], 0.089, 0.032, 10)
      beam(leg, 0x995a35, [0, -0.357, f * 0.075], [0, -0.678, 0], 0.034, 0.024)
      orb(leg, brown, 0, -0.69, -0.023, 0.039, 0.051, 0.067, 1)
      legs.push({ leg: bake(leg, true), f, side })
    }
  return (t, p, dt) => {
    let diff = distance(p, root.position)
    root.visible = diff < 53
    if (!root.visible) return
    let flight = diff < 7,
      heading = flight ? angle(p, root.position) : Math.PI * 0.5 + sin(t * 0.31 + x)
    const away = distance({ x, z }, root.position) > 11
    if (away && !flight) heading = angle(root.position, { x, z })
    root.rotation.y = -heading
    let stride = flight ? 3.4 : away ? 0.96 : 0.21
    root.position.x += sin(heading) * dt * stride
    root.position.z -= cos(heading) * dt * stride
    root.position.y = floorAt(root.position.x, root.position.z)
    neck.rotation.x = flight ? 0 : -0.36 + 0.42 * sin(t * 1.1 + x)
    body.position.y = 0.77 + 0.062 * clamp(stride) * abs(sin(t * 8))
    for (let q of legs)
      q.leg.rotation.x =
        q.side * q.f * sin(t * (flight ? 12 : 4.4) + x) * (flight ? 0.68 : away ? 0.36 : 0.101)
  }
}
export function life(scene) {
  let flock = Array.from({ length: 13 }, () => bird(scene))
  let deerHerd = [
    [-56, 34, 1.1],
    [-52, 32, 0.81],
    [-89, 69, 1.18],
    [67, -31, 1.06],
    [71, -34, 0.86],
    [97, 100, 1.14],
    [-104, -71, 0.92],
    [51, 39, 1.07],
  ].map((v) => deer(scene, ...v))
  const walkers = [
    [-8.61, 56, -8.61, 20],
    [90.98, 15, 90.98, 49],
    [4, 26, 72, 26],
    [-11.41, 17, -11.41, -32],
    [-38, 109, 44, 109],
    [51, 24, 90, 24],
  ].map(([x, z, u, v], i) => ({ x, z, u, v, i }))
  const trail = group(scene)
  const petals = put(
    scene,
    new T.InstancedMesh(
      new T.PlaneGeometry(0.068, 0.127),
      new T.MeshLambertMaterial({ color: 0xffcdc5, side: T.DoubleSide }),
      268,
    ),
  )
  const dummy = new T.Object3D()
  petals.frustumCulled = false
  let ripples = Array.from({ length: 6 }, () => {
    let r = mesh(
      trail,
      new T.RingGeometry(0.92, 1, 28),
      new T.MeshBasicMaterial({ color: 0xc9fff5, transparent: true, depthWrite: false, side: T.DoubleSide }),
    )
    r.rotation.x = -PI / 2
    return r
  })
  let at = 0
  return (t, p, dt, hour) => {
    const peach = p.x < -42 && p.z > 69
    petals.visible = peach
    if (peach) {
      for (let j = 0; j < 268; j++) {
        dummy.position.set(
          p.x + 11 * sin(j * 41.8) + sin(j + t) * 0.84,
          p.y + 9 - ((t * 1.37 + j * 7.2) % 10),
          p.z + 12 * cos(j * 17.1),
        )
        dummy.rotation.set(j + t * 2, j * 0.71 + t, j * 0.4 + t * 1.2)
        dummy.updateMatrix()
        petals.setMatrixAt(j, dummy.matrix)
      }
      petals.instanceMatrix.needsUpdate = true
    }
    if (p.y <= 0.18 && p.run && t > at) {
      at = t + 0.129
      let o = ripples.shift()
      ripples.push(o)
      o.position.set(p.x, 0.17, p.z)
      o.userData.born = t
    }
    for (let o of ripples) {
      let a = (t - (o.userData.born || -5)) / 0.72
      o.visible = a < 1
      o.material.opacity = (1 - a) * 0.83
      o.scale.setScalar(0.18 + a * 1.02)
    }
    flock.forEach(({ g, wings }, i) => {
      let a = t * 0.102 + i * 0.042
      g.position.set(
        31 * cos(a) + 6 * sin(i * 1.66),
        16 + 2 * sin(i) + 1.54 * cos(t * 0.4 + i),
        43 - 31 * sin(a) + 3 * cos(i),
      )
      g.rotation.y = a
      wings[0].rotation.z = 0.62 * sin(t * 5 + i * 0.4)
      wings[1].rotation.z = -wings[0].rotation.z
    })
    deerHerd.forEach((tick) => tick(t, p, dt))
    for (let q of walkers) {
      let dist = Math.hypot(q.u - q.x, q.v - q.z),
        k = ((t * 1.58) / dist + 0.286 + q.i * 0.385) % 2,
        reverse = k > 1
      if (reverse) k = 2 - k
      let x = lerp(q.x, q.u, k),
        z = lerp(q.z, q.v, k)
      if (distance({ x, z }, p) > 29 || hour > 21 || hour < 6) {
        if (q.a) q.a.root.visible = false
        continue
      }
      if (!q.a) {
        q.a = createActor(
          scene,
          0,
          [q.i % 2 ? 0x5c556c : 0x5a705a, 0x977755, 0x382c2e, 0xa78136, 0xb6682d],
          'walker',
        )
        q.a.root.scale.setScalar(0.95)
      }
      q.a.root.visible = true
      q.a.root.position.set(x, floorAt(x, z), z)
      q.a.root.rotation.y = -Math.atan2(q.u - q.x, q.z - q.v) + (reverse ? PI : 0)
      q.a.pose(t * 0.526 + q.i, 0.46)
    }
  }
}
