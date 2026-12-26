// 江湖阅历结算与追踪：每图六项探索进度、全局四十条事迹、满图与阶梯奖赏（绝不重复发奖）
import { DEEDS, DEED_TIERS, DEED_DYES, MAP_META, MAP_REWARDS, MAP_SIDES } from '../data/deeds.js';
import { ENCOUNTERS } from '../data/encounters.js';
import { ATLAS, MAP_IDS } from '../data/maps.js';
import { SIDE } from '../data/side.js';

export function ensureDeeds(s) {
  s.deeds ??= {};
  const d = s.deeds;
  d.done ??= {};
  d.maps ??= {};
  d.tiers ??= {};
  d.marks ??= {};
  d.herbs ??= {};
  d.titles ??= [];
  if (d.title === undefined) d.title = null;
  d.dyes ??= [];
  if (d.dye === undefined) d.dye = null;
  d.stat ??= {};
  const st = d.stat;
  st.kills ??= 0;
  st.parries ??= 0;
  st.perfectBoss ??= 0;
  st.finishers ??= {};
  st.pairs ??= {};
  st.herbKinds ??= {};
  st.maxFightFinishes ??= 0;
  st.bounties ??= 0;
  st.fishCaught ??= 0;
  st.meals ??= 0;
  st.forged ??= 0;
  st.crafted ??= 0;
  return d;
}

/** 计算某张地图六大类完成情况（不暴露坐标，仅给出成数与尚缺类别） */
export function mapProgress(s, mapId) {
  const d = ensureDeeds(s), meta = MAP_META[mapId];
  if (!meta) return { pct: 100, rows: [], missing: [], full: true };
  const chestsDone = meta.chests.filter(id => s.flags?.['chest_' + id]).length;
  const herbsDone = Math.min(meta.herbs, Object.keys(d.herbs).filter(k => k.startsWith(mapId + ':')).length);
  const marksDone = meta.landmarks.filter(lm => d.marks[lm.id]).length;
  const encList = ENCOUNTERS.filter(e => e.map === mapId);
  const encDone = encList.filter(e => s.enc?.done?.[e.id]).length;
  const sideList = (MAP_SIDES[mapId] || []).filter(id => SIDE[id]);
  const sideDone = sideList.filter(id => s.side?.[id]?.done).length + (mapId === 'town' && s.flags?.granny ? 1 : 0);
  const sideTotal = sideList.length + (mapId === 'town' ? 1 : 0);
  const bossTotal = meta.boss ? 1 : 0;
  const bossDone = meta.boss && (s.book?.foes?.[meta.boss]?.wins || 0) > 0 ? 1 : 0;

  const rows = [
    { key: 'chests',    label: '木匣', done: chestsDone, total: meta.chests.length },
    { key: 'herbs',     label: '药丛', done: herbsDone,  total: meta.herbs },
    { key: 'landmarks', label: '地标', done: marksDone,  total: meta.landmarks.length },
    { key: 'encounters',label: '奇遇', done: encDone,    total: encList.length },
    { key: 'sides',     label: '支线', done: sideDone,   total: sideTotal },
    { key: 'boss',      label: '首领', done: bossDone,   total: bossTotal },
  ];
  const active = rows.filter(r => r.total > 0);
  const ratio = active.length ? active.reduce((sum, r) => sum + Math.min(1, r.done / r.total), 0) / active.length : 1;
  const missing = active.filter(r => r.done < r.total).map(r => r.label);
  return { pct: Math.round(ratio * 100), rows, missing, full: missing.length === 0 };
}

function awardPrize(g, prize, reason) {
  const s = g.save, d = ensureDeeds(s);
  if (prize.title && !d.titles.includes(prize.title)) {
    d.titles.push(prize.title);
    if (!d.title) d.title = prize.title;
  }
  if (prize.dye && !d.dyes.includes(prize.dye)) {
    d.dyes.push(prize.dye);
  }
  if (prize.sp) s.sp += prize.sp;
  const dyeName = prize.dye ? DEED_DYES[prize.dye]?.name : '';
  g.toast(`${reason}：得称号「${prize.title}」${dyeName ? `、衣色「${dyeName}」` : ''}${prize.sp ? `、修为 +${prize.sp}` : ''}`, 'gold');
  g.audio.play('good');
}

/** 核对四十条事迹与七图满探索，按需补发一次奖赏（绝不重复发奖） */
export function syncDeeds(g) {
  const s = g.save, d = ensureDeeds(s);
  // 顺便同步身上已有药材种类
  for (const [k, n] of Object.entries(s.herb || {})) if (n > 0) d.stat.herbKinds[k] = 1;
  let changed = false;

  for (const deed of DEEDS) {
    if (d.done[deed.id]) continue;
    if (deed.test(s)) {
      d.done[deed.id] = 1;
      changed = true;
      g.toast(`达成事迹「${deed.name}」`, 'gold');
    }
  }

  const totalDone = Object.keys(d.done).length;
  for (const tier of DEED_TIERS) {
    if (totalDone >= tier.need && !d.tiers[tier.need]) {
      d.tiers[tier.need] = 1;
      changed = true;
      awardPrize(g, tier, `阅历满 ${tier.need} 条`);
    }
  }

  for (const mapId of MAP_IDS) {
    if (d.maps[mapId]) continue;
    if (mapProgress(s, mapId).full) {
      d.maps[mapId] = 1;
      changed = true;
      awardPrize(g, MAP_REWARDS[mapId], `${ATLAS[mapId][2]}走满`);
    }
  }
  return changed;
}

/** 每帧检测地标踏足、弹反上升沿及单场收尾计数归零 */
export function stepDeeds(g) {
  const s = g.save, d = ensureDeeds(s), p = g.player;
  if (!p || !g.map) return;
  const meta = MAP_META[g.map.id];
  let dirty = false;
  if (meta) {
    for (const lm of meta.landmarks) {
      if (!d.marks[lm.id] && Math.hypot(p.x - lm.x, p.z - lm.z) <= lm.r) {
        d.marks[lm.id] = 1;
        g.toast(`踏足地标「${lm.name}」`);
        dirty = true;
      }
    }
  }
  // 弹反成功检测（riposte 从 0 跳到正值记一次）
  const rip = (p.riposte || 0) > 0;
  if (rip && !p._deedRip) { d.stat.parries++; dirty = true; }
  p._deedRip = rip;
  // 脱离交战后清空本场不同收尾集合
  const fighting = g.foes.some(f => f.aggro && !f.dead && !f.dummy);
  if (!fighting && g._fightFinishes?.size) g._fightFinishes.clear();
  if (dirty) syncDeeds(g);
}

export function noteHerbPick(g, idx, kind) {
  const d = ensureDeeds(g.save);
  d.herbs[`${g.map.id}:${idx}`] = 1;
  if (kind) d.stat.herbKinds[kind] = 1;
  syncDeeds(g);
}

export function noteKill(g, f) {
  if (f.dummy || f.practice) return;
  const d = ensureDeeds(g.save);
  d.stat.kills++;
  if (f.boss && !f.wounded) d.stat.perfectBoss++;
  syncDeeds(g);
}

export function noteFinish(g, id) {
  const d = ensureDeeds(g.save);
  d.stat.finishers[id] = 1;
  g._fightFinishes ??= new Set();
  g._fightFinishes.add(id);
  if (g._fightFinishes.size > d.stat.maxFightFinishes) d.stat.maxFightFinishes = g._fightFinishes.size;
  syncDeeds(g);
}

export function notePair(g, key) {
  const d = ensureDeeds(g.save);
  d.stat.pairs[key] = 1;
  syncDeeds(g);
}

export function noteStat(g, field) {
  const d = ensureDeeds(g.save);
  d.stat[field] = (d.stat[field] || 0) + 1;
  syncDeeds(g);
}

export function deedDyeOf(s) {
  const id = s?.deeds?.dye;
  return id && DEED_DYES[id] ? DEED_DYES[id].dye : null;
}
