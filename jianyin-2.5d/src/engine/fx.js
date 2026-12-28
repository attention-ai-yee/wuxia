// 特效：剑气、掌印、墨痕、预警圈、落叶都在一个实例批次里，按类型在着色器中画出笔触
import { dragonMask } from './dragon.js';
import { TECHNIQUE } from '../data/effects.js';
import { ART_GLSL } from './arts.js';
import { FINISH_GLSL } from './finish.js';
import { TELEGRAPH_GLSL } from './telegraph.js';
import { BRUSH_GLSL } from './brush.js';
import * as THREE from 'three';
import { G, LIGHT_GLSL, PITCH, rng } from './common.js';

export const T = { SOFT: 0, RING: 1, SLASH: 2, CONE: 3, LINE: 4, YINYANG: 5, CRACK: 6, BEAM: 7, INK: 8, LEAF: 9, SPARK: 10, PALM: 11, SWORD: 12, STAR: 13, LOTUS: 14, FLAME: 15, RAIN: 16, SMOKE: 17, SHELL: 18, DRAGON: 19, ARROW: 20, CIRCLEFILL: 21, WISP: 22, ROCK: 23, BRUSH: 24, SHOCK: 25, FANG: 26, WARD: 27, TRAIL: 28, IMPACT: 29, BURST: 30, WAKE: 31, CRYSTAL: 32, BEARING: 33, EMBER: 34, NEEDLE: 35, BELL: 36, EDGE: 37 };
const CAP = 2600;

export class Fx {
  constructor() {
    const q = new THREE.PlaneGeometry(1, 1), g = this.geo = new THREE.InstancedBufferGeometry();
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.at = {}; for (const f of ['iPos', 'iSize', 'iCol', 'iEx']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(f, a); this.at[f] = a; }
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...G, uDragon: { value: dragonMask() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      // iPos: xyz 旋转; iSize: 宽 高 类型 进度; iCol: rgba; iEx: 加亮程度 朝向(0贴地 1朝镜头 随身时再加离地高) 种子 深度偏移
      vertexShader: /* glsl */`attribute vec4 iPos,iSize,iCol,iEx; varying vec2 vP; varying vec4 vC; varying vec4 vS; varying vec4 vE; varying vec3 vW;
      void main(){ vP=position.xy*2.; vC=iCol; vS=iSize; vE=iEx; vec2 p=position.xy*iSize.xy; float c=cos(iPos.w),s=sin(iPos.w); vec4 mv;
        if(iEx.y<.5){ p=vec2(p.x*c-p.y*s,p.x*s+p.y*c); vec3 w=iPos.xyz+vec3(p.x,0.,p.y); vW=w; mv=viewMatrix*vec4(w,1.); }
        else { p=vec2(p.x*c-p.y*s,p.x*s+p.y*c); vW=iPos.xyz; mv=viewMatrix*vec4(iPos.xyz,1.); mv.xy+=p; }
        gl_Position=projectionMatrix*mv;
        if(iEx.y>1. && gl_Position.w>.001){
          float d=gl_Position.w+viewMatrix[1].z*(iEx.y-1.);
          gl_Position.z*=d/gl_Position.w;
          gl_Position.w=d;
        }
        gl_Position.z-=iEx.w*gl_Position.w*.01; }`,
      fragmentShader: LIGHT_GLSL + /* glsl */`varying vec2 vP; varying vec4 vC,vS,vE; varying vec3 vW;
      const float PI=3.14159;
      ${BRUSH_GLSL}
      ${TELEGRAPH_GLSL}
      ${FINISH_GLSL}
      ${ART_GLSL}
      void main(){
        int k=int(vS.z+.5); float t=vS.w, r=length(vP), a=atan(vP.y,vP.x), m=0., hot=0.; vec3 c=vC.rgb; float sd=vE.z;
        float aa=max(.002,.55*fwidth(r));
        if(k==0){ m=pow(max(0.,1.-r),1.7); }
        else if(k==1){ float w=.1*(1.-t*.7); m=smoothstep(w,0.,abs(r-.86))*(.55+.6*fbm(vec2(a*3.,sd))); hot=smoothstep(w*.4,0.,abs(r-.86)); }
        else if(k==2){ m=blade(vP,a,r,t,sd,aa,c,hot); }
        else if(k==3 && sd==0.){ // 格挡的弧面不能和敌招的红色预警混用
          float zone=min(.96-r,(.6-abs(a))*r);
          m=smoothstep(-aa,aa,zone)*(.25+.45*edge(zone,.035,aa));
        }
        else if(k==3 || k==4 || k==21){ m=warning(k,vP,vS.xy,r,a,t,sd,aa,c); }
        else if(k==5){ m=circleInk(vP,r,aa,sd,c,hot); }
        else if(k==6){ m=fissure(vP,a,r,t,sd,aa,hot); }
        else if(k==7){ m=ray(vP,t,sd,aa,hot); }
        else if(k==8){ float n=fbm(vP*2.6+sd*13.); m=smoothstep(.0,.16,.62+n*.55-r-.25)*step(r,1.); m*=.85; }
        else if(k==9){ vec2 u=vP; float w=.42*(1.-u.x*u.x); m=smoothstep(.06,0.,abs(u.y)-w); c*=.8+.35*step(0.,u.y); }
        else if(k==10){ m=smoothstep(1.,0.,abs(vP.y))*smoothstep(1.,.2,abs(vP.x)); hot=m*m; }
        else if(k==11){ m=palm(vP,sd,t,aa,hot); }
        else if(k==12){ m=sword(vP,aa,hot); }
        else if(k==13){ float s=max(smoothstep(.12,0.,abs(vP.y)*(1.+0.*r))*smoothstep(1.,0.,abs(vP.x)),smoothstep(.12,0.,abs(vP.x))*smoothstep(1.,0.,abs(vP.y))); m=max(s,pow(max(0.,1.-r),3.)); hot=m*m; }
        else if(k==14){ m=lotus(r,a,aa,sd,t,hot); }
        else if(k==15){ float n=fbm(vec2(vP.x*2.2+sd,vP.y*1.6-uTime*3.+sd)); float sh=1.-abs(vP.x)*1.4-max(0.,vP.y)*.75-max(0.,-vP.y-.4)*2.; m=smoothstep(.3,.8,sh*.8+n*.65-.1); hot=smoothstep(.62,1.,sh*.8+n*.6-.1); }
        else if(k==16){ m=smoothstep(1.,0.,abs(vP.x))*smoothstep(1.,.0,abs(vP.y))*.8; }
        else if(k==17){ float n=fbm(vP*1.8+sd*7.+vec2(uTime*.12,0.)); m=smoothstep(1.,.2,r)*smoothstep(.25,.75,n+.15); }
        else if(k==18){ m=shell(r,a,aa,hot); }
        else if(k==19){ m=dragon(vP,t,aa,c,hot); }
        else if(k==20){ float sh=step(abs(vP.y),.09)*step(-.95,vP.x)*step(vP.x,.7); float hd=step(.62,vP.x)*step(abs(vP.y),(1.-vP.x)*1.1); float fl=step(vP.x,-.6)*step(abs(vP.y),.42*(-vP.x-.35)); m=max(sh,max(hd,fl)); c=mix(c,vec3(.75),hd); }
        else if(k==22){ // 绕行的气丝：三股细线拧在一起
          for(int i=0;i<3;i++){ float q=float(i)*2.09+sd; float y=sin(vP.x*7.+q-uTime*14.)*.34*(1.-vP.x*vP.x*.7); float w=.05+.05*fbm(vec2(vP.x*4.+q,uTime*3.)); m=max(m,smoothstep(w,0.,abs(vP.y-y))); } m*=smoothstep(1.,.75,abs(vP.x))*smoothstep(-1.,-1.+t*6.,vP.x+.01); hot=m*m*.7; }
        else if(k==23){ // 飞石：不规则的块，受光面亮
          float e=.68+.24*fbm(vec2(a*1.3+sd,sd)); m=smoothstep(.04,-.04,r-e); float f=fbm(vP*3.+sd*5.); c*=.55+.5*smoothstep(-.6,.7,vP.y-vP.x*.5+f*.5); c*=1.-.6*smoothstep(e-.16,e,r); }
        else if(k==24){ // 毛笔横扫：两头尖，中间饱，顺着笔势一丝一丝飞白，末尾先散
          float x=vP.x*.5+.5, w=.62*pow(smoothstep(0.,.5,x),.7)*pow(smoothstep(1.,.5,x),.55); float y=vP.y-.3*(1.-4.*(x-.5)*(x-.5))+.12; float v=y/max(w,.02); float hair=noise(vec2(x*2.6+sd*7.,v*9.+sd*3.))*.6+noise(vec2(x*5.+sd,v*23.))*.4; float dry=smoothstep(.1,.75,hair+.55-x*.55-abs(v)*.35-t*.5); float gone=smoothstep(t*1.5-.55,t*1.5-.1,x+.05); m=smoothstep(1.,.75,abs(v))*dry*gone*.85; hot=smoothstep(.28,.0,abs(v+.35))*dry*(1.-t)*.7; }
        else if(k==25){ m=quake(vP,r,a,sd,t,aa,hot); }
        else if(k==27){ // 身前的一道弧光：外缘利、里侧渐隐，两端收尖
          float w=smoothstep(1.15,.25,abs(a)), q=r+abs(a)*abs(a)*.03; m=w*(smoothstep(.58,.92,q)*step(q,.93)*.55+smoothstep(.035*w+.006,0.,abs(q-.93)))+w*.35*smoothstep(.02,0.,abs(q-.78-.02*sin(uTime*9.)))*step(.3,w); hot=w*smoothstep(.02,0.,abs(q-.93)); }
        else if(k==26){ m=spark(vP,sd,t,aa,hot); }
        else if(k==28){ m=ribbon(vP,t,sd,aa,hot); }
        else if(k==29){ m=impact(vP,t,sd,aa,hot); }
        else if(k==30){ m=burst(vP,sd,aa,hot); }
        else if(k==31){ m=wake(vP,a,r,t,sd,aa,hot); }
        else if(k==32){ m=crystal(vP,sd,t,c,hot); }
        else if(k==33){ m=bearing(vP,t,a,r,aa,c); }
        else if(k==34){ m=ember(vP,sd,t,c,hot); }
        else if(k==35){ m=needle(vP,t,sd,aa,c,hot); }
        else if(k==36){ m=bell(vP,t,sd,aa,c,hot); }
        else if(k==37){ m=afterBlade(vP,a,r,t,sd,aa,hot); }
        m=clamp(m,0.,1.)*vC.a; if(m<.004) discard;
        c=mix(c,vec3(1.,.98,.92)*1.12,clamp(hot,0.,1.)*vE.x);
        if(vE.x<.5&&k!=5&&k!=3&&k!=4&&k!=21) c=lit(c,shadowAt(vW.xz,2.)*.6,lampAt(vW.xz)*.6);
        c=mix(c,uFog,smoothstep(uFogRange.x,uFogRange.y,uFocus.z-vW.z)*uFogRange.z*.8*(1.-vE.x));
        gl_FragColor=vec4(c*m*(1.+vE.x*.05),m*(1.-vE.x*.5));
      }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9;
    // 出招、会心和掉落也用随机数。特效的数量和帧率不能改变它们。
    this.random = rng(51621);
    this.list = []; this.n = 0;
  }
  /** 立即画一笔（只存在这一帧） */
  put(type, x, y, z, w, h, o = {}) {
    if (this.n >= CAP) return; const i = this.n++, c = o.color || [1, 1, 1];
    this.at.iPos.setXYZW(i, x, y, z, o.rot || 0); this.at.iSize.setXYZW(i, w, h, type, o.t || 0);
    const quiet = this.dim && !o.particle && (type === T.DRAGON || type === T.BEAM
      || type === T.SHELL || type === T.LOTUS || type === T.PALM || type === T.SWORD || type === T.TRAIL || type === T.WISP || type === T.EDGE);
    // 只校正尚在手上或贴身的光效。离弦后的箭、飞刃和地面预警保持世界投影。
    const up = o.up ? 1 + Math.max(0, y - (o.ground ?? y)) : 0;
    this.at.iCol.setXYZW(i, c[0], c[1], c[2], (o.a ?? 1) * (quiet ? .61 : 1)); this.at.iEx.setXYZW(i, o.add ?? 1, up, o.angle ?? o.seed ?? 0, o.z ?? o.zb ?? depth(type));
  }
  /** 有寿命的特效。grow 尺寸倍率终值, v 速度, g 重力, fade 淡出方式 */
  spawn(p) { p.age = -(p.delay || 0); p.life ||= .4; p.seed ??= this.random() * 9; if (this.list.length > 1800) this.list.shift(); this.list.push(p); return p; }
  burst(n, f) { for (let i = 0; i < n; i++) this.spawn(f(i, this.random)); }
  begin() { this.n = 0; }
  // 平常直接放行。寒山会有五百余片雪花，不能把它们算成战斗碎屑。
  allowance(n, budget) {
    if (this.list.length + n <= budget) return n;
    let left = budget;
    for (const p of this.list) if (!p.weather && --left <= 0) return 0;
    return Math.min(n, left);
  }
  // 每帧先画预警和飞行中的招式，再画人物、地物和粒子。暂停时保留前一段的实例，
  // 不重跑出招逻辑。进图或清场会换掉飞矢列表，旧记号随之失效。
  remember(shots) {
    this.owner = shots;
    this.prefix = this.n;
  }
  recall(shots) {
    if (this.owner !== shots) return false;
    this.n = this.prefix;
    return true;
  }
  step(dt) {
    const L = this.list; let w = 0;
    for (const p of L) {
      p.age += dt; if (p.age < 0) { L[w++] = p; continue; }
      if (p.age >= p.life) continue; L[w++] = p;
      if (p.follow) { p.x = p.follow.x + (p.ox || 0); p.z = p.follow.z + (p.oz || 0); p.y = (p.follow.gy ?? p.follow.y ?? 0) + (p.oy || 0); }
      if (p.v) { p.x += p.v[0] * dt; p.y += p.v[1] * dt; p.z += p.v[2] * dt; if (p.g) p.v[1] -= p.g * dt; if (p.drag) { const k = Math.exp(-p.drag * dt); p.v[0] *= k; p.v[1] *= k; p.v[2] *= k; } }
      if (p.floor !== undefined && p.y < p.floor) { p.y = p.floor; if (p.v) p.v = null; }
      if (p.align && p.v) p.rot = Math.atan2(p.v[1] * Math.cos(PITCH) - p.v[2] * Math.sin(PITCH), p.v[0]);
      if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
    }
    L.length = w;
  }
  draw() {
    for (const p of this.list) {
      if (p.age < 0) continue; const t = p.age / p.life, s = 1 + ((p.grow ?? 1) - 1) * (1 - (1 - t) ** 2.2);
      const a = (p.a ?? 1) * (p.fade === 'none' ? 1 : p.fade === 'in' ? Math.min(1, t * 6) * Math.min(1, (1 - t) * 4) : 1 - t ** 1.8);
      this.put(p.type, p.x, p.y, p.z, p.w * s, (p.h ?? p.w) * s, { color: p.color, rot: p.rot, t: p.t ?? t, a, add: p.add, up: p.up, ground: p.ground ?? p.follow?.gy, seed: p.seed, z: p.zb, particle: true });
    }
  }
  flush() { this.geo.instanceCount = this.n; for (const f in this.at) this.at[f].needsUpdate = true; }
}

// 给地面预警留一点深度余量，避免过浅坡时边线藏到土里。
function depth(type) {
  return type === T.CONE || type === T.LINE || type === T.CIRCLEFILL ? TECHNIQUE.warningDepth : 0;
}
