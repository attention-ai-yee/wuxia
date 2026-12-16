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
  group,
  mesh,
  box,
  beam,
  tube,
  orb,
  mat,
  basic,
  bake,
  soft,
  surface,
  texture,
} from './art.js'
const ink = 0x12141c,
  brass = 0xdca753,
  gold = 0xffda83,
  leather = 0x422426,
  skin = 0xe4a779
const palettes = [
  [0x152539, 0x263d51, 0x0b1825, 0xca1d19, brass],
  [0x49202a, 0x86272b, 0x221620, 0xef7835, 0xc4956a],
  [0x27334b, 0x445773, 0x151925, 0x65918a, 0xbed6e0],
  [0xe6d7bb, 0xfff2d9, 0x273043, 0x8a0f21, brass],
]
function part(p, name, ...v) {
  let g = group(p, ...v)
  g.name = name
  return g
}
function cord(p, c, points, r, s = r, n = 6) {
  const curve = new T.CatmullRomCurve3(points.map((a) => V(...a)))
  const count = points.length * 4
  let geo = new T.TubeGeometry(curve, count, r, n, false)
  if (s !== r) {
    let v = geo.attributes.position
    for (let i = 0; i <= count; i++) {
      let m = curve.getPointAt(i / count)
      for (let j = 0; j <= n; j++) {
        let k = (n + 1) * i + j
        let a = V()
          .fromBufferAttribute(v, k)
          .sub(m)
          .multiplyScalar(lerp(1, s / r, i / count))
          .add(m)
        v.setXYZ(k, ...a)
      }
    }
    geo.computeVertexNormals()
  }
  return mesh(p, geo, c)
}
// Each row gives height, half width, depth, centre offset and pleat amplitude.
function cut(p, c, rows, folds = 8, n = 64) {
  return surface(p, c, n, rows.length - 1, (u, v, i, j) => {
    const [y, w, d, z = 0, a = 0] = rows[j],
      t = u * TAU,
      f = 1 + a * (sin(folds * t + y * 2) + 0.36 * cos((folds + 3) * t - y * 3))
    return [sin(t) * w * f, y, z + cos(t) * d * f]
  })
}
function seal(p, c, x, y, z, r) {
  let g = group(p, x, y, z)
  for (let k = 0; k < 8; k++) {
    let a = (k * PI) / 4
    let q = orb(g, c, r * 0.61 * sin(a), r * 0.61 * cos(a), 0, r * 0.13, r * 0.47, 0.004, 0)
    q.rotation.z = -a
  }
  orb(g, brass, 0, 0, 0, r * 0.22, r * 0.22, 0.009, 1)
}
function makeHat(p) {
  let g = part(p, 'Bamboo rain hat', 0, 0.127, 0)
  g.rotation.x = -0.073
  cut(
    g,
    0x996238,
    [
      [0, 0.424, 0.424],
      [0.015, 0.422, 0.422],
      [0.114, 0.196, 0.196],
      [0.156, 0.09, 0.09],
      [0.166, 0.001, 0.001],
    ],
    8,
    112,
  )
  for (let i = 0; i < 112; i++) {
    const a = (i * TAU) / 112
    beam(
      g,
      [0x5a3425, 0xaa6f38, 0x82512e, 0xe1a858][i % 4],
      [0.027 * sin(a), 0.165, 0.027 * cos(a)],
      [0.42 * sin(a), 0.009, 0.42 * cos(a)],
      0.001,
      0.005,
      4,
    )
  }
  for (let i = 1; i < 28; i++) {
    let r = 0.015 * i
    mesh(
      g,
      new T.TorusGeometry(r, i > 25 ? 0.006 : 0.00155, 4, 96),
      i > 25 ? leather : i % 3 ? 0x693a21 : 0xf2ad58,
      0,
      r < 0.09 ? 0.172 - r * 0.1 : 0.209 - r * 0.448,
      0,
    ).rotation.x = PI / 2
  }
  tube(g, leather, 0, 0.16, 0, 0.055, 0.096, 0.026, 36)
  tube(g, brass, 0, 0.176, 0, 0.032, 0.056, 0.008, 32)
  for (let s of [-1, 1])
    cord(
      g,
      leather,
      [
        [s * 0.185, 0.09, 0],
        [s * 0.112, -0.084, -0.045],
        [s * 0.047, -0.195, -0.088],
        [0, -0.205, -0.088],
      ],
      0.004,
    )
  bake(g)
  return g
}
function headDetails(head, id, trim) {
  let g = part(head, 'Face and hair')
  cut(
    g,
    skin,
    [
      [-0.025, 0.018, 0.035, -0.069],
      [-0.012, 0.054, 0.071, -0.052],
      [0.024, 0.087, 0.108, -0.019],
      [0.084, 0.103, 0.119, -0.009],
      [0.14, 0.101, 0.115],
      [0.195, 0.078, 0.084],
      [0.22, 0.003, 0.004],
    ],
    4,
    36,
  )
  orb(g, ink, 0, 0.144, 0.023, 0.119, 0.118, 0.136, 3)
  const knot = part(head, 'Topknot')
  orb(knot, ink, 0, 0.236, 0.073, 0.071, 0.079, 0.073, 3)
  for (let i = 0; i < 9; i++) {
    let t = (i * TAU) / 9
    cord(
      knot,
      0x28262c,
      [
        [0.052 * sin(t), 0.224, 0.073 + 0.052 * cos(t)],
        [0.071 * sin(t), 0.251, 0.073 + 0.071 * cos(t)],
        [0.04 * sin(t), 0.301, 0.073 + 0.043 * cos(t)],
        [0, 0.315, 0.073],
      ],
      0.003,
      0.001,
    )
  }
  tube(knot, trim, 0, 0.242, 0.073, 0.075, 0.075, 0.017, 32)
  beam(knot, trim, [-0.145, 0.269, 0.073], [0.14, 0.245, 0.073], 0.006, 0.003)
  orb(knot, 0x329886, -0.146, 0.269, 0.073, 0.012, 0.012, 0.012, 2)
  bake(knot)
  knot.visible = id !== 0 && id !== 2
  cut(
    g,
    0xe0a57e,
    [
      [0.043, 0.004, 0.005, -0.128],
      [0.05, 0.013, 0.011, -0.134],
      [0.058, 0.011, 0.014, -0.133],
      [0.089, 0.009, 0.005, -0.126],
      [0.107, 0.011, 0.003, -0.123],
    ],
    0,
    18,
  )
  cord(
    g,
    0x9d5145,
    [
      [-0.024, 0.025, -0.123],
      [-0.009, 0.026, -0.128],
      [0, 0.025, -0.129],
      [0.009, 0.026, -0.128],
      [0.024, 0.025, -0.123],
    ],
    0.0012,
    0.0015,
  )
  orb(g, 0xcc8068, 0, 0.022, -0.125, 0.019, 0.0035, 0.004, 2)
  for (let s of [-1, 1]) {
    orb(g, skin, s * 0.1, 0.065, 0.008, 0.02, 0.035, 0.016, 2)
    orb(g, 0xb27556, s * 0.107, 0.065, -0.004, 0.011, 0.021, 0.013, 2)
    let eye = group(g, s * 0.043, 0.08, -0.119)
    eye.rotation.y = -s * 0.48
    eye.rotation.z = s * 0.102
    orb(eye, 0xffedd6, 0, 0, 0, 0.023, 0.0076, 0.005, 3)
    orb(eye, 0x49291c, -s * 0.001, 0, -0.004, 0.0086, 0.0076, 0.0025, 2)
    orb(eye, ink, -s * 0.001, 0.001, -0.006, 0.0051, 0.0057, 0.0014, 2)
    orb(eye, 0xffffff, -0.003, 0.003, -0.0074, 0.00166, 0.00166, 0.0007, 1)
    cord(
      eye,
      ink,
      [
        [-s * 0.023, -0.001, 0],
        [-s * 0.009, 0.006, -0.005],
        [s * 0.008, 0.007, -0.005],
        [s * 0.023, 0.004, -0.001],
        [s * 0.031, 0.007, 0.002],
      ],
      0.002,
      0.0006,
    )
    cord(
      eye,
      0x754838,
      [
        [-s * 0.011, -0.006, -0.003],
        [s * 0.005, -0.008, -0.004],
        [s * 0.021, -0.001, 0],
      ],
      0.0007,
      0.0011,
    )
    cord(
      g,
      ink,
      [
        [s * 0.016, 0.094, -0.128],
        [s * 0.037, 0.1, -0.119],
        [s * 0.061, 0.106, -0.106],
        [s * 0.086, 0.107, -0.078],
      ],
      0.0048,
      0.0008,
    )
    for (let j = 0; j < 13; j++) {
      let x = j * 0.006
      cord(
        g,
        j % 3 === 0 ? 0x343039 : 0x1a1922,
        [
          [s * x, 0.229, 0.098],
          [s * (x + 0.03), 0.218, 0.037],
          [s * (x + 0.034), 0.197, -0.048],
          [s * (x + 0.023), 0.172 - j * 0.004, -0.106 + j * 0.002],
        ],
        0.005,
        0.0008,
      )
    }
    cord(
      g,
      ink,
      [
        [s * 0.018, 0.18, -0.097],
        [s * 0.082, 0.125, -0.085],
        [s * 0.099, 0.037, -0.067],
        [s * 0.119, -0.078, -0.053],
      ],
      0.017,
      0.001,
    )
    for (let j = 0; j < 12; j++) {
      let x = s * (0.007 + j * 0.008)
      cord(
        g,
        j % 2 ? ink : 0x22202a,
        [
          [x * 0.44, 0.215, 0.06],
          [x, 0.102, 0.147 - j * 0.005],
          [x * 0.95, -0.012, 0.147 - j * 0.0055],
          [x * 1.4, -0.24 + 0.063 * sin(j), 0.219],
        ],
        0.019,
        0.001,
      )
    }
    if (s === 1 && id && id !== 3)
      cut(g, 0x171620, [
        [-0.035, 0.065, 0.099, -0.026],
        [0.057, 0.111, 0.146, 0, 0.02],
      ])
  }
  bake(g)
  if (!id || id === 2) makeHat(head)
  if (id === 3)
    for (let s of [-1, 1])
      cord(
        head,
        gold,
        [
          [s * 0.06, 0.23, 0.085],
          [s * 0.093, 0.3, 0.114],
          [s * 0.12, 0.396, 0.16],
        ],
        0.018,
        0.002,
      )
}
function makeSword(hand, trim, accent, id) {
  const g = part(hand, 'Jian')
  // The longitudinal facets create a bright central ridge.
  for (let s of [-1, 1]) {
    surface(g, s > 0 ? 0xe1fbff : 0x97bdcf, 2, 4, (u, v, i, j) => {
      let w = [0.036, 0.035, 0.029, 0.022, 0][j]
      return [(u * 2 - 1) * w, s * (i === 1 ? w * 0.42 : 0.001), -[0.135, 0.22, 0.93, 1.085, 1.23][j]]
    })
    beam(g, 0xfbffff, [s * 0.034, 0, -0.22], [s * 0.021, 0, -1.087], 0.0018, 0.001)
    cord(
      g,
      trim,
      [
        [0, 0, -0.133],
        [s * 0.07, 0, -0.119],
        [s * 0.115, 0, -0.153],
      ],
      0.021,
      0.006,
    )
    orb(g, trim, s * 0.105, 0, -0.144, 0.013)
  }
  beam(g, leather, [0, 0, 0.165], [0, 0, -0.14], 0.019, 0.021, 16)
  for (let i = 0; i <= 13; i++)
    beam(g, i % 2 ? 0x926034 : trim, [0, 0, 0.147 - i * 0.02], [0, 0, 0.143 - i * 0.02], 0.021, 0.022, 14)
  orb(g, trim, 0, 0, 0.174, 0.032, 0.029, 0.033, 1)
  orb(g, trim, 0, 0, -0.15, 0.048, 0.036, 0.072, 1)
  orb(g, 0x116961, 0, 0.032, -0.154, 0.015, 0.01, 0.023, 1)
  cord(
    g,
    accent,
    [
      [0, 0, 0.185],
      [0, -0.054, 0.213],
      [0.016, -0.106, 0.244],
    ],
    0.005,
  )
  orb(g, trim, 0.016, -0.105, 0.244, 0.013)
  beam(g, accent, [0.016, -0.11, 0.244], [0.032, -0.255, 0.29], 0.01, 0.024)
  bake(g)
  if (id === 3) g.scale.setScalar(1.16)
  return g
}
function streamer(p, name, c, x, y, z, len, w, bias, lift) {
  let g = part(p, name, x, y, z)
  let o = surface(g, c, 4, 26, () => [0, 0, 0])
  o.frustumCulled = false
  o.castShadow = true
  const pos = o.geometry.attributes.position
  return (t, run) => {
    for (let j = 0; j <= 26; j++)
      for (let i = 0; i <= 4; i++) {
        let u = i / 4 - 0.5,
          v = j / 26,
          r = len * v,
          flap = sin(7 * v - t * 4 + bias)
        pos.setXYZ(
          j * 5 + i,
          r * (bias + 0.22 * flap) + u * w * (1 - 0.3 * v),
          -r * (lift - 0.36 * run) +
            0.089 * v * sin(v * 10 - t * 5) +
            u * w * 0.6 * cos(6 * v + t) -
            0.05 * v ** 8 * cos(i * 1.57),
          r * (0.59 + 0.22 * sin(t * 2 + v * 3) + 0.45 * run) + u * 0.04,
        )
      }
    pos.needsUpdate = true
    o.geometry.computeVertexNormals()
  }
}
export function createActor(parent, id = 0, palette = null, role = '') {
  const [cloth, light, dark, red, trim] = palette || palettes[id],
    root = part(parent, ['Wanderer', 'Red guard', 'Grey sentinel', 'Lord of snow'][id])
  const hips = part(root, 'Pelvis', 0, 0.9, 0),
    body = part(hips, 'Spine'),
    head = part(body, 'Head', 0, 0.64, 0)
  headDetails(head, id, trim)
  let tunic = part(body, 'Cross collar coat')
  cut(tunic, cloth, [
    [-0.082, 0.2, 0.144, 0, 0.03],
    [0.04, 0.167, 0.122],
    [0.13, 0.163, 0.129, 0, 0.05],
    [0.32, 0.225, 0.152, 0, 0.035],
    [0.46, 0.255, 0.139, 0, 0.03],
    [0.503, 0.225, 0.116],
    [0.554, 0.109, 0.099],
  ])
  tube(tunic, skin, 0, 0.58, 0, 0.073, 0.076, 0.143, 24)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      cord(
        tunic,
        [dark, light, trim][j],
        [
          [s * 0.094, 0.548, -0.05],
          [s * (0.114 - j * 0.008), 0.485, -0.124],
          [-s * 0.022, 0.321 + s * 0.043, -0.15],
          [-s * 0.145, 0.182 + s * 0.043, -0.083],
        ],
        j === 2 ? 0.004 : 0.019,
      )
    for (let j = 0; j < 4; j++)
      cord(
        tunic,
        j % 2 ? light : dark,
        [
          [s * 0.165, 0.121 + j * 0.032, 0],
          [s * 0.128, 0.152 + j * 0.031, 0.093],
          [s * 0.026, 0.197 + j * 0.026, 0.136],
        ],
        0.008,
        0.001,
      )
  }
  cut(tunic, red, [
    [0.012, 0.198, 0.146, 0, 0.04],
    [0.082, 0.192, 0.148, 0, 0.03],
    [0.143, 0.18, 0.146, 0, 0.023],
  ])
  cut(tunic, leather, [
    [0.033, 0.201, 0.154],
    [0.112, 0.19, 0.153],
  ])
  for (let j = 0; j < 16; j++) {
    let a = (j * PI) / 8
    let plaque = box(
      tunic,
      j % 4 ? 0x885639 : trim,
      0.199 * sin(a),
      0.076,
      0.155 * cos(a),
      0.049,
      0.053,
      0.012,
    )
    plaque.rotation.y = a
    orb(tunic, trim, 0.207 * sin(a), 0.076, 0.164 * cos(a), 0.008)
  }
  seal(tunic, gold, 0, 0.075, 0.17, 0.047)
  // A jade bi and braided pendant sit over the outer robe.
  const pendant = part(tunic, 'Jade pendant', -0.15, 0.083, -0.121)
  pendant.rotation.y = 0.59
  pendant.rotation.x = 0.422
  for (let s of [-1, 1]) {
    cord(
      pendant,
      trim,
      [
        [s * 0.019, 0, 0],
        [s * 0.009, -0.047, -0.014],
        [s * 0.021, -0.089, -0.017],
        [0, -0.124, -0.025],
      ],
      0.003,
      0.002,
    )
    cord(
      pendant,
      red,
      [
        [0, -0.007, 0],
        [s * 0.034, -0.043, -0.016],
        [0, -0.069, -0.023],
        [s * 0.011, -0.1, -0.032],
      ],
      0.004,
      0.002,
    )
  }
  mesh(pendant, new T.TorusGeometry(0.035, 0.011, 10, 36), 0x3e9681, 0, -0.15, -0.039)
  seal(pendant, trim, 0, -0.15, -0.046, 0.019)
  orb(pendant, gold, 0, -0.206, -0.041, 0.013, 0.017, 0.013, 2)
  for (let j = 0; j < 9; j++)
    cord(
      pendant,
      j % 3 ? red : 0x832621,
      [
        [0, -0.22, -0.039],
        [0.009 * sin(j), -0.258, -0.045],
        [0.018 * cos(j), -0.346 + 0.018 * sin(j), -0.057],
      ],
      0.004,
      0.002,
    )
  for (let j = 0; j < 2; j++)
    cut(
      tunic,
      trim,
      [
        [0.03 + 0.08 * j, 0.204, 0.158],
        [0.035 + 0.08 * j, 0.205, 0.158],
      ],
      0,
      48,
    )
  for (let i = 0; i < 5; i++)
    orb(
      tunic,
      i % 2 ? red : 0x991513,
      0,
      0.522 + i * 0.017,
      0,
      0.17 - i * 0.011,
      0.049,
      0.163 - i * 0.005,
      2,
    ).rotation.z = 0.09 * sin(i)
  orb(tunic, red, 0.085, 0.533, 0.151, 0.068, 0.047, 0.05, 1)
  bake(tunic)
  const skirt = part(hips, 'Pleated robe')
  for (let j = 0; j < 10; j++) {
    let a = (j * TAU) / 10
    let f = (u, v) => {
      let angle = a + (u - 0.5) * (0.71 + 0.07 * v) + 0.13 * v * v
      let h = (0.71 + 0.075 * cos(a) + 0.04 * sin(a * 3) + 0.036 * sin(PI * u)) * v
      let r = 0.217 + 0.158 * v + 0.069 * v * v + (0.015 + 0.012 * v) * cos(12 * u + j) * v
      return [r * sin(angle), 0.026 - h, (r * 0.87 + 0.072 * v) * cos(angle) + v * v * 0.062]
    }
    surface(skirt, j % 2 ? cloth : light, 14, 12, f)
    for (let edge of [0.012, 0.952, 0.987])
      surface(skirt, edge === 0.952 ? trim : dark, 14, 1, (u, v) => {
        let v3 = f(u, edge + v * 0.01)
        v3[0] *= 1.008
        v3[2] *= 1.008
        return v3
      })
  }
  bake(skirt)
  const hem = skirt.children[0].geometry.attributes.position,
    rest = hem.array.slice()
  let cape = part(body, 'Embroidered mantle', 0, 0.491, 0.097)
  const drape = (u, v) => {
    let a = (u - 0.5) * 2.45
    return [
      (0.282 + 0.122 * v) * sin(a) + 0.09 * v * v,
      -v * (0.68 + 0.25 * cos(a) + 0.06 * sin(13 * u)) + 0.015 * cos(a),
      (0.1 + 0.29 * v + 0.12 * v * v) * cos(a) + 0.024 * sin(u * 47 + v * 3) * (0.4 + v) + 0.045 * v,
    ]
  }
  surface(cape, dark, 64, 22, drape)
  for (let edge of [0.88, 0.91, 0.98])
    surface(cape, edge === 0.91 ? trim : light, 64, 1, (u, v) => {
      let a = drape(u, edge + v * 0.012)
      a[2] += 0.004
      return a
    })
  for (let s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      let pts = []
      for (let j = 0; j < 11; j++) {
        let a = drape(
          0.5 + s * (0.02 + j * 0.015 + i * 0.019),
          0.28 + i * 0.032 - 0.11 * sin(j * 0.26) - 0.007 * j,
        )
        a[2] += 0.005
        pts.push(a)
      }
      cord(cape, i % 3 === 0 ? trim : light, pts, 0.003, 0.001)
    }
  seal(cape, trim, 0, -0.232, 0.203, 0.044)
  bake(cape)
  let limbs = [],
    sword
  for (let s of [-1, 1]) {
    let side = s > 0 ? 'R' : 'L',
      thigh = part(hips, 'Thigh.' + side, s * 0.093, -0.014, 0),
      shin = part(thigh, 'Calf.' + side, 0, -0.405, 0)
    let boot = part(shin, 'Boot.' + side)
    cut(
      boot,
      dark,
      [
        [-0.414, 0.063, 0.104, -0.021],
        [-0.323, 0.062, 0.069],
        [-0.169, 0.093, 0.088],
        [-0.06, 0.096, 0.096],
        [0.045, 0.073, 0.08],
      ],
      6,
      28,
    )
    for (let j = 0; j < 5; j++)
      tube(
        boot,
        j ? leather : trim,
        0,
        -0.12 - j * 0.042,
        0,
        0.098 - j * 0.005,
        0.095 - j * 0.005,
        0.018,
        24,
      ).rotation.z = 0.074 * sin(j)
    orb(boot, ink, 0, -0.414, -0.057, 0.082, 0.071, 0.154, 2)
    orb(boot, leather, 0, -0.457, -0.062, 0.084, 0.027, 0.158, 2)
    bake(boot)
    let pant = part(thigh, 'Trousers.' + side)
    cut(
      pant,
      dark,
      [
        [-0.44, 0.077, 0.086],
        [-0.347, 0.102, 0.108, 0, 0.04],
        [-0.217, 0.095, 0.107, 0, 0.08],
        [0.015, 0.088, 0.103],
      ],
      7,
      36,
    )
    bake(pant)
    const upper = part(body, 'Shoulder.' + side, s * 0.233, 0.442, 0),
      lower = part(upper, 'Elbow.' + side, 0, -0.309, 0),
      hand = part(lower, 'Wrist.' + side, 0, -0.325, 0)
    let sleeve = part(upper, 'Sleeve.' + side)
    cut(sleeve, cloth, [
      [-0.375, 0.104, 0.126, 0, 0.058],
      [-0.271, 0.089, 0.11, 0, 0.081],
      [-0.19, 0.095, 0.112, 0, 0.052],
      [0, 0.104, 0.114],
      [0.051, 0.086, 0.086],
      [0.08, 0.001, 0.001],
    ])
    if (!palette)
      for (let i = 0; i < 3; i++) {
        let a = group(sleeve, s * i * 0.009, 0.014 - i * 0.042, 0)
        a.rotation.z = 0.17 * s
        cut(
          a,
          i === 0 ? dark : light,
          [
            [-0.06, 0.134, 0.147],
            [-0.006, 0.118, 0.133],
            [0.036, 0.079, 0.103],
            [0.062, 0.012, 0.013],
          ],
          0,
          36,
        )
        cut(
          a,
          trim,
          [
            [-0.062, 0.135, 0.148],
            [-0.054, 0.134, 0.147],
          ],
          0,
          36,
        )
        for (let j = 0; j < 7; j++)
          orb(a, trim, s * 0.133 * sin(j * 0.52), -0.043, 0.145 * cos(j * 0.52), 0.006)
      }
    bake(sleeve)
    let cuff = part(lower, 'Bracer.' + side)
    cut(cuff, leather, [
      [-0.29, 0.054, 0.053],
      [-0.165, 0.066, 0.073],
      [-0.074, 0.078, 0.088],
      [0.04, 0.074, 0.082],
    ])
    for (let i = 0; i < 7; i++)
      tube(
        cuff,
        i % 3 ? dark : trim,
        0,
        -0.08 - i * 0.033,
        0,
        0.085 - i * 0.0046,
        0.084 - i * 0.0046,
        0.016,
        24,
      ).rotation.z = 0.07 * sin(i)
    for (let i = 0; i < 4; i++) orb(cuff, trim, s * (0.084 - 0.006 * i), -0.106 - i * 0.046, 0, 0.007)
    if (palette) {
      cuff.clear()
      cut(cuff, cloth, [
        [-0.316, 0.117, 0.133, 0, 0.064],
        [-0.269, 0.122, 0.131, 0, 0.066],
        [-0.18, 0.101, 0.112, 0, 0.038],
        [0.051, 0.091, 0.098],
      ])
      cut(
        cuff,
        trim,
        [
          [-0.303, 0.123, 0.142],
          [-0.285, 0.127, 0.141],
        ],
        0,
        28,
      )
    }
    bake(cuff)
    let fist = part(hand, 'Glove.' + side)
    orb(fist, palette ? skin : dark, 0, 0, 0, 0.055, 0.067, 0.056, 2)
    for (let j = 0; j < 4; j++)
      orb(fist, palette ? skin : leather, -s * 0.024, -0.024, -0.037 + 0.025 * j, 0.032, 0.039, 0.016, 1)
    orb(fist, palette ? skin : leather, -s * 0.042, 0.004, -0.046, 0.022, 0.034, 0.022, 1)
    bake(fist)
    if (s === 1 && !palette) sword = makeSword(hand, trim, red, id)
    limbs.push({ thigh, shin, upper, lower, hand, s })
  }
  const stream = [
    streamer(body, 'Silk scarf', red, 0.075, 0.539, 0.18, 1.19, 0.111, 0.82, 0.218),
    streamer(body, 'Split tail', red, 0.075, 0.54, 0.18, 0.91, 0.072, 0.66, 0.33),
    streamer(hips, 'Sash', red, 0.17, 0.065, 0.09, 0.75, 0.056, 0.36, 0.72),
  ]
  if (palette) {
    cape.visible = false
    for (let name of ['Silk scarf', 'Split tail']) root.getObjectByName(name).visible = false
    const accessories = part(body, 'Travel clothes')
    if (['doctor', 'brewer', 'angler'].includes(role)) {
      for (let i = 0; i < 8; i++) {
        let x = (i - 3.5) * 0.022
        cord(
          accessories,
          i % 2 ? ink : 0x2a2128,
          [
            [x, 0.76, 0.12],
            [x, 0.51, 0.14],
            [x * 0.86, 0.35, 0.18],
            [x * 0.66, 0.154 + 0.048 * sin(i), 0.216],
          ],
          0.019,
          0.002,
        )
      }
      for (let i = 0; i < 6; i++)
        orb(
          accessories,
          i % 2 ? red : 0xfbd48f,
          0.079 + 0.024 * cos((i * PI) / 3),
          0.877 + 0.024 * sin((i * PI) / 3),
          0.074,
          0.015,
          0.018,
          0.018,
          1,
        )
    }
    if (['shop', 'hermit', 'walker'].includes(role)) {
      for (let s of [-1, 1])
        cord(
          accessories,
          leather,
          [
            [s * 0.15, 0.07, 0.126],
            [s * 0.19, 0.48, 0.135],
            [s * 0.174, 0.52, 0.009],
            [s * 0.15, 0.38, -0.13],
            [s * 0.11, 0.124, -0.131],
          ],
          0.018,
        )
      for (let j = 0; j < 10; j++)
        tube(
          accessories,
          j % 2 ? 0xa77a46 : 0x805329,
          0,
          0.108 + j * 0.037,
          0.255,
          0.174 + j * 0.006,
          0.173 + j * 0.006,
          0.04,
          24,
        )
      for (let j = 0; j < 6; j++)
        beam(
          accessories,
          0x56734a,
          [0, 0.39, 0.24],
          [0.27 * sin(j * 1.5), 0.56 + 0.09 * sin(j), 0.256 + 0.154 * cos(j)],
          0.033,
          0.012,
        )
    }
    if (role === 'monk') {
      for (let j = 0; j < 25; j++)
        orb(
          accessories,
          0x532e20,
          0.12 * cos((j * TAU) / 25),
          0.442 + 0.094 * sin((j * TAU) / 25),
          -0.145,
          0.018,
          0.018,
          0.018,
          2,
        )
    }
    if (role === 'scribe') {
      orb(accessories, ink, 0, 0.849, 0.02, 0.129, 0.109, 0.159, 2)
      tube(accessories, 0x40517a, 0, 0.879, 0.02, 0.143, 0.132, 0.036, 24)
    }
    bake(accessories)
  }
  const shade = mesh(
    root,
    new T.PlaneGeometry(1.78, 1.43),
    new T.MeshBasicMaterial({
      color: 0x160f19,
      map: soft,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    }),
    0,
    0.02,
    0,
  )
  shade.rotation.x = -PI / 2
  root.traverse((o) => {
    if (o.isMesh && o !== shade) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  function pose(t, run = 0, action = '', k = 0, combo = 0) {
    const stealth = action === 'stealth',
      glide = action === 'glide'
    if (stealth) run *= 0.48
    if (glide) run = 0.23
    const step = t * (stealth ? 7.6 : 12.8),
      b = sin(t * 2.6),
      swing = action === 'attack' || action === 'ult',
      wind = action === 'wind',
      guard = action === 'guard',
      roll = action === 'dash',
      hit = action === 'hit',
      leap = action === 'jump'
    let f = clamp((k - 0.13) / 0.48),
      ease = f * f * (3 - 2 * f),
      amp = swing ? sin(PI * powK(k)) : 0,
      sign = combo === 1 ? -1 : 1
    let twist = swing ? (1.23 - ease * 2.68) * sign * amp : wind ? 1.04 * k : guard ? -0.52 : 0
    hips.position.y =
      0.906 +
      0.005 * b +
      0.036 * run * abs(cos(step)) -
      (stealth ? 0.158 : roll ? 0.24 : hit ? 0.127 : guard ? 0.077 : amp * 0.094)
    hips.rotation.y = twist * 0.42
    body.rotation.set(
      -0.045 - 0.29 * run - (roll ? 0.68 : stealth ? 0.48 : glide ? 0.24 : 0) + (hit ? 0.45 : 0) - amp * 0.19,
      twist * 0.58 + 0.069 * run * sin(step) - 0.11,
      -0.046 * run * cos(step),
    )
    head.rotation.set(0.025 * b + 0.16 * run, -0.12 - 0.53 * twist, 0.025)
    skirt.rotation.x = -0.026 - 0.087 * run
    skirt.rotation.z = 0.016 * sin(t * 3) + 0.061 * run * cos(step)
    // Deform the cloth toward the leading knee without separating the trim.
    for (let i = 0; i < hem.count; i++) {
      const x = rest[3 * i],
        y = rest[3 * i + 1],
        z = rest[3 * i + 2],
        drop = clamp(-y * 2.47),
        side = clamp(x * 6, -1, 1)
      const stride = clamp(sin(step) * run * side + 0.22 * side, 0, 1)
      const front = clamp(-z * 5),
        back = clamp(z * 5)
      hem.setXYZ(
        i,
        x * (1 + drop * (amp * 0.21 + run * 0.12)),
        y + front * drop * stride * 0.091,
        z + drop * (back * (run * 0.34 + 0.051) - front * (stride * 0.35 + 0.058 + amp * 0.067)),
      )
    }
    hem.needsUpdate = true
    cape.rotation.x = -0.088 - 0.055 * sin(t * 2.5) - 0.49 * run
    cape.rotation.z = -0.077 + 0.042 * sin(t * 3.1) + 0.17 * twist
    for (let { thigh, shin, upper, lower, hand, s } of limbs) {
      let st = sin(step) * s
      thigh.rotation.set(
        0.117 +
          0.154 * s +
          run * st * 0.69 +
          (leap && s === 1 ? 0.86 : stealth ? 0.51 : 0) +
          (roll ? 0.39 : 0),
        -0.14 * s,
        s * (0.145 + 0.16 * amp),
      )
      shin.rotation.x =
        -0.19 -
        run * clamp(cos(step) * s) * 0.93 -
        (leap ? 0.73 : stealth ? 1.08 : glide ? 0.39 : roll ? 0.56 : 0)
      upper.rotation.set(-0.08 - 0.41 * run * st - 0.17 * s, 0.02, s * 0.194)
      lower.rotation.set(0.35 + 0.31 * run, 0, 0)
      hand.rotation.set(-0.57 - 0.23 * run, 0, -0.31 * s)
      if (s === 1) {
        let a = wind ? k : amp
        upper.rotation.x = lerp(upper.rotation.x, 1.18, a)
        upper.rotation.z = lerp(upper.rotation.z, 0.72, a)
        lower.rotation.x = lerp(lower.rotation.x, 0.51, a)
        hand.rotation.x = lerp(hand.rotation.x, -1.44, a)
        hand.rotation.order = 'ZXY'
        hand.rotation.z = -0.82 + amp * 0.95
        hand.rotation.y = -1.84 + (swing ? (1.16 - 2 * ease) * sign + 1.84 : 2.45) * a
        if (guard) {
          upper.rotation.set(0.69, 0, 0.28)
          lower.rotation.x = 1.48
          hand.rotation.set(-1.36, 1.09, 0)
        }
      } else {
        upper.rotation.x -= amp * 0.83
        upper.rotation.z -= amp * 0.74
        if (guard) {
          upper.rotation.x = 0.42
          lower.rotation.x = 1.55
        }
      }
      if (glide) {
        upper.rotation.set(-0.47, 0, s * 1.29)
        lower.rotation.x = 0.14
        if (s === 1) hand.rotation.set(0.19, -0.47, -0.56)
      }
    }
    if (palette) {
      stream[2](t, run)
    } else for (let update of stream) update(t, run)
  }
  pose(0)
  return { root, pose, shade, sword, head, hips }
}
function powK(k) {
  return Math.pow(clamp(k), 0.73)
}
