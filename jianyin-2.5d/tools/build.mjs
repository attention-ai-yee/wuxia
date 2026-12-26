// 本地预览独立输出，刷新页面时不能改写正在检查或打包的成品。
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const preview = process.argv.includes('--serve');
const out = path.join(root, preview ? 'dist/preview' : 'dist/web');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
fs.copyFileSync(path.join(root, 'index.html'), path.join(out, 'index.html'));
fs.copyFileSync(path.join(root, 'style.css'), path.join(out, 'style.css'));
const opts = { entryPoints: [path.join(root, 'src/main.js')], bundle: true, format: 'esm', outfile: path.join(out, 'game.js'), minify: !preview, target: 'es2022', logLevel: 'info' };
if (preview) {
  for (const name of ['index.html', 'style.css', 'assets/font/noto.woff2', 'assets/font/brush.woff2']) {
    const source = path.join(root, name);
    fs.watchFile(source, { interval: 750 }, stat => {
      if (stat.size) fs.copyFileSync(source, path.join(out, name));
    });
  }
  const ctx = await esbuild.context(opts);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: out, port: Number(process.env.PORT || 5180), host: '127.0.0.1' });
  console.log(`剑隐千山 2.5D：http://127.0.0.1:${port}`);
} else await esbuild.build(opts);
