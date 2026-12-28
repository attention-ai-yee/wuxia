// 战斗界面的底子：墨痕、空格、底栏压暗。每种只画一次，之后整块贴图，不进每帧的开销。
const INK = [26, 20, 15];
export const LINE = 'rgba(214,186,128,.5)';
const made = {};

function sheet(key, w, h, paint) {
  if (made[key]) return made[key];
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  return made[key] = c;
}

/** 按行给不同的收笔位置，边缘像干笔扫过。both 为真时两头都收，用在居中的字下面 */
function stroke(g, w, h, both) {
  const im = g.createImageData(w, h);
  const ease = k => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
  for (let y = 0; y < h; y++) {
    const rough = Math.sin(y * .37) * .5 + Math.sin(y * .93 + 1.7) * .3 + Math.sin(y * 2.3 + .6) * .2;
    const end = .93 + rough * .06;
    const edge = ease(Math.min(y + 1, h - y) / (h * .1));
    for (let x = 0; x < w; x++) {
      const t = x / w, right = ease((end - t) / (both ? .2 : .42));
      const left = both ? ease((t - (1 - end)) / .2) : ease(t / .018);
      const i = (y * w + x) * 4;
      im.data[i] = INK[0]; im.data[i + 1] = INK[1]; im.data[i + 2] = INK[2];
      im.data[i + 3] = 255 * right * left * edge;
    }
  }
  g.putImageData(im, 0, 0);
}

/** 字底下的一道墨 */
export function wash(g, x, y, w, h, alpha = .66, both = false) {
  const im = sheet(both ? 'both' : 'one', 256, 64, (c, a, b) => stroke(c, a, b, both)), was = g.globalAlpha;
  g.globalAlpha = was * alpha;
  g.drawImage(im, x, y, w, h);
  g.globalAlpha = was;
}

/** 空着的格子：和图标同一圈墨边，里面凹下去 */
export function socket(g, x, y, size) {
  g.drawImage(sheet('slot', 128, 128, (c, w) => {
    const box = (m, r) => { c.beginPath(); c.roundRect(m, m, w - m * 2, w - m * 2, r); };
    box(2, 15); c.fillStyle = 'rgba(20,15,11,.9)'; c.fill();
    const l = c.createLinearGradient(0, 0, 0, w);
    l.addColorStop(0, '#211913'); l.addColorStop(.3, '#32271d'); l.addColorStop(1, '#4a3a2a');
    box(8, 10); c.fillStyle = l; c.fill();
    c.strokeStyle = 'rgba(184,148,86,.6)'; c.lineWidth = 2; c.stroke();
    // 上沿的暗影和下沿的受光把它压进去
    c.save(); box(9, 9); c.clip();
    c.strokeStyle = 'rgba(8,5,3,.55)'; c.lineWidth = 9; c.beginPath(); c.moveTo(6, 12); c.lineTo(w - 6, 12); c.stroke();
    c.strokeStyle = 'rgba(232,206,150,.14)'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, w - 12); c.lineTo(w - 14, w - 12); c.stroke();
    c.restore();
    c.translate(w / 2, w / 2); c.rotate(Math.PI / 4);
    c.strokeStyle = 'rgba(201,168,98,.3)'; c.lineWidth = 2; c.strokeRect(-9, -9, 18, 18);
  }), x - size / 2, y - size / 2, size, size);
}

/** 屏幕底边压暗一点，招名、按键和银两才读得清 */
export function foot(g, w, h, height) {
  g.drawImage(sheet('foot', 1, 128, (c, a, b) => {
    const l = c.createLinearGradient(0, 0, 0, b);
    l.addColorStop(0, 'rgba(26,20,15,0)'); l.addColorStop(.45, 'rgba(26,20,15,.26)'); l.addColorStop(1, 'rgba(26,20,15,.7)');
    c.fillStyle = l; c.fillRect(0, 0, a, b);
  }), 0, h - height, w, height);
}

/** 方孔钱，只作银两的记号 */
export function coin(g, x, y, r) {
  g.fillStyle = '#d9b566'; g.strokeStyle = 'rgba(26,20,15,.9)'; g.lineWidth = r * .22;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  const k = r * .34;
  g.fillStyle = '#3a2816'; g.fillRect(x - k, y - k, k * 2, k * 2);
}
