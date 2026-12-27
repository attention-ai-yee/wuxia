// 区名和入口取自同一处布景，改路时不会忘记更新舆图。
import { BYWAYS } from './byways.js';

// 路线只给方向，不能代走。按格分摊搜索，绕远路时也不阻塞一整帧。
export const ROUTE = {
  perFrame: 72, maxRise: 1.25, weight: 1.32,
  near: 1.65, closeEnough: 2.6, arrive: 2.6, arriveTalk: 2.2, rejoin: 3.6, look: 14,
};

/** 原有片区和通往新路的入口 */
export const ZONES = {
  town: [
    { id: 't_market', name: '西市商街', x: -38, z: 1 },
    { id: 't_hall', name: '酒肆镖局坊', x: 12, z: -2 },
    { id: 't_upper', name: '上街药铺书院', x: 2, z: -16 },
    { id: 't_south', name: '南岸工坊水街', x: 8, z: 25 },
  ],
  grove: [
    { id: 'g_road', name: '竹林官道', x: -26, z: 4 },
    { id: 'g_north', name: '北溪幽径', x: 6, z: -12 },
    { id: 'g_camp', name: '东营旧寨', x: 38, z: -2 },
    { id: 'g_deep', name: '南竹深林', x: 0, z: 54 },
  ],
  valley: [
    { id: 'v_hut', name: '回春草庐', x: -18, z: -8 },
    { id: 'v_pool', name: '瀑布花潭', x: 14, z: -8 },
    { id: 'v_east', name: '谷东毒泽', x: 36, z: 4 },
    { id: 'v_wild', name: '东岭药径', x: 68, z: 12 },
  ],
  fort: [
    { id: 'f_west', name: '西道险关', x: -30, z: 4 },
    { id: 'f_yard', name: '寨场中庭', x: 6, z: 4 },
    { id: 'f_hall', name: '聚义高台', x: 20, z: -14 },
    { id: 'f_mine', name: '东坡私矿', x: 68, z: 4 },
  ],
  temple: [
    { id: 's_gate', name: '山门前院', x: 0, z: 14 },
    { id: 's_hall', name: '大殿藏经', x: 0, z: -14 },
    { id: 's_west', name: '后山塔林', x: -66, z: 6 },
    { id: 's_south', name: '西岭南麓', x: -24, z: 48 },
  ],
  wudang: [
    { id: 'w_west', name: '试剑云台', x: -16, z: 12 },
    { id: 'w_hall', name: '三清论剑', x: 16, z: -8 },
    { id: 'w_east', name: '东崖松屿', x: 84, z: 10 },
    { id: 'w_south', name: '南崖云峰', x: 64, z: 38 },
  ],
  snow: [
    { id: 'n_lake', name: '冰湖雪道', x: -16, z: 12 },
    { id: 'n_hall', name: '血衣楼台', x: 20, z: -12 },
    { id: 'n_east', name: '东岭雪哨', x: 90, z: 4 },
    { id: 'n_south', name: '南坡冰谷', x: 36, z: 48 },
  ],
};

for (const [map, { name, zone: [x, z], guide: [guide] }] of Object.entries(BYWAYS)) {
  ZONES[map].push({ id: map + '_out', name, x, z, guide });
}

/** 返回坐标所在地图的最近片区 */
export function zoneAt(mapId, x, z) {
  const list = ZONES[mapId];
  if (!list?.length) return null;
  let best = list[0];
  let bd = 1e9;
  for (const z0 of list) {
    const d = Math.hypot(x - z0.x, z - z0.z);
    if (d < bd) {
      bd = d;
      best = z0;
    }
  }
  return best;
}
