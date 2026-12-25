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
export async function loadAssets(onProgress) {
  A.meta = await (await fetch('assets/meta.json')).json();
  const jobs = [];
  for (const n in A.meta.char) jobs.push([n, `assets/char/${n}.webp`]);
  for (const n in A.meta.world) jobs.push([n, `assets/world/${n}.webp`]);
  let done = 0; const total = jobs.length + 2;
  const step = () => onProgress?.(++done / total);
  await Promise.all(jobs.map(async ([k, u]) => { A.tex[k] = await tex(u); step(); }));
  A.tex.slabs = await tex('assets/tile/slabs.webp', { repeat: true }); step();
  // 四合一地表图拆成独立无缝贴图
  const r = await fetch('assets/tile/earths.webp'), b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' });
  ['brick', 'dirt', 'grass', 'moss'].forEach((n, i) => {
    const s = b.width / 2, c = document.createElement('canvas'); c.width = c.height = 512;
    c.getContext('2d').drawImage(b, (i % 2) * s + 5, (i >> 1) * s + 5, s - 10, s - 10, 0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; A.tex[n] = t;
  });
  A.tex.planks = planks(); step();
}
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
