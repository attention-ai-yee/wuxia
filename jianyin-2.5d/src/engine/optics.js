import { STRETCH } from './common.js';
import { FOCUS } from '../data/graphics.js';

// 用人物躯干在镜头前的实际距离，不跟随某个像素的深度。经过屋檐或出招时不会抢焦。
export function lensDistance(view) {
  const { cam, watch, focus } = view;
  const p = watch[0] || focus, m = cam.matrixWorldInverse.elements;
  const h = (p.gy ?? focus.y) + (p.air || 0) + FOCUS.center * (p.scale || 1);
  return -(m[2]*p.x + m[6]*h + m[10]*p.z + m[14]);
}

// 限帧时按屏幕刷新隔几次画一次，每一帧停留的时间才一样长。
// 144 赫兹的屏幕硬凑 60 帧，会一会儿隔两次、一会儿隔三次，走起来一顿一顿的。
export function clockLimit() {
  let next = 0, last = 0, wait = 0, every = 0;
  const gaps = [];
  const measure = gap => {
    if (gap <= 0 || gap > 100) return;
    gaps.push(gap);
    if (gaps.length < 40) return;
    // 取偏快的一档，个别长帧不会让它误判屏幕
    const period = gaps.sort((a, b) => a - b)[10];
    every = fps => Math.max(1, Math.floor(1000 / period / fps + .1));
    gaps.length = 0;
  };
  return (now, fps) => {
    measure(now - last);
    last = now;
    if (!fps) { next = wait = 0; return true; }
    if (every) {
      if (++wait < every(fps)) return false;
      wait = 0;
      return true;
    }
    const step = 1000 / fps;
    if (now + .6 < next) return false;
    next = (now - next >= step ? now : next) + step;
    return true;
  };
}

export const DOWN = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D t;
  uniform vec2 px;
  uniform bool bright;
  void main(){
    vec3 c=vec3(0.);
    for(int i=0;i<4;i++){
      vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);
      vec3 a=min(vec3(5.),texture2D(t,vUv+o*px*.5).rgb);
      if(bright) a*=smoothstep(.87,1.46,max(a.r,max(a.g,a.b)));
      c+=a;
    }
    gl_FragColor=vec4(c*.25,1.);
  }`;

export const LENS = /* glsl */`
  uniform sampler2D depthMap;
  uniform float uBloom;
  uniform vec3 uLens;
  uniform vec4 uHero;
  vec3 lens(vec3 c,vec2 uv){
    if(uDof>0.){
      float z=texture2D(depthMap,uv).x;
      float d=uLens.x*uLens.y/(uLens.y-z*(uLens.y-uLens.x))-uLens.z;
      float k=smoothstep(${FOCUS.clear.toFixed(2)},d<0.?${FOCUS.near.toFixed(2)}:${FOCUS.far.toFixed(2)},abs(d));
      // 透明檐口写入的深度可能比主角更近。
      k*=smoothstep(1.,1.35,length((uv-uHero.xy)*uHero.zw));
      c=mix(c,texture2D(b1,uv).rgb,k*uDof);
    }
    if(uBloom>0.) c+=texture2D(b2,uv).rgb*uBloom;
    return c;
  }`;

const center = { x: 0, y: 0 };
export function finish(view) {
  const { grade, rtMain, rtB, cam, mDown, mBlur, mFinal, r } = view;
  const u = mFinal.uniforms;
  const dof = grade.uDof.value > 0, glow = grade.uBloom.value > 0;
  const blur = (i, bright, step, spread) => {
    mDown.uniforms.bright.value = bright;
    view._pass(mDown, rtMain, rtB[i], step, step);
    view._pass(mBlur, rtB[i], rtB[i+1], spread, 0);
    view._pass(mBlur, rtB[i+1], rtB[i], 0, spread);
  };
  if (dof) blur(0, false, 1, .75);
  if (glow) blur(2, true, 2.5, 1.4);
  u.t.value = rtMain.texture;
  u.b1.value = dof ? rtB[0].texture : null;
  u.b2.value = glow ? rtB[2].texture : null;
  u.depthMap.value = rtMain.depthTexture;
  const dist = lensDistance(view), p = view.watch[0];
  u.uLens.value.set(cam.near, cam.far, dist);
  if (p && dof) {
    const size = p.scale || 1;
    const pt = view.projectActor(p, FOCUS.center / STRETCH, center);
    const unit = 2*pt.depth / (cam.projectionMatrix.elements[5]*size);
    u.uHero.value.set(pt.x/view.w, 1-pt.y/view.h, unit*cam.aspect/1.06, unit/1.39);
  } else u.uHero.value.set(-2,-2,1,1);
  view.quad.material = mFinal;
  r.setRenderTarget(null);
  r.render(view.ps, view.pc);
}
