import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const web = fileURLToPath(new URL('../dist/web/', import.meta.url));
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp',
  '.png': 'image/png', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg',
};

export async function withGame(run, options = {}) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/favicon.ico') return res.writeHead(204).end();
      const item = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
      const filename = path.resolve(web, item);
      if (!filename.startsWith(web)) return res.writeHead(403).end();
      const data = await readFile(filename);
      res.writeHead(200, { 'Content-Type': types[path.extname(filename)] || 'application/octet-stream' });
      res.end(data);
    } catch { res.writeHead(404).end(); }
  });
  let browser;
  try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    browser = await chromium.launch({
      args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    const page = await browser.newPage({ viewport: { width: 1024, height: 600 }, ...options });
    const errors = [];
    page.on('pageerror', e => errors.push(e.stack || e.message));
    page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
    const check = () => { if (errors.length) throw new Error(errors.join('\n')); };
    await page.goto('http://127.0.0.1:' + server.address().port + '/#manual');
    await page.waitForFunction(() => window.__jy || document.querySelector('.boot p'), null, { timeout: 60000 });
    check();
    await run(page, check);
    check();
  } finally {
    await browser?.close();
    server.close();
  }
}
