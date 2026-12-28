// 地面索引按行连续，条带越细，边缘多画的部分越小。
export const TERRAIN_STRIP = 8;

// 保守覆盖 sprites.js 里的草木摆动、倒影波纹和墙脚前晕。额外留出浮动和精度余量。
export const SCENERY_BOUNDS = {
  margin: .4,
  lateralSway: .05,
  verticalSway: .02,
  contact: 1,
};

// 墙脚只取原画底部，前晕和截取范围要和着色器共用。
export const WALL = { forward: .9, height: 1.1 };

// 从镜头投到布景立面的护身范围。只淡开人物周围，保留远处的树冠和屋脊。
export const SIGHT = {
  windows: 16, near: 10, knee: .55,
  shoulder: .37, foot: .15, head: 2.1, feather: 2.45,
  opacity: .1, low: .26, enter: 20, leave: 8, settle: .01,
};

// 人物、兵器和脚下暗部离镜头焦点多远以内才提交。比影图范围宽，超宽屏的边角也在内。
export const REACH = { x: 38, z: 42 };
