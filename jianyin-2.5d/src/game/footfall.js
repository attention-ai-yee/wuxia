import { clamp, PITCH } from '../engine/common.js';
import { gripPoint } from '../engine/posture.js';
import { DETAIL } from '../data/hero-motion.js';

const slope=Math.sin(PITCH);

// 只对当前这一双鞋计算落影。抬起的脚不在两脚中央留下整个人的黑影。
export function footfall(view, sp, scale, k, tall, rise) {
  const {feet,air}=sp.cel;
  const size=DETAIL.contact;
  for(let i=0;i<2;i++) {
    const lift=air[i];
    const strength = sp.alpha*clamp(1-lift/size.lift-rise*3,0,1);
    if(strength<=0)continue;
    const [dx,dy]=gripPoint(sp,[feet[i*2],500-feet[i*2+1]]);
    const x=sp.x+sp.face*dx*k;
    const z=sp.z-(dy-lift)*tall*k/slope;
    view.contact(x,z,size.width*scale,size.depth*scale,size.dark*strength,true);
  }
}
