// 立绘批次：同一张图的所有实例一次画完，并同时提供阴影投射与水面倒影
import * as THREE from 'three';
import { G, LIGHT_GLSL, STRETCH, PITCH } from './common.js';

const quad = new THREE.PlaneGeometry(1, 1, 2, 10);
quad.translate(0, .5, 0);

/** 有进深的物件用密一些的网格，按进深图把画面推出前后 */
const relief = [[84, 56], [22, 26]].map(([w, h]) => { const g = new THREE.PlaneGeometry(1, 1, w, h); g.translate(0, .5, 0); return g; }), DEEP = 5;   // DEEP 与 tools/relief.py 一致

const SIN = Math.sin(PITCH).toFixed(5), TAN = Math.tan(PITCH).toFixed(5);
const ATTRS = /* glsl */`
attribute vec4 aPos;   // 脚底 xyz + 投影面高度
attribute vec4 aSize;  // 宽(负数=朝左) 高 旋转 前后偏移
attribute vec4 aUv;    // 图集偏移与缩放
attribute vec4 aFx;    // 摆动 倾斜 受击闪白 不透明度
attribute vec4 aTint;  // 染色 rgb + 换衣强度
attribute vec4 aFall;  // 落地的方向、屈膝进度、淡墨消散
float fallZ; varying float vAsh;
attribute vec4 aPup;   // 衣摆惯性 发力驱身 压缩 自发光
uniform float uTime, uWind; varying vec2 vUv; varying vec4 vTint; varying vec4 vFx; varying vec3 vW; varying float vH; varying vec2 vFoot; varying float vGlow; varying float vS; varying float vW2; uniform sampler2D tDeep; uniform float uDeep;
// 沿着视线往后退这么多米：正对镜头时和原画一样，走到旁边才看出前后。墙脚不许退到地面以下
float deep(vec2 p){ return uDeep>0.?min(textureLod(tDeep,uv,0.).r*uDeep,max(0.,(p.y-.02)/${SIN})):0.; }
vec2 pose(){
  float y=position.y; vec2 p=vec2(position.x*aSize.x, y*aSize.y);
  float s=sign(aSize.x), w=abs(aSize.x);
  // 单张立绘的走路：上身起伏，下摆左右错步
  p.y*=1.-aPup.z; p.x*=1.+aPup.z*.6;
  // 连续衣摆惯性与发力躯干驱动（脚底钉死，不压扁人物宽度）
  float hemBand=sin(clamp((y-.06)/.38,0.,1.)*3.14159);
  float torsoBand=smoothstep(.34,.76,y)*(1.-.22*smoothstep(.80,1.,y));
  p.x+=(aPup.x*hemBand+aPup.y*torsoBand)*s*w;
  p.x+=aFx.y*s*y*aSize.y;
  float ph=aPos.x*.7+aPos.z*.9;
  float gust=sin(uTime*1.1+ph)*.6+sin(uTime*2.3+ph*1.7+y*2.)*.4;
  p.x+=gust*aFx.x*uWind*y*y*aSize.y*.045;
  p.y+=sin(uTime*2.9+position.x*7.+ph)*aFx.x*uWind*y*.012*aSize.y;
  fallZ=0.;
  if(aFall.z>0.){
    // 脚、膝、腰依次折下，朝进攻方向转入地平面，投影和倒影沿用同一姿势。
    vec2 dir=aFall.xy;
    float t=aFall.z, theta=t*1.51;
    float knee=sin(t*3.14159);
    float lower=min(y,.24);
    float thigh=clamp(y-.24,0.,.25);
    float torso=max(y-.49,0.);
    vec3 ang=theta+vec3(-.67,.77,-.16)*knee;
    vec3 seg=vec3(lower,thigh,torso)*aSize.y;
    float run=dot(seg,sin(ang));
    float up=dot(seg,cos(ang));
    float side=p.x;
    // 肩宽随倒势转入地面，不能沿着视线折成一条线。
    vec2 across=mix(vec2(1.,0.),vec2(-dir.y,dir.x*1.42),smoothstep(.35,1.,t));
    vec2 ground=dir*run+side*across;
    p.x=ground.x;
    fallZ=ground.y;
    p.y=max(.025,up-side*dir.x*sin(theta)*mix(1.,.27,t));
  }
  float c=cos(aSize.z*s), n=sin(aSize.z*s);
  return vec2(p.x*c+p.y*n, p.y*c-p.x*n);
}
void common_(){ vAsh=aFall.w; vUv=aUv.xy+uv*aUv.zw; vTint=aTint; vFx=aFx; vH=position.y; vFoot=aPos.xz; vGlow=aPup.w; vS=sign(aSize.x); vW2=min(abs(aSize.x),3.); }
`;
const VARY = `varying float vAsh; varying vec2 vUv; varying vec4 vTint; varying vec4 vFx; varying vec3 vW; varying float vH; varying vec2 vFoot; varying float vGlow; varying float vS; varying float vW2; uniform float uKind; uniform sampler2D map;`;

const MAIN_V = ATTRS + `void main(){ common_(); vec2 p=pose(); float d=deep(p); vec3 w=vec3(aPos.x+p.x, aPos.y+p.y*${STRETCH.toFixed(5)}-d*${TAN}, aPos.z+aSize.w-d+fallZ); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  // 进深只用来分自身的前后，和地面、人物比前后时仍按立面算，免得墙脚被坡地吃掉
  if(uDeep>0.){ vec4 q=projectionMatrix*viewMatrix*vec4(w+vec3(0.,d*${TAN},d)*.97,1.); gl_Position.z=q.z/q.w*gl_Position.w; } }`;
const RECOLOR = `
vec3 dress(vec3 c, vec4 t){
  float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b));
  // 只给低饱和的衣料换色，肤色、腰带、头发保持原样；不再额外提亮
  float cloth=smoothstep(.32,.16,(mx-mn)/max(mx,.01))*smoothstep(.22,.5,mx);
  return mix(c, c*t.rgb, cloth*t.a);
}`;
const MAIN_F = LIGHT_GLSL + VARY + RECOLOR + /* glsl */`
uniform vec2 uTexel; uniform float uSnow, uDeep; uniform vec3 uBounce; uniform vec2 uShadowDir;
void main(){
  vec4 t=texture2D(map,vUv);
  float fw=max(fwidth(t.a),.0001);
  float a=clamp((t.a-.42)/fw+.5,0.,1.);
  if(vAsh>0.){
    float grain=fbm(vUv/uTexel*.048)*.62+fbm(vUv/uTexel*.012)*.38;
    float edge=grain+.25*vH-vAsh*1.35;
    a*=smoothstep(.0,.13,edge);
    t.rgb=mix(t.rgb,vec3(.13,.11,.105),.68*(1.-smoothstep(.0,.26,edge)));
  }
  if(a<.02) discard;
  vec3 c=dress(t.rgb,vTint); if(vTint.a<.001) c*=vTint.rgb;
  if(uSnow>0.){
    // 朝上的边缘积雪
    float up=texture2D(map,vUv+vec2(0.,uTexel.y*7.)).a;
    float l=dot(t.rgb,vec3(.33));
    float s=(1.-up)*.9+smoothstep(.35,.8,l+noise(vUv/uTexel*.05)*.35-.1)*smoothstep(.15,1.,vH)*.55;
    c=mix(c,vec3(.93,.95,.98),clamp(s,0.,.92)*uSnow*(1.-uKind));
  }
  float side=0., rim=0., skin=0., lightCloth=0.;
  if(uKind>.5){
    // 从剪影的模糊透明度估出朝向：迎光微亮、背光微暗，保留立体感但不过曝
    vec2 d=uTexel*11.; float ax=textureLod(map,vUv+vec2(d.x,0.),3.5).a-textureLod(map,vUv-vec2(d.x,0.),3.5).a, ay=textureLod(map,vUv+vec2(0.,d.y),3.5).a-textureLod(map,vUv-vec2(0.,d.y),3.5).a;
    side=clamp(ay*.55-ax*vS*sign(uShadowDir.x)*1.1,-1.,1.); rim=smoothstep(.98,.55,textureLod(map,vUv,3.).a);
    // 区分浅色衣料与暖色肤色：浅色衣料多沾场景色，肤色少沾
    float mx=max(t.r,max(t.g,t.b)), mn=min(t.r,min(t.g,t.b)), sat=(mx-mn)/max(mx,.01);
    skin=smoothstep(.07,.22,t.r-t.b)*smoothstep(.45,.75,t.r)*(1.-smoothstep(.38,.58,sat));
    lightCloth=smoothstep(.36,.12,sat)*smoothstep(.36,.72,mx)*(1.-skin*.75);
    // 保留墨线轮廓，只在最粗黑边处微柔，并补衣纹暗部与淡纸纹，让线条和质感接近场景
    vec3 soft=dress(textureLod(map,vUv,2.2).rgb,vTint); if(vTint.a<.001) soft*=vTint.rgb;
    float ink=smoothstep(.24,.06,dot(t.rgb,vec3(.33)))*rim;
    c=mix(c,soft*.42,ink*.15);
    vec3 midBlur=textureLod(map,vUv,1.8).rgb;
    float fold=clamp(dot(midBlur-t.rgb,vec3(.33)),0.,.28);
    c*=1.-fold*.55;
    vec2 tp=vUv/uTexel;
    float grain=(noise(tp*.18)-.5)*.055+(noise(tp*.45)-.5)*.035;
    c*=1.+grain*(.38+lightCloth*.62);
  }
  // 有进深的物件按转折面补一层明暗：朝光的侧面亮，背光的侧面和檐下暗
  if(uDeep>0.){
    vec3 n=normalize(cross(dFdx(vW),dFdy(vW))+1e-6); if(n.z<0.) n=-n;
    // 顺着视线的侧壁上贴图被拉长，会出条纹，换成附近的平均色
    float wall=1.-smoothstep(.12,.42,abs(dot(n,vec3(0.,${SIN},${Math.cos(PITCH).toFixed(5)})))); c=mix(c,textureLod(map,vUv,4.5).rgb/max(textureLod(map,vUv,4.5).a,.3)*.8,wall*.85);
    c*=1.+clamp(-n.x*sign(uShadowDir.x),-.7,.4)*.55; c*=1.-.25*smoothstep(-.45,-.95,n.y);
  }
  vec2 foot=vFoot-uShadowDir*.45;
  float sh=max(uKind>.5?shadowAt(foot,2.5):propShade(vFoot,uShadowDir,vW2),cloudAt(vFoot));
  vec3 lamp=lampAt(vFoot+vec2(0.,.4));
  // 贴地处压暗，消除人物“浮”在地上的感觉
  c*=mix(uKind>.5?.54:.66,1.,smoothstep(0.,uKind>.5?.2:.16,vH));
  // 房屋道具保持原逻辑；人物整身沾上地面反光与环境色调，浅色低饱和衣料沾得最多，肤色少沾
  float envSh=0.;
  if(uKind<.5){ c=mix(c,c*uBounce,.5*(1.-vH*.35)); c*=1.12; } else {
    c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.88);
    c*=mix(.90,1.02,smoothstep(.08,.55,vH));
    envSh=sh;
    sh=clamp(sh+max(0.,side)*.18,0.,1.);
    c*=1.+max(0.,-side)*.06;
    vec3 fogNorm=uFog/max(max(uFog.r,max(uFog.g,uFog.b)),.01);
    // 按色相沾染场景环境色，同时保留晴日衣身明度，避免在同色地面上发灰难辨
    vec3 env=mix(uBounce,fogNorm,.4*(1.-envSh*.7));
    vec3 envTint=env/max(dot(env,vec3(.299,.587,.114)),.35)*mix(1.04,.86,envSh);
    float envW=mix(.20,.34,lightCloth)*(1.-vH*.20)*(1.-skin*.72);
    c=mix(c,c*envTint,clamp(envW,0.,.50));
  }
  c=lit(c,sh*mix(.85,.84,uKind),lamp*(1.-vH*.35));
  if(uKind<.5) c+=vec3(1.,.93,.78)*.06*smoothstep(.55,1.,vH)*(1.-sh);
  else {
    // 阴影里直射光被挡，四周地面反光占比更高，略压暗并补一层地面暖反光
    vec3 bounceHue=uBounce/max(dot(uBounce,vec3(.299,.587,.114)),.35);
    c=mix(c,c*bounceHue,envSh*.38*(1.-skin*.65));
    c*=1.-envSh*.13;
    // 迎光微弱轮廓提气，再经高光压缩曲线压住白衣过曝，使之不冲破场景亮部也不触发泛光
    c+=uSun*rim*max(0.,-side)*.045*(1.-sh*.75);
    float l=dot(c,vec3(.299,.587,.114));
    float knee=mix(.65,.71,uSnow), top=mix(.86,.91,uSnow);
    if(l>knee){ float o=l-knee, sp=top-knee; c*=(knee+sp*(o/(o+sp)))/l; }
  }
  c=fogged(c,vec3(vW.x,vW.y,vFoot.y));
  c=mix(c,vec3(1.,.95,.86),vFx.z*.45);
  c+=t.rgb*vGlow;
  gl_FragColor=vec4(c,a*vFx.w);
}`;
const SHADOW_V = ATTRS + `uniform vec2 uShadowDir; uniform float uLen, uKind;
void main(){ common_(); vec2 p=pose(); float d=deep(p), h=(aPos.y-aPos.w)/${STRETCH.toFixed(5)}+p.y-d*${SIN};
  // 人物与草木按“正对着光”的剪影投影，影子才有身形，不是一条细线
  vec2 q=normalize(vec2(uShadowDir.y,-uShadowDir.x)); if(q.x<0.) q=-q; vec2 across=mix(vec2(1.,0.),q,max(uKind,step(.05,aFx.x)*.75)); across*=mix(1.,.8,uKind); across=mix(across,vec2(1.,0.),aFall.z);
  vec3 w=vec3(aPos.x+p.x*across.x+h*uShadowDir.x*uLen, 0., aPos.z+aSize.w+fallZ-d-.17*uKind+p.x*across.y+h*uShadowDir.y*uLen); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const SHADOW_F = VARY + `void main(){ float a=smoothstep(.3,.6,texture2D(map,vUv).a)*vFx.w; if(a<.05) discard; float s=a*mix(1.,.72,vH); gl_FragColor=vec4(s,0.,s*(1.-uKind),a); }`;
// 房屋墙脚的接触暗部：沿着画里墙脚的轮廓落地，斜的墙脚也贴得住。FWD 是暗部往前晕开的米数
const FWD = .9, DROP = (1 / Math.sin(PITCH)).toFixed(4);
const BASE_V = ATTRS + `varying float vH1;
void main(){ common_(); vec2 p=pose(); vH1=aSize.y; vec3 w=vec3(aPos.x+p.x, 0., aPos.z+aSize.w+${FWD}-p.y*${DROP}); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const BASE_F = VARY + `varying float vH1; float at(float h){ return h<0.?0.:step(.5,texture2D(map,vec2(vUv.x,h/vH1)).a); }
void main(){ float h=vUv.y*vH1-${FWD}/${DROP}; if(h>1.1) discard; float a=at(h)*(1.-at(h-.12)); for(int i=1;i<=6;i++){ float o=float(i)/6.; if(at(h)<.5) a=max(a,at(h+o*${FWD}/${DROP})*(1.-o)*(1.-o*.5)); } gl_FragColor=vec4(0.,a*.85*vFx.w,0.,0.); }`;
const REFL_V = ATTRS + `uniform float uWater;
void main(){ common_(); vec2 p=pose(); float y=uWater-(aPos.y-uWater)-p.y*${STRETCH.toFixed(5)}*.8;
  vec3 w=vec3(aPos.x+p.x+sin(y*5.+uTime*2.2)*.07, y, aPos.z+aSize.w+fallZ-deep(p)); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const REFL_F = LIGHT_GLSL + VARY + RECOLOR + `void main(){ vec4 t=texture2D(map,vUv); if(t.a*vFx.w<.4) discard; gl_FragColor=vec4(fogged(lit(dress(t.rgb,vTint),.25,vec3(0.)),vW),1.); }`;

/** 地面反光色，换图时更新：人物下半身会沾上脚下土地的颜色 */
export const BOUNCE = { value: new THREE.Vector3(1, 1, 1) };
const FIELDS = ['aPos', 'aSize', 'aUv', 'aFx', 'aTint', 'aPup', 'aFall'];

export class SpriteBatch {
  /** opt: cap 容量, dynamic 每帧更新, shadow 投影长度(0=不投影), reflect 是否倒影, base 墙脚暗部, deep 进深图, kind 1=人物 */
  constructor(tex, opt = {}) {
    this.cap = opt.cap || 1; this.n = 0; this.dynamic = !!opt.dynamic;
    const g = this.geo = new THREE.InstancedBufferGeometry();
    const q = opt.deep ? relief[opt.base ? 0 : 1] : quad;
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = {};
    for (const f of FIELDS) {
      const at = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4);
      if (opt.dynamic) at.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(f, at); this.a[f] = at;
    }
    g.instanceCount = 0;
    const im = tex.image || { width: 1024, height: 1024 };
    const u = { ...G, map: { value: tex }, uTexel: { value: new THREE.Vector2(1 / im.width, 1 / im.height) }, uKind: { value: opt.kind || 0 }, uBounce: BOUNCE, uLen: { value: opt.shadow ?? 1 }, tDeep: { value: opt.deep || null }, uDeep: { value: opt.deep ? DEEP : 0 } };
    const mk = (v, f, o) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, side: THREE.DoubleSide, ...o })); m.frustumCulled = false; return m; };
    this.mesh = mk(MAIN_V, MAIN_F, { alphaToCoverage: true });
    this.mesh.renderOrder = 5;
    this.shadow = opt.shadow === 0 ? null : mk(SHADOW_V, SHADOW_F, { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.base = opt.base ? mk(BASE_V, BASE_F, { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }) : null;
    // 人物和兵器的倒影常重合，保留原来的覆盖顺序。静景倒影在地面之后补，等深处保留前景。
    this.refl = opt.reflect ? mk(REFL_V, REFL_F, this.dynamic ? {} : { depthFunc: THREE.LessDepth }) : null;
    if (this.refl) this.refl.renderOrder = this.dynamic ? 1 : 8;
  }
  reset() { this.n = 0; }
  add(s) {
    if (this.n >= this.cap) return -1;
    const i = this.n++, a = this.a;
    a.aPos.setXYZW(i, s.x, s.y || 0, s.z, s.ground ?? s.y ?? 0);
    a.aSize.setXYZW(i, s.w * (s.face || 1), s.h, s.rot || 0, s.dz || 0);
    const u = s.uv; if (u) a.aUv.setXYZW(i, u[0], u[1], u[2], u[3]); else a.aUv.setXYZW(i, 0, 0, 1, 1);
    a.aFx.setXYZW(i, s.sway || 0, s.lean || 0, s.flash || 0, s.alpha ?? 1);
    const t = s.tint; if (t) a.aTint.setXYZW(i, t[0], t[1], t[2], t[3] || 0); else a.aTint.setXYZW(i, 1, 1, 1, 0);
    const fall = s.fall;
    a.aFall.setXYZW(i, fall?.dx ?? 0, fall?.dz ?? 0, fall?.turn ?? 0, fall ? 1 - (s.alpha ?? 1) : 0);
    a.aPup.setXYZW(i, s.hem || 0, s.drive || 0, s.squash || 0, s.glow || 0);
    return i;
  }
  setAlpha(i, v) { if (Math.abs(this.a.aFx.getW(i) - v) > .004) { this.a.aFx.setW(i, v); this.a.aFx.needsUpdate = true; } }
  flush() { this.geo.instanceCount = this.n; for (const f of FIELDS) this.a[f].needsUpdate = true; }
  attach(world) { world.scene.add(this.mesh); if (this.shadow) world.shadowScene.add(this.shadow); if (this.base) world.shadowScene.add(this.base); if (this.refl) world.scene.add(this.refl); return this; }
  dispose(keep) { for (const m of [this.mesh, this.shadow, this.base, this.refl]) if (m) { m.removeFromParent(); if (!keep) m.material.dispose(); } this.geo.dispose(); }
}
