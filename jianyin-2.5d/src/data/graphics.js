// 保留原有画质比例。流畅档免去深度复制和两组降采样，预留给轻薄本。
export const QUALITY = [
  { scale: .65, samples: 0, dof: 0, bloom: 0, air: false },
  { scale: .85, samples: 2, dof: .16, bloom: .26, air: true },
  { scale: 1, samples: 4, dof: .22, bloom: .31, air: true },
];
export const FOCUS = { center: 1.11, clear: 5.5, near: 13.5, far: 20 };
export const FOOT = { offset: .119, width: 1.21, depth: 1.43 };
export const DESKTOP = { scenery: true, dof: true, bloom: true, atmosphere: true, fps: 60 };
