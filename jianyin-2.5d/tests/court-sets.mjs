import { cast, travel } from './set-probes.mjs';
import { makeFoe } from '../src/game/foe.js';
import { updateSets } from '../src/engine/district.js';
import { ARCH_POSTS, FORT_OPENING } from '../src/data/scenery.js';
import { POST } from '../src/data/post.js';
import { ESCORT } from '../src/data/escort.js';

export function clearance(g,v,s,bad) {
  const p=s.rows.find(({p})=>p.k==='archway' || p.k==='fortgate').p;
  const gate=p.k==='fortgate';
  const [left,right]=gate ? FORT_OPENING.map(u=>p.x+p.w*(u-.5)) :
    [p.x+ARCH_POSTS[1]*p.w+.42,p.x+ARCH_POSTS[2]*p.w-.42];
  const x=(left+right)/2;
  const z=gate?p.z-.8:p.z;
  // solidAt 只筛较大的布置禁区，窄门柱要用移动时实际采用的碰撞修正。
  const blocked = a=>{
    const [px,pz]=g.tryPos(g.player,a,z);
    return Math.hypot(px-a,pz-z)>.01;
  };
  if (blocked(x) || !blocked(left-.18) || !blocked(right+.18)) bad.push(s.key+' 门柱碰撞错位');
  for (const col of gate?[left-.264,right+.264]:ARCH_POSTS.map(a=>p.x+a*p.w)) {
    if (!cast(s.main,col,v.ground(col,z)+1.14,p.z+2,0,0,-1).some(q=>Math.abs(q.z-z)<1))
      bad.push(s.key+' 门柱缺口');
  }
  for (const side of [left+.139,x,right-.139]) for (const off of [-.65,0,.65]) {
    const y=v.ground(side,z+off);
    const heights=cast(s.main,side,y+12,z+off).map(q=>q.y-y);
    if (!heights.length || heights.some(h=>h<Math.max(POST.horseHeight,ESCORT.horse[1])+.16))
      bad.push(s.key+' 门洞净空不足 '+side+'，'+off);
  }
  const [a,b]=POST.at[g.map.id];
  if (!g.walkable(a-POST.horse,b-.5) || !g.walkable(a+.4,b+1.6) || g.solidAt(a+.4,b+1.6))
    bad.push(g.map.id+' 驿站落脚处受阻');
}

// 同屏放入近战、弓手、未交战、隐身、倒下和远处的敌人，走正式筛选。
function group(g,v,s,bad) {
  const player=g.player, foes=g.foes, occlude=v.occlude;
  const on={aggro:true,rest:99,leashless:true};
  g.place(player,18,-8.1);
  const a=makeFoe('blade',16,-7.8,9,on), b=makeFoe('archer',19.6,-7.8,9,on);
  g.foes=[a,b,makeFoe('blade',16.65,-8.5,9,{...on,aggro:false,seen:0}),
    makeFoe('blade',17,-10,9,{...on,hidden:true}),makeFoe('blade',18,-11,9,{...on,dead:true}),
    makeFoe('thug',19,-21,9,on)];
  try {
    v.occlude=who=>{v.watch=who;};
    g.update(0);
    if (v.watch.length!==3 || ![player,a,b].every(p=>v.watch.includes(p))) bad.push('遮挡包含未参战者');
    v.look(player.x,player.gy,player.z-1.6,0,true);
    updateSets(v,0);
    const u=s.main.material.uniforms;
    if (u.uCount.value!==3 || !s.depth.visible || !s.veil.visible) bad.push('寨门没有分别给三人让位');
    v.watch=[{x:18,z:-3,gy:0}];
    updateSets(v,0);
    if (u.uCount.value || s.veil.visible) bad.push('已走出门洞仍有遮挡');
  } finally {
    g.foes=foes;
    v.occlude=occlude;
    v.watch=[];
  }
}

export function fort(g,v,sets,bad) {
  clearance(g,v,sets.redGate,bad);
  for (const x of [17.55,18,18.45]) travel(g,v,bad,[[x,-3.2],[x,-11.6]],.06);
  travel(g,v,bad,[[15.5,-18.91],[24,-18.91]]);
  travel(g,v,bad,[[57,39.4],[68,39.4]]);
  travel(g,v,bad,[[94,36],[100,36]]);
  travel(g,v,bad,[[101,-9],[106,-9]]);
  // 斜坡岗楼不能只把中点贴地。逐脚从地面下向上找石座底面。
  for (const x of [-17.2695,-14.7305]) for (const z of [46.0515,46.9525]) {
    const y=v.ground(x,z);
    const foot=cast(sets.westWatch.main,x,y-2,z,0,1,0)[0];
    if (!foot || Math.abs(foot.y-y+.069)>.004) bad.push('山坡岗楼石座离地');
  }
  group(g,v,sets.redGate,bad);
}

export function temple(g,v,sets,bad) {
  clearance(g,v,sets.templeGate,bad);
  for (const x of [-.9,0,.9]) travel(g,v,bad,[[x,21],[x,8]],.03);
  for (const x of [-3,3]) travel(g,v,bad,[[x,19.6],[x,15.3]]);
  travel(g,v,bad,[[0,-1],[0,-10]]);
  travel(g,v,bad,[[-6.3,-16.48],[6.3,-16.48]]);
  travel(g,v,bad,[[-25,-15.9],[-14,-15.9]]);
  travel(g,v,bad,[[14,-15.9],[25,-15.9]]);
  travel(g,v,bad,[[-101,65.75],[-91,65.75]]);
  travel(g,v,bad,[[-80,42.37],[-70,42.37]]);
  const hall=sets.templeHall;
  const stones=hall.lamps.filter(l=>l.groundLit);
  if (stones.length!==2 || !stones.every(l=>g.map.lamps.some(a=>
      a.x===l.x && a.z===l.z && a.k===l.strength && a.r===l.r))) bad.push('殿前石灯重复照亮地面');
  const roof=cast(hall.main,0,15,-17.421);
  if (!roof.some(q=>q.y>9) || !roof.some(q=>q.y>6.9 && q.y<8.3)) bad.push('少室山重檐层次有误');
  const p={x:0,z:-28.6,gy:3};
  v.look(p.x,p.gy,p.z-1.6,0,true);
  v.watch=[p];
  updateSets(v,0);
  if (!hall.veil.visible) bad.push('高殿远侧漏开视线');
}
