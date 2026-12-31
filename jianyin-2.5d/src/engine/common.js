// 全局渲染常量与共用着色器片段：地面、人物、建筑都走同一套受光公式，画面才会统一
import * as THREE from 'three';

export const PITCH = 32 * Math.PI / 180;
export const FOV = 26;
export const CAM_DIST = 30.5;
// 立绘是按俯视约 31° 画的平面图，竖直摆放时按镜头俯角补偿高度，看上去才不变形
export const STRETCH = 1 / Math.cos(PITCH);

export const MAX_LIGHTS = 4;
// 顶视投影区（阴影图、灯光图共用），跟着镜头走
export const VIEW_W = 52, VIEW_N = 34, VIEW_S = 16;

export const G = {
  uTime: { value: 0 },
  uPointCount: { value: 0 },
  uPoints: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4()) },
  uFlames: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()) },
  uSun: { value: new THREE.Vector3(1.0, 0.95, 0.84) },
  uShade: { value: new THREE.Vector3(0.5, 0.54, 0.66) },
  uFog: { value: new THREE.Vector3(0.86, 0.84, 0.76) },
  uFogRange: { value: new THREE.Vector4(9, 34, 0.85, 0) },   // 近、远、最浓、低地雾
  uFocus: { value: new THREE.Vector3() },
  uShadowDir: { value: new THREE.Vector2(0.95, 0.5) },
  uShadowTex: { value: null },
  uLightTex: { value: null },
  uNoise: { value: null },
  uSnow: { value: 0 },
  uHaze: { value: 0 },
  uWash: { value: 1 },
  uWind: { value: 1 },
  uFigureLight: { value: new THREE.Vector4() },
  uWater: { value: -99 },
};

// 灯光图管地面漫反射，空间中的灯再按表面方向照亮衣料、柱身和棚下的器物。
export const POINT_GLSL = /* glsl */`
uniform int uPointCount;
uniform vec4 uPoints[${MAX_LIGHTS}];
uniform vec3 uFlames[${MAX_LIGHTS}];
vec3 pointLight(vec3 w,vec3 normal){
  vec3 c=vec3(0.);
  for(int i=0;i<uPointCount;i++){
    vec3 d=uPoints[i].xyz-w;
    float dist=max(.001,length(d));
    float k=max(0.,1.-dist/uPoints[i].w);
    c+=uFlames[i]*k*k*(.12+.58*max(0.,dot(normal,d/dist)));
  }
  return c;
}
`;

export const LIGHT_GLSL = /* glsl */`
uniform float uTime, uHaze, uWash; uniform vec3 uSun, uShade, uFog, uFocus; uniform vec4 uFogRange;
uniform sampler2D uShadowTex, uLightTex, uNoise;
const vec4 VIEW = vec4(${VIEW_W.toFixed(1)}, ${VIEW_N.toFixed(1)}, ${VIEW_S.toFixed(1)}, 0.);
vec2 viewUv(vec2 xz){ return vec2((xz.x-uFocus.x)/VIEW.x+.5, 1.-(xz.y-uFocus.z+VIEW.y)/(VIEW.y+VIEW.z)); }
float shadowAt(vec2 xz, float soft){
  vec2 uv=viewUv(xz); if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 0.;
  float d=soft/1024.;
  return texture2D(uShadowTex,uv).r*.36+(texture2D(uShadowTex,uv+vec2(d,d*.6)).r+texture2D(uShadowTex,uv+vec2(-d,d)).r
    +texture2D(uShadowTex,uv+vec2(d*.8,-d)).r+texture2D(uShadowTex,uv+vec2(-d,-d*.7)).r)*.16;
}
// 只算房屋草木投下的影子（蓝色通道），横向取三处平均。物件用它：人从旁边走过时，整件不会忽明忽暗
float propShade(vec2 xz, vec2 dir, float w){
  vec2 p=xz-dir*(.5+w*.3); float s=0.;
  for(int i=-1;i<=1;i++){ vec2 uv=viewUv(p+vec2(float(i)*w*.3,0.)), d=vec2(5./1024.,0.); s+=texture2D(uShadowTex,uv).b*2.+texture2D(uShadowTex,uv+d.xy).b+texture2D(uShadowTex,uv-d.xy).b+texture2D(uShadowTex,uv+d.yx).b+texture2D(uShadowTex,uv-d.yx).b; }
  return s/18.;
}
// 云影：人物、建筑、地面同时变暗，不会出现地面阴了人还亮着
float cloudAt(vec2 xz){ return smoothstep(.56,.74,texture2D(uNoise,(xz*.07+vec2(uTime*.012,3.))*.03125).r)*.34; }
// 脚底与墙根的接触暗部，画在阴影图的绿色通道里
float contactAt(vec2 xz){ vec2 uv=viewUv(xz); if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 0.; return texture2D(uShadowTex,uv).g; }
vec3 lampAt(vec2 xz){ vec3 l=texture2D(uLightTex,viewUv(xz)).rgb; float m=max(l.r,max(l.g,l.b)); return l*.72/(1.+m*.75); } // 多盏灯叠加时压住亮部，不会把地面烧白
vec3 lit(vec3 c, float sh, vec3 lamp){
  vec3 k=mix(uSun,uShade,sh);
  float g=dot(c,vec3(.3,.59,.11));
  // 暗部略微去饱和并偏冷，亮部偏暖，近似国画矿物色的冷暖对比
  vec3 r=mix(c,vec3(g),sh*.12)*k;
  return r+c*lamp;
}
// 淡墨压住杂色，纸色偏青灰，朱砂和暖色灯火仍作点缀。这里只调景物与远景。
vec3 inkTone(vec3 c,float weight){
  float l=dot(c,vec3(.299,.587,.114));
  float red=smoothstep(.08,.23,c.r-max(c.g,c.b));
  return mix(c,vec3(l)*vec3(.97,1.005,1.025),weight*(1.-red*.82)*uWash);
}
vec3 fogged(vec3 c, vec3 w){
  float d=uFocus.z-w.z;
  float f=smoothstep(uFogRange.x,uFogRange.y,d)*uFogRange.z;
  f=max(f,uFogRange.w*smoothstep(1.2,-1.5,w.y));
  f+=uHaze*smoothstep(2.8,17.,d)*(1.-f);
  // 远处淡墨和薄雾逐层叠开，脚下与交锋范围仍保留原来的清楚层次。
  c=inkTone(c,.52*smoothstep(5.,29.,d));
  float paper=smoothstep(10.,37.,d)*.20*uWash;
  f=1.-(1.-f)*(1.-paper);
  vec3 fog=mix(uFog,vec3(dot(uFog,vec3(.299,.587,.114)))*vec3(.99,1.,1.01),uWash*.4);
  return mix(c,fog,f);
}
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return texture2D(uNoise,p*.03125).r; } // 预先烘好的云纹，逐像素现算太费显卡
`;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// 正后方统一向正角转，避免不同环境的三角函数误差让连斩反向。
export const angDiff = (a, b) => {
  let d = (a - b) % (Math.PI * 2);
  if (Math.abs(Math.abs(d) - Math.PI) < 1e-10) return Math.PI;
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  const t = l ? clamp(((px - ax) * dx + (pz - az) * dz) / l, 0, 1) : 0;
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
// 撒草木时一张图要问几十万次。先比平方，只给最近的一段开方。
export const pathDist = (p, x, z) => {
  let best = 1e18, bx = 0, bz = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
    const t = l ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1) : 0;
    const ox = x - a[0] - dx * t, oz = z - a[1] - dz * t, d = ox * ox + oz * oz;
    if (d < best) { best = d; bx = ox; bz = oz; }
  }
  return best < 1e18 ? Math.hypot(bx, bz) : 1e9;
};

/** 三个倍频叠成的无缝云纹，周期 32 格 */
export function bakeNoise() {
  const N = 512, out = new Uint16Array(N * N), grid = {}, r = rng(4177);
  for (const n of [32, 64, 128]) grid[n] = Float32Array.from({ length: n * n }, r);
  const at = (n, u, v) => { const i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = grid[n], i1 = (i + 1) % n, j1 = (j + 1) % n; return (g[j * n + i] * (1 - a) + g[j * n + i1] * a) * (1 - b) + (g[j1 * n + i] * (1 - a) + g[j1 * n + i1] * a) * b; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; out[y * N + x] = THREE.DataUtils.toHalfFloat(at(32, u * 32, v * 32) * .5 + at(64, u * 64, v * 64) * .28 + at(128, u * 128, v * 128) * .22); }
  const t = new THREE.DataTexture(out, N, N, THREE.RedFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
