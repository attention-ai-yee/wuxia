import { exchangeFrame } from './exchange.mjs';
import { EXCHANGE } from '../../src/data/exchange.js';
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage } from './parts.mjs';
import { gait } from './gait.mjs';
import { stroke } from './strokes.mjs';
import { side } from './side.mjs';
import { hold } from './hold.mjs';
import { STRIDE, CUT, HOLD, TRAIL, LOW_SWORD } from '../../src/data/hero-motion.js';

const root = process.argv[2] || 'dist/hero-source';
const source = JSON.parse(fs.readFileSync(path.join(root, 'meta.json'))).char.hero;
const base = await loadImage(path.join(root, 'char/hero.webp'));
if (source.n !== STRIDE.side[0]) throw Error('请用未扩展的原始图集制帧');
const cols = 18, rows = 22, w = 225, h = 180;
const atlas = createCanvas(cols*w, rows*h), target = atlas.getContext('2d');
target.imageSmoothingQuality = 'high';
const meta = { ...source, hand: { ...source.hand }, off: {}, cols, rows, n: cols * rows };
const marks = [], poses = createCanvas(640,512), g = poses.getContext('2d');

// 一次缩到成品尺寸，避免反复处理有损图。帧之间留出透明空隙，给倒影和阴影采样。
function blit(i, image, x = 0, y = 0, width = 640, height = 512) {
  target.drawImage(image, x, y, width, height, i%cols*w, Math.floor(i/cols)*h, w, h);
}
const width = base.width / source.cols, height = base.height / source.rows;
for (let i = 0; i < source.n; i++) {
  blit(i, base, (i % source.cols) * width, Math.floor(i / source.cols) * height, width, height);
}

// 裁片转过关节时偶尔带出母版上的细线，滤掉脱离衣服的零星墨点。
function finish(frame) {
  const image = g.getImageData(0,0,640,512), pixels = image.data;
  const seen = new Uint8Array(640*512);
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 6) pixels[i] = 0;
  for (let i = 0; i < seen.length; i++) {
    if (seen[i] || !pixels[i*4+3]) continue;
    seen[i] = 1;
    const group = [i];
    for (const j of group) {
      for (let y = j - 640; y <= j + 640; y += 640) {
        for (let n = y - 1; n <= y + 1; n++) {
          if (seen[n] || !pixels[4*n+3]) continue;
          seen[n] = 1;
          group.push(n);
        }
      }
    }
    if (group.length < 40) for (const j of group) pixels[j*4+3] = 0;
    else if (group.some(j => j < 640*3 || j >= 640*509 || j%640 < 3 || j%640 >= 637))
      throw Error('第 ' + frame + ' 帧达到裁边');
  }
  g.putImageData(image, 0, 0);
}

function draw(frame, pose, maxBend) {
  g.clearRect(0,0,640,512);
  g.save();
  g.translate(320,0);
  const { axis, hand, off, feet, bend } = pose(g);
  const guard = [LOW_SWORD.frame,HOLD.front,HOLD.back,TRAIL.side,TRAIL.front,TRAIL.back];
  const limit = guard.includes(frame) ? 10 : maxBend;
  if (limit && !(bend <= limit)) throw Error('第 '+frame+' 帧屈肘过大：'+bend+' 度');
  g.restore();
  finish(frame);
  blit(frame, poses);
  marks[frame - source.n] = [...axis, ...feet];
  if (frame >= TRAIL.stride && frame < TRAIL.draw+TRAIL.count) {
    // 以腰带和头心定位背带。奔跑时剑鞘跟肩走，不随摆臂。
    const [x,y,bx,by] = axis;
    (meta.spine ??= {})[frame] = [bx,500-by,Math.atan2(x-bx,by-y)];
  }
  meta.hand[frame] = hand;
  if (off && frame >= CUT.first && frame < CUT.exit) meta.off[frame] = off;
}

for (const dir of ['side', 'front', 'back']) for (const run of [0, 1]) {
  for (let j=0;j<STRIDE.count;j++) {
    const first=STRIDE[dir][run]+j;
    draw(first, g=>gait(g,dir,!!run,j),run ? 37 : 18);
    draw(TRAIL.stride+first-STRIDE.side[0], g=>gait(g,dir,!!run,j,true),run ? 60 : 18);
  }
}
for (let k = 0; k < 4; k++) {
  for (let j = 0; j < CUT.count; j++) draw(CUT.first + k*CUT.count + j, g => stroke(g, k, j));
  if (k < 3) for (let j = 0; j < 2; j++) draw(CUT.exit + k*2 + j, g => stroke(g, k, CUT.count + j));
}
// 急停先在前脚上压膝，后脚再追至身下。
for (const n of [0,1]) draw(STRIDE.brake+n, g => side(g, {
  x: n ? 2 : 10, y: n ? 211 : 220, lean: n ? .75 : 4, upright:n ? .96 : .55, turn: -.25, chin: n ? 0 : 4,
  scarf: n ? -13 : 12, tail: n ? -23 : -8,
  front: [n ? 49 : 70, 499], back: n ? [-38,492,4] : [-53,481,14],
  upper: n ? 170 : 162, lower: n ? 159 : 140, counter: n ? 186 : 194, fold: n ? 176 : 167, relaxed:true,
}),24);

for (let i = HOLD.side; i < HOLD.bow + HOLD.count; i++) draw(i, g => hold(g, i));

for (let i=TRAIL.side;i<TRAIL.draw+TRAIL.count;i++) draw(i,g=>hold(g,i));

for(let i=EXCHANGE.raise; i<EXCHANGE.end; i++) draw(i,g=>exchangeFrame(g,i));

if (marks.filter(Boolean).length + source.n !== meta.n) throw Error('动作帧未排满');
const file = 'assets/meta.json', raw = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const start = raw.indexOf('{', raw.indexOf('"hero":')), stop = raw.indexOf(',\n  "xie":', start);
if (start < 0 || stop < 0 || !JSON.parse(raw.slice(start,stop)).hand) throw Error('图集登记次序变动');
const packed = JSON.stringify(meta, null, 1).replaceAll('\n', '\n  ');
fs.writeFileSync('assets/char/hero.webp', atlas.toBuffer('image/webp', 94));
fs.writeFileSync(file, raw.slice(0,start) + packed + raw.slice(stop));
fs.writeFileSync(path.join(root, 'marks.json'), JSON.stringify(marks));
const sampleFile='tests/axis-samples.json';
const samples=fs.readFileSync(sampleFile,'utf8').replaceAll('\r\n','\n');
const records=JSON.parse(samples).hero.slice(0,source.n).concat(marks);
const first=samples.indexOf('[',samples.indexOf('"hero":')), last=samples.indexOf('\n  ]',first)+4;
const lines=[];
for(let i=0;i<records.length;i+=6) lines.push(records.slice(i,i+6).map(x=>JSON.stringify(x)).join(', '));
const updated=samples.slice(0,first)+'[\n    '+lines.join(',\n    ')+'\n  ]'+samples.slice(last);
JSON.parse(updated);
fs.writeFileSync(sampleFile,updated);
console.log('主角图集 ' + atlas.width + '×' + atlas.height + '，新增 ' + marks.length + ' 帧');
await import('./detail.mjs');
