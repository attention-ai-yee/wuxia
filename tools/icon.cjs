const { chromium } = require('playwright-core'),
  fs = require('fs')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await b.newPage()
    await p.goto(require('url').pathToFileURL(require('path').resolve('剑隐千山.html')).href)
    const encoded = await p.evaluate(async () => {
      await document.fonts.load('192px "Ma Shan Zheng"', '剑')
      let c = document.createElement('canvas')
      c.width = c.height = 256
      let x = c.getContext('2d')
      x.beginPath()
      x.roundRect(8, 8, 240, 240, 49)
      const g = x.createLinearGradient(0, 0, 168, 256)
      g.addColorStop(0, '#cc4524')
      g.addColorStop(1, '#791609')
      x.fillStyle = g
      x.fill()
      x.strokeStyle = '#f2c581'
      x.lineWidth = 6
      x.beginPath()
      x.roundRect(19, 19, 218, 218, 38)
      x.stroke()
      x.fillStyle = '#ffedc4'
      x.textAlign = 'center'
      x.font = '183px "Ma Shan Zheng"'
      x.translate(126, 122)
      x.rotate(-0.089)
      x.fillText('剑', 0, 65)
      return c.toDataURL().split(',')[1]
    })
    const png = Buffer.from(encoded, 'base64')
    const h = Buffer.alloc(22)
    h.writeUInt16LE(1, 2)
    h.writeUInt16LE(1, 4)
    h.writeUInt16LE(1, 10)
    h.writeUInt16LE(32, 12)
    h.writeUInt32LE(png.length, 14)
    h.writeUInt32LE(22, 18)
    fs.writeFileSync('src/game.ico', Buffer.concat([h, png]))
  } finally {
    await b.close()
  }
})()
