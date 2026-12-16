const { chromium, _electron } = require('playwright-core')
const { pathToFileURL } = require('url'),
  { resolve, join } = require('path'),
  fs = require('fs'),
  assert = require('assert/strict'),
  os = require('os')
const desktop = process.argv.includes('--desktop')
;(async () => {
  const data = fs.mkdtempSync(join(os.tmpdir(), 'jianyin-test-'))
  const app = desktop
    ? await _electron.launch({
        env: { ...process.env, JIANYIN_TEST: '1' },
        executablePath: resolve('dist/JianYin/剑隐千山.exe'),
        args: ['--user-data-dir=' + data],
      })
    : await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
  try {
    const page = desktop
      ? await app.firstWindow()
      : await app.newPage({ viewport: { width: 1440, height: 810 } })
    page.setDefaultTimeout(14000)
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e)
      console.error(e.stack)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 700))
    })
    if (!desktop) await page.goto(pathToFileURL(resolve('剑隐千山.html')).href)
    await page.waitForSelector('#loading', { state: 'hidden' })
    await page.evaluate(() => document.fonts.ready)
    const go = (k) =>
      page
        .locator('[data-go="' + k + '"]:visible')
        .first()
        .click({ timeout: 5200 })
    const key = (k) => page.keyboard.press(k)
    const snap = async (n) => {
      await page.waitForTimeout(220)
      await page.screenshot({ path: 'tests/' + n + '.jpg', quality: 92 })
    }
    const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('jianyin-save-v1')))
    console.log(
      'GPU',
      await page.evaluate(() => {
        let gl = document.querySelector('#world').getContext('webgl2')
        return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
      }),
    )
    const perf = () =>
      page.evaluate(
        () =>
          new Promise((done) => {
            let i = 0,
              first = performance.now()
            function f(t) {
              if (t - first > 1200) done(Math.round((i * 1000) / (t - first)))
              else {
                i++
                requestAnimationFrame(f)
              }
            }
            requestAnimationFrame(f)
          }),
      )
    console.log('Title FPS', await perf())
    await snap(desktop ? 'desktop' : 'title')
    await go('settings')
    await go('quality')
    await go('quality')
    await go('quality')
    await go('back')
    await go('look')
    await go('nextModel')
    await go('nextModel')
    await go('nextModel')
    await snap('boss')
    await go('back')
    await go('learn')
    await go('equip11')
    await go('equip10')
    await go('start')
    await page.waitForSelector('#place')
    console.log('Town FPS', await perf())
    await key('Escape')
    await go('settings')
    await go('back')
    await go('resume')
    await snap('qingxi')
    async function moveTo(x, z) {
      for (let i = 0; i < 9; i++) {
        await key('m')
        let a = await save()
        await key('m')
        let dx = x - a.x,
          dz = z - a.z
        if (Math.abs(dx) < 0.68 && Math.abs(dz) < 0.68) return
        let ux = Math.abs(dx) > Math.abs(dz),
          k = ux ? (dx > 0 ? 'd' : 'a') : dz > 0 ? 's' : 'w'
        let l = Math.abs(ux ? dx : dz)
        if (l > 5) await page.keyboard.down('Shift')
        await page.keyboard.down(k)
        await page.waitForTimeout((l * 1000) / (l > 5 ? 10.64 : 5.95))
        await page.keyboard.up(k)
        await page.keyboard.up('Shift')
      }
      throw Error('Could not walk to ' + [x, z] + '; saved at ' + JSON.stringify(await save()))
    }
    await moveTo(-10, 44)
    await key('e')
    await go('buy')
    assert.equal((await save()).potions, 4)
    await go('resume')
    await moveTo(-10, 31)
    await key('e')
    await go('accept:letter')
    assert.equal((await save()).contracts.letter, 'active')
    await moveTo(-10, 25)
    await moveTo(11, 25)
    await page.mouse.move(220, 300)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(469, 300)
    await page.mouse.up({ button: 'right' })
    await snap('crossing')
    await key('q')
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    await page.waitForFunction(() => document.getElementById('place')?.textContent === '长乐集', null, {
      timeout: 13000,
    })
    await page.waitForTimeout(2370)
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
    await key('m')
    let state = await save()
    console.log('Walk from Qingxi village via main bridge', state.x, state.z, state.visited)
    assert(state.visited.includes(5))
    assert(state.x > 78)
    await go('select:0')
    await go('warp:0')
    await key('b')
    await snap('journal')
    await key('b')
    await key('t')
    await go('equip02')
    await go('back')
    await key('Escape')
    await go('home')
    await page.reload()
    await page.waitForSelector('#loading', { state: 'hidden' })
    await go('start')
    await page.waitForSelector('#place')
    state = await save()
    assert.equal(state.selected[0], 2)
    assert.equal(state.contracts.letter, 'active')
    assert(Math.hypot(state.x + 10, state.z - 45.33) < 1)
    await key('Space')
    await page.waitForTimeout(170)
    await page.keyboard.down('Space')
    await snap('jump')
    await page.keyboard.up('Space')
    await key('Escape')
    await go('home')
    assert.deepEqual(errors, [])
    console.log('Travel, NPCs, map, inventory, martial arts and save/load passed')
  } finally {
    await app.close()
    if (data.startsWith(join(os.tmpdir(), 'jianyin-test-')))
      fs.rmSync(data, { recursive: true, maxRetries: 5 })
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
