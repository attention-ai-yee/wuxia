import * as T from 'three'
export const { sin, cos, PI, pow, sqrt, abs, min, max } = Math,
  TAU = PI * 2
export const clamp = (n, a = 0, b = 1) => min(b, max(a, n)),
  lerp = (a, b, k) => a + (b - a) * k
export const V = (...v) => new T.Vector3(...v),
  C = (c) => new T.Color(c)
let seed = 20261215
export function rand(a = 0, b = 1) {
  seed = (seed * 16807) % 2147483647
  return lerp(a, b, seed / 2147483647)
}
export const pick = (a) => a[Math.floor(rand(0, a.length))]
export function put(p, o, x = 0, y = 0, z = 0) {
  o.position.set(x, y, z)
  p.add(o)
  return o
}
export const group = (p, ...v) => put(p, new T.Group(), ...v)
const materials = new Map(),
  geos = new Map()
export function mat(c, flat = false) {
  if (c.isMaterial) return c
  const key = c + ':' + flat
  if (!materials.has(key))
    materials.set(
      key,
      new (flat ? T.MeshBasicMaterial : T.MeshStandardMaterial)({
        color: c,
        side: T.DoubleSide,
        ...(flat ? {} : { roughness: 0.82, flatShading: true }),
      }),
    )
  return materials.get(key)
}
export const basic = (c) => mat(c, true)
export function mesh(p, g, c, x, y, z) {
  return put(p, new T.Mesh(g, mat(c)), x, y, z)
}
function primitive(k, f) {
  if (!geos.has(k)) geos.set(k, f())
  return geos.get(k)
}
export function box(p, c, x, y, z, w, h, d) {
  let o = mesh(
    p,
    primitive('cube', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  return o
}
export function orb(p, c, x, y, z, w, h = w, d = w, n = 0) {
  let o = mesh(
    p,
    primitive('ico' + n, () => new T.IcosahedronGeometry(1, n)),
    c,
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  return o
}
export function tube(p, c, x, y, z, r, b, h, n = 10) {
  let o = mesh(
    p,
    primitive('tube' + r / b + ':' + n, () => new T.CylinderGeometry(r / b, 1, 1, n)),
    c,
    x,
    y,
    z,
  )
  o.scale.set(b, h, b)
  return o
}
export function beam(p, c, a, b, r, s = r, n = 7) {
  const v = V(...b).sub(V(...a)),
    o = tube(p, c, ...V(...a).lerp(V(...b), 0.5), s, r, v.length(), n)
  o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
  return o
}
export function surface(p, c, cols, rows, fn) {
  let g = new T.BufferGeometry(),
    vs = [],
    ix = [],
    uv = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      let k = vs.length / 3
      vs.push(...fn(i / cols, j / rows, i, j))
      uv.push(i / cols, j / rows)
      if (j && i) ix.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
    }
  g.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  return mesh(p, g, c)
}
// Bake static scenery into a pair of vertex-coloured meshes.
export function bake(root, shadow = false) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    v = V(),
    m = new T.Matrix4()
  for (let basic of [false, true]) {
    const ps = [],
      cs = [],
      ix = []
    root.traverse((o) => {
      if (!o.isMesh || !!o.material.isMeshBasicMaterial !== basic || o.material.vertexColors) return
      const g = o.geometry,
        attr = g.attributes.position,
        col = o.material.color,
        off = ps.length / 3
      m.multiplyMatrices(inv, o.matrixWorld)
      for (let i = 0; i < attr.count; i++) {
        v.fromBufferAttribute(attr, i).applyMatrix4(m)
        ps.push(v.x, v.y, v.z)
        cs.push(col.r, col.g, col.b)
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) ix.push(off + g.index.array[i])
      else for (let i = 0; i < attr.count; i++) ix.push(off + i)
    })
    if (!ps.length) continue
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(ps, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(cs, 3))
    g.setIndex(ix)
    if (!basic) g.computeVertexNormals()
    const o = mesh(
      root,
      g,
      new (basic ? T.MeshBasicMaterial : T.MeshStandardMaterial)({
        side: T.DoubleSide,
        vertexColors: true,
        ...(basic ? {} : { flatShading: true }),
      }),
    )
    o.castShadow = shadow && !basic
    o.receiveShadow = !basic
  }
  for (let child of [...root.children]) if (!child.material?.vertexColors) root.remove(child)
  return root
}
export function texture(size, draw) {
  let canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d'), size)
  let t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export const soft = texture(128, (x, n) => {
  let g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [p, a] of [
    [0, 1],
    [0.22, 0.62],
    [0.6, 0.16],
    [1, 0],
  ])
    g.addColorStop(p, 'rgba(255,255,255,' + a + ')')
  x.fillStyle = g
  x.fillRect(0, 0, n, n)
})
export function glow(p, c, x, y, z, w, h = w, opacity = 0.7) {
  let o = put(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color: c,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity,
        transparent: true,
      }),
    ),
    x,
    y,
    z,
  )
  o.scale.set(w, h, 1)
  return o
}

export function setSeed(n) {
  seed = n
}
