// 打包桌面版：node tools/package.mjs [平台] [架构]，默认 win32 x64
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const [platform = 'win32', arch = 'x64'] = args.filter(a => !['--versioned', '--no-shortcut'].includes(a));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const stage = path.join(root, 'dist', 'stage'), out = path.join(root, 'dist', 'desktop', args.includes('--versioned') ? pkg.version : '');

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

// 打包成功后再更新本机入口，普通目录和版本号目录共用一个快捷方式。
if (process.platform === 'win32' && platform === 'win32' && !args.includes('--no-shortcut')) {
  const exe = path.join(made[0], pkg.productName + '.exe');
  const powershell = path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  execFileSync(powershell, [
    '-NoProfile', '-NonInteractive', '-File', path.join(root, 'tools', 'desktop-shortcut.ps1'),
    '-Executable', exe,
  ], { windowsHide: true, stdio: 'inherit' });
}
