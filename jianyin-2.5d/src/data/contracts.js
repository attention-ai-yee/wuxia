export const TRAITS = {
  armour: { name:'铁衣', tip:'正面护身，绕到背后出手。', color:[.8,.84,.88] },
  quick: { name:'疾影', tip:'受击会横移，留一招追上去。', color:[.43,.95,.86] },
  fire: { name:'烈火', tip:'倒下后地面起火，离开红圈。', color:[1,.64,.35] },
  frost: { name:'寒息', tip:'命中使人迟缓，解毒丹可散寒。', color:[.57,.78,1] },
  lead: { name:'统领', tip:'会催促同伙出手，先引开随从。', color:[1,.87,.47] },
  stand: { name:'不屈', tip:'濒死时不受控制，拉开距离再出手。', color:[.84,.66,.97] },
};
export const ELITE = {
  chance:.38, hp:2.6, xp:2, silver:3, bonus:24, front:.48,
  strafe:1.65, strafeTime:.24, cooldown:2.4,
  wind:1.05, fireLife:3.3, fireRadius:2.7, pulse:.65, fireDamage:.54,
  command:8, haste:.55, low:.23, grit:3.5,
  seconds: [8,25],
};
export const ORDERS = {
  condition:{ fist:'只用拳掌', dry:'不喝药', alive:'不倒下' },
  names:['白浪客','杜长弓','金刀梁','铁石翁','伏影客','青蛇郎','行脚僧','路八方','赤衣客'],
  base:64, pay:18, xp:12, perLevel:4,
  time:105, rush:5, limit:4,
};
