import { answerMove } from './counterplay.js';
import { MODE, PRESSURE as R } from '../data/rules.js';
import { readMove } from './wit.js';

function eligible(g, f) {
  return f?.boss && R.power[f.kind] && f.aggro && !f.dead && g.mode !== MODE[0];
}

export function pressure(g, f) {
  return eligible(g, f) && f.pressUntil > g.time ? f.pressure || 0 : 0;
}

export function readyToCounter(g, f) {
  return eligible(g, f) && (f.calmHp ?? f.maxHp) - f.hp >= R.loss * f.maxHp;
}

export function pursuing(g, f, stacks = pressure(g, f)) {
  return stacks > 0 && !!R.pursuit.power[f.kind] &&
    (f.calmHp ?? f.maxHp) - f.hp >= R.pursuit.loss * f.maxHp;
}

const close = (p, f) => Math.hypot(f.x - p.x, f.z - p.z) < R.pursuit.reach;

// 同一门武学的多段只算一次抢攻。接招追加和内功余波不续时。
export function recordStrike(g, f, o) {
  if (!R.pursuit.power[f.kind] || !eligible(g, f) || o.echo || o.payoff || !close(g.player, f)) return;
  if (g.src) {
    if (g.src.rushTarget === f.id) return;
    g.src.rushTarget = f.id;
  }
  f.rushing = g.time < (f.rushUntil ?? 0);
  f.rushUntil = g.time + R.pursuit.rest;
}

export function healingBlocked(g) {
  const f = g.boss;
  return !!f?.rushing && g.time < f.rushUntil && !(f.stagger > 0) && pursuing(g, f) && close(g.player, f);
}

export function clearPressure(f) {
  f.calmHp = f.hp;
  f.pressure = f.pressUntil = 0;
  f.rushing = false;
  f.rushUntil = 0;
}

// 挡闪或攻势到期，都从当前余血重新算。切到闲游不留旧势。
export function stepPressure(g, f) {
  if (!R.power[f.kind] || !f.aggro) return;
  if (g.mode === MODE[0] || (f.pressUntil && g.time >= f.pressUntil)) clearPressure(f);
  else if (!f.pressUntil && readyToCounter(g, f)) f.pressUntil = g.time + R.seconds;
}

// 同一轮连斩、飞刃、剑雨共用一招。挡闪后余段不能马上叠回去。
export function checkPressure(g, f, move, blocked = false) {
  if (move && !move.checked && !move.read) answerMove(g,f,blocked);
  readMove(g, f, move, blocked);
  if (!move || move.checked || !eligible(g, f)) return;
  clearPressure(f);
  move.checked = true;
}

export function counterPower(g, f, move) {
  if (!f?.boss || !move || move.checked || move.seized || !R.power[f.kind]) return 1;
  const n = pressure(g, f);
  // 每招只有首次扣血能增伤。护盾挡住首段后，余段至多沿用当时的层数。
  move.pressure ??= n;
  const power = pursuing(g, f, n) ? R.pursuit.power[f.kind] : R.power[f.kind];
  return 1 + Math.min(n, move.pressure) * power;
}

export function seizeOpening(g, f, move) {
  if (!move || move.checked || move.seized || !eligible(g, f)) return;
  const n = pressure(g, f);
  if (!n && !readyToCounter(g, f)) return;
  move.seized = true;
  f.pressure = Math.min(R.max, n + 1);
  f.pressUntil = g.time + R.seconds;
}

export function resistance(g, f) {
  if (f.stagger > 0) return 1;
  const n = pressure(g, f);
  return 1 - n * (pursuing(g, f, n) ? R.pursuit.guard : R.guard);
}

export function stealRate(g, f) {
  return 1 - pressure(g, f) / R.max;
}
