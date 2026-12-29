import { at } from './files.js';
import * as THREE from 'three';

export const A = { tex: {}, meta: null };
const aniso = { v: 4 };

async function tex(url, opt = {}) {
  const res = await fetch(url); if (!res.ok) throw new Error(`缺少素材 ${url}`);
  const bmp = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(bmp);
  t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = opt.repeat ? 8 : aniso.v; t.colorSpace = THREE.NoColorSpace;
  if (opt.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true; return t;
}
// 标题先出来，贴图在后台按先后取。进哪张图，就先等齐那张图要用的
const urls = {}, jobs = {}, fresh = [], TILES = ['slabs', 'brick', 'dirt', 'grass', 'moss', 'cliff'], LANES = 10;
let queue = [], lanes = 0, onStep;
export async function loadMeta() {
  A.meta = await (await fetch(at('assets/meta.json'))).json();
  for (const n of TILES) urls[n] = at(`assets/tile/${n}.webp`);
  if (A.meta.char.hero?.cels) urls.heroSteps = at('assets/char/hero-steps.webp');
  if (A.meta.char.hero?.oblique) urls.heroOblique = at('assets/char/hero-oblique.webp');
  for (const n in A.meta.char) urls[n] = at(`assets/char/${n}.webp`);
  for (const n in A.meta.world) urls[n] = at(`assets/world/${n}.webp`);
  for (const n of A.meta.depth) urls['deep_' + n] = at(`assets/depth/${n}.webp`);
  A.tex.planks = planks(); fresh.push('planks');
}
function next() {
  while (lanes < LANES && queue.length) {
    const key = queue.shift(), job = jobs[key]; lanes++;
    job.fetch().then(t => { A.tex[key] = t; fresh.push(key); job.done(); onStep?.(); }, job.fail).finally(() => { lanes--; next(); });
  }
}
/** 取这几张贴图，已经在排队的提到最前面 */
export function want(keys, first = true) {
  const unique = new Set(keys);
  const steps = unique.has('hero') && urls.heroSteps;
  if (steps) {
    unique.add('heroSteps');
    unique.add('heroOblique');
  }
  const list = [...unique].filter(k => urls[k] && !A.tex[k]);
  for (const key of list) jobs[key] ||= (() => {
    const job = { fetch: () => tex(urls[key], { repeat: TILES.includes(key) }) };
    job.wait = new Promise((done, fail) => { job.done = done; job.fail = fail; }); job.wait.catch(() => { delete jobs[key]; });
    queue.push(key); return job;
  })();
  if (first) { const front = new Set(list); queue = [...queue.filter(k => front.has(k)), ...queue.filter(k => !front.has(k))]; }
  next();
  const loaded=Promise.all(list.map(k => jobs[k].wait));
  if (steps) return loaded.then(textures=>{
    A.tex.hero.userData.steps=A.tex.heroSteps;
    A.tex.hero.userData.oblique=A.tex.heroOblique;
    return textures;
  });
  return loaded;
}
export const wantAll = () => want(Object.keys(urls), false);
export const onLoad = fn => { onStep = fn; };
export const share = keys => { const list = keys.filter(k => urls[k]); return list.length ? list.filter(k => A.tex[k]).length / list.length : 1; };
/** 新到的贴图分几帧送上显存，只在停着的时候送，免得走动时顿一下 */
export function upload(renderer, count = Infinity) { while (count-- > 0 && fresh.length) renderer.initTexture(A.tex[fresh.shift()]); return fresh.length; }
function planks() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    const v = Math.sin(i * 7.3) * 9;
    g.fillStyle = `rgb(${142 + v},${112 + v},${80 + v})`; g.fillRect(i * 64, 0, 64, 512);
    for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(70,48,30,${.06 + Math.random() * .12})`; g.lineWidth = 1 + Math.random(); const x = i * 64 + Math.random() * 64; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, 170, x - 5, 340, x, 512); g.stroke(); }
    g.fillStyle = 'rgba(48,32,20,.75)'; g.fillRect(i * 64, 0, 3, 512);
    g.fillStyle = 'rgba(40,28,18,.7)'; for (const y of [30, 480]) { g.beginPath(); g.arc(i * 64 + 32, y, 4, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
}
