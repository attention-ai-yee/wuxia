import { ROAD as R, REGIONS } from '../data/roads.js';
import { clamp } from '../engine/common.js';

export const market = s => {
  const stock=s.road.power[2];
  return stock<R.stock[0] ? 0 : stock>=R.stock[1] ? 2 : 1;
};
export function askingPrice(s,id,base) {
  return id==='pill'||id==='pill5' ? Math.round(base*R.prices[market(s)]) : base;
}
export function shift(w,values) {
  w.power=w.power.map((v,i)=>clamp(v+values[i],0,R.limit));
}
export function news(w,text) {
  w.news.unshift({time:Math.floor(w.time),text});
  w.news.length=Math.min(w.news.length,R.maxNews);
}
export function secured(s,map,site) {
  const w=s.road;
  if (w.camps[site]) return;
  w.camps[site]=true;
  shift(w,[R.victory,-R.patrol,0]);
  news(w,REGIONS[map]+'的山路已清，威远镖局抽出人手巡路。');
}
export function delivered(s) {
  shift(s.road,[R.protect,-R.victory,R.supply]);
  news(s.road,'你押的镖平安到达，镖局增派人手，青溪药行补了一批药。');
}
