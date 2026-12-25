// 打包 src → dist/web；--serve 时监听改动并开本地服务器
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, 'dist/web');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
fs.copyFileSync(path.join(root, 'index.html'), path.join(out, 'index.html'));
fs.copyFileSync(path.join(root, 'style.css'), path.join(out, 'style.css'));
const opts = { entryPoints: [path.join(root, 'src/main.js')], bundle: true, format: 'esm', outfile: path.join(out, 'game.js'), minify: !process.argv.includes('--serve'), target: 'es2022', logLevel: 'info' };
if (process.argv.includes('--serve')) {
  const ctx = await esbuild.context(opts);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: out, port: Number(process.env.PORT || 5180), host: '127.0.0.1' });
  console.log(`剑隐千山 2.5D：http://127.0.0.1:${port}`);
} else await esbuild.build(opts);
