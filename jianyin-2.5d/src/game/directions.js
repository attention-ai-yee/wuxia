// 借用敌人寻路的地形格。玩家可以穿过好几座桥，不能只在脚下的小格网内找。
import { GRID_STEP as S } from './paths.js';
import { ROUTE } from '../data/zones.js';
import { SIDE_RULE } from '../data/side.js';

const key = (i, j) => i * 1000 + j;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function push(heap, p) {
  let k = heap.length;
  while (k > 0) {
    const parent = (k - 1) >> 1;
    if (heap[parent].score <= p.score) break;
    heap[k] = heap[parent];
    k = parent;
  }
  heap[k] = p;
}

function pop(heap) {
  const p = heap[0], last = heap.pop();
  if (!heap.length) return p;
  let k = 0;
  while (2 * k + 1 < heap.length) {
    let next = 2 * k + 1;
    if (next + 1 < heap.length && heap[next + 1].score < heap[next].score) next++;
    if (heap[next].score >= last.score) break;
    heap[k] = heap[next];
    k = next;
  }
  heap[k] = last;
  return p;
}

// 在主角赶路时逐帧找路。武当这样的悬岛，斜走还要保证两侧都有落脚处。
export function* trace(g, from, to, clearPath) {
  const heap = [], best = new Map(), closed = new Set(), floor = (i, j) => g.paths.cell(i, j);
  const a = Math.round(from.x / S), b = Math.round(from.z / S);
  function offer(i, j, cost, prev) {
    const id = key(i, j);
    if (closed.has(id) || (best.has(id) && best.get(id) <= cost)) return;
    const h = floor(i, j);
    if (h === null || (prev && Math.abs(h - prev.h) > ROUTE.maxRise)) return;
    const x = i * S, z = j * S;
    if (clearPath && !clearPath(x,z)) return;
    // 格子站得住，不代表两格之间能过。用和按键走路相同的碰撞与坡度判断，防止抄近路穿过门柱。
    const origin = prev || from;
    const foot = { x: origin.x, z: origin.z, rad: g.player.rad };
    g.move(foot, x - foot.x, z - foot.z);
    if (Math.hypot(foot.x - x, foot.z - z) > .04) return;
    const p = { i, j, x: foot.x, z: foot.z, h, prev, cost, score: cost + ROUTE.weight * Math.hypot(x - to.x, z - to.z) };
    best.set(id, cost);
    push(heap, p);
  }
  offer(a, b, 0, null);
  if (!heap.length) {
    for (let r = 1; !heap.length && r <= 2; r++) {
      for (const [i, j] of neighbors) offer(a + i * r, b + j * r, 0, null);
    }
  }
  let closest = null, gap = Infinity;
  for (let n = 0; heap.length; n++) {
    if (n && n % ROUTE.perFrame === 0) yield;
    const p = pop(heap);
    const id = key(p.i, p.j);
    if (closed.has(id) || best.get(id) < p.cost) continue;
    closed.add(id);
    const left = distance(to, p);
    if (left < gap) { closest = p; gap = left; }
    if (left <= (clearPath ? S*.75 : ROUTE.near)) break;
    for (const [di, dj] of neighbors) {
      const i = p.i + di, j = p.j + dj;
      if (di && dj && (floor(i, p.j) === null || floor(p.i, j) === null)) continue;
      offer(i, j, p.cost + (di && dj ? Math.SQRT2 * S : S), p);
    }
  }
  const line = [];
  if (gap <= ROUTE.closeEnough) for (let p = closest; p; p = p.prev) line.push(p);
  return line.reverse();
}

export function pinZone(g, zone) {
  const was = g.pin;
  g.pin = null;
  g.trail = null;
  if (was?.id === zone.id) { g.toast('已收起路标'); return; }
  const who = zone.guide && g.npcs.find(n => n.talk === zone.guide);
  const xz = who || zone;
  const point = { rad: g.player.rad };
  if (!g.place(point, xz.x, xz.z)) return g.toast('眼下没有落脚处');
  const label = zone.name + (who ? ' · ' + who.name : '');
  g.pin = { id: zone.id, x: point.x, z: point.z, label, talk: who?.talk, tracked: g.save.tracked };
  g.toast('小地图已标出 ' + label, 'gold');
}

// 对话和调查各按能触发的距离收线。普通片区仍按原来的半径。
function arrived(p, target) {
  const reach = target.type === 'place' ? SIDE_RULE.reach : target.talk ? ROUTE.arriveTalk : ROUTE.arrive;
  return distance(p, target) <= reach;
}

export function guideStep(g) {
  const p = g.player;
  if (g.pin && (arrived(p, g.pin) || g.save.tracked !== g.pin.tracked)) g.pin = null;
  if (g.quests.blocked || g.cine || g.guide.active || g.boss) { g.trail = null; return; }
  const aim = g.pin || (g.save.tracked && g.quests.target());
  if (!aim || arrived(p, aim)) { g.trail = null; return; }
  let r = g.trail;
  if (r?.line?.length) {
    let k = r.at;
    for (let j = k + 1; j < Math.min(r.line.length, k + ROUTE.look); j++) {
      if (distance(p, r.line[j]) < distance(p, r.line[k])) k = j;
    }
    r.at = k;
    if (distance(p, r.line[k]) > ROUTE.rejoin) r = null;
  }
  if (!r || distance(r.end, aim) > ROUTE.rejoin || (!r.line?.length && !r.work && distance(r.start, p) > ROUTE.rejoin)) {
    const start = { x: p.x, z: p.z }, end = { x: aim.x, z: aim.z };
    r = g.trail = { start, end, at: 0, work: trace(g, start, end) };
  }
  if (r.work) {
    const part = r.work.next();
    if (part.done) { r.line = part.value; r.work = null; }
  }
}
