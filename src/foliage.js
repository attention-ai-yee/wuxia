import * as T from 'three'
import { V, C, group, mesh, beam, orb, rand, pick, texture, put, bake, PI, TAU, sin, cos } from './art.js'
const leafTexture = texture(256, (x, n) => {
  x.translate(128, 140)
  x.fillStyle = 'white'
  x.strokeStyle = 'white'
  const radii = [0.74, 1, 0.54, 0.92, 0.46, 1, 0.51, 0.94, 0.45, 0.98, 0.39, 0.69, 0.16, 0.16]
  x.beginPath()
  for (let j = 0; j < 14; j++) {
    let t = (j - 6) * 0.449,
      r = radii[j] * 115
    x.lineTo(r * sin(t), -r * cos(t))
  }
  x.closePath()
  x.fill()
  x.lineWidth = 4
  x.beginPath()
  x.moveTo(0, -20)
  x.lineTo(0, 112)
  x.stroke()
  x.globalCompositeOperation = 'source-atop'
  x.lineWidth = 2
  x.strokeStyle = '#ecb367'
  for (let j = 1; j < 13; j += 2) {
    let a = (j - 6) * 0.449
    x.beginPath()
    x.moveTo(0, 18)
    x.lineTo(89 * sin(a), -89 * cos(a))
    x.stroke()
  }
})
const mapleMat = new T.MeshLambertMaterial({ side: T.DoubleSide, map: leafTexture, alphaTest: 0.37 })
export function sprays(root, branches) {
  const g = group(root),
    clusters = []
  function bough(start, end, r, n) {
    const span = end.clone().sub(start)
    const mid = start
      .clone()
      .lerp(end, 0.46)
      .add(V(rand(-0.1, 0.1), rand(-0.085, 0.085), rand(-0.061, 0.061)))
    beam(g, 0x281820, start.toArray(), mid.toArray(), r, r * 0.69, 8)
    beam(g, 0x36222a, mid.toArray(), end.toArray(), r * 0.72, r * 0.32, 7)
    if (n > 0) {
      for (let i = 0; i < 3; i++) {
        const p = i === 0 ? mid : end
        bough(
          p,
          p
            .clone()
            .add(span.clone().multiplyScalar(rand(0.23, 0.59)))
            .add(V(rand(-0.28, 0.28), rand(-0.21, 0.24), rand(-0.36, 0.36))),
          r * 0.47,
          n - 1,
        )
      }
    } else
      for (let j = 0; j < 12; j++)
        clusters.push(end.clone().add(V(rand(-0.21, 0.21), rand(-0.19, 0.143), rand(-0.23, 0.26))))
  }
  for (let [a, b, r, n] of branches) bough(V(...a), V(...b), r, n)
  bake(g)
  const leaves = put(root, new T.InstancedMesh(new T.PlaneGeometry(1, 1), mapleMat, clusters.length)),
    d = new T.Object3D()
  clusters.forEach((p, j) => {
    d.position.copy(p)
    d.scale.setScalar(rand(0.105, 0.243))
    d.rotation.set(rand(-1.37, 1.13), rand(-0.91, 0.96), rand(-PI, PI))
    d.updateMatrix()
    leaves.setMatrixAt(j, d.matrix)
    leaves.setColorAt(j, C(pick([0xa51708, 0xd1290a, 0x9b1a0d, 0xe34f16, 0xe3330f, 0xff852a])))
  })
  return leaves
}
export function pine(parent, x, y, z, s) {
  let g = group(parent, x, y, z)
  g.scale.setScalar(s)
  const wood = 0x302324
  let last = [0, -0.73, 0],
    lean = rand(-0.46, 0.46)
  for (let i = 0; i < 7; i++) {
    let to = [lean * i * 0.5 + 0.135 * sin(i), i * 0.531, 0.093 * cos(i)]
    beam(g, wood, last, to, 0.147 - i * 0.019, 0.129 - i * 0.019, 6)
    if (i > 1) {
      let sign = i % 2 ? 1 : -1,
        end = [to[0] + sign * rand(0.53, 1.34), to[1] + 0.326, rand(-0.49, 0.49)]
      beam(g, wood, to, end, 0.052, 0.012, 5)
      for (let k = 0; k < 8; k++)
        orb(
          g,
          pick([0x152525, 0x243d39, 0x29403a, 0x34463b]),
          end[0] + rand(-0.58, 0.66),
          end[1] + rand(-0.064, 0.18),
          end[2] + rand(-0.43, 0.43),
          rand(0.326, 0.679),
          rand(0.124, 0.248),
          0.436,
        )
    }
    last = to
  }
}
