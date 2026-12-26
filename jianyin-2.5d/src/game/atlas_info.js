// 舆图各处待办统计：未做支线数与未开木匣数
import { MAP_IDS, makeMap } from '../data/maps.js';
import { SIDE } from '../data/side.js';
import { sitesLeft } from './sites.js';

let mapCache = null;

function allMaps() {
  if (!mapCache) {
    mapCache = Object.fromEntries(MAP_IDS.map(id => [id, makeMap(id)]));
  }
  return mapCache;
}

/** 统计指定地图上还没做的支线（当前可接 + 进行中）和没开的木匣数量 */
export function mapPending(g, mapId) {
  const s = g.save;
  const chests = allMaps()[mapId].chests.map(c => c.id);
  const openLeft = chests.filter(cid => !s.flags?.['chest_' + cid]).length;

  let sideLeft = 0;
  if (mapId === 'town' && !s.flags?.granny) sideLeft++;
  for (const [id, q] of Object.entries(SIDE)) {
    const st = s.side?.[id];
    if (st?.done) continue;
    if (st) {
      const step = g.quests.step(id);
      if (step && g.quests.destination(step) === mapId) sideLeft++;
    } else if (g.quests.available(id)) {
      const home = g.quests.destination({ npc: q.npc });
      if (home === mapId) sideLeft++;
    }
  }
  return { side: sideLeft, chest: openLeft, ...sitesLeft(s, allMaps()[mapId]) };
}
