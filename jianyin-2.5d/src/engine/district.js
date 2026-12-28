import * as THREE from 'three';
import { A } from './assets.js';
import { G, LIGHT_GLSL, STRETCH, MAX_LIGHTS, POINT_GLSL, VIEW_W, VIEW_N, VIEW_S, rng } from './common.js';
import { SetMesh } from './setMesh.js';
import { SIGHT } from '../data/visibility.js';
import { WEST } from '../data/market.js';

const sites = { west: WEST };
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

export function buildSet(def, props, sizes) {
  const b = new SetMesh(def.paints, { ...sizes, teaFlag: SIGN, slabs: [1254,1254] });
  const bounds = [];
  for (const p of props) {
    const first = b.positions.length;
    b.origin(p.x, p.y || 0, p.z);
    def.models[p.k](b);
    const box = new THREE.Box3(), point = new THREE.Vector3();
    for (let i=first;i<b.positions.length;i+=3) box.expandByPoint(point.fromArray(b.positions,i));
    bounds.push(box);
  }
  def.street(b);
  return { geometry: b.build(), textures: b.textures, lamps: b.lamps, bounds };
}

const vertexShader = /* glsl */`
varying vec2 vUv, vEdge;
varying vec3 vWorld, vPaint;
attribute vec3 aPaint;
attribute vec2 aEdge;
void main(){
  vWorld=position;
  vPaint=aPaint;
  vEdge=aEdge;
  vUv=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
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
      uniform vec2 uShadowDir;
      varying float ink, height;
      void main(){
        vec2 floorPos=position.xz+uShadowDir*position.y*.38;
        height=clamp(position.y/8.,0.,1.);
        ink=aPaint.z<.5?0.:mix(.89,.62,smoothstep(.42,3.,position.y));
        gl_Position=projectionMatrix*viewMatrix*vec4(floorPos.x,0.,floorPos.y,1.);
      }`,
    fragmentShader: 'varying float ink, height; void main(){gl_FragColor=vec4(ink,0.,ink,height);}',
  }));
}

function material(keys) {
  const uniforms = {
    ...G, uPeople: { value: Array.from({length:SIGHT.windows}, () => new THREE.Vector4()) },
    uCount: { value: 0 },
  };
  const names = keys.map((key, i) => {
    const name = 'paint' + i;
    uniforms[name] = { value: key === 'teaFlag' ? sign() : A.tex[key] };
    return name;
  });
  const samples = names.map((s,i) =>
    (i+1 === names.length ? '' : 'if(vPaint.x<' + (i+.5) + ') ') +
    'return textureGrad('+s+',vUv,dx,dy).rgb;').join('\n');
  const fragmentShader = LIGHT_GLSL + POINT_GLSL + /* glsl */`
    varying vec2 vUv, vEdge;
    varying vec3 vWorld, vPaint;
    uniform sampler2D ${names.join(',')};
    uniform vec4 uPeople[${SIGHT.windows}];
    uniform int uCount;
    uniform vec2 uShadowDir;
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
          vec2 uv=viewUv(p+uShadowDir*.38*vWorld.y);
          float top=texture2D(uShadowTex,uv).a*8.;
          sh=max(sh,.64*smoothstep(.07,.39,top-vWorld.y));
        }
        c*=1.-contactAt(p)*mix(.794,0.,smoothstep(0.,.34,vWorld.y));
      }
      float line=1.-smoothstep(.0,1.12,stroke);
      c*=mix(.94+.23*edge,.53+.15*edge,line);
      c+=vec3(.062,.047,.026)*smoothstep(.22,1.,stroke)*(1.-smoothstep(1.,2.4,stroke))*max(0.,edge);
      vec3 lamp=lampAt(p)*clamp(1.-vWorld.y*.36,.14,1.)+pointLight(vWorld,normal);
      if(vPaint.z>2.5) lamp*=.28;
      c=lit(c,sh,lamp);
      if(vPaint.z>2.5){
        float flicker=1.+.036*sin(5.*uTime+vWorld.x);
        c+=vec3(1.,.43,.11)*(.42+.14*normal.z)*flicker;
      }
      gl_FragColor=vec4(fogged(c,vWorld),1.-k*.93);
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
  constructor(def, props) {
    this.def = def;
    const { geometry, textures, lamps, bounds } = buildSet(def, props, A.meta.world);
    this.bounds = bounds;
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
    this.air = motes(def);
    this.lamps = lamps;
  }
  attach(view, rows) {
    this.rows = rows;
    view.scene.add(this.main, this.air, this.depth, this.veil);
    view.shadowScene.add(this.shadow);
    this.enable(view.scenery);
  }
  detach() {
    this.rows = null;
    this.main.removeFromParent();
    this.depth.removeFromParent();
    this.veil.removeFromParent();
    this.shadow.removeFromParent();
    this.air.removeFromParent();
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
  update(v, time, warm) {
    const [x0,z0,x1,z1] = this.def.bounds;
    const { x, z } = v.focus;
    const visible = warm || (this.enabled && x>x0-VIEW_W/2 && x<x1+VIEW_W/2 && z>z0-VIEW_S && z<z1+VIEW_N);
    this.shadow.visible = this.main.visible = visible;
    this.air.visible = warm || (visible && v.atmosphere && v.quality>0);
    this.depth.visible = this.veil.visible = false;
    if (!visible) return;
    this.depth.frustumCulled = this.veil.frustumCulled = this.shadow.frustumCulled = this.main.frustumCulled = !warm;
    this.air.material.uniforms.uHeight.value = v.rtMain.height;
    const u = this.main.material.uniforms;
    let n = 0;
    for (const p of v.watch) {
      if (p.x<x0-2 || p.x>x1+2 || p.z>z1 || p.z<z0-6) continue;
      const eye = v.cam.position, scale = p.scale || 1;
      const px = p.x+(p.jx||0), py = (p.gy||0)+(p.air||0);
      let covered = false;
      for (const { min, max } of this.bounds) {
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
    for (const l of this.lamps) {
      const k = l.strength * (.96+.04*Math.sin(time*5+l.x));
      v.lamp(l.x,l.z,l.r,l.color,k*.596);
      if (G.uPointCount.value >= MAX_LIGHTS) continue;
      const i = G.uPointCount.value++;
      G.uPoints.value[i].set(l.x,l.y,l.z,l.r);
      G.uFlames.value[i].set(...l.color).multiplyScalar(k);
    }
  }
}

// 按摆放标记接管，未做立体模型的同名道具仍用原画。切图只保留静态几何，不保留上一张图的批次。
export function attachSets(view, rows) {
  for (const [key, def] of Object.entries(sites)) {
    const group = rows.filter(({p}) => p.site===key && def.models[p.k]);
    if (!group.length) continue;
    const section = view.setCache[key] ||= new Section(def, group.map(({p})=>p));
    section.attach(view, group);
    view.sections.push(section);
  }
}
