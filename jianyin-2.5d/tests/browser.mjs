import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = fileURLToPath(new URL('./', import.meta.url));
const web = fileURLToPath(new URL('../dist/web/', import.meta.url));
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp',
  '.png': 'image/png', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg',
};

// 三种入口共用一个本地监听端口。另一轮还没关完时，不再启动第二个 Chromium。
export async function withBrowser(run) {
  const { chromium } = await import('playwright');
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/favicon.ico') return res.writeHead(204).end();
      const item = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
      const base = /^(?:systems|case-[a-z-]+)\.js$/.test(item) ? dir : web;
      const filename = path.resolve(base, item);
      if (!filename.startsWith(base)) return res.writeHead(403).end();
      const data = await readFile(filename);
      res.writeHead(200, { 'Content-Type': types[path.extname(filename)] || 'application/octet-stream' });
      res.end(data);
    } catch { res.writeHead(404).end(); }
  });
  let browser;
  try {
    await new Promise((resolve, reject) => {
      server.once('error', e => reject(e.code === 'EADDRINUSE'
        ? new Error('浏览器检查已在运行或本机 15180 端口正被占用。请等当前检查结束。') : e));
      server.listen(+process.env.JY_PORT || 15180, '127.0.0.1', resolve);
    });
    // 桌面实测可选本机显卡。自动检查仍用固定的软件渲染器。
    const gpu = process.env.JY_GPU === 'native' ? ['--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
    browser = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', ...gpu] });
    return await run(browser, 'http://127.0.0.1:' + server.address().port + '/#manual');
  } finally {
    try { await browser?.close(); }
    finally { if (server.listening) await new Promise(resolve => server.close(resolve)); }
  }
}

export function withGame(run, options) {
  return withGames([run], options);
}

// 一次手工验收可以点名多个场景。每页仍有独立的设置和存档。
export async function withGames(runs, options = {}) {
  if (!runs.length) return;
  return withBrowser(async (browser, url) => {
    for (const run of runs) {
      const page = await browser.newPage({ viewport: { width: 1024, height: 600 }, ...options });
      try {
        const errors = [];
        page.on('pageerror', e => errors.push(e.stack || e.message));
        page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
        const check = () => { if (errors.length) throw new Error(errors.join('\n')); };
        await page.goto(url);
        await page.waitForFunction(() => window.__jy || document.querySelector('.boot p'), null, { timeout: 60000 });
        check();
        await run(page, check);
        check();
      } finally {
        await page.close();
      }
    }
  });
}
