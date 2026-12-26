import { CHALLENGE, JOINT_LEVEL, TRIAL_BONUS } from '../data/summit.js';
import { END } from '../data/story.js';
import { ARENA } from '../data/lessons.js';

export const available = s => s.lv >= JOINT_LEVEL || s.main >= END;
export const active = a => Object.keys(CHALLENGE).filter(k => a?.rules?.includes(k));
export const recordKey = (school, a) => [school, ...active(a)].join('+');
export const forbidden = g => !!(g.arena?.rules?.includes('lone') || g.rematch?.rule.lone);

export function challenge(a, s, key) {
  if (a?.ask !== 'school' || !available(s) || !Object.hasOwn(CHALLENGE, key)) return false;
  if (a.rules.includes(key)) a.rules = a.rules.filter(k => k !== key);
  else a.rules.push(key);
  return true;
}

export function challengePay(g) {
  const a = g.arena, s = g.save, n = a.wave;
  const score = active(a).reduce((v, k) => v + CHALLENGE[k].score, 0);
  const best = s.arenaRecords;
  for (const key of [s.inner, recordKey(s.inner, a)]) best[key] = Math.max(best[key] || 0, n);
  g.give({ silver: Math.round((ARENA.waveSilver + n * ARENA.silverGain) * (1 + score * TRIAL_BONUS.silver)) });
  g.gainXp((ARENA.waveXp + n * ARENA.xpGain) * (1 + score * TRIAL_BONUS.xp));
}

export function challengeWave(a, boss, put) {
  const q = CHALLENGE.quick, escort = CHALLENGE.escort;
  if (a.rules?.includes('quick')) a.left = boss ? q.boss : q.crowd;
  if (a.rules?.includes('escort')) {
    const k = escort.kinds[(a.wave - 1) % escort.kinds.length];
    // 护卫与第一名对手错开半个身位以上，不叠在压阵高手身上。
    put(k, .5, boss ? 2 : Math.min(ARENA.maxFoes, 3 + (a.wave >> 1)));
  }
}

export function countdown(g, dt) {
  const a = g.arena;
  if (a.left == null) return;
  a.left = Math.max(0, a.left - dt);
  if (a.left) return;
  g.school.leave();
  g.toast('时限已到，止步第 ' + a.wave + ' 阵');
}
