// node tests/town-circuit.mjs 检查两种局势下的整轮作息，逐段复用玩家碰撞。
import assert from 'node:assert/strict';
import { runLogic } from './node-game.mjs';
import { NEW } from '../src/game/game.js';
import { stepTown, townForbidden } from '../src/game/town.js';
import { stepAffairs } from '../src/game/folkLife.js';
import { TOWN_CYCLE } from '../src/data/town.js';
import { LIFE } from '../src/data/folkLife.js';

await runLogic('青溪出行',J=>{
  const g=J().game, dt=.1;
  for (const power of [[78,25,76],[22,77,23]]) {
    g.start({...NEW(),map:'town',at:[-15,2.5]},3);
    g.save.road.power=power;
    g.scenes.off=true;
    g.cine=g.paused=false;
    const actors=g.npcs.filter(n=>n.folkId);
    assert.equal(actors.length,12);
    for (let i=1;i<=TOWN_CYCLE/dt;i++) {
      const prev=actors.map(n=>({rad:n.rad,x:n.x,z:n.z}));
      g.save.time=i*dt;
      stepAffairs(g);
      stepTown(g,dt);
      actors.forEach((n,k)=>{
        const old=prev[k],d=Math.hypot(n.x-old.x,n.z-old.z);
        const who=n.name+' 第 '+i+' 步';
        assert(d<=dt*LIFE.pace*LIFE.catchUp+.001,who+' 突然换位');
        if(d>.0001) {
          g.move(old,n.x-old.x,n.z-old.z);
          assert(Math.hypot(old.x-n.x,old.z-n.z)<.024,who+' 卡在转角');
        } else assert(!townForbidden(g.map,g.npcs,n.x,n.z),who+' 在通道内停留');
        assert(g.walkable(n.x,n.z)&&!g.solidAt(n.x,n.z),who+' 穿入景物');
      });
    }
    assert.equal(g.save.road.news.length,3);
    console.log('整轮通行通过',g.save.road.news.map(n=>n.text));
  }
});
