// 野外奇遇运行时：进图按进度挑选出现，无战斗/无首领/非押镖比试时可交互，支持分支、开打与存档去重
import { ENCOUNTERS, REPEAT_ENCOUNTERS, ENCOUNTER_RULE } from '../data/encounters.js';
import { ORES } from '../data/materials.js';
import { COL } from '../data/arts.js';
import { T } from '../engine/fx.js';
import { drawActor } from './actor.js';
import { makeFoe } from './foe.js';
import { seasoned } from './legacy.js';
import { addOre, takeAny } from './materials.js';
import { addMedicine } from './medicine.js';

const leave = ['暂不理会', null];

export function ensureEnc(s) {
  s.enc ??= { done: {}, rep: {}, visits: 0, chain: {} };
  s.enc.done ??= {};
  s.enc.rep ??= {};
  s.enc.chain ??= {};
  s.enc.visits ??= 0;
  return s.enc;
}

/** 打首领、押镖、论剑或比试时，奇遇人物退场不站在一旁 */
export function encVisible(g) {
  return !(g.boss || g.escort || g.arena || g.quests.duel);
}

export function encBlocked(g) {
  return !(encVisible(g)) || !!(
    g.guide.active || g.cine ||
    g.player.hp <= 0 || g.foes.some(f => f.aggro && !f.dead && !f.encId)
  );
}

/** 构造可供游戏渲染与交互的奇遇实例 */
export function spawnEncounter(g, def) {
  const actor = {
    enc: def,
    id: def.id,
    sheet: def.sprite || 'porter',
    name: def.name,
    dye: def.dye,
    x: def.x,
    z: def.z,
    face: 1,
    dir: 'side',
    dist: 0,
    pose: 'idle',
    rad: .4,
    resolved: false,
    fighting: false,
  };
  g.place(actor, def.x, def.z);
  return actor;
}

/** 进图时按进度挑一两件未做的奇遇（或冷却满的可反复奇遇）出现 */
export function enterEncounters(g) {
  g.encounters = [];
  g.activeEnc = null;
  if (!g.map || g.map.safe) return;
  const enc = ensureEnc(g.save);
  enc.visits++;
  const id = g.map.id, main = g.save.main || 0;
  const oneTime = ENCOUNTERS.filter(e => e.map === id && !enc.done[e.id] && main >= (e.minMain || 0));
  // 有前置链条已达成的优先出场
  oneTime.sort((a, b) => {
    const af = a.followOf && enc.done[a.followOf] ? 1 : 0;
    const bf = b.followOf && enc.done[b.followOf] ? 1 : 0;
    return bf - af;
  });
  const reps = REPEAT_ENCOUNTERS.filter(e =>
    e.map === id && main >= (e.minMain || 0) &&
    (enc.visits - (enc.rep[e.id] ?? -99)) >= ENCOUNTER_RULE.repeatGap,
  );
  const picked = [];
  if (oneTime.length) {
    picked.push(oneTime[0]);
    if (oneTime.length > 1 && picked.length < ENCOUNTER_RULE.perVisit) picked.push(oneTime[1]);
  }
  if (picked.length < ENCOUNTER_RULE.perVisit && reps.length) {
    picked.push(reps[enc.visits % reps.length]);
  }
  g.encounters = picked.map(def => spawnEncounter(g, def));
}

function canPay(s, need) {
  if (!need) return true;
  if (need.pill && (s.pill || 0) < need.pill) return false;
  if (need.silver && (s.silver || 0) < need.silver) return false;
  if (need.herbs && (s.herbs || 0) < need.herbs) return false;
  return true;
}

function payNeed(s, need) {
  if (!need) return;
  if (need.pill) s.pill = Math.max(0, s.pill - need.pill);
  if (need.silver) s.silver = Math.max(0, s.silver - need.silver);
  if (need.herbs) takeAny(s, need.herbs);
}

function grantReward(g, r) {
  if (!r) return;
  const s = g.save;
  const base = {};
  if (r.silver) base.silver = r.silver;
  if (r.pill) base.pill = r.pill;
  if (r.herbs) base.herbs = r.herbs;
  if (Object.keys(base).length) g.give(base);
  if (r.sp) { s.sp += r.sp; g.toast(`修为 +${r.sp}`, 'gold'); }
  if (r.ore) {
    for (const [k, n] of Object.entries(r.ore)) {
      addOre(s, k, n);
      g.toast(`${ORES[k]?.name || k} +${n}`);
    }
  }
  if (r.meds) for (const [k, n] of Object.entries(r.meds)) addMedicine(s, k, n);
}

function finishEncounter(g, actor, ch, idx) {
  const enc = ensureEnc(g.save), def = actor.enc;
  if (def.repeat) enc.rep[def.id] = enc.visits;
  else enc.done[def.id] = { choice: idx, at: enc.visits };
  if (ch.flag) enc.chain[ch.flag[0]] = ch.flag[1];
  actor.resolved = true;
  actor.fighting = false;
  grantReward(g, ch.reward);
  g.audio.play('good');
  g.toast(`奇遇「${def.title}」已了结`, 'gold');
  g.persist(true);
}

/** 选定奇遇中的一个选项（既供对话按钮调用，也供系统检查逐项验证） */
export function pickEncounterChoice(g, actor, idx) {
  const def = actor.enc, ch = def.choices[idx];
  if (!ch || actor.resolved || actor.fighting) return false;
  const s = g.save;
  if (!canPay(s, ch.need)) {
    const miss = ch.need.pill ? '金创药不足' : ch.need.silver ? '银两不足' : '草药不足';
    g.toast(miss);
    return false;
  }
  payNeed(s, ch.need);
  const pages = (ch.say || []).map(say => ({ who: '', say }));
  if (ch.fight) {
    const startFight = () => {
      actor.fighting = true;
      const list = ch.fight.foes.slice(0, ENCOUNTER_RULE.maxFoes);
      const spawned = [];
      for (const [kind, dx, dz] of list) {
        const f = makeFoe(kind, actor.x + dx, actor.z + dz, g.foeLv(), {
          aggro: true, seen: 99, leashless: true, encId: def.id,
        });
        seasoned(s, f);
        g.place(f, f.x, f.z);
        g.foes.push(f);
        spawned.push(f);
      }
      g.activeEnc = { actor, ch, idx, foes: spawned };
      g.audio.music('encounter');
      g.toast(`奇遇「${def.title}」：击退来敌`, 'gold');
    };
    if (pages.length) g.ui.dialogue(pages, null, startFight);
    else startFight();
  } else {
    const done = () => finishEncounter(g, actor, ch, idx);
    if (pages.length) g.ui.dialogue(pages, null, done);
    else done();
  }
  return true;
}

/** 与路边奇遇人物交谈 */
export function triggerEncounter(g, actor) {
  if (!actor || actor.resolved || actor.fighting || encBlocked(g)) return false;
  const def = actor.enc, p = g.player;
  actor.face = p.x > actor.x ? 1 : -1;
  p.face = -actor.face;
  const raw = typeof def.intro === 'function' ? def.intro(g) : def.intro;
  const pages = raw.map(say => ({ who: '', say }));
  const choices = def.choices.map((ch, idx) => [ch.text, () => pickEncounterChoice(g, actor, idx)]);
  choices.push(leave);
  g.audio.play('click');
  g.ui.dialogue(pages, choices);
  return true;
}

/** 每帧更新奇遇交互提示与奇遇战斗结算 */
export function stepEncounters(g, dt, test) {
  void dt;
  const active = g.activeEnc;
  if (active) {
    const alive = active.foes.some(f => !f.dead);
    if (!alive) {
      g.activeEnc = null;
      const after = (active.ch.after || []).map(say => ({ who: '', say }));
      const settle = () => finishEncounter(g, active.actor, active.ch, active.idx);
      if (after.length) g.ui.dialogue(after, null, settle);
      else settle();
    }
    return;
  }
  if (!g.encounters?.length || encBlocked(g)) return;
  const p = g.player;
  for (const a of g.encounters) {
    if (a.resolved || a.fighting) continue;
    const d = Math.hypot(p.x - a.x, p.z - a.z);
    if (d < 2.8 && Math.abs(p.x - a.x) > .25) a.face = p.x > a.x ? 1 : -1;
    test('enc', a, .35, `奇遇 · ${a.name}`);
  }
}

/** 绘制当前地图的奇遇人物与地面淡金提示环 */
export function drawEncounters(g, dt) {
  if (!g.encounters?.length || !encVisible(g)) return;
  const v = g.view, fx = g.fx, t = g.time;
  for (const a of g.encounters) {
    if (a.resolved || a.fighting) continue;
    drawActor(v, a, dt);
    fx.put(T.RING, a.x, a.gy + .06, a.z, 1.8, 1.8, { color: COL.gold, a: .36 + .16 * Math.sin(t * 3), t: .5 });
  }
}
