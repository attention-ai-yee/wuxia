export const manuals = [
  [
    { name: '长春诀', glyph: '生', note: '气血深厚，命中时回复 2 点气血。', gain: '每层增加 12 气血' },
    { name: '凌虚经', glyph: '风', note: '回气加快，施展轻功只需 15 真气。', gain: '每层增加 4 点每秒回气' },
    {
      name: '赤阳功',
      glyph: '阳',
      note: '剑招威力提升 15%，弹反额外积攒 12 剑意。',
      gain: '每层增加 5% 剑招威力',
    },
  ],
  [
    {
      name: '流云剑法',
      glyph: '云',
      note: '疾势三连更快，第三剑多积攒 10 剑意。',
      gain: '每层提升 6% 威力、3% 攻速',
    },
    {
      name: '听雨剑法',
      glyph: '雨',
      note: '守势弹反时机延长，反击造成额外伤害。',
      gain: '每层提升 6% 威力、8 点反击伤害',
    },
    {
      name: '断岳剑法',
      glyph: '岳',
      note: '破势剑伤害提升 40%，额外削减 25 架势。',
      gain: '每层提升 6% 威力、6 点破势伤害',
    },
  ],
]
export const levels = ['初窥', '小成', '大成', '圆满']
const key = 'jianyin-save-v1'
export function profile() {
  const save = {
    xp: 0,
    selected: [0, 0],
    rank: [
      [0, 0, 0],
      [0, 0, 0],
    ],
    best: 0,
    wins: 0,
    volume: 0.48,
    quality: 2,
    shake: true,
    aid: true,
  }
  try {
    let a = JSON.parse(localStorage.getItem(key))
    if (
      a &&
      [0, 1].every(
        (i) =>
          manuals[i][a.selected[i]] &&
          a.rank[i].length === 3 &&
          a.rank[i].every((n) => Number.isInteger(n) && n >= 0 && n <= 3),
      ) &&
      Number.isFinite(a.xp)
    )
      Object.assign(save, a)
  } catch {}
  return save
}
export function persist(save) {
  try {
    localStorage.setItem(key, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}
export function cost(save, i, j) {
  return [60, 130, 240, Infinity][save.rank[i][j]]
}
export function train(save, i, j) {
  let n = cost(save, i, j)
  if (save.xp < n) return false
  save.xp -= n
  save.rank[i][j]++
  save.selected[i] = j
  return true
}
export function stats(save) {
  let [inner, art] = save.selected,
    a = save.rank[0][inner],
    b = save.rank[1][art]
  return {
    hp: inner === 0 ? 150 + 12 * a : 120,
    regen: inner === 1 ? 32 + a * 4 : 19,
    atk: (inner === 2 ? 1.15 + 0.05 * a : 1) * (1 + 0.06 * b),
    speed: art === 0 ? 1.18 + b * 0.03 : 1,
    heal: inner === 0 ? 2 : 0,
    dash: inner === 1 ? 15 : 24,
    parry: art === 1 ? 0.35 : 0.217,
    counter: art === 1 ? 28 + b * 8 : 12,
    heavy: art === 2 ? 1.4 : 1,
    extra: art === 2 ? 6 * b : 0,
    break: art === 2 ? 85 : 60,
    focus: (inner === 2 ? 12 : 0) + (save.moonArt ? 10 : 0),
    cloud: art === 0,
  }
}
