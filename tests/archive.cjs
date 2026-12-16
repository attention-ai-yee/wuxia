const { _electron } = require('playwright-core')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'jianyin-archive-'))
;(async () => {
  const file = path.resolve('dist/剑隐千山-Windows-x64.zip')
  execFileSync('python', ['-m', 'zipfile', '-e', file, tmp])
  const exe = path.join(tmp, '剑隐千山', '剑隐千山.exe')
  const app = await _electron.launch({
    executablePath: exe,
    env: { ...process.env, JIANYIN_TEST: '1' },
    args: ['--user-data-dir=' + path.join(tmp, 'test-profile')],
  })
  try {
    const page = await app.firstWindow()
    await page.waitForSelector('#loading', { state: 'hidden' })
    await page.click('[data-go="start"]:visible')
    await page.waitForSelector('#place')
    await page.waitForSelector('#hud:visible')
    console.log('Extracted game launched and entered the open valley', await page.title())
  } finally {
    await app.close()
  }
  if (tmp.startsWith(path.join(require('os').tmpdir(), 'jianyin-archive-')))
    fs.rmSync(tmp, { recursive: true, maxRetries: 5 })
})()
