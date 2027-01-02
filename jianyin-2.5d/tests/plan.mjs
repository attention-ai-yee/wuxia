import { readShard, selectTests } from './shards.mjs';

// 注册表决定全量范围。只有明确列出的纯逻辑项可以离开浏览器。
const quick = [
  '伤害与冷却', '入门拳脚', '入门连段', '普攻收招', '弹反与格挡', '闪避次数', '预输入与取消',
  '转向与急停', '开局成长', '首领攻势', '西市布景', '立体街段', '人物中轴', '主角动作', '敌人动作',
];
const balance = ['难度', '精英', '打斗节奏', '门派强弱', '六派实战', '两种打法', '接招对比', '看招与乱打', '小兵应对', '赤沙刀实战'];
const logic = [
  ...quick, ...balance, '秘籍研习', '九层变化', '云台剑罡', '寒山决战', '拆解守势', '新武学', '武学威力', '弓', '兵器距离', '破绽搭配', '共鸣', '流派',
  '六种合招', '瞄准', '武学内功兵器组合', '疗伤药', '敌人配合', '脱战与追击',
  '心诀文字', '武学规范', '敌招规范', '存档读档', '争营推演', '支线', '护镖', '悬赏', '野地', '绕路', '地势', '地图可达', '入口缓冲', '山地连通', '旧行迹落脚', '鸟雀',
];
const smoke = ['战斗对照', '键位', '人物与版本'];
const modes = new Map([['--quick', quick], ['--logic', logic], ['--balance', balance], ['--smoke', smoke]]);

export function plan(names, args, env) {
  const shard = readShard(env, args);
  const filters = [...args];
  const mode = filters[0]?.startsWith('--') ? filters.shift() : null;
  if (mode && !modes.has(mode)) throw new Error('未知检查方式 ' + mode);
  const node = new Set(logic);
  if (node.size !== logic.length || smoke.some(n => node.has(n))) throw new Error('重复的检查分组');
  for (const n of [...logic, ...smoke]) if (!names.includes(n)) throw new Error('未登记的检查 ' + n);
  const candidates = mode ? modes.get(mode) : names;
  for (const word of filters) {
    if (!word.trim() || !candidates.some(n => n.includes(word))) throw new Error('本组没有匹配的检查 ' + word);
  }
  const selected = selectTests(candidates, filters, shard);
  return {
    shard,
    data: !mode && (!shard || shard.index === 0),
    logic: selected.filter(n => node.has(n)),
    browser: selected.filter(n => !node.has(n)),
  };
}

// 同一份登记表要覆盖本地全量和六台 CI，不能靠改名把检查漏掉。
export function checkPlans(names) {
  const bad = [];
  const all = plan(names, [], {});
  const jobs = Array.from({ length: 6 }, (_, i) =>
    plan(names, [], { JY_SHARD_INDEX: String(i), JY_SHARD_TOTAL: '6' }));
  const grouped = jobs.flatMap(job => [...job.logic, ...job.browser]);
  if (new Set(grouped).size !== names.length || grouped.length !== names.length ||
      names.some(n => !grouped.includes(n))) bad.push('分组有重复或遗漏');
  if (jobs.filter(job => job.data).length !== 1 || !jobs[0].data) bad.push('基础检查分组错误');
  for (const mode of ['--quick', '--logic', '--balance']) {
    const job = plan(names, [mode], {});
    if (!job.logic.length || job.browser.length) bad.push(mode + ' 启动了浏览器或没有跑检查');
  }
  const close = plan(names, ['--smoke'], {});
  if (close.logic.length || close.browser.length > 3 || !close.browser.includes('战斗对照'))
    bad.push('收口抽检范围异常');
  for (const key of ['普攻收招', '开局成长', '难度', '门派强弱', '六派实战', '打斗节奏', '支线', '西市布景', '立体街段', '人物中轴', '主角动作', '敌人动作']) {
    const one = plan(names, [key], {});
    if (!one.logic.includes(key) || one.browser.length) bad.push(key + ' 没有独立走 Node');
  }
  for (const key of ['人物与版本', '键位', '前景遮挡', '场景规范', '声音规范']) {
    if (!all.browser.includes(key)) bad.push(key + ' 没有验成品');
  }
  for (const args of [['没有这项检查'], ['--logic', '人物与版本'], ['--未知']]) {
    try { plan(names, args, {}); bad.push(args.join(' ') + ' 应报错'); }
    catch { /* 筛错名字不能空跑报绿 */ }
  }
  return bad;
}
