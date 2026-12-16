import * as T from 'three'
import { sprays, pine } from './foliage.js'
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
  mat,
  basic,
  bake,
  soft,
  glow,
  surface,
  texture,
} from './art.js'
const timber = 0x52251f,
  black = 0x24222b,
  gilt = 0xc5914b,
  stone = 0x635f61
function sky(scene) {
  const uniforms = {
    time: { value: 0 },
    zenith: { value: C(0x729aab) },
    horizon: { value: C(0xffe7bd) },
    cloud: { value: C(0xe69e76) },
    sun: { value: V(0.084, 0.155, -1).normalize() },
    moon: { value: 0 },
  }
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
 varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
    fragmentShader: `
 varying vec3 ray;
 uniform vec3 zenith,horizon,cloud,sun;
 uniform float time,moon;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*noise(p);a*=.52;p=p*2.07+13.7;}return s;}
 void main(){
 vec3 d=normalize(ray);
 float dist=distance(d,sun);
 float high=smoothstep(-.035,.52,d.y);
 vec3 c=mix(horizon,zenith,pow(high,.62));
 vec2 p=d.xz/(abs(d.y)+.075);p.x+=time*.011;
 float v=fbm(p*2.);
 float w=smoothstep(.43,.76,v)*smoothstep(.0,.095,d.y);
 c=mix(c,cloud,w*.66);
 c+=vec3(1.,.49,.19)*exp(-dist*6.)*(1.-moon)*.95;
 c+=vec3(.52,.52,.46)*exp(-dist*10.)*.6;
 c=mix(c,vec3(1.65,1.48,1.2),1.-smoothstep(.048,.049,dist));
 c=mix(c,horizon,.48*smoothstep(.56,.88,v));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
  let dome = mesh(scene, new T.SphereGeometry(230, 42, 32), skyMat)
  dome.renderOrder = -100
  return { uniforms, dome }
}
function mountain(p, x, z, w, h, y, c) {
  let g = group(p, x, y, z),
    phase = rand(0, 7),
    lean = rand(-0.16, 0.16)
  surface(g, c, 42, 25, (u, v, i, j) => {
    let a = u * TAU,
      r =
        (1 - 0.34 * v) *
        Math.pow(1 - v, 0.34) *
        (0.89 +
          0.1 * sin(7 * a + phase) +
          0.083 * sin(13 * a + phase + v * 4) +
          0.058 * cos(a * 19 + v * 4) +
          0.04 * rand())
    return [
      w * (r * cos(a) + lean * v),
      h * (v + 0.022 * sin(a * 5 + phase) * r + 0.014 * rand()),
      w * r * sin(a) * 0.84,
    ]
  })
  for (let j = 0; j < 10; j++) {
    let a = rand(0, TAU),
      r = rand(0.09, 0.42)
    let b = group(g, w * (cos(a) * r + lean * 0.88), h * (1 - r * r * 1.17 - 0.012), w * sin(a) * r * 0.87)
    let s = rand(0.2, 0.77)
    beam(b, c, [0, -1.7, 0], [s * 0.16, s, 0], s * 0.061, s * 0.021, 4)
    for (let i = 0; i < 3; i++)
      orb(b, c, s * rand(-0.24, 0.34), s * (1 - 0.2 * i), 0, s * 0.49, s * 0.21, s * 0.42)
  }
}
function roof(p, y, w, d) {
  let g = group(p, 0, y, 0),
    peak = w * 0.29
  for (let s of [-1, 1]) {
    let fn = (u, v) => {
      let k = u * 2 - 1
      return [
        k * w * (1 - 0.46 * v),
        peak * (v * 0.64 + v ** 3 * 0.36) + w * 0.135 * k ** 6 * (1 - v),
        s * d * (1 - v),
      ]
    }
    surface(g, 0x24313c, 24, 8, fn)
    for (let i = 0; i <= 28; i++) {
      let u = i / 28
      for (let j = 0; j < 5; j++)
        beam(
          g,
          i === 0 || i === 28 ? gilt : 0x36434b,
          fn(u, j / 5),
          fn(u, (j + 1) / 5),
          w * 0.009,
          w * 0.009,
          5,
        )
    }
    for (let i = 0; i < 24; i++) beam(g, timber, fn(i / 24, 0), fn((i + 1) / 24, 0), w * 0.024)
    for (let side of [-1, 1]) {
      let a = fn(side < 0 ? 0 : 1, 0)
      beam(g, gilt, a, [a[0] * 1.09, a[1] + w * 0.1, a[2] * 1.08], w * 0.026, w * 0.005)
      orb(g, gilt, ...a, w * 0.04)
    }
    surface(g, 0x26313b, 12, 8, (u, v) => {
      let [x, h, z] = fn(s > 0 ? 1 : 0, v)
      return [x, h, (2 * u - 1) * z]
    })
  }
  beam(g, black, [-w * 0.64, peak, 0], [w * 0.64, peak, 0], w * 0.038)
  for (let s of [-1, 1])
    beam(g, gilt, [s * w * 0.54, peak, 0], [s * w * 0.64, peak + 0.13 * w, 0], w * 0.039, w * 0.007)
  box(g, black, 0, -0.079, 0, w * 1.61, 0.15, d * 1.64)
}
function tower(p, x, y, z, scale, floors) {
  let g = group(p, x, y, z)
  g.scale.setScalar(scale)
  let h = 0
  for (let i = 0; i < floors; i++) {
    let w = 2.95 - i * 0.26,
      b = w * 0.56
    box(g, timber, 0, h + 0.73, 0, b * 2, 1.5, b * 2)
    for (let s of [-1, 1])
      for (let j = -2; j <= 2; j++) {
        let k = j * b * 0.4
        for (let a of [0, 1]) {
          let f = group(g, 0, h + 0.77, 0)
          f.rotation.y = (a * PI) / 2
          box(f, basic(0xffc67c), k, 0, s * (b + 0.016), b * 0.26, 0.75, 0.04)
          box(f, black, k, 0, s * (b + 0.045), 0.048, 0.76, 0.036)
          box(f, black, k, 0.16, s * (b + 0.048), b * 0.29, 0.053, 0.03)
        }
      }
    box(g, black, 0, h + 0.11, 0, w * 1.47, 0.21, w * 1.47)
    roof(g, h + 1.51, w, w)
    h += 1.51 + w * 0.215
  }
  tube(g, gilt, 0, h + 1.2, 0, 0.02, 0.12, 2.4)
  for (let i = 0; i < 6; i++)
    orb(g, gilt, 0, h + 0.53 + i * 0.235, 0, 0.39 - i * 0.049, 0.126, 0.39 - i * 0.049, 1)
}
function lantern(p, x, y, z, k = 1) {
  let g = group(p, x, y, z)
  g.scale.setScalar(k)
  beam(g, black, [0, 0.4, 0], [0, 0.7, 0], 0.021)
  orb(g, basic(0xff4b19), 0, 0, 0, 0.33, 0.447, 0.33, 2)
  for (let i = 0; i < 12; i++) {
    let a = (i * PI) / 6
    for (let j = 0; j < 6; j++) {
      const fn = (t) => [0.329 * sin(t) * sin(a), 0.45 * cos(t), 0.329 * sin(t) * cos(a)]
      beam(g, 0xb32910, fn((j * PI) / 6), fn(((j + 1) * PI) / 6), 0.009, 0.009, 4)
    }
  }
  for (let s of [-1, 1]) {
    tube(g, gilt, 0, 0.399 * s, 0, 0.164, 0.164, 0.072)
    tube(g, black, 0, 0.452 * s, 0, 0.126, 0.126, 0.05)
  }
  beam(g, 0xce2518, [0, -0.42, 0], [0, -0.91, 0], 0.025, 0.064)
}
function gate(p, x, y, z) {
  let g = group(p, x, y, z)
  for (let s of [-1, 1])
    for (let i = 0; i <= 1; i++) {
      let a = s * (2.84 + 2.77 * i),
        h = 6.51 - i * 1.43
      tube(g, timber, a, h * 0.5, 0, 0.228, 0.282, h, 20)
      for (let j of [0, 0.31, 0.66, h - 1.36, h - 0.36])
        tube(
          g,
          j < 1 ? stone : gilt,
          a,
          j,
          0,
          j < 1 ? 0.362 : 0.272,
          j < 1 ? 0.428 : 0.272,
          j < 1 ? 0.27 : 0.124,
          12,
        )
      box(g, stone, a, 0.22, 0, 1, 0.55, 1)
      for (let k of [-1, 1]) {
        beam(g, timber, [a, h - 1.41, 0], [a + k * 0.97, h - 0.35, 0], 0.092, 0.14)
        box(g, timber, a, h - 0.23, k * 0.27, 1.86, 0.186, 0.24)
      }
    }
  for (let i of [-1, 0, 1]) {
    let h = i ? 5.09 : 6.56,
      w = i ? 1.997 : 3.99,
      a = i * 4.31
    box(g, timber, a, h - 0.58, 0, w * 1.69, 0.84, 0.36)
    for (let j of [-0.18, -0.93]) box(g, gilt, a, h + j, 0, w * 1.71, 0.065, 0.39)
    roof(group(g, a, 0, 0), h, w, i ? 1.16 : 1.63)
    for (let s of [-1, 1]) lantern(g, a + s * w * 0.46, h - 1.63, 0.03, i ? 0.67 : 1)
  }
  return g
}
function maple(p, x, y, z, scale, pal, level = 4) {
  let g = group(p, x, y, z)
  g.scale.setScalar(scale)
  function branch(start, dir, r, n) {
    let end = start.clone().add(dir),
      mid = start
        .clone()
        .lerp(end, 0.54)
        .add(V(rand(-0.27, 0.27) * n * 0.44, rand(-0.2, 0.23), rand(-0.16, 0.16)))
    beam(g, 0x321e21, start.toArray(), mid.toArray(), r, r * 0.78, 9)
    beam(g, 0x362228, mid.toArray(), end.toArray(), r * 0.79, r * 0.56, 8)
    orb(g, 0x35262a, ...mid, r * 0.86)
    if (n > 0) {
      for (let j = 0; j < (n === level ? 4 : 3); j++) {
        let a = (j * TAU) / 3 + rand(-1.23, 1.23),
          d = dir
            .clone()
            .multiplyScalar(0.44)
            .add(
              V(sin(a) * rand(0.54, 1.01), rand(-0.21, 0.67), cos(a) * 0.78).multiplyScalar(0.36 + 0.34 * n),
            )
        branch(end, d, r * (j ? 0.54 : 0.67), n - 1)
      }
    } else {
      for (let j = 0; j < 19; j++)
        orb(
          g,
          pick(pal),
          end.x + rand(-0.58, 0.58),
          end.y + rand(-0.3, 0.32),
          end.z + rand(-0.58, 0.58),
          rand(0.126, 0.319),
          rand(0.061, 0.16),
          0.274,
        )
    }
  }
  branch(V(0, -0.27, 0), V(-0.57, 2.37, 0.16), 0.44, level)
  return g
}
const autumn = [0x86131b, 0xad1915, 0xce2e14, 0xee4812, 0xec6422, 0xb61d16]
function floatingLeaves(scene) {
  let n = 340,
    geom = new T.PlaneGeometry(0.097, 0.172),
    m = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      transparent: true,
      alphaTest: 0.28,
      map: texture(128, (x) => {
        x.fillStyle = 'white'
        x.beginPath()
        for (let i = 0; i < 14; i++) {
          let a = (i * PI) / 7,
            r = i % 2 ? 23 : 62
          x.lineTo(64 + sin(a) * r, 64 - cos(a) * r)
        }
        x.fill()
        x.fillRect(62, 70, 3, 58)
      }),
    }),
    o = put(scene, new T.InstancedMesh(geom, m, n))
  o.frustumCulled = false
  let dummy = new T.Object3D()
  let list = Array.from({ length: n }, (_, i) => {
    o.setColorAt(i, C(pick(autumn)))
    return [rand(-19, 19), rand(0, 14), rand(-16, 16), rand(0.35, 1.4)]
  })
  return (t, title, snow) => {
    o.visible = !snow
    if (snow) return
    for (let i = 0; i < n; i++) {
      let [x, y, z, s] = list[i]
      dummy.position.set(
        ((x + 20 + t * s * 1.08) % 38) - 19,
        14 - ((y + t * s * 0.77) % 14),
        z + sin(t * 0.64 + x) * 0.7,
      )
      dummy.rotation.set(t * s + x, x + t * 1.61, z + t * s)
      dummy.scale.setScalar(s * (snow ? 0.46 : title ? 0.72 : 1))
      dummy.updateMatrix()
      o.setMatrixAt(i, dummy.matrix)
    }
    o.instanceMatrix.needsUpdate = true
  }
}
export function buildWorld(scene) {
  const { uniforms, dome } = sky(scene)
  const hemi = put(scene, new T.HemisphereLight(0xffeddd, 0xd3b6ae, 1.62))
  const sun = put(scene, new T.DirectionalLight(0xffd2a1, 2.6), 9, 17, -14)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 0.5, far: 68 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00027
  sun.shadow.normalBias = 0.019
  sun.shadow.radius = 2
  const rim = put(scene, new T.DirectionalLight(0xffedd0, 1.1), -7, 4, 4)
  const mountains = group(scene)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 28; i++) {
      const a = (TAU * (i + rand(-0.39, 0.39))) / 28,
        r = [107, 71, 48][j] * rand(0.9, 1.1)
      let h = rand(0.084, 0.38) * r + 16 - j * 1.5
      if (cos(a) > 0.89) h = rand(0.036, 0.14) * r + 15 - j * 2
      mountain(
        mountains,
        r * sin(a),
        -r * cos(a),
        r * rand(0.138, 0.238),
        h,
        -16,
        [0x67758a, 0x4a6270, 0x263d49][j],
      )
    }
  bake(mountains)
  let village = group(scene)
  for (let i = 0; i < 12; i++) {
    let a = (TAU * (i + 0.5)) / 12
    let x = sin(a) * 33,
      z = -cos(a) * 33
    mountain(village, x, z, 6, rand(10, 13), -14, 0x3a4a4c)
    if (i % 3 === 0 && i) tower(village, x, -3.93, z, 0.74, 4)
    else pine(village, x, -3.88, z, 1.13)
  }
  bake(village)
  const title = group(scene)
  const cliff = group(title)
  for (let i = 0; i < 45; i++) {
    let x = rand(-5, 6),
      z = rand(0.49, 2)
    orb(
      cliff,
      pick([0x41404a, 0x46434a, 0x393944, 0x4d5054]),
      x,
      -0.67 + rand(-0.23, 0.083),
      z,
      rand(0.68, 1.96),
      0.65,
      rand(0.68, 1.44),
      1,
    )
  }
  tube(cliff, 0x46454a, 1, -0.48, 0.32, 1.82, 2.05, 0.96, 10)
  for (let i = 0; i < 210; i++) {
    let x = rand(-0.53, 2.65),
      z = rand(-0.53, 1.8)
    let o = orb(cliff, pick(autumn), x, 0.007, z, 0.041, 0.008, 0.077)
    o.rotation.y = rand(0, 6.28)
  }
  for (let i = 0; i < 105; i++) {
    let x = rand(-3, 3),
      z = rand(0.39, 0.74)
    if (x < -0.38 || x > 1.97)
      for (let j = 0; j < 5; j++)
        beam(
          cliff,
          pick([0xaf8952, 0x875130, 0x61382b]),
          [x, -0.39, z],
          [x + rand(0.02, 0.32), rand(0.01, 0.44), z],
          0.012,
          0.001,
          3,
        )
  }
  sprays(title, [
    [[4.9, 3.77, -1], [3.98, 3.25, -1.34], 0.115, 3],
    [[4.6, 3.74, -1.22], [3.63, 3.86, -1.58], 0.118, 3],
    [[4.3, 3.18, -1.51], [4.04, 2.56, -1.61], 0.053, 2],
    [[4.6, 3.21, -2.1], [2.68, 3.82, -2.1], 0.081, 2],
  ])
  for (let j = 0; j < 115; j++) {
    let x = rand(-3, 3),
      z = rand(0.39, 1.85)
    if (Math.abs(x - 0.78) < 1.24) continue
    orb(
      cliff,
      pick([0x343442, 0x453539, 0x3a3541]),
      x,
      rand(-0.24, -0.12),
      z,
      rand(0.105, 0.362),
      rand(0.067, 0.214),
      rand(0.18, 0.34),
      1,
    )
  }
  bake(cliff, true)
  const vista = group(title)
  mountain(vista, 11, -21, 5.1, 12, -12, 0x263542)
  tower(vista, 11, -0.7, -21, 0.56, 5)
  mountain(vista, -9, -22, 5.9, 10, -12, 0x344451)
  for (let i = 0; i < 8; i++) pine(vista, rand(-9.5, -8.6), -2.71, -21, 0.48)
  for (let i = 0; i < 9; i++) pine(vista, rand(10.44, 11.9), -1.3, -20.9, rand(0.28, 0.57))
  bake(vista)
  const flying = floatingLeaves(scene)
  let birds = []
  for (let j = 0; j < 10; j++) {
    let b = group(scene)
    let wings = [-1, 1].map((s) => {
      let w = group(b)
      orb(w, basic(0x454048), s * 0.159, 0, 0, 0.221, 0.042, 0.07)
      orb(w, basic(0x454048), s * 0.37, -0.049, 0.029, 0.165, 0.027, 0.054).rotation.z = -s * 0.32
      return w
    })
    birds.push({ b, wings })
  }
  let haze = []
  for (let i = 0; i < 49; i++) {
    let a = i * 2.4,
      r = rand(20, 56)
    let o = put(
      scene,
      new T.Sprite(
        new T.SpriteMaterial({
          color: 0xffebcf,
          opacity: rand(0.36, 0.85),
          map: soft,
          depthWrite: false,
          transparent: true,
        }),
      ),
      sin(a) * r,
      rand(-5, 1.66),
      cos(a) * r,
    )
    o.scale.set(rand(24, 66), rand(4, 10), 1)
    haze.push(o)
  }
  scene.fog = new T.FogExp2(0xffdebd, 0.029)
  scene.fog.density = 0.024
  return {
    update(t, cam) {
      dome.position.copy(cam.position)
      uniforms.time.value = t
      flying(t, true, false)
      birds.forEach(({ b, wings }, i) => {
        b.position.set(
          ((t * 0.56 + i * 1.17) % 52) - 8.9,
          6.84 + sin(i * 16) + 0.23 * sin(t + i) + i * 0.059,
          -26 - i * 0.61,
        )
        wings[0].rotation.z = sin(4 * t + i) * 0.51
        wings[1].rotation.z = -wings[0].rotation.z
      })
    },
  }
}

export { sky, roof, mountain, gate, maple, lantern, tower, autumn }
