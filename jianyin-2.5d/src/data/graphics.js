// 保留原有画质比例。流畅档免去深度复制和两组降采样，预留给轻薄本。
export const QUALITY = [
  { scale: .65, samples: 0, dof: 0, bloom: 0, air: false },
  { scale: .85, samples: 2, dof: .16, bloom: .26, air: true },
  { scale: 1, samples: 4, dof: .22, bloom: .31, air: true },
];
export const FOCUS = { center: 1.11, clear: 5.5, near: 13.5, far: 20 };
export const FOOT = { offset: .119, width: 1.21, depth: 1.43 };
// 相机投影等比缩放，街上的人和远处屋檐保持相同比例。位移只调整取景中心。
export const CAMERA_SIZES = [[80,'远景 · 80%'],[90,'中景 · 90%'],[100,'近景 · 100%']];
export const CAMERA = { size:80, reframe:.08, speed:8 };
export const cameraSize = n => CAMERA_SIZES.some(([size])=>size===n) ? n : CAMERA.size;
export const DESKTOP = { cameraSize:CAMERA.size, inkWash:true, scenery: true, dof: true, bloom: true, atmosphere: true, fps: 60 };

// 墨竹和垂柳的黄绿色只落在叶面。银杏、枫叶和桃花保留各自的季节色。
export const LEAVES = {
  w0:[.86,.97,1.075], w2:[.70,.975,1.07], x2:[.73,.975,1.09],
  x0:[.75,.955,1.01], w5:[.81,1,1.08], x3:[.79,.99,1.10],
};
export const TREE_SHADOW = { pine:.92, bamboo:1.01, bamboo2:1.01, willow:.94, peach:.86, maple:.92, camphor:.92, ginkgo:.92 };

// 衣料受光：晴日衣纹、阴影反光、深色敌人反光、晴日暖光。与场景调色分开。
export const FIGURE_LIGHT = {
  town:[.125,0,0,0], grove:[.12,-.065,0,0],
  fort:[0,0,.045,.1],
  wudang:[0,.16,0,0], snow:[0,.07,0,0],
};
