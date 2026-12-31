import { TRAIL } from '../data/hero-motion.js';
// 画面总管：顶视阴影/灯光图 → 场景（MSAA）→ 模糊与泛光 → 调色、景深、宣纸纹理
import { SCENERY, ARCH_POSTS, FLAG_SHIFT } from '../data/scenery.js';
import * as THREE from 'three';
import { G, bakeNoise, PITCH, FOV, CAM_DIST, VIEW_W, VIEW_N, VIEW_S, STRETCH, clamp, lerp, rng, pathDist } from './common.js';
import { A, upload, want } from './assets.js';
import { SpriteBatch, BOUNCE, prepareLayers } from './sprites.js';
import { buildTerrain, buildWater, buildDeck, deckHeight, buildStairs, stairHeight } from './terrain.js';
import { Fx } from './fx.js';
import { occlude } from './occlusion.js';
import { SCENERY_BOUNDS, REACH } from '../data/visibility.js';
import { QUALITY, DESKTOP, FOOT, CAMERA, cameraSize, LEAVES, TREE_SHADOW, FIGURE_LIGHT } from '../data/graphics.js';
import { DOWN, LENS, finish } from './optics.js';
import { attachSets, updateSets, detachSets } from './district.js';
import { sceneryVisibility } from './visibility.js';

THREE.ColorManagement.enabled = false;
const FS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const LATER = { add: () => -1 };
const LAMPS = 160, CONTACTS = 256;

// 场景件的默认高度（米）、摆动、投影长度
export const PROP = {
  ...SCENERY,
  pine: ['w0', 6.4, .5], ginkgo: ['w1', 6.2, 1], bamboo: ['w2', 6.4, 1.3], peach: ['w3', 5.2, 1], rock: ['w4', 3], bush: ['w5', 1.35, .5],
  willow: ['x0', 7, 1.2], maple: ['x1', 6.2, 1], bamboo2: ['x2', 7.2, 1.2], camphor: ['x3', 7.4, .7],
  tavern: ['b_tavern', 7.3], apothecary: ['b_apothecary', 5.4], escort: ['b_escort', 6.5], cottage: ['b_cottage', 5.2], fortgate: ['b_gate_fort', 6.35], winestreet: ['b_winestreet', 7.4], archway: ['b_archway', 7.45], manor: ['b_manor', 8.05], herbshop: ['b_herbshop', 7.1], clothshop: ['b_clothshop', 6.0], smithy: ['b_smithy', 5.4],
  boat: ['p_boat', 2.6], boat2: ['p_boat2', 2.7], dock: ['p_dock', 2.6], stall: ['p_stall', 2.4], signpost: ['p_signpost', 2.1], well: ['p_well', 2.9], baskets: ['p_baskets', 1.05], fence: ['p_fence', 1.5], table: ['p_table', 1.45], quay: ['p_quay', 1.1], rail: ['p_rail', 1], lion: ['p_lion', 2.1], jars: ['p_jars', 1.5], teastall: ['p_teastall', 3.4], umbrella: ['p_umbrella', 3.3], lanterns: ['p_lanterns', 3.6], stairs: ['p_stairs', 2.2], bank: ['p_bank', 1.7], rocks: ['p_rocks', 1.3], cart: ['p_cart', 1.7], herbcart: ['p_herbcart', 1.6], drying_rack: ['p_drying_rack', 1.85], wash_steps: ['p_wash_steps', 1.35], millstone: ['p_millstone', 1.55], shrine: ['p_shrine', 1.75], dummy: ['p_dummy', 1.85], hills: ['bg_hills', 17],
};

// 有几张画本身偏黄，压到和石板路同一个色温
const TONE = { p_quay: [.86, .9, 1.02, 0], p_rail: [.88, .92, 1.02, 0], p_stairs: [.9, .93, 1, 0] };
// 碰撞箱也按素材的实际宽高落位。
export function measureProps(map) {
  const by = {};
  for (const p of map.props) {
    const def = PROP[p.k]; if (!def) throw new Error('未知场景件 ' + p.k);
    const key = def[0], [pw, ph] = A.meta.world[key], h = (p.h || def[1]) * (p.s || 1), w = h * pw / ph * (p.sx || 1);
    p.w = w; p.H = h; (by[key] ||= []).push([p, def]);
  }
  return by;
}

export class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.autoClear = false; this.r.info.autoReset = false;
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 4, 90);
    this.scene = new THREE.Scene(); this.shadowScene = new THREE.Scene(); this.lightScene = new THREE.Scene();
    const hw = VIEW_W / 2; this.top = new THREE.OrthographicCamera(-hw, hw, VIEW_N, -VIEW_S, 1, 200); this.top.rotation.x = -Math.PI / 2;
    const half = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rtShadow = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: false });
    this.rtLight = new THREE.WebGLRenderTarget(256, 256, half);
    G.uNoise.value = bakeNoise(); G.uShadowTex.value = this.rtShadow.texture; G.uLightTex.value = this.rtLight.texture;
    this.options = DESKTOP;
    this.scenery = this.atmosphere = true;
    this.sections = [];
    this.setCache = new Map();
    this.setFrame = 0;
    this.watch = [];
    this.depth = new THREE.DepthTexture(8, 8, THREE.UnsignedIntType);
    this.rtMain = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4, depthTexture: this.depth });
    this.rtB = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(8, 8, half));
    this.scale = 1; this.quality = 2; this.auto = 1; this.kx = this.kz = 0;
    this.fx = new Fx(); this.scene.add(this.fx.mesh);
    this._lamps(); this._post();
    this.focus = new THREE.Vector3(); this.shake = 0; this.zoom = 1; this.static = []; this.dyn = {}; this.lamps = []; this.occl = [];
    this.resize();
  }
  _lamps() {
    const q = new THREE.PlaneGeometry(2, 2), g = this.lgeo = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position);
    this.lp = new THREE.InstancedBufferAttribute(new Float32Array(LAMPS * 3), 3).setUsage(THREE.DynamicDrawUsage); this.lc = new THREE.InstancedBufferAttribute(new Float32Array(LAMPS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('lp', this.lp); g.setAttribute('lc', this.lc);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 lp,lc; varying vec2 p; varying vec3 c; void main(){ p=position.xy; c=lc; gl_Position=projectionMatrix*viewMatrix*vec4(lp.x+position.x*lp.z,0.,lp.y+position.y*lp.z,1.); }',
      fragmentShader: 'varying vec2 p; varying vec3 c; void main(){ float r=length(p); if(r>1.) discard; float k=1.-r; gl_FragColor=vec4(c*k*k*(.5+k),1.); }' }));
    m.frustumCulled = false; this.lightScene.add(m); this.ln = 0;
    // 接触暗部：前半是本帧的人物，后半是静物墙根
    const cg = this.cgeo = new THREE.InstancedBufferGeometry(); cg.index = q.index; cg.setAttribute('position', q.attributes.position); this.ca = new THREE.InstancedBufferAttribute(new Float32Array(CONTACTS * 4), 4).setUsage(THREE.DynamicDrawUsage); this.cb = new THREE.InstancedBufferAttribute(new Float32Array(CONTACTS), 1).setUsage(THREE.DynamicDrawUsage); cg.setAttribute('ca', this.ca); cg.setAttribute('cb', this.cb);
    const cm = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 ca; attribute float cb; varying vec2 p; varying float k; void main(){ p=position.xy; k=cb; gl_Position=projectionMatrix*viewMatrix*vec4(ca.x+p.x*ca.z,0.,ca.y+p.y*ca.w,1.); }',
      fragmentShader: 'varying vec2 p; varying float k; void main(){ float r=length(p); if(r>1.) discard; float a=1.-r*r; gl_FragColor=vec4(0.,a*sqrt(a)*k,0.,0.); }' }));
    cm.frustumCulled = false; this.shadowScene.add(cm); this.cn = 0; this.feet = [];
  }
  lamp(x, z, rad, col, k = 1) { if (this.ln >= LAMPS) return; if (this.map?.snow) k *= .42; const i = this.ln++; this.lp.setXYZ(i, x, z, rad); this.lc.setXYZ(i, col[0] * k, col[1] * k, col[2] * k); }
  /** 贴地的接触暗部：x z 半宽 半深 浓度 */
  contact(x, z, rx, rz, k, boots = false) {
    if (this.cn >= CONTACTS || Math.abs(x - this.focus.x) > REACH.x || Math.abs(z - this.focus.z) > REACH.z) return;
    if (boots && this.scenery) for (const section of this.sections) {
      const [x0,z0,x1,z1] = section.def.bounds;
      if (x<x0 || x>x1 || z<z0 || z>z1) continue;
      // 鞋跟的暗部延到石板前缘，离地时仍按人物动作减弱。
      z += FOOT.offset;
      rx *= FOOT.width;
      rz *= FOOT.depth;
      break;
    }
    const i = this.cn++;
    this.ca.setXYZW(i, x, z, rx, rz);
    this.cb.setX(i, k);
  }
  _post() {
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.ps = new THREE.Scene(); this.ps.add(this.quad); this.pc = new THREE.Camera();
    const S = (f, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: f, depthTest: false, depthWrite: false });
    const t = () => ({ value: null });
    this.mDown = S(DOWN, { t: t(), px: { value: new THREE.Vector2() }, bright: { value: false } });
    this.mBlur = S('varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec4 c=texture2D(t,vUv)*.227; c+=(texture2D(t,vUv+px*1.385)+texture2D(t,vUv-px*1.385))*.316; c+=(texture2D(t,vUv+px*3.231)+texture2D(t,vUv-px*3.231))*.0703; gl_FragColor=c; }', { t: t(), px: { value: new THREE.Vector2() } });
    this.grade = { uLift: { value: new THREE.Vector3(.02, .02, .035) }, uGain: { value: new THREE.Vector3(1.04, 1, .95) }, uSat: { value: 1 }, uVig: { value: .24 }, uHurt: { value: 0 }, uInk: { value: 0 }, uDof: { value: QUALITY[2].dof }, uBloom: { value: QUALITY[2].bloom }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) } };
    this.mFinal = S(/* glsl */`varying vec2 vUv; uniform sampler2D t,b1,b2; uniform vec3 uLift,uGain; uniform float uSat,uVig,uHurt,uInk,uDof,uTime; uniform vec4 uFlash; uniform vec2 res;
      ${LENS}
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 c=lens(texture2D(t,vUv).rgb,vUv);
        c=c*uGain+uLift*(1.-c);
        float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat);
        c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),.3);
        vec2 q=vUv-.5; float v=smoothstep(.35,.95,length(q*vec2(1.05,1.15))); c*=1.-v*uVig;
        c=mix(c,vec3(.55,.06,.04),v*uHurt);
        vec2 p=vUv*res; float paper=n(p*.35)*.5+n(p*vec2(.05,.6))*.5; c*=.985+paper*.03;
        c=mix(c,vec3(l)*vec3(.94,.92,.86),uInk);
        c=mix(c,uFlash.rgb,uFlash.a);
        c+=(h(p+uTime)-.5)*.012; gl_FragColor=vec4(c,1.); }`, { t: t(), b1: t(), b2: t(), depthMap: t(), uLens: { value: new THREE.Vector3() }, uHero: { value: new THREE.Vector4() }, uTime: G.uTime, res: { value: new THREE.Vector2() }, ...this.grade });
  }
  resize() {
    const w = innerWidth, h = innerHeight, cap = [1.4e6, 2.6e6, 4.2e6][this.quality], full = Math.min(devicePixelRatio || 1, 2) * this.scale, dpr = Math.min(full, Math.sqrt(cap / (w * h))) * this.auto;
    this.w = w; this.h = h; this.r.setPixelRatio(1); const W = Math.max(8, Math.round(w * dpr)), H = Math.max(8, Math.round(h * dpr));
    this.r.setSize(W, H, false); this.rtMain.setSize(W, H);
    [2, 2, 5, 5].forEach((k, i) => this.rtB[i].setSize(Math.ceil(W / k), Math.ceil(H / k)));
    this.mFinal.uniforms.res.value.set(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  setQuality(q, options = this.options) {
    const profile = QUALITY[q], rt = this.rtMain;
    const { dof, bloom, atmosphere, scenery, dim } = this.options = options;
    G.uWash.value = options.inkWash===false ? 0 : 1;
    const depth = dof && profile.dof > 0;
    if (rt.samples !== profile.samples || depth !== !!rt.depthTexture) {
      rt.dispose();
      rt.samples = profile.samples;
      rt.depthTexture = depth ? this.depth : null;
      rt.resolveDepthBuffer = depth;
    }
    if (!depth && this.grade.uDof.value) {
      this.rtB[0].dispose();
      this.rtB[1].dispose();
    }
    if ((!bloom || !profile.bloom) && this.grade.uBloom.value) {
      this.rtB[2].dispose();
      this.rtB[3].dispose();
    }
    this.grade.uDof.value = depth ? profile.dof : 0;
    this.grade.uBloom.value = bloom ? profile.bloom * (dim ? .35 : 1) : 0;
    this.atmosphere = atmosphere && profile.air;
    G.uHaze.value = this.atmosphere ? .043 : 0;
    if (this.baseLight) this.baseLight.haze = G.uHaze.value;
    if (this.scenery !== scenery) {
      this.scenery = scenery;
      for (const part of this.sections) part.enable(scenery);
      if (this.sections.length) this.occlude(this.watch, 0, true);
    }
    if (this.quality === q && this.scale === profile.scale) return;
    this.quality = q;
    this.auto = 1;
    this.fixed = false;
    this.scale = profile.scale;
    this.resize();
  }

  // ---------- 场景搭建 ----------
  load(map) {
    // 地形和布景由地图种子固定。同图复活只换交互对象，不销毁再上传同一批网格。
    if (this.ter && !this.keep && this.map.id === map.id && this.map.seed === map.seed) {
      this.map = map;
      for (const batch of Object.values(this.dyn)) batch.dispose(false);
      this.dyn = {};
      this.fx.list.length = 0;
      this.fx.begin();
      this.ln = this.shake = 0;
      return;
    }
    this.unload(); this.map = map; const L = map.light || {}, set = (u, v) => v && u.value.set(...v);
    set(G.uSun, L.sun || [1, .95, .84]); set(G.uShade, L.shade || [.5, .54, .66]); set(G.uFog, L.fog || [.86, .84, .76]); set(G.uFogRange, L.fogRange || [9, 34, .85, 0]);
    set(G.uFigureLight, FIGURE_LIGHT[map.id] || [0,0,0,0]);
    set(G.uShadowDir, L.dir || [.95, .5]); G.uSnow.value = map.snow || 0; G.uWind.value = L.wind ?? 1; G.uWater.value = map.water ? map.water.y : -99;
    set(this.grade.uLift, L.lift || [.02, .02, .035]); set(this.grade.uGain, L.gain || [1.04, 1, .95]); this.grade.uSat.value = L.sat ?? 1;
    this.baseLight = {
      sun: [G.uSun.value.x, G.uSun.value.y, G.uSun.value.z],
      shade: [G.uShade.value.x, G.uShade.value.y, G.uShade.value.z],
      fog: [G.uFog.value.x, G.uFog.value.y, G.uFog.value.z],
      fogRange: [G.uFogRange.value.x, G.uFogRange.value.y, G.uFogRange.value.z, G.uFogRange.value.w],
      lift: [this.grade.uLift.value.x, this.grade.uLift.value.y, this.grade.uLift.value.z],
      gain: [this.grade.uGain.value.x, this.grade.uGain.value.y, this.grade.uGain.value.z],
      sat: this.grade.uSat.value,
      wind: G.uWind.value,
      haze: G.uHaze.value,
    };
    this.r.setClearColor(new THREE.Color(...(L.fog || [.86, .84, .76])), 1);
    this.ter = buildTerrain(map); this.scene.add(this.ter.mesh);
    if (map.water) { this.water = buildWater(map, this.ter); this.scene.add(this.water.mesh); }
    this.decks = (map.decks || []).map(k => { const d = buildDeck(k, G.uWater.value, map.height); this.scene.add(d.mesh); return d; });
    for (const k of map.stairs || []) { const d = buildStairs(k); this.scene.add(d.mesh); this.decks.push(d); }
    const gd = map.ground || {}, tone = map.snow ? [.93, .97, 1.08] : (gd.cSlab || [1, 1, 1]).map((v, i) => v * [.98, .94, .88][i]), mx = Math.max(...tone); BOUNCE.value.set(...tone.map(v => v / mx * .96));
    const by = measureProps(map), rows = []; this.feet = []; this.lamps = []; this.occl = [];
    for (const key in by) {
      const L2 = by[key], big = key.startsWith('b_'), flat = key === 'bg_hills';
      const b = new SpriteBatch(A.tex[key], { cap: L2.length, veil: this.layers.veil[key], foot: this.layers.foot[key], cast: this.layers.cast[key], leaves: LEAVES[key], shadow: flat ? 0 : big ? .3 : TREE_SHADOW[L2[0][0].k] ?? .75, base: big && key !== 'b_archway' && key !== 'b_gate_fort', reflect: !!map.water && !flat, deep: A.tex['deep_' + key] }).attach(this);
      L2.sort((a, c) => c[0].z - a[0].z);
      for (const [p, def] of L2) {
        const y = p.y ?? this.ground(p.x, p.z);
        const x = p.k === 'flag' ? p.x + FLAG_SHIFT * p.w * (p.f || 1) : p.x;
        const i = b.add({ x, y: y - (flat ? 1 : .06), z: p.z, w: p.w, h: p.H, relief: p.relief, face: p.f || 1, sway: def[2] || 0, tint: p.tint || TONE[key], ground: p.float ? G.uWater.value : y });
        const posts = p.k === 'archway' ? ARCH_POSTS : p.k === 'lanterns' ? [-.43, .43] : null;
        if (posts) for (const offset of posts) this.feet.push([p.x + offset * p.w, p.z - .1, .55, .35, .7]);
        else if (!flat && !p.float && !big) this.feet.push([p.x, p.z - .1, p.w * (def[2] ? .2 : .52), def[2] ? .7 : .6, .7]);
        if (!flat) {
          const sway = (def[2] || 0) * G.uWind.value * p.H * SCENERY_BOUNDS.lateralSway;
          const o = { b, i, x, z: p.z, w: p.w, h: p.H, y: y - .06, a: 1, sway };
          this.occl.push(o);
          if (p.site) rows.push({ p, o });
        }
        if (p.float) this.occl.push({ b, i, bob: true, y, ph: p.x });
      }
      b.flush(); this.static.push(b);
    }
    attachSets(this, rows);
    for (const l of map.lamps || []) this.lamps.push(l);
    this.clip = sceneryVisibility(this.ter, this.static);
  }
  unload() {
    this.clip = null;
    detachSets(this);
    this.watch = [];
    const keep = this.keep; this.keep = false; // 首张图的材质留着不销毁，编译好的着色器就一直可用
    for (const b of this.static) b.dispose(keep); this.static = []; for (const k in this.dyn) this.dyn[k].dispose(keep); this.dyn = {};
    for (const o of [this.ter, this.water, ...(this.decks || [])]) if (o) { o.mesh.removeFromParent(); o.dispose(keep); }
    this.ter = this.water = null; this.fx.list.length = 0;
  }
  ground(x, z) {
    let y = this.ter.height(x, z); for (const k of this.map.decks || []) { const d = deckHeight(k, x, z); if (d !== null) y = Math.max(y, d); }
    for (const k of this.map.stairs || []) { const d = stairHeight(k, x, z); if (d !== null) y = d; } return y;
  }
  /** 脚下是什么地面：soil 泥草 tile 石 wood 木 snow 雪 water 浅水，脚步声按它选 */
  surface(x, z) {
    const m = this.map, y = this.ter.height(x, z); for (const k of m.decks || []) { const d = deckHeight(k, x, z); if (d !== null && d >= y) return k.wood ? 'wood' : 'tile'; }
    for (const k of m.stairs || []) if (stairHeight(k, x, z) !== null) return 'tile'; if (m.water && y < m.water.y + .3) return 'water'; return this.ter.slab(x, z) > .5 ? 'tile' : m.snow ? 'snow' : 'soil';
  }
  /** 每帧更新的立绘批次（人物、兵器、掉落物） */
  batch(key, opt) {
    if (this.dyn[key]) return this.dyn[key];
    // 后台还没取到的立绘先空着，插到最前面去取，到了下一帧就画出来
    if (!opt?.tex && !A.tex[key]) { want([key]).catch(() => {}); return LATER; }
    const batch=new SpriteBatch(opt?.tex || A.tex[key], {
      cap:48, dynamic:true, actor:!!A.meta.char[key], hero:key==='hero',
      fade:this.layers.fade[key], kind:1, shadow:TRAIL.shadow, reflect:!!this.map.water, ...opt,
    });
    if(batch.shadow && key.startsWith('wpn_')) batch.shadow.visible=false;
    return this.dyn[key]=batch.attach(this);
  }
  sprite(key, s) { this.batch(key).add(s); }

  // ---------- 每帧 ----------
  begin(time) { G.uTime.value = time; for (const k in this.dyn) this.dyn[k].reset(); this.fx.begin(); this.ln = 0; this.cn = 0; }
  setDistance(percent, snap=false) {
    this.zoomTarget=cameraSize(percent)/100;
    if (snap) this.frameCamera(this.zoomTarget);
  }
  frameCamera(scale) {
    const cam=this.cam;
    if (cam.zoom===scale) return;
    cam.zoom=scale;
    // 不动相机的俯角和眼点。上下移取景框，让角色留在中央，屏幕选点共用同一逆矩阵。
    const offset=CAMERA.reframe*(1-scale)/(1-CAMERA.size/100);
    if (offset) cam.setViewOffset(this.w,this.h,0,this.h*offset,this.w,this.h);
    else cam.clearViewOffset();
  }
  look(x, y, z, dt, snap) {
    if (this.zoomTarget!=null && this.cam.zoom!==this.zoomTarget) {
      const scale=lerp(this.cam.zoom,this.zoomTarget,1-Math.exp(-CAMERA.speed*dt));
      this.frameCamera(Math.abs(scale-this.zoomTarget)<.0005?this.zoomTarget:scale);
    }
    const m = this.map, f = this.focus, k = snap ? 1 : 1 - Math.exp(-dt * 7);
    const hx = 11 * Math.min(1.25, this.cam.aspect / 1.6) / Math.sqrt(this.cam.zoom);
    f.x = lerp(f.x, clamp(x, m.ox - m.w / 2 + hx, m.ox + m.w / 2 - hx), k); f.y = lerp(f.y, y, k * .6 + (snap ? .4 : 0)); f.z = lerp(f.z, clamp(z, m.oz - m.d / 2 + 9, m.oz + m.d / 2 - 6), k);
    this.shake = Math.max(0, this.shake - dt * 2.6); const s = this.shake ** 2 * .5, t = G.uTime.value * 40;
    const kd = Math.exp(-dt * 13); this.kx *= kd; this.kz *= kd; const ox = Math.sin(t * 1.3) * s + this.kx, oy = Math.sin(t * 1.7 + 2) * s, D = CAM_DIST * this.zoom;
    this.cam.position.set(f.x + ox, f.y + 2.5 + Math.sin(PITCH) * D + oy, f.z + Math.cos(PITCH) * D + this.kz); this.cam.rotation.set(-PITCH, 0, 0); this.cam.updateMatrixWorld();
    // 影子图按格对齐，镜头移动时影子边缘不会来回抖
    const gx = VIEW_W / 1024, gz = (VIEW_N + VIEW_S) / 1024, tx = Math.round(f.x / gx) * gx, tz = Math.round(f.z / gz) * gz;
    G.uFocus.value.set(tx, f.y, tz); this.top.position.set(tx, 100, tz); this.top.updateMatrixWorld();
  }
  /** 命中时镜头顺着出招方向轻轻一顿 */
  kick(dir, k) { const s = .13 * k; this.kx = clamp(this.kx + Math.cos(dir) * s, -.32, .32); this.kz = clamp(this.kz + Math.sin(dir) * s, -.32, .32); }
  /** 开局在读条里先编译着色器、上传贴图，进图和首次出招就不会顿一下 */
  warm(map, keys) {
    this.layers = prepareLayers(A.meta, keys.map(([key]) => key));
    upload(this.r); this.r.initTexture(G.uNoise.value); this.load(map); this.look(0, 0, 0, 0, true); for (const [k, tex] of keys) this.batch(k, tex && { tex, cap: 32 }).add({ x: 0, z: 0, w: 1, h: 1, alpha: .5 });
    // 进图前把遮挡和残影用到的透明材质也编译好。
    const prop = this.occl.find(o => !o.bob);
    if (prop) this.occlude([{ x: prop.x, z: prop.z - 1, gy: prop.y }], 0, true);
    this.fx.put(0, 0, 1, 0, 1, 1); this.lamp(0, 0, 2, [1, 1, 1]); this.render(true); this.keep = true;
  }
  /** who: 要保证看得见的人。前面的树木房屋在画面上挡住了他们就变透明；snap 用于刚进图，立即到位 */
  occlude(who, dt, snap) { this.watch = who; occlude(this, who, dt, snap); }
  project(x, y, z, out = { x: 0, y: 0 }) { const v = _v.set(x, y, z).project(this.cam); out.x = (v.x * .5 + .5) * this.w; out.y = (.5 - v.y * .5) * this.h; return out; }
  // 与立绘共用脚下的透视比例。地面拾取与自由飞行的物件仍按世界坐标投影。
  projectActor(a, height, out = {}) {
    _v.set(a.x + (a.jx || 0), a.gy ?? this.ground(a.x, a.z), a.z).applyMatrix4(this.cam.matrixWorldInverse);
    _v.y += (a.air || 0) + height * (a.scale || 1);
    out.depth = -_v.z;
    _v.applyMatrix4(this.cam.projectionMatrix);
    out.x = (_v.x * .5 + .5) * this.w;
    out.y = (.5 - _v.y * .5) * this.h;
    return out;
  }
  pick(mx, my, y) { _v.set(mx / this.w * 2 - 1, 1 - my / this.h * 2, .5).unproject(this.cam); const o = this.cam.position, t = (y - o.y) / (_v.y - o.y); return { x: o.x + (_v.x - o.x) * t, z: o.z + (_v.z - o.z) * t }; }
  _pass(mat, src, dst, px, py) { this.quad.material = mat; mat.uniforms.t.value = src.texture; mat.uniforms.px?.value.set(px / src.width, py / src.height); this.r.setRenderTarget(dst); this.r.render(this.ps, this.pc); }
  render(warm = false) {
    const r = this.r, t = G.uTime.value; r.info.reset();
    updateSets(this, t, warm);
    if (!warm) this.clip?.(this.cam, this.top);
    for (const l of this.lamps) if (Math.abs(l.x - this.focus.x) < 34 && Math.abs(l.z - this.focus.z) < 40) { const fl = l.steady ? 1 : .88 + .12 * Math.sin(t * 7 + l.x) * Math.sin(t * 11.3 + l.z); this.lamp(l.x, l.z, l.r || 4.5, l.c || [1, .55, .22], (l.k ?? .8) * fl); }
    for (const f of this.feet) if (Math.abs(f[0] - this.focus.x) < 34 && Math.abs(f[1] - this.focus.z) < 40) this.contact(...f);
    this.cgeo.instanceCount = this.cn; this.ca.needsUpdate = this.cb.needsUpdate = true;
    this.lgeo.instanceCount = this.ln; this.lp.needsUpdate = this.lc.needsUpdate = true;
    this.fx.draw(); this.fx.flush();
    const coverage = !warm && this.rtMain.samples > 0 && r.capabilities.maxSamples > 0;
    for (const k in this.dyn) this.dyn[k].flush(coverage);
    const cc = _d.copy(r.getClearColor(_c));
    r.setClearColor(0, 0); r.setRenderTarget(this.rtShadow); r.clear(); r.render(this.shadowScene, this.top);
    r.setRenderTarget(this.rtLight); r.clear(); r.render(this.lightScene, this.top); r.setClearColor(cc, 1);
    r.setRenderTarget(this.rtMain); r.clear(); r.render(this.scene, this.cam);
    finish(this);
  }
}
const _v = new THREE.Vector3(), _c = new THREE.Color(), _d = new THREE.Color();
export { rng, pathDist, STRETCH };
