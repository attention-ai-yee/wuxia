const { chromium } = require('playwright-core'),
  esbuild = require('esbuild'),
  assert = require('node:assert/strict')
const source = `
import * as T from 'three'
import {landscape} from './src/land.js'
import {towns,roads,objects,camps,floorAt,bridges,river} from './src/atlas.js'
const land=landscape(new T.Scene())
let problems=[]
function check(x,z,name){
 let f={x,z}
 land.constrain(f)
 if(Math.hypot(f.x-x,f.z-z)>.09||!Number.isFinite(f.y))problems.push([name,x,z,f.x,f.z])
}
towns.forEach(o=>check(o.x,o.z+3.33,o.name))
objects.forEach(o=>check(o.x,o.z,o.key))
camps.forEach(o=>check(o.x,o.z,o.name))
for(let [j,r] of roads.entries())for(let i=1;i<r.length;i++){
 let [x,z]=r[i-1],[X,Z]=r[i],n=Math.ceil(Math.hypot(X-x,Z-z)*3)
 for(let k=0;k<=n;k++)check(x+(X-x)*k/n,z+(Z-z)*k/n,'road '+j+' segment '+i)
}
window.problems=problems
`
;(async () => {
  let b = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await b.newPage()
    await page.addScriptTag({
      content: esbuild.buildSync({
        stdin: { contents: source, resolveDir: process.cwd() },
        bundle: true,
        write: false,
      }).outputFiles[0].text,
    })
    const bad = await page.evaluate(() => window.problems)
    console.log('Blocked positions', bad.length, bad.slice(0, 30))
    assert.equal(bad.length, 0)
  } finally {
    await b.close()
  }
})()
