// 重做地形后，老行迹仍记录原地界的坐标。不能站稳或被新山脊隔开时只移动落脚点，不清空进度。
export function connectedLanding(g, p) {
  const m=g.map, targets=[];
  for(const n of [...m.exits,...m.npcs.filter(n=>n.id!=='walker'),...m.rests,...m.herbs,...m.chests]) {
    const a={rad:p.rad};
    if(g.place(a,n.x,n.z)) targets.push([a.x,a.z]);
  }
  if(!targets.length) return true;
  const step=1, key=(x,z)=>Math.round(x/step)+','+Math.round(z/step), seen=new Set([key(p.x,p.z)]), queue=[[p.x,p.z]];
  for(let i=0;i<queue.length&&i<40000;i++) {
    const [x,z]=queue[i];
    for(const [a,b] of targets) if(Math.hypot(x-a,z-b)<1.5) {
      const foot={x,z,rad:p.rad};g.move(foot,a-x,b-z);
      if(Math.hypot(foot.x-a,foot.z-b)<.3) return true;
    }
    for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]) {
      const k=key(x+dx,z+dz);
      if(seen.has(k)) continue;
      const foot={x,z,rad:p.rad};g.move(foot,dx,dz);
      if(Math.hypot(foot.x-x-dx,foot.z-z-dz)>.3) continue;
      seen.add(k);queue.push([foot.x,foot.z]);
    }
  }
  return false;
}

export function placeEntry(g,p,at,resume) {
  const m=g.map, start=m.start||m.exits[0].at0||[m.exits[0].x,m.exits[0].z];
  const point=at||start;
  if(g.place(p,...point)&&(!resume||!at||connectedLanding(g,p))) return false;
  // 不自动解锁驿站、不换图，回到本地图已检查的入口。
  g.place(p,...start);
  return true;
}
