import { DETAIL, STRIDE, TRAIL } from '../data/hero-motion.js';

// 手位、背带与渲染都从这一张画格取。接步时沿用原本的逻辑帧号和判定时刻。
export function heroFrame(sheet,f,pose) {
  if (pose?.relaxed) f+=TRAIL.stride-STRIDE.side[0];
  const dir=pose?.oblique;
  const transfer=pose?.transfer;
  if (transfer) {
    const links=sheet.links[dir||pose.dir][+(f<TRAIL.stride)];
    if (transfer.change!==undefined) return links.change[transfer.change];
    return links.stop[transfer.stop][transfer.part];
  }
  const row=sheet.oblique?.[dir]?.[f]||sheet.cels?.[f];
  if (!row) return;
  if (row.length===1) return row[0];
  return row[pose?.part ?? (row.length===DETAIL.parts ? row.length/2 : 0)];
}
