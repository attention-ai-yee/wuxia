// 声音总表。所有音效文件的响度已由 tools/make_sfx.py 统一，这里只管用途、音量与变体。
// f 文件名（n 为变体个数），v 音量（dB，越接近 0 越响），gap 同名最短间隔秒，max 同时最多几个，j 音高随机幅度
const S = (f, n, v, o = {}) => ({ f: n ? Array.from({ length: n }, (_, i) => `${f}_${i + 1}`) : [f], v, ...o });

/** 各类声音该落在的音量区间：越要紧的越响。声音规范按这里检查 */
export const SOUND_RULE = {
  ui: [-22, -9], step: [-26, -18], swing: [-17, -10], hit: [-10, -4], guard: [-8, -1], alert: [-9, -2], skill: [-10, 0], world: [-18, -5], amb: [-26, -8],
  repeat: 2,            // 常响的声音至少几个变体
  delay: .06,           // 按键到出声，文件开头最多空这么久
  hitLow: .38,          // 打击、格挡、破防与受击 150 Hz 以下占比上限，避免听起来像敲大鼓发闷
  music: .42,           // 配乐音量系数
};

export const SOUNDS = {
  // 挥动
  swing_fist: S('swing_fist', 3, -14, { c: 'swing' }), swing_sword: S('swing_sword', 3, -13, { c: 'swing' }), swing_saber: S('swing_saber', 3, -12, { c: 'swing' }), swing_heavy: S('swing_heavy', 2, -10, { c: 'swing' }),
  // 命中
  hit_fist: S('hit_fist', 4, -6, { c: 'hit' }), hit_blade: S('hit_blade', 4, -6, { c: 'hit' }), hit_qi: S('hit_qi', 3, -7, { c: 'hit' }), hit_dart: S('hit_dart', 3, -9, { c: 'hit' }), hit_heavy: S('hit_heavy', 3, -5, { c: 'hit', gap: .09 }),
  // 攻防要紧的提示：一听就懂
  block: S('block', 3, -6, { c: 'guard' }), parry: S('parry', 2, -1.5, { c: 'guard', duck: .5 }), deflect: S('block', 3, -8, { c: 'guard', rate: 1.35 }),
  hurt: S('hurt', 3, -3, { c: 'alert' }), stagger: S('stagger', 0, -3, { c: 'alert', duck: .5 }), cue: S('cue', 0, -9, { c: 'alert', gap: .08 }), lowhp: S('lowhp', 0, -8, { c: 'alert' }), fall: S('fall', 2, -7, { c: 'hit' }), rage: S('rage', 0, -4, { c: 'alert', duck: .6 }),
  // 身法、暗器
  dash: S('dash', 3, -9, { c: 'skill' }), blink: S('blink', 0, -8, { c: 'skill' }), bow: S('bow', 2, -9, { c: 'skill' }), throw: S('throw', 0, -7, { c: 'skill' }),
  // 聚气：按武学分量
  qi_light: S('qi_light', 0, -10, { c: 'skill' }), qi_mid: S('qi_mid', 0, -8, { c: 'skill' }), qi_heavy: S('qi_heavy', 0, -6, { c: 'skill' }),
  // 各门武学
  jingang: S('skill_jingang', 0, -3, { c: 'skill', duck: .3 }), liumai: S('skill_liumai', 6, -8, { c: 'skill', seq: true, j: .01, max: 6 }), yiyang: S('skill_yiyang', 0, -5, { c: 'skill', j: .01 }), taiji: S('skill_taiji', 0, -5, { c: 'skill' }), dragon: S('skill_dragon', 0, -1.5, { c: 'skill', duck: .5 }), bell: S('skill_bell', 0, -4, { c: 'skill', j: .01 }), burst: S('skill_break', 0, -2, { c: 'skill', duck: .5, gap: .1 }), flash: S('skill_flash', 0, -6, { c: 'skill' }), lingbo: S('skill_lingbo', 0, -7, { c: 'skill', j: .01 }), palm: S('skill_palm', 0, -4, { c: 'skill' }), fan: S('skill_fan', 2, -7, { c: 'skill' }), sword_rain: S('skill_sword_rain', 3, -8, { c: 'skill' }), freeze: S('freeze', 0, -6, { c: 'skill' }), ult: S('ult', 0, 0, { c: 'skill', duck: .8, gap: .3 }),
  // 基础武学与收尾
  sweep: S('skill_sweep', 0, -7, { c: 'skill' }), point: S('skill_point', 0, -7, { c: 'skill' }), swallow: S('skill_swallow', 0, -6, { c: 'skill' }), pebble: S('skill_pebble', 3, -9, { c: 'skill' }), grab: S('skill_grab', 0, -7, { c: 'skill' }), ram: S('skill_ram', 0, -4, { c: 'skill' }), combo: S('combo', 0, -6, { c: 'skill', gap: .12 }),
  heal: S('heal', 0, -9, { c: 'world' }), draw: S('draw', 0, -9, { c: 'world' }), sheath: S('sheath', 0, -11, { c: 'world' }),
  // 脚步：按脚下的地面
  step_soil: S('step_soil', 3, -23, { c: 'step' }), step_tile: S('step_tile', 3, -23, { c: 'step' }), step_wood: S('step_wood', 3, -22, { c: 'step' }), step_snow: S('step_snow', 3, -23, { c: 'step' }), step_water: S('step_water', 3, -22, { c: 'step' }),
  // 拾取与界面
  chime: S('loot_chime', 0, -10, { c: 'world', j: 0, gap: .22, max: 1 }),
  jadeChime: S('loot_jade', 0, -7, { c: 'world', j: 0, gap: .4, max: 1 }),
  pluck: S('pluck', 0, -10, { c: 'world' }), chest: S('chest', 0, -8, { c: 'world' }), coins: S('coins', 0, -13, { c: 'world', gap: .25 }), learn: S('learn', 0, -8, { c: 'world', j: 0 }), good: S('good', 0, -8, { c: 'world', j: 0 }), forge: S('block', 3, -8, { c: 'world', rate: .8 }),
  hover: S('ui_hover', 0, -21, { c: 'ui', j: .02, gap: .05 }), click: S('ui_click', 0, -13, { c: 'ui', j: .02 }), deny: S('ui_deny', 0, -12, { c: 'ui', j: 0, gap: .3 }), page: S('page', 0, -13, { c: 'ui' }),
  // 四时虫鸟，由环境声随机点缀
  bird: S('bird', 3, -15, { c: 'world', gap: 1 }), temple_bell: S('temple_bell', 0, -13, { c: 'world', j: 0 }),
};

/** 各地环境声：loop 循环底噪 [文件, dB]，spot 随机点缀 [声音, 平均间隔秒]。river 表示流水随离河远近起落 */
export const AMBIENT = {
  town:   { loop: [['amb_breeze', -17], ['amb_brook', -10]], river: 'amb_brook', spot: [['bird', 11]] },
  grove:  { loop: [['amb_breeze', -9], ['amb_crickets', -17]], spot: [['bird', 7]] },
  valley: { loop: [['amb_breeze', -17], ['amb_brook', -10]], river: 'amb_brook', spot: [['bird', 6]] },
  fort:   { loop: [['amb_wind', -12], ['amb_breeze', -18]], spot: [] },
  temple: { loop: [['amb_breeze', -15], ['amb_crickets', -20]], spot: [['bird', 13], ['temple_bell', 45]] },
  wudang: { loop: [['amb_wind', -13], ['amb_breeze', -15]], spot: [['bird', 18]] },
  snow:   { loop: [['amb_wind', -8]], spot: [] },
};
