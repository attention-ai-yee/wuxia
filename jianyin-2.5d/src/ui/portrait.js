import { at } from '../engine/files.js';
// 对话和行囊里的人物大图。单独放一套高清图，不从行走图里放大
const box = {}, FULL = ['doll', 'me'];

/** 取一张大图；没载好先返回空白画布，载好了自己补上 */
const image = id => box[id] ||= (() => { const im = new Image(); im.src = at(`assets/portrait/${id}.webp`); return im; })();
/** 开局后趁空闲先载好，第一次说话就不会闪一下 */
export async function preload(ids) { for (const id of [...FULL, ...ids]) await image(id).decode().catch(() => {}); }

const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** dye 前三位是染色，第四位大于 0 时只染低饱和的衣料，肤色和腰带不动 */
function stain(g, w, h, [r, gg, b, k]) {
  const d = g.getImageData(0, 0, w, h), p = d.data, col = [r, gg, b], q = k ? 1.12 : 1;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const hi = Math.max(p[i], p[i + 1], p[i + 2]) / 255, lo = Math.min(p[i], p[i + 1], p[i + 2]) / 255, m = k ? ease(.32, .16, (hi - lo) / Math.max(hi, .01)) * ease(.22, .5, hi) * k : 1;
    for (let j = 0; j < 3; j++) p[i + j] *= 1 + (col[j] * q - 1) * m;
  }
  g.putImageData(d, 0, 0);
}

export function portrait(id, dye) {
  const im = image(id), c = document.createElement('canvas'), whole = id === 'doll'; [c.width, c.height] = whole ? [436, 972] : [720, 891];
  const draw = () => { const g = c.getContext('2d', { willReadFrequently: !!dye }); g.drawImage(im, 0, 0); if (dye) stain(g, c.width, c.height, dye); };
  if (im.complete && im.naturalWidth) draw(); else im.decode().then(draw, () => {});
  return c;
}
