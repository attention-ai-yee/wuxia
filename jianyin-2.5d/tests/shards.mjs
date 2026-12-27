// 按 GitHub 上的相对耗时分组。普通检查权重为 1，新检查自动参加。
const weights = new Map([
  ['人物融入', 16], ['物件不闪', 15], ['武学窗口缩放', 11], ['场景规范', 10],
  ['前景遮挡', 9], ['视野裁剪', 7], ['战斗特效', 4], ['收尾键', 3],
  ['战斗收势', 3], ['门派强弱', 3], ['六派实战', 2], ['打斗节奏', 2],
]);
const weight = name => weights.get(name) ?? 1;

export function readShard(env, filters) {
  const { JY_SHARD_INDEX: index, JY_SHARD_TOTAL: total } = env;
  if (index === undefined && total === undefined) return null;
  if (!/^\d+$/.test(index) || !/^\d+$/.test(total) || Number(index) >= Number(total)) {
    throw new Error('检查分组编号或总数有误，编号从 0 开始');
  }
  if (filters.length) throw new Error('分组检查不能再按名称筛选');
  return { index: Number(index), total: Number(total) };
}

export function selectTests(names, filters, shard) {
  if (!names.length) throw new Error('没有找到系统检查');
  if (!shard) return names.filter(n => !filters.length || filters.some(f => n.includes(f)));
  if (shard.total > names.length) throw new Error('分组数超过系统检查数');

  // 各台机器用同一份清单。先安排耗时最长的检查，再往预计最快结束的组里填。
  const groups = Array.from({ length: shard.total }, () => ({ cost: 0, names: [] }));
  for (const name of names.toSorted((a, b) => weight(b) - weight(a))) {
    const group = groups.reduce((a, b) => a.cost <= b.cost ? a : b);
    group.names.push(name);
    group.cost += weight(name);
  }
  return groups[shard.index].names;
}
