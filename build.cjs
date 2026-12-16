const fs = require('fs'),
  esbuild = require('esbuild')
const get = (p) => fs.readFileSync(p, 'utf8'),
  dir = 'dist/JianYin/resources/app/'
fs.mkdirSync(dir, { recursive: true })
const font = 'node_modules/@fontsource/ma-shan-zheng/'
let css = get(font + '400.css').replace(
  /url\(([^)]+\.woff2)\) format\('woff2'\), [^;]+/g,
  (_, f) =>
    'url(data:font/woff2;base64,' + fs.readFileSync(font + f).toString('base64') + ') format("woff2")',
)
let script = esbuild.buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  target: 'chrome110',
  legalComments: 'none',
}).outputFiles[0].text
let html = get('src/index.html')
  .replace('/*style*/', () => css + get('src/style.css'))
  .replace('/*script*/', () => script.replaceAll('</script', '<\\/script'))
html = html.replace(
  '<title>',
  () =>
    '<link rel="icon" href="data:image/x-icon;base64,' +
    fs.readFileSync('src/game.ico').toString('base64') +
    '"><title>',
)
html = html.replace(
  '</body>',
  () =>
    '<!--\n' +
    (get(font + 'LICENSE') + '\n' + get('node_modules/three/LICENSE')).replaceAll('--', '—') +
    '\n--></body>',
)
fs.writeFileSync(dir + 'index.html', html)
fs.writeFileSync('剑隐千山.html', html)
fs.copyFileSync('desktop.cjs', dir + 'desktop.cjs')
fs.copyFileSync('src/game.ico', dir + 'game.ico')
fs.writeFileSync(
  dir + 'package.json',
  JSON.stringify({ name: 'jianyin', version: '1.1.0', main: 'desktop.cjs' }),
)
fs.writeFileSync(
  'dist/JianYin/ThirdParty.txt',
  get(font + 'LICENSE') + '\n' + get('node_modules/three/LICENSE'),
)
console.log('Offline game built', html.length)
