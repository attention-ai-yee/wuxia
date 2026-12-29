import { ROAD } from './roads.js';
import { ROADS } from './escort.js';

// 路口以前共用药车的车辙，过了岔口往桥东或竹径南坡去。
const start=ROAD.path.slice(ROAD.ambush,6);
export const FLIGHT = [
  { name:'石桥东头', hint:'往东过石桥', points:[...start,...ROADS.main.pts.slice(0,5)] },
  { name:'南坡竹径', hint:'从岔口折向南坡', points:[...start,...ROADS.south.pts.slice(0,4)] },
];
export const RESCUE = {
  shout:.67, retreat:.34, relief:.5, pace:2.25, lead:2.4, sight:21, stash:7,
  pursuerHp:.72, silver:30, herbs:2, retreatSeconds:3.6, signalTime:2.1,
};
