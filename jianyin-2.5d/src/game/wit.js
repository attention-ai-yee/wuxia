// 首领的应对：护体与空门、藏锋、连环、抢药、看破。开关和数值见 src/data/wit.js
import { MODE } from '../data/rules.js';
import { CHAINS, WIT } from '../data/wit.js';

const on = (g, f) => !!f?.boss && !f.dead && g.mode !== MODE[0];
const often = g => g.mode === MODE[2] ? WIT.master : 1;

/** 他正露着空门 */
export const exposed = (g, f) => f.openUntil > g.time;
export const warded = (g, f) => on(g, f) && !exposed(g, f) && !(f.stagger > 0 || f.bind > 0 || f.frozen > 0);

/** 玩家闪过、弹开或架住了这一招。同一招只算一次 */
export function readMove(g, f, move, blocked = false) {
  if (!on(g, f) || !move || move.read) return;
  move.read = true;
  const fresh = !exposed(g, f), W = WIT.ward;
  f.openUntil = Math.max(f.openUntil || 0, g.time + (blocked ? W.block : W.open));
  if (fresh && !blocked) g.text(f.x, (f.gy || 0) + 3.1, f.z, '空门', { c: '#bff4e4' });
}

/** 这一下打在首领身上还剩几成。接着破绽打的收尾不受护体削弱 */
export function softened(g, f, o, link) {
  if (!on(g, f) || o.type === 'dot') return 1;
  const k = stale(g, f, o);
  if (o.payoff || o.ult || link > 1) return k;
  if (exposed(g, f)) return WIT.ward.mul * k;
  if (!warded(g, f)) return k;
  if (!(f.wardNote > g.time)) {
    f.wardNote = g.time + WIT.ward.note;
    g.text(f.x, (f.gy || 0) + 3.1, f.z, '护体', { c: '#cfd8d8' });
  }
  return WIT.ward.take * k;
}

// 按出招的先后记，不按命中先后。剑圈一类久留的武学不会把后出的招挤成重复。
function stale(g, f, o) {
  const src = g.src;
  if (!src?.id || o.echo || o.payoff) return 1;
  const last = f.artSeen;
  if (!last || src.n > last.n) {
    const again = last?.id === src.id && g.time - last.at < WIT.seen.life;
    f.artSeen = { id: src.id, n: src.n, at: g.time, again };
    if (again) g.text(f.x, (f.gy || 0) + 3.5, f.z, '看破', { c: '#e2b0a0' });
  }
  return f.artSeen.id === src.id && f.artSeen.again ? WIT.seen.mul : 1;
}

/** 起手时决定这一招要不要藏一拍 */
export function plan(g, f, a) {
  const H = WIT.hold;
  if (!on(g, f) || !H.kinds.includes(a.m.t)) return;
  if (Math.random() < H.odds[f.phase ? 1 : 0] * often(g)) a.hold = H.time[0] + Math.random() * (H.time[1] - H.time[0]);
}

/** 藏锋期间招式停在举起的那一刻，返回这一帧该走多少 */
export function held(a, dt) {
  if (!(a.hold > 0) || a.t < a.wind - WIT.hold.lead) return dt;
  a.hold -= dt;
  return 0;
}

/** 收招：接下一招，或歇一口气 */
export function follow(g, f, a) {
  const next = CHAINS[f.kind]?.[a.m.t];
  if (!on(g, f)) return;
  if (f.chained) { f.chained = false; f.rest += WIT.chain.rest; return; }
  if (!next || Math.random() > WIT.chain.odds[f.phase ? 1 : 0] * often(g)) return;
  f.link = next;
  f.rest = WIT.chain.gap;
}

/** 该接的招够得着就接，够不着照常选招 */
export function pickMove(g, f, d) {
  if (!on(g, f)) return null;
  const want = f.link, sip = f.sip > g.time;
  f.link = null;
  const names = sip ? WIT.sip.moves : want;
  if (!names) return null;
  const m = f.moves.filter(m => names.includes(m.t) && d < m.range + .8 && d > (m.min || 0));
  if (!m.length) return null;
  f.sip = 0;
  if (want && !sip) f.chained = true;
  return m[Math.random() * m.length | 0];
}

/** 当面服药，等于把破绽卖给他 */
export function sipped(g) {
  for (const f of g.foes) {
    if (!on(g, f) || !f.aggro || f.act || f.stagger > 0 || f.stun > 0) continue;
    if (Math.hypot(f.x - g.player.x, f.z - g.player.z) > WIT.sip.reach || Math.random() > WIT.sip.odds) continue;
    f.sip = g.time + 1.2;
    f.rest = Math.min(f.rest || 0, .12);
  }
}

export const crush = (from, move) => (from?.boss && WIT.crush[move?.m?.t]) || 0;
