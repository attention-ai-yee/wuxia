import { SCHOOLS, HEARTS } from '../data/schools.js';
import { GUARD_HEARTS, PRACTICE, RANK, LESSONS } from '../data/pilgrimage.js';
import { canChange } from './sets.js';

export const slots = s => PRACTICE.slots.filter(l => s.lv >= l).length;
export const rank = (s, school) => s.hearts.art[school] || 0;
export const wornHearts = (s, school = s.inner) => s.hearts.on[school] || [];

export function shareLevels(s) {
  const level = Math.max(1, ...Object.values(s.inners));
  for (const school in s.inners) s.inners[school] = level;
}

export function heartLock(s, school, id) {
  const home = HEARTS[id]?.school;
  if (!s.inners[school]) return '尚未学会' + SCHOOLS[school].name + '内功';
  if (!home || !s.hearts.own[id]) return '尚未参悟';
  if (home !== school && rank(s, home) < 2) return SCHOOLS[home].name + '小成后可兼修';
  return '';
}

export function wear(g, school, id, slot) {
  const s = g.save, before = wornHearts(s, school);
  if (g.arena || g.escort || g.quests.duel || g.guide.active || !canChange(g)) return false;
  if (!s.inners[school] || !Number.isInteger(slot) || slot < 0 || slot >= slots(s)) return false;
  if (id && (heartLock(s, school, id) || before.includes(id))) return false;
  if (!id && !before[slot]) return false;
  const next = [...before];
  next[slot] = id || null;
  s.hearts.on[school] = next;
  if (s.inner === school) g.flow.reset();
  g.audio.play('bell', null, { v: -6 });
  g.persist(true);
  return true;
}

function reward(g, ids) {
  const own = g.save.hearts.own, fresh = ids.filter(id => !own[id]);
  if (!fresh.length) return false;
  for (const id of fresh) own[id] = 1;
  g.toast('悟得心诀　' + fresh.map(id => HEARTS[id].name).join('、'), 'gold');
  g.audio.play('learn');
  return true;
}

export function guardHearts(g, id) {
  if (GUARD_HEARTS[id]) reward(g, GUARD_HEARTS[id]);
}

export function study(g, stone) {
  if (g.arena || g.escort || g.quests.duel || g.guide.active || !canChange(g)) return;
  if (reward(g, stone.ids)) g.persist(true);
  g.ui.hearts(stone.ids[0]);
}

// 进度跟随本次交战。换功、脱战、上台或读档时丢弃还没做完的那一步。
export class Mastery {
  constructor(g) {
    this.g = g;
    this.reset();
  }

  reset() {
    this.streak = 0;
    this.active = false;
    this.blocker = this.parried = this.sucked = null;
    this.thirdAt = this.guardAt = this.absorbAt = -Infinity;
    this.chills = new Map();
  }

  ready(f) {
    const g = this.g;
    return f && !f.practice && !f.dummy && !f.friendly && !g.guide.active &&
      !g.escort && !g.quests.duel && !g.arena && g.player.hp > 0;
  }

  pass(school, step, f) {
    const g = this.g, s = g.save;
    if (!this.ready(f) || s.inner !== school || rank(s, school) + 1 !== step) return false;
    s.hearts.art[school] = step;
    this.reset();
    g.toast(SCHOOLS[school].name + ' · ' + RANK[step] + (step === 2 ? '　心诀可兼修' : ''), 'gold');
    g.audio.play('learn');
    g.persist(true);
    return true;
  }

  tick() {
    const g = this.g;
    if (!this.active || g.player.combatT > 0 || g.foes.some(f => f.aggro && !f.dead)) return;
    this.reset();
  }

  hit(f, src, finish) {
    const g = this.g, k = g.player.inner;
    if (!this.ready(f)) return;
    this.active = true;
    if (!src) return;
    const step = rank(g.save, k) + 1;
    if (step > LESSONS[k]?.length) return;
    let done = false;
    if (k === 'chunyang' && src.sun) {
      done = step === 1 || (step === 2 && g.time - this.thirdAt <= PRACTICE.sunGap) ||
        (step === 3 && f.boss && finish);
    } else if (k === 'taijixin' && src.lent) {
      if (!src.repaid) { src.repaid = true; this.streak++; }
      done = step === 1 || (step === 2 && this.streak >= PRACTICE.chain) ||
        (step === 3 && this.parried === f && f.boss && finish);
    } else if (k === 'beiming') {
      done = step === 3 && f.boss && this.sucked === f && g.time - this.absorbAt <= PRACTICE.rapid &&
        finish && Math.hypot(f.x - g.player.x, f.z - g.player.z) <= PRACTICE.close;
    } else if (k === 'yijin' && src.open) done = step === 1;
    if (done && !src.advanced) src.advanced = this.pass(k, step, f);
  }

  broken(f, src) {
    if (!src?.open || src.advanced) return;
    if (this.pass('yijin', 2, f)) src.advanced = true;
    else if (f.boss && this.blocker === f && this.g.time - this.guardAt <= PRACTICE.brace) {
      src.advanced = this.pass('yijin', 3, f);
    }
  }

  take(from, heavy) {
    if (this.g.player.inner === 'taijixin') this.streak = 0;
    if (heavy && from?.boss) {
      this.blocker = from;
      this.guardAt = this.g.time;
    }
  }

  shatter(f, count, deliberate, second) {
    if (this.pass('jiuyin', 1, f) || (count >= PRACTICE.target && this.pass('jiuyin', 2, f))) return;
    if (!deliberate || !f.boss || second || !this.ready(f)) return;
    const n = 1 + (this.chills.get(f) || 0);
    this.chills.set(f, n);
    if (n >= PRACTICE.twice) this.pass('jiuyin', 3, f);
  }

  ignite(f, count, far) {
    if (this.pass('zixia', 1, f) || (count >= PRACTICE.twice && this.pass('zixia', 2, f))) return;
    if (far && f.boss) this.pass('zixia', 3, f);
  }

  absorb(f, distance, low) {
    if (!this.ready(f)) return;
    if (f.boss) {
      this.sucked = f;
      this.absorbAt = this.g.time;
    }
    if (distance <= PRACTICE.close && this.pass('beiming', 1, f)) return;
    this.streak = low ? this.streak + 1 : 0;
    if (this.streak >= PRACTICE.chain) this.pass('beiming', 2, f);
  }
}
