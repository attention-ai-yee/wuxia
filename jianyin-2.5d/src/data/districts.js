import { SNOW_SETS } from './snowSets.js';
import { CLOUD_SETS } from './cloudSets.js';
import { COURTS } from './courtSets.js';
import { FOREST_SETS } from './forestSets.js';
import { TOWN_SETS } from './townSets.js';
import { WEST } from './market.js';

export const SET_BUDGET = { outside: 1, parked: 2, lights: [2,3,4] };
export const SITES = { west: { ...WEST, map:'town' }, ...TOWN_SETS, ...FOREST_SETS, ...COURTS, ...CLOUD_SETS, ...SNOW_SETS };

// 先完成原图的道路和摆放，再按地图、种类和原坐标标记。不能顺带接管同名远景。
export function markSites(map) {
  for (const [site,def] of Object.entries(SITES)) {
    if (def.map !== map.id || !def.places) continue;
    for (const [k,x,z] of def.places) {
      const p = map.props.find(p=>p.k===k && Math.abs(p.x-x)<.001 && Math.abs(p.z-z)<.001);
      if (p) p.site = site;
    }
  }
  return map;
}
