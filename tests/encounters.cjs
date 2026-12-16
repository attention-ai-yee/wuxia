const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('url'),
  { resolve } = require('path'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } })
    const page = await ctx.newPage()
    page.setDefaultTimeout(15000)
    let errors = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 600))
    })
    page.on('pageerror', (e) => errors.push(e.stack))
    const url = pathToFileURL(resolve('剑隐千山.html')).href
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('jianyin-save-v1')))
    const key = (k) => page.keyboard.press(k)
    const go = (k) => page.click('[data-go="' + k + '"]:visible')
    const snap = (k) => page.screenshot({ path: 'tests/' + k + '.jpg', quality: 92 })
    await page.addInitScript(() => {
      if (location.hash.length > 1) {
        const init = JSON.parse(decodeURIComponent(location.hash.slice(1)))
        localStorage.setItem(
          'jianyin-save-v1',
          JSON.stringify({
            xp: 0,
            selected: [0, 0],
            rank: [
              [0, 0, 0],
              [0, 0, 0],
            ],
            started: true,
            ...init,
          }),
        )
      }
    })
    async function place(x, z, extra = {}) {
      await page.goto('about:blank')
      await page.goto(url + '#' + encodeURIComponent(JSON.stringify({ x, z, ...extra })))
      await go('start')
      await page.waitForSelector('#place')
    }
    await place(-57, 84)
    await page.waitForSelector('#moves:visible')
    await snap('encounter')
    await page.keyboard.down('s')
    await page.keyboard.down('Shift')
    await page.waitForSelector('#moves', { state: 'hidden', timeout: 4200 })
    await page.keyboard.up('s')
    await page.keyboard.up('Shift')
    await key('Escape')
    assert(!(await state()).defeated.includes('camp0'))
    await go('resume')
    await place(-57, 84)
    await page.waitForSelector('#moves:visible')
    await page.keyboard.down('j')
    await page.waitForTimeout(790)
    await snap('skirmish')
    await page.waitForSelector('#moves', { state: 'hidden' })
    await page.keyboard.up('j')
    assert.deepEqual((await state()).defeated, ['camp0'])
    assert(await page.isVisible('#compass'))
    await place(150, -38, { contracts: { case: 'active' } })
    await page.keyboard.down('z')
    await page.waitForTimeout(1400)
    await key('e')
    await page.keyboard.up('z')
    assert((await state()).found.includes('box0'))
    await place(44, 110, { contracts: { letter: 'active' } })
    await key('e')
    await go('hand:letter')
    assert.equal((await state()).contracts.letter, 'done')
    await snap('letter')
    await go('ferry')
    assert.equal((await state()).x, 11)
    await place(126, 125)
    await key('e')
    await page.waitForSelector('.fishing p')
    await page.waitForFunction(() => document.querySelector('.fishing p').textContent.includes('咬钩'))
    await snap('bite')
    await key('e')
    assert.equal((await state()).fish, 1)
    await place(-83, 5)
    await key('e')
    await go('relic:1')
    await go('relic:3')
    await go('relic:2')
    assert((await state()).melody)
    await go('resume')
    await place(-147, 48, { hour: 21 })
    await key('e')
    await go('relic:moon')
    assert((await state()).moonArt)
    await place(78, -128)
    await key('e')
    await go('challenge')
    await page.waitForSelector('#moves:visible')
    await page.waitForTimeout(1450)
    await snap('duel')
    await page.waitForSelector('#moves', { state: 'hidden', timeout: 37000 })
    await page.waitForTimeout(360)
    assert((await state()).hp > 0)
    assert((await state()).duels === 0)
    assert.deepEqual(errors, [])
    console.log('Flee, victory, sneaking, quest delivery, ferry, fishing, duel and recovery passed')
  } finally {
    await b.close()
  }
})()
