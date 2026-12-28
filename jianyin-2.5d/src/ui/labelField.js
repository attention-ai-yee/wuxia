import { LABELS } from '../data/labels.js';
import { clamp } from '../engine/common.js';

// 先留出固定界面和人物，再按距离找空位。只记住本次命中的偏移，新飘字不会把先前的推开。
export class LabelField {
  constructor() {
    this.boxes = [];
    this.offset = new WeakMap();
  }
  reset(w, h, u) {
    if (this.w !== w || this.h !== h || this.u !== u) this.offset = new WeakMap();
    this.boxes.length = 0;
    this.w = w;
    this.h = h;
    this.u = u;
    this.edge = LABELS.margin * u;
    this.end = h - LABELS.bottom * u;
  }
  keep(x, y, width, height) {
    this.boxes.push({ x, y, r: x + width, b: y + height });
  }

  // 同一行只试原位及挡住它的左右边界。离得更远的行不会更好时立即停止。
  fit(x, y, width, height, reach, event) {
    const a = width / 2, b = height / 2, span = reach * this.u;
    const l = Math.max(this.edge + a, x - span), r = Math.min(this.w - this.edge - a, x + span);
    const top = Math.max(this.edge + b, y - span), bottom = Math.min(this.end - b, y + span);
    // 投影无效时不存在可排的行，不能让查找一直走下去。
    if (!(this.u > 0) || !Number.isFinite(l + r + top + bottom) || l > r || top > bottom) return null;
    const prev = event && this.offset.get(event);
    const px = clamp(x + (prev?.x || 0), l, r), py = clamp(y + (prev?.y || 0), top, bottom);
    // 文字已就位时可用掉描边外的留白，避免镜头轻晃就跳到另一侧。
    const pad = prev ? LABELS.inset * this.u : 0;
    const step = (prev ? LABELS.fine : LABELS.step) * this.u;
    let best = Infinity, bx, by;
    for (let i = 0; ; i++) {
      const dy = Math.ceil(i / 2) * step;
      if (dy * dy >= best || dy > Math.max(py - top, bottom - py)) break;
      const cy = i % 2 ? py - dy : py + dy;
      if (cy < top || cy > bottom) continue;
      for (let dir = -1; dir <= 1; dir += 2) {
        let cx = px;
        while (cx >= l && cx <= r) {
          const cost = (cx - px) ** 2 + dy * dy;
          if (cost >= best) break;
          let hit = null;
          for (const q of this.boxes) {
            if (cy + b > q.y + pad && cy - b < q.b - pad && cx + a > q.x + pad && cx - a < q.r - pad) {
              hit = q;
              break;
            }
          }
          if (!hit) {
            best = cost;
            bx = cx;
            by = cy;
            break;
          }
          cx = dir < 0 ? hit.x - a - .5 : hit.r + a + .5;
        }
      }
    }
    if (best === Infinity) return null;
    if (event && (!prev || best > 0)) this.offset.set(event, { x: bx - x, y: by - y });
    this.keep(bx - a, by - b, width, height);
    return { x: bx, y: by };
  }
}
