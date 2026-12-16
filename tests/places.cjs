const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('url'),
  { resolve } = require('path')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
  try {
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => console.error('PAGE', e.stack))
    page.on('console', (m) => console.log(m.type(), m.text().slice(0, 800)))
    await page.goto(pathToFileURL(resolve('剑隐千山.html')).href)
    await page.waitForSelector('#loading', { state: 'hidden' })
    let views = [
      ['bridge', 11, 25, 1.571],
      ['market', 93, 40, 0, 20],
      ['bamboo', -91, 15, 0],
      ['waterfall', -125, -76, 0],
      ['snowpeak', 78, -121, 0],
      ['ferry', 42, 113, -0.93],
      ['plum', -101, 116, 0],
      ['monastery', -48, -106, 0],
      ['bandits', 143, -24, 0],
      ['fishing', 127, 123, Math.PI],
    ]
    for (let [name, x, z, yaw, hour = 10] of views) {
      await page.goto('about:blank')
      await page.addInitScript(
        (init) =>
          location.hash === '#' + init.name &&
          localStorage.setItem(
            'jianyin-save-v1',
            JSON.stringify({
              selected: [0, 0],
              rank: [
                [0, 0, 0],
                [0, 0, 0],
              ],
              xp: 0,
              started: true,
              ...init,
            }),
          ),
        { x, z, yaw, hour, name },
      )
      await page.goto(pathToFileURL(resolve('剑隐千山.html')).href + '#' + name)
      await page.click('[data-go=start]')
      await page.waitForSelector('#place')
      await page.waitForTimeout(460)
      await page.screenshot({ path: 'tests/' + name + '.jpg', quality: 93 })
      console.log(name, await page.locator('#place').textContent())
    }
  } finally {
    await b.close()
  }
})()
