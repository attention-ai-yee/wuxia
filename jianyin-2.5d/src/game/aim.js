// 瞄准与目标选择：近战自动转向够得着的人，连段不跳目标；默认自动找敌，关闭后远程听鼠标并轻微对准。
import { AIM } from '../data/rules.js';
import { T } from '../engine/fx.js';
import { COL } from '../data/arts.js';
import { angDiff } from '../engine/common.js';

const validFoe = f => !!(f && !f.dead && !f.friendly && !f.hidden);
const distTo = (p, f) => Math.hypot(f.x - p.x, f.z - p.z);
const angleTo = (p, f) => Math.atan2(f.z - p.z, f.x - p.x);

/** 实时鼠标瞄准角：消除按键早于帧更新时的 1 帧延迟 */
function liveMouseAim(g) {
  const p = g.player;
  if (!p) return 0;
  const lk = lockedFoe(g);
  if (lk) return angleTo(p, lk);
  if (g.controls?.device !== 'pad' && p.look && g.hotbar?.over?.(g.mouse.x, g.mouse.y)) {
    return Math.atan2(p.look.z, p.look.x);
  }
  if ((g.mouse.x || g.mouse.y) && g.view?.pick) {
    const at = g.view.pick(g.mouse.x, g.mouse.y, (p.gy || 0) + .6);
    if (at && Number.isFinite(at.x) && Number.isFinite(at.z)) {
      return Math.atan2(at.z - p.z, at.x - p.x);
    }
  }
  return p.mouseAim ?? p.aim ?? 0;
}

/** 是否开启了「自动瞄准」设置 */
export function isAutoAim(g) {
  return !!g.ui?.set?.autoAim;
}

/** 当前有效锁定目标（如收尾键锁定的敌人） */
export function lockedFoe(g) {
  const f = g.player?.lock?.f;
  return validFoe(f) ? f : null;
}

/** 自动瞄准选人：优先锁定目标、手动切换的目标，其次选近敌。距离相仿时保持当前目标 */
export function pickAutoTarget(g, range = AIM.autoRange) {
  const p = g.player;
  if (!p) return null;
  const lk = lockedFoe(g);
  if (lk && distTo(p, lk) <= range + 1.5) return lk;
  if (isAutoAim(g) && validFoe(p.autoTarget) && distTo(p, p.autoTarget) <= range) {
    return p.autoTarget;
  }
  let best = null;
  let bestScore = Infinity;
  for (const f of g.foes) {
    if (!validFoe(f)) continue;
    const d = distTo(p, f);
    if (d > range) continue;
    const score = d - (f.aggro ? .05 : 0) - (f === p.autoFocus ? AIM.comboStick : 0);
    if (score < bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return best;
}

/** 自动瞄准开启时返回当前锁定目标，否则返回 null */
export function currentAutoTarget(g, range = AIM.autoRange) {
  if (!isAutoAim(g)) return null;
  return pickAutoTarget(g, range);
}

/**
 * 近战选人：够得着范围里有敌人就自动转向他，鼠标没指着也算。
 * 多目标时先选鼠标方向附近的，再选最近的；连段内保持同一目标，避免来回跳。
 */
export function pickMeleeTarget(g, range, opts = {}) {
  const p = g.player;
  if (!p) return null;
  const { combo = false, pad = AIM.meleePad } = opts;
  const maxR = range + pad;

  const lk = lockedFoe(g);
  if (lk && distTo(p, lk) <= maxR + 1.5) return lk;

  if (isAutoAim(g) && validFoe(p.autoTarget) && distTo(p, p.autoTarget) <= maxR + AIM.comboStick) {
    return p.autoTarget;
  }

  if (combo && validFoe(p.comboFoe) && distTo(p, p.comboFoe) <= maxR + AIM.comboStick) {
    return p.comboFoe;
  }

  const base = liveMouseAim(g);
  let bestPref = null;
  let bestPrefD = Infinity;
  let bestAny = null;
  let bestAnyD = Infinity;

  for (const f of g.foes) {
    if (!validFoe(f)) continue;
    const d = distTo(p, f);
    if (d > maxR) continue;
    if (d < bestAnyD) {
      bestAnyD = d;
      bestAny = f;
    }
    if (Math.abs(angDiff(angleTo(p, f), base)) <= AIM.prefer && d < bestPrefD) {
      bestPrefD = d;
      bestPref = f;
    }
  }
  return bestPref || bestAny;
}

/** 远程选人：自动瞄准开时找最近敌人；关闭时只对鼠标方向小扇面内的敌人轻微对准 */
export function pickRangedTarget(g, range = AIM.rangedRange, spread = AIM.rangedSpread) {
  const p = g.player;
  if (!p) return null;
  const lk = lockedFoe(g);
  if (lk && distTo(p, lk) <= range + 2) return lk;
  if (isAutoAim(g)) return pickAutoTarget(g, range);

  const base = liveMouseAim(g);
  let best = null;
  let bestScore = Infinity;
  for (const f of g.foes) {
    if (!validFoe(f)) continue;
    const d = distTo(p, f);
    if (d > range) continue;
    const diff = Math.abs(angDiff(angleTo(p, f), base));
    if (diff > spread) continue;
    const score = diff * 2 + d * .1;
    if (score < bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return best;
}

/** 计算远程招式应朝向的目标与角度 */
export function resolveRangedAim(g, range = AIM.rangedRange, spread = AIM.rangedSpread) {
  const p = g.player;
  const base = liveMouseAim(g);
  const target = pickRangedTarget(g, range, spread);
  return {
    target,
    angle: target ? angleTo(p, target) : base,
  };
}

/** 计算落点武学（如破军刀）的目标点与朝向 */
export function resolvePointAim(g, max, snap = AIM.pointSnap) {
  const p = g.player;
  const lk = lockedFoe(g);
  const canLand = (x, z) => g.walkable(x, z) && Math.abs(g.view.ground(x, z) - p.gy) <= 2.2;

  if (lk) {
    const dx = lk.x - p.x;
    const dz = lk.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    const k = Math.min(d, max) / d;
    const x = p.x + dx * k;
    const z = p.z + dz * k;
    if (canLand(x, z)) return { x, z, angle: Math.atan2(dz, dx), target: lk };
  }

  if (isAutoAim(g)) {
    const t = pickAutoTarget(g, Math.max(max, AIM.autoRange));
    if (t) {
      const dx = t.x - p.x;
      const dz = t.z - p.z;
      const d = Math.hypot(dx, dz) || 1;
      const k = Math.min(d, max) / d;
      const x = p.x + dx * k;
      const z = p.z + dz * k;
      if (canLand(x, z)) return { x, z, angle: Math.atan2(dz, dx), target: t };
    }
  }

  let pt = g.aimPoint(max);
  if ((g.mouse.x || g.mouse.y) && g.view?.pick && !(g.controls?.device !== 'pad' && p.look && g.hotbar?.over?.(g.mouse.x, g.mouse.y))) {
    const at = g.view.pick(g.mouse.x, g.mouse.y, (p.gy || 0) + .6);
    if (at && Number.isFinite(at.x) && Number.isFinite(at.z)) {
      const dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d, max) / d;
      const x0 = p.x + dx * k, z0 = p.z + dz * k;
      pt = canLand(x0, z0) ? { x: x0, z: z0 } : { x: p.x, z: p.z };
    }
  }
  let target = null;
  if (!isAutoAim(g)) {
    let bestD = snap;
    for (const f of g.foes) {
      if (!validFoe(f)) continue;
      const df = Math.hypot(f.x - pt.x, f.z - pt.z);
      if (df <= bestD && distTo(p, f) <= max && canLand(f.x, f.z)) {
        bestD = df;
        target = f;
      }
    }
  }
  const x = target ? target.x : pt.x;
  const z = target ? target.z : pt.z;
  const angle = Math.hypot(x - p.x, z - p.z) > .05 ? Math.atan2(z - p.z, x - p.x) : liveMouseAim(g);
  return { x, z, angle, target };
}

/** 自动瞄准下格挡面向：优先正在出招的最近敌人，其次手动切换的目标，最后任意最近敌人 */
export function pickGuardTarget(g) {
  const p = g.player;
  if (!p || !isAutoAim(g)) return null;
  let best = null;
  let bestScore = Infinity;
  for (const f of g.foes) {
    if (!validFoe(f)) continue;
    const d = distTo(p, f);
    if (d > AIM.guardRange) continue;
    const pref = f === p.autoTarget ? 1.5 : 0;
    const score = d - (f.act ? 3 : 0) - pref;
    if (score < bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return best;
}

/** 停步保留行进方向。镜头跟随人物时，旧指针投到地上的位置会变，不能把它当成转身。 */
export function idleFacing(g, mouseA) {
  const { player: p, mouse } = g;
  const target = currentAutoTarget(g);
  if (target) return angleTo(p, target);
  if (p.lock || g.controls?.device === 'pad') return mouseA;
  if (!(mouse.x || mouse.y) || g.hotbar?.over(mouse.x, mouse.y)) return null;
  if (p.walkMouseX === mouse.x && p.walkMouseY === mouse.y &&
      !g.foes.some(f => validFoe(f) && distTo(p, f) <= AIM.autoRange)) return null;
  p.walkMouseX = p.walkMouseY = null;
  return mouseA;
}

/** 保留上帧目标的半步余量，避免两人贴近时瞄准圈来回跳。手动切换始终优先。 */
export function stepAim(g) {
  const p = g.player;
  if (!p) return;
  p.autoFocus = currentAutoTarget(g);
  if (!p.autoTarget) return;
  if (!isAutoAim(g) || !validFoe(p.autoTarget) || distTo(p, p.autoTarget) > AIM.autoRange + 2) {
    p.autoTarget = null;
  }
}

/** 自动瞄准开启时，在范围内按距离轮换锁定目标 */
export function cycleTarget(g) {
  const hint = text => {
    if (!g.toasts.some(t => t.s === text)) g.toast(text, 'tip');
    return null;
  };
  if (!isAutoAim(g)) return hint('请先开启自动瞄准');
  const p = g.player;
  if (!p || p.hp <= 0) return null;
  const list = g.foes
    .filter(f => validFoe(f) && distTo(p, f) <= AIM.autoRange)
    .sort((a, b) => (distTo(p, a) - distTo(p, b)) || ((a.x - b.x) || 0));
  if (!list.length) {
    p.autoTarget = null;
    return hint('附近没有目标');
  }
  const cur = currentAutoTarget(g) || list[0];
  let next = list[0];
  if (list.length > 1) {
    const i = list.indexOf(cur);
    next = list[(i + 1) % list.length];
  }
  p.autoTarget = next;
  p.comboFoe = next;
  p.aim = angleTo(p, next);
  if (!p.act && !(p.dashT > 0)) {
    p.facing = p.aim;
    p.holdAim = p.aim;
    p.faceHold = AIM.hold;
    if (Math.abs(Math.cos(p.facing)) > .1) p.face = Math.cos(p.facing) > 0 ? 1 : -1;
  }
  g.audio?.play?.('click');
  return next;
}

/** 在自动瞄准当前目标脚下画出淡金/玉色锁定圈 */
export function drawAimTarget(g) {
  const tg = currentAutoTarget(g);
  if (!tg || !g.fx) return;
  const manual = tg === g.player?.autoTarget;
  const pulse = manual ? 1 + Math.sin(g.time * 6) * .08 : 1;
  const size = (1.65 + (tg.rad || .4) * .8) * pulse;
  const col = manual ? COL.gold : COL.jade;
  g.fx.put(T.RING, tg.x, (tg.gy ?? g.view.ground(tg.x, tg.z)) + .09, tg.z, size, size, {
    color: col,
    a: manual ? .82 : .55,
    t: .45,
  });
}
