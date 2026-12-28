// 首领怎么应对玩家。数值只放这里，逻辑在 src/game/wit.js。闲游难度一概不用。
// 难在看招和接招：闪过、弹开他的招，或按破绽收尾，才打得实；硬拼只磨得动一层皮。
export const WIT = {
  /** 护体：没露空门时只吃进几成伤害。空门：闪过或弹开一招后露出几息，伤害乘 mul；架住只露一小会儿。shy 躲得远的人护体更厚 */
  ward: { take: .55, shy: { duniang: .39 }, mul: 1.15, open: 2.4, block: .9, note: 5 },
  /** 藏锋：兵器举到头再压一拍才落，亮光仍在落下前。连段里只藏第一刀 */
  hold: { kinds: ['slash', 'combo', 'slam', 'charge', 'palm'], odds: [.16, .32], time: [.22, .5], lead: .24 },
  /** 连环：一招收势紧接下一招，接完歇得更久，那才是还手的时候 */
  chain: { odds: [.34, .55], gap: .1, rest: .9 },
  /** 抢药：服药时他还在 reach 步以内，就立刻抢上来 */
  sip: { reach: 10, odds: .8, moves: ['charge', 'blink', 'palm', 'fan', 'combo'] },
  /** 看破：同一门武学对他连用两回，第二回起只剩几成。中间换一门就好 */
  seen: { mul: .65, life: 12 },
  /** 重招难挡：架住砸、掌、冲锋这几样，多耗几点内力 */
  crush: { slam: 12, palm: 10, charge: 9, spin: 3 },
  /** 宗师难度藏锋、连环更勤 */
  master: 1.35,
};

/** 小兵与精英的应对，从 from 重的敌人起用全套，低重的只会还手 */
export const MOB_WIT = {
  from: 4,
  /** 还手：被打断过还在挨普攻，多半立刻抢攻，否则跳开。wait 同一人隔几息才再来一次，soft 低重敌人的几率 */
  answer: { odds: .75, soft: .4, wait: 2.6, cap: .8, hop: 10, rest: .2 },
  /** 弹开一人，身边几步内没在出手的也愣一下。只给看准了弹的人 */
  daunt: { reach: 4, rest: .7 },
  hold: { kinds: ['slash', 'combo'], odds: .16, elite: .24, time: [.16, .34] },
  /** 绕后：轮不到出手时往侧后走，side 是侧后算到位的角度 */
  flank: { side: 2.1, turn: 1.25 },
};

/** 各人的连环路数：前一招 → 后一招。没写的招不接 */
export const CHAINS = {
  ghost:   { combo: ['blink'], blink: ['combo', 'fan'], fan: ['blink'] },
  duniang: { fan: ['palm'], palm: ['fan'], blink: ['fan'] },
  chief:   { combo: ['slam'], charge: ['combo'], slam: ['combo'] },
  luohan:  { combo: ['palm', 'slam'], palm: ['charge', 'palm'], charge: ['combo'] },
  xie:     { combo: ['charge'], charge: ['combo', 'fan'], fan: ['charge'], blink: ['combo'] },
  master:  { combo: ['palm', 'charge'], charge: ['combo'], palm: ['charge'], fan: ['charge'], blink: ['combo'] },
};
