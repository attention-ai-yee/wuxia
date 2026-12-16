import * as T from 'three'
import { V, C, PI, TAU, rand, group, mesh, surface, glow, soft, sin, cos, clamp, lerp } from './art.js'
function ink(color, opacity = 1, add = false) {
  return new T.MeshBasicMaterial({
    color,
    side: T.DoubleSide,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: add ? T.AdditiveBlending : T.NormalBlending,
  })
}
export function marker(scene, id) {
  const g = group(scene)
  const base = mesh(g, new T.RingGeometry(0.62, 0.652, 48), ink(0xffdf8c, 0.94))
  base.rotation.x = -PI / 2
  const form = group(g)
  let warn = mesh(form, new T.RingGeometry(0.73, 1, 48, 1, 0, 2.81), ink(0xe12614, 0.34))
  warn.rotation.set(-PI / 2, 0, 0.166)
  let edge = mesh(form, new T.RingGeometry(0.976, 1, 48, 1, 0, 2.81), ink(0xff6621, 0.87))
  edge.rotation.copy(warn.rotation)
  const circle = mesh(form, new T.RingGeometry(0.08, 1, 80), ink(0xe02514, 0.24))
  circle.rotation.x = -PI / 2
  const circleEdge = mesh(form, new T.RingGeometry(0.987, 1, 80), ink(0xffc443, 0.92))
  circleEdge.rotation.x = -PI / 2
  const lock = mesh(g, new T.OctahedronGeometry(0.086), ink(0xffdf75))
  lock.scale.y = 1.7
  return {
    g,
    update(e, focus, t) {
      g.visible = e.hp > 0
      g.position.set(e.x, (e.y || 0) + 0.055, e.z)
      g.rotation.y = -e.a
      lock.visible = base.visible = focus
      lock.position.y = (id === 3 ? 2.96 : 2.6) + 0.05 * sin(t * 4)
      lock.rotation.y = t * 2
      form.visible = e.action === 'wind'
      if (form.visible) {
        let k = e.elapsed / e.duration
        circle.visible = circleEdge.visible = e.nova
        warn.visible = edge.visible = !e.nova
        circle.material.opacity = 0.08 + 0.29 * k
        warn.material.opacity = 0.08 + 0.32 * k
        form.scale.setScalar(e.range)
        edge.material.color.set(k > 0.72 ? 0xffeb95 : 0xff4914)
      }
    },
  }
}
export class Effects {
  constructor(scene, tag) {
    this.scene = scene
    this.tag = tag
    this.live = []
    this.shake = 0
    this.red = 0
  }
  add(o, life, tick) {
    this.live.push({ o, tick, life, time: 0 })
  }
  clear() {
    this.update(20)
    this.red = this.shake = 0
  }
  update(h) {
    this.shake = Math.max(0, this.shake - h * 0.77)
    this.red = Math.max(0, this.red - h * 2)
    this.live = this.live.filter((a) => {
      a.time += h
      if (a.time >= a.life) {
        if (a.o.isObject3D) {
          a.o.removeFromParent()
          a.o.traverse((o) => {
            if (o.isMesh) o.geometry.dispose()
            o.material?.dispose()
          })
        } else a.o.remove()
        return false
      }
      a.tick(a.time / a.life, h)
      return true
    })
  }
  burst(f, colour, n) {
    let g = group(this.scene, f.x, (f.y || 0) + 1, f.z),
      m = ink(colour, 1, true),
      geo = new T.OctahedronGeometry(1),
      sparks = []
    for (let i = 0; i < n; i++) {
      let v = V(rand(-1, 1), rand(-0.72, 1.3), rand(-1, 1)).normalize().multiplyScalar(rand(2, 9))
      let s = mesh(g, geo, m)
      s.lookAt(v.clone().add(g.position))
      s.scale.set(0.019, 0.017, rand(0.052, 0.225))
      sparks.push({ s, v })
    }
    let light = glow(g, colour, 0, 0, 0, 3.2)
    this.add(g, 0.41, (k, h) => {
      for (let { s, v } of sparks) {
        s.position.addScaledVector(v, h * (1 - 0.48 * k))
        v.y -= h * 8
      }
      m.opacity = 1 - k
      light.material.opacity = (1 - k) ** 4
    })
  }
  constellation(f) {
    const g = group(this.scene, f.x, f.y || 0, f.z)
    g.rotation.y = -f.a
    const blades = []
    for (let i = 0; i < 24; i++) {
      const a = (i * TAU) / 24
      const node = group(g),
        blade = group(node)
      node.rotation.y = a
      let colour = i % 3 === 0 ? 0xffd070 : 0xb1ffff
      let steel = ink(colour, 0.94, false)
      mesh(blade, new T.OctahedronGeometry(0.078), steel, 0, 0.73, 0).scale.set(0.68, 11, 1)
      mesh(blade, new T.BoxGeometry(0.36, 0.028, 0.045), steel, 0, 0.084, 0)
      mesh(blade, new T.CylinderGeometry(0.024, 0.03, 0.271, 8), steel, 0, -0.115, 0)
      let halo = glow(blade, colour, 0, 0.67, 0, 0.46, 1.83, 0.22)
      blades.push({ node, blade, halo, steel, a })
    }
    this.add(g, 0.925, (k) => {
      for (let { node, blade, halo, steel, a } of blades) {
        let u = clamp((k - 0.39) * 2.16)
        node.rotation.y = a + Math.min(k, 0.39) * 2.42
        blade.position.set(
          0,
          0.58 + 2.34 * sin((Math.min(k / 0.39, 1) * PI) / 2) - 1.95 * u + 0.25 * sin(a * 3),
          -1.06 - k * 1.6 - 5.74 * u,
        )
        blade.rotation.x = -0.16 - u * 1.91 - 0.38 * clamp(k / 0.41)
        blade.scale.setScalar(clamp(k * 5.7) * (1 - 0.53 * u))
        steel.opacity = clamp((1 - k) * 4)
        halo.material.opacity = steel.opacity * 0.18
      }
    })
  }
  cut(f, r, big) {
    const ult = f.action === 'ult' || f.nova,
      g = group(this.scene, f.x, (f.y || 0) + 1.06, f.z),
      side = f.combo === 1 ? -1 : 1
    g.rotation.y = -f.a
    let arc = group(g)
    arc.rotation.z = ult ? 0.04 : side * (big ? 0.15 : 0.245)
    let colour = f.id ? 0xff581c : big ? 0xffc258 : 0x8ffeff
    if (f.action === 'heavy') arc.rotation.z = 1.13
    for (let j = 0; j < (ult ? 9 : 4); j++) {
      let band = surface(arc, ink(j === 1 ? 0xffffeb : colour, 1, true), 72, 1, (u, v) => {
        let angle = (u - 0.5) * (ult ? TAU : big ? 3.4 : 2.71),
          w = Math.pow(sin(PI * u), 0.68)
        let d = r * (0.97 - j * 0.059 - (v - 0.5) * w * (j === 0 ? 0.023 : j === 1 ? 0.038 : 0.11))
        return [d * sin(angle), j * 0.024, -d * cos(angle)]
      })
      band.userData.alpha = j > 1 ? 0.32 : 0.96
    }
    this.add(g, ult ? 0.56 : 0.298, (k) => {
      g.scale.setScalar((ult ? 0.15 : 0.64) + (ult ? 0.91 : 0.51) * (1 - (1 - k) ** 3))
      g.rotation.y = -f.a + (k - 0.35) * side * 0.92
      for (let b of arc.children) b.material.opacity = b.userData.alpha * (1 - k * k)
    })
  }
  event(key, f, n, big) {
    if (key === 'strike' || key === 'wound') {
      this.shake = big ? 0.124 : 0.048
      this.burst(f, f.id ? 0xffd371 : 0xff6233, big ? 32 : 16)
      if (key === 'wound') this.red = 0.54
      let el = document.createElement('span')
      el.className = 'number' + (f.id ? (big ? ' strong' : '') : ' hurt')
      el.textContent = (f.id ? '' : '−') + n
      this.tag.append(el)
      let v = V(f.x + rand(-0.3, 0.3), (f.y || 0) + 1.71, f.z)
      this.add(el, 0.77, (k, h) => {
        v.y += h * (2 - k * 1.78)
        this.locate(el, v)
        el.style.opacity = clamp((1 - k) * 3)
      })
    }
    if (key === 'ultimate') this.constellation(f)
    if (key === 'slash') this.cut(f, n, big)
    if (['parry', 'block', 'deflect', 'break', 'ultimate', 'kill'].includes(key))
      this.burst(f, key === 'parry' ? 0x75ffff : 0xffc96a, 35)
    if (key === 'dash') {
      for (let i = 0; i < 4; i++) {
        let s = glow(
          this.scene,
          0x71eefa,
          f.x + sin(f.motion) * i * 0.56,
          (f.y || 0) + 0.82,
          f.z - cos(f.motion) * i * 0.56,
          0.61,
          1.99,
        )
        this.add(s, 0.42, (k) => (s.material.opacity = 0.6 * (1 - k)))
      }
    }
  }
  locate(el, world) {
    const v = world.clone().project(this.camera)
    el.hidden = v.z > 1 || v.z < 0
    el.style.left = (v.x * 0.5 + 0.5) * 100 + '%'
    el.style.top = (0.5 - v.y * 0.5) * 100 + '%'
  }
}
