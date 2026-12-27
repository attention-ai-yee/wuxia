import { INNER_GROW, FORCE } from './arts.js';

// 面板和战斗共用同一套算法。护具加的固定气血不随内功放大。
const factor = level => 1 + INNER_GROW * (level - 1);

export function innerHp(lv, inner, level, gear) {
  return Math.round((110 + lv * 16) * (inner.hp || 1) * factor(level) * (1 + gear.hpMul) + gear.hp);
}

export function innerRegen(inner, level, gear, meal) {
  return 5.2 * (inner.regen ?? 1) * factor(level) * (1 + gear.regenMul + (meal.regen || 0));
}

export const burnTime = level => 3 + level * .3;
export const burnPower = level => FORCE.burn + FORCE.burnGrow * level;
export const freezeTime = level => FORCE.frozen + level * .06;
export const forcePoise = level => 3 + level;
