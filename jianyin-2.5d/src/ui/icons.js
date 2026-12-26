// 图标：一张图集，上半是亮的，下半是同一顺序的暗的。画布界面和网页窗口共用
import { at } from '../engine/files.js';
import { ICON_CELL, ICON_COLS, ICON_IDS, ICON_ROWS } from './icon-map.js';

const src = at('assets/ui/icons.webp'), atlas = new Image();
atlas.src = src;
/** 载入画面等它，进游戏时图标已经在了 */
export const iconsReady = atlas.decode();
export const hasIcon = id => ICON_IDS.includes(id);
const FLASH = .45; // 冷却好的一瞬闪亮多久

export function iconHtml(id) {
  const i = ICON_IDS.indexOf(id), x = i % ICON_COLS / (ICON_COLS - 1), y = Math.floor(i / ICON_COLS) / (ICON_ROWS * 2 - 1);
  return `<span class="ic" style="background-image:url(${src});background-size:${ICON_COLS * 100}% ${ICON_ROWS * 200}%;background-position:${x * 100}% ${y * 100}%"></span>`;
}

export class IconBar {
  constructor(g) { this.g = g; this.seen = {}; }
  blit(id, x, y, size, off) {
    const i = ICON_IDS.indexOf(id);
    if (i < 0 || !atlas.naturalWidth) return;
    const row = Math.floor(i / ICON_COLS) + (off ? ICON_ROWS : 0);
    this.g.drawImage(atlas, i % ICON_COLS * ICON_CELL, row * ICON_CELL, ICON_CELL, ICON_CELL, x - size / 2, y - size / 2, size, size);
  }
  /**
   * ready 可以用；left 冷却还剩几成（0 到 1）；key 是格子名，用来记住这一格刚才能不能用。
   * 能用就整块亮起，不能用就暗下去；冷却时亮色从下往上慢慢涨满，涨满那一刻闪一下。
   */
  draw(key, id, x, y, size, { ready = true, left = 0, glow = 0 }, now) {
    const g = this.g, was = this.seen[key];
    if (!was || was.id !== id) this.seen[key] = { id, left, at: -9 };
    else { if (was.left > 0 && left <= 0) was.at = now; was.left = left; }
    const age = now - this.seen[key].at, flash = ready && age >= 0 && age < FLASH ? 1 - age / FLASH : 0;
    const s = size * (1 + flash * .12);
    this.blit(id, x, y, s, !ready);
    if (!ready && left > 0) {
      g.save(); g.beginPath(); g.rect(x - s / 2, y - s / 2 + s * left, s, s * (1 - left)); g.clip();
      g.globalAlpha *= .42; this.blit(id, x, y, s); g.restore();
    }
    const add = Math.max(flash * .85, ready ? .16 + glow : 0);
    if (add > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= add; this.blit(id, x, y, s); g.restore(); }
  }
}
