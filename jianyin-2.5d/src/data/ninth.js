// 九层只改变能做的事。倍率仍由各门自己的成长表计算。
export const NINTH = {
  taijixin: {
    name:'回风步', hint:'借势还招，回一闪',
    desc:'弹反或贴身闪避得势后，借势武学首次命中，补回一次闪避。不能超过上限。',
  },
  jiuyin: {
    name:'寒封经脉', hint:'换招碎冰，再接封穴',
    desc:'一息内换重招碎冰，留下封穴。可接六脉神剑或大力金刚指。已有连招中段优先。',
  },
  beiming: {
    name:'百川归海', hint:'三吸反掌，聚敌破甲',
    desc:'近身连吸三口，反推掌击中后破甲三息，并吸拢小怪。对手正要反击时无法吸气。',
    radius:4, pull:14, armor:3,
  },
  taiji: {
    name:'回锋', hint:'剑圈内弹反，回剑扫敌',
    desc:'剑圈持续时首次弹反，回旋一剑扫开圈内敌人，额外削韧。每次施展只触发一次。',
    mul:.85, poise:38, push:7, delay:.07,
  },
  dugu: {
    name:'破式', hint:'接流血，破守开门',
    desc:'趁流血收尾，破掉守势和待发的反击。对手露出两息空门，后续剑招可乘虚而入。',
    open:2,
  },
  liumai: {
    name:'一线贯穿', hint:'接封穴，剑气穿敌',
    desc:'循封穴接招，命中该对手的每道剑气继续直行，还能打中后方一人。',
  },
  xianglong: {
    name:'震八方', hint:'接失衡，震退群敌',
    desc:'趁失衡收尾，掌风从目标处散开，震散普通飞矢，震退并震晕周围小怪。',
    radius:4.6, stun:.85, push:15,
  },
};

export const perfect = (id,level) => !!NINTH[id] && level >= 9;
