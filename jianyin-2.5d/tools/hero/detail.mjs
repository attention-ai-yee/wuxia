// 用原画分别烘焙侧向、正背向和两个斜向。行走时一次只取当前方向的一帧。
import fs from 'node:fs';
import { createCanvas } from './parts.mjs';
import { STRIDE as S, TRAIL as T, HOLD, LOW_SWORD, DETAIL } from '../../src/data/hero-motion.js';
import { hold } from './hold.mjs';
import { traveler } from './traveler.mjs';

const size=DETAIL.side;
const sheet=createCanvas(640,512+DETAIL.drop), g=sheet.getContext('2d');
const round=x=>Math.round(x*1000)/1000;
let count=0;
function atlas() {
  const canvas=createCanvas(size,size), out=canvas.getContext('2d');
  out.imageSmoothingQuality='high';
  let left=0,top=0,band=0;
  function draw(fn,still,dir,resolution) {
    const pad=dir==='side' ? 0 : still?32:DETAIL.drop;
    const height=512+pad;
    g.clearRect(0,0,sheet.width,sheet.height);
    g.save();
    g.translate(320,0);
    const {hand,feet,axis,bend,air,knees}=fn(g);
    g.restore();
    let edge=0,upper=sheet.height,lower=0;
    const data=g.getImageData(0,0,sheet.width,sheet.height).data;
    for(let i=3;i<data.length;i+=4) {
      if(data[i]<8)continue;
      const j=i>>2,x=j%640,y=Math.floor(j/640);
      edge=Math.max(edge,Math.abs(x-320));
      upper=Math.min(upper,y);
      lower=Math.max(lower,y);
    }
    if(upper<2||lower>height-2||edge>=317)throw Error('主角画格裁边 '+[count,dir,upper,lower,height,edge]);
    const h=Math.round((resolution||(still?DETAIL.still:DETAIL.moving))*height/512);
    const scale=h/height;
    const width=Math.ceil(edge*scale+4)*2;
    if(left+width>size) {top+=band;left=0;band=0;}
    if(top+h>size)throw Error('主角图集超限 '+[dir,top+h,count]);
    out.drawImage(sheet,320-width/scale/2,0,width/scale,height,left,top,width,h);
    const rect=[left+width/2,size-top-h,width/2,h];
    const [x,y,bx,by]=axis;
    const spine=[bx,500-by,round(Math.atan2(x-bx,by-y))];
    const row={rect,hand,spine,axis,feet,air:air??[0,0]};
    if (pad) row.pad=pad;
    if (knees) row.knees=knees;
    if (still && knees && bend>10) throw Error('站定时手臂过弯 '+[dir,bend]);
    band=Math.max(band,h);
    left+=width;
    count++;
    return row;
  }
  function save(name) {
    console.log(name,'高度',top+band,'累计',count,'张');
    fs.writeFileSync('assets/char/'+name+'.webp',canvas.toBuffer('image/webp',94));
  }
  return {draw,save};
}

function resting(pack,rows,dir) {
  const key=dir==='front'||dir==='back'?dir:'side';
  for(const held of [false,true]) {
    const f=held ? (key==='side'?LOW_SWORD.frame:HOLD[key]) : T[key];
    const frame=reverse=>pack.draw(g=>traveler(g,dir,0,0,held,true,reverse),true,dir);
    rows[f]=[frame(false)];
    if(dir==='side')rows[f].push(frame(true));
  }
}

function moving(pack,rows,dir) {
  const key=dir==='front'||dir==='back'?dir:'side';
  for (const run of [0,1]) for(const held of [false,true]) {
    const start=S[key][run]+(held?0:T.stride-S.side[0]);
    for(let i=0;i<S.count;i++) {
      rows[start+i]=Array.from({length:DETAIL.parts},(_,part)=>{
        const at=(i+part/DETAIL.parts-.5+S.count)%S.count;
        return pack.draw(g=>traveler(g,dir,run,at,held),false,dir);
      });
    }
  }
}

const rows={}, extra={away:{},toward:{}};
const main=atlas();
for(const f of [HOLD.side,HOLD.side+2,HOLD.side+3,HOLD.side+4,...Array.from({length:T.count},(_,i)=>T.draw+i)])
  rows[f]=[main.draw(g=>hold(g,f,true),true,'side')];
const standard=['side','front','back'];
for (const dir of standard) resting(main,rows,dir);
for (const dir of standard) moving(main,rows,dir);
main.save('hero-steps');

const oblique=atlas();
for (const dir in extra) resting(oblique,extra[dir],dir);
for (const dir in extra) moving(oblique,extra[dir],dir);
const links={};
for(const dir of ['side','front','back','away','toward']) {
  const phases=dir==='side' ? [DETAIL.stop.side,8-DETAIL.stop.side,8+DETAIL.stop.side,16-DETAIL.stop.side] : [4,12];
  links[dir]=[false,true].map(held=>{
    const link=(i,t)=>oblique.draw(g=>traveler(g,dir,0,i,held,false,false,t),false,dir,DETAIL.transfer.height);
    const change=Array.from({length:S.count},(_,i)=>link(i,0));
    const stop=phases.map(phase=>Array.from({length:DETAIL.transfer.parts},(_,i)=>
      link(phase,(i+1)/(DETAIL.transfer.parts+1))));
    return {change,stop};
  });
}
oblique.save('hero-oblique');

const metaFile='assets/meta.json',raw=fs.readFileSync(metaFile,'utf8').replaceAll('\r','');
const pos=raw.indexOf('{',raw.indexOf('"hero":')), end=raw.indexOf(',\n  "xie":',pos);
if(pos<0||end<0)throw Error('主角图集登记位置变动');
const meta=JSON.parse(raw.slice(pos,end));
delete meta.cels;
delete meta.oblique;
delete meta.links;
const base=JSON.stringify(meta,null,1).replaceAll('\n','\n  ').slice(0,-4);
const lines=(table,pad)=>Object.entries(table).map(([id,a])=>pad+'"'+id+'":'+JSON.stringify(a)).join(',\n');
const directions=Object.entries(extra).map(([name,group])=>'    "'+name+'": {\n'+lines(group,'     ')+'\n    }').join(',\n');
const body=base+',\n   "cels": {\n'+lines(rows,'    ')+'\n   },\n   "oblique": {\n'+directions+'\n   },\n   "links": {\n'+lines(links,'    ')+'\n   }\n  }';
const output=raw.slice(0,pos)+body+raw.slice(end);
JSON.parse(output);
fs.writeFileSync(metaFile,output);
