// 震屏的衰减照常推进，缩放只影响本帧镜头，不改变命中与游戏时间。
export function comfortableLook(g, x,y,z,dt) {
  const view=g.view, set=g.ui.set;
  const k=set.shake/100;
  const { shake, kx, kz }=view;
  view.shake=shake*Math.sqrt(k);
  view.kx=kx*k;view.kz=kz*k;
  view.look(x,y,z,dt);
  const decay=Math.exp(-dt*13);
  view.shake=Math.max(0,shake-dt*2.6);
  view.kx=kx*decay; view.kz=kz*decay;
  if(set.dim) {
    // 只压低角色点光和高亮粒子，保留敌招范围与兵器预兆。
    for(let i=0;i<view.ln*3;i++) view.lc.array[i]*=.34;
    for(const effect of view.fx.list) {
      if (effect.cue || effect.dimmed || effect.add===0 || (effect.a ?? 1)<.6) continue;
      effect.a=(effect.a ?? 1)*.55;
      effect.dimmed=true;
    }
  }
}
