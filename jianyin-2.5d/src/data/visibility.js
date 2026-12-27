// 地面索引按行连续，条带越细，边缘多画的部分越小。
export const TERRAIN_STRIP = 8;

// 保守覆盖 sprites.js 里的草木摆动、倒影波纹和墙脚前晕。额外留出浮动和精度余量。
export const SCENERY_BOUNDS = {
  margin: .4,
  lateralSway: .05,
  verticalSway: .02,
  contact: 1,
};
