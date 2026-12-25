// 全局规范：人物、武学、敌招、场景都从这里取值，tests/ 里的检查也按这里的数判定。说明见 docs/规范.md
/** 立绘单元 640×512，脚底线 y=500，腰线中点在 x=320（素材缩放前的像素） */
export const BODY_RULE = { height: [430, 492], sole: [492, 507], walkSole: [486, 508], waist: 6, frames: { villager: ['walk'], fighter: ['walk', 'run', 'wind', 'strike', 'hurt'] } };
/** 步频上限（每秒几个完整步态）。速度再快就放大步幅，腿不会抡成风车 */
export const GAIT = { walk: 2.1, run: 2.6 };
/** 武学分量。wind 起手时长范围；cue 聚气光团；star 出手闪光；ring 脚下气环；shake 震屏 */
export const TIER = {
  light: { wind: [.05, .16], cue: .9, star: 1.2, ring: 0, shake: .14 },
  mid:   { wind: [.16, .25], cue: 1.5, star: 1.9, ring: 2.6, shake: .42 },
  heavy: { wind: [.25, .45], cue: 2.1, star: 2.6, ring: 4, shake: .85 },
  move:  { wind: [0, .1], cue: 0, star: 0, ring: 2.2, shake: 0 },
};
/** 敌招：起手至少这么久，出手前 flash 秒兵器闪光提示，收招至少 recover */
export const FOE_RULE = { wind: .36, flash: .17, recover: .18 };
/** 人物与身边地面的明度差下限（0 到 1），低于它就看不清人 */
export const SCENE_RULE = { contrast: .06 };
