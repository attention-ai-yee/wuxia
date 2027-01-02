// 人情看主角帮过谁，势力只看江湖局势。清剿和失货不能替玩家凭空增加人情。
export const FAVOR = {
  contract: 2, relief: 4, gift: 2, pay: 35, pills: 2, vendetta: 3,
  warn: 5, cooldown: 48, chase: 38, faceOff: 7.5, aid: 12,
  pursuitMaps:['grove','fort'],
  spawnAt:7, chapter:3, approach:2.8, supportGap:7.4,
  tiers:[
    ['未识','相识','托付','生死之交'],
    ['无怨','留意','记恨','追杀'],
    ['未识','相识','感激','恩人'],
  ],
};
export function relations(s) {
  const r=s.road,f=s.flags,returned=f.recoveredLoads||0,paid=f.waybillPaid||0;
  const escort=r.rescued*2+returned+(s.escorts||0)*2+paid+(s.realm?.bond.escort||0);
  const herbs=r.rescued+returned*2+(s.escorts||0)+(s.realm?.herb||0);
  const heat=Math.max(0,r.rescued+returned*2+paid-(f.huntersBeaten||0)*FAVOR.vendetta+(s.realm?.grudge.fort||0));
  return {escort,herbs,heat};
}

export function hasAid(s) {return relations(s).escort>=FAVOR.relief;}
export function owing(s) {
  return Math.max(0,Math.floor(relations(s).herbs/FAVOR.gift)-(s.flags.giftsTaken||0));
}
