// 日常先跑 test:quick。只有选中界面、画面或音频检查才加载 Playwright 和成品。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { plan, checkPlans } from './plan.mjs';
import { tests, combatTrace } from './systems.js';

const start = performance.now();
const elapsed = from => ((performance.now() - from) / 1000).toFixed(2);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = path.join(root, 'dist', 'web');
const { shard, data, logic, browser } = plan(Object.keys(tests), process.argv.slice(2), process.env);
const prefix = shard ? `第 ${shard.index + 1}/${shard.total} 组，` : '';
console.log(`${prefix}数据 ${data ? 5 : 0} 项，Node ${logic.length} 项，浏览器 ${browser.length} 项`);
if (browser.length && !fs.existsSync(path.join(web, 'game.js'))) throw new Error('成品不存在，请先运行 npm run build');

let fail = 0, total = 0;
function report(name, bad) {
  total++;
  console.log(`${bad.length ? '✗' : '✓'} ${name}${bad.length ? '\n    ' + bad.join('\n    ') : ''}`);
  if (bad.length) fail++;
}

if (data) {
  report('测试分组', checkPlans(Object.keys(tests)));
  const { MAP_IDS, makeMap } = await import('../src/data/maps.js');
  const { MAIN, NPC, BOSS } = await import('../src/data/story.js');
  const { FOES } = await import('../src/data/foes.js');
  const { HERBS, ORES, HERB_MAP, FORGE_MATS, ORE_DROP, ORE_SHOP } = await import('../src/data/materials.js');
  const { RESO, SKILLS, INNER } = await import('../src/data/arts.js');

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
}

async function check(name, run) {
  const from = performance.now();
  try {
    const issues = await run();
    if (!Array.isArray(issues)) throw new Error('检查没有返回问题列表');
    report(name, issues);
  } catch (e) {
    report(name, [String(e.stack || e).slice(0, 700)]);
  }
  console.log(`用时 ${name} ${elapsed(from)} 秒`);
}

if (logic.length) {
  const from = performance.now();
  const { runLogic } = await import('./node-game.mjs');
  for (const name of logic) await check(name, () => runLogic(name));
  console.log('Node 合计 ' + elapsed(from) + ' 秒');
}

if (browser.length) {
  const from = performance.now();
  const expected = browser.includes('战斗对照')
    ? await (await import('./node-game.mjs')).runLogic('战斗对照', combatTrace)
    : null;
  const { withBrowser } = await import('./browser.mjs');
  const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  await withBrowser(async (instance, url) => {
    // 同一台机器同时只开一页。关闭该页的上下文之后才开始下一项。
    for (const name of browser) await check(name, async () => {
      // 人物采样保留原近景的像素密度和原阈值。每档独立建页，不沿用上档行迹和天气。
      const views = name === '人物融入'
        ? [80, 90, 100].map(percent => ({ percent, width: Math.round(64000 / percent), height: Math.round(36000 / percent) }))
        : [{ width: 640, height: 360 }];
      const bad = [];
      for (const { percent, width, height } of views) {
        // 远景阴影中的衣身样本稀疏。提高远景采样的实际像素密度，不降低人物像素数下限。
        const deviceScaleFactor = percent === 80 ? 1.25 : 1;
        const page = await instance.newPage({ viewport: { width, height }, deviceScaleFactor });
        const errors = [];
        if (percent != null) console.log(`人物融入：${percent}% 镜头，${width}×${height}，DPR ${deviceScaleFactor}`);
        try {
          await page.addInitScript(v => { window.__buildVersion = v; }, version);
          await page.exposeFunction('__setViewport', (width, height) => page.setViewportSize({ width, height }));
          page.on('pageerror', e => errors.push('脚本报错：' + String(e.stack || e).slice(0, 400)));
          page.on('console', m => { if (m.text().startsWith('脚步')) console.log(m.text()); });
          await page.goto(url);
          await page.waitForFunction('window.__jy', null, { timeout: 120000 });
          const result = await page.evaluate(async ([n, reference]) =>
            (await import('/systems.js')).tests[n](reference), [name, name === '战斗对照' ? expected : (percent ?? null)]);
          // 软件渲染会攒下没画完的帧。等它画完再关页，不拖住下一项的打开。
          await page.evaluate(() => { const gl = window.__jy.view.r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); });
          bad.push(...[...result, ...errors].map(m => percent == null ? m : `${percent}%：${m}`));
          if (percent != null) console.log(`人物融入：${percent}% ${result.length + errors.length ? '未通过' : '通过'}`);
        } finally {
          await page.close();
        }
      }
      return bad;
    });
  });
  console.log('浏览器合计 ' + elapsed(from) + ' 秒');
}
console.log(`共 ${total} 项，通过 ${total - fail} 项，失败 ${fail} 项，总用时 ${elapsed(start)} 秒`);
process.exitCode = fail ? 1 : 0;
