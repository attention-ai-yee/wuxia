import assert from 'node:assert/strict'
import { profile, stats, train } from '../src/progression.js'
import {
  towns,
  floorAt,
  jobs,
  objects,
  roadDistance,
  byKey,
  finds,
  camps,
  bridges,
  river,
} from '../src/atlas.js'
import { Journey, jobReady, targetOf } from '../src/journey.js'
const events = [],
  save = profile(),
  d = new Journey(
    save,
    (k) => events.push(k),
    (f) => (f.y = floorAt(f.x, f.z)),
  )
const tick = (seconds, input = {}) => {
  for (let i = 0; i < Math.round(seconds * 100); i++) d.step(0.01, input)
}
assert.equal(d.currentName(), '青溪镇')
for (let i of [10, 9, 11, 7, 5, 3, 1, 8, 6, 4, 2, 0]) {
  const n = towns[i]
  d.teleport(n.x, n.z + 3)
  tick(0.12)
  assert(save.visited.includes(i))
}
assert.equal(save.visited.length, 12)
assert.equal(save.xp, 198)
for (let o of objects) {
  d.teleport(o.x, o.z)
  assert.equal(d.interactable().key, o.key)
  assert(Number.isFinite(d.p.y))
}
for (let b of bridges) for (let x = -12; x < 12; x += 0.23) assert(floorAt(x + river(b), b) > 0.1)
for (let j of jobs) {
  d.accept(j)
  let dest = targetOf(save, j, d.p)
  if (j.id === 'wine') save.fish++
  for (let k = 0; k < 4 && !jobReady(save, j.id); k++) {
    assert.notEqual(d.collect(dest), '')
    assert.equal(d.collect(dest), '')
    dest = targetOf(save, j, d.p)
  }
  assert(jobReady(save, j.id))
  assert(d.handIn(j))
  assert(!d.handIn(j))
}
assert.equal(Object.values(save.contracts).filter((v) => v === 'done').length, 5)
assert.equal(save.repute, 15)
for (let o of finds.filter((o) => o.type === 'chest')) d.collect(o)
assert.equal(save.found.filter((k) => k.startsWith('chest')).length, 12)
d.p.hp = 1
d.use()
assert.equal(d.p.hp, 61)
d.teleport(-10, 50)
d.rest()
assert.equal(d.p.hp, d.p.max)
assert(!save.found.some((k) => k.startsWith('herb')))
assert(train(save, 1, 1))
d.refreshStats()
assert.equal(d.stats.counter, 36)
d.jump()
tick(0.3)
d.jump()
tick(0.55, { glide: true })
assert(d.altitude > 1)
tick(2)
assert.equal(d.altitude, 0)
const c = camps[0]
d.teleport(c.x, c.z + 5)
tick(2.5, { stealth: true })
assert(!d.active)
tick(0.2)
assert(d.active)
tick(4.5, { sprint: true, z: 1 })
assert(!d.active)
assert(events.includes('escape'))
assert(!save.defeated.includes(c.key))
d.teleport(c.x, c.z + 5)
tick(10, { attack: true })
assert(save.defeated.includes(c.key))
assert(!d.active)
d.teleport(78, -128)
d.challenge()
tick(31)
assert(!d.active)
assert(events.includes('rescue'))
assert(d.p.hp > 0)
d.sync()
const loaded = new Journey(
  JSON.parse(JSON.stringify(save)),
  () => {},
  () => {},
)
assert.deepEqual(loaded.save, save)
assert.equal(loaded.p.x, d.p.x)
console.log('12 destinations, 5 commissions, 12 chests, travel, recovery and non-linear encounters passed')
const mirror = byKey('relic0'),
  bag = byKey('relic1'),
  lute = byKey('relic2')
d.rest()
d.relic(mirror, 'moon')
assert(!save.moonArt)
d.rest(true)
assert.equal(save.hour, 20)
d.relic(mirror, 'moon')
assert(save.moonArt)
assert.equal(d.stats.focus, 10)
assert.equal(d.relic(mirror, 'moon'), '')
d.relic(bag, 'return')
assert.equal(save.mercy, 'carry')
assert.equal(d.relic(bag, 'take'), '')
d.relic(lute, '1')
d.relic(lute, '3')
d.relic(lute, '2')
assert(save.melody)
d.jump()
d.jump()
d.jump()
assert.equal(d.jumping, 3)
console.log('Night encounter, choice persistence and extra air step passed')
