import fs from 'node:fs';
import { createCanvas, loadImage } from '../hero/parts.mjs';
import { rig } from './rig.mjs';
import { walk, attack, stance } from './poses.mjs';
import { PURSUIT, BOUT } from '../../src/data/foe-motion.js';

const root = process.argv[2] || 'dist/foe-source';
const char = JSON.parse(fs.readFileSync(root+'/meta.json')).char;
const metaFile = 'assets/meta.json', sampleFile = 'tests/axis-samples.json';
let raw = fs.readFileSync(metaFile,'utf8').replaceAll('\r\n','\n');
let samples = fs.readFileSync(sampleFile,'utf8').replaceAll('\r\n','\n');
const axes = JSON.parse(samples);
const clips = {
  thug: ['sweep','rise','cleave','cast'],
  scout: ['shoot','shove','cast'],
  blade: ['sweep','rise','smash','pierce','stab','flick','cast','invoke'],
  raider: ['pole','rise','smash'],
  youth: ['stab','cast'],
  chief: ['sweep','rise','cleave','smash','pierce','invoke'],
  lady: ['cast','palm','invoke'],
  xie: ['pierce','rise','sweep','cleave','cast','palm','invoke'],
};
const cols = 12, w = 200, h = 160;
const poses = createCanvas(640,512), g = poses.getContext('2d');
const count = BOUT.before.length+BOUT.after.length;
const ready = new Map();

for (const [key,forms] of Object.entries(clips)) {
  if (process.argv[3] && process.argv[3] !== key) continue;
  const old = char[key], draw = await rig(root,key,char);
  if (old.bout) throw Error('需要未扩展的敌人母版');
  const n = old.n + 6*PURSUIT.steps + count*forms.length+2;
  const rows = Math.ceil(n/cols);
  const base = await loadImage(root+'/char/'+key+'.webp');
  const width = base.width/old.cols, height = base.height/old.rows;
  const out = createCanvas(cols*w,rows*h), target = out.getContext('2d');
  target.imageSmoothingQuality = 'high';
  const meta = { ...old, cols, rows, n, hand:{...old.hand}, bout:{} };
  const marks = axes[key].slice(0,old.n);
  let frame = 0;
  function blit(image,x=0,y=0,m=640,l=512) {
    target.drawImage(image,x,y,m,l,frame%cols*w,Math.floor(frame/cols)*h,w,h);
    frame++;
  }
  while (frame<old.n) blit(base,frame%old.cols*width,Math.floor(frame/old.cols)*height,width,height);
  function add(pose) {
    g.clearRect(0,0,640,512);
    g.save();
    g.translate(320,0);
    const { axis,hand,feet } = draw(g,pose);
    g.restore();
    const pixels = g.getImageData(0,0,640,512).data;
    for (let i=3; i<pixels.length; i+=4) {
      if (pixels[i]<100) continue;
      const x = (i>>2)%640, y = Math.floor((i>>2)/640);
      if (x<3 || x>636 || y<3 || y>=509) {
        throw Error(key+' 第 '+frame+' 帧触边 '+x+','+y);
      }
    }
    marks.push([...axis,...feet]);
    meta.hand[frame] = hand;
    blit(poses);
  }
  for (const dir of ['side','front','back']) {
    meta.bout[dir] = [frame,frame+PURSUIT.steps];
    for (const run of [0,1]) for (let i=0; i<PURSUIT.steps; i++) add(walk(key,dir,run,i));
  }
  for (const name of forms) {
    meta.bout[name] = frame;
    for (let i=0; i<count; i++) add(attack(key,name,i));
  }
  meta.bout.idle=frame;
  add(stance(key,false));
  meta.bout.ready=frame;
  add(stance(key,true));
  if (marks.length!==n || frame!==n || out.height>4096) throw Error('检查帧数和图集尺寸');
  const start = raw.indexOf('{',raw.indexOf('"'+key+'":'));
  const end = raw.indexOf('\n  }',start)+4;
  if (!JSON.parse(raw.slice(start,end)).n) throw Error('图集登记次序变动');
  const body = JSON.stringify(meta,null,1).replaceAll('\n','\n  ')
    .replace(/\[\s+(-?[.\d]+),\s+(-?[.\d]+),\s+(-?[.\d]+),\s+(-?[.\d]+)\s+\]/g,'[$1,$2,$3,$4]');
  raw = raw.slice(0,start)+body+raw.slice(end);
  const a = samples.indexOf('[',samples.indexOf('"'+key+'":'));
  const b = samples.indexOf('\n  ]',a)+4;
  const lines = [];
  for (let i=0; i<marks.length; i+=6) lines.push(marks.slice(i,i+6).map(row=>JSON.stringify(row)).join(', '));
  samples = samples.slice(0,a)+'[\n    '+lines.join(',\n    ')+'\n  ]'+samples.slice(b);
  ready.set(key,out.toBuffer('image/webp',94));
  console.log(key,frame-old.n,'帧',out.width+'×'+out.height);
}
JSON.parse(raw);
JSON.parse(samples);
// 所有图都通过裁边检查后一起落盘，避免半途失败留下新图与旧帧号。
for (const [key,bytes] of ready) fs.writeFileSync('assets/char/'+key+'.webp',bytes);
fs.writeFileSync(metaFile,raw);
fs.writeFileSync(sampleFile,samples);
