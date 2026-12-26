// npm test：先核对剧情与地图数据，再用无头浏览器跑系统检查（需要先 npm run build，并装有 playwright）
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), web = path.join(root, 'dist', 'web');
const { MAP_IDS, makeMap } = await import('../src/data/maps.js');
const { MAIN, NPC, BOSS } = await import('../src/data/story.js');
const { FOES } = await import('../src/data/foes.js');
const { HERBS, ORES, HERB_MAP, FORGE_MATS, ORE_DROP, ORE_SHOP } = await import('../src/data/materials.js');
const { RESO, SKILLS, INNER } = await import('../src/data/arts.js');
let fail = 0; const report = (name, bad) => { console.log(`${bad.length ? '✗' : '✓'} ${name}${bad.length ? '\n    ' + bad.join('\n    ') : ''}`); if (bad.length) fail++; };

const bad = [], maps = Object.fromEntries(MAP_IDS.map(id => [id, makeMap(id)]));
for (const [id, m] of Object.entries(maps)) for (const e of m.exits) if (!maps[e.to]) bad.push(`${id} 的出口指向不存在的 ${e.to}`); else if (!maps[e.to].exits.some(b => b.to === id)) bad.push(`${id} → ${e.to} 没有回程`);
MAIN.forEach((s, i) => { const m = maps[s.map]; if (!m) bad.push(`第 ${i} 步地图不存在`); else if (s.type === 'talk' && !(NPC[s.to] && m.npcs.some(n => n.id === s.to))) bad.push(`第 ${i} 步找不到 ${s.to}`); else if (s.type === 'boss' && !(FOES[s.to] && BOSS[s.to] && m.boss?.kind === s.to)) bad.push(`第 ${i} 步没有首领 ${s.to}`); else if (s.type === 'herb' && m.herbs.length < s.n) bad.push(`第 ${i} 步草药不够`); });
for (const k in RESO) { const [a, b] = k.split('+'); if (!INNER[a] || !SKILLS[b]) bad.push(`共鸣 ${k} 指向不存在的武学`); }
for (const m of new Set([...Object.values(maps).map(m => m.music), 'encounter', 'summit'])) if (!fs.existsSync(path.join(root, 'assets', 'audio', m + '.mp3'))) bad.push(`缺少配乐 ${m}`);
report('剧情与地图数据', bad);

const have = new Set(fs.readFileSync(path.join(root, 'tools', 'glyphs.txt'), 'utf8')), text = fs.readdirSync(path.join(root, 'src'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(root, 'src', f), 'utf8')).join('') + fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const lack = [...new Set(text)].filter(c => c > '~' && !have.has(c)); report('字库', lack.length ? [`字体里没有这些字：${lack.join('')}，请运行 python tools/fonts.py`] : []);

const { ICON_IDS } = await import('../src/ui/icon-map.js'), { REMEDIES } = await import('../src/data/medicine.js'), { GEAR } = await import('../src/data/gear.js');
report('图标', [...Object.keys(SKILLS), ...Object.keys(INNER), ...Object.keys(REMEDIES).map(k => 'med_' + k), ...Object.values(GEAR).flat().map(q => q.icon), ...Object.keys(HERBS).map(k => 'herb_' + k), ...Object.keys(ORES).map(k => 'ore_' + k)].filter(k => !ICON_IDS.includes(k)).map(k => `${k} 没有图标，请在 tools/icons.mjs 里画一个`));
const { cloud } = await import('./cloud.mjs'); report('云存档', await cloud());

let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('未安装 playwright，跳过浏览器检查'); process.exit(fail ? 1 : 0); }
if (!fs.existsSync(path.join(web, 'game.js'))) { console.log('请先运行 npm run build'); process.exit(1); }
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = /^\/(?:systems|case-[a-z-]+)\.js$/.test(u) ? path.join(root, 'tests', u.slice(1)) : path.join(web, path.normalize(u === '/' ? '/index.html' : u)); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/#manual`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async () => { const p = await browser.newPage({ viewport: { width: 640, height: 360 } }); p.errs = []; await p.exposeFunction('__setViewport', (width, height) => p.setViewportSize({ width, height })); p.on('console',m=>{ if(m.text().match(/^(精英|难度|两种打法|门派强弱|六派实战|脚步)/)) console.log(m.text()); }); p.on('pageerror', e => p.errs.push('脚本报错：' + e.stack.slice(0, 400))); await p.goto(url); await p.waitForFunction('window.__jy', null, { timeout: 120000 }); return p; };
const names = await (async () => { const p = await open(), n = await p.evaluate(async () => Object.keys((await import('/systems.js')).tests)); await p.close(); return n; })();
const only = process.argv.slice(2), queue = names.filter(n => !only.length || only.some(o => n.includes(o)));
await Promise.all(Array.from({ length: process.env.CI ? 2 : 3 }, (_, i) => i).map(async () => { while (queue.length) { const n = queue.shift(), p = await open(); let r; try { r = await p.evaluate(async n => { const v = await (await import('/systems.js')).tests[n](); return v; }, n); } catch (e) { r = [e.message.slice(0, 500)]; } report(n, [...r, ...p.errs]); await p.close(); } }));
await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
