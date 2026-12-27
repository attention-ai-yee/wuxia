import { guideStep } from './directions.js';
import { zoneAt } from '../data/zones.js';

// 片区只改变小地图上的地名。地形、镜头和交手都留在原图上。
export function stepZones(g) {
  guideStep(g);
  g.mapZone = zoneAt(g.map.id, g.player.x, g.player.z);
}
