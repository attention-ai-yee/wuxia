// 同一条心诀可以混搭，只有本派大成后才有下面的合招。论剑台借来的层数不算。
export const JOINT_LEVEL = 30;
export const LIMIT = 40;
export const JOINT = {
  chunyang: {
    id: 'kaishan', name: '日出层崖', how: '满劲命中，沿着出手方向连开三道地裂。',
    wait: 5, n: 3, gap: 1.65, range: 1.5, delay: .11, mul: .92, poise: 34,
  },
  yijin: {
    id: 'jieli', name: '转石回澜', how: '开碑震地，把侧后方的对手卷到身前，露出失衡破绽。',
    wait: 5, range: 4.6, drag: 16, stand: 1.7, pause: .34, delay: .09,
  },
  taijixin: {
    id: 'shuangbu', name: '霜满回廊', how: '借势命中，沿敌人脚下向两侧铺开霜路。',
    wait: 5, n: 2, gap: 1.5, delay: .09, cold: 2,
  },
  jiuyin: {
    id: 'yujin', name: '雪里藏灯', how: '重招碎冰后留下冰焰。敌人踏入会减速、着火，首领更快再受寒。',
    wait: 5, life: 3.2, range: 2.8, every: .55, slow: 1, mul: .29, trim: .34,
  },
  zixia: {
    id: 'jingtun', name: '霞卷孤峰', how: '远处爆燃时，把周围敌人向火心拉拢，再迸出一圈火星。',
    wait: 6, range: 4.7, drag: 17, gather: .06, delay: .43, burst: 2.5, mul: 1.12, poise: 26,
  },
  beiming: {
    id: 'juqi', name: '百川入海', how: '第三口气打回一掌时，化开附近的飞矢，向两侧分出掌风。',
    wait: 5, range: 3.6, spread: .49, speed: 12, life: .56, width: .68, mul: .94, poise: 18,
  },
};

export const PULL = { heavy: .28, settle: 5, near: .1 };

export const CHALLENGE = {
  lone: { name: '背水', how: '不能用药，每过五阵休整一次。', score: 1 },
  quick: { name: '催锋', how: '每阵限时。杂兵四十息，首领九十息。', score: 1, boss: 90, crowd: 40 },
  escort: { name: '双影', how: '每一阵多一名护卫，高手登台时也一样。', score: 1,
    kinds: ['archer', 'blade', 'disciple', 'blood'] },
};
export const TRIAL_BONUS = { silver: .25, xp: .35 };

// 旧战固定等级。逐地再战，每个难度只有初胜奖。高境界不回头刷同一档。
export const REPRISE = [
  { name: '旧招', lv: 0, level: 25, hp: 1, atk: 1, xp: 1.2, silver: 180, how: '重走故地，拆解当年的招式。' },
  { name: '变招', lv: 30, level: 31, hp: 1.22, atk: 1.08, xp: 1, silver: 280, phase: true,
    how: '对手一开场就使出后手。' },
  { name: '合围', lv: 35, level: 36, hp: 1.34, atk: 1.15, xp: 1, silver: 380, phase: true, aid: true,
    how: '对手带来一名同伴，须将两人都击倒。' },
  { name: '问鼎', lv: 40, level: 40, hp: 1.5, atk: 1.22, xp: 0, silver: 580, phase: true, aid: true, lone: true,
    how: '二人联手，不能服药。' },
];
export const DUEL = {
  ghost:   { ally: 'blade', title: '竹风过耳', note: '竹叶擦过刀背。听清这一响，就知道第二刀从哪来。' },
  duniang: { ally: 'poison', title: '药炉余温', note: '药香和毒雾一处飘来。先看风往哪边走。' },
  chief:   { ally: 'brute', title: '旌旗向北', note: '沙地上的脚印深浅不一。深的那一步，正是他借力的地方。' },
  luohan:  { ally: 'monk', title: '暮鼓回山', note: '钟声收尽，棍头还停在半空。急着还手，反落下风。' },
  xie:     { ally: 'disciple', title: '一线青天', note: '白衣掠过云隙，先到的是剑影。记住他落脚的那块石头。' },
  master:  { ally: 'blood', title: '雪落无声', note: '这一回，雪地上只有你自己的脚印。' },
};
export const ECHO = {
  reach: 2.6, distance: 5, pause: 1.8, companion: 3, wait: 1.1, rest: 1.7,
  floor: { hp: 1950, atk: 29 },
};

// 首次过每道关口才结算。再入江湖沿用原来的阶梯，无须重练这些基础。
export const REVIEW = {
  points: [.75, .5, .25, 0],
  xp: .45,
  notes: {
    ghost: '杜三更一隐身，先别追。等刀光露出来再向侧面闪。',
    duniang: '脚下起毒圈就先走开。把解毒的药配到副药格，能少挨几下。',
    chief: '寨主沉肩要撞时，往两边让。见他抡刀，留一步退出刀圈。',
    luohan: '圆觉收掌才是空当。引他震地，等他落稳再还手，别急着连闪。',
    xie: '谢孤鸿的剑直来直去。闪到身侧，趁他收剑时近身。',
    master: '陆长风坐下便要调息。留一门重招，在他回气前出手。',
  },
};
