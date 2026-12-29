// 进一张图之前要等齐的贴图。漏掉的（奇遇、伏击里临时出现的人）由 view.batch 随到随画
import { A } from '../engine/assets.js';
import { PROP } from '../engine/view.js';
import { makeMap } from '../data/maps.js';
import { SITES } from '../data/districts.js';
import { FOES } from '../data/foes.js';
import { NPC } from '../data/story.js';

const known = {};
export function needs(id) {
  if (known[id]) return known[id];
  const map = makeMap(id), keys = new Set(['hero', 'slabs', 'brick', 'dirt', 'grass', 'moss', 'cliff']);
  for (const p of map.props) keys.add(PROP[p.k][0]);
  for (const def of Object.values(SITES)) if (def.map === id) for (const [key] of Object.values(def.paints)) keys.add(key);
  for (const key of [...keys]) keys.add('deep_' + key);
  // 木匣、篝火、草药这些小件每张图都有
  for (const key in A.meta.world) if (/^(p_|herb_)/.test(key)) keys.add(key);
  for (const [k] of map.spawns) keys.add(FOES[k]?.sheet);
  for (const n of map.npcs) keys.add(n.sprite || NPC[n.id]?.sheet);
  if (map.boss) keys.add(FOES[map.boss.kind]?.sheet);
  if(id==='grove') keys.add('escort');
  keys.delete(undefined);
  return known[id] = [...keys];
}
