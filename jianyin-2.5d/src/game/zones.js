// 片区切换与区内中转：走近自动打通，非战斗时可在本图已通的中转点之间快速往来。
import { guideStep } from './directions.js';
import { T } from '../engine/fx.js';
import { TRANSITS, TRANSIT_RULE, zoneAt } from '../data/zones.js';

const OPEN_COL = [.45, .94, .82];
const SHUT_COL = [.82, .76, .58];

export function transitOpen(g, t) {
  return !!(g.map?.safe || t.open || g.save?.flags?.['tr_' + t.id]);
}

export function transitBlocked(g) {
  return !!(
    g.boss ||
    g.escort ||
    g.arena ||
    g.quests?.duel ||
    g.guide?.active ||
    g.foes.some(f => f.aggro && !f.dead)
  );
}

export function stepZones(g, dt, test) {
  const p = g.player;
  const mapId = g.map.id;
  guideStep(g);
  const cur = zoneAt(mapId, p.x, p.z);
  if (cur && g.mapZone?.id !== cur.id) {
    const had = !!g.mapZone;
    g.mapZone = cur;
    if (had && !g.cine && !g.arena) {
      g.zoneBanner = { name: cur.name, t: 0 };
    }
  }
  if (g.zoneBanner) {
    g.zoneBanner.t += dt;
    if (g.zoneBanner.t > 2.6) g.zoneBanner = null;
  }

  const list = TRANSITS[mapId] || [];
  for (const t of list) {
    const d = Math.hypot(p.x - t.x, p.z - t.z);
    if (d <= TRANSIT_RULE.near && !transitOpen(g, t) && !g.arena && !g.guide?.active) {
      (g.save.flags ??= {})['tr_' + t.id] = 1;
      g.toast(`中转点「${t.name}」已打通`, 'gold');
      g.audio.play('good');
      g.persist(true);
    }
    test('transit', t, .2, '区内中转 · ' + t.name);
  }
}

export function openTransit(g, from) {
  if (transitBlocked(g)) {
    g.toast('强敌在侧，暂不能中转');
    return;
  }
  const list = TRANSITS[g.map.id] || [];
  const choices = list
    .filter(t => t.id !== from.id)
    .map(t => (
      transitOpen(g, t)
        ? ['转至 · ' + t.name, () => transitTo(g, t)]
        : [`${t.name}（未到）`, () => g.toast(`「${t.name}」尚未走到过`)]
    ));
  choices.push(['留在此处', null]);
  g.ui.dialogue(
    [{ who: '', say: `身处「${from.name}」，可于本图各中转点间往来。` }],
    choices,
  );
}

export function transitTo(g, t) {
  if (transitBlocked(g)) {
    g.toast('强敌在侧，暂不能中转');
    return false;
  }
  if (!transitOpen(g, t)) {
    g.toast(`「${t.name}」尚未走到过`);
    return false;
  }
  const p = g.player;
  g.ui.fade(true);
  g.place(p, t.x + .4, t.z + .8);
  p.act = null;
  p.kx = p.kz = 0;
  p.vel = 0;
  g.mapZone = zoneAt(g.map.id, p.x, p.z);
  g.zoneBanner = g.mapZone ? { name: g.mapZone.name, t: 0 } : null;
  g.view.look(p.x, p.gy, p.z - 1.6, 0, true);
  g.audio.play('page');
  g.toast(`已转至「${t.name}」`, 'gold');
  g.persist(true);
  setTimeout(() => g.ui.fade(false), 220);
  return true;
}

export function drawTransits(g) {
  const list = TRANSITS[g.map.id] || [];
  if (!list.length) return;
  const v = g.view;
  const fx = g.fx;
  for (const t of list) {
    const open = transitOpen(g, t);
    const y = v.ground(t.x, t.z);
    const col = open ? OPEN_COL : SHUT_COL;
    const pulse = open ? .55 + Math.sin(g.time * 2.6 + t.x) * .12 : .34;
    fx.put(T.RING, t.x, y + .06, t.z, 2.3, 2.3, { color: col, a: pulse, t: .5 });
    fx.put(T.SOFT, t.x, y + .12, t.z, 1.5, 1.5, { color: col, a: open ? .28 : .14 });
    if (open) v.lamp(t.x, t.z, 3.2, col, .28);
  }
}
