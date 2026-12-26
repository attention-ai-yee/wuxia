// 竹林之后的敌人配合：不同种类的小兵一绊一重手，均带预兆与闪光，主角可闪避或格挡脱身
import { T } from '../engine/fx.js';
import { FOE_PAIR } from '../data/foes.js';
import { FOE_RULE } from '../data/rules.js';

const MAP_SET = new Set(FOE_PAIR.maps);
const SNARE_SET = new Set(FOE_PAIR.snareKinds);
const HEAVY_SET = new Set(FOE_PAIR.heavyKinds);

const usable = f => !f.dead && !f.hidden && !f.boss && !f.dummy && !f.practice && f.aggro
  && !(f.stagger > 0) && !(f.stun > 0) && !(f.frozen > 0) && !(f.hurt > 0);

/** 开始一轮双兵配合的预备与接应 */
export function stepFoePair(g, dt, beginFn) {
  if (!g.map || !MAP_SET.has(g.map.id) || g.arena || g.guide?.active || g.cine || g.player.hp <= 0) {
    g.foePair = null;
    return;
  }
  g.pairCd = Math.max(0, (g.pairCd || 0) - dt);
  const p = g.player, pair = g.foePair;

  if (pair) {
    const { snarer, heavy } = pair;
    if (pair.stage === 'snare') {
      // 先手在出手前被打断或倒下，取消配合
      if (snarer.dead || !snarer.act || snarer.act.m.t !== 'snare') {
        if (pair.snareAt == null) g.foePair = null;
      }
      return;
    }
    if (pair.stage === 'wait') {
      if (!usable(heavy) || heavy.act || g.time - pair.snareAt > 1.8) {
        g.foePair = null;
        return;
      }
      const d = Math.hypot(p.x - heavy.x, p.z - heavy.z);
      // 距离够了且先手已出，立即起手重手（重手自身预兆 0.68s，确保两招出手间隔 >= 0.65s）
      if (d <= FOE_PAIR.heavyRange && g.time - pair.snareAt >= .08) {
        const ang = Math.atan2(p.z - heavy.z, p.x - heavy.x);
        const heavyMove = {
          t: 'slam', dmg: 1.15, r: FOE_PAIR.heavyRadius,
          wind: Math.max(FOE_RULE.wind, FOE_PAIR.heavyWind), cd: 5, range: FOE_PAIR.heavyRange,
          pairHeavy: true,
        };
        pair.stage = 'heavy';
        beginFn(g, heavy, heavyMove, ang);
      }
      return;
    }
    if (pair.stage === 'heavy') {
      if (heavy.dead || !heavy.act || !heavy.act.m.pairHeavy) g.foePair = null;
      return;
    }
  }

  if (g.pairCd > 0) return;
  const ready = g.foes.filter(f => usable(f) && !f.act);
  if (ready.length < 2) return;

  let pick = null;
  for (const a of ready) {
    if (!SNARE_SET.has(a.kind)) continue;
    const da = Math.hypot(p.x - a.x, p.z - a.z);
    if (da > FOE_PAIR.snareRange) continue;
    for (const b of ready) {
      if (b === a || b.kind === a.kind || !HEAVY_SET.has(b.kind)) continue;
      const db = Math.hypot(p.x - b.x, p.z - b.z);
      if (db <= FOE_PAIR.heavyRange + 2.2) { pick = [a, b]; break; }
    }
    if (pick) break;
  }
  if (!pick) return;

  const [snarer, heavy] = pick;
  const ang = Math.atan2(p.z - snarer.z, p.x - snarer.x);
  const snareMove = {
    t: 'snare', dmg: .45, r: 1.5, wind: Math.max(FOE_RULE.wind, FOE_PAIR.snareWind),
    cd: 5, range: FOE_PAIR.snareRange, pair: true,
  };
  g.pairCd = FOE_PAIR.cooldown;
  g.foePair = {
    snarer, heavy, stage: 'snare',
    snareAt: null, heavyAt: null, snareWind: snareMove.wind, heavyWind: FOE_PAIR.heavyWind,
    snareCue: false, heavyCue: false,
  };
  g.text(snarer.x, snarer.gy + 2.8, snarer.z, '绊住他！', { c: '#ffb870' });
  beginFn(g, snarer, snareMove, ang);
}

/** 先手绊住招出手瞬间调用 */
export function markSnareFired(g, f, a) {
  if (!g.foePair || g.foePair.snarer !== f) return;
  g.foePair.snareAt = g.time;
  g.foePair.snareWind = a.wind;
  g.foePair.snareCue = !!a.cue;
  g.foePair.stage = 'wait';
}

/** 后手重手出手瞬间调用，记入配合日志供核验 */
export function markHeavyFired(g, f, a) {
  if (!g.foePair || g.foePair.heavy !== f) return;
  const pair = g.foePair;
  pair.heavyAt = g.time;
  pair.heavyWind = a.wind;
  pair.heavyCue = !!a.cue;
  (g.pairLog ||= []).push({
    snarer: pair.snarer.kind,
    heavy: pair.heavy.kind,
    gap: pair.snareAt != null ? pair.heavyAt - pair.snareAt : 0,
    snareWind: pair.snareWind,
    heavyWind: pair.heavyWind,
    snareCue: pair.snareCue,
    heavyCue: pair.heavyCue,
  });
}

/** 判断某敌人是否正在作为后手等待配合，等待期不抢先放普通招 */
export function holdingForPair(g, f) {
  return !!(g.foePair && g.foePair.heavy === f && (g.foePair.stage === 'snare' || g.foePair.stage === 'wait'));
}

/** 主角被绊住：受免控期保护，绝不连着被控超过一秒（由 hurtPlayer 确认命中后调用，故不再重复判 inv） */
export function snarePlayer(g) {
  const p = g.player;
  if (p.hp <= 0 || p.dashT > 0 || p.guard || p.parry > 0 || p.snareImmune > 0 || p.snare > 0) return false;
  p.snare = FOE_PAIR.snareDur;
  g.text(p.x, p.gy + 2.9, p.z, '绊住', { c: '#ff9b52', big: true });
  g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .1, z: p.z, w: 1.6, grow: .4, life: .45, color: [1, .45, .2] });
  return true;
}

/** 闪避或格挡立即脱身，并进入免控期 */
export function breakSnare(g, label = '脱身') {
  const p = g.player;
  if (!(p.snare > 0)) return false;
  p.snare = 0;
  p.snareImmune = Math.max(p.snareImmune || 0, FOE_PAIR.immuneDur);
  g.text(p.x, p.gy + 2.9, p.z, label, { c: '#bfeee6' });
  g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .12, z: p.z, w: 1.2, grow: 2.8, life: .28, color: [.7, .95, .9] });
  return true;
}

/** 每帧更新主角被绊与免控计时 */
export function stepPlayerSnare(g, dt) {
  const p = g.player;
  if (p.snareImmune > 0) p.snareImmune = Math.max(0, p.snareImmune - dt);
  if (p.snare > 0) {
    p.snare = Math.max(0, p.snare - dt);
    g.fx.put(T.RING, p.x, p.gy + .08, p.z, 1.5, 1.5, { color: [1, .45, .2], a: .75, t: .5 });
    if (p.snare === 0) p.snareImmune = Math.max(p.snareImmune || 0, FOE_PAIR.immuneDur);
  }
}
