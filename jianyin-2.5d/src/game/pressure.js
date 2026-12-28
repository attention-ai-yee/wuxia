import { MODE, PRESSURE as R } from '../data/rules.js';

function eligible(g, f) {
  return f?.boss && R.power[f.kind] && f.aggro && !f.dead && g.mode !== MODE[0];
}

export function pressure(g, f) {
  return eligible(g, f) && f.pressUntil > g.time ? f.pressure || 0 : 0;
}

export function readyToCounter(g, f) {
  return eligible(g, f) && (f.calmHp ?? f.maxHp) - f.hp >= R.loss * f.maxHp;
}

export function clearPressure(f) {
  f.calmHp = f.hp;
  f.pressure = f.pressUntil = 0;
}

// 挡闪或攻势到期，都从当前余血重新算。切到闲游不留旧势。
export function stepPressure(g, f) {
  if (!R.power[f.kind] || !f.aggro) return;
  if (g.mode === MODE[0] || (f.pressUntil && g.time >= f.pressUntil)) clearPressure(f);
  else if (!f.pressUntil && readyToCounter(g, f)) f.pressUntil = g.time + R.seconds;
}

// 同一轮连斩、飞刃、剑雨共用一招。挡闪后余段不能马上叠回去。
export function checkPressure(f, move) {
  if (!f?.boss || !move || !R.power[f.kind]) return;
  clearPressure(f);
  move.checked = true;
}

export function counterPower(g, f, move) {
  if (!f?.boss || !move || move.checked || move.seized || !R.power[f.kind]) return 1;
  const n = pressure(g, f);
  // 每招只有首次扣血能增伤。护盾挡住首段后，余段至多沿用当时的层数。
  move.pressure ??= n;
  return 1 + Math.min(n, move.pressure) * R.power[f.kind];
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
  return f.stagger > 0 ? 1 : 1 - R.guard * pressure(g, f);
}

export function stealRate(g, f) {
  return 1 - pressure(g, f) / R.max;
}
