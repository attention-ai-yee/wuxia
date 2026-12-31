// 原街坊、山门、河道与道路不迁位。按各地地貌给野地加连续可走的自然缓坡，避免远处只有贴图和大片平地。
import { smooth } from '../engine/common.js';
import { FISH_SPOTS } from './fishing.js';
import { ALL_ENCOUNTERS } from './encounters.js';

const RELIEF = {
  // 冲积河街外侧是田园与低丘，不在商街上架山。
  town: [[-39,-44,17,9,2.1],[29,-46,18,8,2.0],[-43,32,14,7,1.1],[33,34,14,6,.9]],
  // 竹溪两侧的坡脚随河谷走向，临溪留低滩。
  grove: [[-36,-23,17,18,3.4],[37,-23,13,17,3.7],[-33,34,14,15,2.8],[37,34,11,10,2.8],[-40,75,12,16,2.6],[34,87,12,11,2.3]],
  // 瀑布潭三面山坡，溪流下游转为较低的药田。
  valley: [[-34,-24,14,9,3.5],[8,-25,15,10,3.2],[36,-23,14,9,3.7],[70,-20,20,12,3.9],[-20,32,20,11,2.0],[54,38,19,13,1.7],[95,39,15,10,2.1]],
  // 寨门依山口，山外地势高，往寨场与旧窑的路处在较低的鞍部。
  fort: [[-38,-22,13,14,4.3],[-8,-20,17,12,3.7],[43,-22,13,10,4.7],[90,-23,18,13,4.2],[-34,35,12,12,2.8],[25,37,17,14,2.8],[78,40,23,10,3.5]],
  // 冰湖在低谷，雪峰和山脊延展开来，老台基和雪道不被新山坡截断。
  snow: [[-29,-24,14,14,4.8],[-1,-28,18,9,5.3],[48,-26,18,12,5.1],[92,-26,17,11,5.8],[126,-22,24,15,5.4],[-30,45,12,13,3],[68,56,21,14,3.9],[138,58,17,18,4.6]],
};
const STRUCTURE=new Set(['tavern','apothecary','escort','cottage','fortgate','winestreet','manor','herbshop','clothshop','smithy','temple','tao','archway','pavilion','tower','stall','teastall','tent','rail','bank','fence','dock','wash_steps']);
const radial = (x,z,cx,cz,a,b) => Math.hypot((x-cx)/a,(z-cz)/b);

/** 保护道路与建筑基脚，比简单在地图上叠立山包更自然。新缓坡依地形连续变化。 */
export function shapeLandscape(m) {
  const hills=RELIEF[m.id];
  if(!hills) return m;
  const base=m.height, lines=[];
  for(const [p,w] of m.roads) for(let i=1;i<p.length;i++) {
    const [ax,az]=p[i-1],[bx,bz]=p[i],dx=bx-ax,dz=bz-az,inner=w/2+.9,outer=inner+4;
    lines.push({ax,az,dx,dz,len:dx*dx+dz*dz,inner,outer,x0:Math.min(ax,bx)-outer,x1:Math.max(ax,bx)+outer,z0:Math.min(az,bz)-outer,z1:Math.max(az,bz)+outer});
  }
  // 路口、地标、怪堆与互动点周围维持原坡度，树木按新的地面高度重新落脚。
  const pins=[...m.npcs,...m.exits,...m.herbs,...m.chests,...m.rests,...m.camps,...m.guards,
    ...FISH_SPOTS.filter(p=>p.map===m.id),...ALL_ENCOUNTERS.filter(p=>p.map===m.id)]
    .map(p=>[p.x,p.z,3.2,3.2]);
  for(const [,x,z,n] of m.spawns) pins.push([x,z,3+n,3.2]);
  if(m.boss) pins.push([m.boss.x,m.boss.z,m.id==='snow'?25:8,m.id==='snow'?25:7]);
  if(m.falls) pins.push([m.falls.x,m.falls.z,5,4]);
  for(const p of m.props) if(STRUCTURE.has(p.k)) {
    const broad=['tavern','apothecary','escort','cottage','fortgate','winestreet','manor','herbshop','clothshop','smithy','temple','tao'].includes(p.k);
    pins.push([p.x,p.z,broad?9:4,broad?5:3]);
  }
  for(const s of m.stairs) pins.push([s.x,(s.z0+s.z1)/2,s.wid/2+2,Math.abs(s.z1-s.z0)/2+3.5]);
  for(const d of m.decks) pins.push([d.c[0],d.c[1],(d.axis==='x'?d.len:d.wid)/2+4,(d.axis==='z'?d.len:d.wid)/2+4]);
  m.height=(x,z)=>{
    const h=base(x,z);
    let add=0;
    for(const [cx,cz,a,b,t] of hills) {
      if(Math.abs(x-cx)>a||Math.abs(z-cz)>b) continue;
      const d=radial(x,z,cx,cz,a,b);
      if(d<1) add=Math.max(add,t*smooth(1,.20,d)*(1+.09*Math.sin(x*.3+z*.19)));
    }
    if(add<.01) return h;
    let keep=m.water?smooth(m.water.y+.8,m.water.y+1.8,h):1;
    for(const [cx,cz,a,b] of pins) {
      if(Math.abs(x-cx)>a+4||Math.abs(z-cz)>b+4) continue;
      const d=Math.max(Math.abs(x-cx)-a,Math.abs(z-cz)-b,0);
      keep=Math.min(keep,smooth(0,4,d)); if(!keep) return h;
    }
    for(const l of lines) {
      if(x<l.x0||x>l.x1||z<l.z0||z>l.z1) continue;
      const t=l.len?Math.max(0,Math.min(1,((x-l.ax)*l.dx+(z-l.az)*l.dz)/l.len)):0;
      const d=Math.hypot(x-l.ax-l.dx*t,z-l.az-l.dz*t);
      keep=Math.min(keep,smooth(l.inner,l.outer,d)); if(!keep) return h;
    }
    return h+add*keep;
  };
  return m;
}
