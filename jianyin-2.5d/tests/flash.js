// 模拟玩家看招用的眼睛。首领会藏锋，抬手时就定好时刻去闪会闪早，要等兵器闪光再动。
// 返回真表示这一下闪光头一回被看见。连段里每一刀的闪光各算一次。
export function flashed(f, seen) {
  const a = f.act;
  if (!a?.cue) return false;
  const id = a.followCue ?? -1;
  if (seen.get(a) === id) return false;
  seen.set(a, id);
  return true;
}
