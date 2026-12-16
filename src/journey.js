import { Duel, fighter, distance, angle, delta } from './combat.js'
import { stats } from './progression.js'
import { gap, floorAt, people, finds, objects, byKey, towns, jobs, camps, closest, border } from './atlas.js'

export function initialize(s) {
  const fresh = {
    x: -10,
    z: 52,
    yaw: 0,
    hour: 9.4,
    day: 1,
    visited: [0],
    found: [],
    known: [],
    contracts: {},
    coins: 22,
    herbs: 0,
    fish: 0,
    potions: 3,
    duels: 0,
    track: null,
    defeated: [],
    repute: 0,
    focus: 0,
    spawn: 0,
    mercy: '',
    moonArt: false,
    melody: false,
  }
  for (let k in fresh) if (s[k] === undefined) s[k] = fresh[k]
  if (!Number.isFinite(s.x) || Math.abs(s.x) > border || !Number.isFinite(s.z) || Math.abs(s.z) > border) {
    s.x = -10
    s.z = 52
  }
  return s
}
export function jobReady(s, id) {
  return {
    herbs: s.herbs >= 3,
    letter: true,
    runes: finds.filter((o) => o.type === 'tablet').every((o) => s.found.includes(o.key)),
    case: s.found.includes('box0'),
    wine: s.fish > 0,
  }[id]
}
export function targetOf(s, j, p) {
  if (jobReady(s, j.id)) return byKey(j.end || j.giver)
  const available = (type) => finds.filter((o) => o.type === type && !s.found.includes(o.key))
  return {
    herbs: closest(p, available('herb')),
    runes: closest(p, available('tablet')),
    case: byKey('box0'),
    wine: closest(p, available('fish')),
  }[j.id]
}
export function destination(s, p) {
  if (s.track === null) return null
  if (typeof s.track === 'number') return towns[s.track]
  if (typeof s.track === 'object') return s.track
  const j = jobs.find((j) => j.id === s.track)
  return j ? targetOf(s, j, p) : byKey(s.track)
}
const campById = (id) => camps.find((o) => o.key === id)
export class Journey extends Duel {
  constructor(s, emit, constrain) {
    super(s, emit, constrain)
    this.save = initialize(s)
    this.elapsed = 0
    this.spawnDelay = 1
    this.active = null
    this.jumping = 0
    this.notes = ''
    this.altitude = 0
    this.vy = 0
    this.reviving = 0
    const p = this.p
    Object.assign(p, {
      x: s.x,
      z: s.z,
      hp: Math.max(1, Math.min(s.hp ?? p.max, p.max)),
      a: s.yaw,
      focus: s.focus,
    })
    this.constrain(p)
    this.region = closest(p, towns)
  }
  sync() {
    let s = this.save
    Object.assign(s, {
      x: this.p.x,
      z: this.p.z,
      hp: this.p.hp,
      focus: this.p.focus,
      best: Math.max(s.best, this.best),
    })
  }
  refreshStats() {
    const old = this.p.max
    this.stats = stats(this.save)
    this.p.max = this.stats.hp
    this.p.hp = Math.max(1, Math.min(this.p.max, this.p.hp + this.p.max - old))
  }
  currentName() {
    const p = this.p,
      n = this.region
    if (distance(p, n) < n.r + 10) return n.name
    if (p.y < 0.17) return '青溪水道'
    if (p.z < -90 && p.x > 22) return '北岭雪道'
    if (p.x < -50 && p.z > 62) return '十里桃林'
    if (p.x < -50 && p.z < 31) return '西山竹海'
    return p.x > 35 ? '东郊野径' : '青溪古道'
  }
  interactable() {
    if (this.active || this.altitude > 1) return null
    let list = objects.filter(
      (o) => !this.save.found.includes(o.key) && distance(o, this.p) < (o.type === 'npc' ? 3.78 : 3.1),
    )
    return closest(this.p, list)
  }
  step(h, input) {
    const p = this.p,
      s = this.save
    this.spawnDelay = Math.max(0, this.spawnDelay - h)
    if (this.reviving) {
      this.reviving = Math.max(0, this.reviving - h)
      if (!this.reviving) {
        const duel = this.active?.key === 'master'
        this.leave()
        this.finished = ''
        this.respawn(duel ? 4 : s.spawn)
        this.emit('rescue')
      }
      return
    }
    s.hour += h / 50
    if (s.hour >= 24) {
      s.hour -= 24
      s.day++
    }
    if (!this.active && this.spawnDelay === 0) {
      let camp = camps.find(
        (c) => !s.defeated.includes(c.key) && distance(c, p) < (input.stealth ? 3.15 : 9.1),
      )
      if (camp) this.engage(camp)
    }
    const speed = (input.stealth ? 3.09 : input.sprint ? 10.64 : 5.95) * (this.altitude > 0 ? 1.17 : 1)
    super.step(h, { ...input, speed })
    if (this.altitude > 0 || this.vy > 0) {
      this.vy -= 21 * h
      if (input.glide && this.jumping >= 2 && this.vy < -2.12 && p.qi > 1) {
        this.vy = -2.12
        p.qi = Math.max(0, p.qi - h * 28)
      }
      this.altitude = Math.max(0, this.altitude + this.vy * h)
      if (!this.altitude) {
        this.jumping = this.vy = 0
      }
    }
    p.y = floorAt(p.x, p.z) + this.altitude
    if (!p.hp) {
      this.reviving = 1.42
      return
    }
    if (this.active) {
      if (!this.alive().length) this.win()
      else if (distance(p, this.active) > 23) {
        this.leave()
        this.emit('escape')
      }
    } else {
      if (p.hp < p.max) {
        this.elapsed += h
        if (this.elapsed >= 2.5) {
          p.hp = Math.min(p.max, p.hp + 1)
          this.elapsed = 0
        }
      }
    }
    this.region = closest(p, towns)
    let n = this.region
    if (distance(p, n) < n.r + 1 && !s.visited.includes(n.i)) {
      s.visited.push(n.i)
      s.xp += 18
      this.emit('discover', n)
    }
    const dest = destination(s, p)
    if (dest && distance(p, dest) < 4.3 && (typeof s.track === 'number' || typeof s.track === 'object'))
      s.track = null
  }
  jump() {
    if (this.jumping >= (this.save.melody ? 3 : 2) || ['hit', 'dead'].includes(this.p.action)) return
    if (this.jumping && this.p.qi < 12) return
    if (this.jumping) this.p.qi -= 12
    this.jumping++
    this.vy = this.jumping === 1 ? 8.44 : 7.93
    this.emit('jump', this.p)
  }
  engage(c) {
    if (this.active) return
    this.active = c
    this.foes = c.ids.map((id, i) => {
      let e = fighter(id, c.x + [-1.63, 1.65, 0][i], c.z + (i === 2 ? -1.86 : 0), i + 1)
      if (c.key === 'master') {
        e.x = c.x
        e.z = c.z
      }
      e.a = angle(e, this.p)
      e.cd = 0.44 + i * 0.42
      this.constrain(e)
      return e
    })
    this.target = this.nearest()
    this.cool = 0.23
    this.hits = 0
    this.streak = 0
    this.emit('meet', c)
  }
  challenge() {
    const m = byKey('master')
    this.engage({ x: m.x, z: m.z, name: '谢孤鸿', ids: [3], key: 'master' })
  }
  win() {
    let s = this.save,
      c = this.active,
      master = c.key === 'master'
    let first = master ? s.duels === 0 : !s.defeated.includes(c.key)
    let xp = master ? (first ? 240 : 55) : 45 * c.ids.length,
      gold = master ? 0 : 18 * c.ids.length
    if (master) s.duels++
    else s.defeated.push(c.key)
    s.coins += gold
    s.xp += xp
    s.repute += master ? 4 : 2
    this.leave()
    this.emit('victory', c, xp, gold)
  }
  leave() {
    this.active = null
    this.foes = []
    this.target = null
    this.spawnDelay = 2
    this.hits = 0
    this.pending = {}
    this.freeze = 0
    this.emit('leave')
  }
  respawn(i) {
    const n = towns[i]
    this.teleport(n.x, n.z + 3.42)
    this.p.hp = this.p.max
    this.p.qi = 100
  }
  teleport(x, z) {
    Object.assign(this.p, { x, z, action: '', timer: 0, elapsed: 0, run: 0, blink: 0, a: 0 })
    this.altitude = this.vy = this.jumping = 0
    this.spawnDelay = 2
    this.constrain(this.p)
    this.region = closest(this.p, towns)
  }
  rest(evening = false) {
    const s = this.save
    this.p.hp = this.p.max
    this.p.qi = 100
    if (!evening || s.hour >= 20) s.day++
    s.hour = evening ? 20 : 8
    s.spawn = this.region.i
    s.found = s.found.filter((k) => !k.startsWith('herb'))
    s.defeated = []
  }
  relic(o, answer) {
    const s = this.save
    if (o.type !== 'relic' || s.found.includes(o.key)) return ''
    let text = ''
    if (o.key === 'relic0' && answer === 'moon') {
      if (s.hour >= 6 && s.hour < 18) return '镜面一片灰白。或许入夜再来，能见到刻在镜中的剑影。'
      s.moonArt = true
      s.xp += 135
      this.refreshStats()
      text = '月光穿过镜裂，在墙上拼出半式剑招。悟得「月下回锋」，从此每次弹反多得 10 点剑意。修为 +135'
    } else if (o.key === 'relic1') {
      if (answer === 'take') {
        s.coins += 72
        s.mercy = 'take'
        s.repute = Math.max(0, s.repute - 1)
        text = '你取走了钱串。银钱 +72，何记的木牌留在原地。'
      } else if (answer === 'return') {
        s.mercy = 'carry'
        s.track = 'shop'
        text = '你收起行李，打算交给长乐集的何九。路标已设好。'
      }
    } else if (o.key === 'relic2' && ['1', '2', '3'].includes(answer)) {
      this.notes += answer
      if (this.notes.length < 3)
        return (
          '林中回响　' +
          this.notes
            .split('')
            .map((k) => ['', '低', '中', '高'][Number(k)])
            .join('　')
        )
      if (this.notes !== '132') {
        this.notes = ''
        return '琴音断了。旧谱上写着「流水先低，山岚次高，月落居中」。'
      }
      s.melody = true
      s.xp += 125
      text = '一只白鹤应声掠起。你循着它振翅的节奏，悟得「鹤凌空」，现在可在空中再借一次力。修为 +125'
    }
    if (text) s.found.push(o.key)
    return text
  }
  use() {
    let p = this.p,
      s = this.save
    if (p.hp === p.max) return '气血充足'
    if (!s.potions) return '回春散用尽了，可向药师购买'
    s.potions--
    p.hp = Math.min(p.max, p.hp + 60)
    return '服用回春散 · 气血恢复'
  }
  collect(o) {
    const s = this.save
    if (s.found.includes(o.key)) return ''
    let text = ''
    if (o.type === 'herb') {
      s.herbs++
      s.xp += 6
      text = '碧心草 +1　修为 +6'
    }
    if (o.type === 'chest') {
      s.xp += 36
      s.coins += 26
      s.potions++
      text = '银钱 +26　回春散 +1　修为 +36'
    }
    if (o.type === 'tablet') {
      s.xp += 80
      text = o.text + '　修为 +80'
    }
    if (o.type === 'box') {
      text = '寻得镖局漆盒，长乐集的何九认得它。'
    }
    if (o.type === 'lore') {
      s.xp += 12
      text = o.text
    }
    if (text) s.found.push(o.key)
    if (s.track === o.key) s.track = null
    return text
  }
  accept(j) {
    const s = this.save
    if (!s.contracts[j.id]) s.contracts[j.id] = 'active'
    s.track = j.id
  }
  handIn(j) {
    const s = this.save
    if (!jobReady(s, j.id) || s.contracts[j.id] !== 'active') return false
    if (j.id === 'herbs') {
      s.herbs -= 3
      s.potions += 2
    }
    if (j.id === 'wine') {
      s.fish--
      s.potions += 1
    }
    s.contracts[j.id] = 'done'
    s.xp += j.xp
    s.coins += j.money
    s.repute += 3
    if (s.track === j.id) s.track = null
    return true
  }
}
