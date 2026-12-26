// 做网站用的成品：dist/web 的文件改成带内容指纹的名字，页面里附上对照表。由 wrangler.jsonc 送上 Cloudflare
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), web = path.join(root, 'dist/web'), out = path.join(root, 'dist/site');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'f'), { recursive: true });

const put = (name, data) => {
  const ext = path.extname(name), hash = crypto.createHash('sha256').update(data).digest('hex').slice(0, 10);
  const to = `/f/${path.basename(name, ext)}.${hash}${ext}`;
  fs.writeFileSync(path.join(out, to), data);
  return to;
};
const files = {};
for (const e of fs.readdirSync(path.join(web, 'assets'), { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || e.name.endsWith('.txt')) continue;
  const full = path.join(e.parentPath, e.name);
  files[path.relative(web, full).split(path.sep).join('/')] = put(e.name, fs.readFileSync(full));
}
for (const e of fs.readdirSync(path.join(web, 'assets'), { recursive: true, withFileTypes: true })) {
  if (e.isFile() && e.name.endsWith('.txt')) { fs.mkdirSync(path.join(out, 'licenses'), { recursive: true }); fs.copyFileSync(path.join(e.parentPath, e.name), path.join(out, 'licenses', e.name)); }
}
const css = fs.readFileSync(path.join(web, 'style.css'), 'utf8').replace(/url\((assets\/[^)]+)\)/g, (all, name) => {
  if (!files[name]) throw new Error('样式里用到没有的文件 ' + name);
  return `url(${files[name]})`;
});
const style = put('style.css', css), game = put('game.js', fs.readFileSync(path.join(web, 'game.js')));
const page = fs.readFileSync(path.join(web, 'index.html'), 'utf8')
  .replace('href="style.css"', `href="${style}"`)
  .replace('<script type="module" src="game.js">', `<script>FILES=${JSON.stringify(files)};CLOUD=1</script>\n<script type="module" src="${game}">`);
if (!page.includes(style) || !page.includes(game)) throw new Error('页面里没有换上新的文件名');
fs.writeFileSync(path.join(out, 'index.html'), page);
fs.writeFileSync(path.join(out, '_headers'), '/f/*\n  Cache-Control: public, max-age=31536000, immutable\n');
console.log('网站成品已放在 dist/site，共 ' + (Object.keys(files).length + 3) + ' 个文件');
