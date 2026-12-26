// 打包桌面版：node tools/package.mjs [平台] [架构]，默认 win32 x64
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [platform = 'win32', arch = 'x64'] = process.argv.slice(2).filter(a => a !== '--versioned');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const stage = path.join(root, 'dist', 'stage'), out = path.join(root, 'dist', 'desktop', process.argv.includes('--versioned') ? pkg.version : '');

// 只带运行需要的文件，不把源码和依赖装进去
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(path.join(stage, 'dist'), { recursive: true });
fs.cpSync(path.join(root, 'dist', 'web'), path.join(stage, 'dist', 'web'), { recursive: true, filter: f => path.basename(f) !== 'bot.js' });
fs.copyFileSync(path.join(root, 'desktop.cjs'), path.join(stage, 'desktop.cjs'));
fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: pkg.name, productName: pkg.productName, version: pkg.version, description: pkg.description, main: 'desktop.cjs' }));

const made = await packager({
  dir: stage, out, overwrite: true, platform, arch, asar: true, prune: false,
  name: pkg.productName, executableName: pkg.productName, appVersion: pkg.version,
  electronVersion: JSON.parse(fs.readFileSync(path.join(root, 'node_modules', 'electron', 'package.json'), 'utf8')).version,
  icon: path.join(root, 'assets', 'icon.ico'),
  win32metadata: { ProductName: pkg.productName, FileDescription: pkg.description },
});
fs.rmSync(stage, { recursive: true, force: true });
console.log('已生成：' + made.join('\n'));
