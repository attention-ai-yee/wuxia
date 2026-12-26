// 心诀与悟道石文字检查：36 条心诀、6 位守关强敌、6 处营地一个不缺，石刻 20-40 字，无重复句子

const EXPECTED_HEARTS = [
  '反震', '以守换劲', '不动如山', '开山', '摧城', '千斤坠',
  '借力', '牵引', '留势', '拨千斤', '绵掌', '圆融',
  '连环碎', '霜步', '寒芒', '冰影', '彻骨', '玄冰',
  '火羽', '余烬', '退火', '聚焰', '顺风', '霞照',
  '聚气', '护体', '归元', '凝神', '长虹', '一气',
  '鲸吞', '化劲', '逆脉', '贴骨', '倒流', '同归',
];
const EXPECTED_GUARDS = ['liu', 'heng', 'huo', 'jieseng', 'qingfeng', 'xuejian'];
const EXPECTED_CAMPS = ['zhuzhai', 'wudu', 'kuang', 'houshan', 'yunya', 'weisuo'];

export function heartLore({ J }) {
  const { HEART_LORE, GUARD_LORE, CAMP_LORE } = J().LORE, bad = [];
  const check = (ok, m) => { if (!ok) bad.push(m); };
  const seen = new Set();
  const track = (tag, text) => {
    const s = String(text || '').trim();
    check(s.length > 0, `${tag} 为空`);
    if (seen.has(s)) bad.push(`${tag} 出现重复句子：${s}`);
    seen.add(s);
  };

  const hKeys = Object.keys(HEART_LORE);
  check(hKeys.length === 36, `心诀应为 36 条，实际 ${hKeys.length}`);
  for (const name of EXPECTED_HEARTS) {
    const h = HEART_LORE[name];
    if (!h) { bad.push(`缺少心诀「${name}」`); continue; }
    track(`心诀「${name}」from`, h.from);
    track(`心诀「${name}」stone`, h.stone);
    track(`心诀「${name}」say`, h.say);
    const len = [...h.stone].length;
    check(len >= 20 && len <= 40, `心诀「${name}」悟道石字数 ${len} 不在 20-40 字之间`);
  }

  check(Object.keys(GUARD_LORE).length === 6, `守关强敌应为 6 人，实际 ${Object.keys(GUARD_LORE).length}`);
  for (const id of EXPECTED_GUARDS) {
    const g = GUARD_LORE[id];
    if (!g) { bad.push(`缺少守关强敌 ${id}`); continue; }
    check(Array.isArray(g.origin) && g.origin.length === 3, `${id} 来历应为三句`);
    (g.origin || []).forEach((s, i) => track(`守关 ${id} 来历${i + 1}`, s));
    track(`守关 ${id} 半血`, g.half);
    track(`守关 ${id} 败后`, g.after);
  }

  check(Object.keys(CAMP_LORE).length === 6, `营地应为 6 处，实际 ${Object.keys(CAMP_LORE).length}`);
  for (const id of EXPECTED_CAMPS) {
    const c = CAMP_LORE[id];
    if (!c) { bad.push(`缺少营地 ${id}`); continue; }
    check(Array.isArray(c.lines) && c.lines.length === 2, `营地 ${id} 应为两句`);
    (c.lines || []).forEach((s, i) => track(`营地 ${id} 第${i + 1}句`, s));
  }
  return bad;
}
