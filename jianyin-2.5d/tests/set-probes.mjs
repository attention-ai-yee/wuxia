import * as THREE from 'three';

export function cast(mesh, x,y,z, dx=0,dy=-1,dz=0) {
  return new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(dx,dy,dz).normalize())
    .intersectObject(mesh,false).map(h=>h.point);
}

// 和游戏一样沿小步走，检查整条路，不能只比较终点。
export function travel(g,v,bad,route,limit=.075) {
  const p=g.player;
  for (const pts of [route,route.toReversed()]) {
    g.place(p,...pts[0]);
    let h=v.ground(...pts[0]);
    for (const [x,z] of pts.slice(1)) {
      const dx=x-p.x, dz=z-p.z, n=Math.ceil(Math.hypot(dx,dz)/.06);
      for (let i=1;i<=n;i++) {
        g.move(p,dx/n,dz/n);
        const y=v.ground(p.x,p.z);
        if (Math.hypot(p.x-x+dx*(1-i/n),p.z-z+dz*(1-i/n))>.01 || Math.abs(h-y)>limit)
          return bad.push(g.map.id+' 通行中断 '+[p.x,p.z].map(a=>a.toFixed(2)));
        h=y;
      }
    }
  }
}

// 草药和闪光各取一条到实际镜头的射线。场景件不能把它们挡在梁柱后面。
export function herbs(g,v,bad,picks) {
  for (const h of g.herbs) {
    v.look(h.x-1,h.gy,h.z-1.6,0,true);
    const eye=v.cam.position;
    for (const s of v.sections) {
      if (s.box.distanceToPoint(new THREE.Vector3(h.x,h.gy,h.z))>12) continue;
      for (const y of [.48,1.12]) {
        const top=h.gy+y;
        if (cast(s.main,h.x,top,h.z,eye.x-h.x,eye.y-top,eye.z-h.z).length)
          bad.push(s.key+' 遮住草药 '+h.idx);
      }
    }
  }
  for (const [x,z] of picks) {
    const h=g.herbs.find(h=>Math.hypot(h.x-x,h.z-z)<.02);
    if (!h) { bad.push('缺采集点 '+x+'，'+z); continue; }
    const n=g.save.herb[h.kind]||0;
    g.place(g.player,h.x-.85,h.z);
    g.update(1/60);
    if (g.near?.t!=='herb' || g.near.o!==h) { bad.push('取药提示错位'); continue; }
    g.interact();
    if (h.on || g.save.herb[h.kind]!==n+1) bad.push('采集数量不符');
  }
}
