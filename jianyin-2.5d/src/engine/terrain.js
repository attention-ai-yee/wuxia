// 地形：高度场网格 + 笔刷混合的四种手绘地表；水面与立体桥
import * as THREE from 'three';
import { G, LIGHT_GLSL, clamp } from './common.js';
import { A } from './assets.js';
import { ridgeRise } from './ridges.js';
import { riverbed } from './riverbed.js';

export const MARGIN = 26, CELL = .5;
// 地表笔刷图每米几个像素。图再大也不超过多数显卡都支持的边长。
const SPLAT = 9, SPLAT_MAX = 4096;
// 高度只由地图编号和种子决定。算过一次就留着，回到老地方不用重算十几万个点。
const heights = new Map();

const GROUND = LIGHT_GLSL + /* glsl */`
varying vec3 vW; varying vec3 vN; uniform sampler2D tSlab, tDirt, tGrass, tMoss, tWall, tCliff, tSplat; uniform vec2 uShadowDir; uniform vec4 uExt; uniform vec3 cSlab, cDirt, cGrass, cMoss, cWall; uniform float uWater, uSnow, uRock;
float lum(vec3 c){ return dot(c,vec3(.33)); }
void main(){
  if(vW.y<uWater-.12) discard;
  vec2 p=vW.xz, u=p*vec2(.145,.105);
  vec2 wp=p+(vec2(fbm(p*.42+31.),fbm(p*.42+57.))-.5)*3.2; vec4 s=texture2D(tSplat,vec2((wp.x-uExt.x)/uExt.z, 1.-(wp.y-uExt.y)/uExt.w)); s.r=mix(s.r,texture2D(tSplat,vec2((p.x-uExt.x)/uExt.z, 1.-(p.y-uExt.y)/uExt.w)).r,.75);
  float big=fbm(p*.13), mid=fbm(p*.55+9.);
  // 换一处取样来打散重复；换处的界线收得很窄，两张图叠在一起会糊成一片。第二张只左右翻，草丛不能横过来
  vec2 u2=vec2(1.-u.x,u.y)*.87+vec2(.37,.21); float pick=fbm(p*.33+44.)+(fbm(p*1.7+3.)-.5)*.3;
  float away=smoothstep(4.,26.,uFocus.z-vW.z);
  float grain=mix(-.6,.36+1.05*away,uWash);
  #define TWO(t) mix(texture2D(t,u,grain).rgb,texture2D(t,u2,grain).rgb,smoothstep(.48,.52,pick))
  vec3 dirt=TWO(tDirt)*cDirt, grass=TWO(tGrass)*cGrass, moss=TWO(tMoss)*cMoss;
  // 石板按块换取样位置并带一点冷暖，接缝处压进泥苔，大片铺地看不出同一张图在重复
  vec2 su=p*vec2(.125,.105); float cut=fbm(p*.16+71.)+(fbm(p*.9+13.)-.5)*.16, seam=smoothstep(.016,.0,abs(cut-.5))*smoothstep(.35,.6,mid);
  float stone=mix(-.5,.52+1.12*away,uWash);
  vec3 slab=(cut>.5?texture2D(tSlab,su,stone).rgb:texture2D(tSlab,vec2(1.-su.x,su.y)*1.13+vec2(.37,.61),stone).rgb)*cSlab;
  slab*=(cut>.5?vec3(1.03,1.,.95):vec3(.95,.98,1.02))*(.86+.28*fbm(p*.33+5.));
  slab=mix(slab,mix(dirt,moss,.4)*.8,seam*.5);
  float e=(mid-.5)*.5;
  vec3 c=dirt;
  c=mix(c,grass,smoothstep(.36,.64,s.g+e+(lum(grass)-.5)*.3));
  c=mix(c,moss,smoothstep(.36,.64,s.b+e*1.2+(lum(moss)-.4)*.3));
  // 石板边缘露土长草：缝隙先露出来，石面最后消失
  float sw=s.r+(mid-.5)*.34+(lum(slab)-.58)*.9*step(.02,s.r)*(1.-smoothstep(.7,1.,s.r));
  c=mix(c,slab,smoothstep(.45,.55,sw));
  c*=.78+big*.42; c=mix(c,c*vec3(.86,.93,1.06),smoothstep(.45,.75,fbm(p*.09+20.))*.8);
  if(uSnow>0.){ float n=smoothstep(.22,.6,big*.7+mid*.45+(1.-s.r)*.18); n*=1.-.62*(1.-smoothstep(.15,.7,s.g+s.b+s.r))*smoothstep(.25,.6,mid+.12);  // 常走的路雪踩薄了，露出土色
    c=mix(c,vec3(.87,.9,.95)*(.93+mid*.12),n*.93*uSnow); }
  float ao=1.;
  if(vN.y<.8){
    float hor=abs(vN.x)>abs(vN.z)?p.y:p.x, aside=smoothstep(.35,.8,abs(vN.x));
    vec3 w=texture2D(tWall,vec2(hor*.2,vW.y*.2)).rgb*cWall;
    w*=.62+.3*mid+.12*max(0.,-vN.x);
    if(uRock>.5){ // 天然崖壁：斧劈皴的石面（tools/cliff.py）。两个朝向各取一次，转角处收窄交界，不把石纹拉长
      vec2 lean=vec2(fbm(p*.5+3.),fbm(p*.5+17.))-.5; float turn=smoothstep(.42,.58,abs(vN.x)/(abs(vN.x)+abs(vN.z)+1e-4));
      vec2 cu=vec2(0.,vW.y*.12)+lean*.12;
      vec3 rock=mix(texture2D(tCliff,cu+vec2(p.x*.16,0.),-.5).rgb,texture2D(tCliff,cu+vec2(p.y*.16+.37,0.),-.5).rgb,turn);
      w=mix(vec3(lum(rock)),rock,.8)*cWall*(.78+.44*fbm(p*.21+vW.y*.1+8.));
      // 迎着日头的一面亮，背面沉下去；崖脚压暗，才立得住
      w*=1.-.24*clamp(vN.x*sign(uShadowDir.x),-.6,1.); }
    w=mix(w,vec3(.36,.42,.25),smoothstep(.55,.75,fbm(vec2(hor*.8,vW.y*2.)))*(uRock>.5?.12:.5));
    w=mix(w,vec3(.66,.71,.8),uSnow*(uRock>.5?.3:.55));
    w=mix(w,vec3(.9,.93,.97),uSnow*smoothstep(.62,.7,mid)*.6);
    float wet=smoothstep(uWater+.55,uWater,vW.y); w*=1.-wet*.45;
    c=mix(w,c,smoothstep(.62,.8,vN.y));
  }
  float sh=shadowAt(p,2.); sh=max(sh,cloudAt(p)); c*=1.-contactAt(p)*vec3(.74,.71,.64);
  // 地面退后一步：色淡一点、反差小一点，人物和房屋才站得出来
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.8); c=mix(c,vec3(.52,.49,.42),.1);
  c=lit(c,sh*.95,lampAt(p));
  c=inkTone(c,mix(.08,.23,away));
  gl_FragColor=vec4(fogged(c,vW),1.);
}`;

// 碰撞、走位和绘制共用同一张浮点高度表与插值。
export function terrainGrid(map) {
  const x0 = map.ox - map.w / 2 - MARGIN, z0 = map.oz - map.d / 2 - MARGIN, W = map.w + MARGIN * 2, D = map.d + MARGIN * 2;
  const nx = Math.round(W / CELL) + 1, nz = Math.round(D / CELL) + 1;
  if (map.ridges) map.rise = ridgeRise(map.ridges);
  const key = [map.id, map.seed, x0, z0, nx, nz].join();
  let H = heights.get(key);
  if (!H) {
    H = new Float32Array(nx * nz);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[k++] = map.height(x0 + i * CELL, z0 + j * CELL);
    heights.set(key, H);
  }
  const at = (i, j) => H[clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)];
  const height = (px, pz) => {
    const fx = clamp((px - x0) / CELL, 0, nx - 1.001), fz = clamp((pz - z0) / CELL, 0, nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j;
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  return { height, at, H, nx, nz, x0, z0, W, D };
}

export function buildTerrain(map) {
  const { height, H, nx, nz, x0, z0, W, D } = terrainGrid(map);
  const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  for (let j = 0, k = 0, n = 0; j < nz; j++) {
    const up = j > 0 ? -nx : 0, down = j < nz - 1 ? nx : 0;
    for (let i = 0; i < nx; i++, k += 3, n++) {
      pos[k] = x0 + i * CELL; pos[k + 1] = H[n]; pos[k + 2] = z0 + j * CELL;
      const a = H[i > 0 ? n - 1 : n] - H[i < nx - 1 ? n + 1 : n], b = H[n + up] - H[n + down], l = Math.sqrt(a * a + 4 * CELL * CELL + b * b);
      nor[k] = a / l; nor[k + 1] = 2 * CELL / l; nor[k + 2] = b / l;
    }
  }
  for (let j = 0, k = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + nx;
    idx[k++] = a; idx[k++] = b; idx[k++] = a + 1;
    idx[k++] = a + 1; idx[k++] = b; idx[k++] = b + 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));

  const PX = Math.min(SPLAT, SPLAT_MAX / W, SPLAT_MAX / D), c = document.createElement('canvas'); c.width = Math.round(W * PX); c.height = Math.round(D * PX);
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  x.setTransform(PX, 0, 0, PX, -x0 * PX, -z0 * PX); x.globalCompositeOperation = 'source-over'; x.lineCap = x.lineJoin = 'round';
  map.paint(brush(x));
  // 每米一点的小图，查脚下是不是石板
  const lc = document.createElement('canvas'); lc.width = Math.round(W); lc.height = Math.round(D); const lx = lc.getContext('2d', { willReadFrequently: true }); lx.drawImage(c, 0, 0, lc.width, lc.height); const px = lx.getImageData(0, 0, lc.width, lc.height).data;
  const slab = (px0, pz0) => px[(clamp(Math.floor(pz0 - z0), 0, lc.height - 1) * lc.width + clamp(Math.floor(px0 - x0), 0, lc.width - 1)) * 4] / 255;
  const splat = new THREE.CanvasTexture(c); splat.colorSpace = THREE.NoColorSpace;
  const col = v => ({ value: new THREE.Vector3(...(v || [1, 1, 1])) }), t = map.ground || {};
  const u = { ...G, uRock: { value: map.rock ? 1 : 0 }, tSlab: { value: A.tex[t.slab || 'slabs'] }, tDirt: { value: A.tex.dirt }, tGrass: { value: A.tex.grass }, tMoss: { value: A.tex.moss }, tWall: { value: A.tex.brick }, tCliff: { value: A.tex.cliff }, tSplat: { value: splat }, uExt: { value: new THREE.Vector4(x0, z0, W, D) }, cSlab: col(t.cSlab), cDirt: col(t.cDirt), cGrass: col(t.cGrass), cMoss: col(t.cMoss), cWall: col(t.cWall) };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vW,vN; void main(){ vW=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: GROUND });
  // 先画桥、房屋和人物，已被挡住的地表可以跳过混色。同深度时仍让前景盖住地面。
  mat.depthFunc = THREE.LessDepth;
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 7;
  return { mesh, height, slab, splat, H, nx, nz, x0, z0, W, D, canvas: c, dispose(keep) { g.dispose(); if (!keep) mat.dispose(); splat.dispose(); } };
}

// 画地表用的笔刷：R 石板 G 草 B 苔
function brush(x) {
  const col = { slab: '255,0,0', grass: '0,255,0', moss: '0,0,255', dirt: '0,0,0' };
  return {
    fill(k) { x.fillStyle = `rgb(${col[k]})`; x.fillRect(-500, -500, 1000, 1000); },
    blob(k, cx, cz, rx, rz = rx, soft = .6, a = 1) {
      x.save(); x.translate(cx, cz); x.scale(rx, rz); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${col[k]},${a})`); g.addColorStop(1 - soft, `rgba(${col[k]},${a})`); g.addColorStop(1, `rgba(${col[k]},0)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
    },
    path(k, pts, w, soft = 1.6) {
      const p = new Path2D(); p.moveTo(...pts[0]);
      for (let i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      p.lineTo(...pts[pts.length - 1]);
      for (let i = 5; i >= 0; i--) { x.strokeStyle = `rgba(${col[k]},${i ? .3 : 1})`; x.lineWidth = w + soft * i / 2.5; x.stroke(p); }
    },
    rect(k, ax, az, bx, bz, soft = .8) { for (let i = 4; i >= 0; i--) { const s = soft * i / 4; x.fillStyle = `rgba(${col[k]},${i ? .35 : 1})`; x.beginPath(); x.roundRect(ax - s, az - s, bx - ax + s * 2, bz - az + s * 2, .6 + s); x.fill(); } },
  };
}

export function buildWater(map, ter) {
  const px = riverbed(map, ter, deckTop, G.uShadowDir.value);
  const ht = new THREE.DataTexture(px, ter.nx, ter.nz); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true;
  const w = map.water;
  const u = { ...G, tH: { value: ht }, uExt: { value: new THREE.Vector4(ter.x0, ter.z0, ter.W, ter.D) }, uDeep: { value: new THREE.Vector3(...(w.deep || [.16, .38, .37])) }, uShal: { value: new THREE.Vector3(...(w.shallow || [.46, .66, .56])) }, uFlow: { value: new THREE.Vector2(...(w.flow || [0, .5])) }, uIce: { value: w.ice || 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true, vertexShader: 'varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: LIGHT_GLSL + /* glsl */`
  varying vec3 vW; uniform sampler2D tH; uniform vec4 uExt; uniform vec3 uDeep,uShal; uniform vec2 uFlow; uniform float uIce;
  float ripple(vec2 p,vec2 s,float o){ vec2 g=p*s; g.x+=fract(floor(g.y)*.37)*1.; vec2 id=floor(g), u=fract(g)-.5; float r=fract(sin(dot(id,vec2(12.9,78.2))+o)*437.5), q=fract(r*17.3);
    float y=u.y+(u.x*u.x*1.5-.16)*(q>.5?1.:-1.)+(q-.5)*.3, w=.07*smoothstep(.48,-.25,u.x+(q-.5)*.3);
    return smoothstep(w,w*.3,abs(y))*smoothstep(.5,.34,abs(u.x))*step(.52,r)*smoothstep(-.1,.8,sin(uTime*.9+r*40.)); }
  void main(){
    vec2 p=vW.xz, grid=vec2(textureSize(tH,0));
    vec3 bed=texture2D(tH,((p-uExt.xy)/uExt.zw*(grid-1.)+.5)/grid).rgb;
    float dep=vW.y-(bed.r*8.-4.);
    if(dep<-.05) discard;
    vec2 f=normalize(uFlow+1e-4), q=vec2(dot(p,f),dot(p,vec2(-f.y,f.x)));   // 顺流坐标
    float t=uTime*length(uFlow);
    float n1=fbm(vec2(q.x*.45-t*.5,q.y*1.5)), n2=fbm(vec2(q.x*.9-t*.9,q.y*3.4)+4.);
    // 同一水深在岸边会透出河床，河心留给天空和岸景的倒影。
    float eddy=fbm(p*.32+vec2(n1,n2)*.48-f*t*.09);
    float bank=1.-smoothstep(.12,1.,bed.g+(eddy-.5)*.54);
    float depth=smoothstep(.05,1.7,dep+(n1-.5)*.5)*(1.-bank*.72);
    vec3 c=mix(uShal,uDeep,depth);
    c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.97,1.06,1.03),.28);
    c*=.78+n2*.14+eddy*.30;
    float sh=max(shadowAt(p,2.4),bed.b*.86);
    c*=1.-.13*bank;
    // 顺流的长波与岸边短碎的反光分开。远处的小亮点逐渐减弱。
    vec2 path=p+vec2(n1,n2)*.24;
    float line=ripple(path-f*t*.72,vec2(.46,1.38),0.)+ripple(path-f*t+3.7,vec2(.73,2.1),5.)*.48;
    float glint=1.-smoothstep(.04,.14,length(fwidth(p)));
    float veil=smoothstep(.56,.85,eddy+n2*.14);
    c+=line*(.15+veil*.095)*(1.-sh*.75)*vec3(.86,1.,.96)*mix(1.,.61,uWash);
    c+=vec3(.065,.075,.067)*veil;
    float foam=1.-smoothstep(.018,.28,dep-.09*sin(uTime*1.25+n1*9.));
    c=mix(c,vec3(.86,.95,.91),foam*(.14+.32*n2));
    float spark=smoothstep(.83,.96,noise(p*vec2(3.4,8.)+vec2(uTime*.46,-uTime*.32)))*smoothstep(.51,.77,n1);
    c+=spark*.24*glint*(1.-sh)*uSun*mix(1.,.42,uWash);
    c=mix(c,vec3(.8,.88,.94)*(.86+n1*.25),uIce*smoothstep(.2,.6,n1+.25));
    vec3 lamp=lampAt(p+vec2(sin(p.y*6.+uTime*3.)*.25,-1.2));
    c=lit(c,max(sh*.8,cloudAt(p)*.55),vec3(0.))+lamp*.48;
    c=mix(c,c*vec3(.61,.79,.85),bed.b*.74);
    // 水色由青碧收成淡墨，保留深浅、桥影、倒影及零星白浪。
    c=inkTone(c,.78);
    c=mix(c,c*mix(vec3(1.025,1.018,1.015),vec3(.89,.96,1.01),depth),uWash*.7);
    gl_FragColor=vec4(fogged(c,vW),mix(.68,.85,smoothstep(0.,1.2,dep))+uIce*.12);
  }` });
  const g = new THREE.PlaneGeometry(ter.W, ter.D).rotateX(-Math.PI / 2).translate(ter.x0 + ter.W / 2, w.y, ter.z0 + ter.D / 2);
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 3; mesh.frustumCulled = false;
  return { mesh, dispose(keep) { g.dispose(); if (!keep) m.dispose(); ht.dispose(); } };
}

// 桥与石阶等可走的立体构件。deck: {axis:'x'|'z', c:[x,z], len, wid, rise, base, wood}
/** 两头的高度取自各自岸上的地面（maps.js 的 finish 填进 ends），桥面才和两岸齐平 */
export const deckTop = (k, t) => k.ends[0] + (k.ends[1] - k.ends[0]) * (t + 1) / 2 + k.rise * (1 - t * t);
export const deckHeight = (k, x, z) => {
  const a = k.axis === 'x' ? x - k.c[0] : z - k.c[1], b = k.axis === 'x' ? z - k.c[1] : x - k.c[0];
  if (Math.abs(a) > k.len / 2 || Math.abs(b) > k.wid / 2) return null;
  const t = a / (k.len / 2); return deckTop(k, t);
};
export function buildDeck(k, waterY, ground) {
  const P = [], N = [], U = [], K = [], I = [], seg = 28, L = k.len / 2, B = k.wid / 2;
  const top = t => deckTop(k, t) + .03, land = (t, o) => k.axis === 'x' ? ground(k.c[0] + t * L, k.c[1] + o) : ground(k.c[0] + o, k.c[1] + t * L);
  const deep = Math.max(waterY - 1, -4);
  const put = (a, y, b, n, uv, kind) => { P.push(...(k.axis === 'x' ? [k.c[0] + a, y, k.c[1] + b] : [k.c[0] + b, y, k.c[1] + a])); N.push(...n); U.push(...uv); K.push(kind); return P.length / 3 - 1; };
  const strip = (f, n, kind) => { let pa, pb; for (let i = 0; i <= seg; i++) { const t = i / seg * 2 - 1, [A0, B0, ua, ub] = f(t); const a = put(...A0, n, ua, kind), b = put(...B0, n, ub, kind); if (i) I.push(pa, a, pb, pb, a, b); pa = a; pb = b; } };
  strip(t => [[t * L, top(t), -B], [t * L, top(t), B], [t * L * .22, 0], [t * L * .22, k.wid * .22]], [0, 1, 0], 0);
  const box = (a0, a1, b0, b1, y0, y1) => { // 立在水里的桥桩、桥台
    const v = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
    for (let e = 0; e < 4; e++) { const [p, q] = [v[e], v[(e + 1) % 4]], w = Math.hypot(p[0] - q[0], p[1] - q[1]) * .25, r = [put(p[0], y1, p[1], [0, 0, 1], [0, y1 * .25], 3), put(q[0], y1, q[1], [0, 0, 1], [w, y1 * .25], 3), put(p[0], y0, p[1], [0, 0, 1], [0, y0 * .25], 3), put(q[0], y0, q[1], [0, 0, 1], [w, y0 * .25], 3)]; I.push(r[0], r[1], r[2], r[1], r[3], r[2]); }
  };
  const edge = d => { let t = d; while (t * d > 0 && [-B, 0, B].every(o => land(t, o) > top(t) - .9)) t -= d * .02; return t; };
  for (const d of [-1, 1]) { const t = edge(d) * L; box(Math.min(t, t - d * .7), Math.max(t, t - d * .7), -B - .12, B + .12, deep, top(t / L - d * .35 / L) - .3); }
  const hp = k.wood ? .72 : .78, th = .24;
  for (const s of [-1, 1]) {
    const o = s * B, inn = s * (B - th);
    strip(t => [[t * L, top(t) + hp, o], [t * L, top(t) + hp, inn], [t * L * .25, 0], [t * L * .25, .1]], [0, 1, 0], 1);     // 栏顶
    strip(t => [[t * L, top(t) + hp, s > 0 ? o : inn], [t * L, top(t), s > 0 ? o : inn], [t * L * .25, .35], [t * L * .25, 0]], [0, 0, 1], 2);
    // 两岸在这一侧的边线。岸上的侧墙一直落进土里，水上的石桥起拱、木桥只有一道梁
    let ta = -1, tb = 1; while (ta < 0 && land(ta, o) > top(ta) - .9) ta += .02; while (tb > 0 && land(tb, o) > top(tb) - .9) tb -= .02;
    strip(t => {
      const y = top(t), u = (t - ta) / (tb - ta) * 2 - 1, over = Math.abs(u) < 1;
      const lo = !over ? Math.min(land(t, o), y) - .4 : k.wood ? y - .35 : lerp_(deep, y - .55, Math.sqrt(1 - u * u));
      return [[t * L, y, o], [t * L, lo, o], [t * L * .25, y * .25], [t * L * .25, lo * .25]];
    }, [0, 0, 1], 3);
    if (k.wood) for (const f of [.33, .67]) { const t = lerp_(ta, tb, f), m = s * (B - .2); box(t * L - .16, t * L + .16, m - .16, m + .16, deep, top(t) - .3); }
    const posts = Math.max(3, Math.round(k.len / 2.1));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts * 2 - 1, y0 = top(t) - .1, y1 = top(t) + hp + .3, c = t * L * .985, r = .17, m = s * (B - th / 2);
      const v = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([p, q]) => [c + p, m + q]);
      const cap = v.map(([a, b]) => put(a, y1, b, [0, 1, 0], [a, b], 1)); I.push(cap[0], cap[2], cap[1], cap[0], cap[3], cap[2]);
      for (let e = 0; e < 4; e++) { const [a, b] = [v[e], v[(e + 1) % 4]], q = [put(a[0], y1, a[1], [0, 0, 1], [0, .5], 2), put(b[0], y1, b[1], [0, 0, 1], [.12, .5], 2), put(a[0], y0, a[1], [0, 0, 1], [0, 0], 2), put(b[0], y0, b[1], [0, 0, 1], [.12, 0], 2)]; I.push(q[0], q[1], q[2], q[1], q[3], q[2]); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I);
  const m = stoneMat(k.wood);
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; return { mesh, dispose(keep) { g.dispose(); if (!keep) m.dispose(); } };
}
const lerp_ = (a, b, t) => a + (b - a) * t;

// 石阶：从 z1（低处）向北走到 z0（高处）
export const stairHeight = (k, x, z) => Math.abs(x - k.x) > k.wid / 2 || z < k.z0 || z > k.z1 ? null : k.y0 + (k.y1 - k.y0) * (z - k.z0) / (k.z1 - k.z0);
export function buildStairs(k) {
  const P = [], N = [], U = [], K = [], I = [], n = Math.max(4, Math.round((k.y0 - k.y1) / .17)), B = k.wid / 2;
  const face = (a, b, c, d, nn, ua, ub, kind) => { const s = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { N.push(...nn); K.push(kind); } U.push(ua[0], ub[1], ub[0], ub[1], ua[0], ua[1], ub[0], ua[1]); I.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); };
  for (let i = 0; i < n; i++) {
    const zt = k.z0 + (k.z1 - k.z0) * i / n, zb = k.z0 + (k.z1 - k.z0) * (i + 1) / n, y = k.y0 - (k.y0 - k.y1) * i / n + .02, yb = y - (k.y0 - k.y1) / n;
    face([k.x - B, y, zt], [k.x + B, y, zt], [k.x - B, y, zb], [k.x + B, y, zb], [0, 1, 0], [i * .37, 0], [i * .37 + k.wid * .22, .13], 0);
    face([k.x - B, y, zb], [k.x + B, y, zb], [k.x - B, yb, zb], [k.x + B, yb, zb], [0, 0, 1], [i * .29, 0], [i * .29 + k.wid * .22, .05], 2);
  }
  for (const s of [-1, 1]) { // 两侧垂带石
    const x0 = k.x + s * B - .2, x1 = k.x + s * B + .2, a = k.y0 + .42, b = k.y1 + .32;
    face([x0, a, k.z0], [x1, a, k.z0], [x0, b, k.z1 + .15], [x1, b, k.z1 + .15], [0, 1, 0], [0, 0], [.1, .8], 1);
    face([x0, b, k.z1 + .15], [x1, b, k.z1 + .15], [x0, k.y1 - .1, k.z1 + .15], [x1, k.y1 - .1, k.z1 + .15], [0, 0, 1], [0, 0], [.1, .1], 2);
    const xs = s > 0 ? x1 : x0; face([xs, a, k.z0], [xs, b, k.z1 + .15], [xs, k.y1 - .3, k.z0], [xs, k.y1 - .3, k.z1 + .15], [s, 0, 0], [0, 0], [.8, .3], 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I);
  const m = stoneMat(false); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; return { mesh, dispose(keep) { g.dispose(); if (!keep) m.dispose(); } };
}

function stoneMat(wood) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...G, tTop: { value: A.tex[wood ? 'planks' : 'brick'] }, tSide: { value: A.tex[wood ? 'planks' : 'brick'] }, uWood: { value: wood ? 1 : 0 } },
    vertexShader: 'attribute float kind; varying vec3 vW; varying vec2 vUv; varying float vK; void main(){ vW=position; vUv=uv; vK=kind; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: LIGHT_GLSL + `varying vec3 vW; varying vec2 vUv; varying float vK; uniform sampler2D tTop,tSide; uniform float uWood,uSnow;
    void main(){ vec3 c=vK<.5?texture2D(tTop,vUv).rgb:texture2D(tSide,vUv).rgb; vec3 st=mix(vec3(.88,.92,1.02),vec3(1.),uWood);
      if(vK>.5&&uWood<.5) c=mix(c,vec3(.72,.7,.64),.55);
      c*=st*(vK<.5?1.:vK<1.5?1.1:vK<2.5?.78:.6);
      if(vK>2.5) c=mix(c,vec3(.33,.38,.24),smoothstep(.5,.75,fbm(vW.xy*1.2+vW.zz))*.5);
      if(vK<1.5) c=mix(c,vec3(.9,.93,.97),uSnow*smoothstep(.4,.6,fbm(vW.xz))*.85);
      c*=.9+.2*fbm(vW.xz*.9);
      if(vK<.5) c*=1.-contactAt(vW.xz)*vec3(.74,.71,.64);
      c=lit(c,max(shadowAt(vW.xz,2.)*.9,cloudAt(vW.xz)),lampAt(vW.xz)); c=inkTone(c,.24); gl_FragColor=vec4(fogged(c,vW),1.); }` });
}
