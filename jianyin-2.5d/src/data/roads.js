// 一趟药车以游戏内的行路时间推进。镖局、山寨和药行的数值独立于角色等级。
export const ROAD = {
  map:'grove', unlock:3, first:5, interval:116, pace:1.65, exitPace:2.35,
  path:[[-46,3],[-43,3],[-34,1.4],[-27,4],[-19,7],[-14.6,5.6],[-12,4]],
  ambush:3, radius:15, leave:25, lure:7.8,
  damage:5, round:2.6, minLife:75, maxLife:132, hard:65,
  weak:32, helpAfter:18, maxNews:7, silver:45, protect:9, supply:12,
  prices:[1.20,1,.85], stock:[40,60], day:150, limit:100,
  initial:[48,54,50], patrol:6, victory:4,
  relief:{base:28,min:8,max:88,guaranteed:40}, diverted:.72, cartReach:1.9, swing:.32,
  entry:[-39,3,9],
  raiders:[[3,1.5],[-2.5,-2.1],[.5,-3.2]],
};
export const HOUSES = [
  { name:'威远镖局', stat:'镖力', text:'护镖与清营能增援镖师，镖力越高守住药车的机会越大。' },
  { name:'赤沙寨', stat:'声势', text:'破寨能削弱劫匪。声势过盛，下一趟会多来一人。' },
  { name:'青溪药行', stat:'存药', text:'药车抵达后补货。缺货时金创药涨价，充足时降价。' },
];
export const REGIONS = {
  town:'青溪镇', grove:'听竹林', valley:'回春谷', fort:'赤沙寨',
  temple:'少室山', wudang:'武当云台', snow:'寒山雪岭',
};
export const newRoad = () => ({
  time:0, started:false, next:0, serial:0, cart:null,
  power:[...ROAD.initial], news:[], rescued:0, lost:0, passed:0, camps:{},
});
