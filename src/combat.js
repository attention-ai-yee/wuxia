import { stats } from './progression.js'
const { sin, cos, min, max, hypot, atan2, PI } = Math
export const distance = (p, q) => hypot(p.x - q.x, p.z - q.z)
export const angle = (p, q) => atan2(q.x - p.x, p.z - q.z)
export const delta = (a, b) => atan2(sin(b - a), cos(b - a))
const limit = (n, l, h) => min(h, max(l, n))
export function fighter(id, x, z, index) {
  let hp = [120, 132, 310, 970][id]
  return {
    id,
    x,
    z,
    y: 0,
    index,
    hp,
    max: hp,
    posture: 100,
    a: id ? PI : 0,
    action: '',
    timer: 0,
    elapsed: 0,
    duration: 0,
    cd: 0.74 + index * 0.77,
    dashCD: 0,
    guardCD: 0,
    combo: 0,
    chain: 0,
    run: 0,
    blink: 0,
    death: 0,
    pattern: 0,
    enraged: false,
    shield: false,
    stack: 0,
    nova: false,
  }
}
function set(f, action, t) {
  f.action = action
  f.duration = t
  f.timer = t
  f.elapsed = 0
  f.struck = false
}
function walk(f, a, d) {
  f.x += sin(a) * d
  f.z -= cos(a) * d
}
function clock(f, h) {
  for (let key of ['timer', 'cd', 'chain', 'dashCD', 'guardCD', 'blink']) f[key] = max(0, f[key] - h)
  f.elapsed += h
  f.run = 0
}
export class Duel {
  constructor(save, emit, constrain = () => {}) {
    this.constrain = constrain
    this.damage = 0
    this.dodges = 0
    this.stats = stats(save)
    this.emit = emit
    this.time = 0
    this.hits = 0
    this.best = 0
    this.streak = 0
    this.parries = 0
    let p = (this.p = fighter(0, 0, 5, 0))
    p.hp = p.max = this.stats.hp
    p.qi = 100
    p.focus = 0
    p.next = 0
    this.foes = []
    this.target = null
    this.cool = 0
    this.manualLock = 0
    this.finished = ''
    this.pending = {}
    this.freeze = 0
  }
  alive() {
    return this.foes.filter((e) => e.hp > 0)
  }
  nearest() {
    return this.alive().sort((a, b) => distance(a, this.p) - distance(b, this.p))[0]
  }
  cycle() {
    let list = this.alive()
    this.target = list[(list.indexOf(this.target) + 1) % list.length]
    this.manualLock = this.time + 2.2
  }
  trigger(k) {
    if (k === 'cycle') this.cycle()
    else this.pending[k] = this.time + 0.21
  }
  hurt(e, n, stun, push, a, critical = false) {
    if (e.hp <= 0) return
    let p = this.p
    n = Math.round(n * (e.action === 'broken' ? 1.45 : 1))
    this.damage += min(e.hp, n)
    e.hp = max(0, e.hp - n)
    e.blink = 0.112
    this.hits++
    this.streak = 2.2
    this.best = max(this.best, this.hits)
    this.emit('strike', e, n, critical)
    this.freeze = critical ? 0.067 : 0.033
    walk(e, a, push)
    this.constrain(e)
    if (!e.hp) {
      set(e, 'dead', 1)
      this.emit('kill', e)
      if (this.target === e) this.target = this.nearest()
      return
    }
    if (e.action === 'broken') return
    e.posture = max(0, e.posture - stun)
    if (e.posture === 0) {
      e.nova = false
      e.shield = false
      e.stack = 0
      set(e, 'broken', e.id === 3 ? 1.38 : 1.81)
      this.emit('break', e)
      e.cd = 2.1
    } else if ((critical && e.id !== 3 && e.action !== 'attack') || (e.action === '' && e.id === 1)) {
      set(e, 'hit', 0.24)
      e.cd = max(e.cd, 0.32)
    }
  }
  hitWave() {
    const p = this.p,
      s = this.stats,
      special = p.action === 'ult',
      heavy = p.action === 'heavy',
      end = p.combo === 2
    let range = special ? 8.2 : heavy ? 3.93 : end ? 3.72 : 3.23
    this.emit('slash', p, range, heavy || special)
    let connected = false
    for (let e of this.alive()) {
      let d = distance(p, e)
      if (d > range || (!special && absAngle(p, e) > (heavy ? 1.59 : end ? 2.08 : 1.31))) continue
      if (e.shield && !special && !heavy && absAngle(e, p) < 1.8) {
        e.posture = max(1, e.posture - 3)
        this.emit('deflect', e)
        this.freeze = 0.043
        continue
      }
      if (heavy || special) {
        e.shield = false
        e.stack = 0
      }
      let dmg = special ? 112 : heavy ? 38 * s.heavy + s.extra : [16, 19, 29][p.combo]
      this.hurt(
        e,
        dmg * s.atk,
        special ? 120 : heavy ? s.break : end ? 28 : 13,
        special ? 2.6 : heavy ? 1.13 : end ? 0.88 : 0.22,
        angle(p, e),
        special || heavy || end,
      )
      if (e.id > 1 && e.hp && e.action !== 'broken' && !special && !heavy && ++e.stack >= 2) {
        e.shield = true
      }
      connected = true
    }
    if (connected && !special) {
      p.focus = min(100, p.focus + (heavy ? 18 : end && s.cloud ? 24 : 14))
      p.hp = min(p.max, p.hp + s.heal)
    }
  }
  receive(e) {
    const p = this.p,
      s = this.stats,
      d = distance(e, p)
    this.emit('slash', e, e.range, e.power)
    if (d > e.range || (!e.nova && absAngle(e, p) > (e.power ? 1.96 : 1.4)) || p.action === 'ult') return
    if (p.action === 'dash') {
      this.dodges++
      return
    }
    const guarding = p.action === 'guard' && absAngle(p, e) < 1.94
    if (e.nova && d > 4.8 && guarding && p.elapsed <= s.parry) {
      this.emit('block', p)
      return
    }
    if (guarding && p.elapsed <= s.parry) {
      e.shield = false
      e.stack = 0
      this.parries++
      p.focus = min(100, p.focus + 35 + s.focus)
      p.qi = min(100, p.qi + 24)
      this.hurt(e, s.counter * s.atk, 70, 1, angle(p, e), true)
      this.emit('parry', e)
      this.freeze = 0.105
      return
    }
    let damage = [0, 13, 19, 23][e.id] + (e.power ? 9 : 0)
    if (guarding && p.qi >= 22) {
      p.qi -= 22
      damage = Math.ceil(damage * 0.17)
      this.emit('block', p)
    } else {
      set(p, 'hit', 0.305)
      p.next = 0
      p.guardCD = 0.29
      this.streak = this.hits = 0
      this.freeze = 0.065
    }
    p.hp = max(0, p.hp - damage)
    p.blink = 0.173
    this.emit('wound', p, damage, !guarding)
    walk(p, e.a, guarding ? 0.31 : 0.83)
    if (!p.hp) set(p, 'dead', 1)
  }
  hero(h, input) {
    let p = this.p,
      s = this.stats,
      cmd = this.pending,
      t = this.time
    const { x = 0, z = 0, attack = false, guard = false } = input,
      m = hypot(x, z),
      dir = atan2(x, -z)
    if (!p.timer && p.action !== 'guard') set(p, '', 0)
    if (p.action === 'guard' && !guard) {
      set(p, '', 0)
      p.guardCD = 0.145
    }
    if (!p.chain) p.next = 0
    if (!['guard', 'heavy', 'dash'].includes(p.action)) p.qi = min(100, p.qi + s.regen * h)
    let free =
      !p.action ||
      p.action === 'guard' ||
      ((guard || cmd.heavy >= t) && p.action === 'attack' && p.elapsed > p.duration * 0.58)
    if (cmd.dash >= t && p.qi >= s.dash && !p.dashCD && !['hit', 'ult'].includes(p.action)) {
      delete cmd.dash
      p.qi -= s.dash
      p.dashCD = 0.53
      p.motion = m ? dir : p.a + PI
      set(p, 'dash', 0.315)
      this.emit('dash', p)
    } else if (free) {
      let e = this.target
      let close = this.nearest()
      if (t >= this.manualLock && close && distance(p, close) < 3.6 && (!e || distance(p, e) > 4.5))
        this.target = e = close
      if (e) p.a = angle(p, e)
      if (cmd.ult >= t && p.focus >= 100) {
        delete cmd.ult
        p.focus = 0
        set(p, 'ult', 0.88)
        p.combo = 2
        this.emit('ultimate', p)
      } else if (cmd.heavy >= t && p.qi >= 30) {
        delete cmd.heavy
        p.qi -= 30
        set(p, 'heavy', 0.76)
        p.combo = 2
        p.next = 0
      } else if (guard && p.guardCD === 0) {
        if (p.action !== 'guard') set(p, 'guard', 99)
      } else if (attack || cmd.attack >= t) {
        delete cmd.attack
        p.combo = p.next
        p.next = (p.next + 1) % 3
        p.chain = 0.95
        set(p, 'attack', [0.412, 0.443, 0.588][p.combo] / s.speed)
      } else if (m) {
        p.run = 1
        walk(p, dir, h * (input.speed || 5.94))
        if (!e || distance(p, e) > 5) p.a = dir
      }
    }
    if (p.action === 'dash') {
      walk(p, p.motion, h * 15.8)
      p.run = 1
    }
    if (p.action === 'guard' && m) {
      walk(p, dir, 2.48 * h)
      p.run = 0.45
    }
    if (['attack', 'heavy', 'ult'].includes(p.action)) {
      let k = p.elapsed / p.duration
      if (this.target && k < 0.39 && distance(p, this.target) > 1.56)
        walk(p, p.a, h * (p.action === 'heavy' ? 6 : 4.95))
      if (!p.struck && k >= (p.action === 'heavy' ? 0.51 : 0.405)) {
        p.struck = true
        this.hitWave()
      }
    }
  }
  enemy(e, h) {
    const p = this.p,
      t = this.time,
      d = distance(e, p),
      boss = e.id === 3
    if (!e.hp) {
      e.death += h
      return
    }
    if (!e.timer) {
      if (e.action === 'wind') {
        set(e, 'attack', e.enraged ? 0.39 : 0.51)
      } else {
        if (e.action === 'broken') {
          e.posture = 100
          e.cd = 0.12
          e.shield = e.id > 1
        }
        if (e.action === 'attack') {
          e.cd = boss ? (e.enraged ? 0.26 : 0.57) : 0.93 + e.index * 0.17
          e.nova = false
          if (e.shield && e.stack >= 4) {
            e.shield = false
            e.stack = 0
          }
        }
        set(e, '', 0)
      }
    }
    if (e.action === 'wind') {
      if (e.elapsed < e.duration * 0.55) e.a = angle(e, p)
      return
    }
    if (e.action === 'attack') {
      if (!e.struck) {
        if (!e.nova && d > 1.43) walk(e, e.a, h * (boss ? 9 : 6.2))
        if (e.elapsed >= e.duration * 0.38) {
          e.struck = true
          this.receive(e)
        }
      }
      return
    }
    if (e.action) return
    if (boss && !e.enraged && e.hp <= e.max * 0.5) {
      e.enraged = true
      this.emit('rage', e)
    }
    e.a = angle(e, p)
    let reach = boss ? 4.78 : 3.33
    if (d < reach && !e.cd && !this.cool) {
      e.pattern++
      e.power = e.pattern % 3 === 0 || (boss && e.pattern % 2 === 0)
      e.nova = boss && e.pattern % 3 === 0
      e.range = e.nova ? 6.58 : boss ? 3.97 : e.power ? 3.63 : 2.89
      if (e.nova) {
        e.power = true
        this.emit('nova', e)
      }
      if (e.shield) e.stack++
      set(e, 'wind', (e.nova ? 0.94 : boss ? 0.65 : 0.78) + (e.power ? 0.225 : 0) - (e.enraged ? 0.173 : 0))
      this.cool = 0.69
      this.emit('wind', e)
    } else if (d > reach - 0.59) {
      walk(
        e,
        e.a + (this.foes.length === 3 && e.id === 1 && d > 4 ? (e.index === 2 ? -0.58 : 0.58) : 0),
        h * (boss ? 3.9 : e.id === 1 ? 2.37 : 2.79),
      )
      e.run = 0.75
    } else {
      walk(e, e.a + PI * 0.5 * (e.index % 2 ? 1 : -1), h * 1.08)
      if (d < 1.65) walk(e, e.a, -h * 1.74)
      e.run = 0.29
    }
  }
  step(h, input = {}) {
    if (this.finished) return
    if (this.freeze > 0) {
      this.freeze -= h
      return
    }
    this.time += h
    this.cool = max(0, this.cool - h)
    this.streak = max(0, this.streak - h)
    if (!this.streak) this.hits = 0
    const all = [this.p, ...this.foes]
    for (let f of all) clock(f, h)
    this.hero(h, input)
    for (let e of this.foes) {
      if (this.p.hp) this.enemy(e, h)
    }
    for (let f of all)
      if (f.hp) {
        for (let q of all)
          if (q.hp && q.index > f.index && distance(f, q) < 1.03) {
            let a = angle(f, q),
              d = (1.03 - distance(f, q)) / 2
            walk(f, a, -d)
            walk(q, a, d)
          }
        this.constrain(f)
      }
    if (!this.p.hp) this.finished = 'loss'
  }
}
function absAngle(p, e) {
  return Math.abs(delta(p.a, angle(p, e)))
}
