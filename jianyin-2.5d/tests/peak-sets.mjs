import { updateSets } from '../src/engine/district.js';
import { SCHOOLS } from '../src/data/schools.js';
import { cast, travel, herbs } from './set-probes.mjs';
import { clearance } from './court-sets.mjs';

export function steps(g,v,s,bad) {
  const k=g.map.stairs[0];
  const {x,z0,z1,wid}=k;
  const a=s.main.geometry.attributes.position;
  for (let i=0;i<a.count;i++) {
    if (Math.abs(Math.abs(a.getX(i)-x)-wid/2)>.201) {
      bad.push(s.key+' 侵入石阶通路');
      break;
    }
  }
  for (const d of [-1,1]) {
    const px=x+d*wid/2;
    const z=(z0+z1)*.5;
    const hits=cast(s.main,px,10,z);
    if (!hits.length || !hits.some(p=>p.y>v.ground(x,z)+.65)) bad.push(s.key+' 缺少临空扶栏');
  }
  for (const dx of [-2,0,2]) travel(g,v,bad,[[x+dx,z1+.6],[x+dx,z0-.6]],g.map.snow?.12:.03);
}

function bridge(g,v,s,bad) {
  const k=s.def.terrain(g.map)[0].bridge;
  const at=(u,w)=>k.axis==='x'?[k.c[0]+u,k.c[1]+w]:[k.c[0]+w,k.c[1]+u];
  const d=k.len/2;
  for (const w of [-.94,0,.94]) {
    travel(g,v,bad,[at(-d-.29,w),at(d+.29,w)],.033);
    if (cast(s.main,at(0,w)[0],8,at(0,w)[1]).length) bad.push(s.key+' 桥面有突起');
  }
  for (const a of [-1,1]) for (const side of [-1,1]) {
    const [x,z]=at(a*d*.985,side*(k.wid/2-.12));
    const top=cast(s.main,x,5,z)[0];
    const h=v.ground(...at(a*d,0));
    if (!top || top.y<h+1.2 || top.y>h+1.53) bad.push(s.key+' 桥头柱顶错位');
  }
}

// 退路不能把南桥算进去。向崖外连续移动和轻功落脚，都应止于原始可走面。
function brink(g,v,sets,bad) {
  const p=g.player,{x,z}=g.map.boss;
  const length=SCHOOLS.zixia.fullRange+1;
  const rail=sets.southRim;
  for (const [z,want] of [[7,false],[9.66,true]]) {
    g.place(p,16,z);
    v.look(p.x,p.gy,p.z-1.6,0,true);
    v.watch=[p];
    updateSets(v,0);
    if (!rail.main.visible || rail.veil.visible!==want) bad.push('曲栏让位范围不符 '+z);
  }
  v.watch=[];
  for (const dx of [-4,0,4]) travel(g,v,bad,[[x+dx,z+5],[x+dx,z+5+length]],.01);
  for (const [s,lanes] of [[sets.southRim,[10,12,16,19,20]],[sets.eastRim,[26,28]]]) {
    const a=s.main.geometry.attributes.position;
    for (let i=0;i<a.count;i++) {
      if (a.getY(i)>.025 && g.walkable(a.getX(i),a.getZ(i))) {
        bad.push(s.key+' 栏杆伸到可走面');
        break;
      }
    }
    for (const col of lanes) {
      let edge=0;
      while (edge<11 && g.walkable(col,edge)) edge+=.01;
      g.place(p,col,0);
      for (let i=0;i<200;i++) g.move(p,0,.06);
      if (edge>=11 || edge-p.z<.3 || edge-p.z>.5 || Math.abs(p.x-col)>.01 ||
          !cast(s.main,col,.58,p.z,0,0,1).some(h=>h.z>=edge && h.z<edge+.6))
        bad.push('南崖步行落点或栏杆偏离 '+col);
      g.place(p,col,0);
      g.dashTo(col,edge+.6);
      if (!g.walkable(p.x,p.z) || p.z<edge-1 || p.z>=edge) bad.push('轻功落到崖外 '+col);
    }
  }
}

export function wudang(g,v,sets,bad) {
  clearance(g,v,sets.cloudGate,bad);
  for (const x of [-27.9,-27,-26.1]) travel(g,v,bad,[[x,16.5],[x,10.8]]);
  for (const s of [sets.cloudRoad,sets.cloudCross,sets.cloudSouth]) bridge(g,v,s,bad);
  steps(g,v,sets.cloudRise,bad);
  brink(g,v,sets,bad);
  travel(g,v,bad,[[11.1,-13.28],[24.6,-13.28]]);
  travel(g,v,bad,[[14.4,-16.1],[22,-16.1]]);
  travel(g,v,bad,[[127,-.7],[137,-.7]]);
  travel(g,v,bad,[[46.5,37.4],[56,37.4]]);
  travel(g,v,bad,[[24,20.35],[30,20.35]]);
  if (!cast(sets.cloudHall.main,18,12,-19.268).some(p=>p.y>9.4) ||
      cast(sets.cloudHall.main,18,7,-17.03).some(p=>p.y<5))
    bad.push('道观屋脊或前檐离位');
  herbs(g,v,bad,[[21,-12.4]]);
}
