import { createActor } from './actor.js'
import { people } from './atlas.js'
const clothes = [
  [0x473c38, 0x805339, 0x332938, 0xd4ad55, 0xb69a60],
  [0x33716e, 0x86b3aa, 0x204553, 0xe5bc86, 0xd7b471],
  [0x36577a, 0x9badb7, 0x152836, 0x6584a7, 0xbba375],
  [0x656738, 0x61764c, 0x393c2d, 0xd19e45, 0xbd8c6a],
  [0xc78340, 0x8a4930, 0x613028, 0x674638, 0xd39e49],
  null,
  [0x6e3041, 0xa34d31, 0x341d29, 0x354344, 0xe3ac61],
  [0x4c596a, 0x715a44, 0x2b3437, 0xd6b886, 0xd5ae70],
  [0xae5366, 0xffc5b4, 0x662e4b, 0xe3d391, 0xc48a61],
  [0x306575, 0x398e82, 0x193245, 0x843223, 0xbca37b],
  [0x3b5265, 0x7dabb4, 0x152937, 0xab4848, 0xc59844],
]

export function resident(scene, i) {
  let o = people[i]
  let a = createActor(scene, o.key === 'master' ? 3 : 0, clothes[i], o.key)
  if (o.key !== 'master') {
    if (a.sword) a.sword.visible = false
    a.root.getObjectByName('Bamboo rain hat').visible = ['boat', 'hermit', 'shop', 'angler'].includes(o.key)
    a.root.getObjectByName('Topknot').visible = !a.root.getObjectByName('Bamboo rain hat').visible
    a.root.scale.setScalar(0.92 + (i % 3) * 0.035)
  }
  return a
}
