import * as THREE from 'three';
import { A } from './assets.js';
import { G, LIGHT_GLSL, STRETCH, MAX_LIGHTS, POINT_GLSL, rng } from './common.js';
import { SetMesh } from './setMesh.js';
import { SIGHT } from '../data/visibility.js';
import { SITES, SET_BUDGET } from '../data/districts.js';

export const SIGN = [192,288];

// 原画没有正面的招子，用游戏自带的题字画在布面。只在读条时生成一次。
function sign() {
  const c = document.createElement('canvas');
  [c.width,c.height] = SIGN;
  const g = c.getContext('2d'), roll = rng(413);
  g.fillStyle = '#2d4659';
  g.fillRect(0,0,192,288);
  g.fillStyle = '#91391d';
  g.fillRect(0,242,192,46);
  g.fillRect(0,0,192,24);
  g.strokeStyle = '#ecc886';
  g.lineWidth = 3;
  g.strokeRect(9,9,174,268);
  g.strokeRect(17,17,158,252);
  g.fillStyle = '#ffe9b6';
  g.font = '148px Brush';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('茶',96,140);
  for (let i=0; i<18; i++) {
    g.fillStyle = i%2 ? '#eed09d' : '#9c4927';
    g.fillRect(6+i*10,275,6,13);
  }
  for (let i=0; i<1800; i++) {
    g.fillStyle = i%2 ? '#f6e4c811' : '#26160611';
    g.fillRect(roll()*192,roll()*288,roll()*18,1);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.anisotropy = 4;
  return texture;
}

export function buildSet(def, props, sizes, ground) {
  const b = new SetMesh(def.paints, { ...sizes, teaFlag: SIGN, slabs: [1254,1254] });
  const bounds = [], sight = [], point = new THREE.Vector3();
  let first = 0;
  for (const p of props) {
    const box = new THREE.Box3();
    // 曲栏和成对的扶手共用一次绘制，分别判断视线，避免在通路中间也画透明层。
    const split = () => {
      if (first===b.positions.length) return;
      const part = new THREE.Box3();
      for (;first<b.positions.length;first+=3) part.expandByPoint(point.fromArray(b.positions,first));
      box.union(part);
      sight.push(part);
    };
    b.origin(p.x, p.y ?? 0, p.z, p.f || 1);
    // 坡地的几根立柱分别贴地。局部坐标随原画翻转，采高函数只在建模时存在。
    const floor = (x,z)=>ground ? ground(b.x+x*b.face,b.z+z)-b.y : 0;
    def.models[p.k](b, p, floor, split);
    split();
    bounds.push(box);
  }
  def.street?.(b);
  return { geometry: b.build(), textures: b.textures, lamps: b.lamps, bounds, sight };
}

const vertexShader = /* glsl */`
varying vec2 vUv, vEdge;
varying vec3 vWorld, vPaint;
attribute vec3 aPaint;
attribute vec2 aEdge;
attribute float aGround;
varying float vHeight;
#ifdef WATER_IMAGE
  uniform float uWater, uTime;
#endif
void main(){
  vWorld=position;
  vHeight=position.y-aGround;
  #ifdef WATER_IMAGE
    vWorld.y=2.*uWater-position.y;
    vWorld.x+=sin(vWorld.y*5.+uTime*2.2)*.07;
  #endif
  vPaint=aPaint;
  vEdge=aEdge;
  vUv=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;

// 地面和人物沿用同一张实时影图。实物按自身高度投影，地砖不重复投影。
function shadowMesh(geo) {
  return new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { uShadowDir: G.uShadowDir },
    depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, forceSinglePass: true,
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */`
      attribute vec3 aPaint;
      attribute float aGround;
      uniform vec2 uShadowDir;
      varying float ink, height;
      void main(){
        float h=position.y-aGround;
        vec2 floorPos=position.xz+uShadowDir*h*.38;
        height=clamp(h/8.,0.,1.);
        ink=aPaint.z<.5?0.:mix(.89,.62,smoothstep(.42,3.,h));
        gl_Position=projectionMatrix*viewMatrix*vec4(floorPos.x,0.,floorPos.y,1.);
      }`,
    fragmentShader: 'varying float ink, height; void main(){gl_FragColor=vec4(ink,0.,ink,height);}',
  }));
}

// 开场只预热三档着色器。小段借用本段末张原画填空位，不上传额外贴图。
const slots = count => Math.ceil(count/4)*4;
function material(keys) {
  const uniforms = {
    ...G, uPeople: { value: Array.from({length:SIGHT.windows}, () => new THREE.Vector4()) },
    uCount: { value: 0 },
  };
  const names = Array.from({length:slots(keys.length)},(_,i)=>{
    const key = keys[Math.min(i,keys.length-1)];
    const name = 'paint' + i;
    uniforms[name] = { value: key === 'teaFlag' ? (A.tex.teaFlag ??= sign()) : A.tex[key] };
    return name;
  });
  const samples = names.map((s,i) =>
    (i+1 === names.length ? '' : 'if(vPaint.x<' + (i+.5) + ') ') +
    'return textureGrad('+s+',vUv,dx,dy).rgb;').join('\n');
  const fragmentShader = LIGHT_GLSL + POINT_GLSL + /* glsl */`
    varying vec2 vUv, vEdge;
    varying vec3 vWorld, vPaint;
    varying float vHeight;
    uniform sampler2D ${names.join(',')};
    uniform vec4 uPeople[${SIGHT.windows}];
    uniform int uCount;
    #ifdef WATER_IMAGE
      uniform float uWater;
    #endif
    uniform vec2 uShadowDir;
    uniform float uSnow;
    vec3 painted(){
      vec2 dx=dFdx(vUv), dy=dFdy(vUv);
      ${samples}
    }
    // 只给挡住头肩的部分让位。同一条视线穿过几层布和柱子也只淡开一次。
    float reveal(vec3 w){
      vec3 eye=(viewMatrix*vec4(w,1.)).xyz;
      vec2 ray=eye.xy/-eye.z;
      float k=0.;
      for(int i=0;i<uCount;i++){
        vec4 p=uPeople[i];
        if(w.z<=p.z) continue;
        vec2 q=(ray-p.xy)*p.w;
        q.y*=${STRETCH.toFixed(5)};
        float dy=q.y-clamp(q.y,.72,1.6);
        float d=length(vec2(q.x,dy*(dy>0.?1.26:1.16)));
        k=max(k,1.-smoothstep(.34,.87,d));
      }
      return k;
    }
    void main(){
      #ifdef WATER_IMAGE
        if(vWorld.y>uWater) discard;
        vec3 image=lit(painted()*vPaint.y,.25,vec3(0.));
        if(vPaint.z>2.5) image+=vec3(.35,.15,.04);
        gl_FragColor=vec4(fogged(inkTone(image,.32),vWorld),1.);
        return;
      #endif
      vec3 normal=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
      vec2 border=min(vEdge,1.-vEdge)/max(fwidth(vEdge),vec2(.0001));
      float stroke=min(border.x,border.y);
      vec3 c=painted()*vPaint.y;
      float k=uCount>0 && vPaint.z>.5?reveal(vWorld):0.;
      #ifdef WINDOW
        if(k<=0.) discard;
      #else
        if(k>0.) discard;
      #endif
      #ifdef DEPTH_ONLY
        gl_FragColor=vec4(0.); return;
      #endif
      vec2 p=vWorld.xz;
      vec3 sun=normalize(vec3(-uShadowDir.x,1.56,-uShadowDir.y));
      float edge=dot(normal,sun);
      float sh=cloudAt(p);
      if(vPaint.z<1.5){
        if(vPaint.z<.5) sh=max(sh,shadowAt(p,1.6));
        else {
          vec2 uv=viewUv(p+uShadowDir*.38*vHeight);
          float top=texture2D(uShadowTex,uv).a*8.;
          sh=max(sh,.64*smoothstep(.07,.39,top-vHeight));
        }
        c*=1.-contactAt(p)*mix(.794,0.,smoothstep(0.,.34,vHeight));
      }
      // 雪压在向上的檐面和栏顶。用地形同一张云纹，避免转镜时雪斑跟着移动。
      if(uSnow>.5 && vPaint.z>1.1 && vPaint.z<2.5){
        float cover=smoothstep(.32,.82,normal.y)*smoothstep(.21,.65,fbm(p*1.61));
        c=mix(c,vec3(.8,.845,.916),cover*.873);
      }
      float line=1.-smoothstep(.0,1.12,stroke);
      c*=mix(.94+.23*edge,.53+.15*edge,line);
      c+=vec3(.062,.047,.026)*smoothstep(.22,1.,stroke)*(1.-smoothstep(1.,2.4,stroke))*max(0.,edge);
      vec3 lamp=lampAt(p)*clamp(1.-vHeight*.36,.14,1.)+pointLight(vWorld,normal);
      if(vPaint.z>2.5) lamp*=.28;
      c=lit(c,sh,lamp);
      if(uSnow>.5 && vPaint.z<2.5){
        float l=dot(c,vec3(.299,.587,.114)), excess=max(0.,l-.71);
        if(l>.71) c*=(.71+.201*excess/(excess+.201))/l;
      }
      if(vPaint.z>2.5){
        float flicker=1.+.036*sin(5.*uTime+vWorld.x);
        c+=vec3(1.,.43,.11)*(.42+.14*normal.z)*flicker;
      }
      gl_FragColor=vec4(fogged(inkTone(c,.26),vWorld),1.-k*.93);
    }`;
  return new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, vertexShader, fragmentShader });
}

function motes({ bounds, steam }) {
  const geo = new THREE.BufferGeometry(), seed = rng(73);
  const data = new Float32Array(92 * 3);
  for (let i=0;i<data.length;i++) data[i] = seed();
  geo.setAttribute('position',new THREE.BufferAttribute(data,3));
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: {
      uTime: G.uTime, uSteam: { value: new THREE.Vector3(...steam) },
      uBounds: { value: new THREE.Vector4(...bounds) }, uHeight: { value: 1 },
    },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      uniform float uTime, uHeight;
      uniform vec3 uSteam;
      uniform vec4 uBounds;
      varying vec4 vTint;
      varying float vKind;
      void main(){
        float seed=position.x*6.283;
        float t=uTime+seed;
        float size=.052;
        vec2 p=mix(uBounds.xy,uBounds.zw,position.yz);
        vec3 w=vec3(p.x+.68*sin(t*.56),1.5+1.18*sin(t*.35+seed),p.y+.32*sin(t));
        vTint=vec4(1.,.91,.64,.44*(.5+.5*sin(t*2.)));
        vKind=0.;
        if(gl_VertexID<12){
          float life=fract(uTime*.68+position.z);
          w=uSteam+vec3(life*(.16+.12*cos(seed+life*6.)),life*.87,position.y*.08);
          vTint=vec4(1.,.964,.87,.21*sin(life*3.14159));
          size=.16+.38*life;
          vKind=1.;
        }else if(gl_VertexID<24){
          float life=fract(uTime*.135+position.x);
          w.y=3.72*(1.-life);
          w.x+=life*.65;
          size=.114;
          vTint=vec4(.91,.572,.184,.77*smoothstep(.0,.19,life)*(1.-smoothstep(.86,1.,life)));
          vKind=2.+sin(t*2.2);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
        gl_PointSize=max(1.,size*uHeight*projectionMatrix[1][1]*.5/gl_Position.w);
      }`,
    fragmentShader: /* glsl */`
      varying vec4 vTint;
      varying float vKind;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float k=1.-smoothstep(.0,1.,length(p));
        if(vKind>1.){
          p.y=(p.y+p.x*(vKind-2.))*2.6;
          k=1.-smoothstep(.6,1.,length(p));
        }
        gl_FragColor=vec4(vTint.rgb,vTint.a*k);
      }`,
  }));
  points.frustumCulled = false;
  points.renderOrder = 6;
  return points;
}

class Section {
  constructor(def, props, ground) {
    this.def = def;
    const { geometry, textures, lamps, bounds, sight } = buildSet(def, props, A.meta.world, ground);
    this.slotCount = slots(textures.length);
    this.bounds = bounds;
    this.sight = sight;
    this.main = new THREE.Mesh(geometry, material(textures));
    this.main.renderOrder = 3;
    // 先找窗口里最近的那面再混色，背面的货架不会一层层把人物染黑。
    const { uniforms, vertexShader, fragmentShader } = this.main.material;
    const mask = depth => {
      const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, transparent: true, side: THREE.DoubleSide, forceSinglePass: true,
        defines: depth ? { WINDOW: 1, DEPTH_ONLY: 1 } : { WINDOW: 1 },
        colorWrite: !depth, depthWrite: depth, depthFunc: depth ? THREE.LessEqualDepth : THREE.EqualDepth,
      }));
      m.renderOrder = depth ? 3.26 : 3.27;
      return m;
    };
    this.depth = mask(true);
    this.veil = mask(false);
    this.shadow = shadowMesh(geometry);
    this.air = def.steam ? motes(def) : null;
    this.lamps = lamps;
    this.meshes = [this.main,this.depth,this.veil];
    this.box = geometry.boundingBox;
    // 屋顶在画外，投影仍可能落进镜头。按本段高度和日照方向留出地面范围。
    const reach = (this.box.max.y-this.box.min.y)*.38;
    const dir = G.uShadowDir.value;
    this.shadeBox = this.box.clone().expandByScalar(.5);
    this.shadeBox.union(this.shadeBox.clone().translate(new THREE.Vector3(reach*dir.x,-1.5,reach*dir.y)));
    if (def.reflect) {
      this.mirror = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, defines: { WATER_IMAGE: 1 }, side: THREE.DoubleSide,
      }));
      this.mirror.renderOrder = 1;
      this.imageBox = this.box.clone();
      this.imageBox.min.y = 2*G.uWater.value-this.box.max.y;
      this.imageBox.max.y = 2*G.uWater.value-this.box.min.y;
      this.imageBox.expandByScalar(.08);
      this.meshes.push(this.mirror);
    }
    if (this.air) this.meshes.push(this.air);
    for (const m of this.meshes) m.frustumCulled = false;
    this.shadow.frustumCulled = false;
    this.last = 0;
    this.resident = false;
  }
  attach(view, rows) {
    this.rows = rows;
    view.scene.add(...this.meshes);
    view.shadowScene.add(this.shadow);
    this.enable(view.scenery);
  }
  release() {
    if (!this.resident) return;
    this.resident = false;
    // 四种绘制共用几何。只退回显存，折返时由 Three 重新上传同一份顶点。
    this.main.geometry.dispose();
    this.air?.geometry.dispose();
  }
  detach() {
    this.rows = null;
    for (const m of this.meshes) m.removeFromParent();
    this.shadow.removeFromParent();
    this.release();
  }
  dispose(programs) {
    for (const m of this.meshes) if (!programs?.has(m.material)) m.material.dispose();
    if (!programs?.has(this.shadow.material)) this.shadow.material.dispose();
  }
  enable(on) {
    this.enabled = on;
    for (const { o } of this.rows) {
      const { b, i } = o;
      o.replaced = on;
      o.a = 1;
      b.veiled.setX(i, Number(on));
      b.a.aFx.setW(i, on ? 0 : 1);
      b.veiled.needsUpdate = b.a.aFx.needsUpdate = true;
    }
  }
  update(v, warm) {
    const visible = warm || (this.enabled && frustum.intersectsBox(this.box));
    this.main.visible = visible;
    this.shadow.visible = warm || (this.enabled && frustum.intersectsBox(this.shadeBox));
    if (this.mirror) this.mirror.visible = warm || (this.enabled && frustum.intersectsBox(this.imageBox));
    if (this.air) {
      this.air.visible = warm || (visible && v.atmosphere && v.quality>0);
      this.air.material.uniforms.uHeight.value = v.rtMain.height;
    }
    if (visible || this.shadow.visible || this.mirror?.visible) {
      this.resident = true;
      if (!warm) this.last = v.setFrame;
    } else if (this.resident) {
      if (this.enabled) cold.push(this);
      else this.release();
    }
    this.depth.visible = this.veil.visible = false;
    const u = this.main.material.uniforms;
    u.uCount.value = 0;
    if (!visible) return;
    let n = 0;
    for (const p of v.watch) {
      // 高殿和错层岗楼可挡住更远的敌人，按实际视线和构件高度判断。
      if (p.z>=this.box.max.z || p.z>=v.cam.position.z) continue;
      const eye = v.cam.position, scale = p.scale || 1;
      const px = p.x+(p.jx||0), py = (p.gy||0)+(p.air||0);
      let covered = false;
      for (const { min, max } of this.sight) {
        if (p.z >= max.z) continue;
        const rate = (max.z-p.z)/(eye.z-p.z);
        const side = px+(eye.x-px)*rate;
        if (Math.max(px,side) < min.x-scale || Math.min(px,side) > max.x+scale) continue;
        const h = py+(eye.y-py)*Math.max(0,(min.z-p.z)/(eye.z-p.z));
        if (h<max.y) { covered = true; break; }
      }
      if (covered) {
        // 在镜头前按脚下距离开窗，柱子从前景经过时不会把窗口拉向屏幕外。
        const a = u.uPeople.value[n++].set(px, p.gy || 0, p.z, 1).applyMatrix4(v.cam.matrixWorldInverse);
        const d = -a.z;
        a.set(a.x / d, (a.y + (p.air || 0)) / d, p.z, d / scale);
      }
      if (n === SIGHT.windows) break;
    }
    u.uCount.value = n;
    this.depth.visible = this.veil.visible = warm || n>0;
  }
}

const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4(), sphere = new THREE.Sphere();
const cold = [], candidates = [];
const recent = (a,b) => b.last-a.last || a.distance-b.distance;
const nearest = (a,b) => a.distance-b.distance || a.x-b.x || a.z-b.z;

// 不让远处的街段按加载顺序占满灯位。地面漫反射和人物受光用同一组火光。
export function updateSets(v, time, warm = false) {
  G.uPointCount.value = 0;
  if (!v.sections.length) return;
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(v.cam.projectionMatrix,v.cam.matrixWorldInverse));
  const { x,z } = v.watch[0] || v.focus;
  v.setFrame++;
  for (const s of v.sections) {
    s.distance = s.box.distanceToPoint(v.focus);
    s.update(v,warm);
    if (!s.enabled || warm) continue;
    for (const l of s.lamps) {
      sphere.center.set(l.x,l.y,l.z);
      sphere.radius = l.r;
      if (!frustum.intersectsSphere(sphere)) continue;
      l.distance = (x-l.x)**2+(z-l.z)**2;
      candidates.push(l);
    }
  }
  if (cold.length>SET_BUDGET.outside) {
    cold.sort(recent);
    for (let i=SET_BUDGET.outside;i<cold.length;i++) cold[i].release();
  }
  const count = Math.min(SET_BUDGET.lights[v.quality],MAX_LIGHTS,candidates.length);
  candidates.sort(nearest);
  for (let i=0;i<count;i++) {
    const l = candidates[i], k = l.strength * (.96+.04*Math.sin(time*5+l.x));
    if (!l.groundLit) v.lamp(l.x,l.z,l.r,l.color,k*.596);
    G.uPoints.value[i].set(l.x,l.y,l.z,l.r);
    G.uFlames.value[i].set(...l.color).multiplyScalar(k);
  }
  G.uPointCount.value = count;
  cold.length = candidates.length = 0;
}

// Three.js 构造几何、材质和网格时从 Math.random 生成对象标识。
// 只在同步构造期间使用独立序列，挂入场景前恢复，缓存命中与否都不影响敌招和掉落。
const objectRandom = rng(10845);
function createSection(view, key, group) {
  const props = group.map(({p,o})=>({ ...p, y:p.y ?? o.y+.06 }));
  const def = SITES[key];
  // 桥栏等只读原地形，和立绘按区合批。不要往地图和碰撞表里添物件。
  if (def.terrain) props.push(...def.terrain(view.map));
  const saved = Math.random;
  try {
    Math.random = objectRandom;
    const section = new Section(def,props,(x,z)=>view.ground(x,z));
    // 同一盏石灯原图已经照亮地面。沿用原来的强度和半径，只补空间受光。
    for (const l of section.lamps) {
      const base = view.map.lamps.find(a=>a.x===l.x && a.z===l.z);
      if (base) {
        l.groundLit = true;
        l.r = base.r ?? l.r;
        l.strength = base.k ?? l.strength;
      }
    }
    return section;
  } finally {
    Math.random = saved;
  }
}

// 只在读图时建模，离图时只留最近看过的少量静态数据。
export function attachSets(view, rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = row.p.site;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(row);
  }
  for (const [key,def] of Object.entries(SITES)) {
    if (def.map===view.map.id && def.terrain && !groups.has(key)) groups.set(key,[]);
  }
  for (const [key,group] of groups) {
    const section = view.setCache.get(key) || createSection(view,key,group);
    section.key = key;
    view.setCache.delete(key);
    section.attach(view, group);
    view.sections.push(section);
  }
}

export function detachSets(view) {
  G.uPointCount.value = 0;
  // 与首图的立绘材质一样，每种程序只保留一份预热过的材质。不要保留网格或角色引用。
  if (view.keep && !view.setPrograms) {
    const held = new Set(), seen = new Set();
    for (const s of view.sections) {
      if (!seen.has(s.slotCount)) {
        held.add(s.main.material).add(s.veil.material).add(s.depth.material);
        seen.add(s.slotCount);
      }
      if (s.mirror && !seen.has(-s.slotCount)) {
        held.add(s.mirror.material);
        seen.add(-s.slotCount);
      }
    }
    if (view.sections.length) held.add(view.sections[0].shadow.material);
    view.setPrograms = held;
  }
  for (const s of view.sections) {
    s.detach();
    view.setCache.set(s.key,s);
  }
  view.sections.length = 0;
  const parked = [...view.setCache.values()].sort(recent);
  for (let i=SET_BUDGET.parked;i<parked.length;i++) {
    view.setCache.delete(parked[i].key);
    parked[i].dispose(view.setPrograms);
  }
}
