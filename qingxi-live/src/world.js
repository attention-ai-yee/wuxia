// 3800 × 2300 无缝广角青溪大世界数据（全面接入原仓手绘地标、建筑、植被与 12 位江湖人物）

export const WORLD_W = 3800;
export const WORLD_H = 2300;

export const REGIONS = [
  { id: 'town', name: '青溪镇', sub: '酒肆长街 · 市井安全区', check: (x) => x < 1160 },
  { id: 'ferry', name: '青溪渡', sub: '秋水石桥 · 渡口官道', check: (x) => x >= 1160 && x < 1760 },
  { id: 'fort', name: '赤沙寨', sub: '双塔木寨 · 匪首盘踞', check: (x, y) => x >= 2780 && y < 1400 },
  { id: 'valley', name: '回春谷', sub: '草庐花溪 · 隐世医谷', check: (x, y) => x >= 1760 && y >= 1490 },
  { id: 'grove', name: '听竹林', sub: '苍翠竹海 · 官道险途', check: () => true },
];

export function getRegionAt(x, y) {
  for (const r of REGIONS) {
    if (r.check(x, y)) return r;
  }
  return REGIONS[4];
}

// 青溪江蜿蜒河道
export function getRiverCenterX(y) {
  return 1450 + Math.sin(y * 0.0026) * 56 + Math.cos(y * 0.0013) * 24;
}

export function getRiverHalfWidth(y) {
  const dockBulge = Math.exp(-Math.pow((y - 1340) / 270, 2)) * 28;
  return 98 + dockBulge;
}

export const BRIDGES = [
  { id: 'main_bridge', name: '青溪石拱桥', x1: 1255, x2: 1645, y1: 945, y2: 1095, style: 'stone' },
  { id: 'south_bridge', name: '南渡木栈桥', x1: 1295, x2: 1615, y1: 1815, y2: 1920, style: 'wood' },
];

// 石拱桥严格沿上方拱形桥面通行（绝不踩进下方桥洞水里！）
export function isOnBridge(x, y) {
  for (const b of BRIDGES) {
    if (x < b.x1 || x > b.x2) continue;
    if (b.style === 'stone') {
      const t = (x - b.x1) / (b.x2 - b.x1); // 0..1
      const archLift = Math.sin(t * Math.PI) * 34; // 桥心向上隆起
      const deckTop = 988 - archLift;
      const deckBot = 1046 - archLift * 0.85;
      if (y >= deckTop && y <= deckBot) return true;
    } else if (y >= b.y1 && y <= b.y2) {
      return true;
    }
  }
  return false;
}

export function isInWater(x, y) {
  if (isOnBridge(x, y)) return false;
  // 回春谷瀑下青潭
  const dxPond = (x - 3320) / 175;
  const dyPond = (y - 1830) / 115;
  if (dxPond * dxPond + dyPond * dyPond < 1) return true;

  const cx = getRiverCenterX(y);
  const hw = getRiverHalfWidth(y);
  return Math.abs(x - cx) < hw;
}

// 手绘建筑（采用真实切图 b_wine_street / b_apothecary / b_escort / b_cottage / b_fort_gate / b_tavern）
export const BUILDINGS = [
  {
    id: 'wine_street',
    spriteKey: 'b_wine_street',
    name: '青溪酒肆',
    x: 470,
    y: 785,
    drawH: 255,
    colliders: [{ x: 165, y: 635, w: 610, h: 138 }],
    lanterns: [{ x: 392, y: 705 }, { x: 558, y: 705 }, { x: 255, y: 718 }],
  },
  {
    id: 'apothecary',
    spriteKey: 'b_apothecary',
    name: '济世药铺',
    x: 915,
    y: 785,
    drawH: 196,
    colliders: [{ x: 785, y: 660, w: 260, h: 116 }],
    lanterns: [{ x: 830, y: 710 }],
  },
  {
    id: 'escort_hq',
    spriteKey: 'b_escort',
    name: '威远镖局',
    x: 1125,
    y: 800,
    drawH: 196,
    colliders: [{ x: 1005, y: 678, w: 235, h: 112 }],
    lanterns: [{ x: 1055, y: 735 }, { x: 1190, y: 735 }],
  },
  {
    id: 'smith',
    spriteKey: 'b_cottage',
    name: '老陈打铁坊',
    x: 430,
    y: 1410,
    drawH: 205,
    colliders: [{ x: 300, y: 1285, w: 260, h: 116 }],
    lanterns: [{ x: 365, y: 1355 }, { x: 495, y: 1355 }],
  },
  {
    id: 'cottage',
    spriteKey: 'b_cottage',
    name: '回春草庐',
    x: 2710,
    y: 1755,
    drawH: 215,
    colliders: [{ x: 2575, y: 1625, w: 270, h: 118 }],
    lanterns: [{ x: 2645, y: 1700 }],
  },
  {
    id: 'fort_gate',
    spriteKey: 'b_fort_gate',
    name: '赤沙寨门',
    x: 2875,
    y: 745,
    drawH: 235,
    // 中间门洞留宽敞通道可径直冲入，左右哨塔与栅栏实心碰撞
    colliders: [
      { x: 2705, y: 625, w: 120, h: 112 },
      { x: 2925, y: 625, w: 120, h: 112 },
    ],
    lanterns: [{ x: 2810, y: 660 }, { x: 2940, y: 660 }],
  },
];

// 赤沙寨木栅栏围墙（合围营地，西门直入 + 南墙留奇袭小缺口）
export const WALLS = [
  { x: 2855, y: 270, w: 34, h: 355 },
  { x: 2855, y: 825, w: 34, h: 420 },
  { x: 2855, y: 255, w: 770, h: 34 },
  { x: 3595, y: 255, w: 34, h: 990 },
  { x: 2855, y: 1215, w: 310, h: 34 },
  { x: 3305, y: 1215, w: 324, h: 34 },
];

// 手绘自然景物、渡口设施与市井小品（全部用真实 RGBA 手绘贴图！）
export const PROPS = [
  // 青溪渡码头、石栏、暖灯笼乌篷船（致敬你上传的《青溪渡》画面！）
  { type: 'sprite', spriteKey: 'p_dock', x: 1325, y: 1215, drawH: 108, r: 0 },
  { type: 'sprite', spriteKey: 'p_boat_lantern', x: 1395, y: 1295, drawH: 112, bobOffset: 0.3, r: 28 },
  { type: 'sprite', spriteKey: 'p_boat', x: 1410, y: 1470, drawH: 108, bobOffset: 2.2, r: 28 },
  { type: 'sprite', spriteKey: 'p_boat', x: 1375, y: 810, drawH: 98, bobOffset: 4.1, r: 26 },
  { type: 'sprite', spriteKey: 'p_quay_wall', x: 1265, y: 1150, drawH: 38, r: 0 },
  { type: 'sprite', spriteKey: 'p_stone_rail', x: 1255, y: 925, drawH: 34, r: 0 },

  // 青溪镇市井烟火
  { type: 'sprite', spriteKey: 'p_stall', x: 230, y: 920, drawH: 112, r: 24 },
  { type: 'sprite', spriteKey: 'p_table', x: 365, y: 895, drawH: 66, r: 18 },
  { type: 'sprite', spriteKey: 'p_table', x: 520, y: 895, drawH: 66, r: 18 },
  { type: 'sprite', spriteKey: 'p_jars', x: 640, y: 830, drawH: 72, r: 16 },
  { type: 'sprite', spriteKey: 'p_well', x: 755, y: 1265, drawH: 115, r: 26 },
  { type: 'sprite', spriteKey: 'p_crates', x: 1185, y: 900, drawH: 78, r: 20 },
  { type: 'sprite', spriteKey: 'p_crates', x: 1190, y: 1185, drawH: 78, r: 20 },
  { type: 'sprite', spriteKey: 'p_signpost', x: 1715, y: 935, drawH: 92, r: 12 },

  // 垂柳、红枫、秋树（渡口与长街点睛之笔）
  { type: 'sprite', spriteKey: 't_willow', x: 175, y: 745, drawH: 235, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_maple', x: 1265, y: 745, drawH: 225, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_autumn', x: 745, y: 660, drawH: 195, r: 22, sway: true },
  { type: 'sprite', spriteKey: 't_willow', x: 1690, y: 860, drawH: 215, r: 22, sway: true },
  { type: 'sprite', spriteKey: 't_maple', x: 1740, y: 1255, drawH: 195, r: 22, sway: true },
  { type: 'sprite', spriteKey: 't_pine', x: 255, y: 1220, drawH: 210, r: 22 },

  // 听竹林大片手绘墨竹与青苔奇石（可绕树挡箭）
  { type: 'sprite', spriteKey: 't_bamboo_dense', x: 1855, y: 725, drawH: 215, r: 26, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo', x: 2005, y: 615, drawH: 195, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo_dense', x: 2180, y: 690, drawH: 220, r: 26, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo', x: 2340, y: 545, drawH: 205, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo_dense', x: 2060, y: 910, drawH: 210, r: 25, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo', x: 2320, y: 875, drawH: 200, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo_dense', x: 2515, y: 645, drawH: 215, r: 26, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo_dense', x: 1945, y: 1275, drawH: 215, r: 26, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo', x: 2165, y: 1235, drawH: 205, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo_dense', x: 2390, y: 1315, drawH: 215, r: 26, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo', x: 2620, y: 1215, drawH: 205, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo_dense', x: 1865, y: 455, drawH: 225, r: 26, sway: true },
  { type: 'sprite', spriteKey: 't_bamboo_dense', x: 2255, y: 380, drawH: 225, r: 26, sway: true },
  { type: 'sprite', spriteKey: 't_rock', x: 2135, y: 770, drawH: 115, r: 26 },
  { type: 'sprite', spriteKey: 't_rock', x: 2520, y: 1090, drawH: 118, r: 26 },

  // 回春谷桃花树、老榕树、花丛与奇石
  { type: 'sprite', spriteKey: 't_plum', x: 2465, y: 1650, drawH: 210, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_plum', x: 2920, y: 1685, drawH: 215, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_plum', x: 3035, y: 1985, drawH: 205, r: 24, sway: true },
  { type: 'sprite', spriteKey: 't_banyan', x: 2195, y: 1765, drawH: 240, r: 28, sway: true },
  { type: 'sprite', spriteKey: 't_plum', x: 1920, y: 1960, drawH: 200, r: 22, sway: true },
  { type: 'sprite', spriteKey: 't_bush', x: 2440, y: 1875, drawH: 72, r: 0 },
  { type: 'sprite', spriteKey: 't_bush', x: 2845, y: 1910, drawH: 74, r: 0 },
  { type: 'sprite', spriteKey: 't_rock', x: 3125, y: 1715, drawH: 135, r: 30 },

  // 赤沙寨山岩、货箱、竹栏与篝火
  { type: 'sprite', spriteKey: 't_pine', x: 3010, y: 395, drawH: 195, r: 24 },
  { type: 'sprite', spriteKey: 't_rock', x: 3015, y: 1130, drawH: 128, r: 28 },
  { type: 'sprite', spriteKey: 't_rock', x: 3495, y: 1015, drawH: 138, r: 30 },
  { type: 'sprite', spriteKey: 't_rock', x: 3505, y: 425, drawH: 132, r: 28 },
  { type: 'sprite', spriteKey: 'p_crates', x: 3145, y: 635, drawH: 82, r: 20 },
  { type: 'sprite', spriteKey: 'p_fence', x: 2635, y: 895, drawH: 64, r: 0 },
  { type: 'campfire', x: 2630, y: 805 },
  { type: 'campfire', x: 3205, y: 765 },
  { type: 'campfire', x: 3365, y: 530 },
];

export function createInitialHerbs() {
  return [
    { id: 'h1', name: '青溪草', x: 1915, y: 825, picked: false },
    { id: 'h2', name: '青溪草', x: 2225, y: 630, picked: false },
    { id: 'h3', name: '竹心莲', x: 2440, y: 975, picked: false },
    { id: 'h4', name: '青溪草', x: 2085, y: 1365, picked: false },
    { id: 'h5', name: '竹心莲', x: 2565, y: 1375, picked: false },
    { id: 'h6', name: '回春兰', x: 3045, y: 1810, picked: false },
    { id: 'h7', name: '回春兰', x: 2335, y: 1945, picked: false },
  ];
}

export function createInitialChests() {
  return [
    {
      id: 'c_grove',
      name: '竹林暗匣',
      x: 2395,
      y: 485,
      opened: false,
      reward: { silver: 30, darts: 12, caltrops: 3, msg: '开启竹林暗匣：银两 +30、飞镖 +12、铁蒺藜 +3' },
    },
    {
      id: 'c_valley',
      name: '瀑边剑匣',
      x: 3185,
      y: 1985,
      opened: false,
      reward: { silver: 35, maxQi: 20, darts: 8, msg: '开启瀑边剑匣：悟得吐纳残篇，内息上限 +20，银两 +35' },
    },
    {
      id: 'c_fort1',
      name: '赤沙劫镖箱',
      x: 3240,
      y: 655,
      opened: false,
      reward: { silver: 55, darts: 12, gourd: 2, msg: '开启赤沙劫镖箱：银两 +55、飞镖 +12、酒葫芦回满 +2' },
    },
    {
      id: 'c_fort2',
      name: '寨主秘藏箱',
      x: 3500,
      y: 745,
      opened: false,
      reward: { silver: 80, maxHp: 25, msg: '开启寨主秘藏箱：得大还丹气血上限 +25，银两 +80' },
    },
  ];
}

// 江湖众生 NPC（全部使用 locals.png + actors.png 独立手绘人物！）
export function createInitialNpcs() {
  return [
    { id: 'innkeeper', name: '顾掌柜', role: '青溪镇 · 青溪酒肆', x: 470, y: 845, spriteKey: 'npc_innkeeper', facing: 1 },
    { id: 'apothecary', name: '白须老郎中', role: '青溪镇 · 济世药铺', x: 910, y: 845, spriteKey: 'npc_apothecary', facing: 1 },
    { id: 'escort_master', name: '沈镖头', role: '青溪镇 · 威远镖局', x: 1125, y: 870, spriteKey: 'guard', facing: 1 },
    { id: 'blacksmith', name: '老陈铁匠', role: '青溪镇 · 铁匠铺', x: 445, y: 1485, spriteKey: 'npc_porter', facing: 1 },
    { id: 'town_guard', name: '镇口护院', role: '青溪渡西岸', x: 1210, y: 1035, spriteKey: 'npc_youth', accessory: 'spear', facing: 1 },
    { id: 'physician', name: '苏女医', role: '回春谷 · 草庐', x: 2685, y: 1875, spriteKey: 'physician', facing: -1 },
    // 市井闲谈百姓（增添江湖烟火气）
    { id: 'scholar', name: '陆书生', role: '青溪镇 · 茶摊', x: 315, y: 955, spriteKey: 'npc_scholar', facing: 1 },
    { id: 'granny', name: '采药阿婆', role: '青溪镇 · 古井旁', x: 830, y: 1275, spriteKey: 'npc_granny', facing: -1 },
  ];
}

export function createInitialEnemies() {
  return [
    // 桥东劫道山贼
    makeEnemy('e_bridge1', '劫道刀客', 'bandit', 1765, 1015),
    makeEnemy('e_bridge2', '劫道刀客', 'bandit', 1825, 1135),
    makeEnemy('e_bridge3', '赤沙悍匪', 'raider', 1940, 1030),
    // 听竹林巡逻与暗弓
    makeEnemy('e_grove1', '竹林刀匪', 'bandit', 2165, 835),
    makeEnemy('e_grove2', '竹林暗弓', 'archer', 2315, 755),
    makeEnemy('e_grove3', '赤沙悍匪', 'raider', 2525, 860),
    makeEnemy('e_grove4', '竹林刀匪', 'bandit', 2285, 1165),
    makeEnemy('e_grove5', '竹林暗弓', 'archer', 2515, 1110),
    // 赤沙寨营地与双哨塔
    makeEnemy('e_fort1', '寨门悍匪', 'raider', 2785, 710),
    makeEnemy('e_fort2', '寨门刀匪', 'bandit', 2785, 800),
    makeEnemy('e_fort3', '哨塔箭手', 'archer', 3025, 550),
    makeEnemy('e_fort4', '赤沙悍匪', 'raider', 3130, 775),
    makeEnemy('e_fort5', '赤沙刀客', 'bandit', 3245, 885),
    makeEnemy('e_fort6', '赤沙暗弓', 'archer', 3320, 595),
    // 黑披风赤沙寨主（Boss）
    makeEnemy('boss_chief', '赤沙寨主 · 雷震天', 'boss', 3410, 755),
  ];
}

export function makeEnemy(id, name, kind, x, y) {
  const isBoss = kind === 'boss';
  const isArcher = kind === 'archer';
  const isRaider = kind === 'raider';
  return {
    id,
    name,
    kind,
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    facing: -1,
    radius: isBoss ? 22 : 16,
    hp: isBoss ? 280 : isRaider ? 105 : isArcher ? 58 : 82,
    maxHp: isBoss ? 280 : isRaider ? 105 : isArcher ? 58 : 82,
    speed: isBoss ? 132 : isArcher ? 106 : 124,
    damage: isBoss ? 24 : isRaider ? 18 : isArcher ? 12 : 15,
    detectRange: isBoss ? 350 : isArcher ? 345 : 275,
    attackRange: isBoss ? 86 : isArcher ? 300 : 60,
    state: 'idle',
    stateTimer: Math.random() * 1.5,
    patrolAngle: Math.random() * Math.PI * 2,
    attackAngle: Math.PI,
    attackType: 'slash',
    hitFlash: 0,
    hurtTimer: 0,
    slowTimer: 0,
    alertTimer: 0,
    animTime: Math.random() * 5,
    alive: true,
    silverDrop: isBoss ? 120 : isRaider ? 18 : isArcher ? 14 : 12,
  };
}

export const ESCORT_WAYPOINTS = [
  { x: 1150, y: 1018 },
  { x: 1450, y: 985 },
  { x: 1750, y: 1018 },
  { x: 2040, y: 1045 },
  { x: 2300, y: 1080 },
  { x: 2475, y: 1320 },
  { x: 2585, y: 1625 },
  { x: 2635, y: 1855 },
];

export function resolveWorldCollision(entity, nextX, nextY) {
  const r = entity.radius || 15;
  let x = Math.max(52, Math.min(WORLD_W - 52, nextX));
  let y = Math.max(250, Math.min(WORLD_H - 52, nextY)); // 北岸留给远山画卷

  // 过青溪石拱桥顺坡自动引流：按住 D/A 直线走即可顺滑上下拱桥，绝不卡栏杆也不踩水洞！
  const mainB = BRIDGES[0];
  if (x >= mainB.x1 - 12 && x <= mainB.x2 + 12 && y >= 942 && y <= 1068) {
    const t = Math.max(0, Math.min(1, (x - mainB.x1) / (mainB.x2 - mainB.x1)));
    const archLift = Math.sin(t * Math.PI) * 34;
    const deckTop = 988 - archLift;
    const deckBot = 1046 - archLift * 0.85;
    if (y < deckTop + 4) y = Math.min(deckTop + 4, y + 6);
    if (y > deckBot - 4) y = Math.max(deckBot - 4, y - 6);
  }

  if (isInWater(x, entity.y)) x = entity.x;
  if (isInWater(x, y)) y = entity.y;

  const pushFromRect = (rect) => {
    const cx = Math.max(rect.x, Math.min(x, rect.x + rect.w));
    const cy = Math.max(rect.y, Math.min(y, rect.y + rect.h));
    const dx = x - cx;
    const dy = y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < r * r) {
      const d = Math.sqrt(d2) || 0.001;
      const overlap = r - d;
      x += (dx / d) * overlap;
      y += (dy / d) * overlap;
    }
  };

  for (const b of BUILDINGS) {
    for (const c of b.colliders) pushFromRect(c);
  }
  for (const w of WALLS) pushFromRect(w);

  for (const p of PROPS) {
    if (!p.r) continue;
    const dx = x - p.x;
    const dy = y - p.y;
    const minDist = r + p.r * 0.5;
    const d2 = dx * dx + dy * dy;
    if (d2 < minDist * minDist) {
      const d = Math.sqrt(d2) || 0.001;
      const overlap = minDist - d;
      x += (dx / d) * overlap;
      y += (dy / d) * overlap;
    }
  }
  return { x, y };
}
