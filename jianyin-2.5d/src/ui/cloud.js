// 云存档窗口：看存档码、换存档码
import { show } from '../game/cloud.js';

const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const SAY = { bad: '存档码是十六个字母和数字，再核对一下。', fail: '连不上云端，存档码没有换，稍后再试。' };

export function cloudWin(ui) {
  const c = ui.cloud, box = make('div', '', 'cloud'), note = make('p', c.state === 'fail' ? '刚才没连上云端，进度先留在这台电脑上，连上后会自动补传。' : '', 'dim');
  if (c.code) {
    const row = make('div', '', 'cloud-row'), copy = make('button', '复制');
    copy.onclick = async () => { try { await navigator.clipboard.writeText(show(c.code)); copy.textContent = '已复制'; } catch { note.textContent = '浏览器不让复制，请手抄一下。'; } };
    row.append(make('b', show(c.code)), copy);
    box.append(make('p', '这是你的存档码。换电脑时输入它，就能接着玩。知道它的人都能读写你的存档，别发给别人。'), row);
  } else box.append(make('p', '开始旅程后会自动生成一串存档码，进度随之存到云端。'));
  const line = make('div', '', 'cloud-row'), input = make('input'), go = make('button', '用这个存档码', 'ghost');
  input.placeholder = 'XXXX-XXXX-XXXX-XXXX'; input.maxLength = 24; input.spellcheck = false; input.setAttribute('aria-label', '存档码');
  input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go.click(); };
  go.onclick = async () => {
    go.disabled = true; note.textContent = '正在核对……'; const r = await c.use(input.value); go.disabled = false;
    if (r !== 'ok') { note.textContent = SAY[r]; return; }
    ui.showTitle(); cloudWin(ui);
  };
  line.append(input, go);
  box.append(make('h3', '换成另一串存档码'), make('p', '同一格两边都有行迹时，留较新的那份。', 'dim'), line, note);
  ui.frame('云存档', box, 'narrow');
}
