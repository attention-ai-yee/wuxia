import { ARENA } from '../data/lessons.js';

export const EXTRA_SLOT=4;
export function inherit(source, initial) {
  const studyFlags=Object.fromEntries(Object.entries(source.flags||{}).filter(([k])=>k==='studiedUlt'||k.startsWith('manual_')));
  return { ...initial, flags:{...initial.flags,...studyFlags}, cycle:(source.cycle || 0)+1, lv:source.lv, xp:source.xp, sp:source.sp,
    weapons:{...source.weapons}, gear:structuredClone(source.gear || null), weapon:source.weapon, armed:source.armed, slots:[...source.slots], sets:structuredClone(source.sets || null),
    hearts:structuredClone(source.hearts), arenaRecords:{...source.arenaRecords}, skills:{...source.skills}, inner:source.inner, inners:{...source.inners},
    book:structuredClone(source.book || {}), best:structuredClone(source.best || {}), arenaBest:source.arenaBest || 0 };
}

export function seasoned(s,f) {
  if (!s.cycle || f.seasoned) return f;
  f.seasoned=true;
  f.hp=f.maxHp=Math.round(f.maxHp*ARENA.bonus.hp);
  f.atkV*=ARENA.bonus.atk;
  if (f.boss) {
    f.phase=1;
    f.moves=[...f.moves,...(f.rage || [])];
  }
  return f;
}

export function timeBoss(g,dt) {
  if(g.arena || g.escort || g.quests.duel || !g.player.hp) return;
  const f=g.boss;
  if(!f || f.dead || !f.aggro) return;
  f.elapsed=(f.elapsed || 0)+dt;
}
export function recordBoss(g,f) {
  if(!f.boss || g.arena || g.escort || g.quests.duel || f.elapsed===undefined) return;
  const table=g.save.best ??= {};
  const item=table[f.kind] ??= {wins:0,clean:0};
  item.wins++;
  item.time=Math.min(item.time ?? Infinity,Math.max(.01,f.elapsed));
  if(!f.wounded) item.clean++;
}
