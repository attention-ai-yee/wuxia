import fs from 'node:fs';
import { runLogic } from '../tests/node-game.mjs';
import { trace } from '../src/game/directions.js';
import { townForbidden } from '../src/game/town.js';
import { TOWN_FOLK, TOWN_PERIODS } from '../src/data/town.js';
import { TOWN_CASES, DUTIES, LIFE } from '../src/data/folkLife.js';

// 只在制图时找路。运行时按时刻取折线上的位置，进出镇子不必重新搜索。
await runLogic('青溪镇路线',J=>{
  const {game:g,NEW}=J();
  g.start(NEW(),3);
  const fixed=g.npcs.filter(n=>n.talk);
  const valid=(x,z)=>g.walkable(x,z)&&!g.solidAt(x,z)&&
    fixed.every(n=>Math.hypot(n.x-x,n.z-z)>1.3);
  function stop([x,z]) {
    for(let r=0;r<=4;r+=.4) for(let i=0;i<(r?12:1);i++) {
      const a=i*Math.PI/6;
      const px=+(x+r*Math.cos(a)).toFixed(2), pz=+(z+r*Math.sin(a)).toFixed(2);
      const [u,v]=g.tryPos({rad:.42},px,pz);
      if(valid(px,pz)&&!townForbidden(g.map,g.npcs,px,pz)&&Math.hypot(u-px,v-pz)<.01)return [px,pz];
    }
    throw Error('没有落脚点 '+[x,z]);
  }
  function straight([x,z],[a,b]) {
    const steps=Math.ceil(Math.hypot(a-x,b-z)/.22);
    const p={x,z,rad:.4};
    for(let i=1;i<=steps;i++) {
      const u=x+(a-x)*i/steps,v=z+(b-z)*i/steps;
      if(!valid(u,v))return false;
      g.move(p,u-p.x,v-p.z);
      if(Math.hypot(p.x-u,p.z-v)>.015)return false;
    }
    return true;
  }
  function leg(start,end) {
    if(straight(start,end))return [start,end];
    const work=trace(g,{x:start[0],z:start[1]},{x:end[0],z:end[1]},valid);
    let r;do{r=work.next()}while(!r.done);
    const path=[start,...r.value.map(p=>[+p.x.toFixed(2),+p.z.toFixed(2)]),end];
    const out=[start];
    for(let i=0;i<path.length-1;) {
      let j=path.length-1;
      while(j>i&&!straight(path[i],path[j]))j--;
      if(i===j)throw Error('街巷不通 '+JSON.stringify([start,end,path[i],path[i+1]]));
      out.push(path[j]);i=j;
    }
    return out;
  }
  // 网格的最短线可能擦过桥栏或台阶边缘。跨区时强制走桥与石阶中线。
  function route(start,end) {
    const down=start[1]<end[1], [low,high]=down?[start,end]:[end,start];
    const via=[];
    if(low[1]<-5.6 && high[1]>-3) via.push([2,-6.6],[2,-2.3]);
    if (low[1]<9 && high[1]>17.9) {
      const bridge=low[0]+high[0]<-17 ? -31 : 14;
      via.push([bridge,7],[bridge,20.4]);
    }
    if(!down)via.reverse();
    const line=[start];
    for(const point of [...via,end])line.push(...leg(line.at(-1),point).slice(1));
    return line;
  }
  const rows={};
  for(const n of TOWN_FOLK){
    const places=TOWN_PERIODS.map(p=>stop(n.spots[p.id]));
    rows[n.id]=DUTIES[n.id].map((job,i)=>{
      const a=places[i], b=stop(job.slice(1)), end=places[(i+1)%3];
      const next=TOWN_CASES[i], k=next.cast.indexOf(n.id);
      const row={to:route(a,b)};
      if(k<0)row.home=route(b,end);
      else for(const key of ['go','stay']){
        const at=stop(next[key][k].slice(1));
        row[key]=[route(b,at),route(at,end)];
      }
      return row;
    });
  }
  const len=line=>line.slice(1).reduce((d,[x,z],i)=>d+Math.hypot(x-line[i][0],z-line[i][1]),0);
  for(const [i,n] of TOWN_FOLK.entries()) for(const [t,row] of rows[n.id].entries()){
    const home=row.home?[row.home]:[row.go[1],row.stay[1]];
    const secs=Math.max(...home.map(len))/LIFE.pace;
    if(secs+LIFE.depart+i*LIFE.stagger>LIFE.period-3)throw Error(n.id+' 赶不上换班 '+secs);
    if(row.go) console.log(n.id,t,row.to.at(-1),[len(row.to),len(row.go[0]),len(row.stay[0])].map(v=>(v/LIFE.pace).toFixed(1)));
  }
  const data=Object.entries(rows).map(([id,list])=>'  '+id+': [\n'+list.map(row=>'    '+JSON.stringify(row)+',').join('\n')+'\n  ],').join('\n');
  fs.writeFileSync('src/data/folkPaths.js','// 由 node tools/townRoutes.mjs 根据青溪镇碰撞与桥面生成。\nexport const FOLK_PATHS = {\n'+data+'\n};\n');
});
