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

// 同样的位置，步行到坡边会停下，能落地的轻功仍可越坎。不能用新墙代替地形判定。
function snowBank(g,v,s,lanes,bad) {
  const p=g.player;
  for (const x of lanes) {
    for (const [start,end,d] of [[-9.3,-6.27,1],[-6.27,-9.3,-1]]) {
      g.place(p,x,start);
      for (let i=0;i<67;i++) g.move(p,0,d*.06);
      const expect=d>0?-8.1:-7.26;
      if (Math.abs(p.x-x)>.01 || Math.abs(p.z-expect)>.065 ||
          (d>0?s.box.min.z<=p.z:s.box.max.z>=p.z))
        bad.push('雪阶侧墙越过原落脚点 '+x);
      const y=v.ground(p.x,p.z)+(d>0?.4:.71);
      if (!cast(s.main,x,y,p.z,0,0,d).some(q=>Math.abs(q.z-p.z)<.81))
        bad.push('上层栏板或下层挡墙有缺口 '+x);
      g.place(p,x,start);
      g.dashTo(x,end);
      if (Math.abs(p.z-end)>.01 || Math.abs(p.x-x)>.01 || !g.walkable(p.x,p.z))
        bad.push('雪岭轻功落点改变 '+x);
    }
  }
}

export function snow(g,v,sets,bad) {
  clearance(g,v,sets.snowGate,bad);
  for (const x of [19.18,20,20.82]) travel(g,v,bad,[[x,5.8],[x,-19.32]]);
  steps(g,v,sets.snowRise,bad);
  snowBank(g,v,sets.westBank,[3,15.47,16.21],bad);
  snowBank(g,v,sets.eastBank,[23.79,25,28,34,40],bad);
  for (const [a,b,c,d] of [
    [13,-19.3,27,-19.3],[15.6,-9,23.75,-9],[16,-11.1,27,-11.1],
    [12,-18.6,2,-18.6],[32,-18.6,42,-18.6],[24.12,-6.6,37,-6.6],
    [26.8,-15.2,34.8,-15.2],[29.5,-15,29.5,-11],[9.4,-15,9.4,-12.4],
    [115,51.86,126,51.86],[121,51.95,121,50.06],[116,47.2,125,47.2],
    [78,-10,78,-17.33],[132,-11.35,136,-11.35],[103,77.2,103,82.5],[97.8,-10.31,104,-10.31],
  ]) travel(g,v,bad,[[a,b],[c,d]]);
  // 逐脚核对三组灯架，雪亭对着山道的一面要留出视线。
  for (const s of [sets.snowRed,sets.snowGold,sets.driftLights]) {
    const {x,z,w}=s.rows[0].p;
    for (const px of [x-w*.43,x+w*.43]) {
      const h=v.ground(px,z);
      const hits=cast(s.main,px,h+1,z);
      if (!hits.some(q=>q.y<h && q.y>h-.1) || !hits.some(q=>q.y>h && q.y<h+.28))
        bad.push(s.key+' 灯脚离地');
    }
  }
  const face=cast(sets.snowSeat.main,121,8,49.38);
  if (!face.some(q=>q.y>3) || face.some(q=>q.y>.69 && q.y<2.65)) bad.push('雪亭开口有误');
  const p=g.player;
  g.place(p,121,51.4);
  g.update(1/60);
  if (g.near?.t!=='rest') bad.push('雪亭休息点错位');
  for (let i=0;i<48;i++) g.move(p,0,-.06);
  if (Math.abs(p.z-49.8)>.01 || cast(sets.snowSeat.main,121,1.4,p.z).length ||
      !cast(sets.snowSeat.main,121,1.4,49.64).some(q=>q.y>v.ground(121,49.64)))
    bad.push('亭前踏步或落脚点错位');
  herbs(g,v,bad,[[82,-19]]);
}
