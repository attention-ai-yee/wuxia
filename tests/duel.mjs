import assert from 'node:assert/strict'
import { Duel, distance, fighter } from '../src/combat.js'
import { profile, train, stats } from '../src/progression.js'
let wins = 0
function simulate(r, i, j, strategy, h = 0.01) {
  const s = profile()
  s.selected = [i, j]
  let events = {},
    d = new Duel(s, (k) => (events[k] = (events[k] || 0) + 1))
  d.foes = [[1, 1], [2, 1, 1], [3]][r].map((id, i) =>
    fighter(id, i === 1 ? 3 : i === 2 ? -3 : 0, -3 - i, i + 1),
  )
  d.target = d.nearest()
  const p = d.p
  for (let n = 0; n < 90 / h && !d.finished && d.alive().length; n++) {
    let e = d.target
    let guard = false
    if (strategy === 'mixed') {
      let wind = d
        .alive()
        .find(
          (q) =>
            ((q.action === 'attack' && !q.struck) || (q.action === 'wind' && q.timer < 0.19)) &&
            distance(q, p) < 5,
        )
      if (wind) {
        guard = wind.action === 'attack'
        if (wind.action === 'wind') d.target = wind
      } else if (p.focus === 100 && distance(p, e) < 7.5) d.trigger('ult')
      else if (e.shield && distance(p, e) < 4.6) d.trigger('heavy')
      d.step(h, { attack: !wind && !e.shield, guard })
    } else d.step(h, { attack: strategy === 'light' })
    for (let f of [p, ...d.foes]) assert(Number.isFinite(f.x + f.z))
    assert(p.qi >= 0 && p.qi <= 100 && p.focus >= 0 && p.focus <= 100)
  }
  return {
    out: d.finished || (!d.alive().length ? 'win' : 'limit'),
    hp: p.hp,
    foes: d.foes.map((e) => e.hp),
    t: d.time.toFixed(1),
    events,
  }
}
for (let r = 0; r < 3; r++) {
  let naive = simulate(r, 0, 0, 'light')
  assert.equal(simulate(r, 0, 0, 'idle').out, 'loss')
  console.log('Encounter', r + 1, 'light only', naive)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      let v = simulate(r, i, j, 'mixed')
      if (v.out === 'win') wins++
      console.log(i, j, v.out, v.hp, v.foes, v.t, v.events.parry)
    }
}
console.log('Mixed victories', wins, '/27')
let s = profile()
assert(!train(s, 0, 1))
s.xp = 999
for (let i = 0; i < 3; i++) assert(train(s, 0, 1))
assert(!train(s, 0, 1))
assert.equal(s.xp, 569)
assert.equal(stats(s).regen, 44)
let d = new Duel(s, () => {})
d.trigger('dash')
d.step(0.01)
assert.equal(d.p.action, 'dash')
assert.equal(d.p.qi, 85)
assert(wins >= 24)
