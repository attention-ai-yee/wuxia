import { resident } from './residents.js'
import * as T from 'three'
import { buildWorld } from './world.js'
import { landscape } from './land.js'
import { life, fishing } from './travel.js'
import { createActor } from './actor.js'
import { V, clamp, sin, cos, PI, lerp, rand } from './art.js'
import { distance, angle, delta } from './combat.js'
import { Journey, initialize } from './journey.js'
import {
  towns,
  people,
  camps,
  objects,
  finds,
  byKey,
  jobs,
  river,
  floorAt,
  terrain,
  closest,
  border,
} from './atlas.js'
import { profile, persist, train } from './progression.js'
import { Effects, marker } from './fx.js'
import { Sound } from './audio.js'
import { $, panel, setupHUD, roamHUD, atlas, journal, dialog } from './ui.js'
const canvas = $('world'),
  s = initialize(profile())
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.shadowMap.type = T.PCFSoftShadowMap
const menuScene = new T.Scene(),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(38, 1, 0.045, 310)
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      [0.78, 1, 1.6][s.quality],
      Math.sqrt([1350000, 2550000, 5800000][s.quality] / (innerWidth * innerHeight)),
    ),
  )
  renderer.shadowMap.enabled = s.quality > 0
  renderer.setSize(innerWidth, innerHeight, false)
}
addEventListener('resize', resize)
resize()
const world = buildWorld(menuScene),
  audio = new Sound(),
  fx = new Effects(scene, $('tags'))
fx.camera = camera
fx.point = V
let models = [createActor(menuScene)],
  mode = 'home',
  from = 'home',
  model = 0,
  d,
  land,
  hero
let last = performance.now(),
  time = 0,
  yaw = s.yaw,
  pitch = 0.27,
  reach = 5.32,
  view = PI + 0.46,
  zoom = 1.12,
  height = 1.12,
  drag = null,
  toastEnd = 0,
  auto = 0,
  lookUntil = 0
let travelers,
  cast,
  lastStep = 0,
  nearBird = 0,
  speaking,
  selected = null,
  fishAt = 0,
  labels = [],
  enemyModels = [],
  markers = [],
  pool = {},
  npcs = new Map(),
  playing = false
const keys = new Set(),
  down = (...names) => names.some((k) => keys.has(k))
function toast(text, duration = 2.2) {
  $('toast').textContent = text
  toastEnd = time + duration
}
function save() {
  if (d && playing && !d.reviving) {
    d.sync()
    s.yaw = yaw
  }
  if (!persist(s)) toast('本地存档不可用，仅在当前窗口保留', 3)
}
window.addEventListener('pagehide', save)
function label(o) {
  let el = document.createElement('span')
  el.className = 'floating ' + o.type
  el.textContent = o.name
  $('tags').appendChild(el)
  return {
    el,
    o,
    v: V(o.x, floorAt(o.x, o.z) + (o.type === 'npc' ? 2.32 : o.type === 'tablet' ? 2.53 : 1.31), o.z),
  }
}
function hud() {
  setupHUD(s, d)
  labels = objects.map(label)
  d.lastCompass = -1
}
function getEnemy(id, i) {
  let key = id + '-' + i
  if (!pool[key]) {
    let a = (pool[key] = createActor(scene, id))
    if (id === 3) a.root.scale.setScalar(1.13)
  }
  return pool[key]
}
function event(k, f, n, big) {
  if (
    ['strike', 'wound', 'dash', 'kill', 'parry', 'block', 'deflect', 'break', 'slash', 'ultimate'].includes(k)
  )
    fx.event(k, f, n, big)
  audio.play(k === 'deflect' ? 'block' : k === 'jump' ? 'dash' : k)
  if (k === 'discover') {
    toast('初至 ' + f.name + '　·　修为 +18')
    audio.play('ui')
    save()
  }
  if (k === 'meet') {
    for (const a of Object.values(pool)) a.root.visible = false
    enemyModels = d.foes.map((e, i) => {
      if (!markers[i]) markers[i] = marker(scene, e.id)
      return getEnemy(e.id, i)
    })
    hud()
    audio.combat = true
    lookUntil = 0
    toast(f.key === 'master' ? '谢孤鸿 · 切磋' : '遭遇 ' + f.name + ' 的劫匪　·　可疾行脱身', 1.72)
  }
  if (k === 'leave') {
    audio.combat = false
    enemyModels.forEach((a) => (a.root.visible = false))
    enemyModels = []
    markers.forEach((m) => (m.g.visible = false))
    hud()
  }
  if (k === 'escape') toast('已脱身')
  if (k === 'rescue') {
    toast('被路过的侠客救起，已安然休养。')
    save()
  }
  if (k === 'victory') {
    audio.play('win')
    toast(
      (f.key === 'master' ? '谢孤鸿抱拳认输' : '路途重归平静') +
        '　修为 +' +
        n +
        (big ? '　银钱 +' + big : ''),
      2.6,
    )
    save()
  }
  if (k === 'nova') toast('回风斩 · 闪避或弹反', 0.87)
  if (k === 'deflect') toast('对手架剑 · 按 L 破势', 0.89)
  if (k === 'parry') toast('弹反 · 听风', 0.65)
  if (k === 'break') toast('架势击溃', 0.67)
  if (k === 'rage') toast('谢孤鸿 · 狂澜', 1.27)
  if (k === 'ultimate') toast('万剑归宗', 0.95)
}
function show(next) {
  if (mode === 'fish' && next !== 'fish') cast.clear(hero)
  if (next !== mode && ['learn', 'settings', 'look'].includes(next)) from = mode
  mode = next
  keys.clear()
  drag = null
  toastEnd = 0
  if (mode === 'home' || mode === 'look') {
    playing = false
    audio.combat = false
    fx.clear()
    if (!models[model]) models[model] = createActor(menuScene, model)
    models.forEach((a) => (a.root.visible = false))
    let m = models[mode === 'home' ? 0 : model]
    m.root.visible = true
    m.root.traverse((o) => {
      if (o.name === 'Bamboo rain hat') o.visible = true
      if (o.name === 'Topknot') o.visible = !m.root.getObjectByName('Bamboo rain hat')
    })
  }
  document.querySelector('.edition').innerHTML =
    '青溪山水　 /　 已至 ' + s.visited.length + ' 处　<span>·</span>　v1.1'
  document.querySelector('[data-go="start"]').textContent = s.started ? '再入江湖' : '踏入江湖'
  $('veil').className = mode === 'home' ? 'title' : ''
  $('veil').style.boxShadow = ''
  panel(mode, s, d, model)
  if (mode === 'map') atlas(d, yaw, selected)
  if (mode === 'book') journal(d)
  if (mode === 'dialog') dialog(d, speaking)
  if (mode === 'fish') {
    fishAt = time + 1.53 + Math.random() * 2.27
    $('panel').innerHTML =
      '<div class="conversation fishing"><h2>静候鱼讯</h2><p>浮标沉下时，按 E 提竿。</p><button data-go="pull">提竿</button> <button data-go="resume">收竿</button></div>'
  }
  if (mode === 'play') {
    hud()
    audio.combat = !!d.active
  }
  if (playing && mode !== 'play') save()
}
function start() {
  if (playing) {
    show('play')
    return
  }
  const first = !s.started
  if (!land) {
    land = landscape(scene)
    travelers = life(scene)
    cast = fishing(scene)
    hero = createActor(scene)
  }
  for (let a of Object.values(pool)) a.root.visible = false
  markers.forEach((m) => (m.g.visible = false))
  enemyModels = []
  d = new Journey(s, event, land.constrain)
  yaw = s.yaw
  s.started = true
  playing = true
  show('play')
  if (first) toast('靠近行人按 E 交谈　·　按 M 查看舆图', 4.42)
  else toast('重回 ' + d.currentName())
  save()
}
function interact() {
  let o = d.interactable()
  if (!o) {
    toast(d.active ? '先脱离交手' : '靠近人物或物件后再按 E', 1.04)
    return
  }
  speaking = o
  if (o.type === 'npc' || o.type === 'rest' || o.type === 'relic') {
    d.notes = ''
    d.p.a = angle(d.p, o)
    if (o.type === 'npc' && !s.known.includes(o.key)) s.known.push(o.key)
    show('dialog')
  } else if (o.type === 'fish') show('fish')
  else {
    let text = d.collect(o)
    if (o.type === 'lore' || o.type === 'tablet') {
      show('dialog')
      dialog(d, o, text)
    } else toast(text)
  }
  save()
}
function command(key) {
  audio.start(s.volume)
  audio.play('ui')
  let [k, arg] = key.split(':')
  if (k === 'home') {
    save()
    show('home')
  } else if (k === 'start') start()
  else if (k === 'back') show(from)
  else if (k === 'resume') {
    show('play')
  } else if (k === 'map') {
    selected = typeof s.track === 'number' ? s.track : null
    show('map')
  } else if (k === 'book') show('book')
  else if (k === 'select') {
    selected = Number(arg)
    atlas(d, yaw, selected)
  } else if (k === 'unpin') {
    s.track = null
    selected = null
    atlas(d, yaw, selected)
    save()
  } else if (k === 'pin' || k === 'guide') {
    s.track = k === 'pin' ? Number(arg) : arg
    show('play')
    save()
  } else if (k === 'warp' && !d.active && s.visited.includes(Number(arg))) {
    const town = towns[Number(arg)]
    d.teleport(town.x, town.z + 3.33)
    yaw = 0
    fx.clear()
    show('play')
    toast('已抵达 ' + town.name)
    save()
  } else if (k === 'accept') {
    const j = jobs.find((j) => j.id === arg)
    d.accept(j)
    show('play')
    toast(j.ask, 3.2)
    save()
  } else if (k === 'hand') {
    const j = jobs.find((j) => j.id === arg)
    if (d.handIn(j)) {
      dialog(d, speaking, j.done + '　修为 +' + j.xp + '　银钱 +' + j.money)
      save()
    }
  } else if (k === 'rest' || k === 'evening') {
    d.rest(k === 'evening')
    show('play')
    toast(k === 'evening' ? '灯火初明，夜色已至' : '天光初照，气血与真气已恢复')
    save()
  } else if (k === 'relic') {
    if (speaking.key === 'relic2')
      audio.tone([0, 293.66, 369.99, 440][arg], [0, 293.66, 369.99, 440][arg], 1.61, 0.31, 'sine', true)
    dialog(d, speaking, d.relic(speaking, arg))
    save()
  } else if (k === 'returnBag' && s.mercy === 'carry') {
    s.mercy = 'return'
    s.xp += 95
    s.coins += 25
    s.repute += 4
    if (s.track === 'shop') s.track = null
    dialog(d, speaking, '我方才还急得团团转。多谢你把行李送来！　声望 +4　修为 +95　银钱 +25')
    save()
  } else if (k === 'challenge') {
    show('play')
    d.challenge()
  } else if (k === 'ferry') {
    d.teleport(11, 28)
    yaw = -PI / 2
    show('play')
    toast('青溪渡头到了')
    save()
  } else if (k === 'buy' || k === 'craft') {
    if (k === 'buy' && s.coins >= 15) s.coins -= 15
    else if (k === 'craft' && s.herbs >= 2) s.herbs -= 2
    else return
    s.potions++
    dialog(d, speaking, '回春散已放进行囊。你现有 ' + s.potions + ' 瓶，按 R 可服用。')
    save()
  } else if (k === 'use') {
    let message = d.use()
    if (mode === 'book') show('play')
    toast(message, 1.49)
    save()
  } else if (k === 'pull') {
    let won = time >= fishAt && time < fishAt + 1.65
    if (won) {
      s.fish++
      s.xp += 14
    }
    show('play')
    if (won) audio.play('win')
    toast(won ? '钓得银鳞鱼　修为 +14' : time < fishAt ? '提竿早了，鱼儿没咬钩。' : '鱼儿溜走了。')
    save()
  } else if (k === 'look') {
    view = PI + 0.46
    zoom = 1.12
    model = 0
    height = 1.12
    show('look')
  } else if (k === 'prev' || k === 'nextModel') {
    model = (model + (k === 'prev' ? 3 : 1)) % 4
    show('look')
  } else if (k === 'hat') {
    let hat = models[model].root.getObjectByName('Bamboo rain hat')
    if (hat) {
      hat.visible = !hat.visible
      models[model].root.getObjectByName('Topknot').visible = !hat.visible
    }
  } else if (k === 'fullscreen') {
    let p = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    p.catch(() => toast('请使用窗口最大化'))
  } else if (['quality', 'shake', 'aid'].includes(k)) {
    s[k] = k === 'quality' ? (s[k] + 1) % 3 : !s[k]
    save()
    resize()
    show('settings')
  } else if (k.startsWith('equip') || k.startsWith('rank')) {
    let [i, j] = k.slice(-2).split('').map(Number)
    if (k.startsWith('equip')) s.selected[i] = j
    else train(s, i, j)
    if (playing) d.refreshStats()
    save()
    show('learn')
  } else show(k)
}
document.addEventListener('fullscreenchange', () => {
  if (mode === 'settings') show(mode)
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'volume') {
    s.volume = e.target.value / 100
    audio.volume(s.volume)
    save()
  }
})
document.addEventListener('click', (e) => {
  let button = e.target.closest('button')
  if (button && !button.disabled) command(button.dataset.go)
  if (mode === 'map' && e.target.id === 'atlas') {
    const r = e.target.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width - 0.5) * 384,
      z = ((e.clientY - r.top) / r.height - 0.5) * 384
    let n = closest({ x, z }, towns)
    if (Math.hypot(n.x - x, n.z - z - 3.5) < 12) command('select:' + n.i)
    else {
      s.track = { x: clamp(x, -border, border), z: clamp(z, -border, border), name: '自定路标' }
      selected = null
      atlas(d, yaw, selected)
      save()
    }
  }
})
document.addEventListener('contextmenu', (e) => e.preventDefault())
function press(k) {
  keys.add(k)
  if (mode !== 'play' || d.reviving) return
  if (k === 'KeyE') {
    interact()
    return
  }
  if (k === 'Space') {
    d.jump()
    return
  }
  if (k === 'KeyM') return command('map')
  if (k === 'KeyB') return command('book')
  if (k === 'KeyT') {
    if (!d.active) command('learn')
    else toast('交手时无法调息修炼')
    return
  }
  if (k === 'KeyR') return command('use')
  if (k === 'KeyQ') {
    yaw = d.target ? angle(d.p, d.target) : d.p.a
    lookUntil = 0
  }
  let m = {
    KeyJ: 'attack',
    Mouse0: 'attack',
    KeyL: 'heavy',
    ControlLeft: 'dash',
    ControlRight: 'dash',
    KeyF: 'ult',
    Tab: 'cycle',
  }[k]
  if (m) {
    d.trigger(m)
    if (m === 'cycle') lookUntil = 0
  }
}
document.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,input')) return
  if (mode === 'look') {
    drag = [e.clientX, e.clientY]
    return
  }
  if (mode === 'play') {
    if (e.button === 1 || (e.button === 2 && !d.active)) drag = [e.clientX, e.clientY]
    else press('Mouse' + e.button)
  }
})
document.addEventListener('pointerup', (e) => {
  keys.delete('Mouse' + e.button)
  drag = null
})
document.addEventListener('pointermove', (e) => {
  if (!drag) return
  if (mode === 'look') {
    view += (e.clientX - drag[0]) * 0.011
    height = clamp(height + (e.clientY - drag[1]) * 0.004, 0.32, 2.16)
  } else if (mode === 'play') {
    yaw += (e.clientX - drag[0]) * 0.0063
    pitch = clamp(pitch + (e.clientY - drag[1]) * 0.004, -0.12, 0.99)
    lookUntil = time + 2.4
  }
  drag = [e.clientX, e.clientY]
})
document.addEventListener('wheel', (e) => {
  if (mode === 'look') zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.82, 3.6)
  if (mode === 'play') reach = clamp(reach + e.deltaY * 0.003, 2.62, 9.8)
})
document.addEventListener('keydown', (e) => {
  if (mode === 'play' || e.code === 'F11') e.preventDefault()
  if (e.repeat) return
  if (e.code === 'F11') command('fullscreen')
  else if (e.code === 'Escape') {
    if (mode === 'play' && !d.reviving) show('pause')
    else if (['map', 'book', 'dialog', 'pause', 'fish'].includes(mode)) command('resume')
    else if (['learn', 'settings', 'look'].includes(mode)) command('back')
  } else if (mode === 'fish' && e.code === 'KeyE') command('pull')
  else if (
    (mode === 'map' && e.code === 'KeyM') ||
    (mode === 'book' && e.code === 'KeyB') ||
    (mode === 'dialog' && e.code === 'KeyE')
  )
    command('resume')
  else if (mode === 'learn' && e.code === 'KeyT') command('back')
  else if (e.code === 'Enter' && document.activeElement.tagName !== 'BUTTON') {
    if (mode === 'home') command('start')
    else if (mode === 'pause') command('resume')
  } else press(e.code)
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  keys.clear()
  drag = null
  if (mode === 'play' && !d.reviving) show('pause')
})
function frameActor(a, f) {
  let dead = !f.hp
  a.root.position.set(f.x, f.y, f.z)
  a.root.rotation.set(0, -f.a, 0)
  let k = f.duration ? f.elapsed / f.duration : 0
  let action = f.action || (f.shield ? 'guard' : '')
  if (action === 'broken') action = 'hit'
  if (action === 'heavy') {
    if (k < 0.29) {
      action = 'wind'
      k /= 0.29
    } else {
      action = 'attack'
      k = (k - 0.29) / 0.71
    }
  }
  if (f === d.p && d.altitude > 0.12 && !action) action = d.jumping >= 2 && down('Space') ? 'glide' : 'jump'
  if (f === d.p && down('KeyZ') && !d.active && !action) action = 'stealth'
  a.shade.position.y = 0.018 - (f === d.p ? d.altitude : 0)
  a.pose(d.time + f.index * 0.42, f.run, action, clamp(k), f.combo)
  a.hips.rotation.z = dead ? 1.22 : 0
  a.root.visible = !dead || f === d.p
  a.root.traverse((o) => {
    if (o.material?.vertexColors && o.material.emissive)
      o.material.emissive.setRGB(f.blink * 2.25, f.blink * 0.49, f.blink * 0.18)
  })
}
function locals() {
  let p = d.p
  for (let [i, o] of people.entries()) {
    let r = distance(p, o),
      a = npcs.get(o.key)
    if (r < 43 && !(o.key === 'master' && d.active?.key === 'master')) {
      if (!a) {
        a = resident(scene, i)
        npcs.set(o.key, a)
      }
      a.root.visible = true
      a.root.position.set(o.x, floorAt(o.x, o.z), o.z)
      a.root.rotation.y = r < 8 ? -angle(o, p) : o.x > 0 ? PI * 0.73 : -PI * 0.56
      a.pose(time + i)
    } else if (a) a.root.visible = false
  }
  if (!d.active) {
    let c = closest(
      p,
      camps.filter((c) => !s.defeated.includes(c.key)),
    )
    let used = []
    if (c && distance(c, p) < 43)
      c.ids.forEach((id, i) => {
        let a = getEnemy(id, i)
        used.push(a)
        a.root.visible = true
        let x = c.x + [-1.63, 1.65, 0][i],
          z = c.z + (i === 2 ? -1.86 : 0)
        a.root.position.set(x, floorAt(x, z), z)
        a.root.rotation.y = -angle({ x, z }, p)
        a.pose(time + i)
      })
    for (let a of Object.values(pool)) if (!used.includes(a)) a.root.visible = false
  }
}
function lens(degrees) {
  if (camera.fov !== degrees) {
    camera.fov = degrees
    camera.updateProjectionMatrix()
  }
}
function roam(dt) {
  let p = d.p,
    x = Number(down('KeyD')) - Number(down('KeyA')),
    z = Number(down('KeyW')) - Number(down('KeyS'))
  let turn = Number(down('ArrowRight')) - Number(down('ArrowLeft'))
  if (turn) {
    yaw += turn * dt * 2.38
    lookUntil = time + 1.5
  }
  pitch = clamp(pitch + dt * (Number(down('ArrowDown')) - Number(down('ArrowUp'))), -0.13, 0.99)
  const input = {
    x: cos(yaw) * x + sin(yaw) * z,
    z: sin(yaw) * x - cos(yaw) * z,
    attack: down('KeyJ', 'Mouse0'),
    guard: down('KeyK', 'Mouse2'),
    stealth: down('KeyZ') && !d.active,
    glide: down('Space'),
    sprint: down('ShiftLeft', 'ShiftRight'),
  }
  let count = Math.ceil(dt * 100)
  for (let i = 0; i < count; i++) d.step(dt / count, input)
  fx.update(dt)
  locals()
  travelers(d.time, p, dt, s.hour)
  if (p.run && !d.altitude && time > lastStep) {
    audio.play(p.y <= 0.18 ? 'splash' : 'foot')
    lastStep = time + (input.sprint ? 0.21 : 0.268)
  }
  if (!d.active && time > nearBird && s.hour > 6 && s.hour < 19) {
    nearBird = time + rand(7, 18)
    audio.play('chirp')
  }
  frameActor(hero, p)
  d.foes.forEach((e, i) => {
    frameActor(enemyModels[i], e)
    markers[i].update(e, e === d.target, time)
  })
  if (d.target && time > lookUntil && !input.sprint) {
    let diff = delta(yaw, angle(p, d.target))
    yaw += clamp(diff * (1 - Math.exp(-dt * 5.4)), -dt * 4.5, dt * 4.5)
  }
  let kick = s.shake ? fx.shake : 0
  lens(54)
  const special = p.action === 'ult' ? sin(PI * clamp(p.elapsed / p.duration)) : 0
  let range = reach + special * 0.88,
    up = pitch + (d.active ? 0.058 : 0)
  let cx = p.x - range * cos(up) * sin(yaw),
    cz = p.z + range * cos(up) * cos(yaw)
  let cy = Math.max(floorAt(cx, cz) + 0.52, p.y + 1.51 + range * sin(up) + special * 0.74 - d.altitude * 0.36)
  camera.position.set(cx + rand(-kick, kick), cy + rand(-kick, kick), cz)
  camera.lookAt(p.x + sin(yaw) * 1.19, p.y + 1.14 - d.altitude * 0.21, p.z - cos(yaw) * 1.19)
  camera.updateMatrixWorld()
  roamHUD(d, fx, yaw, time, labels)
  $('veil').style.boxShadow = fx.red ? 'inset 0 0 10vw 1.8vw rgba(176,21,5,' + fx.red + ')' : ''
  if (time > auto) {
    save()
    auto = time + 5
  }
}
function frame(now) {
  let dt = clamp((now - last) * 0.001, 0, 0.067)
  last = now
  time += dt
  if (mode === 'play') roam(dt)
  if (!playing) {
    if (mode === 'home' || mode === 'look') {
      let look = mode === 'look',
        a = models[look ? model : 0]
      lens(38)
      a.pose(time)
      const depth = look ? 4.43 / zoom : 4.54
      camera.position.set(
        look ? 0.78 - camera.aspect * 0.122 * depth : 0,
        look ? height + 0.112 : 1.56,
        depth,
      )
      camera.lookAt(camera.position.x, look ? height : 1.29, 0)
      a.root.position.x = look ? 0.78 : Math.min(0.9, camera.aspect * 0.45)
      a.root.rotation.y = look ? view : 0.48 + 0.019 * sin(time * 0.6)
    }
    world.update(time, camera)
  } else {
    land.update(time, camera, d.p, s, mode === 'fish')
    if (mode === 'fish') {
      let tug = time - fishAt
      cast.update(d.p, yaw, speaking, tug, hero, camera, time)
      let msg =
        tug < 0 ? '水面很静，等浮标下沉…' : tug < 1.65 ? '鱼咬钩了！按 E 提竿' : '鱼儿溜走了，按 E 收竿。'
      let el = document.querySelector('.fishing p')
      if (el.textContent !== msg) {
        el.textContent = msg
        if (tug >= 0 && tug < 1.65) audio.play('splash')
      }
    }
  }
  renderer.render(playing ? scene : menuScene, camera)
  $('toast').style.opacity = time < toastEnd ? 1 : 0
  $('loading').hidden = !renderer.getContext().isContextLost()
  requestAnimationFrame(frame)
}
show('home')
requestAnimationFrame(frame)
