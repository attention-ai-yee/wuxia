const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('url'),
  { resolve } = require('path')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
  try {
    const page = await b.newPage({ viewport: { width: 1440, height: 810 } })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => console.error('PAGE', e.stack))
    page.on('console', (m) => console.log(m.type(), m.text().slice(0, 800)))
    await page.goto(pathToFileURL(resolve('剑隐千山.html')).href)
    await page.waitForSelector('#loading', { state: 'hidden' })
    const snap = async (n) => {
      await page.waitForTimeout(235)
      await page.screenshot({ path: 'tests/' + n + '.jpg', quality: 92 })
    }
    const go = (k) => page.click('[data-go="' + k + '"]:visible')
    const pos = () => page.evaluate(() => JSON.parse(localStorage.getItem('jianyin-save-v1')))
    const key = (k) => page.keyboard.press(k)
    await snap('title')
    console.time('enter')
    await go('start')
    await page.waitForSelector('#place')
    await snap('town')
    console.timeEnd('enter')
    console.log(
      'FPS',
      await page.evaluate(
        () =>
          new Promise((done) => {
            let i = 0,
              start = performance.now()
            function f(t) {
              if (t - start > 1300) done((i * 1000) / (t - start))
              else {
                i++
                requestAnimationFrame(f)
              }
            }
            requestAnimationFrame(f)
          }),
      ),
    )
    await key('m')
    await snap('map')
    await key('m')
    await key('b')
    await snap('book')
    await key('b')
    await page.keyboard.down('w')
    await page.waitForTimeout(1300)
    await page.keyboard.up('w')
    await snap('inn')
    await key('e')
    await snap('talk')
    console.log(await pos())
  } finally {
    await b.close()
  }
})()
