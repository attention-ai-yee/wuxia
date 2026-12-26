// 特效：剑气、掌印、墨痕、预警圈、落叶都在一个实例批次里，按类型在着色器中画出笔触
import * as THREE from 'three';
import { G, LIGHT_GLSL } from './common.js';

export const T = { SOFT: 0, RING: 1, SLASH: 2, CONE: 3, LINE: 4, YINYANG: 5, CRACK: 6, BEAM: 7, INK: 8, LEAF: 9, SPARK: 10, PALM: 11, SWORD: 12, STAR: 13, LOTUS: 14, FLAME: 15, RAIN: 16, SMOKE: 17, SHELL: 18, DRAGON: 19, ARROW: 20, CIRCLEFILL: 21, WISP: 22, ROCK: 23, BRUSH: 24, SHOCK: 25, FANG: 26, WARD: 27 };
const CAP = 2600;

export class Fx {
  constructor() {
    const q = new THREE.PlaneGeometry(1, 1), g = this.geo = new THREE.InstancedBufferGeometry();
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.at = {}; for (const f of ['iPos', 'iSize', 'iCol', 'iEx']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(f, a); this.at[f] = a; }
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: G, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      // iPos: xyz 旋转; iSize: 宽 高 类型 进度; iCol: rgba; iEx: 加亮程度 朝向(0贴地 1朝镜头) 种子 深度偏移
      vertexShader: /* glsl */`attribute vec4 iPos,iSize,iCol,iEx; varying vec2 vP; varying vec4 vC; varying vec4 vS; varying vec4 vE; varying vec3 vW;
      void main(){ vP=position.xy*2.; vC=iCol; vS=iSize; vE=iEx; vec2 p=position.xy*iSize.xy; float c=cos(iPos.w),s=sin(iPos.w); vec4 mv;
        if(iEx.y<.5){ p=vec2(p.x*c-p.y*s,p.x*s+p.y*c); vec3 w=iPos.xyz+vec3(p.x,0.,p.y); vW=w; mv=viewMatrix*vec4(w,1.); }
        else { p=vec2(p.x*c-p.y*s,p.x*s+p.y*c); vW=iPos.xyz; mv=viewMatrix*vec4(iPos.xyz,1.); mv.xy+=p; }
        gl_Position=projectionMatrix*mv; gl_Position.z-=iEx.w*gl_Position.w*.01; }`,
      fragmentShader: LIGHT_GLSL + /* glsl */`varying vec2 vP; varying vec4 vC,vS,vE; varying vec3 vW;
      const float PI=3.14159;
      void main(){
        int k=int(vS.z+.5); float t=vS.w, r=length(vP), a=atan(vP.y,vP.x), m=0., hot=0.; vec3 c=vC.rgb; float sd=vE.z;
        if(k==0){ m=pow(max(0.,1.-r),1.7); }
        else if(k==1){ float w=.1*(1.-t*.7); m=smoothstep(w,0.,abs(r-.86))*(.55+.6*fbm(vec2(a*3.,sd))); hot=smoothstep(w*.4,0.,abs(r-.86)); }
        else if(k==2){ // 剑弧：前缘锐利、尾部飞白
          float span=1.75, h=span*(t*2.6-.8); float d=h-a; float body=step(abs(a),span)*smoothstep(0.,.06,d)*smoothstep(2.7,.6,d);
          float wd=.4*smoothstep(2.7,.3,d)*smoothstep(-.12,.85,d); float e=.9-r; float prof=smoothstep(0.,.025,e)*smoothstep(wd,wd*.25,e);
          float dry=smoothstep(.25,.62,fbm(vec2(a*2.5+sd,r*26.))+.52-d*.3-(.9-r)*.35); m=body*prof*dry*smoothstep(1.05,.75,t)*.92; hot=smoothstep(.05,.0,e)*step(0.,e)*body; }
        else if(k==3){ float hw=vE.w==0.?.6:.6; float in_=step(abs(a),hw)*step(r,.98); m=in_*(.16+.34*step(r,t)); m+=in_*smoothstep(.035,0.,min(abs(r-.96),abs(abs(a)-hw)*r))*.8; }
        else if(k==4){ vec2 u=vP; float in_=step(abs(u.y),.96); m=.16+.36*step((u.x+1.)*.5,t)+.7*smoothstep(.09,0.,1.-abs(u.y)); m*=in_; }
        else if(k==5){ float an=uTime*1.6+sd; vec2 u=mat2(cos(an),-sin(an),sin(an),cos(an))*vP/.9; float R=length(u); float d1=length(u-vec2(0,.5)), d2=length(u+vec2(0,.5));
          float y=u.x>0.?1.:0.; if(d1<.5) y=1.; if(d2<.5) y=0.; if(d1<.14) y=0.; if(d2<.14) y=1.; float in_=smoothstep(1.,.96,R);
          m=in_*(.36+.14*fbm(u*5.)); c=mix(vec3(.08,.1,.13),vec3(.95,.97,.94),y); float rim=smoothstep(.05,0.,abs(R-.99)); m=max(m,rim*.95); c=mix(c,vC.rgb,rim); hot=rim*.5; }
        else if(k==6){ float n=fbm(vec2(a*1.6+sd,r*2.)); float ray=smoothstep(.09,0.,abs(sin(a*4.5+n*4.+sd))*r*.9); float g=smoothstep(1.,.35,r); m=max(ray*g,g*.32*fbm(vP*4.+sd)); hot=ray*smoothstep(.55,0.,r)*(1.-t); m*=1.-t*t; }
        else if(k==7){ float y=abs(vP.y), x=vP.x*.5+.5; float w=smoothstep(0.,.12,x)*smoothstep(1.,.86,x); w=max(w,.0); float f=fbm(vec2(vP.x*5.-uTime*9.,vP.y*2.+sd)); m=smoothstep(1.,.15,y/(.25+.75*w))*w*(.45+f*.8); hot=smoothstep(.32,.0,y/w); }
        else if(k==8){ float n=fbm(vP*2.6+sd*13.); m=smoothstep(.0,.16,.62+n*.55-r-.25)*step(r,1.); m*=.85; }
        else if(k==9){ vec2 u=vP; float w=.42*(1.-u.x*u.x); m=smoothstep(.06,0.,abs(u.y)-w); c*=.8+.35*step(0.,u.y); }
        else if(k==10){ m=smoothstep(1.,0.,abs(vP.y))*smoothstep(1.,.2,abs(vP.x)); hot=m*m; }
        else if(k==11){ vec2 u=vP*1.15; float d=length((u-vec2(-.18,-.02))/vec2(.42,.42))-1.; for(int i=0;i<4;i++){ float fy=-.33+float(i)*.21; float L=.72-abs(float(i)-1.6)*.09; vec2 q=u-vec2(clamp(u.x,.0,L),fy+u.x*(fy)*.25); d=min(d,length(q)*8.5-1.); }
          vec2 q=u-vec2(clamp(u.x,-.3,.22),.46+u.x*.45); d=min(d,length(q)*7.5-1.); m=smoothstep(.12,-.12,d)*(.75+.4*fbm(u*6.+sd)); float gl=exp(-max(d,0.)*2.2); hot=smoothstep(.25,0.,abs(d)); m=max(m*.8,gl*.5*step(r,1.)*(1.-r)*1.6); }
        else if(k==12){ vec2 u=vP; float x=u.x; float w=x>.1?.34*smoothstep(1.,.75,x):0.; float bl=step(-.45,x)*step(x,.97)*step(abs(u.y),.2*smoothstep(1.,.7,x)); float gd=step(abs(x+.48),.045)*step(abs(u.y),.62); float hd=step(-.9,x)*step(x,-.45)*step(abs(u.y),.12); m=max(bl,max(gd,hd)); m=max(m,.55*pow(max(0.,1.-abs(u.y)),3.)*smoothstep(1.,.3,abs(x))); hot=bl*step(abs(u.y),.07); }
        else if(k==13){ float s=max(smoothstep(.12,0.,abs(vP.y)*(1.+0.*r))*smoothstep(1.,0.,abs(vP.x)),smoothstep(.12,0.,abs(vP.x))*smoothstep(1.,0.,abs(vP.y))); m=max(s,pow(max(0.,1.-r),3.)); hot=m*m; }
        else if(k==14){ float p=abs(cos(a*4.+sd)); float edge=.45+.45*p; m=smoothstep(.05,0.,abs(r-edge*(.7+.3*t)))+.18*step(r,edge); float p2=abs(sin(a*4.+sd)); m=max(m,smoothstep(.04,0.,abs(r-.3-.25*p2))*.8); hot=m*.4; }
        else if(k==15){ float n=fbm(vec2(vP.x*2.2+sd,vP.y*1.6-uTime*3.+sd)); float sh=1.-abs(vP.x)*1.4-max(0.,vP.y)*.75-max(0.,-vP.y-.4)*2.; m=smoothstep(.3,.8,sh*.8+n*.65-.1); hot=smoothstep(.62,1.,sh*.8+n*.6-.1); }
        else if(k==16){ m=smoothstep(1.,0.,abs(vP.x))*smoothstep(1.,.0,abs(vP.y))*.8; }
        else if(k==17){ float n=fbm(vP*1.8+sd*7.+vec2(uTime*.12,0.)); m=smoothstep(1.,.2,r)*smoothstep(.25,.75,n+.15); }
        else if(k==18){ float e=smoothstep(.55,1.,r)*step(r,1.); m=e*.75+.1*step(r,1.); m*=.7+.5*sin(a*8.+uTime*2.)*sin(r*14.-uTime*3.)*.6+.3; hot=smoothstep(.9,.98,r)*step(r,1.); }
        else if(k==19){ // 龙形气劲：蜿蜒身躯、鳞纹与龙首
          float x=vP.x, w=sin(x*6.5-uTime*13.)*.24*(1.-x*.55); float th=.3*smoothstep(-1.,-.1,x)*smoothstep(1.02,.8,x)+.1*smoothstep(.45,.7,x)*smoothstep(1.,.85,x); float d=abs(vP.y-w); m=smoothstep(th,th*.55,d); float sc=.6+.4*step(.45,fract(x*9.-uTime*4.+abs(vP.y-w)*5.)); hot=smoothstep(th*.45,0.,d)*sc*.8; m*=.65+.5*sc;
          float horn=smoothstep(.05,0.,abs(abs(vP.y-w)-(.78-x)*.75))*step(.35,x)*step(x,.78); float mane=fbm(vec2(x*5.+uTime*6.,vP.y*8.))*smoothstep(th*2.8,th,d)*.7; m=max(m,max(horn,mane*smoothstep(1.,.7,abs(x)))); }
        else if(k==20){ float sh=step(abs(vP.y),.09)*step(-.95,vP.x)*step(vP.x,.7); float hd=step(.62,vP.x)*step(abs(vP.y),(1.-vP.x)*1.1); float fl=step(vP.x,-.6)*step(abs(vP.y),.42*(-vP.x-.35)); m=max(sh,max(hd,fl)); c=mix(c,vec3(.75),hd); }
        else if(k==21){ m=step(r,.98)*(.14+.32*step(r,t))+smoothstep(.04,0.,abs(r-.96))*.85; }
        else if(k==22){ // 绕行的气丝：三股细线拧在一起
          for(int i=0;i<3;i++){ float q=float(i)*2.09+sd; float y=sin(vP.x*7.+q-uTime*14.)*.34*(1.-vP.x*vP.x*.7); float w=.05+.05*fbm(vec2(vP.x*4.+q,uTime*3.)); m=max(m,smoothstep(w,0.,abs(vP.y-y))); } m*=smoothstep(1.,.75,abs(vP.x))*smoothstep(-1.,-1.+t*6.,vP.x+.01); hot=m*m*.7; }
        else if(k==23){ // 飞石：不规则的块，受光面亮
          float e=.68+.24*fbm(vec2(a*1.3+sd,sd)); m=smoothstep(.04,-.04,r-e); float f=fbm(vP*3.+sd*5.); c*=.55+.5*smoothstep(-.6,.7,vP.y-vP.x*.5+f*.5); c*=1.-.6*smoothstep(e-.16,e,r); }
        else if(k==24){ // 毛笔横扫：两头尖，中间饱，顺着笔势一丝一丝飞白，末尾先散
          float x=vP.x*.5+.5, w=.62*pow(smoothstep(0.,.5,x),.7)*pow(smoothstep(1.,.5,x),.55); float y=vP.y-.3*(1.-4.*(x-.5)*(x-.5))+.12; float v=y/max(w,.02); float hair=noise(vec2(x*2.6+sd*7.,v*9.+sd*3.))*.6+noise(vec2(x*5.+sd,v*23.))*.4; float dry=smoothstep(.1,.75,hair+.55-x*.55-abs(v)*.35-t*.5); float gone=smoothstep(t*1.5-.55,t*1.5-.1,x+.05); m=smoothstep(1.,.75,abs(v))*dry*gone*.85; hot=smoothstep(.28,.0,abs(v+.35))*dry*(1.-t)*.7; }
        else if(k==25){ // 贴地冲击：外沿推起的尘与碎线
          float n=fbm(vec2(a*5.+sd,r*6.-t*3.)); float q=.9-r; m=smoothstep(0.,.05,q)*smoothstep(.55,.05,q)*(.35+.9*n); float ray=smoothstep(.6,.95,fbm(vec2(a*13.+sd,1.)))*smoothstep(.8,.1,q)*step(0.,q); m=max(m,ray*.8); hot=smoothstep(.06,.0,abs(q-.03))*(.5+.6*n); m*=1.-t*.5; }
        else if(k==27){ // 身前的一道弧光：外缘利、里侧渐隐，两端收尖
          float w=smoothstep(1.15,.25,abs(a)), q=r+abs(a)*abs(a)*.03; m=w*(smoothstep(.58,.92,q)*step(q,.93)*.55+smoothstep(.035*w+.006,0.,abs(q-.93)))+w*.35*smoothstep(.02,0.,abs(q-.78-.02*sin(uTime*9.)))*step(.3,w); hot=w*smoothstep(.02,0.,abs(q-.93)); }
        else if(k==26){ // 尖锐的裂光：几道长短不一的棱
          float n=floor((a/PI*.5+.5)*11.+sd), h=fract(sin(n*37.7+sd*9.)*4375.5); float u2=fract((a/PI*.5+.5)*11.+sd)-.5; float L=.35+.6*h; m=smoothstep(.5*(1.-r/L),.0,abs(u2))*step(r,L); m=max(m,pow(max(0.,1.-r*1.8),2.)); hot=m*smoothstep(.7,.0,r); }
        m=clamp(m,0.,1.)*vC.a; if(m<.004) discard;
        c=mix(c,vec3(1.,.98,.92)*1.12,clamp(hot,0.,1.)*vE.x);
        if(vE.x<.5&&k!=5) c=lit(c,shadowAt(vW.xz,2.)*.6,lampAt(vW.xz)*.6);
        c=mix(c,uFog,smoothstep(uFogRange.x,uFogRange.y,uFocus.z-vW.z)*uFogRange.z*.8*(1.-vE.x));
        gl_FragColor=vec4(c*m*(1.+vE.x*.05),m*(1.-vE.x*.5));
      }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9;
    this.list = []; this.n = 0;
  }
  /** 立即画一笔（只存在这一帧） */
  put(type, x, y, z, w, h, o = {}) {
    if (this.n >= CAP) return; const i = this.n++, c = o.color || [1, 1, 1];
    this.at.iPos.setXYZW(i, x, y, z, o.rot || 0); this.at.iSize.setXYZW(i, w, h, type, o.t || 0);
    this.at.iCol.setXYZW(i, c[0], c[1], c[2], o.a ?? 1); this.at.iEx.setXYZW(i, o.add ?? 1, o.up ? 1 : 0, o.seed || 0, o.z || 0);
  }
  /** 有寿命的特效。grow 尺寸倍率终值, v 速度, g 重力, fade 淡出方式 */
  spawn(p) { p.age = 0; p.life ||= .4; p.seed ??= Math.random() * 9; if (this.list.length > 1800) this.list.shift(); this.list.push(p); return p; }
  burst(n, f) { for (let i = 0; i < n; i++) this.spawn(f(i, Math.random)); }
  begin() { this.n = 0; }
  step(dt) {
    const L = this.list; let w = 0;
    for (const p of L) {
      p.age += dt; if (p.age < 0) { L[w++] = p; continue; }
      if (p.age >= p.life) continue; L[w++] = p;
      if (p.follow) { p.x = p.follow.x + (p.ox || 0); p.z = p.follow.z + (p.oz || 0); p.y = (p.follow.gy ?? p.follow.y ?? 0) + (p.oy || 0); }
      if (p.v) { p.x += p.v[0] * dt; p.y += p.v[1] * dt; p.z += p.v[2] * dt; if (p.g) p.v[1] -= p.g * dt; if (p.drag) { const k = Math.exp(-p.drag * dt); p.v[0] *= k; p.v[1] *= k; p.v[2] *= k; } }
      if (p.floor !== undefined && p.y < p.floor) { p.y = p.floor; if (p.v) p.v = null; }
      if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
    }
    L.length = w;
  }
  draw() {
    for (const p of this.list) {
      if (p.age < 0) continue; const t = p.age / p.life, s = 1 + ((p.grow ?? 1) - 1) * (1 - (1 - t) ** 2.2);
      const a = (p.a ?? 1) * (p.fade === 'none' ? 1 : p.fade === 'in' ? Math.min(1, t * 6) * Math.min(1, (1 - t) * 4) : 1 - t ** 1.8);
      this.put(p.type, p.x, p.y, p.z, p.w * s, (p.h ?? p.w) * s, { color: p.color, rot: p.rot, t: p.t ?? t, a, add: p.add, up: p.up, seed: p.seed, z: p.zb });
    }
  }
  flush() { this.geo.instanceCount = this.n; for (const f in this.at) this.at[f].needsUpdate = true; }
}
