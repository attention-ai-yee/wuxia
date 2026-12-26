import { DUEL, ECHO, REPRISE, LIMIT } from '../data/summit.js';
import { END } from '../data/story.js';
import { FOES } from '../data/foes.js';
import { xpNeed } from '../data/arts.js';
import { makeFoe } from './foe.js';
import { makePlayer } from './player.js';
import { seasoned } from './legacy.js';

const key = (kind, i) => 'return_' + kind + '_' + i;
export const cleared = (s, kind, i) => !!s.flags[key(kind, i)];
export const victories = (s, kind) => REPRISE.filter((_, i) => cleared(s, kind, i)).length;

export function reprisePoint(g) {
  const b = g.map.boss;
  if (!b || !DUEL[b.kind] || g.save.main < END || g.arena || g.rematch ||
      g.escort || g.quests.duel || g.guide.active || g.cine || g.boss) return null;
  return { ...b, id: 'return-' + b.kind, name: '旧战 · ' + DUEL[b.kind].title };
}

export function repriseLock(s, kind, i) {
  const q = REPRISE[i];
  if (!q || !DUEL[kind] || s.main < END) return '主线未完';
  if (i && !cleared(s, kind, i - 1)) return '先过' + REPRISE[i - 1].name;
  if (s.lv < q.lv) return q.lv + ' 重可试';
  return '';
}

export function reprisePay(s, kind, i) {
  const q = REPRISE[i];
  if (cleared(s, kind, i)) return null;
  return { silver: q.silver, xp: s.lv < LIMIT ? Math.round(xpNeed(s.lv) * q.xp) : 0 };
}

function opponent(g, kind, x, z, rule) {
  const f = makeFoe(kind, x, z, rule.level, { aggro: true, seen: 99, leashless: true, rest: ECHO.rest });
  if (f.boss) {
    // 早期守关人的基础气血过低。保留后期守关人的差距，统一按这一档的重数计算。
    f.hp = f.maxHp = Math.round(f.maxHp * rule.hp * Math.max(1, ECHO.floor.hp / FOES[kind].hp));
    f.atkV *= rule.atk * Math.max(1, ECHO.floor.atk / FOES[kind].atk);
    if (rule.phase && !g.save.cycle) {
      f.phase = 1;
      f.moves = [...f.moves, ...(f.rage || [])];
    }
  } else f.rest = ECHO.wait;
  seasoned(g.save, f);
  if (!g.place(f, x, z)) return null;
  f.hx0 = f.x;
  f.hz0 = f.z;
  return f;
}

function clearCombat(g) {
  g.keys.clear();
  g.mouse.l = g.mouse.r = false;
  g.initCombat();
  g.src = g.want = g.ultT = g.foePair = g.near = g.boss = g.banner = null;
  g.hurtV = 0;
  g.fx.list.length = 0;
  g.flow.reset();
}

export function startReprise(g, i) {
  const point = reprisePoint(g), s = g.save, p = g.player;
  if (!point || g.moving || p.hp <= 0 || p.act || p.dashT > 0 || p.leap ||
      Math.hypot(point.x - p.x, point.z - p.z) > ECHO.reach || repriseLock(s, point.kind, i)) return false;
  if (g.foes.some(f => f.aggro && !f.dead)) { g.toast('身边尚有敌人'); return false; }
  const { kind, x, z } = point, rule = REPRISE[i], { title, ally } = DUEL[kind];
  const boss = opponent(g, kind, x, z, rule);
  const aid = rule.aid && opponent(g, ally, x, z + ECHO.companion, rule);
  if (!boss || (rule.aid && !aid)) return false;
  const save = structuredClone(s), hero = makePlayer(save);
  const face = x < 0 ? -1 : 1;
  if (!g.place(hero, x - face * ECHO.distance, z)) return false;
  g.ui.close();
  g.persist(true);
  // 旧战只借行迹。武器、药品、临时状态和敌群留在原地，退出时只带回火候和初胜奖。
  const back = { save: s, player: p, foes: g.foes, buffs: g.buffs, calm: g.calm, pin: g.pin, trail: g.trail };
  g.rematch = { back, kind, title, rule, i, left: ECHO.pause };
  g.save = save;
  g.player = hero;
  g.foes = aid ? [boss, aid] : [boss];
  g.buffs = {};
  g.pin = g.trail = null;
  clearCombat(g);
  hero.hp = g.stats.maxHp;
  g.calc();
  Object.assign(hero, { face, hp: g.stats.maxHp, qi: g.stats.maxQi, rage: 0, dashN: g.stats.dashes,
    aim: Math.atan2(boss.z - hero.z, boss.x - hero.x) });
  for (const f of g.foes) f.face = -face;
  g.bossStart(boss);
  g.banner = { name: title, sub: rule.name + ' · ' + boss.name, t: 0, boss: true };
  g.view.look(hero.x, hero.gy, hero.z - 1.6, 0, true);
  return true;
}

export function endReprise(g, result = 'leave') {
  const v = g.rematch;
  if (!v) return;
  const { back, i, kind, rule } = v, s = back.save;
  s.time = g.save.time;
  s.hearts.art = { ...g.save.hearts.art };
  if (g.save.flags['joint_' + s.inner]) s.flags['joint_' + s.inner] = 1;
  Object.assign(g, back);
  g.rematch = null;
  clearCombat(g);
  g.calc();
  const p = g.player;
  p.guard = p.gHeld = false;
  p.autoTarget = p.comboFoe = p.lock = null;
  g.view.look(p.x, p.gy, p.z - 1.6, 0, true);
  g.audio.music(g.map.music);
  if (result === 'win') {
    const pay = reprisePay(s, kind, i);
    if (pay) {
      s.flags[key(kind, i)] = 1;
      g.give({ silver: pay.silver });
      if (pay.xp) g.gainXp(pay.xp);
    }
    g.toast(v.title + ' · ' + rule.name + (pay ? '　初胜' : '　再胜'), 'gold');
  } else g.toast(result === 'lose' ? '旧战失手，整备后可再试' : '已收招');
  g.persist(true);
}

export function repriseFall(g, f) {
  if (!f.boss) return;
  g.slow = 1.1;
  g.boss = null;
  for (const e of g.foes) if (e.minion && !e.dead) g.killFoe(e, {});
}

export function stepReprise(g, dt) {
  const v = g.rematch;
  if (!v.result) {
    if (g.player.hp <= 0) v.result = 'lose';
    else if (g.foes.some(f => !f.dead)) return;
    else v.result = 'win';
    // 留足收招和倒地的时间，已经飞出的暗器不能在结算时再改胜负。
    g.shots = [];
    g.zones = [];
    g.queue = [];
    g.player.inv = ECHO.pause;
  }
  v.left -= dt;
  if (v.left <= 0) endReprise(g, v.result);
}
