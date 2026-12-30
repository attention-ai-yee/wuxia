// 只用于寒山雪岭与陆长风的正式决战。按陆长风自身的气血推进。
export const FINALE = {
  phases:[
    {name:'纳气', hp:1, wait:14, radius:4.8, wind:1.6, damage:.86, draw:0, steal:4, breath:.068},
    {name:'逆流', hp:.62, wait:12, radius:5.3, wind:1.55, damage:.96, draw:1.25, steal:6, breath:.068},
    {name:'归海', hp:.28, wait:10, radius:5.7, wind:1.45, damage:1.12, draw:1.65, steal:8, breath:.055},
  ],
  first:6, closing:2.5, drawStop:1.5, followWind:1.14, followDamage:.86, recovery:.65, interruptRest:1.35,
  breathWait:2, maxStore:36, drain:12, restoreRate:.001, maxHeal:.10,
  guard:.18, counter:.37, link:.3, exposed:.63, opening:4, escape:2,
  colors:[[.62,.73,1],[.72,.53,1],[1,.29,.24]],
  currents:[[.14,.24,.40],[.21,.08,.42],[.57,.07,.08]],
};
