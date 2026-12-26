// 敌人绕路：以主角为中心铺一张小格网，按离主角的步数往回走。直路走得通时不用它
import { clamp } from '../engine/common.js';

export const GRID_STEP = .8;
const S = GRID_STEP, R = 22, N = R * 2 + 1, FAR = 9999;
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class Paths {
  constructor(game) { this.g = game; this.cells = new Map(); this.dist = new Int16Array(N * N); this.queue = new Int32Array(N * N); this.t = -1; }

  /** 换图时清掉旧格子 */
  reset() { this.cells.clear(); this.t = -1; }

  /** 某格的地面高度；站不住人就是 null */
  cell(i, j) {
    const k = i * 1000 + j; let v = this.cells.get(k);
    if (v === undefined) {
      const x = i * S, z = j * S, [px, pz] = this.g.tryPos({ rad: .4 }, x, z);
      v = this.g.walkable(x, z) && Math.hypot(px - x, pz - z) < .3 && NEAR.every(([a, b]) => !(this.g.map.rise?.(x + a * .55, z + b * .55) > .4)) ? this.g.view.ground(x, z) : null;
      this.cells.set(k, v);
    }
    return v;
  }

  flood() {
    const p = this.g.player, ci = this.ci = Math.round(p.x / S), cj = this.cj = Math.round(p.z / S), { dist, queue } = this;
    dist.fill(FAR); let head = 0, tail = 0;
    const at = (i, j) => (i - ci + R) * N + j - cj + R;
    // 主角可能贴着墙，把四邻也当起点
    for (const [di, dj] of [[0, 0], ...NEAR]) { dist[at(ci + di, cj + dj)] = 0; queue[tail++] = at(ci + di, cj + dj); }
    while (head < tail) {
      const c = queue[head++], a = (c / N | 0), b = c % N, y = this.cell(a - R + ci, b - R + cj) ?? p.gy;
      for (const [di, dj] of NEAR) {
        const i = a + di, j = b + dj; if (i < 0 || j < 0 || i >= N || j >= N || dist[i * N + j] !== FAR) continue;
        const h = this.cell(i - R + ci, j - R + cj); if (h === null || Math.abs(h - y) > .72) continue;
        dist[i * N + j] = dist[c] + 1; queue[tail++] = i * N + j;
      }
    }
  }

  /** 两点之间能不能直着走过去 */
  clear(ax, az, bx, bz) {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / S); let y = this.g.view.ground(ax, az);
    for (let k = 1; k < n; k++) {
      const h = this.cell(Math.round((ax + (bx - ax) * k / n) / S), Math.round((az + (bz - az) * k / n) / S));
      if (h === null || Math.abs(h - y) > .9) return false; y = h;
    }
    return true;
  }

  /** f 该往哪个方向走才能到主角身边；直路通时返回 null */
  steer(f, dt) {
    f.pathT = (f.pathT ?? 0) - dt;
    if (f.pathT <= 0) { f.pathT = .25 + Math.random() * .1; f.detour = !this.clear(f.x, f.z, this.g.player.x, this.g.player.z); }
    if (!f.detour) return null;
    const now = this.g.time; if (this.t < 0 || now - this.t > .3 || now < this.t) { this.flood(); this.t = now; }
    const i = Math.round(f.x / S) - this.ci + R, j = Math.round(f.z / S) - this.cj + R;
    if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) return null;
    // 往前看三格，走起来不会一格一拐
    let a = i, b = j;
    for (let k = 0; k < 3; k++) {
      let best = k || this.dist[a * N + b] !== FAR ? this.dist[a * N + b] : FAR, to = null;
      for (const [di, dj] of NEAR) { const c = clamp(a + di, 0, N - 1), d = clamp(b + dj, 0, N - 1), v = this.dist[c * N + d]; if (v < best) { best = v; to = [c, d]; } }
      if (!to) break; [a, b] = to;
    }
    if (a === i && b === j) return null;
    return Math.atan2((b - R + this.cj) * S - f.z, (a - R + this.ci) * S - f.x);
  }
}
