// 这些老用例把玩家操作、敌招和 Three.js 的 UUID 放在了同一条随机序列上。
// 保留原样本的取数位置，不在 Node 里创建网格。新用例应像「打斗节奏」那样分开取数。
import { REST, WTEX } from '../src/game/actor.js';

const shared = new Set(['精英', '难度', '六派实战', '门派强弱', '两种打法', '接招对比', '破绽搭配', '战斗对照']);

// 0.22.2 固定场景第一次加载时的 Math.random 调用次数。同图复用不消耗。
// 对应地形与水面、桥和台阶、静物及其阴影和倒影，不包含生成敌人时的随机数。
const opening = { grove: 900, valley: 1020, fort: 608, temple: 744, wudang: 720, snow: 936, town: 1452 };
function advance(count) {
  for (let i = 0; i < count; i++) Math.random();
}

export function replaySamples(name, game) {
  if (!shared.has(name)) return;
  const { view } = game, load = view.load, draw = game.drawWorld;
  const sheets = new Set(), batch = { add() {} };
  // 首次出现的图集才会建立批次。空白尺寸只给兵器定位读取，贴图和像素仍由成品检查。
  for (const key of Object.keys(REST)) WTEX[key] ??= { image: { width: 1, height: 1 } };
  let first;
  view.load = function(map) {
    if (this.map?.id !== map.id) advance(opening[map.id]);
    load.call(this, map);
    sheets.clear();
    first = true;
  };
  view.batch = view.sprite = key => {
    if (!sheets.has(key)) {
      sheets.add(key);
      // 每个 UUID 取四个随机数。普通批次五个对象，水面倒影再加两个。
      advance((view.map.water ? 7 : 5) * 4);
    }
    return batch;
  };
  const newActor = f => !f.dummy && !sheets.has(f.sheet);
  return dt => {
    const p = game.player;
    // 闲置手持不再清空 p.wpn，改查实际会创建的图集批次。
    const gear = game.kind();
    const active = p.combatT > 0 || p.guard || p.act;
    const newlyHeld = gear !== 'fist' && !sheets.has('wpn_' + gear) &&
      (active || !sheets.has('wpn_' + gear + '_carry'));
    if (first || newlyHeld || game.foes.some(newActor)) {
      first = false;
      draw.call(game, dt);
    }
  };
}
